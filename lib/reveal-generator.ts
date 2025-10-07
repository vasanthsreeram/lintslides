import { Slide } from '@/types/slide';

export function generateRevealHTML(
  slides: Slide[],
  theme: string = 'black',
  options: Partial<{
    transition: string;
    controls: boolean;
    progress: boolean;
    center: boolean;
    hash: boolean;
    slideNumber: boolean | string;
    transitionSpeed: 'default' | 'fast' | 'slow';
    autoSlide: number;
    loop: boolean;
    parallaxBackgroundImage: string;
    parallaxBackgroundSize: string;
    parallaxBackgroundHorizontal: number;
    parallaxBackgroundVertical: number;
  }> = {}
): string {
  const slidesHTML = slides
    .sort((a, b) => a.order - b.order)
    .map(slide => generateSlideHTML(slide))
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Presentation</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reset.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/theme/${theme}.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/highlight/monokai.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
  <style>
    .reveal h1 { font-size: 2.5em; }
    .reveal h2 { font-size: 2em; }
    .reveal ul { list-style: disc; }
    .reveal li { margin: 0.5em 0; }
  </style>
</head>
<body>
  <div class="reveal">
    <div class="slides">
${slidesHTML}
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/notes/notes.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/markdown/markdown.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/highlight/highlight.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/search/search.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/zoom/zoom.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/plugin/math/math.js"></script>
  <script>
    Reveal.initialize({
      controls: ${options.controls ?? true},
      progress: ${options.progress ?? true},
      center: ${options.center ?? true},
      hash: ${options.hash ?? true},
      slideNumber: ${JSON.stringify(options.slideNumber ?? false)},
      transition: ${JSON.stringify(options.transition ?? 'slide')},
      transitionSpeed: ${JSON.stringify(options.transitionSpeed ?? 'default')},
      autoSlide: ${options.autoSlide ?? 0},
      loop: ${options.loop ?? false},
      parallaxBackgroundImage: ${JSON.stringify(options.parallaxBackgroundImage ?? '')},
      parallaxBackgroundSize: ${JSON.stringify(options.parallaxBackgroundSize ?? '')},
      parallaxBackgroundHorizontal: ${options.parallaxBackgroundHorizontal ?? 0},
      parallaxBackgroundVertical: ${options.parallaxBackgroundVertical ?? 0},
      plugins: [ RevealMarkdown, RevealHighlight, RevealNotes, RevealSearch, RevealZoom, RevealMath.KaTeX ],
      math: {
        katexScript: 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js',
        katexStylesheet: 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css'
      }
    });
  </script>
</body>
</html>`;
}

function generateSlideHTML(slide: Slide): string {
  let html = '      <section';

  // Background handling
  if (slide.image?.position === 'background') {
    html += ` data-background="${slide.image.url}"`;
    if (slide.image.size) {
      html += ` data-background-size="${slide.image.size}"`;
    }
  } else if (slide.background) {
    html += ` data-background="${slide.background}"`;
  }

  if (slide.backgroundColor) {
    html += ` data-background-color="${slide.backgroundColor}"`;
  }

  // Advanced background sources
  if (slide.backgroundVideo) {
    html += ` data-background-video="${slide.backgroundVideo}"`;
  }
  if (slide.backgroundIframe) {
    html += ` data-background-iframe="${slide.backgroundIframe}"`;
  }
  if (slide.backgroundPosition) {
    html += ` data-background-position="${slide.backgroundPosition}"`;
  }
  if (slide.backgroundRepeat) {
    html += ` data-background-repeat="${slide.backgroundRepeat}"`;
  }
  if (slide.backgroundTransition) {
    html += ` data-background-transition="${slide.backgroundTransition}"`;
  }

  if (slide.transition) {
    html += ` data-transition="${slide.transition}"`;
  }

  if (slide.dataState) {
    html += ` data-state="${slide.dataState}"`;
  }

  if (slide.autoAnimate) {
    html += ` data-auto-animate`;
    if (slide.autoAnimateEasing) {
      html += ` data-auto-animate-easing="${slide.autoAnimateEasing}"`;
    }
    if (typeof slide.autoAnimateDuration === 'number') {
      html += ` data-auto-animate-duration="${slide.autoAnimateDuration}"`;
    }
  }

  // Ensure we can layer overlay/content
  html += ' style="position: relative;">\n';

  // Create inline styles for text colors if specified
  const titleStyle = slide.titleColor ? ` style="color: ${slide.titleColor};"` : '';
  const textStyle = slide.textColor ? ` style="color: ${slide.textColor};"` : '';

  // Background overlay for readability (for background images/video/iframe/colors)
  // Only render overlay when explicitly requested to avoid layout surprises
  const overlayActive = typeof slide.overlayOpacity === 'number' || typeof slide.overlayBlur === 'number' || !!slide.overlayColor;
  if (overlayActive) {
    const overlayColor = slide.overlayColor || '#000000';
    const overlayOpacity = typeof slide.overlayOpacity === 'number' ? slide.overlayOpacity : 0.35;
    const blurPx = typeof slide.overlayBlur === 'number' ? slide.overlayBlur : 0;
    const backdrop = blurPx > 0 ? `backdrop-filter: blur(${blurPx}px); -webkit-backdrop-filter: blur(${blurPx}px);` : '';
    html += `        <div aria-hidden="true" style="position:absolute; inset:0; background:${overlayColor}; opacity:${overlayOpacity}; pointer-events:none; ${backdrop}"></div>\n`;
  }

  // If raw HTML is provided, sanitize and inject
  const rawHTML = slide.html ? sanitizeHTML(slide.html) : undefined;

  // Build title HTML
  const HeadingTag = slide.layout === 'title' ? 'h1' : 'h2';
  const titleHTML = slide.title ? `        <${HeadingTag}${titleStyle}>${escapeHTML(slide.title)}</${HeadingTag}>\n` : '';

  // Build bullets HTML
  let bulletsHTML = '';
  if (slide.content) {
    const contentLines = slide.content.split('\n').filter(line => line.trim());
    if (contentLines.length > 0) {
      bulletsHTML += `        <ul${textStyle}>\n`;
      let fragIndex = 0;
      contentLines.forEach(line => {
        const cleanLine = line.replace(/^-\s?/, '').trim();
        if (!cleanLine) return;
        const isFragment = !!slide.fragmentsAll;
        const fragAttrs = isFragment ? ` class="fragment" data-fragment-index="${fragIndex++}"` : '';
        bulletsHTML += `          <li${fragAttrs}>${escapeHTML(cleanLine)}</li>\n`;
      });
      bulletsHTML += '        </ul>\n';
    }
  }

  // Build inline image HTML
  let inlineImageHTML = '';
  if (slide.image?.position === 'inline') {
    const altText = slide.image.alt || 'Slide image';
    const imageStyle = slide.image.size === 'contain' ? 'max-width: 100%; height: auto;' : 'width: 100%; height: auto;';
    const blur = typeof slide.image.blur === 'number' && slide.image.blur > 0 ? ` filter: blur(${slide.image.blur}px);` : '';
    inlineImageHTML = `        <img src="${escapeHTML(slide.image.url)}" alt="${escapeHTML(altText)}" style="${imageStyle}${blur}">\n`;
  }

  const imageAlign = slide.image?.align || 'right';
  const vAlign = slide.image?.vAlign || 'middle';
  const widthPct = slide.image?.widthPercent || 40;

  const twoColEnabled = slide.layout === 'two-column' && slide.image?.position === 'inline';
  const bottomCenterEnabled = slide.image?.position === 'inline' && imageAlign === 'center' && vAlign === 'bottom' && slide.layout !== 'two-column';

  if (rawHTML) {
    html += `        <div style="position:relative; z-index:1;">\n${rawHTML}\n        </div>\n`;
  } else if (twoColEnabled) {
    const imgCol = `
          <div style="flex: 0 0 ${widthPct}%; display: flex; justify-content: center; align-items: center;">
${inlineImageHTML}          </div>
`;
    const textCol = `
          <div style="flex: 1 1 auto;">
${titleHTML}${bulletsHTML}          </div>
`;
    const left = imageAlign === 'left' ? imgCol + textCol : textCol + imgCol;
    html += `        <div style="position:relative; z-index:1; display: flex; gap: 2rem; align-items: center;">
${left}        </div>
`;
  } else if (bottomCenterEnabled) {
    html += `        <div style="position:relative; z-index:1; display:flex; flex-direction:column; min-height: 70vh;">
          <div>
${titleHTML}${bulletsHTML}          </div>
          <div style="margin-top:auto; display:flex; justify-content:center;">
${inlineImageHTML}          </div>
        </div>
`;
  } else {
    // Default: title, image (if any), then bullets
    html += `        <div style="position:relative; z-index:1;">\n`;
    html += titleHTML;
    if (inlineImageHTML) html += inlineImageHTML;
    html += bulletsHTML;
    html += '        </div>\n';
  }

  // Speaker notes
  if (slide.notes) {
    html += `        <aside class="notes">\n          ${escapeHTML(slide.notes)}\n        </aside>\n`;
  }

  html += '      </section>';

  return html;
}

function escapeHTML(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Minimal sanitizer to avoid script/style and event handlers
function sanitizeHTML(input: string): string {
  try {
    let out = input;
    // Remove script and style blocks
    out = out.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    // Remove on* event handler attributes
    out = out.replace(/ on[a-zA-Z]+\s*=\s*"[^"]*"/g, '');
    out = out.replace(/ on[a-zA-Z]+\s*=\s*'[^']*'/g, '');
    out = out.replace(/ on[a-zA-Z]+\s*=\s*[^\s>]+/g, '');
    // Disallow iframes by default inside inner HTML
    out = out.replace(/<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi, '');
    return out;
  } catch {
    return '';
  }
}
