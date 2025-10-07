"use client";

import { useEffect, useState, useRef } from 'react';
import { useSlides } from '@/providers/SlideProvider';
import { generateRevealHTML } from '@/lib/reveal-generator';
import { Download, X, Presentation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

interface RevealPreviewProps {
  onClose?: () => void;
}

export function RevealPreview({ onClose }: RevealPreviewProps) {
  const { slides } = useSlides();
  const [html, setHtml] = useState<string>('');
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
            <iframe
              ref={iframeRef}
              className="w-full h-full bg-white rounded-xl shadow-2xl border border-gray-200/50"
              sandbox="allow-scripts allow-same-origin"
              title="Presentation Preview"
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
