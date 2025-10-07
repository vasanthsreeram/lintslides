"use client";

import { Message as MessageType } from '@/types/message';

interface MessageProps {
  message: MessageType;
}

export function Message({ message }: MessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] ${isUser ? 'order-2' : 'order-1'}`}>
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
            isUser
              ? 'bg-blue-500 text-white'
              : 'bg-purple-500 text-white'
          }`}>
            {isUser ? 'Y' : 'AI'}
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {isUser ? 'You' : 'Assistant'}
          </span>
        </div>

        <div className={`rounded-lg px-4 py-3 ${
          isUser
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
        }`}>
          <div className="whitespace-pre-wrap break-words">
            {message.content}
          </div>

          {message.isStreaming && (
            <div className="mt-2 flex items-center gap-1">
              <div className="w-2 h-2 bg-current rounded-full animate-pulse" />
              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
            </div>
          )}

          {message.error && (
            <div className="mt-2 text-sm text-red-400">
              Error: {message.error}
            </div>
          )}
        </div>

        {message.slides && message.slides.length > 0 && (
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Generated {message.slides.length} slides
          </div>
        )}
      </div>
    </div>
  );
}
