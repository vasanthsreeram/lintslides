"use client";

import { useEffect, useState, useRef } from 'react';
import { useSlides } from '@/providers/SlideProvider';
import { generateRevealHTML } from '@/lib/reveal-generator';
import { slidesToMarkdown } from '@/lib/slide-parser';
import { Download, X, Presentation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { useSlideEditing } from '@/hooks/use-slide-editing';

interface RevealPreviewProps {
  onClose?: () => void;
}

export function RevealPreview({ onClose }: RevealPreviewProps) {
  const { slides, editingSlideId, setSelectedSlideId } = useSlides();
  const { editSlide } = useSlideEditing();
  const [html, setHtml] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const retryRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (slides.length > 0) {
      const revealHTML = generateRevealHTML(slides, 'black');
      setHtml(revealHTML);
    }
  }, [slides]);

  useEffect(() => {
    if (html && iframeRef.current) {
      const iframe = iframeRef.current;
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
      }
    }
  }, [html]);

  // Sync current slide selection from Reveal to app state
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const win = iframe.contentWindow as any;

    let cleanup: (() => void) | undefined;

    const attach = () => {
      try {
        if (!win || !win.Reveal) return false;
        const onChange = () => {
          try {
            const state = win.Reveal.getState?.() || {};
            const indexh = state.indexh ?? win.Reveal.getIndices?.().h ?? 0;
            const slide = slides[indexh];
            if (slide) setSelectedSlideId(slide.id);
            setCurrentIndex(indexh || 0);
            // Defer to allow DOM render
            setTimeout(() => { void checkOverflowAndRefit(); }, 180);
          } catch {}
        };

        // Initialize selection
        onChange();
        win.Reveal.on('slidechanged', onChange);
        cleanup = () => {
          try { win.Reveal.off?.('slidechanged', onChange); } catch {}
        };
        return true;
      } catch {
        return false;
      }
    };

    const interval = setInterval(() => {
      if (attach()) {
        clearInterval(interval);
      }
    }, 300);

    return () => {
      clearInterval(interval);
      if (cleanup) cleanup();
    };
  }, [slides, setSelectedSlideId]);

  // Check overflow inside iframe and trigger an auto-fit edit once per slide
  const checkOverflowAndRefit = async () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const win = iframe.contentWindow as any;
    const doc = iframe.contentDocument || win?.document;
    if (!doc || !win || !win.Reveal) return;
    try {
      const section = win.Reveal.getCurrentSlide?.();
      if (!section) return;
      const el = section as HTMLElement;
      const overflowY = el.scrollHeight > el.clientHeight + 4;
      const overflowX = el.scrollWidth > el.clientWidth + 4;
      if (!(overflowX || overflowY)) return;

      const slide = slides[currentIndex];
      if (!slide) return;
      const count = retryRef.current[slide.id] || 0;
      if (count >= 1) return; // only auto-refit once
      retryRef.current[slide.id] = count + 1;

      const instruction = 'Refit this slide to strictly fit within a 16:9 Reveal.js slide viewport with no overflow or clipping. Preserve meaning and images (keep image.url). Use compact HTML (set the html field) with two-column or stacked layout and reduce verbosity/font-size if needed.';
      try {
        await editSlide(slide.id, slide, instruction);
      } catch {
        // no-op
      }
    } catch {
      // ignore
    }
  };

  // When a slide is being edited, navigate to it and highlight it inside the iframe
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    // Clear previous highlights
    const clearHighlight = () => {
      const sections = doc.querySelectorAll('.reveal .slides section');
      sections.forEach((s) => {
        (s as HTMLElement).style.outline = '';
        (s as HTMLElement).style.outlineOffset = '';
      });
    };

    clearHighlight();

    if (!editingSlideId) return;

    const index = slides.findIndex((s) => s.id === editingSlideId);
    if (index < 0) return;

    // Navigate to the slide using Reveal API if available
    try {
      const win = iframe.contentWindow as any;
      if (win && win.Reveal && typeof win.Reveal.slide === 'function') {
        win.Reveal.slide(index);
      }
    } catch {}

    // Highlight the section element
    const sections = doc.querySelectorAll('.reveal .slides section');
    const target = sections[index] as HTMLElement | undefined;
    if (target) {
      target.style.outline = '3px solid #a855f7';
      target.style.outlineOffset = '-6px';
    }
  }, [editingSlideId, slides]);

  const handleDownload = () => {
    if (!html) return;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'presentation.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    if (!slides || slides.length === 0) return;
    const md = slidesToMarkdown(slides);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'presentation.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-none glass-strong border-b border-gray-200/50 px-6 py-4 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Presentation className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Slide Preview</h2>
            <p className="text-sm text-gray-600">
              {slides.length > 0 ? `${slides.length} ${slides.length === 1 ? 'slide' : 'slides'}` : 'No slides yet'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {editingSlideId && (
            <div className="glass-strong border border-purple-200/50 text-purple-700 text-xs px-3 py-1 rounded-full">
              Editing slide {slides.findIndex(s => s.id === editingSlideId) + 1}
            </div>
          )}
          {slides.length > 0 && (
            <div className="glass-strong border border-gray-200/60 text-gray-700 text-xs px-3 py-1 rounded-full">
              {currentIndex + 1}/{slides.length}
            </div>
          )}
          {slides.length > 0 && (
            <Button
              onClick={handleDownload}
              variant="outline"
              size="sm"
              className="glass hover:bg-white/90"
            >
              <Download className="h-4 w-4 mr-2" />
              Export HTML
            </Button>
          )}
          {slides.length > 0 && (
            <Button
              onClick={handleDownloadMarkdown}
              variant="outline"
              size="sm"
              className="glass hover:bg-white/90"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Markdown
            </Button>
          )}
          {onClose && (
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              className="hover:bg-gray-100/80"
            >
              <X className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>

      {/* Preview */}
      <div className="flex-1 overflow-hidden p-6 bg-gradient-to-br from-gray-50 to-gray-100/50">
        {slides.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center glass p-12 rounded-2xl"
            >
              <div className="mx-auto w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                <Presentation className="h-8 w-8 text-gray-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No slides yet
              </h3>
              <p className="text-sm text-gray-600 max-w-xs mx-auto">
                Generate slides from the chat to see them previewed here in real-time
              </p>
            </motion.div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full"
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="relative bg-white rounded-xl shadow-2xl border border-gray-200/50 w-full max-w-5xl"
                style={{ aspectRatio: '16 / 9' }}
              >
                <iframe
                  ref={iframeRef}
                  className="absolute inset-0 w-full h-full rounded-xl"
                  sandbox="allow-scripts allow-same-origin"
                  title="Presentation Preview"
                />
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
