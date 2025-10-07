# xAI Grok Integration Guide

## Overview

This guide covers integrating xAI's Grok API for LintSlides' slide generation. We're using **grok-4-fast** as the primary model for fast, high-quality presentation generation.

### Why Grok?

- **Speed**: grok-4-fast is optimized for rapid responses
- **Quality**: World-class text generation capabilities
- **Compatibility**: OpenAI-compatible API makes migration simple
- **Streaming**: Full SSE support for progressive generation
- **Structured Outputs**: Native support for formatted responses

---

## API Basics

### Authentication

```typescript
// Base URL
const XAI_BASE_URL = 'https://api.x.ai/v1';

// Headers
const headers = {
  'Authorization': `Bearer ${process.env.XAI_API_KEY}`,
  'Content-Type': 'application/json'
};
```

### Available Models

For LintSlides, we use:
- **grok-4-fast** (Primary): Fastest Grok 4 model, optimized for speed
- **grok-4** (Fallback): Full Grok 4 model for complex requests

Model IDs:
```typescript
const MODELS = {
  PRIMARY: 'grok-4-fast',
  FALLBACK: 'grok-4'
} as const;
```

---

## Implementation Approaches

### Option 1: Native Fetch (Recommended)

Direct API calls using native fetch - no dependencies.

```typescript
// lib/grok-client.ts

interface GrokMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GrokCompletionRequest {
  model: string;
  messages: GrokMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

export async function createGrokCompletion(
  messages: GrokMessage[],
  options: {
    stream?: boolean;
    temperature?: number;
    maxTokens?: number;
  } = {}
) {
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.XAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'grok-4-fast',
      messages,
      stream: options.stream ?? false,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4000,
    } satisfies GrokCompletionRequest),
  });

  if (!response.ok) {
    throw new Error(`Grok API error: ${response.status} ${response.statusText}`);
  }

  return response;
}
```

### Option 2: OpenAI SDK Compatibility

Use OpenAI SDK with Grok endpoint - familiar interface.

```typescript
// lib/grok-client.ts
import OpenAI from 'openai';

export const grokClient = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: 'https://api.x.ai/v1',
});

// Usage
const completion = await grokClient.chat.completions.create({
  model: 'grok-4-fast',
  messages: [
    { role: 'system', content: 'You are a presentation expert.' },
    { role: 'user', content: 'Create a slide about AI' }
  ],
  stream: true,
});
```

### Option 3: AI SDK Integration

Use Vercel's AI SDK for advanced features.

```bash
npm install @ai-sdk/xai ai
```

```typescript
// lib/grok-client.ts
import { xai } from '@ai-sdk/xai';
import { generateText, streamText } from 'ai';

export const grokModel = xai('grok-4-fast');

// Generate text
export async function generateSlides(prompt: string) {
  const { text } = await generateText({
    model: grokModel,
    prompt,
    temperature: 0.7,
    maxTokens: 4000,
  });

  return text;
}

// Stream text
export async function streamSlides(prompt: string) {
  const result = await streamText({
    model: grokModel,
    prompt,
    temperature: 0.7,
    maxTokens: 4000,
  });

  return result.toDataStreamResponse();
}
```

---

## Streaming Implementation

### Server-Sent Events (SSE)

For real-time slide generation, implement SSE streaming:

```typescript
// app/api/generate-slides/route.ts

import { createGrokCompletion } from '@/lib/grok-client';

export const runtime = 'edge'; // Optional: Use edge runtime

export async function POST(req: Request) {
  try {
    const { messages, prompt } = await req.json();

    // Create streaming response
    const grokResponse = await createGrokCompletion(
      [
        {
          role: 'system',
          content: SLIDE_GENERATION_SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      { stream: true }
    );

    // Create SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = grokResponse.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Parse SSE chunks
            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n').filter(line => line.trim() !== '');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);

                if (data === '[DONE]') {
                  controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                  continue;
                }

                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices[0]?.delta?.content || '';

                  if (content) {
                    // Forward to client
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
                    );
                  }
                } catch (e) {
                  console.error('Parse error:', e);
                }
              }
            }
          }
        } catch (error) {
          console.error('Stream error:', error);
          controller.error(error);
        } finally {
          reader.releaseLock();
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('API error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate slides' }),
      { status: 500 }
    );
  }
}
```

### Client-Side Hook

