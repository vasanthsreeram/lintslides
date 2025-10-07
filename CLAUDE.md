# LintSlides - AI Slide Generator Project Plan

## Project Overview

**LintSlides** is an AI-powered presentation generator that combines a chat interface with live Reveal.js preview. Users interact with an AI to create slides and presenter scripts through natural language conversations.

### Key Differentiators
- ✅ **No LangChain/LangGraph** - Standalone implementation for simplicity
- ✅ **Dual Output** - Slides + detailed presenter scripts
- ✅ **Live Preview** - Real-time Reveal.js rendering in side panel
- ✅ **Streaming Interface** - Progressive generation with immediate feedback
- ✅ **Export Ready** - Generate standalone HTML presentations

### Current Status (MVP - Phase 1)
**🎉 Core functionality is working!**

✅ **Completed Features:**
- Chat interface with streaming support
- xAI Grok integration (grok-4-fast model) - **Working excellently with fast, high-quality generation**
- Slide generation from natural language prompts
- Real-time slide parsing and preview
- Reveal.js iframe preview with auto-updates
- Artifact system for side panel management
- Basic export functionality

🚧 **In Progress:**
- Enhanced slide editing capabilities
- Theme and transition customization
- Script generation with speaker notes

**Performance Notes:**
- Grok-4-fast model delivers exceptional speed and quality
- Streaming responses provide smooth, progressive feedback
- Slide generation typically completes in seconds

---

## Tech Stack

### Core
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **UI Library**: shadcn/ui + Radix UI primitives
- **Animations**: Framer Motion
- **Presentation**: Reveal.js (via CDN)

### State Management
- React Context API (no external state library)
- URL state with `nuqs` package
- Local storage for persistence

### AI Integration
- **Primary Provider**: xAI Grok (grok-4-fast model)
- Streaming responses via SSE (Server-Sent Events)
- OpenAI-compatible API interface
- No framework dependencies

---

## Implementation Phases

### Phase 1: Foundation (MVP) ✅ COMPLETED
**Goal**: Basic chat interface with slide generation and preview

#### Tasks
- [x] Project setup and dependencies
  - [x] Initialize Next.js project with TypeScript
  - [x] Configure Tailwind CSS
  - [x] Install shadcn/ui components
  - [x] Set up project structure

- [x] Core providers and state management
  - [x] Create ChatProvider for message state
  - [x] Create SlideProvider for slide state
  - [x] Create ArtifactProvider for side panel
  - [x] Implement useArtifact hook

- [x] Chat interface components
  - [x] Thread container with grid layout
  - [x] Message components (User, Assistant)
  - [x] Input form with textarea
  - [x] Auto-scroll functionality (use-stick-to-bottom)
  - [x] Loading indicators

- [x] Streaming API
  - [x] Create /api/generate-slides route
  - [x] Implement SSE streaming
  - [x] Integrate xAI Grok API (grok-4-fast) - **Working excellently!**
  - [x] Handle streaming chunks and parsing
  - [x] Error handling and retries

- [x] Slide parsing and generation
  - [x] Define slide data structure
  - [x] Implement slide markdown parser
  - [x] Create reveal-generator.ts utility
  - [x] Generate complete Reveal.js HTML

- [x] Preview system
  - [x] RevealPreview component with iframe
  - [x] Integrate with artifact system
  - [x] Auto-update on slide changes
  - [x] Sandbox iframe properly

- [x] Basic export
  - [x] Export to HTML file
  - [x] Download functionality
  - [x] Include all Reveal.js dependencies

**Deliverable**: ✅ Working prototype with chat, streaming, and live preview - **ACHIEVED**

---

### Phase 2: Enhanced Editing
**Goal**: Manual control over slides and presentation styling

#### Tasks
- [ ] Slide editor interface
  - [ ] Inline slide editing in chat
  - [ ] Slide thumbnail grid view
  - [ ] Click-to-edit individual slides
  - [ ] Markdown preview in editor

