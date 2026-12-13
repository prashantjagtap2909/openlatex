import katex from "katex";
import { escapeHtml } from "@/lib/utils";
import type { LatexFile } from "@/types";
import { parseBibKeys } from "./analyze";

interface RenderContext {
  files: LatexFile[];
  citeOrder: Map<string, number>;
  labelOrder: Map<string, number>;
  sections: { level: number; title: string }[];
  equationNo: number;
}

function stripComments(source: string): string {
  return source
    .split("\n")
    .map((line) => {
      let out = "";
      for (let i = 0; i < line.length; i++) {
        if (line[i] === "%" && line[i - 1] !== "\\") break;
        out += line[i];
      }
      return out.replaceAll("\\%", "\u0001");
    })
    .join("\n");
}

function renderMath(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode: display,
      throwOnError: false,
      strict: false,
      trust: true,
    });
  } catch {
    return `<code class="ol-math-fallback">${escapeHtml(tex)}</code>`;
  }
}

function balancedArg(s: string, start: number): { value: string; end: number } | null {
  // start points at "{"
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "\\") { i++; continue; }
    if (s[i] === "{") depth++;
    if (s[i] === "}") {
      depth--;
      if (depth === 0) return { value: s.slice(start + 1, i), end: i + 1 };
    }
  }
  return null;
}

function replaceCommandArgs(input: string, make: (arg: string, raw: string) => string): string {
  let result = input;
  const re = /\\[a-zA-Z@]+\*?\s*\{/;
  for (let guard = 0; guard < 60; guard++) {
    const m = re.exec(result);
    if (!m) break;
    const braceIdx = m.index + m[0].length - 1;
    const parsed = balancedArg(result, braceIdx);
    if (!parsed) break;
    const replacement = make(parsed.value, result.slice(m.index, parsed.end));
    result = result.slice(0, m.index) + replacement + result.slice(parsed.end);
  }
  return result;
}

export function renderInline(input: string, ctx: RenderContext): string {
  const holders: string[] = [];
  const hold = (html: string) => `\u0000${holders.length - 1 + 1 - 1}\u0000` && (() => { holders.push(html); return `\u0000${holders.length - 1}\u0000`; })();

  let s = input;
  // Display/inline math first (on raw LaTeX).
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_m, tex: string) => hold(renderMath(tex, false)));
  s = s.replace(/\$([\s\S]*?)\$/g, (_m, tex: string) => hold(renderMath(tex.replaceAll("\\", "\\"), false)));
  // Display-math blocks generated earlier in the pipeline are already HTML:
  // hold them so paragraph escaping never shows their tags as visible text.
  s = s.replace(/<div class="ol-display-math">[\s\S]*?<\/div>/g, (m) => hold(m));

  // Symbol commands & logos whose rendered form is literal text.
  // They are held as placeholders so escaping/stripping cannot eat them.
  const symbolText = ["\\", "&gt;", "&lt;", "&amp;", "%", "$", "_", "~", "^", "&#123;", "&#125;"];
  const symbolRe = /\\(textbackslash|textgreater|textless|textamp|textpercent|textdollar|textunderscore|textasciitilde|textasciicircum|textbraceleft|textbraceright)\b/g;
  const symbolNames = ["textbackslash", "textgreater", "textless", "textamp", "textpercent", "textdollar", "textunderscore", "textasciitilde", "textasciicircum", "textbraceleft", "textbraceright"];
  s = s
    .replace(/\\LaTeX(?:\{\}|2e)?/g, "LaTeX")
    .replace(/\\TeX(?:\{\})?/g, "TeX")
    .replace(symbolRe, (_m, name: string) => `\u0006${symbolNames.indexOf(name)}\u0006`);

  s = escapeHtml(s);

  // Citations & references (command names survive escaping).
  s = s.replace(/\\cite[tp]?\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}/g, (_m, keys: string) => {
    const nums = keys.split(",").map((k) => k.trim()).filter(Boolean).map((key) => {
      if (!ctx.citeOrder.has(key)) ctx.citeOrder.set(key, ctx.citeOrder.size + 1);
      return ctx.citeOrder.get(key);
    });
    return `<sup class="ol-cite">[${nums.join(", ")}]</sup>`;
  });
  s = s.replace(/\\(?:eqref|ref|pageref)\{([^}]+)\}/g, (_m, label: string) => {
    if (!ctx.labelOrder.has(label)) ctx.labelOrder.set(label, ctx.labelOrder.size + 1);
    return `<span class="ol-ref">${ctx.labelOrder.get(label)}</span>`;
  });

  // Links.
  s = s.replace(/\\href\{([^}]+)\}\{([^{}]*)\}/g, (_m, url: string, text: string) => `<a href="${url}" target="_blank" rel="noreferrer">${text}</a>`);
  s = s.replace(/\\url\{([^}]+)\}/g, (_m, url: string) => `<a href="${url}" target="_blank" rel="noreferrer">${url}</a>`);

  // Emphasis / style commands with a single argument.
  const styles: Record<string, string> = {
    textbf: "<strong>$1</strong>", textit: "<em>$1</em>", emph: "<em>$1</em>",
    texttt: "<code>$1</code>", textsc: '<span style="font-variant: small-caps">$1</span>',
    underline: "<u>$1</u>", mathbf: "<strong>$1</strong>", mathit: "<em>$1</em>",
    text: "$1", mbox: "$1", fbox: '<span class="ol-fbox">$1</span>',
  };
  for (const [cmd, tpl] of Object.entries(styles)) {
    const re = new RegExp(`\\\\${cmd}\\\*?\\{([^{}]*)\\}`, "g");
    s = s.replace(re, tpl);
  }
  // Math-mode font commands left behind.
  s = s.replace(/\\(?:mathrm|mathbf|mathit|mathbb|mathcal|boldsymbol)\{([^{}]*)\}/g, "$1");

  // Nested emphasis: unwrap remaining known formatting one level at a time.
  for (let i = 0; i < 8; i++) {
    const next = replaceCommandArgs(s, (arg) => arg);
    if (next === s) break;
    s = next;
  }

  // Spacing & symbols.
  s = s
    .replaceAll("\u0001", "%")
    .replace(/\\,/g, " ").replace(/\\;/g, " ").replace(/\\:/g, " ").replace(/\\ /g, " ")
    .replace(/\\\\(\[[^\]]*\])?/g, "<br/>")
    .replace(/---/g, "-").replace(/--/g, "–")
    .replace(/``/g, "“").replace(/''/g, "”")
    .replace(/~/g, "&nbsp;")
    .replace(/\\[a-zA-Z@]+\*?/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/&nbsp; /g, "&nbsp;");

  s = s.replace(/\u0006(\d+)\u0006/g, (_m, i: string) => symbolText[Number(i)] ?? "");
  return s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => holders[Number(i)] ?? "");
}

