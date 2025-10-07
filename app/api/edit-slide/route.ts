import OpenAI from 'openai';
import { SLIDE_EDIT_SYSTEM_PROMPT } from '@/lib/prompts';

export async function POST(req: Request) {
  try {
    const { slideId, currentSlide, userRequest, context, html } = await req.json();

    if (!slideId || (!currentSlide && !html) || !userRequest) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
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

    // Create the edit prompt (HTML in / HTML out)
    const planTitles = Array.isArray(context?.planTitles) ? context.planTitles : [];
    const topicLine = context?.topic ? `Original topic: ${context.topic}\n` : '';
    const planBlock = planTitles.length ? `Plan titles: ${JSON.stringify(planTitles)}\n` : '';
    const currentHtml = html || (typeof currentSlide?.html === 'string' ? currentSlide.html : '');

    const editPrompt = `${topicLine}${planBlock}Current slide HTML (full page):\n\n${currentHtml}\n\nUser request: ${userRequest}\n\nReturn ONLY the updated slide as a complete HTML document (<!DOCTYPE html> ...). No JSON, no explanations.`;

    // Use OpenAI-compatible client pointing at xAI for strict structured output
    const client = new OpenAI({ apiKey, baseURL: 'https://api.x.ai/v1' });

    const maxTokensEnv = process.env.XAI_MAX_TOKENS;
    const completion = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages: [
        { role: 'system', content: SLIDE_EDIT_SYSTEM_PROMPT + "\n\nWhen asked to edit, output only a complete HTML document. Do not wrap in JSON." },
        { role: 'user', content: editPrompt },
      ],
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.7),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return new Response(
        JSON.stringify({ error: 'No content in response' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Return new HTML directly in a small JSON envelope
    return new Response(
      JSON.stringify({ slideId, html: content }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('API error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to edit slide'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
