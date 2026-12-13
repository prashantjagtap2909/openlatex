# Third-party notices

OpenLaTeX is MIT-licensed (see [LICENSE](LICENSE)). It is built on the
following open-source libraries, each under its own license. This file
is a summary for convenience; the authoritative license text ships with
each package in `node_modules/<package>/LICENSE`.

## Runtime dependencies

| Package | Purpose | License |
| --- | --- | --- |
| next | React framework / static export | MIT |
| react, react-dom | UI runtime | MIT |
| tailwindcss, @tailwindcss/postcss, tw-animate-css | Styling | MIT |
| zustand | State management | MIT |
| lucide-react | Icons | ISC |
| class-variance-authority | Variant styling helpers | Apache-2.0 |
| clsx, tailwind-merge | Class-name utilities | MIT |
| katex | Maths rendering | MIT |
| latex.js | LaTeX → HTML rendering engine | MIT |
| jszip | Project .zip import/export | MIT (or GPLv3) |
| @codemirror/*, @lezer/highlight | Editor (CodeMirror 6) | MIT |

## Development dependencies

| Package | Purpose | License |
| --- | --- | --- |
| typescript | Type checking | Apache-2.0 |
| eslint, eslint-config-next | Linting | MIT |
| vitest | Unit tests | MIT |
| @types/* | Type declarations | MIT |

## Assets

- `public/latexjs/*.css` - stylesheets shipped with latex.js (MIT).
- Templates in `src/data/templates.ts` are original to this project and
  covered by the MIT license above.