```typescript
// hooks/use-slide-generation.tsx

import { useState, useCallback } from 'react';

export function useSlideGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (
    prompt: string,
    onChunk: (content: string) => void,
    onComplete: () => void
  ) => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error('Generation failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body');
      }

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);

            if (data === '[DONE]') {
              onComplete();
              break;
            }

            try {
              const { content } = JSON.parse(data);
              onChunk(content);
            } catch (e) {
              console.error('Parse error:', e);
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  return { generate, isGenerating, error };
}
```

---

## Structured Outputs

Grok supports structured JSON responses. Use for consistent slide formatting:

```typescript
// lib/prompts.ts

export const SLIDE_SCHEMA = {
  type: 'object',
  properties: {
    slides: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'array', items: { type: 'string' } },
          notes: { type: 'string' },
          layout: {
            type: 'string',
            enum: ['default', 'title', 'two-column', 'image', 'quote']
          }
        },
        required: ['title', 'content']
      }
    }
  },
  required: ['slides']
};

// Request with schema
const completion = await createGrokCompletion(messages, {
  stream: false,
  // Note: Check xAI docs for latest structured output parameter
  // response_format: { type: 'json_object', schema: SLIDE_SCHEMA }
});
```

---

## Best Practices

### 1. Error Handling

```typescript
// lib/grok-client.ts

export class GrokError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = 'GrokError';
  }
}

export async function safeGrokRequest<T>(
  fn: () => Promise<T>,
  retries = 3
): Promise<T> {
  let lastError: Error | null = null;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');

      // Exponential backoff
      if (i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
      }
    }
  }

  throw new GrokError(
    `Failed after ${retries} attempts: ${lastError?.message}`,
  );
}
```

### 2. Rate Limiting

```typescript
// lib/rate-limiter.ts

export class RateLimiter {
  private requests: number[] = [];

  constructor(
    private maxRequests: number,
    private windowMs: number
  ) {}

  async acquire(): Promise<void> {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.windowMs);

    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0];
      const waitTime = this.windowMs - (now - oldestRequest);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return this.acquire();
    }

    this.requests.push(now);
  }
}

// Usage
const limiter = new RateLimiter(10, 60000); // 10 requests per minute

export async function rateLimitedGrokRequest<T>(
  fn: () => Promise<T>
): Promise<T> {
  await limiter.acquire();
  return fn();
}
```

### 3. Caching (Optional)

```typescript
// lib/cache.ts

interface CacheEntry<T> {
  value: T;
  expires: number;
}

export class SimpleCache<T> {
  private cache = new Map<string, CacheEntry<T>>();

  set(key: string, value: T, ttlMs: number): void {
    this.cache.set(key, {
      value,
      expires: Date.now() + ttlMs,
    });
  }

  get(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) return null;

    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }
}

// Usage (with user consent)
const responseCache = new SimpleCache<string>();

export async function cachedGeneration(prompt: string) {
  const cached = responseCache.get(prompt);
  if (cached) return cached;

  const result = await generateSlides(prompt);
  responseCache.set(prompt, result, 3600000); // 1 hour

  return result;
}
```

### 4. Prompt Engineering

```typescript
// lib/prompts.ts

export const SLIDE_GENERATION_SYSTEM_PROMPT = `You are an expert presentation designer and speaker coach. Create engaging, professional presentations with detailed speaker notes.

## Output Format
Generate slides in this exact structure:

---SLIDE---
# Slide Title
- Bullet point 1 (concise, impactful)
- Bullet point 2
- Bullet point 3

NOTES: Detailed speaker notes with timing (~2 min), key talking points, and delivery tips. Include transitions to next slide.
---END SLIDE---

## Guidelines
1. **Clarity**: Use simple, clear language. Avoid jargon unless necessary.
2. **Brevity**: Max 5 bullet points per slide. Each point should fit on one line.
3. **Structure**: Always include: Title slide → Agenda → Content → Summary → Q&A
4. **Visual**: Suggest image placements where helpful (use ![desc](placeholder) syntax)
5. **Notes**: Provide comprehensive speaker notes with:
   - Estimated timing (e.g., "~2 minutes")
   - Key talking points to emphasize
   - Transitions to next slide
   - Audience engagement tips

## Presentation Best Practices
- Start with a hook (question, statistic, story)
- Use the rule of 3 (three main points)
- Back claims with data when possible
- End with clear call-to-action
- Keep slides visual, not text-heavy

Generate professional, engaging content suitable for business presentations.`;

export function createSlidePrompt(userInput: string): string {
  return `Create a professional presentation about: ${userInput}

