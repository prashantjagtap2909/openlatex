import { describe, expect, it } from "vitest";
import { analyzeLatex, countWords, parseBibKeys } from "./analyze";
import type { LatexFile } from "@/types";

const bib: LatexFile = { id: "1", name: "refs.bib", kind: "bib", content: "@article{knuth1984, title={T}, author={K}, year={1984}}", updatedAt: 0 };

describe("analyzeLatex", () => {
  it("reports a clean document with a matching bib entry", () => {
    const src = "\\documentclass{article}\n\\begin{document}\n\\section{A}\nSee \\cite{knuth1984} and \\ref{sec:b}.\n\\label{sec:b}\n\\end{document}";
    const result = analyzeLatex(src, [bib]);
    expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(result.sections).toBe(1);
  });

  it("flags unclosed environments and braces", () => {
    const src = "\\begin{document}\n\\begin{itemize}\n\\item x {\n\\end{document}";
    const result = analyzeLatex(src, []);
    expect(result.diagnostics.some((d) => /never closed/.test(d.message))).toBe(true);
    expect(result.diagnostics.some((d) => /Unclosed brace/.test(d.message))).toBe(true);
  });

  it("flags missing citations and undefined references", () => {
    const src = "\\begin{document}\n\\cite{ghost} \\ref{nowhere}\n\\end{document}";
    const result = analyzeLatex(src, [bib]);
    expect(result.diagnostics.some((d) => /Citation "ghost"/.test(d.message))).toBe(true);
    expect(result.diagnostics.some((d) => /no matching/.test(d.message))).toBe(true);
  });

  it("ignores braces inside comments", () => {
    const src = "\\begin{document}\n% a { comment\nok\n\\end{document}";
    const result = analyzeLatex(src, []);
    expect(result.diagnostics.filter((d) => /brace/.test(d.message))).toEqual([]);
  });
});

describe("countWords / parseBibKeys", () => {
  it("counts words ignoring commands", () => {
    expect(countWords("\\section{Hello} brave new world")).toBe(4);
  });
  it("parses bib keys", () => {
    expect(parseBibKeys(bib.content)).toEqual(["knuth1984"]);
  });
});
