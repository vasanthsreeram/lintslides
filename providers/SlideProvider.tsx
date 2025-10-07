"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { Slide, Presentation } from '@/types/slide';

interface SlideContextType {
  slides: Slide[];
  presentation: Presentation | null;
  planTitles: string[];
  lastTopic: string | null;
  addSlides: (slides: Slide[]) => void;
  updateSlide: (id: string, updates: Partial<Slide>) => void;
  deleteSlide: (id: string) => void;
  clearSlides: () => void;
  setPresentation: (presentation: Presentation) => void;
  setPlanTitles: (titles: string[]) => void;
  setLastTopic: (topic: string | null) => void;
  editingSlideId?: string | null;
  setEditingSlideId: (id: string | null) => void;
  selectedSlideId?: string | null;
  setSelectedSlideId: (id: string | null) => void;
}

const SlideContext = createContext<SlideContextType | undefined>(undefined);

export function SlideProvider({ children }: { children: React.ReactNode }) {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [planTitles, setPlanTitles] = useState<string[]>([]);
  const [lastTopic, setLastTopic] = useState<string | null>(null);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [selectedSlideId, setSelectedSlideId] = useState<string | null>(null);

  const addSlides = useCallback((newSlides: Slide[]) => {
    setSlides(prev => [...prev, ...newSlides]);
  }, []);

  const updateSlide = useCallback((id: string, updates: Partial<Slide>) => {
    setSlides(prev =>
      prev.map(slide => slide.id === id ? { ...slide, ...updates } : slide)
    );
  }, []);

  const deleteSlide = useCallback((id: string) => {
    setSlides(prev => prev.filter(slide => slide.id !== id));
  }, []);

  const clearSlides = useCallback(() => {
    setSlides([]);
  }, []);

  return (
    <SlideContext.Provider value={{
      slides,
      presentation,
      planTitles,
      lastTopic,
      addSlides,
      updateSlide,
      deleteSlide,
      clearSlides,
      setPresentation,
      setPlanTitles,
      setLastTopic,
      editingSlideId,
      setEditingSlideId,
      selectedSlideId,
      setSelectedSlideId,
    }}>
      {children}
    </SlideContext.Provider>
  );
}

export function useSlides() {
  const context = useContext(SlideContext);
  if (context === undefined) {
    throw new Error('useSlides must be used within a SlideProvider');
  }
  return context;
}
