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
                // Surface server error
                throw new Error(parsed.error);
              } else if (parsed.type === 'slide') {
                // Create slide from structured output data
                const slideData = parsed.data;
                // Be defensive: some providers may emit the slide object directly
                const s = slideData?.slide ?? slideData;
                if (!s) {
                  console.warn('Received slide event without slide payload:', parsed);
                  continue;
                }
                if (!(typeof s.content === 'string' && s.content.trim().length > 0) && !(typeof s.title === 'string' && s.title.trim().length > 0)) {
                  // Ignore empty slides
                  continue;
                }

                const slide: Slide = {
                  id: Math.random().toString(36).substring(7),
                  title: s.title,
                  content: s.content || '',
                  html: s.html,
                  notes: s.notes,
                  layout: s.layout || 'default',
                  backgroundColor: s.backgroundColor,
                  textColor: s.textColor,
                  titleColor: s.titleColor,
                  background: s.background,
                  transition: s.transition,
                  image: s.image,
                  fragmentsAll: s.fragmentsAll,
                  autoAnimate: s.autoAnimate,
                  autoAnimateEasing: s.autoAnimateEasing,
                  autoAnimateDuration: s.autoAnimateDuration,
                  backgroundVideo: s.backgroundVideo,
                  backgroundIframe: s.backgroundIframe,
                  backgroundPosition: s.backgroundPosition,
                  backgroundRepeat: s.backgroundRepeat,
                  backgroundTransition: s.backgroundTransition,
                  dataState: s.dataState,
                  order: (slideData.slideNumber ?? 1) - 1
                };
                onSlide(slide, slideData.slideNumber ?? 1, slideData.totalSlides ?? 1);
              }
            } catch (e) {
              // Ignore non-JSON or partial lines; continue streaming
              continue;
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