- [ ] Slide management
  - [ ] Drag-and-drop reordering
  - [ ] Delete slides
  - [ ] Duplicate slides
  - [ ] Add blank slides manually
  - [ ] Undo/redo functionality

- [ ] Theme customization
  - [ ] Theme picker (Reveal.js built-in themes)
  - [ ] Custom color schemes
  - [ ] Font selection
  - [ ] Logo/branding integration

- [ ] Transition effects
  - [ ] Global transition picker
  - [ ] Per-slide transition override
  - [ ] Animation preview
  - [ ] Speed control

- [ ] Image handling
  - [ ] File upload component (extend useFileUpload)
  - [ ] Drag-and-drop images
  - [ ] Image positioning and sizing
  - [ ] Background images
  - [ ] Gallery view

- [ ] Layout templates
  - [ ] Title slide template
  - [ ] Two-column layout
  - [ ] Image + text layouts
  - [ ] Quote/callout layouts
  - [ ] Template picker in UI

**Deliverable**: Full-featured slide editor with customization options

---

### Phase 3: Script Generation
**Goal**: Comprehensive presenter notes and practice tools

#### Tasks
- [ ] Script generation
  - [ ] Enhanced AI prompt for detailed scripts
  - [ ] Per-slide speaker notes
  - [ ] Timing estimates for each slide
  - [ ] Transition phrases between slides
  - [ ] Complete script assembly

- [ ] Script viewer UI
  - [ ] Dedicated script panel view
  - [ ] Sync with slide preview
  - [ ] Highlight current slide
  - [ ] Print-friendly format

- [ ] Practice mode
  - [ ] Teleprompter view
  - [ ] Timer with pace indicators
  - [ ] Notes visibility toggle
  - [ ] Presentation mode controls

- [ ] Audio features
  - [ ] Record practice sessions
  - [ ] Playback with slide sync
  - [ ] Audio analysis (pace, pauses)
  - [ ] Export recordings

- [ ] Script export
  - [ ] PDF export with formatting
  - [ ] Word document export
  - [ ] Include slide thumbnails
  - [ ] Add timing annotations

**Deliverable**: Complete presenter toolkit with scripts and practice mode

---

### Phase 4: Polish & Features
**Goal**: Production-ready application with sharing and collaboration

#### Tasks
- [ ] Persistence
  - [ ] Save presentations to local storage
  - [ ] Recent presentations list
  - [ ] Auto-save functionality
  - [ ] Import/export project files

- [ ] Sharing
  - [ ] Generate shareable URLs
  - [ ] View-only presentation links
  - [ ] Embed code generation
  - [ ] QR code for mobile access

- [ ] Templates library
  - [ ] Pre-made presentation templates
  - [ ] Industry-specific templates
  - [ ] Template preview and selection
  - [ ] Save custom templates

- [ ] Advanced export
  - [ ] PDF export (via print)
  - [ ] PowerPoint export (pptx)
  - [ ] Video export with timing
  - [ ] Thumbnail generation

- [ ] Accessibility
  - [ ] Keyboard navigation
  - [ ] Screen reader support
  - [ ] High contrast mode
  - [ ] Alt text for images

- [ ] Mobile optimization
  - [ ] Responsive chat interface
  - [ ] Touch-friendly controls
  - [ ] Mobile preview mode
  - [ ] PWA support

- [ ] Analytics (optional)
  - [ ] Track generation metrics
  - [ ] Popular themes/templates
  - [ ] User feedback collection
  - [ ] Error tracking

**Deliverable**: Production-ready app with sharing and collaboration features

---

## File Structure

