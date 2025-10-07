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

export function parseSlideFromJSON(jsonData: any, order: number): Slide {
  const slideData = jsonData.slide || jsonData;

  return {
    id: Math.random().toString(36).substring(7),
    title: slideData.title,
    content: slideData.content || '',
    html: slideData.html,
    notes: slideData.notes,
    layout: slideData.layout || 'default',
    backgroundColor: slideData.backgroundColor,
    textColor: slideData.textColor,
    titleColor: slideData.titleColor,
    background: slideData.background,
    transition: slideData.transition,
    image: slideData.image,
    fragmentsAll: slideData.fragmentsAll,
    autoAnimate: slideData.autoAnimate,
    autoAnimateEasing: slideData.autoAnimateEasing,
    autoAnimateDuration: slideData.autoAnimateDuration,
    backgroundVideo: slideData.backgroundVideo,
    backgroundIframe: slideData.backgroundIframe,
    backgroundPosition: slideData.backgroundPosition,
    backgroundRepeat: slideData.backgroundRepeat,
    backgroundTransition: slideData.backgroundTransition,
    dataState: slideData.dataState,
    overlayColor: slideData.overlayColor,
    overlayOpacity: slideData.overlayOpacity,
    overlayBlur: slideData.overlayBlur,
    order: order
  };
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
