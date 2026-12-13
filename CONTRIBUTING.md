# Contributing to OpenLaTeX

Thank you for helping build a free LaTeX editor for everyone. This project is
frontend-only (Next.js, React, TypeScript) - there is no backend to run.

## Setup

```bash
git clone https://github.com/prashantjagtap2909/openlatex.git
cd openlatex
npm install
npm run dev        # http://localhost:3000  (opens the editor directly)
```

Node `>= 20` is required.

## Before you open a PR

```bash
npm run lint       # ESLint (Next.js config)
npm run typecheck  # tsc --noEmit
npm test           # Vitest unit tests (LaTeX analysis + preview renderer)
npm run build      # production build (fully static export to out/)
```

All four must pass. Add or update tests for anything in `src/lib/latex/`
(analysis, preview rendering) - those are pure functions and easy to test.

## Code standards

These mirror the rest of the codebase - please keep to them:

- **TypeScript + TSX everywhere.** No `.js`/`.jsx` source files. Strict mode is on.
- **File layout:** `src/app` (routes only), `src/components/ui` (shadcn-style
  primitives), `src/components/<feature>` (feature components), `src/lib`
  (pure helpers), `src/lib/latex` (LaTeX engine), `src/store` (Zustand),
  `src/types`, `src/data`, `src/providers`, `src/hooks`.
- **Imports:** always `@/...` aliases, never deep relative paths into `src`.
- **Styling:** Tailwind v4 utilities + the design tokens in
  `src/app/globals.css` (neutral base, indigo primary, `--radius: 0.625rem`).
  Don't introduce hard-coded colours except inside the typeset page styles.
- **State:** Zustand with `persist` for anything that must survive a reload.
  Everything is stored in the browser; **never add a server, API route, or
  analytics** - privacy is a core feature.
- **Icons:** `lucide-react` only.
- **Components:** client components start with `"use client"` and live in
  `src/components/...`; route files in `src/app/...` stay thin wrappers.
- Keep functions pure where possible (renderer/analyser in `src/lib/latex`),
  and cover them with Vitest tests.

## Commits & PRs

- Small, focused commits; imperative summary (`Add figure placeholder note`).
- Describe what changed and how you verified it (tests, screenshots for UI).
- Update `CHANGELOG.md` under *Unreleased* for user-visible changes.

## Reporting bugs

Use the bug-report template. Include: browser, what you typed (a minimal
`.tex` snippet), what you expected, and what happened instead.