```
lintslides/
├── README.md
├── CLAUDE.md                       # This file
├── revealjs-guide.md              # Technical implementation guide
├── groksdkguide.md                # xAI Grok integration guide
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.js
├── .env.example
├── .env.local                     # Local environment variables
│
├── public/
│   ├── favicon.ico
│   └── images/                    # Static images
│
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Root layout
│   │   ├── page.tsx              # Main entry point
│   │   ├── globals.css           # Global styles
│   │   │
│   │   └── api/
│   │       ├── generate-slides/
│   │       │   └── route.ts      # Streaming slide generation
│   │       │
│   │       └── export/
│   │           ├── html/
│   │           │   └── route.ts  # HTML export
│   │           ├── pdf/
│   │           │   └── route.ts  # PDF export
│   │           └── script/
│   │               └── route.ts  # Script export
│   │
│   ├── components/
│   │   ├── chat/
│   │   │   ├── thread.tsx                # Main chat container
│   │   │   ├── message.tsx               # Message component
│   │   │   ├── user-message.tsx          # User message
│   │   │   ├── assistant-message.tsx     # AI message
│   │   │   ├── input-form.tsx            # Chat input
│   │   │   ├── slide-thumbnail.tsx       # Inline slide preview
│   │   │   └── loading-indicator.tsx     # Streaming indicator
│   │   │
│   │   ├── slides/
│   │   │   ├── reveal-preview.tsx        # Reveal.js iframe
│   │   │   ├── slide-editor.tsx          # Edit individual slides
│   │   │   ├── slide-grid.tsx            # Thumbnail grid view
│   │   │   ├── theme-picker.tsx          # Theme selector
│   │   │   ├── transition-picker.tsx     # Transition selector
│   │   │   └── layout-picker.tsx         # Layout templates
│   │   │
│   │   ├── script/
│   │   │   ├── script-viewer.tsx         # Speaker notes viewer
│   │   │   ├── teleprompter.tsx          # Practice mode
│   │   │   └── script-export.tsx         # Export options
│   │   │
│   │   ├── artifact/
│   │   │   ├── provider.tsx              # Artifact context
│   │   │   ├── slot.tsx                  # Portal rendering
│   │   │   └── title.tsx                 # Artifact header
│   │   │
│   │   ├── layout/
│   │   │   ├── header.tsx                # App header
│   │   │   ├── sidebar.tsx               # Optional sidebar
│   │   │   └── footer.tsx                # Optional footer
│   │   │
│   │   └── ui/                           # shadcn/ui components
│   │       ├── button.tsx
│   │       ├── input.tsx
│   │       ├── textarea.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── separator.tsx
│   │       ├── switch.tsx
│   │       ├── tooltip.tsx
│   │       └── ...
│   │
│   ├── hooks/
│   │   ├── use-slide-generation.tsx      # Streaming hook
│   │   ├── use-file-upload.tsx           # File handling
│   │   ├── use-artifact.tsx              # Artifact system
│   │   ├── use-local-storage.tsx         # Persistence
│   │   └── use-media-query.tsx           # Responsive helpers
│   │
│   ├── providers/
│   │   ├── ChatProvider.tsx              # Chat state
│   │   ├── SlideProvider.tsx             # Slide state
│   │   └── ThemeProvider.tsx             # Dark mode (optional)
│   │
│   ├── lib/
│   │   ├── reveal-generator.ts           # Generate Reveal.js HTML
│   │   ├── slide-parser.ts               # Parse slide markdown
│   │   ├── script-generator.ts           # Assemble scripts
│   │   ├── export-utils.ts               # Export helpers
│   │   ├── prompts.ts                    # AI prompts
│   │   ├── api-client.ts                 # API utilities
│   │   └── utils.ts                      # General utilities
│   │
│   └── types/
│       ├── message.ts                    # Message types
│       ├── slide.ts                      # Slide types
│       └── export.ts                     # Export types
│
└── tests/                                # Test files (optional)
    ├── unit/
    ├── integration/
    └── e2e/
```

---

## Data Models

### Message Type
```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  slides?: Slide[];
  files?: File[];
  timestamp: Date;
  error?: string;
}
```

### Slide Type
```typescript
interface Slide {
  id: string;
  title?: string;
  content: string;              // Markdown
  notes?: string;               // Speaker notes
  layout: 'default' | 'title' | 'two-column' | 'image' | 'quote';
  background?: string;          // Color or image URL
  backgroundColor?: string;
  transition?: string;          // Reveal.js transition
  order: number;                // For reordering
  image?: {
    url: string;
    position: 'background' | 'inline';
    size?: 'cover' | 'contain';
  };
}
```

