# Security policy

OpenLaTeX is frontend-only: documents, images and settings never leave the
user's browser (they are stored in `localStorage`). There are no accounts,
no API keys, and no server-side processing of user documents - by design.

## Reporting a vulnerability

Please report privately via GitHub's *Report a vulnerability* button on the
repository (Security → Advisories), or email the maintainers. Do not open a
public issue for security problems.

Areas of particular interest: cross-site scripting through document content
or imported files/zip archives, and any path that could make a document
leave the browser without the user's explicit export action.

We aim to acknowledge reports within a few days and ship fixes promptly.
