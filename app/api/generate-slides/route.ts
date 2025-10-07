import OpenAI from 'openai';
import { z } from 'zod';
import { SLIDE_GENERATION_SYSTEM_PROMPT, createSlidePrompt } from '@/lib/prompts';
import { CreateSlideSchemaJSON } from '@/lib/schemas';

// Schema for a single slide data object
const SlideDataSchema = z.object({
  title: z.string().optional().describe('The title of the slide'),
  content: z.string().describe('The content of the slide in markdown format with bullet points (use \\n for line breaks)'),
  notes: z.string().optional().describe('Detailed speaker notes with timing (~2 min), key talking points, and delivery tips'),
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
  transition: z.string().optional().describe('Reveal.js transition effect (e.g., slide, fade, zoom)')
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
    const { prompt } = await req.json();

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: 'Prompt is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'XAI_API_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Initialize OpenAI client configured for xAI
    const client = new OpenAI({
      apiKey: apiKey,
      baseURL: 'https://api.x.ai/v1',
    });

    // Create SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Request strict structured JSON using a JSON Schema, then stream slides to client
          const completion = await client.chat.completions.create({
            model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
            messages: [
              { role: 'system', content: SLIDE_GENERATION_SYSTEM_PROMPT },
              { role: 'user', content: createSlidePrompt(prompt) },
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
            max_tokens: Number(process.env.XAI_MAX_TOKENS ?? 4000),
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
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({
              type: 'error',
              error: error instanceof Error ? error.message : 'Failed to generate slides'
            })}\n\n`)
          );
        } finally {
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