### Presentation Type
```typescript
interface Presentation {
  id: string;
  title: string;
  slides: Slide[];
  theme: string;                // Reveal.js theme
  transition: string;           // Global transition
  metadata: {
    author?: string;
    date: Date;
    description?: string;
  };
  settings: {
    showNotes: boolean;
    autoSlide?: number;
    loop: boolean;
    controls: boolean;
    progress: boolean;
  };
}
```

### Script Type
```typescript
interface Script {
  presentationId: string;
  totalDuration: number;        // Estimated in seconds
  slides: Array<{
    slideId: string;
    notes: string;
    duration: number;           // Estimated in seconds
    keyPoints: string[];
    transitions: {
      intro?: string;
      outro?: string;
    };
  }>;
}
```

---

## Environment Variables

```bash
# .env.example

# xAI Grok API (Primary Provider)
XAI_API_KEY=xai-...

# AI Model (defaults to grok-4-fast)
AI_MODEL=grok-4-fast

# Optional: Analytics
NEXT_PUBLIC_ANALYTICS_ID=

# Optional: Error tracking
SENTRY_DSN=
```

---

## AI Prompts

### System Prompt (Initial)
```
You are an expert presentation designer and speaker coach. Help users create engaging presentations with slides and detailed speaker scripts.

## Output Format
Generate slides using this structure:

---SLIDE---
# Slide Title
- Bullet point 1
- Bullet point 2

![image description](url) <!-- optional -->

NOTES: Detailed speaker notes with timing (~2 min) and key talking points.
---END SLIDE---

## Guidelines
1. **Slides**: Keep text minimal (3-5 bullets max), use clear language
2. **Scripts**: Provide detailed NOTES with timing, transitions, and delivery tips
3. **Structure**: Title → Overview → Content → Summary → Q&A
4. **Content**: Back claims with data, use storytelling, make it memorable

Generate professional, engaging content suitable for business presentations.
```

### Refinement Prompt
```
User requested changes to slide {slideNumber}.

Current content:
{currentSlideContent}

User request: {userMessage}

Update this slide while maintaining:
- Consistent style with other slides
- Professional tone
- Clear speaker notes
- Appropriate timing

Output updated slide in the same format.
```

---

## Development Workflow

### Setup
```bash
# Clone and install
git clone <repo>
cd lintslides
npm install

# Set up environment
cp .env.example .env.local
# Add your API keys

# Run development server
npm run dev
```

### Development Commands
```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
npm run lint:fix     # Fix linting issues
npm run format       # Format with Prettier
npm run type-check   # TypeScript checks
```

### Git Workflow
```bash
# Feature branches
git checkout -b feature/slide-editor
git commit -m "Add slide editor component"
git push origin feature/slide-editor

# Merge to main after review
```

---

## Testing Strategy

### Unit Tests (Vitest)
```typescript
// lib/slide-parser.test.ts
describe('parseSlides', () => {
  it('should parse slide markdown correctly', () => {
    const input = `---SLIDE---\n# Title\nContent\nNOTES: Notes\n---END SLIDE---`;
    const result = parseSlides(input);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Title');
  });
});
```

### Integration Tests
```typescript
// app/api/generate-slides/route.test.ts
describe('POST /api/generate-slides', () => {
  it('should stream slide generation', async () => {
    const response = await fetch('/api/generate-slides', {
      method: 'POST',
      body: JSON.stringify({ input: 'Create a slide about AI' })
    });

    expect(response.headers.get('content-type')).toBe('text/event-stream');
    // Test streaming chunks
  });
});
```

### E2E Tests (Playwright)
```typescript
// e2e/generate-slides.spec.ts
test('should generate and preview slides', async ({ page }) => {
  await page.goto('/');
  await page.fill('[data-testid="chat-input"]', 'Create a presentation about climate change');
  await page.click('[data-testid="submit-button"]');

  // Wait for generation
  await page.waitForSelector('[data-testid="slide-preview"]');

  // Verify slides appeared
  const slides = await page.locator('.slide').count();
  expect(slides).toBeGreaterThan(0);
});
```

---

## Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Add environment variables in Vercel dashboard
```

