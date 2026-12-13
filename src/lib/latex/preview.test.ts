import { describe, expect, it } from "vitest";
import { renderBuiltinPreview } from "./preview";
import type { LatexFile } from "@/types";

const doc = (body: string) => `\\documentclass{article}\n\\title{My Title}\n\\author{Me}\n\\begin{document}\n\\maketitle\n${body}\n\\end{document}`;

describe("renderBuiltinPreview", () => {
  it("renders title block and numbered sections", () => {
    const html = renderBuiltinPreview(doc("\\section{Intro}\nHello world."), []);
    expect(html).toContain("My Title");
    expect(html).toContain("1. Intro");
    expect(html).toContain("Hello world.");
  });

  it("renders inline and display math with KaTeX", () => {
    const html = renderBuiltinPreview(doc("Inline $E=mc^2$ math.\n\n\\begin{equation}\nx^2+y^2=z^2\n\\end{equation}"), []);
    expect(html).toContain("katex");
    expect(html).toContain("(1)");
  });

  it("renders lists and emphasis", () => {
    const html = renderBuiltinPreview(doc("\\begin{itemize}\n\\item One \\textbf{bold}\n\\item Two\n\\end{itemize}"), []);
    expect(html).toContain("<ul");
    expect(html).toContain("<strong>bold</strong>");
  });

  it("shows a placeholder for missing figure files", () => {
    const html = renderBuiltinPreview(doc("\\begin{figure}\n\\includegraphics{chart.png}\n\\caption{A chart}\n\\end{figure}"), []);
    expect(html).toContain("chart.png");
    expect(html).toContain("A chart");
  });

  it("embeds uploaded figure images", () => {
    const files: LatexFile[] = [{ id: "i", name: "chart.png", kind: "image", content: "", dataUrl: "data:image/png;base64,AAA", updatedAt: 0 }];
    const html = renderBuiltinPreview(doc("\\begin{figure}\n\\includegraphics{chart.png}\n\\end{figure}"), files);
    expect(html).toContain("data:image/png;base64,AAA");
  });

  it("renders inline display math without showing HTML tags", () => {
    const html = renderBuiltinPreview(doc("Result: $$x^2+y^2$$ done."), []);
    expect(html).toContain("ol-display-math");
    expect(html).not.toContain("&lt;div");
    expect(html).not.toMatch(/&lt;\/?(div|span|h\d|ol|li)/);
  });

  it("renders LaTeX logo and symbol commands as text", () => {
    const html = renderBuiltinPreview(doc("Lamport created \\LaTeX{}. File \\textgreater{} New. Path \\texttt{a\\textbackslash b}."), []);
    expect(html).toContain("Lamport created LaTeX.");
    expect(html).toContain("File &gt; New.");
    expect(html).toContain("a\\");
  });

  it("renders bibliography entries", () => {
    const files: LatexFile[] = [{ id: "b", name: "refs.bib", kind: "bib", content: "@article{k1,\n author={Knuth, D.},\n title={Typesetting},\n year={1984}\n}", updatedAt: 0 }];
    const html = renderBuiltinPreview(doc("Text \\cite{k1}.\n\\bibliographystyle{plain}\n\\bibliography{refs}"), files);
    expect(html).toContain("Typesetting");
    expect(html).toContain("[1]");
    expect(html).not.toContain("styleplain");
    expect(html.split("References").length - 1).toBe(1);
    expect(html).not.toMatch(/&lt;\/?(h\d|ol|li)/);
  });
});
