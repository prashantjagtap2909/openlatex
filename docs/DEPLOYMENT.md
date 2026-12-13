# Deployment

OpenLaTeX is a fully static site. `npm run build` writes plain
HTML/CSS/JS to `out/` - there are no environment variables, no server
process and nothing to configure.

## Any static host

```bash
npm ci
npm run build        # outputs to out/
```

Serve `out/` with any static file server, e.g.:

- **Vercel / Netlify / Cloudflare Pages** - point the platform at the
  repo; build command `npm run build`, output directory `out`.
- **GitHub Pages** — this repository publishes at
  https://prashantjagtap2909.github.io/openlatex/ via the included
  `.github/workflows/deploy-pages.yml` workflow (enable it once in
  Settings → Pages → Source: GitHub Actions). Routes are folder-style
  (`/projects/` → `projects/index.html`) thanks to `trailingSlash: true`,
  and the workflow sets `NEXT_PUBLIC_BASE_PATH=/openlatex` automatically
  for the project-site sub-path.
- **Nginx / Caddy / Apache** - point the document root at `out/` and
  serve directory indexes; no rewrite rules are required.

## Docker

```bash
docker build -t openlatex .
docker run --rm -p 8080:80 openlatex
# http://localhost:8080
```

The image builds the static export with Node 20 and serves it with
nginx. Because the app is frontend-only, a single container (or any
CDN cache of `out/`) is the whole deployment.

## Notes for self-hosters

- **HTTPS recommended** - projects live in each visitor's browser
  localStorage, scoped to your origin. Changing the origin = fresh
  projects (export `.zip` backups before migrating domains).
- **No customisation needed** - branding and metadata live in
  `src/app/layout.tsx` and `public/favicon.svg`; colours in
  `src/app/globals.css` design tokens.
- **Updates** - rebuild and redeploy `out/`; returning users keep
  their stored projects because the localStorage key
  (`openlatex-store-v1`) is stable across releases.