Requirements:
- Generate 5-8 slides
- Include title slide and summary/Q&A slide
- Add detailed speaker notes for each slide
- Suggest visual elements where appropriate
- Maintain consistent tone and style

Output format: Use the ---SLIDE--- structure specified in your instructions.`;
}

export function createRefinePrompt(
  slideContent: string,
  userFeedback: string
): string {
  return `Refine this slide based on user feedback.

Current slide:
${slideContent}

User feedback: ${userFeedback}

Update the slide while:
- Maintaining professional tone
- Keeping consistent with overall presentation
- Preserving the ---SLIDE--- format
- Including updated speaker notes

Output the revised slide only.`;
}
```

---

## Environment Setup

### .env.local

```bash
# xAI Grok Configuration
XAI_API_KEY=xai-your-api-key-here

# Model Configuration
AI_MODEL=grok-4-fast

# API Configuration (optional overrides)
XAI_BASE_URL=https://api.x.ai/v1
XAI_MAX_TOKENS=4000
XAI_TEMPERATURE=0.7

# Rate Limiting
XAI_MAX_REQUESTS_PER_MINUTE=10
```

### Environment Variables Helper

```typescript
// lib/env.ts

export const env = {
  xai: {
    apiKey: process.env.XAI_API_KEY!,
    baseUrl: process.env.XAI_BASE_URL || 'https://api.x.ai/v1',
    model: process.env.AI_MODEL || 'grok-4-fast',
    maxTokens: parseInt(process.env.XAI_MAX_TOKENS || '4000'),
    temperature: parseFloat(process.env.XAI_TEMPERATURE || '0.7'),
    maxRequestsPerMinute: parseInt(process.env.XAI_MAX_REQUESTS_PER_MINUTE || '10'),
  },
} as const;

// Validate on startup
export function validateEnv() {
  if (!env.xai.apiKey) {
    throw new Error('XAI_API_KEY is required');
  }

  if (!env.xai.apiKey.startsWith('xai-')) {
    console.warn('XAI_API_KEY should start with "xai-"');
  }
}
```

---

## Testing

### Unit Tests

```typescript
// lib/grok-client.test.ts

import { describe, it, expect, vi } from 'vitest';
import { createGrokCompletion } from './grok-client';

describe('Grok Client', () => {
  it('should create completion with correct parameters', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Test response' } }]
      })
    });

    global.fetch = mockFetch;

    await createGrokCompletion([
      { role: 'user', content: 'Test' }
    ]);

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.x.ai/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': expect.stringContaining('Bearer'),
        }),
      })
    );
  });

  it('should handle errors gracefully', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    await expect(
      createGrokCompletion([{ role: 'user', content: 'Test' }])
    ).rejects.toThrow('Grok API error: 500');
  });
});
```

### Integration Tests

```typescript
// app/api/generate-slides/route.test.ts

import { describe, it, expect } from 'vitest';
import { POST } from './route';

describe('POST /api/generate-slides', () => {
  it('should return SSE stream', async () => {
    const request = new Request('http://localhost:3000/api/generate-slides', {
      method: 'POST',
      body: JSON.stringify({
        prompt: 'Create a slide about AI',
      }),
    });

    const response = await POST(request);

    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(response.headers.get('cache-control')).toBe('no-cache');
  });
});
```

---

## Monitoring & Debugging

### Request Logging

```typescript
// lib/logger.ts

export class GrokLogger {
  log(event: string, data: any) {
    const timestamp = new Date().toISOString();
    console.log(JSON.stringify({
      timestamp,
      event,
      ...data,
    }));
  }

  logRequest(messages: any[], options: any) {
    this.log('grok_request', {
      messageCount: messages.length,
      model: options.model || 'grok-4-fast',
      stream: options.stream,
    });
  }

  logResponse(duration: number, tokenCount?: number) {
    this.log('grok_response', {
      duration,
      tokenCount,
    });
  }

  logError(error: Error) {
    this.log('grok_error', {
      message: error.message,
      stack: error.stack,
    });
  }
}

export const logger = new GrokLogger();
```

### Usage in API Route

```typescript
import { logger } from '@/lib/logger';

export async function POST(req: Request) {
  const startTime = Date.now();

  try {
    logger.logRequest(messages, { model: 'grok-4-fast', stream: true });

    const response = await createGrokCompletion(messages, { stream: true });

    logger.logResponse(Date.now() - startTime);

    return response;
  } catch (error) {
    logger.logError(error);
    throw error;
  }
}
```

