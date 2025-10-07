# LintSlides - AI Presentation Generator

An AI-powered presentation generator that combines a chat interface with live Reveal.js preview. Create professional presentations through natural language conversations powered by xAI's Grok.

## Features

- 🤖 **AI-Powered Generation**: Uses Grok-4-fast for rapid, high-quality slide creation
- 💬 **Chat Interface**: Natural language conversation for slide generation
- 📊 **Live Preview**: Real-time Reveal.js rendering
- 📥 **Export**: Download standalone HTML presentations
- 🎨 **Professional**: Clean, modern UI with dark mode support

## Tech Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **AI**: xAI Grok API (grok-4-fast)
- **Presentation**: Reveal.js
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 20+
- xAI API key (get one at [x.ai/api](https://x.ai/api))

### Installation

1. Clone the repository:
\`\`\`bash
git clone <repo-url>
cd lintslides
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables:
\`\`\`bash
cp .env.example .env.local
\`\`\`

Edit `.env.local` and add your xAI API key:
\`\`\`
XAI_API_KEY=xai-your-key-here
\`\`\`

4. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

5. Open [http://localhost:3000](http://localhost:3000)

## Usage

1. Describe the presentation you want to create in the chat interface
2. Watch as AI generates professional slides with speaker notes
3. View the live preview on the right panel
4. Download the presentation as a standalone HTML file

### Example Prompts

- "Create a 5-slide pitch deck about AI in healthcare"
- "Make a presentation on climate change solutions"
- "Generate slides for a product launch presentation"

## Deployment

### Vercel (Recommended)

1. Install Vercel CLI:
\`\`\`bash
npm i -g vercel
\`\`\`

2. Deploy:
\`\`\`bash
vercel
\`\`\`

3. Add environment variables in Vercel dashboard:
   - `XAI_API_KEY`: Your xAI API key

### Environment Variables

Required:
- `XAI_API_KEY`: xAI Grok API key

Optional:
- `AI_MODEL`: Model to use (default: `grok-4-fast`)
- `XAI_BASE_URL`: API base URL (default: `https://api.x.ai/v1`)
- `XAI_MAX_TOKENS`: Max tokens per request (default: `4000`)
- `XAI_TEMPERATURE`: Model temperature (default: `0.7`)

## Project Structure

\`\`\`
lintslides/
├── app/                      # Next.js app directory
│   ├── api/                  # API routes
│   │   └── generate-slides/  # Streaming generation endpoint
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main page
├── components/               # React components
│   ├── chat/                 # Chat interface
│   └── slides/               # Slide preview
├── hooks/                    # Custom hooks
├── lib/                      # Utilities
│   ├── grok-client.ts        # Grok API client
│   ├── prompts.ts            # AI prompts
│   ├── slide-parser.ts       # Slide parsing
│   └── reveal-generator.ts   # Reveal.js HTML generation
├── providers/                # React context providers
└── types/                    # TypeScript types
\`\`\`

## Documentation

- [CLAUDE.md](./CLAUDE.md) - Project plan and implementation guide
- [groksdkguide.md](./groksdkguide.md) - xAI Grok integration guide
- [revealjs-guide.md](./revealjs-guide.md) - Reveal.js implementation guide

## License

MIT
