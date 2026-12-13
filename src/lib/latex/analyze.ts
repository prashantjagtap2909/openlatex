import type { Diagnostic, LatexFile } from "@/types";

function stripComment(line: string): string {
  let out = "";
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "%" && line[i - 1] !== "\\") break;
    out += line[i];
  }
  return out;
}

export function parseBibKeys(bibContent: string): string[] {
  const keys: string[] = [];
  const re = /@\w+\s*\{\s*([^,\s]+)\s*,/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(bibContent)) !== null) keys.push(m[1]);
  return keys;
}

export function countWords(source: string): number {
  let cleaned = source
    .replace(/%.*$/gm, " ")
    .replace(/\\(?:begin|end)\{[^{}]*\}/g, " ")
    .replace(/\\(?:includegraphics|cite\w*|ref|label|bibliography\w*|usepackage|documentclass)(?:\[[^\]]*\])?\{[^{}]*\}/g, " ");
  // Unwrap text-bearing commands so e.g. \section{Hello} still counts "Hello".
  for (let i = 0; i < 6; i++) {
    const next = cleaned.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?\{([^{}]*)\}/g, " $1 ");
    if (next === cleaned) break;
    cleaned = next;
  }
  cleaned = cleaned.replace(/\\[a-zA-Z@]+\*?/g, " ").replace(/[{}$\\]/g, " ");
  const words = cleaned.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu);
  return words ? words.length : 0;
}

export interface Analysis {
  diagnostics: Diagnostic[];
  labels: string[];
  citations: string[];
  sections: number;
  equations: number;
}

/** Lightweight static checker - runs entirely in the browser on every compile. */
export function analyzeLatex(source: string, files: LatexFile[]): Analysis {
  const diagnostics: Diagnostic[] = [];
  const lines = source.split("\n");
  const labels = new Map<string, number>();
  const citations = new Map<string, number>();
  const envStack: { name: string; line: number }[] = [];
  let braceDepth = 0;
  let sections = 0;
  let equations = 0;
  let hasBeginDocument = false;
  let hasEndDocument = false;

  const bibKeys = new Set<string>();
  for (const f of files) {
    if (f.kind === "bib") parseBibKeys(f.content).forEach((k) => bibKeys.add(k));
  }
  const fileNames = new Set(files.map((f) => f.name.toLowerCase()));

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const line = stripComment(rawLine);

    for (const ch of line) {
      if (ch === "{") braceDepth++;
      if (ch === "}") {
        braceDepth--;
        if (braceDepth < 0) {
          diagnostics.push({ severity: "error", message: "Unmatched closing brace `}`", line: lineNo, source: "analysis" });
          braceDepth = 0;
        }
      }
    }

    if (/\\begin\{document\}/.test(line)) hasBeginDocument = true;
    if (/\\end\{document\}/.test(line)) hasEndDocument = true;
    if (/\\section\*?\{/.test(line)) sections++;

    const envRe = /\\(begin|end)\{([^}]+)\}/g;
    let em: RegExpExecArray | null;
    while ((em = envRe.exec(line)) !== null) {
      const [, kind, name] = em;
      if (kind === "begin" && /(equation|align|gather|multline)/.test(name)) equations++;
      if (kind === "begin") envStack.push({ name, line: lineNo });
      else {
        const top = envStack.pop();
        if (!top || top.name !== name) {
          diagnostics.push({
            severity: "error",
            message: top
              ? `\\end{${name}} does not match \\begin{${top.name}} opened on line ${top.line}.`
              : `\\end{${name}} has no matching \\begin{${name}}.`,
            line: lineNo,
            source: "analysis",
          });
        }
      }
    }

    const labelRe = /\\label\{([^}]+)\}/g;
    let lm: RegExpExecArray | null;
    while ((lm = labelRe.exec(line)) !== null) {
      if (labels.has(lm[1])) {
        diagnostics.push({ severity: "warning", message: `Duplicate label "${lm[1]}" (first defined on line ${labels.get(lm[1])}).`, line: lineNo, source: "analysis" });
      } else labels.set(lm[1], lineNo);
    }

    const citeRe = /\\cite[tp]?\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}/g;
    let cm: RegExpExecArray | null;
    while ((cm = citeRe.exec(line)) !== null) {
      cm[1].split(",").map((s) => s.trim()).filter(Boolean).forEach((key) => { if (!citations.has(key)) citations.set(key, lineNo); });
    }

    const graphicsRe = /\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/g;
    let gm: RegExpExecArray | null;
    while ((gm = graphicsRe.exec(line)) !== null) {
      const target = gm[1].toLowerCase();
      const found = [...fileNames].some((n) => n === target || n.startsWith(target + "."));
      if (!found) diagnostics.push({ severity: "warning", message: `Included graphics "${gm[1]}" was not found among project files.`, line: lineNo, source: "analysis" });
    }
  });

  if (braceDepth > 0) diagnostics.push({ severity: "error", message: `Unclosed brace(s): ${braceDepth} "{" without matching "}".`, source: "analysis" });
  if (!hasBeginDocument) diagnostics.push({ severity: "error", message: "Missing \\begin{document}. Every LaTeX document must start its body with \\begin{document}.", source: "analysis" });
  if (!hasEndDocument) diagnostics.push({ severity: "warning", message: "Missing \\end{document}. Content after it is ignored by LaTeX.", source: "analysis" });

  for (const open of envStack) {
    diagnostics.push({ severity: "error", message: `\\begin{${open.name}} opened on line ${open.line} is never closed.`, line: open.line, source: "analysis" });
  }

  const refRe = /\\(?:eqref|ref|pageref)\{([^}]+)\}/g;
  let rm: RegExpExecArray | null;
  const body = source.split("\n").map(stripComment).join("\n");
  while ((rm = refRe.exec(body)) !== null) {
    if (!labels.has(rm[1])) {
      const lineNo = body.slice(0, rm.index).split("\n").length;
      diagnostics.push({ severity: "warning", message: `Reference "${rm[1]}" has no matching \\label{${rm[1]}}.`, line: lineNo, source: "analysis" });
    }
  }

  if (bibKeys.size > 0) {
    for (const [key, lineNo] of citations) {
      if (!bibKeys.has(key)) diagnostics.push({ severity: "warning", message: `Citation "${key}" is not present in your .bib file.`, line: lineNo, source: "analysis" });
    }
  } else if (citations.size > 0) {
    diagnostics.push({ severity: "warning", message: "You cite references but the project has no .bib file.", source: "analysis" });
  }

  return {
    diagnostics,
    labels: [...labels.keys()],
    citations: [...citations.keys()],
    sections,
    equations,
  };
}
