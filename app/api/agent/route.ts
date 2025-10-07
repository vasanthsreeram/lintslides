import OpenAI from 'openai';
import { AgentDecisionSchema, AgentDecisionSchemaJSON, UpdateSlideSchema, UpdateSlideSchemaJSON } from '@/lib/schemas';
import { SLIDE_EDIT_SYSTEM_PROMPT } from '@/lib/prompts';

export async function POST(req: Request) {
  try {
    const { prompt, slides, selectedSlideIndex, context } = await req.json();

    if (!prompt || !Array.isArray(slides)) {
      return new Response(
        JSON.stringify({ error: 'prompt and slides are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'XAI_API_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const client = new OpenAI({ apiKey, baseURL: 'https://api.x.ai/v1' });

    // Build a compact context of the current slides for selection
    const slideSummaries = slides.map((s: any, i: number) => ({
      index: i,
      title: s.title || `Slide ${i + 1}`,
      contentPreview: (s.content || '').split('\n').slice(0, 4),
      layout: s.layout || 'default',
    }));

    const system = `You are an assistant that decides which existing slide to edit based on a user request. Always choose a single best matching slide index if the intent is to edit. Prefer the currently selected slide if it's a plausible target. If the user clearly asks to create/add/generate new slides, choose action generate. If the request is ambiguous, ask a brief clarification question.`;

    const topicLine = context?.topic ? `Original topic: ${context.topic}\n` : '';
    const planBlock = Array.isArray(context?.planTitles) && context.planTitles.length
      ? `Plan titles: ${JSON.stringify(context.planTitles)}\n`
      : '';

    const user = `${topicLine}${planBlock}User request: ${prompt}

Slides (zero-based indices):
${slideSummaries.map(s => `- [${s.index}] ${s.title} :: ${s.contentPreview.join(' | ')}`).join('\n')}

Currently selected slide index: ${Number.isInteger(selectedSlideIndex) ? selectedSlideIndex : 'none'}

Respond with a strict JSON decision.`;

    const maxTokensEnv = process.env.XAI_MAX_TOKENS;
    const decisionResp = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'AgentDecision',
          schema: AgentDecisionSchemaJSON as any,
          strict: true,
        },
      },
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.3),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const decisionContent = decisionResp.choices[0]?.message?.content;
    if (!decisionContent) {
      return new Response(
        JSON.stringify({ error: 'No decision content' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const decision = AgentDecisionSchema.parse(JSON.parse(decisionContent));

    if (decision.action === 'clarify') {
      return new Response(
        JSON.stringify({ action: 'clarify', clarification: decision.clarification || 'Which slide should I edit?' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (decision.action === 'generate') {
      return new Response(
        JSON.stringify({ action: 'generate' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Must be an edit
    const targetIndex = decision.targetSlideIndex ?? (Number.isInteger(selectedSlideIndex) ? selectedSlideIndex : undefined);
    if (typeof targetIndex !== 'number' || targetIndex < 0 || targetIndex >= slides.length) {
      return new Response(
        JSON.stringify({ action: 'clarify', clarification: `Which slide should I edit? Choose 0-${slides.length - 1}.` }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const targetSlide = slides[targetIndex];

    // Use the edit tool (same strict JSON schema)
    const editPrompt = `${topicLine}${planBlock}Current slide (JSON):\n${JSON.stringify(targetSlide, null, 2)}\n\nUser request: ${decision.editInstruction || prompt}\n\nReturn only minimal updated fields in 'updates'.`;

    const editResp = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages: [
        { role: 'system', content: SLIDE_EDIT_SYSTEM_PROMPT + "\n\nKeep slides minimal and move detail to speaker notes when appropriate." },
        { role: 'user', content: editPrompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'UpdateSlide',
          schema: UpdateSlideSchemaJSON as any,
          strict: true,
        },
      },
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.3),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const editContent = editResp.choices[0]?.message?.content;
    if (!editContent) {
      return new Response(
        JSON.stringify({ error: 'No edit content' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const parsedUpdate = UpdateSlideSchema.parse(JSON.parse(editContent));

    return new Response(
      JSON.stringify({
        action: 'edited',
        targetSlideIndex: targetIndex,
        slideId: parsedUpdate.slideId,
        updates: parsedUpdate.updates,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Agent error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Agent failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
