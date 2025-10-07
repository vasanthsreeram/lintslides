import { Slide } from '@/types/slide';

export function generateRevealHTML(slides: Slide[], theme: string = 'black'): string {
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
  <script>
    Reveal.initialize({
      controls: true,
      progress: true,
      center: true,
      hash: true,
      transition: 'slide'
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

  if (slide.transition) {
    html += ` data-transition="${slide.transition}"`;
  }

  html += '>\n';

  // Create inline styles for text colors if specified
  const titleStyle = slide.titleColor ? ` style="color: ${slide.titleColor};"` : '';
  const textStyle = slide.textColor ? ` style="color: ${slide.textColor};"` : '';

  // Title
  if (slide.title) {
    const HeadingTag = slide.layout === 'title' ? 'h1' : 'h2';
    html += `        <${HeadingTag}${titleStyle}>${escapeHTML(slide.title)}</${HeadingTag}>\n`;
  }

  // Inline image
  if (slide.image?.position === 'inline') {
    const altText = slide.image.alt || 'Slide image';
    const imageStyle = slide.image.size === 'contain' ? 'max-width: 100%; height: auto;' : 'width: 100%; height: auto;';
    html += `        <img src="${escapeHTML(slide.image.url)}" alt="${escapeHTML(altText)}" style="${imageStyle}">\n`;
  }

  // Content
  if (slide.content) {
    const contentLines = slide.content.split('\n').filter(line => line.trim());
    if (contentLines.length > 0) {
      html += `        <ul${textStyle}>\n`;
      contentLines.forEach(line => {
        const cleanLine = line.replace(/^- /, '').trim();
        if (cleanLine) {
          html += `          <li>${escapeHTML(cleanLine)}</li>\n`;
        }
      });
      html += '        </ul>\n';
    }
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
