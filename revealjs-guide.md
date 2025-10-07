# Reveal.js AI Slide Generator - Technical Guide

## Project Overview

An AI-powered slide generation application that combines a chat interface with live Reveal.js preview. Users interact with an AI assistant to generate presentation slides and speaker scripts through natural language conversations.

### Core Features
1. **Chat Interface** - Natural language interaction for slide generation
2. **Live Preview** - Real-time Reveal.js slide preview in side panel
3. **Script Generation** - AI-generated presenter notes and scripts
4. **Streaming Responses** - Progressive slide generation with live updates
5. **Export Capability** - Download complete HTML presentations

---

## Architecture Overview

### Tech Stack
- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Animations**: Framer Motion
- **Presentation**: Reveal.js
- **State Management**: React Context API
- **AI Integration**: Direct API calls (no LangChain/LangGraph)

### Project Structure
```
lintslides/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Main entry point
│   │   ├── layout.tsx                  # Root layout
│   │   ├── globals.css                 # Global styles
│   │   └── api/
│   │       └── generate-slides/
│   │           └── route.ts            # Streaming API endpoint
│   │
│   ├── components/
│   │   ├── chat/
│   │   │   ├── thread.tsx              # Main chat container
│   │   │   ├── message.tsx             # Message components
│   │   │   ├── input-form.tsx          # Chat input with file upload
│   │   │   └── slide-thumbnail.tsx     # Inline slide previews
│   │   │
│   │   ├── slides/
│   │   │   ├── reveal-preview.tsx      # Reveal.js iframe preview
│   │   │   ├── slide-editor.tsx        # Manual slide editing
│   │   │   └── script-viewer.tsx       # Speaker notes/script
│   │   │
│   │   ├── artifact/
│   │   │   ├── provider.tsx            # Artifact context
│   │   │   └── slot.tsx                # Portal-based rendering
│   │   │
│   │   └── ui/                         # shadcn components
│   │       ├── button.tsx
│   │       ├── input.tsx
│   │       ├── textarea.tsx
│   │       └── ...
│   │
│   ├── hooks/
│   │   ├── use-slide-generation.tsx    # Streaming hook
│   │   ├── use-file-upload.tsx         # File upload handler
│   │   └── use-artifact.tsx            # Artifact system
│   │
│   ├── providers/
│   │   ├── SlideProvider.tsx           # Slide state management
│   │   └── ChatProvider.tsx            # Chat state management
│   │
│   └── lib/
│       ├── reveal-generator.ts         # Generate reveal.js HTML
│       ├── markdown-parser.ts          # Parse slide markdown
│       ├── script-generator.ts         # Generate presenter scripts
│       └── utils.ts                    # Utility functions
│
├── public/
│   └── reveal/                         # Reveal.js assets
│
└── package.json
```

---

## Key Implementation Details

### 1. Chat Interface with Streaming

#### Provider Architecture
```typescript
// src/providers/ChatProvider.tsx
interface ChatContextType {
  messages: Message[];
  isGenerating: boolean;
  error: Error | null;
  submit: (input: string, files?: File[]) => Promise<void>;
  stop: () => void;
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const submit = async (input: string, files?: File[]) => {
    setIsGenerating(true);
    setError(null);

    // Add user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
      files,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/generate-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          input
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error('Generation failed');

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      let assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(Boolean);

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));

            if (data.type === 'content') {
              assistantMessage.content += data.delta;
              setMessages(prev =>
                prev.map(m => m.id === assistantMessage.id ? { ...assistantMessage } : m)
              );
            } else if (data.type === 'slide') {
              assistantMessage.slides = [...(assistantMessage.slides || []), data.slide];
              setMessages(prev =>
                prev.map(m => m.id === assistantMessage.id ? { ...assistantMessage } : m)
              );
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err as Error);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const stop = () => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
  };

  return (
    <ChatContext.Provider value={{ messages, isGenerating, error, submit, stop }}>
      {children}
    </ChatContext.Provider>
  );
}
```

