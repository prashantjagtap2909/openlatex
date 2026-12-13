import { escapeHtml } from "@/lib/utils";
import type { Diagnostic } from "@/types";

/* ------------------------- Markdown → LaTeX ------------------------- */

function escapeLatex(text: string): string {
  return text
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/&/g, "\\&")
    .replace(/%/g, "\\%")
    .replace(/\$/g, "\\$")
    .replace(/#/g, "\\#")
    .replace(/_/g, "\\_")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

function escapeUrl(url: string): string {
  return url.replace(/%/g, "\\%").replace(/#/g, "\\#");
}

interface FrontMatter { title: string; author: string; date: string }

function parseFrontMatter(md: string): { meta: FrontMatter; body: string } {
  const meta: FrontMatter = { title: "", author: "", date: "" };
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?/.exec(md);
  if (!m) return { meta, body: md };
  for (const line of m[1].split("\n")) {
    const kv = /^(\w+)\s*:\s*(.+)$/.exec(line.trim());
    if (!kv) continue;
    const value = kv[2].trim().replace(/^["']|["']$/g, "");
    if (kv[1] === "title") meta.title = value;
    if (kv[1] === "author") meta.author = value;
    if (kv[1] === "date") meta.date = value;
  }
  return { meta, body: md.slice(m[0].length) };
}

export function markdownToLatex(markdown: string, fallbackTitle = "", bibliographyName?: string): string {
  const { meta, body: afterMeta } = parseFrontMatter(markdown.replace(/\r\n/g, "\n"));
  // A round-tripped LaTeX bibliography survives as an HTML comment marker.
  const bibFromComment = /<!--\s*bibliography:\s*([^\s]+?)\s*-->/.exec(afterMeta)?.[1];
  const bibName = bibliographyName ?? bibFromComment;
  let s = afterMeta.replace(/<!--[\s\S]*?-->/g, "");

  // Footnote definitions: [^id]: text
  const footnotes = new Map<string, string>();
  s = s.replace(/^\[\^([^\]]+)\]:\s*(.+)$/gm, (_m, id: string, text: string) => {
    footnotes.set(id, text.trim());
    return "";
  });

  // Block holders: fenced code and display math.
  type Block = { kind: "code"; lang: string; code: string } | { kind: "math"; tex: string };
  const blocks: Block[] = [];
  const blockToken = (b: Block) => {
    blocks.push(b);
    return `\n@@BLOCK${blocks.length - 1}@@\n`;
  };
  s = s.replace(/```(\w*)\s*\n([\s\S]*?)```/g, (_m, lang: string, code: string) => blockToken({ kind: "code", lang, code: code.replace(/\n$/, "") }));
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_m, tex: string) => blockToken({ kind: "math", tex: tex.trim() }));

  // Inline holders: code spans and inline math survive escaping untouched.
  const inlineHolders: string[] = [];
  const holdInline = (latex: string) => {
    inlineHolders.push(latex);
    return `\u0000${inlineHolders.length - 1}\u0000`;
  };
  s = s.replace(/`([^`]+)`/g, (_m, code: string) => holdInline(`\\texttt{${escapeLatex(code)}}`));
  s = s.replace(/(?<!\$)\$([^$\n]+)\$(?!\$)/g, (_m, tex: string) => holdInline(`$${tex}$`));

  const inline = (raw: string): string => {
    let t = raw;
    // Emphasis first (before escaping turns _ into \_).
    t = t.replace(/\*\*\*([^*]+)\*\*\*/g, (_m, x: string) => holdInline(`\\textbf{\\textit{${escapeLatex(x)}}}`));
    t = t.replace(/\*\*([^*]+)\*\*/g, (_m, x: string) => holdInline(`\\textbf{${escapeLatex(x)}}`));
    t = t.replace(/~~([^~]+)~~/g, (_m, x: string) => holdInline(`\\sout{${escapeLatex(x)}}`));
    t = t.replace(/__([^_]+)__/g, (_m, x: string) => holdInline(`\\textbf{${escapeLatex(x)}}`));
    t = t.replace(/\*([^*]+)\*/g, (_m, x: string) => holdInline(`\\textit{${escapeLatex(x)}}`));
    t = t.replace(/(?<![\w\u0000])_([^_]+)_(?![\w])/g, (_m, x: string) => holdInline(`\\textit{${escapeLatex(x)}}`));
    // Images & links (before escaping eats their punctuation).
    t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, alt: string, src: string) =>
      holdInline(alt ? `\\includegraphics[width=\\textwidth]{${escapeUrl(src)}}` : `\\includegraphics{${escapeUrl(src)}}`));
    t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, label: string, url: string) =>
      holdInline(`\\href{${escapeUrl(url)}}{${escapeLatex(label)}}`));
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) =>
      holdInline(`\\href{${escapeUrl(url)}}{${escapeLatex(label)}}`));
    t = t.replace(/<(https?:\/\/[^>\s]+)>/g, (_m, url: string) => holdInline(`\\url{${escapeUrl(url)}}`));
    // Footnote references.
    t = t.replace(/\[\^([^\]]+)\]/g, (_m, id: string) =>
      holdInline(footnotes.has(id) ? "\\footnote{" + escapeLatex(footnotes.get(id)!) + "}" : ""));
    // Inline HTML: drop tags, keep text.
    t = t.replace(/<[^>]+>/g, " ");
    t = escapeLatex(t);
    // Pandoc-style @label references (produced by latexToMarkdown) -> \ref.
    t = t.replace(/(^|\s)@([\p{L}\p{N}][\w:.-]*)/gu, (_m, prefix: string, id: string) => `${prefix}\\ref{${id}}`);
    return t.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => inlineHolders[Number(i)] ?? "");
  };

  const headingCmd = ["section", "subsection", "subsubsection", "paragraph", "subparagraph", "paragraph"];
  const lines = s.split("\n");
  const out: string[] = [];
  let titleUsed = Boolean(meta.title);
  // When a title is consumed (front matter or first H1), shift remaining
  // headings up one level so ## becomes \section in the article.
  let headingShift = meta.title ? 1 : 0;
  let i = 0;

  const isBlockStart = (line: string) =>
    /^#{1,6}\s/.test(line) || /^\s*([-*+]|\d+[.)])\s+/.test(line) || /^>\s?/.test(line) || /^\s*\|.*\|\s*$/.test(line)
    || /^@@BLOCK\d+@@$/.test(line.trim()) || /^(-{3,}|\*{3,}|_{3,})\s*$/.test(line);

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i++; continue; }

    const blockTok = /^@@BLOCK(\d+)@@$/.exec(trimmed);
    if (blockTok) {
      const b = blocks[Number(blockTok[1])];
      if (b?.kind === "code") out.push(`\\begin{verbatim}\n${b.code}\n\\end{verbatim}`);
      else if (b?.kind === "math") out.push(`\\begin{equation}\n${b.tex}\n\\end{equation}`);
      i++;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      if (level === 1 && (!titleUsed || text.trim().toLowerCase() === meta.title.trim().toLowerCase())) {
        if (!meta.title) meta.title = text.replace(/[*_`]/g, "");
        titleUsed = true;
        headingShift = 1;
        i++;
        continue;
      }
      const effectiveLevel = Math.max(1, level - headingShift);
      out.push(`\\${headingCmd[effectiveLevel - 1]}{${inline(text)}}`);
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(trimmed)) {
      out.push("\\noindent\\rule{\\textwidth}{0.4pt}");
      i++;
      continue;
    }

    // Table: header row followed by a |---| separator row.
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const splitRow = (r: string) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => (c.startsWith(":") && c.endsWith(":") ? "c" : c.endsWith(":") ? "r" : "l"));
      const rows: string[][] = [header];
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      const spec = aligns.join("");
      const bodyRows = rows.map((r) => r.map((c) => inline(c)).join(" & ") + " \\\\").join("\n");
      out.push(`\\begin{table}[h]\n\\centering\n\\begin{tabular}{${spec}}\n\\hline\n${bodyRows}\n\\hline\n\\end{tabular}\n\\end{table}`);
      continue;
    }

    // Lists (one nesting level handled via indent stack).
    if (/^(\s*)([-*+]|\d+[.)])\s+/.test(line)) {
      type Item = { level: number; ordered: boolean; text: string };
      const items: Item[] = [];
      while (i < lines.length) {
        const lm = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        if (!lm) break;
        const text = lm[3].replace(/^\[[ xX]\]\s+/, "");
        items.push({ level: Math.min(2, Math.floor(lm[1].replace(/\t/g, "  ").length / 2)), ordered: /\d/.test(lm[2]), text });
        i++;
      }
      let depth = 0;
      const stack: boolean[] = [];
      const openEnv = (ordered: boolean) => { out.push("\\begin{" + (ordered ? "enumerate" : "itemize") + "}"); stack.push(ordered); depth++; };
      const closeEnv = () => { const ordered = stack.pop(); out.push("\\end{" + (ordered ? "enumerate" : "itemize") + "}"); depth--; };
      for (const item of items) {
        while (depth < item.level + 1) openEnv(item.ordered);
        while (depth > item.level + 1) closeEnv();
        out.push(`  \\item ${inline(item.text)}`);
      }
      while (depth > 0) closeEnv();
      continue;
    }

    // Blockquote.
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { quoteLines.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`\\begin{quote}\n${inline(quoteLines.join(" ").trim())}\n\\end{quote}`);
      continue;
    }

    // Image alone in a paragraph → figure.
    const imgOnly = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)\s*$/.exec(trimmed);
    if (imgOnly) {
      const [, alt, src] = imgOnly;
      out.push(`\\begin{figure}[h]\n\\centering\n\\includegraphics[width=0.9\\textwidth]{${escapeUrl(src)}}${alt ? `\n\\caption{${escapeLatex(alt)}}` : ""}\n\\end{figure}`);
      i++;
      continue;
    }

    // Paragraph.
    const para: string[] = [trimmed];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { para.push(lines[i].trim()); i++; }
    const text = para.join(" ");
    // A paragraph that is only an image was handled above; inline() covers the rest.
    out.push(inline(text));
  }

  if (!meta.title && fallbackTitle) meta.title = fallbackTitle;
  const preamble = [
    "\\documentclass[11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage{amsmath, amssymb}",
    "\\usepackage{graphicx}",
    "\\usepackage{hyperref}",
    "\\usepackage[normalem]{ulem}",
    meta.title ? `\\title{${escapeLatex(meta.title)}}` : "",
    meta.author ? `\\author{${escapeLatex(meta.author)}}` : "",
    meta.date ? `\\date{${escapeLatex(meta.date)}}` : "",
    "\\begin{document}",
    meta.title ? "\\maketitle" : "",
  ].filter(Boolean).join("\n");

  const bibBlock = bibName ? `\\bibliographystyle{plain}\n\\bibliography{${bibName.replace(/\.bib$/i, "")}}` : "";
  return `${preamble}\n\n${out.join("\n\n")}${bibBlock ? `\n\n${bibBlock}` : ""}\n\n\\end{document}\n`;
}

