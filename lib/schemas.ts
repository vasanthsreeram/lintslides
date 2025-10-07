import { z } from 'zod';

// Schema for a single slide
export const SlideSchema = z.object({
  title: z.string().optional().describe('The title of the slide'),
  content: z.string().min(1).describe('The content of the slide in markdown format with bullet points'),
  html: z.string().optional().describe('Optional raw HTML snippet to render inside the slide (no scripts/styles, semantic tags only)'),
  notes: z.string().optional().describe('Detailed speaker notes with timing, key talking points, and delivery tips'),
  layout: z.enum(['default', 'title', 'two-column', 'image', 'quote']).default('default').describe('The layout type for the slide'),
  backgroundColor: z.string().optional().describe('Background color in hex format (e.g., #1a1a1a, #2c3e50)'),
  textColor: z.string().optional().describe('Text color in hex format (e.g., #ffffff, #ecf0f1)'),
  titleColor: z.string().optional().describe('Title color in hex format (e.g., #3498db, #e74c3c)'),
  image: z.object({
    url: z.string().describe('URL or path to the image'),
    position: z.enum(['background', 'inline']).describe('Whether the image is a background or inline'),
    size: z.enum(['cover', 'contain']).optional().describe('How the image should be sized'),
    alt: z.string().optional().describe('Alt text for accessibility'),
    role: z.enum(['background', 'subject']).optional().describe('Classify the image as background or subject'),
    align: z.enum(['left', 'right', 'center']).optional().describe('Subject image horizontal placement'),
    vAlign: z.enum(['top', 'middle', 'bottom']).optional().describe('Subject image vertical placement'),
    widthPercent: z.number().optional().describe('Subject image width percent for two-column layouts (e.g., 40)'),
    blur: z.number().optional().describe('Blur (px) applied to the image (or via overlay for background)')
  }).optional().describe('Image configuration for the slide'),
  transition: z.string().optional().describe('Reveal.js transition effect (e.g., slide, fade, zoom)'),
  // Advanced features
  fragmentsAll: z.boolean().optional().describe('If true, make each bullet item a fragment'),
  autoAnimate: z.boolean().optional().describe('Enable Reveal.js auto-animate for this slide'),
  autoAnimateEasing: z.string().optional().describe('Auto-animate easing, e.g., ease, ease-in-out'),
  autoAnimateDuration: z.number().optional().describe('Auto-animate duration in milliseconds'),
  backgroundVideo: z.string().optional().describe('Background video URL'),
  backgroundIframe: z.string().optional().describe('Background iframe URL'),
  backgroundPosition: z.string().optional().describe('Background position, e.g., center, 50% 50%'),
  backgroundRepeat: z.string().optional().describe('Background repeat, e.g., no-repeat, repeat'),
  backgroundTransition: z.string().optional().describe('Background transition type'),
  dataState: z.string().optional().describe('Custom slide state identifier')
}).extend({
  overlayColor: z.string().optional().describe('Overlay color for readability (default #000000)'),
  overlayOpacity: z.number().optional().describe('Overlay opacity 0..1 (default 0.35 for background images)'),
  overlayBlur: z.number().optional().describe('Backdrop blur (px) over the background for readability')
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
    html: {
      type: 'string',
      description: 'Optional raw HTML for inner slide layout (no scripts/styles)'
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
        },
        role: {
          type: 'string',
          enum: ['background', 'subject'],
          description: 'Classify the image as background (can be less clear) or subject (must be clear)'
        },
        align: {
          type: 'string',
          enum: ['left', 'right', 'center'],
          description: 'Subject image horizontal placement for layout'
        },
        vAlign: {
          type: 'string',
          enum: ['top', 'middle', 'bottom'],
          description: 'Subject image vertical placement for layout'
        },
        widthPercent: {
          type: 'number',
          description: 'Subject image width percent in two-column layout'
        },
        blur: {
          type: 'number',
          description: 'Blur (px) for the image (or overlay for background)'
        }
      },
      required: ['url', 'position']
    },
    transition: {
      type: 'string',
      description: 'Reveal.js transition effect (e.g., slide, fade, zoom, convex)'
    },
    fragmentsAll: {
      type: 'boolean',
      description: 'If true, make each bullet item a fragment'
    },
    autoAnimate: {
      type: 'boolean',
      description: 'Enable Reveal.js auto-animate for this slide'
    },
    autoAnimateEasing: {
      type: 'string',
      description: 'Auto-animate easing, e.g., ease, ease-in-out'
    },
    autoAnimateDuration: {
      type: 'number',
      description: 'Auto-animate duration in milliseconds'
    },
    backgroundVideo: {
      type: 'string',
      description: 'Background video URL'
    },
    backgroundIframe: {
      type: 'string',
      description: 'Background iframe URL'
    },
    backgroundPosition: {
      type: 'string',
      description: 'Background position, e.g., center, 50% 50%'
    },
    backgroundRepeat: {
      type: 'string',
      description: 'Background repeat, e.g., no-repeat, repeat'
    },
    backgroundTransition: {
      type: 'string',
      description: 'Background transition type'
    },
    dataState: {
      type: 'string',
      description: 'Custom slide state identifier'
    },
    overlayColor: {
      type: 'string',
      description: 'Overlay color for readability (default #000000)'
    },
    overlayOpacity: {
      type: 'number',
      description: 'Overlay opacity 0..1 (default 0.35 for background images)'
    },
    overlayBlur: {
      type: 'number',
      description: 'Backdrop blur (px) over background for readability'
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

// Agent decision for selecting actions based on user message
export const AgentDecisionSchema = z.object({
  action: z.enum(['edit', 'generate', 'clarify']).describe('What the assistant should do next'),
  targetSlideIndex: z.number().optional().describe('Zero-based index of the slide to edit'),
  editInstruction: z.string().optional().describe('The normalized edit instruction to apply to the target slide'),
  rationale: z.string().optional().describe('Short reasoning for traceability'),
  clarification: z.string().optional().describe('If action is clarify, the question to ask the user'),
});

export const AgentDecisionSchemaJSON = {
  type: 'object',
  properties: {
    action: { type: 'string', enum: ['edit', 'generate', 'clarify'], description: 'What the assistant should do next' },
    targetSlideIndex: { type: 'number', description: 'Zero-based index of the slide to edit' },
    editInstruction: { type: 'string', description: 'The normalized edit instruction to apply to the target slide' },
    rationale: { type: 'string', description: 'Short reasoning for traceability' },
    clarification: { type: 'string', description: 'If action is clarify, the question to ask the user' },
  },
  required: ['action'],
  additionalProperties: false,
};

// JSON Schema for updating an existing slide
export const UpdateSlideSchemaJSON = {
  type: 'object',
  properties: {
    slideId: {
      type: 'string',
      description: 'The ID of the slide to update'
    },
    updates: {
      type: 'object',
      description: 'Only include the fields that need to be updated',
      properties: SlideSchemaJSON.properties,
      additionalProperties: false,
    }
  },
  required: ['slideId', 'updates']
};
