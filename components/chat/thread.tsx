"use client";

import { useEffect, useRef } from 'react';
import { useChat } from '@/providers/ChatProvider';
import { Message } from './message';
import { InputForm } from './input-form';

export function Thread() {
  const { messages } = useChat();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-none border-b border-gray-200 dark:border-gray-800 px-6 py-4 bg-white dark:bg-gray-900">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">LintSlides</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">AI-Powered Presentation Generator</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-md">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Welcome to LintSlides
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Describe the presentation you want to create, and I'll generate professional slides with detailed speaker notes.
              </p>
              <div className="mt-6 space-y-2 text-sm text-gray-500 dark:text-gray-500">
                <p className="font-medium">Try something like:</p>
                <ul className="space-y-1">
                  <li>"Create a 5-slide pitch deck about AI in healthcare"</li>
                  <li>"Make a presentation on climate change solutions"</li>
                  <li>"Generate slides for a product launch presentation"</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="flex-none border-t border-gray-200 dark:border-gray-800 px-6 py-4 bg-white dark:bg-gray-900">
        <InputForm />
      </div>
    </div>
  );
}
