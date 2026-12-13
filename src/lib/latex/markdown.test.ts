import { describe, expect, it } from "vitest";
import { latexToMarkdown, lintMarkdown, markdownToLatex, pairedFileName } from "./markdown";
import { renderBuiltinPreview } from "./preview";
import { analyzeLatex } from "./analyze";
import type { LatexFile } from "@/types";

const SAMPLE_MD = `---
title: My Notes
author: Jane Doe
date: 2026-01-01
---

# My Notes

Intro with **bold**, *italic*, \`code\` and a [link](https://example.com). Math $x^2$ inline.

## Lists

- First
- Second with ~~struck~~

1. One
2. Two

## Table

| Name | Score |
| :--- | ---: |
| Ann | 9 |

> A wise quote.

![A chart](chart.png)

\`\`\`
const x = 1;
\`\`\`

$$
E = mc^2
$$

100% guaranteed & ready #now.
`;

describe("markdownToLatex", () => {
  const tex = markdownToLatex(SAMPLE_MD);

  it("produces a complete document with front-matter title/author/date", () => {
    expect(tex).toContain("\\documentclass[11pt]{article}");
    expect(tex).toContain("\\title{My Notes}");
    expect(tex).toContain("\\author{Jane Doe}");
    expect(tex).toContain("\\maketitle");
    expect(tex).toContain("\\end{document}");
  });

  it("converts headings, emphasis, links and code", () => {
    expect(tex).toContain("\\section{Lists}");
    expect(tex).toContain("\\textbf{bold}");
    expect(tex).toContain("\\textit{italic}");
    expect(tex).toContain("\\texttt{code}");
    expect(tex).toContain("\\href{https://example.com}{link}");
    expect(tex).toContain("\\sout{struck}");
  });

  it("converts lists, tables, quotes, figures and fences", () => {
    expect(tex).toContain("\\begin{itemize}");
    expect(tex).toContain("\\begin{enumerate}");
    expect(tex).toContain("\\begin{tabular}{lr}");
    expect(tex).toContain("\\begin{quote}");
    expect(tex).toContain("\\includegraphics[width=0.9\\textwidth]{chart.png}");
    expect(tex).toContain("\\caption{A chart}");
    expect(tex).toContain("\\begin{verbatim}");
    expect(tex).toContain("const x = 1;");
  });

  it("keeps maths and escapes LaTeX specials", () => {
    expect(tex).toContain("$x^2$");
    expect(tex).toContain("\\begin{equation}");
    expect(tex).toContain("E = mc^2");
    expect(tex).toContain("100\\% guaranteed \\& ready \\#now.");
  });

  it("uses the first H1 as the document title", () => {
    const t = markdownToLatex("# Hello World\n\nBody text here.");
    expect(t).toContain("\\title{Hello World}");
    expect(t).not.toContain("\\section{Hello World}");
    expect(t).toContain("Body text here.");
  });

  it("generated LaTeX passes analysis and renders without raw tags", () => {
    const files: LatexFile[] = [{ id: "m", name: "main.tex", kind: "tex", content: tex, updatedAt: 0 }];
    const errors = analyzeLatex(tex, files).diagnostics.filter((d) => d.severity === "error");
    expect(errors).toEqual([]);
    const html = renderBuiltinPreview(tex, files);
    const text = html.replace(/<[^>]*>/g, " ");
    expect(text).toContain("My Notes");
    expect(html).not.toMatch(/&lt;\/?(div|span|h\d|ol|li)/);
    expect(html).toContain("katex");
  });
});

describe("latexToMarkdown", () => {
  it("converts sections, emphasis, lists, maths and links", () => {
    const md = latexToMarkdown(String.raw`\documentclass{article}
\title{Demo}
\author{Me}
\begin{document}
\maketitle
\section{Intro}
Hello \textbf{world} and \textit{all}.
\begin{itemize}
\item One
\item Two
\end{itemize}
Formula $x^2$ and \href{https://example.org}{site}.
\begin{equation}
E=mc^2
\end{equation}
\end{document}`);
    expect(md).toContain("title: Demo");
    expect(md).toContain("# Intro");
    expect(md).toContain("**world**");
    expect(md).toContain("- One");
    expect(md).toContain("$x^2$");
    expect(md).toContain("[site](https://example.org)");
    expect(md).toContain("$$");
    expect(md).toContain("E=mc^2");
  });

  it("preserves the bibliography and @refs through a round-trip", () => {
    const md = latexToMarkdown("\\begin{document}\nSee @eq:main and Equation~\\ref{eq:main}.\n\\bibliographystyle{plain}\n\\bibliography{refs}\n\\end{document}");
    expect(md).toContain("<!-- bibliography: refs -->");
    expect(md).not.toContain("styleplain");
    const tex = markdownToLatex(md, "", "refs.bib");
    expect(tex).toContain("\\bibliography{refs}");
    expect(tex).toContain("\\ref{eq:main}");
  });

  it("round-trips Markdown → LaTeX → Markdown keeping the content", () => {
    const md = latexToMarkdown(markdownToLatex(SAMPLE_MD));
    expect(md).toContain("My Notes");
    expect(md).toContain("**bold**");
    expect(md).toContain("First");
    expect(md).toContain("| Name | Score |");
  });
});

describe("pairedFileName (switch reuse, no duplicate files)", () => {
  it("maps main.tex <-> main.md onto each other", () => {
    expect(pairedFileName("main.tex", "md")).toBe("main.md");
    expect(pairedFileName("main.md", "tex")).toBe("main.tex");
    expect(pairedFileName("chapter-1.tex", "md")).toBe("chapter-1.md");
    expect(pairedFileName("notes", "tex")).toBe("notes.tex");
  });
});

describe("lintMarkdown", () => {
  it("flags unclosed fences", () => {
    const diags = lintMarkdown("# Hi\n\n```\ncode without end");
    expect(diags.some((d) => /Unclosed code fence/.test(d.message))).toBe(true);
  });
  it("passes clean markdown", () => {
    expect(lintMarkdown("# Hi\n\nSome **text**.")).toEqual([]);
  });
});
