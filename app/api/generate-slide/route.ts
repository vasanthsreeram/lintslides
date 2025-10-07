import OpenAI from 'openai';

export async function POST(req: Request) {
  try {
    const { prompt, plan, slideNumber, contextFiles } = await req.json();
    if (!prompt || !Array.isArray(plan) || typeof slideNumber !== 'number') {
      return new Response(JSON.stringify({ error: 'prompt, plan (array), and slideNumber are required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const totalSlides = plan.length;
    const planEntry = (plan[slideNumber - 1] || {}) as any;
    const target = planEntry?.title || `Slide ${slideNumber}`;
    const planNotes = (planEntry?.notes as string) || '';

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
        ,
        notes: `~1 min. Speaker notes for “${target}”: Open with context, hit 2–3 key points (one sentence each), and transition to the next slide with a clear takeaway.`,
      },
    };

    if (!apiKey) {
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }

    const client = new OpenAI({ apiKey, baseURL: process.env.XAI_BASE_URL || 'https://api.x.ai/v1' });
    const maxTokensEnv = process.env.XAI_MAX_TOKENS;

    const system = `You are a senior presentation designer and front-end developer.
You craft self-contained, beautiful slides as full HTML documents that ALWAYS render fully within a 16:9 viewport (no overflow or clipping). Keep on-slide text minimal and move detail to speaker notes. Your speaker notes are a presenter-ready script: readable verbatim, specific, and time-aware (≈45–90s).`;
    // Build attachment block and inline small text excerpts to actually inform content
    let attachments = '';
    if (Array.isArray(contextFiles) && contextFiles.length) {
      attachments = `\n\nAvailable uploaded media (use in this slide where appropriate; refer via <img src=...>):\n${contextFiles.map((f: any, i: number) => `  ${i + 1}. ${f.name} — ${f.type || 'file'} ${f.url ? `(served at ${f.url})` : ''}`).join('\n')}`;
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
          attachments += `\n\nContext excerpts from uploaded text files (partial):${excerpts.join('\n')}`;
        }
      } catch {}
    }

    const user = `Task: First, consider the full plan of slides for a presentation on the topic below. Then, generate ONLY slide ${slideNumber} of ${totalSlides} as a complete HTML document with its own inline styles (no external scripts). Also generate high-quality speaker notes. Images may be included directly via web URLs inside the HTML.${attachments}

Topic: ${prompt}
Plan (titles): ${JSON.stringify(plan.map((p: any) => p.title))}

Output format (JSON):
{
  "slideNumber": ${slideNumber},
  "totalSlides": ${totalSlides},
  "slide": {
    "html": "<!DOCTYPE html>...full page HTML...",
    "notes": "Write a concise presenter script in natural sentences (no headings or labels), ~45–90 seconds, with concrete specifics where helpful. End with an explicit transition that references the next slide title."
  }
}

On-slide text style:
- Use short phrases and ≤3 bullets where possible.
- Avoid full sentences/paragraphs on the slide; move detail to notes.

Layout Contract (follow precisely):
- Full document: <!DOCTYPE html><html>...<body>...</body></html>
- Structure: <div class="slide"><header class="title">…</header><main class="content">…</main></div>
- Container sizing:
  .slide { height: 100vh; width: 100vw; box-sizing: border-box; display: grid; grid-template-rows: auto 1fr; gap: 16px; padding: 48px 56px; overflow: hidden; }
  .content { overflow: hidden; }
- Typography: use clamp-based sizes to scale safely (examples):
  h1 { font-size: clamp(28px, 6.0cqh, 56px); }
  h2 { font-size: clamp(22px, 4.5cqh, 36px); }
  p, li { font-size: clamp(14px, 2.6cqh, 20px); }
- Lists: use <ul><li>…</li></ul> with consistent spacing; avoid long paragraphs on-slide.
- Images: <img> must respect the box:
  img { max-width: 100%; max-height: min(60vh, 65cqh); object-fit: cover; height: auto; }
- Layout choices: prefer a single-column content area or a clean two-column (.two-col {display:grid;grid-template-columns:1.1fr .9fr;gap:24px;align-items:center;}).
- Avoid: position:absolute (except subtle decorative overlays), fixed widths that exceed the container, transform-based layouts that escape the padding box, or any element causing scrollbars.

Rules:
- The HTML should be a complete page and must fit entirely in a 16:9 viewport (no scrollbars, no clipping).
- No external scripts; inline CSS is fine.
- Use web-accessible images directly in <img> tags.
- Keep content visually balanced and cohesive with professional spacing.
- Do NOT rely on external CSS frameworks.`;

    let parsed: any;
    try {
      const completion = await client.chat.completions.create({
        model: process.env.AI_MODEL || 'grok-4-fast-reasoning',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user + `\n\nSpeaker notes (script) quality bar:\n- Write as a read‑aloud script in natural sentences (no headings/labels).\n- Do not repeat the slide verbatim — add depth and specifics.\n- Include an explicit transition that references the next slide title.\n- Prefer concrete examples/data over generic statements.\n- Avoid clichéd openings like "Imagine" or "Picture this" unless clearly justified.\n\nPrewritten speaker notes for this slide (use as baseline; refine but keep flow; avoid starting with "Imagine"):\n${planNotes}` },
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
          parsed = { slideNumber, totalSlides, slide: { html: content, content: '', notes: '' } };
        }
      } catch {
        parsed = { slideNumber, totalSlides, slide: { html: content, content: '', notes: '' } };
      }
    } catch (e) {
      // Network or provider failure: fallback to mock
      return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
    }
    // Ensure numbering consistency
    parsed.slideNumber = slideNumber;
    parsed.totalSlides = totalSlides;
    // Ensure notes presence by falling back to plan notes
    if (!parsed.slide?.notes && planNotes) {
      parsed.slide = parsed.slide || {};
      parsed.slide.notes = planNotes;
    }

    return new Response(JSON.stringify(parsed), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Generate single slide error:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate slide' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