function extractEnvironments(source: string, names: string[], render: (name: string, inner: string, full: string) => string): string {
  let result = source;
  for (const name of names) {
    let guard = 0;
    while (guard++ < 40) {
      const beginTag = `\\begin{${name}}`;
      const start = result.indexOf(beginTag);
      if (start === -1) break;
      // allow optional [...] / {...} args right after begin - skip to content start roughly by finding end tag at same nesting
      let depth = 1;
      let cursor = start + beginTag.length;
      let endIdx = -1;
      let endTagLen = 0;
      const endTag = `\\end{${name}}`;
      while (cursor < result.length) {
        const nextBegin = result.indexOf(beginTag, cursor);
        const nextEnd = result.indexOf(endTag, cursor);
        if (nextEnd === -1) break;
        if (nextBegin !== -1 && nextBegin < nextEnd) { depth++; cursor = nextBegin + beginTag.length; }
        else { depth--; if (depth === 0) { endIdx = nextEnd; endTagLen = endTag.length; break; } cursor = nextEnd + endTag.length; }
      }
      if (endIdx === -1) break;
      const inner = result.slice(start + beginTag.length, endIdx);
      const rendered = render(name, inner, result.slice(start, endIdx + endTagLen));
      result = result.slice(0, start) + rendered + result.slice(endIdx + endTagLen);
    }
  }
  return result;
}

function parseBibEntries(content: string): { key: string; title: string; author: string; year: string }[] {
  const entries: { key: string; title: string; author: string; year: string }[] = [];
  const re = /@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)(?=\n@\w+\s*\{|\s*$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const body = m[3];
    const field = (name: string) => {
      const fm = new RegExp(`${name}\\s*=\\s*\\{([^}]*)\\}`).exec(body);
      return fm ? fm[1].replace(/\s+/g, " ").trim() : "";
    };
    entries.push({ key: m[2], title: field("title") || m[2], author: field("author"), year: field("year") });
  }
  return entries;
}

