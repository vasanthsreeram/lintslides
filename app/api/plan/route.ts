import OpenAI from 'openai';
import { z } from 'zod';

const PlanSchema = z.object({
  totalSlides: z.number().min(1).max(20),
  slides: z.array(z.object({
    title: z.string().min(1),
    objective: z.string().optional(),
  })).min(1)
});

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'prompt is required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const apiKey = process.env.XAI_API_KEY;

    const mock = {
      totalSlides: 6,
      slides: [
        { title: `Introducing ${prompt}` },
        { title: 'Agenda' },
        { title: 'Key Idea #1' },
        { title: 'Key Idea #2' },
        { title: 'Summary' },
        { title: 'Q&A' },
      ],
    };

    if (!apiKey) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const client = new OpenAI({ apiKey, baseURL: process.env.XAI_BASE_URL || 'https://api.x.ai/v1' });
    const maxTokensEnv = process.env.XAI_MAX_TOKENS;

    const system = 'You are a presentation planner. Propose a concise slide-by-slide plan with titles (and optional one-line objectives). Keep it to 5–10 slides.';
    const user = `Topic: ${prompt}\nReturn JSON: {\n  "totalSlides": number,\n  "slides": [{"title": string, "objective"?: string}]\n}`;

    const completion = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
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
                items: { type: 'object', properties: { title: { type: 'string' }, objective: { type: 'string' } }, required: ['title'] },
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

