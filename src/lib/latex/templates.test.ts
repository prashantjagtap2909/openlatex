import { describe, expect, it } from "vitest";
import { TEMPLATES, DEFAULT_MAIN_TEX } from "@/data/templates";
import { analyzeLatex } from "./analyze";
import { renderBuiltinPreview } from "./preview";
import type { LatexFile } from "@/types";

function visibleText(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
}

describe("all templates render cleanly in the built-in preview", () => {
  it("ships 10 templates including the default document", () => {
    expect(TEMPLATES.length).toBe(10);
    expect(TEMPLATES.some((t) => t.id === "blank")).toBe(true);
  });

  for (const template of TEMPLATES) {
    it(`renders "${template.name}" with no errors and no raw LaTeX`, () => {
      const files: LatexFile[] = [
        { id: "m", name: "main.tex", kind: "tex", content: template.source, updatedAt: 0 },
        ...(template.extraFiles ?? []).map((f, i) => ({
          id: `x${i}`,
          name: f.name,
          kind: "bib" as const,
          content: f.content,
          updatedAt: 0,
        })),
      ];
      const analysis = analyzeLatex(template.source, files);
      const errors = analysis.diagnostics.filter((d) => d.severity === "error");
      expect(errors, errors.map((e) => e.message).join("; ")).toEqual([]);

      const html = renderBuiltinPreview(template.source, files);
      const text = visibleText(html);
      expect(html).toContain("ol-page");
      expect(text.length).toBeGreaterThan(40);
      // No un-rendered LaTeX commands or HTML tags may leak into the visible text.
      expect(text).not.toMatch(/\\(begin|end|section|subsection|chapter|item|caption|label|includegraphics|maketitle|titlepage|opening|closing|signature|address|bibliography)\b/);
      expect(text).not.toMatch(/<\/?(div|span|p|section|h\d|ol|ul|li)[\s>]/);
      // Escaped HTML leaking as visible text (e.g. "&lt;h2&gt;References") is the classic "showing tags" bug.
      expect(text).not.toMatch(/&lt;\/?(div|span|p|h\d|ol|ul|li)/);
      expect(text).not.toContain("ol-refs");
    });
  }

  it("default starter document renders with math, table and bibliography", () => {
    const files: LatexFile[] = [
      { id: "m", name: "main.tex", kind: "tex", content: DEFAULT_MAIN_TEX, updatedAt: 0 },
      { id: "b", name: "refs.bib", kind: "bib", content: "@article{knuth1984, author={Knuth, D.}, title={Literate Programming}, year={1984}}\n@book{lamport1994, author={Lamport, L.}, title={LaTeX}, year={1994}}", updatedAt: 0 },
    ];
    const html = renderBuiltinPreview(DEFAULT_MAIN_TEX, files);
    const text = visibleText(html);
    expect(text).toContain("Getting Started with OpenLaTeX");
    expect(text).toContain("LaTeX itself");
    expect(text).toContain("Literate Programming");
    expect(html).toContain("katex");
    expect(html).toContain("ol-table");
  });
});