function renderFigure(inner: string, ctx: RenderContext): string {
  const graphic = /\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/.exec(inner);
  const caption = /\\caption\{([\s\S]*?)\}\s*(?:\\label\{[^}]*\})?/.exec(inner)?.[1] ?? "";
  const labelM = /\\label\{([^}]+)\}/.exec(inner);
  if (labelM) ctx.labelOrder.set(labelM[1], ctx.labelOrder.size + 1);
  let img = "";
  if (graphic) {
    const target = graphic[1].toLowerCase();
    const file = ctx.files.find((f) => f.dataUrl && (f.name.toLowerCase() === target || f.name.toLowerCase().startsWith(target + ".")));
    img = file?.dataUrl
      ? `<img class="ol-figure-img" src="${file.dataUrl}" alt="${escapeHtml(graphic[1])}" />`
      : `<div class="ol-figure-placeholder"><span>🖼 ${escapeHtml(graphic[1])}</span><small>Add this image to the project files to see it here.</small></div>`;
  }
  return `<figure class="ol-figure">${img}${caption ? `<figcaption>${renderInline(caption, ctx)}</figcaption>` : ""}</figure>`;
}

function renderTable(inner: string, ctx: RenderContext): string {
  const tabular = /\\begin\{tabular\}(?:\{[^{}]*\})?([\s\S]*?)\\end\{tabular\}/.exec(inner);
  const body = tabular ? tabular[1] : inner;
  const caption = /\\caption\{([^}]*)\}/.exec(inner)?.[1] ?? "";
  const rows = body.split(/\\\\/).map((r) => r.replace(/\\hline/g, "").trim()).filter(Boolean);
  const cells = rows.map((row) => row.split("&").map((c) => `<td>${renderInline(c.trim(), ctx)}</td>`).join(""));
  return `<div class="ol-table-wrap">${caption ? `<p class="ol-table-caption">${renderInline(caption, ctx)}</p>` : ""}<table class="ol-table">${cells.map((c) => `<tr>${c}</tr>`).join("")}</table></div>`;
}

function renderList(name: string, inner: string, ctx: RenderContext): string {
  const items = inner.split(/\\item\b/).slice(1).map((it) => it.trim()).filter(Boolean);
  const tag = name === "enumerate" ? "ol" : "ul";
  const lis = items.map((it) => `<li>${renderInline(it.replace(/\[[^\]]*\]\s*/, ""), ctx)}</li>`).join("");
  return `<${tag} class="ol-list">${lis}</${tag}>`;
}

