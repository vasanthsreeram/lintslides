"use client";

import { useState, FormEvent } from 'react';
import { useChat } from '@/providers/ChatProvider';
import { useSlides } from '@/providers/SlideProvider';
import { useSlideGeneration } from '@/hooks/use-slide-generation';
import { parseSlides } from '@/lib/slide-parser';

export function InputForm() {
  const [input, setInput] = useState('');
  const { addMessage, updateMessage, isGenerating, setIsGenerating } = useChat();
  const { addSlides } = useSlides();
  const { generate } = useSlideGeneration();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isGenerating) return;

    const userMessage = input.trim();
    setInput('');

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
    });

    // Add assistant placeholder
    const assistantMessageId = Math.random().toString(36).substring(7);
    addMessage({
      role: 'assistant',
      content: '',
      isStreaming: true,
    });

    setIsGenerating(true);

    let fullContent = '';

    try {
      await generate(
        userMessage,
        (chunk: string) => {
          fullContent += chunk;
          updateMessage(assistantMessageId, {
            content: fullContent,
            isStreaming: true,
          });
        },
        () => {
          updateMessage(assistantMessageId, {
            content: fullContent,
            isStreaming: false,
          });

          // Parse slides
          const slides = parseSlides(fullContent);
          if (slides.length > 0) {
            addSlides(slides);
            updateMessage(assistantMessageId, {
              slides,
            });
          }

          setIsGenerating(false);
        }
      );
    } catch (error) {
      updateMessage(assistantMessageId, {
        error: error instanceof Error ? error.message : 'Unknown error',
        isStreaming: false,
      });
      setIsGenerating(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-3">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={isGenerating}
        placeholder="Describe the presentation you want to create..."
        className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={isGenerating || !input.trim()}
        className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isGenerating ? 'Generating...' : 'Generate'}
      </button>
    </form>
  );
}