/* ------------------------- LaTeX → Markdown ------------------------- */

export function latexToMarkdown(latex: string): string {
  const meta = { title: "", author: "", date: "" };
  const argOf = (cmd: string) => {
    const m = new RegExp(`\\\\${cmd}\\{([^{}]*)\\}`).exec(latex);
    return m ? m[1].replace(/\\\\/g, ", ").replace(/\\[a-zA-Z@]+\*?/g, "").trim() : "";
  };
  meta.title = argOf("title");
  meta.author = argOf("author");
  meta.date = argOf("date");

  let s = latex.replace(/%.*$/gm, "");
  // Bibliography commands: keep the .bib name as a comment marker so a
  // Markdown → LaTeX round-trip restores it (instead of leaking "plain refs").
  s = s.replace(/\\bibliographystyle(?:\[[^\]]*\])?\{[^}]*\}/g, "");
  s = s.replace(/\\(?:bibliography|printbibliography)\b(?:\[[^\]]*\])?(?:\{([^}]*)\})?/g, (_m, bib: string) =>
    bib ? `\n\n<!-- bibliography: ${bib.trim()} -->\n\n` : "");
  const begin = s.indexOf("\\begin{document}");
  const end = s.indexOf("\\end{document}");
  if (begin !== -1) s = s.slice(begin + "\\begin{document}".length, end === -1 ? undefined : end);

  // Verbatim / code blocks.
  const fences: string[] = [];
  s = s.replace(/\\begin\{(?:verbatim|lstlisting|minted)\}(?:\{[^{}]*\})?([\s\S]*?)\\end\{(?:verbatim|lstlisting|minted)\}/g, (_m, code: string) => {
    fences.push("```\n" + code.replace(/^\n|\n$/g, "") + "\n```");
    return `\n\n@@FENCE${fences.length - 1}@@\n\n`;
  });

  // Display math environments.
  s = s.replace(/\\begin\{(?:equation\*?|align\*?|gather\*?|multline\*?)\}([\s\S]*?)\\end\{(?:equation\*?|align\*?|gather\*?|multline\*?)\}/g,
    (_m, tex: string) => `\n\n$$\n${tex.replace(/\\label\{[^}]*\}/g, "").trim()}\n$$\n\n`);

  // Protect display maths from the line-by-line cleanup below.
  const mathBlocks: string[] = [];
  s = s.replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    mathBlocks.push(m);
    return `\n\n@@MATH${mathBlocks.length - 1}@@\n\n`;
  });

  // Figures → Markdown images.
  s = s.replace(/\\begin\{figure\*?\}([\s\S]*?)\\end\{figure\*?\}/g, (_m, inner: string) => {
    const src = /\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/.exec(inner)?.[1] ?? "";
    const cap = /\\caption\{([^{}]*)\}/.exec(inner)?.[1] ?? "";
    return src ? `\n\n![${cap}](${src})\n\n` : "";
  });

  // Tables → GFM tables.
  s = s.replace(/\\begin\{table\*?\}([\s\S]*?)\\end\{table\*?\}/g, (_m, inner: string) => {
    const tabular = /\\begin\{tabular\}(?:\{[^{}]*\})?([\s\S]*?)\\end\{tabular\}/.exec(inner)?.[1] ?? inner;
    const rows = tabular.split(/\\\\/).map((r) => r.replace(/\\hline/g, "").trim()).filter(Boolean)
      .map((r) => r.split("&").map((c) => c.trim()));
    if (!rows.length) return "";
    const mdRows = rows.map((r) => `| ${r.join(" | ")} |`);
    mdRows.splice(1, 0, `| ${rows[0].map(() => "---").join(" | ")} |`);
    return `\n\n${mdRows.join("\n")}\n\n`;
  });

  // Abstract → blockquote-ish paragraph kept simple.
  s = s.replace(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/g, (_m, inner: string) => `\n\n${inner.trim()}\n\n`);

  // Lists: convert \item lines (flat, one level).
  s = s.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (_m, inner: string) =>
    "\n" + inner.split(/\\item\b/).slice(1).map((it) => `- ${it.trim()}`).join("\n") + "\n");
  s = s.replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (_m, inner: string) =>
    "\n" + inner.split(/\\item\b/).slice(1).map((it, idx) => `${idx + 1}. ${it.trim()}`).join("\n") + "\n");

  // Headings.
  const levels: Record<string, number> = { section: 1, subsection: 2, subsubsection: 3, paragraph: 4, chapter: 1, part: 1 };
  const inlineMd = (text: string): string => {
    let t = text;
    // Protect inline maths so command/brace cleanup can't mangle it.
    const mathHolders: string[] = [];
    t = t.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, (m) => {
      mathHolders.push(m);
      return `\u0000${mathHolders.length - 1}\u0000`;
    });
    t = t.replace(/\\href\{([^}]+)\}\{([^{}]*)\}/g, "[$2]($1)");
    t = t.replace(/\\url\{([^}]+)\}/g, "<$1>");
    t = t.replace(/\\(textbf|mathbf)\{([^{}]*)\}/g, "**$2**");
    t = t.replace(/\\(textit|emph|text)\{([^{}]*)\}/g, "*$2*");
    t = t.replace(/\\texttt\{([^{}]*)\}/g, "`$1`");
    t = t.replace(/\\cite[tp]?\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}/g, (_m, keys: string) =>
      keys.split(",").map((k) => `[@${k.trim()}]`).join(" "));
    t = t.replace(/\\(?:eqref|ref)\{([^}]+)\}/g, "@$1");
    t = t.replace(/\\(?:maketitle|tableofcontents|newpage|clearpage|centering|label\{[^}]*\})/g, "");
    t = t.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?(?:\{([^{}]*)\})?/g, (_m, arg?: string) => (arg ? inlineMd(arg) : ""));
    t = t.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
    return t.replace(/\u0000(\d+)\u0000/g, (_m, idx: string) => mathHolders[Number(idx)] ?? "");
  };

  const lines = s.split("\n").map((line) => {
    const hm = /^\s*\\(part|chapter|section|subsection|subsubsection|paragraph)\*?\{/.exec(line);
    if (hm) {
      const brace = line.indexOf("{", line.indexOf(hm[1]));
      let depth = 0; let close = -1;
      for (let k = brace; k < line.length; k++) { if (line[k] === "{") depth++; if (line[k] === "}" && --depth === 0) { close = k; break; } }
      const title = close === -1 ? line.slice(brace + 1) : line.slice(brace + 1, close);
      return `${"#".repeat(levels[hm[1]] ?? 1)} ${inlineMd(title)}`;
    }
    return line;
  });

  // Any remaining environments: drop wrappers, keep content.
  s = lines.join("\n")
    .replace(/\\begin\{[^{}]*\}(?:\{[^{}]*\})?/g, "")
    .replace(/\\end\{[^{}]*\}/g, "");

  const frontmatter = meta.title || meta.author || meta.date
    ? `---\n${meta.title ? `title: ${meta.title}\n` : ""}${meta.author ? `author: ${meta.author}\n` : ""}${meta.date ? `date: ${meta.date}\n` : ""}---\n\n`
    : "";

  const body = s.split("\n").map((l) => (/^@@FENCE\d+@@$/.test(l.trim()) || l.includes("<!--") ? l : inlineMd(l)))
    .join("\n")
    .replace(/@@FENCE(\d+)@@/g, (_m, idx: string) => fences[Number(idx)] ?? "")
    .replace(/@@MATH(\d+)@@/g, (_m, idx: string) => mathBlocks[Number(idx)] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Inline-md was applied line-by-line above for non-fence lines; fence
  // placeholders were swapped back to code blocks afterwards.
  return `${frontmatter}${body ? titleCaseBody(body, meta.title) : ""}\n`;
}

function titleCaseBody(body: string, title: string): string {
  if (!title) return body;
  // If the body's first heading repeats the title, drop it (it lives in front matter).
  return body.replace(new RegExp(`^#\\s+${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\n+`, "i"), "");
}

/* ------------------------- Markdown linting ------------------------- */

export function lintMarkdown(md: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const lines = md.split("\n");
  let inFence = false;
  let fenceLine = 0;
  lines.forEach((line, idx) => {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      if (inFence) fenceLine = idx + 1;
    }
  });
  if (inFence) diagnostics.push({ severity: "error", message: "Unclosed code fence: add a closing ``` line.", line: fenceLine, source: "markdown" });
  const dollars = (md.match(/\$\$/g) ?? []).length;
  if (dollars % 2 === 1) diagnostics.push({ severity: "warning", message: "Unclosed display math: odd number of $$ markers.", source: "markdown" });
  // Broken table rows: pipe row followed by a separator with a different cell count.
  for (let i = 0; i + 1 < lines.length; i++) {
    if (/^\s*\|.*\|\s*$/.test(lines[i]) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (r: string) => r.trim().replace(/^\||\|$/g, "").split("|").length;
      if (cells(lines[i]) !== cells(lines[i + 1])) {
        diagnostics.push({ severity: "warning", message: "Table header and separator have different numbers of columns.", line: i + 2, source: "markdown" });
      }
    }
  }
  return diagnostics;
}