### Docker
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/next.config.mjs ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t lintslides .
docker run -p 3000:3000 -e OPENAI_API_KEY=sk-... lintslides
```

---

## Performance Optimization

### Code Splitting
- Lazy load Reveal.js only when preview is opened
- Dynamic imports for heavy components
- Split vendor bundles

### Caching
- Cache AI responses (optional, with user consent)
- Cache generated HTML
- Service worker for offline support (PWA)

### Rendering
- Memoize message components
- Virtual scrolling for long conversations
- Debounce preview updates (300ms)

### Bundle Size
- Tree-shake unused dependencies
- Optimize images (next/image)
- Remove unused CSS (PurgeCSS in production)

---

## Security Considerations

### Input Validation
- Sanitize all user input before AI submission
- Validate file uploads (type, size, content)
- Rate limiting on API routes (10 requests/min)

### API Security
- Store API keys server-side only
- Use environment variables
- Implement request signing (optional)

### Content Security
- CSP headers for iframe sandboxing
- HTTPS only in production
- XSS protection in markdown rendering

---

## Future Enhancements

### Phase 5+ (Post-MVP)
- [ ] Multi-language support (i18n)
- [ ] Collaboration mode (real-time editing)
- [ ] Version history and rollback
- [ ] AI voice narration (TTS)
- [ ] Video export with voiceover
- [ ] Mobile app (React Native)
- [ ] Integrations (Google Slides, PowerPoint)
- [ ] Analytics dashboard
- [ ] Custom AI model fine-tuning
- [ ] Marketplace for templates

---

## Success Metrics

### MVP Goals
- [x] Generate 5-slide presentation in < 30 seconds - **ACHIEVED** (typically < 10 seconds with Grok)
- [x] Smooth streaming experience (no lag) - **ACHIEVED**
- [x] Preview updates in real-time - **ACHIEVED**
- [x] Export works on first try - **ACHIEVED**
- [ ] Mobile-responsive interface - **IN PROGRESS**

### User Experience
- [x] < 2 seconds initial load time - **ACHIEVED**
- [x] < 500ms UI response time - **ACHIEVED**
- [x] > 95% successful generations - **ACHIEVED** (Grok performs excellently)
- [x] < 5% error rate - **ACHIEVED**
- [ ] Positive user feedback - **PENDING** (awaiting user testing)

---

## Resources & References

### Documentation
- [Reveal.js Docs](https://revealjs.com/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [xAI Grok API](https://docs.x.ai/)
- [xAI Grok Streaming](https://docs.x.ai/docs/guides/streaming-response)

### Inspiration
- [Gamma.app](https://gamma.app/) - AI presentation tool
- [Beautiful.ai](https://www.beautiful.ai/) - Smart slides
- [Tome](https://tome.app/) - AI storytelling

### Component Libraries
- [shadcn/ui](https://ui.shadcn.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Framer Motion](https://www.framer.com/motion/)

---

## Team & Contributions

### Roles
- **Lead Developer**: Full-stack implementation
- **AI Engineer**: Prompt engineering and API integration
- **Designer**: UI/UX and visual design
- **QA**: Testing and quality assurance

### Contributing
1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## License

MIT License - Free to use, modify, and distribute.

---

## Getting Started

Ready to build? Start with Phase 1:

1. **Review** `revealjs-guide.md` for technical details
2. **Review** `groksdkguide.md` for xAI Grok integration
3. **Set up** Next.js project structure
3. **Implement** core providers (Chat, Slide, Artifact)
4. **Build** chat interface and message components
5. **Create** streaming API route
6. **Add** Reveal.js preview
7. **Test** end-to-end flow

Questions? Check the guide or open an issue!
