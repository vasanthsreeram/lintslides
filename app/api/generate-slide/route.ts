import OpenAI from 'openai';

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
        content: '',
        html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${target}</title>
    <style>
      :root { --bg:#111827; --fg:#f9fafb; --accent:#60a5fa; }
      html,body{margin:0;height:100%;}
      body{background:var(--bg);color:var(--fg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
      .slide{height:100vh;width:100vw;display:grid;grid-template-rows:auto 1fr;gap:16px;padding:56px;box-sizing:border-box}
      h1{margin:0;font-size:56px;letter-spacing:-0.02em;color:var(--accent)}
      ul{margin:0;padding-left:22px}
      li{margin:10px 0;font-size:22px}
      .hero{margin-top:12px;display:flex;gap:24px;align-items:center}
      .hero img{max-height:58vh;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.35)}
      .hero .blurb{font-size:20px;opacity:.9}
    </style>
  </head>
  <body>
    <div class="slide">
      <h1>${target}</h1>
      <div class="hero">
        <img src="https://images.unsplash.com/photo-1528658892291-0fa37d9d5d1d?q=80&w=1200&auto=format&fit=crop" alt="Hero" />
        <div class="blurb">
          <ul>
            <li>Why it matters</li>
            <li>What you'll learn</li>
            <li>How we'll get there</li>
          </ul>
        </div>
      </div>
    </div>
  </body>
 </html>`
      },
    };

    if (!apiKey) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const client = new OpenAI({ apiKey, baseURL: process.env.XAI_BASE_URL || 'https://api.x.ai/v1' });
    const maxTokensEnv = process.env.XAI_MAX_TOKENS;

    const system = `You are a senior presentation designer and front-end developer.
You craft self-contained, beautiful slides as full HTML documents that ALWAYS render fully within a 16:9 viewport (no overflow or clipping).`;
    const user = `Task: First, consider the full plan of slides for a presentation on the topic below. Then, generate ONLY slide ${slideNumber} of ${totalSlides} as a complete HTML document with its own inline styles (no external scripts). Images may be included directly via web URLs inside the HTML.\n\nTopic: ${prompt}\nPlan (titles): ${JSON.stringify(plan.map((p: any) => p.title))}\n\nOutput format (JSON):\n{\n  "slideNumber": ${slideNumber},\n  "totalSlides": ${totalSlides},\n  "slide": {\n    "html": "<!DOCTYPE html>...full page HTML..."\n  }\n}\n\nLayout Contract (follow precisely):\n- Full document: <!DOCTYPE html><html>...<body>...</body></html>\n- Structure: <div class=\"slide\"><header class=\"title\">…</header><main class=\"content\">…</main></div>\n- Container sizing:\n  .slide { height: 100vh; width: 100vw; box-sizing: border-box; display: grid; grid-template-rows: auto 1fr; gap: 16px; padding: 48px 56px; overflow: hidden; }\n  .content { overflow: hidden; }\n- Typography: use clamp-based sizes to scale safely (examples):\n  h1 { font-size: clamp(28px, 6.0cqh, 56px); }\n  h2 { font-size: clamp(22px, 4.5cqh, 36px); }\n  p, li { font-size: clamp(14px, 2.6cqh, 20px); }\n- Lists: use <ul><li>…</li></ul> with consistent spacing; avoid long paragraphs on-slide.\n- Images: <img> must respect the box:\n  img { max-width: 100%; max-height: min(60vh, 65cqh); object-fit: cover; height: auto; }\n- Layout choices: prefer a single-column content area or a clean two-column (.two-col {display:grid;grid-template-columns:1.1fr .9fr;gap:24px;align-items:center;}).\n- Avoid: position:absolute (except subtle decorative overlays), fixed widths that exceed the container, transform-based layouts that escape the padding box, or any element causing scrollbars.\n\nRules:\n- The HTML should be a complete page and must fit entirely in a 16:9 viewport (no scrollbars, no clipping).\n- No external scripts; inline CSS is fine.\n- Use web-accessible images directly in <img> tags.\n- Keep content visually balanced and cohesive with professional spacing.\n- Do NOT rely on external CSS frameworks.`;

    let parsed: any;
    try {
      const completion = await client.chat.completions.create({
        model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: Number(process.env.XAI_TEMPERATURE ?? 0.6),
        ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
      }
      // Try to parse as JSON with expected shape; if parsing fails, wrap content as html string
      try {
        const asJson = JSON.parse(content);
        if (asJson && typeof asJson === 'object' && asJson.slide && asJson.slide.html) {
          parsed = asJson;
        } else {
          parsed = { slideNumber, totalSlides, slide: { html: content, content: '' } };
        }
      } catch {
        parsed = { slideNumber, totalSlides, slide: { html: content, content: '' } };
      }
    } catch (e) {
      // Network or provider failure: fallback to mock
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }
    // Ensure numbering consistency
    parsed.slideNumber = slideNumber;
    parsed.totalSlides = totalSlides;

    return new Response(JSON.stringify(parsed), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Generate single slide error:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate slide' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
