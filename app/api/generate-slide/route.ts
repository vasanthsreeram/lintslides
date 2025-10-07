import OpenAI from 'openai';
import { CreateSlideSchema, CreateSlideSchemaJSON } from '@/lib/schemas';

export async function POST(req: Request) {
  try {
    const { prompt, plan, slideNumber } = await req.json();
    if (!prompt || !Array.isArray(plan) || typeof slideNumber !== 'number') {
      return new Response(JSON.stringify({ error: 'prompt, plan (array), and slideNumber are required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const totalSlides = plan.length;
    const target = plan[slideNumber - 1]?.title || `Slide ${slideNumber}`;

    const apiKey = process.env.XAI_API_KEY;

    const mock = {
      slideNumber,
      totalSlides,
      slide: {
        title: target,
        content: ['- Point A', '- Point B', '- Point C'].join('\n'),
        notes: `~1 min on ${target}`,
        layout: 'default' as const,
        backgroundColor: slideNumber === 1 ? '#111827' : '#ffffff',
        textColor: slideNumber === 1 ? '#ffffff' : '#0f172a',
        titleColor: slideNumber === 1 ? '#60a5fa' : '#111827',
      },
    };

    if (!apiKey) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const client = new OpenAI({ apiKey, baseURL: process.env.XAI_BASE_URL || 'https://api.x.ai/v1' });
    const maxTokensEnv = process.env.XAI_MAX_TOKENS;

    const system = 'You are an expert presentation designer. Generate ONE slide as structured JSON. The result must fit a 16:9 viewport without overflow. If needed, include a minimal html snippet (no scripts; minimal inline styles). Use only web-safe image URLs (no local file paths); prefer seeded placeholders for examples.';
    const user = `Topic: ${prompt}\nPlan: ${JSON.stringify(plan.map((p: any) => p.title))}\nGenerate ONLY slide ${slideNumber} of ${totalSlides} with:\n- title (string)\n- content (markdown bullets)\n- notes (concise)\n- optional html (compact, fits 16:9 with no overflow)\n- colors and optional image config (web URLs only; no local paths).\nReturn strict JSON for CreateSlideSchema.`;

    const completion = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'CreateSlide',
          schema: CreateSlideSchemaJSON as any,
          strict: true,
        },
      },
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.6),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const parsed = CreateSlideSchema.parse(JSON.parse(content));
    // Enforce web-safe image URLs; never local filesystem paths
    try {
      const url = parsed?.slide?.image?.url;
      if (url) {
        let ok = false;
        try {
          const u = new URL(url);
          ok = (u.protocol === 'http:' || u.protocol === 'https:');
        } catch { ok = false; }
        if (!ok) {
          // Replace with a seeded placeholder to avoid random changes
          const seed = `${slideNumber}-${(parsed.slide.title || 'slide').slice(0, 32)}`;
          parsed.slide.image = {
            url: `https://picsum.photos/seed/${encodeURIComponent(seed)}/800/600`,
            position: parsed.slide.image?.position || 'inline',
            size: parsed.slide.image?.size,
            alt: parsed.slide.image?.alt,
          } as any;
        }
      }
    } catch {}
    // Ensure numbering consistency
    parsed.slideNumber = slideNumber;
    parsed.totalSlides = totalSlides;

    return new Response(JSON.stringify(parsed), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Generate single slide error:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate slide' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