#### API Route with Streaming
```typescript
// src/app/api/generate-slides/route.ts
export async function POST(req: Request) {
  const { messages, input } = await req.json();

  const encoder = new TextEncoder();
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // Start generation in background
  (async () => {
    try {
      // Call AI API (OpenAI, Anthropic, etc.)
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            {
              role: 'system',
              content: SYSTEM_PROMPT // See prompts section below
            },
            ...messages.map(m => ({ role: m.role, content: m.content })),
          ],
          stream: true,
        }),
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            const parsed = JSON.parse(data);
            const delta = parsed.choices[0]?.delta?.content || '';

            if (delta) {
              // Send content updates
              await writer.write(
                encoder.encode(`data: ${JSON.stringify({ type: 'content', delta })}\n\n`)
              );

              // Parse for slide markers
              if (delta.includes('---SLIDE---')) {
                const slide = parseSlide(buffer);
                await writer.write(
                  encoder.encode(`data: ${JSON.stringify({ type: 'slide', slide })}\n\n`)
                );
              }
            }
          }
        }
      }
    } catch (error) {
      await writer.write(
        encoder.encode(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`)
      );
    } finally {
      await writer.close();
    }
  })();

  return new Response(stream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

---

### 2. Artifact System for Reveal.js Preview

#### Artifact Provider (Portal-based)
```typescript
// src/components/artifact/provider.tsx
type ArtifactContext = {
  open: [string | null, (id: string | null) => void];
  mounted: [string | null, (id: string | null) => void];
  title: [React.ReactNode | null, (title: React.ReactNode | null) => void];
  content: [React.ReactNode | null, (content: React.ReactNode | null) => void];
  context: [Record<string, unknown>, (ctx: Record<string, unknown>) => void];
};

export function ArtifactProvider({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [mountedId, setMountedId] = useState<string | null>(null);
  const [title, setTitle] = useState<React.ReactNode | null>(null);
  const [content, setContent] = useState<React.ReactNode | null>(null);
  const [context, setContext] = useState<Record<string, unknown>>({});

  return (
    <ArtifactContext.Provider
      value={{
        open: [openId, setOpenId],
        mounted: [mountedId, setMountedId],
        title: [title, setTitle],
        content: [content, setContent],
        context: [context, setContext],
      }}
    >
      {children}
    </ArtifactContext.Provider>
  );
}
```

#### useArtifact Hook
```typescript
// src/hooks/use-artifact.tsx
export function useArtifact() {
  const id = useId();
  const ctx = useContext(ArtifactContext);

  const [openId, setOpenId] = ctx.open;
  const [, setMountedId] = ctx.mounted;
  const [, setTitle] = ctx.title;
  const [, setContent] = ctx.content;
  const [context, setContext] = ctx.context;

  const open = openId === id;

  const ArtifactSlot = useCallback(
    ({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) => {
      useEffect(() => {
        setMountedId(id);
        return () => setMountedId(null);
      }, []);

      useEffect(() => {
        if (open) {
          setTitle(title || null);
          setContent(children);
        }
      }, [open, title, children]);

      return null;
    },
    [id, open]
  );

  return [
    ArtifactSlot,
    {
      open,
      setOpen: (value: boolean) => setOpenId(value ? id : null),
      context,
      setContext,
    },
  ] as const;
}
```

#### Reveal.js Preview Component
```typescript
// src/components/slides/reveal-preview.tsx
interface RevealPreviewProps {
  slides: Slide[];
  theme?: string;
  transition?: string;
}

export function RevealPreview({ slides, theme = 'black', transition = 'slide' }: RevealPreviewProps) {
  const [Artifact, { open, setOpen }] = useArtifact();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const revealHTML = useMemo(() => generateRevealHTML(slides, theme, transition), [slides, theme, transition]);

  useEffect(() => {
    if (iframeRef.current && open) {
      iframeRef.current.srcdoc = revealHTML;
    }
  }, [revealHTML, open]);

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg border hover:bg-gray-50"
      >
        <Monitor className="w-4 h-4" />
        {open ? 'Hide' : 'Show'} Preview
      </button>

      <Artifact title="Slide Preview">
        <div className="h-full flex flex-col">
          <div className="flex-1 bg-black">
            <iframe
              ref={iframeRef}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
          <div className="p-4 border-t flex gap-2">
            <Button onClick={() => exportSlides(slides)}>
              <Download className="w-4 h-4 mr-2" />
              Export HTML
            </Button>
            <Button variant="outline" onClick={() => exportToPDF(slides)}>
              <FileText className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>
      </Artifact>
    </>
  );
}
```

---

### 3. Reveal.js HTML Generation

```typescript
// src/lib/reveal-generator.ts
export interface Slide {
  title?: string;
  content: string;
  notes?: string;
  layout?: 'default' | 'title' | 'two-column' | 'image';
  background?: string;
  transition?: string;
}

export function generateRevealHTML(
  slides: Slide[],
  theme: string = 'black',
  transition: string = 'slide'
): string {
  const slidesHTML = slides.map(slide => {
    const attrs = [];
    if (slide.background) attrs.push(`data-background="${slide.background}"`);
    if (slide.transition) attrs.push(`data-transition="${slide.transition}"`);

    return `
      <section ${attrs.join(' ')}>
        ${slide.title ? `<h2>${escapeHtml(slide.title)}</h2>` : ''}
        ${marked.parse(slide.content)}
        ${slide.notes ? `<aside class="notes">${escapeHtml(slide.notes)}</aside>` : ''}
      </section>
    `;
  }).join('\n');

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Presentation</title>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/dist/reveal.css">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/dist/theme/${theme}.css">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/plugin/highlight/monokai.css">
      <style>
        .reveal h2 { text-transform: none; }
        .reveal pre code { max-height: 500px; }
      </style>
    </head>
    <body>
      <div class="reveal">
        <div class="slides">
          ${slidesHTML}
        </div>
      </div>

      <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/dist/reveal.js"></script>
      <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/plugin/notes/notes.js"></script>
      <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/plugin/markdown/markdown.js"></script>
      <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.0.4/plugin/highlight/highlight.js"></script>
      <script>
        Reveal.initialize({
          hash: true,
          transition: '${transition}',
          plugins: [ RevealMarkdown, RevealHighlight, RevealNotes ]
        });
      </script>
    </body>
    </html>
  `;
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}
```

---

### 4. AI Prompt Engineering

```typescript
// src/lib/prompts.ts
export const SYSTEM_PROMPT = `You are an expert presentation designer and speaker coach. Your role is to help users create engaging, well-structured presentations with accompanying speaker scripts.

## Output Format

Generate slides using this markdown format:

---SLIDE---
# Slide Title
- Bullet point 1
- Bullet point 2

NOTES: Speaker notes go here with detailed talking points.
---END SLIDE---

## Guidelines

1. **Slide Design**
   - Keep text minimal (max 3-5 bullets per slide)
   - Use clear, concise language
   - Include relevant emojis for visual appeal
   - Suggest appropriate backgrounds/transitions

2. **Speaker Script**
   - Provide detailed talking points in NOTES section
   - Include timing estimates (e.g., "~2 minutes")
   - Add transition phrases between topics
   - Suggest when to pause for questions

3. **Structure**
   - Start with title slide
   - Include agenda/overview
   - Use section dividers for major topics
   - End with summary and Q&A slide

4. **Content Quality**
   - Back claims with data when possible
   - Use storytelling techniques
   - Include calls-to-action
   - Make content memorable

When user requests changes, update specific slides while maintaining overall flow.`;

