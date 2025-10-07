"use client";

import { useEffect, useState, useRef } from 'react';
import { useSlides } from '@/providers/SlideProvider';
import { generateRevealHTML } from '@/lib/reveal-generator';

export function RevealPreview() {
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
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="flex-none border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Preview</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {slides.length > 0 ? `${slides.length} slides` : 'No slides yet'}
          </p>
        </div>

        {slides.length > 0 && (
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg transition-colors text-sm"
          >
            Download HTML
          </button>
        )}
      </div>

      {/* Preview */}
      <div className="flex-1 overflow-hidden p-4">
        {slides.length === 0 ? (
          <div className="h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg">
            <div className="text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                No slides yet
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Generate slides to see the preview here
              </p>
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            className="w-full h-full bg-white rounded-lg shadow-lg"
            sandbox="allow-scripts"
            title="Presentation Preview"
          />
        )}
      </div>
    </div>
  );
}
