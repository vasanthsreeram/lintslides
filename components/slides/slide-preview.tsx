"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSlides } from "@/providers/SlideProvider";
import { slidesToMarkdown } from "@/lib/slide-parser";
import { Button } from "@/components/ui/button";
import { Download, Presentation, X, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useSlideEditing } from "@/hooks/use-slide-editing";

interface SlidePreviewProps {
  onClose?: () => void;
}

export function SlidePreview({ onClose }: SlidePreviewProps) {
  const { slides, editingSlideId, setSelectedSlideId } = useSlides();
  const { editSlide } = useSlideEditing();
  const [currentIndex, setCurrentIndex] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const retryRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (slides.length === 0) return;
    if (currentIndex >= slides.length) setCurrentIndex(slides.length - 1);
    const slide = slides[currentIndex];
    setSelectedSlideId(slide?.id || null);
  }, [slides.length, currentIndex, setSelectedSlideId]);

  const toStableImageUrl = (url?: string, seed?: string) => {
    if (!url || !seed) return url || "";
    try {
      const u = new URL(url);
      // picsum: https://picsum.photos/800/600 -> https://picsum.photos/seed/{seed}/800/600
      if (u.hostname.includes('picsum.photos')) {
        if (!u.pathname.includes('/seed/')) {
          const parts = u.pathname.split('/').filter(Boolean);
          // Expect [width, height]
          if (parts.length >= 2) {
            const width = parts[0];
            const height = parts[1];
            return `${u.protocol}//${u.host}/seed/${encodeURIComponent(seed)}/${width}/${height}${u.search || ''}`;
          }
        }
        return url; // already seeded or unrecognized path
      }
      // unsplash random: add stable sig param to freeze selection
      if (u.hostname.includes('unsplash.com') && (u.pathname.includes('/random') || u.hostname.startsWith('source.'))) {
        if (!u.searchParams.has('sig')) u.searchParams.set('sig', seed);
        return u.toString();
      }
      return url;
    } catch {
      return url || "";
    }
  };

  const htmlDoc = useMemo(() => {
    const slide = slides[currentIndex];
    if (!slide) return "";

    const title = slide.title || "";
    const contentHtml = slide.html
      ? slide.html
      : (slide.content || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => (l.startsWith("- ") ? `<li>${l.slice(2)}</li>` : `<p>${l}</p>`))
          .join("");

    const bgColor = slide.backgroundColor || "#ffffff";
    const textColor = slide.textColor || "#0f172a";
    const titleColor = slide.titleColor || textColor;
    const overlayColor = slide.overlayColor || "#000000";
    const overlayOpacity = typeof slide.overlayOpacity === "number" ? slide.overlayOpacity : 0;

    const effectiveUrl = toStableImageUrl(slide.image?.url, slide.id);
    const imageBg = slide.image?.position === "background" && effectiveUrl
      ? `background-image: url('${effectiveUrl}'); background-size: ${slide.image?.size || "cover"}; background-position: center;`
      : "";

    const inlineImage = slide.image?.position === "inline" && effectiveUrl
      ? `<div class="inline-image ${slide.image.align || "right"}">
            <img src="${effectiveUrl}" alt="${slide.image.alt || ""}" />
         </div>`
      : "";

    // Minimal, Keynote-like aesthetic with system fonts
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      :root {
        --bg: ${bgColor};
        --fg: ${textColor};
        --title: ${titleColor};
      }
      html, body {
        margin: 0; height: 100%; width: 100%;
      }
      body {
        background: var(--bg);
        color: var(--fg);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        line-height: 1.3;
      }
      .slide {
        position: relative;
        height: 100vh;
        width: 100vw;
        overflow: hidden;
        ${imageBg}
      }
      .overlay { position:absolute; inset:0; background:${overlayColor}; opacity:${overlayOpacity}; }
      .content {
        position: relative;
        height: 100%; width: 100%;
        display: grid; grid-template-rows: auto 1fr; gap: 16px;
        padding: 48px 56px;
        box-sizing: border-box;
      }
      h1 { margin: 0; font-size: 48px; letter-spacing: -0.02em; color: var(--title); }
      h2 { margin: 0; font-size: 36px; letter-spacing: -0.01em; color: var(--title); }
      ul { margin: 0; padding-left: 22px; }
      li { margin: 10px 0; font-size: 20px; }
      p { margin: 8px 0; font-size: 20px; }
      .two-col { display: grid; grid-template-columns: 1fr 0.9fr; gap: 24px; align-items: center; }
      .inline-image { display:flex; }
      .inline-image.right { justify-content:flex-end; }
      .inline-image.left { justify-content:flex-start; }
      .inline-image.center { justify-content:center; }
      .inline-image img { max-width: 90%; max-height: 70vh; border-radius: 12px; box-shadow: 0 12px 30px rgba(0,0,0,0.15); }
      .markdown ul { list-style: disc; }
    </style>
  </head>
  <body>
    <div class="slide">
      ${overlayOpacity ? '<div class="overlay"></div>' : ''}
      <div class="content">
        ${title ? `<h1>${title}</h1>` : ''}
        <div class="body ${slide.layout === "two-column" ? "two-col" : ""}">
          ${inlineImage}
          <div class="markdown">${contentHtml}</div>
        </div>
      </div>
    </div>
  </body>
  </html>`;
  }, [slides, currentIndex]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(htmlDoc);
    doc.close();

    // After render, check overflow and auto-refit once
    const slide = slides[currentIndex];
    if (!slide) return;
    setTimeout(() => {
      try {
        const container = doc.querySelector('.content') as HTMLElement | null;
        const box = container || doc.documentElement;
        const overflows = box.scrollHeight > box.clientHeight + 4 || box.scrollWidth > box.clientWidth + 4;
        if (!overflows) return;
        const count = retryRef.current[slide.id] || 0;
        if (count >= 1) return; // only auto-refit once
        retryRef.current[slide.id] = count + 1;
        const instruction = 'Refit this slide for a strict 16:9 presentation viewport with no overflow or clipping. Keep meaning and any existing image.url. Return a compact html layout in the html field using minimal inline styles and a clean, Apple Keynote-like aesthetic.';
        void editSlide(slide.id, slide, instruction);
      } catch {}
    }, 150);
  }, [htmlDoc, slides, currentIndex, editSlide]);

  const handlePrev = () => {
    setCurrentIndex((i) => Math.max(0, i - 1));
  };
  const handleNext = () => {
    setCurrentIndex((i) => Math.min(slides.length - 1, i + 1));
  };

  const handleDownloadMarkdown = () => {
    if (slides.length === 0) return;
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
          {slides.length > 0 && (
            <div className="glass-strong border border-gray-200/60 text-gray-700 text-xs px-3 py-1 rounded-full">
              {currentIndex + 1}/{slides.length}
            </div>
          )}
          {slides.length > 0 && (
            <Button onClick={handleDownloadMarkdown} variant="outline" size="sm" className="glass hover:bg-white/90">
              <Download className="h-4 w-4 mr-2" />
              Export Markdown
            </Button>
          )}
          {onClose && (
            <Button onClick={onClose} variant="ghost" size="icon" className="hover:bg-gray-100/80">
              <X className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-6 bg-gradient-to-br from-gray-50 to-gray-100/50">
        {slides.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="text-center glass p-12 rounded-2xl">
              <div className="mx-auto w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                <Presentation className="h-8 w-8 text-gray-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No slides yet</h3>
              <p className="text-sm text-gray-600 max-w-xs mx-auto">Generate slides from the chat to see them here</p>
            </motion.div>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
            <div className="w-full h-full flex items-center justify-center">
              <div className="relative bg-white rounded-xl shadow-2xl border border-gray-200/50 w-full max-w-5xl" style={{ aspectRatio: '16 / 9' }}>
                <iframe ref={iframeRef} className="absolute inset-0 w-full h-full rounded-xl" sandbox="allow-same-origin" title="Slide Preview" />
                {/* Nav controls */}
                {slides.length > 1 && (
                  <>
                    <button onClick={handlePrev} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white shadow" aria-label="Previous slide">
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button onClick={handleNext} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white shadow" aria-label="Next slide">
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