export const PARSE_SLIDE_REGEX = /---SLIDE---\s*([\s\S]*?)\s*---END SLIDE---/g;
export const NOTES_REGEX = /NOTES:\s*([\s\S]*?)(?=---END SLIDE---|$)/;

export function parseSlides(markdown: string): Slide[] {
  const slides: Slide[] = [];
  let match;

  while ((match = PARSE_SLIDE_REGEX.exec(markdown)) !== null) {
    const slideContent = match[1];
    const notesMatch = slideContent.match(NOTES_REGEX);

    const content = notesMatch
      ? slideContent.replace(NOTES_REGEX, '').trim()
      : slideContent.trim();

    const notes = notesMatch ? notesMatch[1].trim() : undefined;

    // Extract title (first # heading)
    const titleMatch = content.match(/^#\s+(.+)/m);
    const title = titleMatch ? titleMatch[1] : undefined;

    slides.push({
      title,
      content,
      notes,
      layout: 'default',
    });
  }

  return slides;
}
```

---

### 5. Main Layout Component

```typescript
// src/components/chat/thread.tsx
export function Thread() {
  const { messages, isGenerating, submit } = useChatContext();
  const { slides } = useSlideContext();
  const [artifactOpen] = useArtifactOpen();

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="border-b p-4">
        <h1 className="text-xl font-bold">AI Slide Generator</h1>
      </header>

      {/* Main content area with grid */}
      <div className={cn(
        "flex-1 grid transition-all duration-300",
        artifactOpen ? "grid-cols-[1fr_600px]" : "grid-cols-[1fr_0fr]"
      )}>
        {/* Chat area */}
        <div className="flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(message => (
              <MessageComponent key={message.id} message={message} />
            ))}
            {isGenerating && <LoadingIndicator />}
          </div>

          {/* Input form */}
          <div className="border-t p-4">
            <InputForm onSubmit={submit} disabled={isGenerating} />
          </div>
        </div>

        {/* Artifact panel */}
        <div className="border-l bg-gray-50 overflow-hidden flex flex-col">
          <ArtifactTitle />
          <div className="flex-1 overflow-auto">
            <ArtifactContent />
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## Dependencies

