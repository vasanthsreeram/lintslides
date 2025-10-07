import { useState, useCallback } from 'react';
import { Slide } from '@/types/slide';

type ContextFile = { name: string; url: string; type: string; size?: number };

export function useSlideGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (
    prompt: string,
    onPlan: (plan: any) => void | Promise<void>,
    onSlide: (slide: Slide, slideNumber: number, totalSlides: number) => void,
    onComplete: () => void,
    onStatus?: (status: string) => void,
    contextFiles?: ContextFile[]
  ) => {
    setIsGenerating(true);
    setError(null);

    try {
      // 1) Plan the slides first
      const planResp = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, contextFiles }),
      });
      if (!planResp.ok) {
        try {
          const errPayload = await planResp.json();
          throw new Error(errPayload?.error || 'Planning failed');
        } catch {
          throw new Error('Planning failed');
        }
      }
      const plan = await planResp.json();
      await onPlan?.(plan);
      const titles: string[] = Array.isArray(plan?.slides) ? plan.slides.map((s: any) => s.title) : [];
      const total = (typeof plan?.totalSlides === 'number' && plan.totalSlides) || titles.length || 1;

      // 2) Generate slides one-by-one
      for (let i = 1; i <= total; i++) {
        onStatus?.(`Creating slide ${i}/${total}…`);
        const singleResp = await fetch('/api/generate-slide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, plan: Array.isArray(plan?.slides) ? plan.slides : titles.map(t => ({ title: t })), slideNumber: i, contextFiles }),
        });

        if (!singleResp.ok) {
          try {
            const errPayload = await singleResp.json();
            throw new Error(errPayload?.error || `Generation failed for slide ${i}`);
          } catch {
            throw new Error(`Generation failed for slide ${i}`);
          }
        }

        const slideData = await singleResp.json();
        const s = slideData?.slide ?? slideData;
        if (!s) continue;
        if (!(typeof s.content === 'string' && s.content.trim().length > 0) && !(typeof s.title === 'string' && s.title.trim().length > 0) && !(typeof s.html === 'string' && s.html.trim().length > 0)) {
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
          order: (slideData.slideNumber ?? i) - 1,
        };

        onSlide(slide, slideData.slideNumber ?? i, slideData.totalSlides ?? total);
      }
      onComplete();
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
