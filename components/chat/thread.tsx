"use client";

import { useEffect, useRef } from 'react';
import { useChat } from '@/providers/ChatProvider';
import { useSlides } from '@/providers/SlideProvider';
import { Message } from './message';
import { InputForm } from './input-form';
import { PanelRightClose, PanelRightOpen, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

interface ThreadProps {
  onTogglePreview?: () => void;
  previewOpen?: boolean;
}

export function Thread({ onTogglePreview, previewOpen = true }: ThreadProps) {
  const { messages, isGenerating } = useChat();
  const { editingSlideId, slides } = useSlides();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-white to-gray-50/50">
      {/* Header */}
      <div className="flex-none glass-strong border-b border-gray-200/50 px-6 py-4 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              LintSlides
            </h1>
            <p className="text-sm text-gray-600 mt-1">AI-Powered Presentation Generator</p>
          </div>
          {onTogglePreview && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onTogglePreview}
              className="hover:bg-gray-100/80"
              title={previewOpen ? "Hide preview" : "Show preview"}
            >
              {previewOpen ? (
                <PanelRightClose className="h-5 w-5" />
              ) : (
                <PanelRightOpen className="h-5 w-5" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4 space-y-6">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-md glass p-8 rounded-2xl"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Welcome to LintSlides
              </h2>
              <p className="text-gray-600">
                Describe the presentation you want to create, and I'll generate professional slides with detailed speaker notes.
              </p>
              <div className="mt-6 space-y-2 text-sm text-gray-500">
                <p className="font-medium">Try something like:</p>
                <ul className="space-y-2 text-left">
                  <li className="glass-strong p-2 rounded-lg">"Create a 5-slide pitch deck about AI in healthcare"</li>
                  <li className="glass-strong p-2 rounded-lg">"Make a presentation on climate change solutions"</li>
                  <li className="glass-strong p-2 rounded-lg">"Generate slides for a product launch presentation"</li>
                </ul>
              </div>
            </motion.div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Message message={message} />
              </motion.div>
            ))}
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-gray-500"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">
                  {editingSlideId
                    ? `Editing slide ${Math.max(1, (slides.findIndex(s => s.id === editingSlideId) + 1))}...`
                    : 'Generating slides...'}
                </span>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="flex-none glass-strong border-t border-gray-200/50 px-6 py-4 backdrop-blur-sm">
        <InputForm />
      </div>
    </div>
  );
}
