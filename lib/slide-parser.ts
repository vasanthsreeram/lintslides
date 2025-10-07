import { Slide } from '@/types/slide';

export function parseSlides(content: string): Slide[] {
  const slides: Slide[] = [];
  const slideRegex = /---SLIDE---([\s\S]*?)---END SLIDE---/g;

  let match;
  let order = 0;

  while ((match = slideRegex.exec(content)) !== null) {
    const slideContent = match[1].trim();
    const slide = parseSlideContent(slideContent, order);
    slides.push(slide);
    order++;
  }

  return slides;
}

function parseSlideContent(content: string, order: number): Slide {
  const lines = content.split('\n').map(line => line.trim()).filter(Boolean);

  let title = '';
  const bulletPoints: string[] = [];
  let notes = '';
  let inNotes = false;

  for (const line of lines) {
    if (line.startsWith('NOTES:')) {
      inNotes = true;
      notes = line.substring(6).trim();
    } else if (inNotes) {
      notes += ' ' + line;
    } else if (line.startsWith('# ')) {
      title = line.substring(2).trim();
    } else if (line.startsWith('- ')) {
      bulletPoints.push(line.substring(2).trim());
    }
  }

  // Determine layout based on title keywords
  let layout: Slide['layout'] = 'default';
  if (order === 0 || title.toLowerCase().includes('title') || title.toLowerCase().includes('introduction')) {
    layout = 'title';
  }

  return {
    id: Math.random().toString(36).substring(7),
    title,
    content: bulletPoints.map(point => `- ${point}`).join('\n'),
    notes,
    layout,
    order,
  };
}

export function slidesToMarkdown(slides: Slide[]): string {
  return slides.map(slide => {
    let markdown = `---SLIDE---\n`;

    if (slide.title) {
      markdown += `# ${slide.title}\n`;
    }

    if (slide.content) {
      markdown += `${slide.content}\n`;
    }

    if (slide.notes) {
      markdown += `\nNOTES: ${slide.notes}\n`;
    }

    markdown += `---END SLIDE---`;

    return markdown;
  }).join('\n\n');
}
