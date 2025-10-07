"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { Message } from '@/types/message';
import type { Slide } from '@/types/slide';

interface ChatContextType {
  messages: Message[];
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => string;
  updateMessage: (
    id: string,
    updates: Partial<Message> & { appendContent?: string; appendSlides?: Slide[] }
  ) => void;
  clearMessages: () => void;
  isGenerating: boolean;
  setIsGenerating: (value: boolean) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const addMessage = useCallback((message: Omit<Message, 'id' | 'timestamp'>) => {
    const newMessage: Message = {
      ...message,
      id: Math.random().toString(36).substring(7),
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage.id;
  }, []);

  const updateMessage = useCallback(
    (
      id: string,
      updates: Partial<Message> & { appendContent?: string; appendSlides?: Slide[] }
    ) => {
      setMessages(prev =>
        prev.map(msg => {
          if (msg.id !== id) return msg;

          const { appendContent, appendSlides, ...baseUpdates } = updates;
          const next: Message = { ...msg, ...baseUpdates } as Message;

          // Handle appendContent behavior
          if (typeof appendContent === 'string') {
            const sep = next.content && next.content.length > 0 ? '\n' : '';
            next.content = `${next.content || ''}${sep}${appendContent}`;
          }

          // Handle appendSlides behavior
          if (Array.isArray(appendSlides) && appendSlides.length > 0) {
            next.slides = [...(next.slides || []), ...appendSlides];
          }

          // Helper keys are excluded via destructuring above
          return next;
        })
      );
    },
    []
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return (
    <ChatContext.Provider value={{
      messages,
      addMessage,
      updateMessage,
      clearMessages,
      isGenerating,
      setIsGenerating,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