function renderBlocks(body: string, ctx: RenderContext, meta: { title: string; author: string; date: string }): string {
  let s = body;

  // Verbatim-like blocks.
  s = extractEnvironments(s, ["verbatim", "lstlisting", "minted"], (_n, inner) => `<pre class="ol-verbatim">${escapeHtml(inner.replace(/^\s*\[[^\]]*\]\s*/, "").replace(/^\{[^}]*\}\s*/, ""))}</pre>`);

  // Math environments.
  s = extractEnvironments(s, ["equation*", "equation", "align*", "align", "gather*", "gather", "multline*", "multline"], (name, inner) => {
    const numbered = !name.endsWith("*");
    const tex = inner.replace(/\\label\{[^}]*\}/g, "").trim();
    ctx.equationNo += numbered ? 1 : 0;
    const num = numbered ? `<span class="ol-eq-no">(${ctx.equationNo})</span>` : "";
    const joined = tex.split("\\\\").map((l) => l.trim()).filter(Boolean).join(" \\\\ ");
    const forKaTeX = /^(align|gather)/.test(name) ? `\\begin{aligned}${joined}\\end{aligned}` : joined;
    return `<div class="ol-display-math">${renderMath(forKaTeX, true)}${num}</div>`;
  });
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_m, tex: string) => `<div class="ol-display-math">${renderMath(tex, true)}</div>`);
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_m, tex: string) => `<div class="ol-display-math">${renderMath(tex, true)}</div>`);

  // Structured environments.
  s = extractEnvironments(s, ["figure*", "figure"], (_n, inner) => renderFigure(inner, ctx));
  s = extractEnvironments(s, ["table*", "table"], (_n, inner) => renderTable(inner, ctx));
  s = extractEnvironments(s, ["itemize", "enumerate", "description"], (name, inner) => renderList(name, inner, ctx));
  s = extractEnvironments(s, ["abstract"], (_n, inner) => `<div class="ol-abstract"><h4>Abstract</h4><p>${renderInline(inner, ctx)}</p></div>`);
  s = extractEnvironments(s, ["quote", "quotation"], (_n, inner) => `<blockquote>${renderInline(inner, ctx)}</blockquote>`);
  s = extractEnvironments(s, ["center", "flushleft", "flushright"], (_n, inner) => `<div style="text-align:center">${renderInline(inner, ctx)}</div>`);
  s = extractEnvironments(s, ["theorem", "lemma", "proof", "definition", "proposition", "corollary"], (name, inner) => `<div class="ol-env-box"><strong>${name[0].toUpperCase() + name.slice(1)}.</strong> ${renderInline(inner, ctx)}</div>`);
  // Beamer frames: the first {…} argument is the slide title.
  s = extractEnvironments(s, ["frame"], (_n, inner) => {
    const tm = /^\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/.exec(inner);
    const frameTitle = tm ? tm[1] : "";
    const rest = tm ? inner.slice(tm[0].length) : inner;
    return `<div class="ol-frame">${frameTitle ? `<h3 class="ol-heading">${renderInline(frameTitle, ctx)}</h3>` : ""}${renderBlocks(rest, ctx, meta)}</div>`;
  });
  // Any other environment: keep its content, drop the wrapper.
  s = s.replace(/\\begin\{[^{}]*\}(?:\[[^\]]*\])?(?:\{[^{}]*\})?/g, "").replace(/\\end\{[^{}]*\}/g, "");

  // Title block.
  if (/\\(?:maketitle|titlepage)/.test(s)) {
    const titleBlock = `<div class="ol-titleblock"><h1 class="ol-doc-title">${escapeHtml(meta.title || "Untitled Document")}</h1>${meta.author ? `<p class="ol-doc-author">${escapeHtml(meta.author)}</p>` : ""}${meta.date ? `<p class="ol-doc-date">${escapeHtml(meta.date)}</p>` : ""}</div>`;
    s = s.replace(/\\(?:maketitle|titlepage)\*?/, `\n\n${titleBlock}\n\n`);
  }

  // Table of contents from collected headings (filled after heading pass below via placeholder).
  s = s.replace(/\\tableofcontents/g, "\u0002TOC\u0002");

  // Bibliography. (\bibliographystyle must be removed first - it starts
  // with the \bibliography prefix and would otherwise leak "styleplain".)
  s = s.replace(/\\bibliographystyle(?:\[[^\]]*\])?\{[^}]*\}/g, "");
  s = s.replace(/\\(?:bibliography|printbibliography)\b(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, () => {
    const entries: ReturnType<typeof parseBibEntries> = [];
    for (const f of ctx.files) if (f.kind === "bib") entries.push(...parseBibEntries(f.content));
    if (!entries.length) return `<p class="ol-muted">(bibliography is empty - add a .bib file)</p>`;
    const items = entries.map((e, i) => {
      if (!ctx.citeOrder.has(e.key)) ctx.citeOrder.set(e.key, i + 1);
      return `<li>${e.author ? `${renderInline(e.author, ctx)} ` : ""}${e.title}${e.year ? ` (${e.year})` : ""}</li>`;
    }).join("");
    return `\n\n<h2>References</h2><ol class="ol-refs">${items}</ol>\n\n`;
  });

  s = s.replace(/\\newpage|\\clearpage/g, '\n\n<div class="ol-pagebreak"></div>\n\n');
  s = s.replace(/\\(vspace|hspace)\{[^}]*\}/g, "");

  // Split blocks generously: documents often omit blank lines between
  // \maketitle, headings and environments, so force breaks around them.
  s = s
    .replace(/\n\\((?:part|chapter|section|subsection|subsubsection|paragraph)\*?\{)/g, "\n\n\\$1")
    .replace(/([^\n])(\s*\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?\{)/g, "$1\n\n$2")
    .replace(/\n(<(?:div|figure|ul|ol|pre|blockquote)[\s>])/g, "\n\n$1")
    .replace(/(<\/(?:div|figure|ul|ol|pre|blockquote)>)\n(?=[^\s<])/g, "$1\n\n");

  // Headings + paragraphs.
  const counters = { chapter: 0, section: 0, subsection: 0, subsubsection: 0 };
  const out: string[] = [];
  const blocks = s.split(/\n\s*\n/);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const heading = /\\(part|chapter|section|subsection|subsubsection|paragraph)\*?\s*\{/.exec(trimmed);
    if (heading && trimmed.startsWith(`\\${heading[1]}`)) {
      const level = heading[1];
      const argStart = trimmed.indexOf("{", trimmed.indexOf(level));
      const parsed = balancedArg(trimmed, argStart);
      const title = parsed ? parsed.value : trimmed;
      const starred = /\\(part|chapter|section|subsection|subsubsection)\*/.test(trimmed);
      let prefix = "";
      if (!starred) {
        if (level === "chapter") { counters.chapter++; counters.section = 0; prefix = `${counters.chapter}. `; }
        else if (level === "section") { counters.section++; counters.subsection = 0; prefix = counters.chapter ? `${counters.chapter}.${counters.section}. ` : `${counters.section}. `; }
        else if (level === "subsection") { counters.subsection++; prefix = `${counters.section}.${counters.subsection} `; }
      }
      const tag = level === "part" || level === "chapter" || level === "section" ? "h2" : level === "subsection" ? "h3" : "h4";
      ctx.sections.push({ level: counters.chapter + counters.section ? 1 : 1, title: prefix + title });
      out.push(`<${tag} class="ol-heading">${escapeHtml(prefix)}${renderInline(title, ctx)}</${tag}>`);
      const rest = parsed ? trimmed.slice(parsed.end).trim() : "";
      if (rest) out.push(`<p>${renderInline(rest, ctx)}</p>`);
      continue;
    }
    if (trimmed.startsWith("<ol") || trimmed.startsWith("<ul") || trimmed.startsWith("<figure") || trimmed.startsWith("<div") || trimmed.startsWith("<pre") || trimmed.startsWith("<blockquote") || trimmed.startsWith("<table") || trimmed.startsWith("<h2") || trimmed.startsWith("<h3") || trimmed.startsWith("<h4")) {
      out.push(trimmed);
      continue;
    }
    out.push(`<p>${renderInline(trimmed, ctx)}</p>`);
  }

  let html = out.join("\n");
  if (html.includes("\u0002TOC\u0002")) {
    const tocItems = ctx.sections.map((sec) => `<li>${renderInline(sec.title, ctx)}</li>`).join("");
    html = html.replace("\u0002TOC\u0002", `<div class="ol-toc"><h2>Contents</h2><ol>${tocItems}</ol></div>`);
  }
  return html;
}

export function renderBuiltinPreview(source: string, files: LatexFile[]): string {
  const ctx: RenderContext = { files, citeOrder: new Map(), labelOrder: new Map(), sections: [], equationNo: 0 };
  const noComments = stripComments(source);

  const argOf = (cmd: string): string => {
    const idx = noComments.indexOf(`\\${cmd}`);
    if (idx === -1) return "";
    const brace = noComments.indexOf("{", idx);
    if (brace === -1) return "";
    return balancedArg(noComments, brace)?.value ?? "";
  };
  const cleanMeta = (value: string): string => {
    let v = value
      .replace(/\\today\b/g, new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }))
      .replace(/\\\\/g, ", ");
    for (let i = 0; i < 6; i++) {
      const next = v.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?\{([^{}]*)\}/g, "$1 ");
      if (next === v) break;
      v = next;
    }
    return v.replace(/\\[a-zA-Z@]+\*?/g, " ").replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
  };
  const meta = {
    title: cleanMeta(argOf("title")),
    author: cleanMeta(argOf("author")),
    date: cleanMeta(argOf("date")),
  };

  const beginIdx = noComments.indexOf("\\begin{document}");
  const endIdx = noComments.indexOf("\\end{document}");
  let body = noComments;
  if (beginIdx !== -1) body = noComments.slice(beginIdx + "\\begin{document}".length, endIdx === -1 ? undefined : endIdx);

  const classMatch = /\\documentclass(?:\[[^\]]*\])?\{([^}]+)\}/.exec(noComments);
  const docClass = classMatch?.[1] ?? "article";
  const inner = renderBlocks(body, ctx, meta);
  const bibNote = parseBibKeys(files.filter((f) => f.kind === "bib").map((f) => f.content).join("\n")).length
    ? ""
    : "";

  return `<div class="ol-page ol-page--${escapeHtml(docClass)}">${inner}${bibNote}</div>`;
}
