# Changelog

All notable changes to OpenLaTeX are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Markdown ⇄ LaTeX mode switch in the top bar: convert the current document to a `.md` file, edit/write in Markdown (with Markdown toolbar inserts and linting), preview via direct Markdown→LaTeX conversion, and switch back to generate a `.tex` file as the project's main file.

### Fixed
- Repeatedly toggling the Markdown switch created a new file each time (`main.md`, `main-2.tex`, `main-3.md`, …). The switch now reuses the paired counterpart files (`main.tex` ⇄ `main.md`) and updates them in place.
- Full editor-first interface: the app opens straight into the LaTeX editor at `/` - no homepage, no sign-up.
- Multi-file projects (`.tex`, `.bib`, `.cls`, `.sty`, images) persisted in the browser, with create/rename/delete, main-file selection, drag-and-drop and `.zip` import/export.
- CodeMirror 6 editor with LaTeX syntax highlighting, command autocomplete, live linting (braces, environments, labels, citations, missing graphics), find & replace, folding and bracket matching.
- In-browser compiling with two engines: `latex.js` (auto, with fallback) and a built-in preview renderer with KaTeX mathematics, sections, lists, figures, tables, abstracts and bibliography rendering.
- Templates: article, report, thesis, book, CV, Beamer presentation, IEEE paper, letter, and homework.
- PDF download via browser print, `.tex` and project `.zip` export.
- Projects library, templates gallery and settings pages (theme, engine, auto-compile, editor preferences).
- Design tokens, file layout and coding standards matched to the project reference client (Next.js 16, React 19, Tailwind v4, shadcn/new-york, Zustand).

## [1.0.0] - 2026-12-13

### Added
- Initial open-source release.
