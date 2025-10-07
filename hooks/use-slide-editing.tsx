import { useState, useCallback } from 'react';
import { Slide } from '@/types/slide';
import { useSlides } from '@/providers/SlideProvider';

export function useSlideEditing() {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { updateSlide } = useSlides();

  const editSlide = useCallback(async (
    slideId: string,
    currentSlide: Slide,
    userRequest: string
  ): Promise<Slide> => {
    setIsEditing(true);
    setError(null);

    try {
      const response = await fetch('/api/edit-slide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slideId,
          currentSlide,
          userRequest
        }),
      });

      if (!response.ok) {
        throw new Error('Edit failed');
      }

      const result = await response.json();

      // Apply updates to the slide
      const updatedSlide = {
        ...currentSlide,
        ...result.updates
      };

      updateSlide(slideId, result.updates);

      return updatedSlide;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Edit error:', err);
      throw err;
    } finally {
      setIsEditing(false);
    }
  }, [updateSlide]);

  return { editSlide, isEditing, error };
}
