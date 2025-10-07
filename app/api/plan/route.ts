import OpenAI from 'openai';
import { z } from 'zod';

const PlanSchema = z.object({
  totalSlides: z.number().min(1).max(20),
  slides: z.array(z.object({
    title: z.string().min(1),
    objective: z.string().optional(),
    notes: z.string().optional().describe('Presenter-ready notes/script for this slide: Hook, Objective, Key Talking Points, Evidence/Example, Transition, Timing (30–90s), Delivery Tips')
  })).min(1)
});

export async function POST(req: Request) {
  try {
    const { prompt, contextFiles } = await req.json();
    if (!prompt || typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'prompt is required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const apiKey = process.env.XAI_API_KEY;

    const mock = {
      totalSlides: 6,
      slides: [
        { title: `Introducing ${prompt}`, notes: `Hook: Why this matters now. Objective: Set expectations. Key points: problem, impact, promise. Evidence: brief stat. Transition: Agenda next. Timing: 45s. Delivery: confident, upbeat.` },
        { title: 'Agenda', notes: `Hook: Roadmap benefits. Objective: Show structure. Key points: sections, flow, Q&A. Transition: First key idea. Timing: 30s. Delivery: crisp.` },
        { title: 'Key Idea #1', notes: `Hook: Pain point. Objective: Introduce idea. Key points: what, why, how. Example: short story. Transition: next idea. Timing: 60–90s. Delivery: contrast + emphasis.` },
        { title: 'Key Idea #2', notes: `Hook: Bridge from #1. Objective: Deepen insight. Key points: principle, tradeoff, tactic. Example: metric. Transition: summary. Timing: 60–90s. Delivery: deliberate.` },
        { title: 'Summary', notes: `Hook: Recap value. Objective: Consolidate. Key points: 3 takeaways. Transition: Q&A. Timing: 45s. Delivery: energetic.` },
        { title: 'Q&A', notes: `Hook: Invite discussion. Objective: Address concerns. Tips: repeat questions, timebox. Transition: closing thanks. Timing: variable. Delivery: open.` },
      ],
    };

    if (!apiKey) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const client = new OpenAI({ apiKey, baseURL: process.env.XAI_BASE_URL || 'https://api.x.ai/v1' });
    const maxTokensEnv = process.env.XAI_MAX_TOKENS;

    const system = 'You are a presentation planner and speaker coach. Propose a concise slide-by-slide plan with titles and ALWAYS include high-quality presenter-ready notes for each slide as a read-aloud script. Avoid clichéd openings like "Imagine" or "Picture this" unless context strongly warrants it. The JSON MUST include a notes field for every slide. When media files (images/docs) are provided, incorporate their relevant information into the plan.';

    // Try to inline small text excerpts (txt/md/csv/json) to actually inform planning
    let contextBlock = '';
    if (Array.isArray(contextFiles) && contextFiles.length) {
      const entries: string[] = [];
      for (let i = 0; i < contextFiles.length; i++) {
        const f = contextFiles[i];
        const line = `  ${i + 1}. ${f.name} — ${f.type || 'file'} ${f.url ? `(served at ${f.url})` : ''}`;
        entries.push(line);
      }
      contextBlock = `\n\nAttached media/files (may inform content):\n${entries.join('\n')}`;
      // Attempt to inline text content excerpts
      try {
        const { readFile } = await import('fs/promises');
        const pathMod = await import('path');
        const inlinableExt = new Set(['.txt', '.md', '.csv', '.json']);
        const excerpts: string[] = [];
        for (const f of contextFiles as any[]) {
          const url: string | undefined = f?.url;
          if (!url) continue;
          const ext = pathMod.default.extname(url).toLowerCase();
          if (!inlinableExt.has(ext)) continue;
          const filename = url.startsWith('/uploads/') ? url.slice('/uploads/'.length) : null;
          if (!filename) continue;
          const diskPath = pathMod.default.join(process.cwd(), 'public', 'uploads', filename);
          try {
            const data = await readFile(diskPath, 'utf8');
            const snippet = data.slice(0, 20000);
            excerpts.push(`\n--- Begin excerpt: ${f.name} ---\n${snippet}\n--- End excerpt ---`);
          } catch {}
        }
        if (excerpts.length) {
          contextBlock += `\n\nContext excerpts from uploaded text files (partial):${excerpts.join('\n')}`;
        }
      } catch {
        // ignore fs issues in serverless; local dev only
      }
    }

    const user = `Topic: ${prompt}${contextBlock}\nReturn JSON: {\n  "totalSlides": number,\n  "slides": [{"title": string, "objective"?: string, "notes": string}]\n}\n\nSpeaker notes (for each slide) quality bar:\n- Write a presenter-ready script in natural sentences (no headings/labels)\n- Timing: ~45–90 seconds\n- Include concrete Talking Points mapped to bullets, Evidence/Example, and an explicit Transition that references the next slide title\n- Include Delivery Tips (tone, emphasis, pace) inline where natural\n- Do NOT start with "Imagine" or similar clichés unless clearly appropriate.`;

    const completion = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-reasoning',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'SlidePlan',
          schema: {
            type: 'object',
            properties: {
              totalSlides: { type: 'number' },
              slides: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    objective: { type: 'string' },
                    notes: { type: 'string', description: 'Presenter-ready script: 45–90s, natural sentences; include hook, objective, key talking points, evidence/example, explicit transition to next slide title, delivery tips.' },
                  },
                  required: ['title', 'notes'],
                },
              },
            },
            required: ['totalSlides', 'slides'],
          },
          strict: true,
        },
      },
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.5),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }
    const plan = PlanSchema.parse(JSON.parse(content));
    return new Response(JSON.stringify(plan), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Plan error:', error);
    return new Response(JSON.stringify({ error: 'Failed to build plan' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
