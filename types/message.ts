import { Slide } from './slide';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  slides?: Slide[];
  timestamp: Date;
  error?: string;
  isStreaming?: boolean;
}
