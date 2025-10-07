import OpenAI from 'openai';
import { z } from 'zod';
import { SLIDE_GENERATION_SYSTEM_PROMPT, createSlidePrompt } from '@/lib/prompts';
import { CreateSlideSchemaJSON } from '@/lib/schemas';

// Schema for a single slide data object
const SlideDataSchema = z.object({
  title: z.string().optional().describe('The title of the slide'),
  content: z.string().describe('The content of the slide in markdown format with bullet points (use \\n for line breaks)'),
  notes: z.string().optional().describe('High-quality speaker notes with: Hook, Objective, Key Talking Points (mapped to bullets), Evidence/Example, explicit Transition to next slide, Timing (30–90s), and Delivery Tips (tone, emphasis, pace).'),
  layout: z.enum(['default', 'title', 'two-column', 'image', 'quote']).default('default').describe('The layout type for the slide'),
  backgroundColor: z.string().optional().describe('Background color in hex format (e.g., #1a1a1a, #2c3e50)'),
  textColor: z.string().optional().describe('Text color in hex format (e.g., #ffffff, #ecf0f1)'),
  titleColor: z.string().optional().describe('Title color in hex format (e.g., #3498db, #e74c3c)'),
  image: z.object({
    url: z.string().describe('URL or path to the image'),
    position: z.enum(['background', 'inline']).describe('Whether the image is a background or inline'),
    size: z.enum(['cover', 'contain']).optional().describe('How the image should be sized'),
    alt: z.string().optional().describe('Alt text for accessibility')
  }).optional().describe('Image configuration for the slide'),
  backgroundPosition: z.string().optional().describe('Background position, e.g., center, 50% 50%'),
  backgroundRepeat: z.string().optional().describe('Background repeat, e.g., no-repeat, repeat')
});

// Schema for a complete slide with metadata
const SlideSchema = z.object({
  slideNumber: z.number().describe('The sequential number of this slide (1-indexed)'),
  totalSlides: z.number().describe('The total number of slides in the presentation'),
  slide: SlideDataSchema
});

// Schema for the complete presentation
const PresentationSchema = z.object({
  slides: z.array(SlideSchema).describe('Array of all slides in the presentation')
});

export async function POST(req: Request) {
  try {
    const { prompt, stream: shouldStream, contextFiles } = await req.json();

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: 'Prompt is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.XAI_API_KEY;

    // Helper: local mock slides for development or fallback
    const buildMock = (topic: string) => {
      const total = 5;
      const mk = (n: number, t: string, items: string[]) => ({
        slideNumber: n,
        totalSlides: total,
        slide: {
          title: t,
          content: items.map((i) => `- ${i}`).join('\n'),
          notes: `~1 min. Key points for ${t}.`,
          layout: n === 1 ? 'title' : (n === total ? 'quote' : 'default'),
          backgroundColor: n === 1 ? '#111827' : '#ffffff',
          textColor: n === 1 ? '#ffffff' : '#0f172a',
          titleColor: n === 1 ? '#60a5fa' : '#111827',
        },
      });
      return {
        slides: [
          mk(1, `Introducing ${topic}`, ['Why it matters', 'What we will cover', 'Who it is for']),
          mk(2, 'Agenda', ['Overview', 'Key ideas', 'Examples', 'Wrap-up']),
          mk(3, 'Key Idea #1', ['Short, scannable bullets', 'One idea per line', 'Keep it visual']),
          mk(4, 'Key Idea #2', ['Use contrast for readability', 'Prefer succinct wording', 'Show, don\'t tell']),
          mk(5, 'Summary & Next Steps', ['Recap the takeaways', 'Invite questions', 'Suggest a clear action']),
        ],
      };
    };

    // Initialize OpenAI client configured for xAI (if available)
    const client = apiKey
      ? new OpenAI({ apiKey: apiKey, baseURL: 'https://api.x.ai/v1' })
      : null;

    // Build optional attachments context
    const attachments = Array.isArray(contextFiles) && contextFiles.length
      ? `\n\nAttached media/files (may inform content and can be referenced via their URLs):\n${contextFiles.map((f: any, i: number) => `  ${i + 1}. ${f.name} — ${f.type || 'file'} ${f.url ? `(served at ${f.url})` : ''}`).join('\n')}`
      : '';

    // If non-streaming requested, return a single JSON payload
    if (!shouldStream) {
      try {
        if (!client) {
          const mock = buildMock(prompt);
          return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
        }
        const maxTokensEnv = process.env.XAI_MAX_TOKENS;
        const completion = await client.chat.completions.create({
          model: process.env.AI_MODEL || 'grok-4-fast-reasoning',
          messages: [
            { role: 'system', content: SLIDE_GENERATION_SYSTEM_PROMPT },
            { role: 'user', content: createSlidePrompt(`${prompt}${attachments}`) },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'PresentationSlides',
              schema: {
                type: 'object',
                properties: {
                  slides: {
                    type: 'array',
                    items: CreateSlideSchemaJSON,
                    description: 'Array of all slides in the presentation',
                  },
                },
                required: ['slides'],
              },
              strict: true,
            },
          },
          temperature: Number(process.env.XAI_TEMPERATURE ?? 0.7),
          ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) {
          return new Response(
            JSON.stringify({ error: 'No content in response' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const parsed = JSON.parse(content);
        return new Response(JSON.stringify(parsed), {
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (error) {
        console.error('Generation error (batch):', error);
        // Fallback to mock content in case of provider error
        const mock = buildMock(prompt);
        return new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } });
      }
    }

    // Create SSE stream (shouldStream === true)
    const encoder = new TextEncoder();
    const sseStream = new ReadableStream({
      async start(controller) {
        try {
          // Request strict structured JSON using a JSON Schema, then stream slides to client
          if (!client) {
            const mock = buildMock(prompt);
            for (const slideData of mock.slides) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'slide', data: slideData })}\n\n`));
              await new Promise((r) => setTimeout(r, 60));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            return;
          }
          const maxTokensEnv = process.env.XAI_MAX_TOKENS;
          const completion = await client.chat.completions.create({
            model: process.env.AI_MODEL || 'grok-4-fast-reasoning',
            messages: [
              { role: 'system', content: SLIDE_GENERATION_SYSTEM_PROMPT },
              { role: 'user', content: createSlidePrompt(`${prompt}${attachments}`) },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'PresentationSlides',
                schema: {
                  type: 'object',
                  properties: {
                    slides: {
                      type: 'array',
                      items: CreateSlideSchemaJSON,
                      description: 'Array of all slides in the presentation',
                    },
                  },
                  required: ['slides'],
                },
                strict: true,
              },
            },
            temperature: Number(process.env.XAI_TEMPERATURE ?? 0.7),
            ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
          });

          const content = completion.choices[0]?.message?.content;
          if (!content) throw new Error('No content in response');

          const parsed = JSON.parse(content);
          const presentation = PresentationSchema.parse(parsed);
          if (!presentation?.slides?.length) throw new Error('No slides generated');

          for (const slideData of presentation.slides) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'slide', data: slideData })}\n\n`)
            );
            await new Promise(r => setTimeout(r, 80));
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          console.error('Generation error:', error);
          // Fallback to mocked streaming slides
          try {
            const mock = buildMock(prompt);
            for (const slideData of mock.slides) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'slide', data: slideData })}\n\n`));
              await new Promise((r) => setTimeout(r, 60));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          } catch {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'error', error: 'Failed to generate slides' })}\n\n`)
            );
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(sseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('API error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to generate slides'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