```json
{
  "dependencies": {
    "next": "^15.2.3",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",

    "@radix-ui/react-avatar": "^1.1.3",
    "@radix-ui/react-dialog": "^1.1.6",
    "@radix-ui/react-label": "^2.1.2",
    "@radix-ui/react-separator": "^1.1.2",
    "@radix-ui/react-slot": "^1.1.2",
    "@radix-ui/react-switch": "^1.1.3",
    "@radix-ui/react-tooltip": "^1.1.8",

    "framer-motion": "^12.4.9",
    "lucide-react": "^0.476.0",
    "marked": "^12.0.0",
    "nuqs": "^2.4.1",
    "react-markdown": "^10.0.1",
    "react-syntax-highlighter": "^15.5.0",
    "sonner": "^2.0.1",
    "tailwind-merge": "^3.0.2",
    "tailwindcss-animate": "^1.0.7",
    "use-stick-to-bottom": "^1.0.46",
    "uuid": "^11.1.0",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "@types/node": "^22.13.5",
    "@types/react": "^19.0.8",
    "@types/react-dom": "^19.0.3",
    "@types/react-syntax-highlighter": "^15.5.13",
    "@types/uuid": "^10.0.0",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.19.0",
    "eslint-config-next": "15.2.2",
    "postcss": "^8.5.3",
    "prettier": "^3.5.3",
    "tailwindcss": "^4.0.13",
    "typescript": "~5.7.2"
  }
}
```

---

## Environment Variables

```bash
# .env.local
OPENAI_API_KEY=sk-...
# or
ANTHROPIC_API_KEY=sk-ant-...

# Optional: For analytics
NEXT_PUBLIC_ANALYTICS_ID=...
```

---

## Key Features to Implement

### Phase 1: Core Chat & Preview
- ✅ Chat interface with message history
- ✅ Streaming AI responses
- ✅ Basic slide parsing
- ✅ Reveal.js preview in artifact panel
- ✅ Export to HTML

### Phase 2: Enhanced Editing
- [ ] Manual slide editing
- [ ] Drag-and-drop slide reordering
- [ ] Theme customization
- [ ] Transition effects picker
- [ ] Image upload and embedding

### Phase 3: Script Generation
- [ ] Detailed speaker notes
- [ ] Script timing estimates
- [ ] Practice mode with teleprompter
- [ ] Audio recording for rehearsal
- [ ] Script export (PDF/Word)

### Phase 4: Collaboration
- [ ] Share presentations via URL
- [ ] Real-time collaboration
- [ ] Comments and feedback
- [ ] Version history
- [ ] Templates library

---

## Best Practices

### Performance
- Use `React.memo` for message components
- Implement virtual scrolling for long conversations
- Lazy load Reveal.js in iframe
- Debounce preview updates

### Accessibility
- Keyboard navigation for chat
- ARIA labels for all interactive elements
- Screen reader support for slide content
- High contrast themes

### Error Handling
- Graceful fallbacks for API failures
- Toast notifications for user feedback
- Retry mechanisms for transient errors
- Offline mode with local storage

### Security
- Sanitize all user input
- Use CSP headers
- Validate file uploads (type, size)
- Rate limiting on API routes

---

## Testing Strategy

### Unit Tests
- Slide parsing logic
- HTML generation
- Message formatting
- Utility functions

### Integration Tests
- Chat flow end-to-end
- File upload workflow
- Export functionality
- API endpoint responses

### E2E Tests (Playwright)
- Complete presentation creation
- Edit and regenerate slides
- Preview and export
- Mobile responsiveness

---

## Deployment

### Vercel (Recommended)
```bash
npm install -g vercel
vercel --prod
```

### Self-Hosted
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Future Enhancements

1. **Multi-language support** - i18n for global audiences
2. **AI voice narration** - TTS for slide scripts
3. **Video export** - Convert slides to video with voiceover
4. **Brand kits** - Custom themes with logos, colors, fonts
5. **Analytics** - Track slide engagement and timing
6. **Integrations** - Google Slides, PowerPoint import/export
7. **Mobile app** - Native iOS/Android presenter view
8. **Live presentations** - Remote control and audience interaction

---

## Resources

- [Reveal.js Documentation](https://revealjs.com/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [OpenAI Streaming API](https://platform.openai.com/docs/api-reference/streaming)
- [Framer Motion](https://www.framer.com/motion/)