export const MARKDOWN_SNIPPETS: { id: string; label: string; insert: string }[] = [
  { id: "md-heading", label: "Heading", insert: "\n## New Heading\n\n" },
  { id: "md-bold", label: "Bold", insert: "**bold text**" },
  { id: "md-italic", label: "Italic", insert: "*italic text*" },
  { id: "md-code", label: "Code", insert: "`code`" },
  { id: "md-codeblock", label: "Code block", insert: "\n\n```\ncode here\n```\n\n" },
  { id: "md-link", label: "Link", insert: "[link text](https://example.com)" },
  { id: "md-image", label: "Image", insert: "\n\n![caption](image.png)\n\n" },
  { id: "md-list", label: "List", insert: "\n\n- First item\n- Second item\n\n" },
  { id: "md-tasks", label: "Task list", insert: "\n\n- [ ] To do\n- [x] Done\n\n" },
  { id: "md-quote", label: "Quote", insert: "\n\n> Quoted text\n\n" },
  { id: "md-table", label: "Table", insert: "\n\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n\n" },
  { id: "md-math", label: "Math", insert: "\n\n$$\nE = mc^2\n$$\n\n" },
  { id: "md-hr", label: "Divider", insert: "\n\n---\n\n" },
];

/** The counterpart file for a source file: main.tex -> main.md and back. */
export function pairedFileName(filename: string, extension: "tex" | "md"): string {
  const base = filename.replace(/\.(tex|md)$/i, "") || "document";
  return `${base}.${extension}`;
}

export function countMarkdownWords(md: string): number {
  const plain = md.replace(/```[\s\S]*?```/g, " ").replace(/[#>*`\-|[\]()!]/g, " ");
  const words = plain.match(/[\p{L}\p{N}]+/gu);
  return words ? words.length : 0;
}

/** Escape helper re-exported for tests / callers. */
export { escapeHtml };
