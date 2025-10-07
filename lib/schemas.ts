import { z } from 'zod';

// Schema for a single slide
export const SlideSchema = z.object({
  title: z.string().optional().describe('The title of the slide'),
  content: z.string().describe('The content of the slide in markdown format with bullet points'),
  notes: z.string().optional().describe('Detailed speaker notes with timing, key talking points, and delivery tips'),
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

// Schema for creating a slide (includes slide number for tracking)
export const CreateSlideSchema = z.object({
  slideNumber: z.number().describe('The sequential number of this slide (1-indexed)'),
  totalSlides: z.number().describe('The total number of slides that will be generated'),
  slide: SlideSchema.describe('The slide data')
});

// Schema for updating an existing slide
export const UpdateSlideSchema = z.object({
  slideId: z.string().describe('The ID of the slide to update'),
  updates: SlideSchema.partial().describe('The fields to update on the slide')
});

// Schema for the full presentation generation
export const PresentationGenerationSchema = z.object({
  action: z.enum(['create_slide', 'update_slide', 'complete']).describe('The action to perform'),
  data: z.union([CreateSlideSchema, UpdateSlideSchema, z.object({})]).describe('The data for the action')
});

// Type exports
export type SlideSchemaType = z.infer<typeof SlideSchema>;
export type CreateSlideSchemaType = z.infer<typeof CreateSlideSchema>;
export type UpdateSlideSchemaType = z.infer<typeof UpdateSlideSchema>;
export type PresentationGenerationSchemaType = z.infer<typeof PresentationGenerationSchema>;

// JSON Schema for AI model
export const SlideSchemaJSON = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'The title of the slide'
    },
    content: {
      type: 'string',
      description: 'The content of the slide in markdown format with bullet points'
    },
    notes: {
      type: 'string',
      description: 'Detailed speaker notes with timing (~2 min), key talking points, and delivery tips'
    },
    layout: {
      type: 'string',
      enum: ['default', 'title', 'two-column', 'image', 'quote'],
      description: 'The layout type for the slide'
    },
    backgroundColor: {
      type: 'string',
      description: 'Background color in hex format (e.g., #1a1a1a, #2c3e50)'
    },
    textColor: {
      type: 'string',
      description: 'Text color in hex format (e.g., #ffffff, #ecf0f1)'
    },
    titleColor: {
      type: 'string',
      description: 'Title color in hex format (e.g., #3498db, #e74c3c)'
    },
    image: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL or path to the image (use placeholder like https://picsum.photos/800/600 if needed)'
        },
        position: {
          type: 'string',
          enum: ['background', 'inline'],
          description: 'Whether the image is a background or inline'
        },
        size: {
          type: 'string',
          enum: ['cover', 'contain'],
          description: 'How the image should be sized'
        },
        alt: {
          type: 'string',
          description: 'Alt text for accessibility'
        }
      },
      required: ['url', 'position']
    },
    transition: {
      type: 'string',
      description: 'Reveal.js transition effect (e.g., slide, fade, zoom, convex)'
    }
  },
  required: ['content']
};

export const CreateSlideSchemaJSON = {
  type: 'object',
  properties: {
    slideNumber: {
      type: 'number',
      description: 'The sequential number of this slide (1-indexed)'
    },
    totalSlides: {
      type: 'number',
      description: 'The total number of slides that will be generated'
    },
    slide: SlideSchemaJSON
  },
  required: ['slideNumber', 'totalSlides', 'slide']
};