---

## Performance Optimization

### 1. Connection Pooling

```typescript
// lib/fetch-pool.ts

class FetchPool {
  private agent: any;

  constructor() {
    // For Node.js environments
    if (typeof window === 'undefined') {
      const https = require('https');
      this.agent = new https.Agent({
        keepAlive: true,
        maxSockets: 10,
      });
    }
  }

  fetch(url: string, options: RequestInit) {
    return fetch(url, {
      ...options,
      // @ts-ignore
      agent: this.agent,
    });
  }
}

export const fetchPool = new FetchPool();
```

### 2. Request Batching

```typescript
// lib/batch-requests.ts

export class RequestBatcher {
  private queue: Array<{
    messages: any[];
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }> = [];

  private timeout: NodeJS.Timeout | null = null;

  async add(messages: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
      this.queue.push({ messages, resolve, reject });

      if (this.timeout) {
        clearTimeout(this.timeout);
      }

      this.timeout = setTimeout(() => this.flush(), 100);
    });
  }

  private async flush() {
    const batch = this.queue.splice(0);
    if (batch.length === 0) return;

    // Process batch
    // Implementation depends on use case
  }
}
```

---

## Migration Guide

### From OpenAI

```typescript
// Before (OpenAI)
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const completion = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello' }],
  stream: true,
});

// After (Grok)
import OpenAI from 'openai';

const grok = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: 'https://api.x.ai/v1',
});

const completion = await grok.chat.completions.create({
  model: 'grok-4-fast',
  messages: [{ role: 'user', content: 'Hello' }],
  stream: true,
});
```

### From Anthropic

```typescript
// Before (Anthropic)
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const message = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  messages: [{ role: 'user', content: 'Hello' }],
  stream: true,
});

// After (Grok) - using native fetch
const response = await createGrokCompletion([
  { role: 'user', content: 'Hello' }
], { stream: true });
```

---

## Troubleshooting

### Common Issues

1. **401 Unauthorized**
   - Check API key is correct and starts with `xai-`
   - Verify API key is set in environment variables
   - Ensure no extra whitespace in `.env.local`

2. **Rate Limiting (429)**
   - Implement exponential backoff
   - Use rate limiter (see Best Practices)
   - Consider upgrading API tier

3. **Streaming Connection Drops**
   - Add connection timeout handling
   - Implement reconnection logic
   - Check network stability

4. **Malformed Responses**
   - Validate API response format
   - Add error boundaries
   - Log unexpected responses

### Debug Mode

```typescript
// lib/debug.ts

export const DEBUG = process.env.NODE_ENV === 'development';

export function debugLog(...args: any[]) {
  if (DEBUG) {
    console.log('[DEBUG]', ...args);
  }
}

// Usage
debugLog('Grok request:', { model: 'grok-4-fast', messages });
```

---

## References

### Official Documentation
- [xAI Docs](https://docs.x.ai/)
- [xAI API Reference](https://docs.x.ai/docs/api-reference)
- [Streaming Guide](https://docs.x.ai/docs/guides/streaming-response)

### Community Resources
- [AI SDK xAI Provider](https://ai-sdk.dev/providers/ai-sdk-providers/xai)
- [Grok API Guide](https://latenode.com/blog/complete-guide-to-xais-grok-api-documentation-and-implementation)

### Model Information
- **grok-4-fast**: Optimized for speed, maintains high quality
- **grok-4**: Full model, best quality, slightly slower
- Knowledge cutoff: November 2024
- Context length: Up to 128,000 tokens

---

## Next Steps

1. ✅ Review this guide
2. ✅ Set up environment variables
3. ⬜ Implement basic Grok client (`lib/grok-client.ts`)
4. ⬜ Create streaming API route (`app/api/generate-slides/route.ts`)
5. ⬜ Build client-side hook (`hooks/use-slide-generation.tsx`)
6. ⬜ Test integration with sample prompts
7. ⬜ Add error handling and rate limiting
8. ⬜ Optimize for production

---

## Summary

**LintSlides** uses xAI's Grok API for fast, high-quality slide generation:

- **Model**: grok-4-fast (primary)
- **Method**: Streaming SSE responses
- **Integration**: Native fetch (OpenAI-compatible)
- **Features**: Structured outputs, error handling, rate limiting

Refer to this guide during implementation. For questions, check the official xAI documentation or the implementation examples above.
