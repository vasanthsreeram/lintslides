# Repository Guidelines

## Project Structure & Module Organization
- `app/`: Next.js App Router (pages, layouts, API routes). Key routes: `app/api/generate-slides` (JSON streaming) and `app/api/edit-slide` (non-streaming edits).
- `components/`: UI building blocks — `chat/`, `slides/`, `ui/`.
- `lib/`: Core logic — `prompts.ts`, `grok-client.ts`, `slide-parser.ts`, `reveal-generator.ts`, `schemas.ts`.
- `providers/`: React context (`ChatProvider`, `SlideProvider`).
- `hooks/`: Client hooks for generation/editing flows.
- `types/`: Shared TypeScript types.
- Env: copy `.env.example` → `.env.local` and set `XAI_API_KEY`.

## Build, Test, and Development Commands
- `npm run dev`: Start local dev server at `http://localhost:3000`.
- `npm run build`: Production build (Next.js 15).
- `npm start`: Run the built app.
- `npm run lint`: ESLint (Next.js config). Fix findings before PRs.

## Coding Style & Naming Conventions
- Language: TypeScript (strict mode). React 19 + Next.js App Router.
- Files: kebab-case for filenames (`input-form.tsx`), PascalCase for component names (`InputForm`). Hooks as `use-*.tsx`. Types/interfaces PascalCase in `types/`.
- Indentation: 2 spaces; include semicolons; prefer path alias `@/*` for imports.
- Styling: Tailwind CSS; keep utility classes readable and consistent.
- Linting: Use `npm run lint` (eslint-config-next). No Prettier config in repo — align with existing formatting.

## Testing Guidelines
- Framework not installed yet. Recommended: Vitest + React Testing Library.
- Naming: `*.test.ts`/`*.test.tsx`, colocated with source or under `__tests__/`.
- Scope: Unit-test `lib/` (parsers, generators, schemas). Mock network for API routes.
- Target: Aim for meaningful coverage on core logic; add tests for regressions.

## Commit & Pull Request Guidelines
- Commits: Imperative mood, concise subject (e.g., "Add slide parser validation"). Group related changes.
- PRs: Include description, linked issues, and screenshots/GIFs for UI. List env/config changes.
- Checklist: `npm run lint` passes, builds locally, no secrets committed, updates to README/AGENTS if behavior changes.

## Security & Configuration Tips
- Required env: `XAI_API_KEY`. Optional: `AI_MODEL`, `XAI_BASE_URL`, `XAI_MAX_TOKENS`, `XAI_TEMPERATURE`.
- Do not log secrets or raw model responses containing sensitive data.
- Respect rate limits (`XAI_MAX_REQUESTS_PER_MINUTE`). Handle failures gracefully in API routes and avoid leaking stack traces to clients.
