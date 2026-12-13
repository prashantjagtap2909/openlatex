# OpenLaTeX

**A free, open-source LaTeX editor that runs entirely in your browser.**

No account. No server. No uploads. Your documents never leave your device.

**Repository:** https://github.com/prashantjagtap2909/openlatex
**Live site:** https://prashantjagtap2909.github.io/openlatex/ (once GitHub Pages is enabled)

![License](https://img.shields.io/badge/license-MIT-blue.svg) ![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

OpenLaTeX opens **straight into the editor** - there is no homepage, no
paywall and no sign-up wall. It is a frontend-only alternative to editors
like Overleaf: write LaTeX, compile in the browser, and download a PDF,
a `.tex` file, or a `.zip` of the whole project.

## Features

- **Real editor** - CodeMirror 6 with LaTeX syntax highlighting, command
  autocomplete (`\` + Tab completion), bracket matching, code folding,
  find & replace, and multi-file editing (`.tex`, `.bib`, `.cls`, `.sty`, images).
- **Live diagnostics** - unclosed braces/environments, missing `\end{document}`,
  undefined `\ref`s, duplicate labels, citations missing from your `.bib`,
  and missing `\includegraphics` files are flagged as you type, with
  click-to-jump from the compile log.
- **In-browser compiling** - two engines, both 100% client-side:
  - `latex.js` (default, "Auto") renders faithful LaTeX→HTML, and falls back
    automatically when a construct isn't supported.
  - A built-in preview renderer with KaTeX maths, sections, lists, figures
    (with your uploaded images), tables, abstracts, theorem boxes and
    bibliography rendering. Pick it in Settings if you prefer it.
- **Auto-compile** as you type (debounce adjustable), plus `Ctrl/Cmd+S` to compile on demand.
- **Projects library** - create, duplicate, rename, search and delete projects;
  everything is autosaved to your browser's local storage.
- **Import & export** - drag-and-drop `.tex`/`.bib`/`.zip`/images into a
  project, import a `.tex` file as a new project, download the main `.tex`,
  a project `.zip`, or a **PDF** (via the browser's print-to-PDF, pixel-faithful).
- **Templates** - Journal Article, Report, Thesis, Book, CV/Résumé, Beamer
  presentation, IEEE paper, business letter, homework, and a blank document.
- **Markdown ⇄ LaTeX switch** - flip the switch in the top bar to edit a
  `.md` file instead: the current LaTeX document converts to Markdown, the
  preview typesets the Markdown by converting it directly to LaTeX, and
  flipping back creates a proper `.tex` file (headings, lists, tables,
  figures, code fences, maths, links, footnotes; YAML front matter for
  title/author/date). The switch reuses the paired files
  (`main.tex` ⇄ `main.md`) - toggling repeatedly never creates duplicates.
- **Symbols & snippets** - one-click insertion of sections, figures, tables,
  equations, lists and citations, plus a maths symbols palette (α β θ ∫ ∑ √ …).
- **Settings** - light/dark/system theme, editor font size, tab size, line
  numbers, word wrap, compile engine, auto-compile delay and preview zoom.
- **Split / Editor / PDF layouts** with a resizable divider, word counts,
  cursor position and compile timing in the status bar.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000 - the editor, immediately
```

Requires Node `>= 20`.

```bash
npm run build      # fully static export into out/ - deploy anywhere
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest unit tests
```

The production build is a **static site** (`output: "export"`): host `out/`
on any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, a plain
web server). There are no environment variables to configure.

## How it works

```
src/app/                  Routes only: / (editor), /projects, /templates, /settings
src/components/ui/        shadcn-style primitives (button, input, badge, dialog)
src/components/editor/    EditorShell, TopBar, FileExplorer, CodeEditor, PreviewPane
src/components/projects/  Projects library page
src/components/templates/ Templates gallery page
src/components/settings/  Settings page
src/components/layout/    Shared header for sub-pages
src/lib/latex/            analyze.ts (diagnostics) · preview.ts (built-in renderer)
                          compile.ts (engine orchestration) · snippets.ts · templates
src/store/                Zustand store (persisted to localStorage)
src/data/templates.ts     The 10 starter templates + default project content
src/providers/            Theme provider
```

Compiling is done entirely in the browser with
[`latex.js`](https://github.com/michael-brade/LaTeX.js) and a built-in
KaTeX-based renderer (`src/lib/latex/preview.ts`). Because there is no
server-side `pdflatex`, complex packages (e.g. TikZ) may render approximately
in the preview - the `.tex`/`.zip` export is always complete and compiles
identically in any standard LaTeX installation.

## Design & conventions

The UI follows the reference client's conventions: Next.js 16 + React 19,
Tailwind CSS v4, shadcn/ui "new-york" style, neutral colour scheme with the
indigo primary, Inter font, `--radius: 0.625rem`, Zustand stores, `@/` import
aliases and strict TypeScript throughout. See `CONTRIBUTING.md`.

## Project files

| File | Purpose |
| --- | --- |
| [LICENSE](LICENSE) | MIT license |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, coding standards, PR checklist |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant |
| [SECURITY.md](SECURITY.md) | Privately reporting vulnerabilities |
| [SUPPORT.md](SUPPORT.md) | How to get help |
| [GOVERNANCE.md](GOVERNANCE.md) | How decisions are made; project non-negotiables |
| [CHANGELOG.md](CHANGELOG.md) | Release history |
| [CONTRIBUTORS.md](CONTRIBUTORS.md) | Contributor list |
| [CITATION.cff](CITATION.cff) | How to cite OpenLaTeX |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Dependency licenses |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How compiling, Markdown mode and storage work |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Self-hosting (static hosts, Docker) |
| [Dockerfile](Dockerfile) | Containerised deployment |
| [.github/](.github) | Issue/PR templates, CI workflow, Dependabot |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). All four checks must pass:
`lint`, `typecheck`, `test`, `build`.

## License

MIT - see [LICENSE](LICENSE). Free for personal and commercial use,
including self-hosting your own instance.
