import { useState, useCallback } from 'react';
import { Slide } from '@/types/slide';

export function useSlideGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (
    prompt: string,
    onChunk: (content: string) => void,
    onSlide: (slide: Slide, slideNumber: number, totalSlides: number) => void,
    onComplete: () => void
  ) => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error('Generation failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body');
      }

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);

            if (data === '[DONE]') {
              onComplete();
              break;
            }

            try {
              const parsed = JSON.parse(data);

              if (parsed.type === 'error') {
                throw new Error(parsed.error);
              } else if (parsed.type === 'slide') {
                // Create slide from structured output data
                const slideData = parsed.data;
                const slide: Slide = {
                  id: Math.random().toString(36).substring(7),
                  title: slideData.slide.title,
                  content: slideData.slide.content || '',
                  notes: slideData.slide.notes,
                  layout: slideData.slide.layout || 'default',
                  backgroundColor: slideData.slide.backgroundColor,
                  textColor: slideData.slide.textColor,
                  titleColor: slideData.slide.titleColor,
                  background: slideData.slide.background,
                  transition: slideData.slide.transition,
                  image: slideData.slide.image,
                  order: slideData.slideNumber - 1
                };
                onSlide(slide, slideData.slideNumber, slideData.totalSlides);
              }
            } catch (e) {
              console.error('Parse error:', e);
              throw e;
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Generation error:', err);
      throw err;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  return { generate, isGenerating, error };
}
