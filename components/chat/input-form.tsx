"use client";

import { useState, FormEvent, KeyboardEvent } from 'react';
import { useChat } from '@/providers/ChatProvider';
import { useSlides } from '@/providers/SlideProvider';
import { useSlideGeneration } from '@/hooks/use-slide-generation';
import { parseSlides } from '@/lib/slide-parser';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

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

    const generatedSlides: any[] = [];

    try {
      await generate(
        userMessage,
        () => {}, // No longer using text content streaming
        (slide, slideNumber, totalSlides) => {
          // Add slide as it's generated
          generatedSlides.push(slide);
          addSlides([slide]);

          // Update message to show progress
          updateMessage(assistantMessageId, {
            slides: generatedSlides,
            isStreaming: true,
          });
        },
        () => {
          updateMessage(assistantMessageId, {
            content: `Generated ${generatedSlides.length} slides successfully!`,
            isStreaming: false,
            slides: generatedSlides,
          });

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

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 items-end">
      <div className="flex-1 relative">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
          placeholder="Describe the presentation you want to create..."
          rows={1}
          className="w-full px-4 py-3 pr-12 glass-strong text-gray-900 placeholder-gray-500 rounded-xl border border-gray-200/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 disabled:opacity-50 resize-none transition-all"
          style={{
            minHeight: '48px',
            maxHeight: '120px',
          }}
        />
        <div className="absolute right-2 bottom-2 text-xs text-gray-400">
          {isGenerating ? '' : 'Press Enter to send'}
        </div>
      </div>
      <Button
        type="submit"
        disabled={isGenerating || !input.trim()}
        className="h-12 px-6 glass-strong bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-medium rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Generating
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            Send
          </>
        )}
      </Button>
    </form>
  );
}
