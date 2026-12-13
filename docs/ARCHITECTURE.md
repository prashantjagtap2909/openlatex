# Architecture

OpenLaTeX is a **frontend-only** Next.js application. There is no
backend, no database and no document ever leaves the browser.

## Request / data flow

```
/ (editor)                /projects            /templates          /settings
    │                         │                    │                   │
    └────────────── Zustand store (persisted to localStorage) ─────────┘
                              │
                    projects: Project[]
                      files[] · mainFileId · settings
```

- **State** (`src/store/editorStore.ts`) - Zustand with `persist`
  middleware under the `openlatex-store-v1` localStorage key. On first
  run it seeds the “Getting Started” project (see
  `src/lib/latex/default-project.ts`). Settings (theme, engine, source
  mode, editor preferences) live in the same store.
- **Editing** (`src/components/editor/CodeEditor.tsx`) - CodeMirror 6
  with a custom LaTeX/Markdown `StreamLanguage`, autocomplete, search,
  folding and a `@codemirror/lint` bridge to the analyser. Toolbar and
  symbol insertions communicate with the editor through
  `openlatex:insert` / `openlatex:scroll-to-line` window events.

## Compiling (100% in-browser)

`src/lib/latex/compile.ts` picks an engine by the user's setting:

1. **Built-in preview (default)** - `src/lib/latex/preview.ts` renders
   LaTeX to a paginated HTML document: sections, lists, figures
   (embedded from project image files), tables, abstracts, theorem
   boxes, bibliography from `.bib` files, and maths via KaTeX.
2. **latex.js (`auto` / `latexjs`)** - faithful LaTeX→HTML via the
   `latex.js` parser. Constructs it cannot handle (equations, figures,
   most packages) skip/fall back to the built-in renderer automatically.
3. **Markdown mode** - `src/lib/latex/markdown.ts` converts the active
   `.md` file **directly to LaTeX**, then typesets the generated `.tex`
   through the built-in renderer. Toggling the switch converts the
   current document into the *paired* counterpart file
   (`main.tex` ⇄ `main.md`) - the same two files are reused forever.

Every compile first runs `src/lib/latex/analyze.ts`, a static checker
for unclosed braces/environments, missing `\begin/\end{document}`,
undefined `\ref`s, duplicate labels, citations missing from the `.bib`,
and missing `\includegraphics` files. Diagnostics appear in the compile
log and as editor squiggles; clicking a log entry jumps to the line.

## PDF export

Frontend-only means no server-side `pdflatex`. **Download as PDF** uses
the browser's print pipeline: a print-only copy of the typeset page is
shown under `@media print` (see `PreviewPane`), producing a faithful
A4 PDF. `.tex` and project `.zip` exports are always complete and
compile identically in any standard LaTeX installation.

## Routing & deployment

Static export (`output: "export"`, `trailingSlash: true`) produces
four routes in `out/`: `/` (editor - there is intentionally no
homepage), `/projects`, `/templates`, `/settings`. See
[DEPLOYMENT.md](DEPLOYMENT.md).

## Privacy & security model

Documents, images and settings are stored only in the origin's
localStorage. No analytics, no accounts, no uploads. Imported files
and zip archives are parsed locally; user content is escaped before
being inserted into the preview DOM (see `escapeHtml`/`renderInline`).
Report vulnerabilities via [SECURITY.md](../SECURITY.md).
