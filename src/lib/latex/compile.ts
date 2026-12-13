import type { CompileEngine, CompileResult, Diagnostic, Project } from "@/types";
import { analyzeLatex, countWords } from "./analyze";
import { renderBuiltinPreview } from "./preview";

async function renderWithLatexJs(source: string): Promise<string> {
  const mod = (await import("latex.js")) as unknown as {
    parse: (src: string, opts: { generator: unknown }) => { domFragment: () => Node };
    HtmlGenerator: new (opts?: Record<string, unknown>) => unknown;
  };
  // latex.js logs package errors to the console; keep the app console clean
  // because a fallback render follows whenever it cannot handle something.
  const origError = console.error;
  const origWarn = console.warn;
  console.error = () => {};
  console.warn = () => {};
  try {
    const generator = new mod.HtmlGenerator({ hyphenate: false });
    const doc = mod.parse(source, { generator });
    const fragment = doc.domFragment();
    const wrapper = document.createElement("div");
    wrapper.appendChild(fragment.cloneNode(true));
    return `<div class="ol-page latexjs-page">${wrapper.innerHTML}</div>`;
  } finally {
    console.error = origError;
    console.warn = origWarn;
  }
}

// Constructs latex.js commonly cannot render (it has no amsmath/tikz/etc.).
const LATEXJS_UNSUPPORTED = /\\begin\{(equation\*?|align\*?|gather\*?|multline\*?|figure\*?|table\*?|tabular|theorem|lemma|proof|verbatim|lstlisting|minted)}|\\usepackage(?:\[[^\]]*\])?\{[^}]*(?:amsmath|amssymb|tikz|geometry|hyperref|inputenc|fontenc|graphicx|listings|minted|xcolor|titlesec|fancyhdr|enumitem|booktabs|caption|subcaption|float|algorithm|algorithmic|biblatex|natbib|cleveref|microtype|setspace|parskip|geometry)/;

/**
 * Compile a project entirely in the browser.
 * - "auto" tries latex.js (faithful LaTeX→HTML) and falls back to the built-in
 *   preview renderer when latex.js cannot handle a construct.
 * - "builtin" always uses the built-in renderer (best for figures, tables, CVs).
 * - "latexjs" always tries latex.js first, then falls back on error.
 */
export async function compileProject(project: Project, enginePref: CompileEngine): Promise<CompileResult> {
  const started = performance.now();
  const main = project.files.find((f) => f.id === project.mainFileId) ?? project.files.find((f) => f.kind === "tex");
  const source = main?.content ?? "";
  const analysis = analyzeLatex(source, project.files);
  const diagnostics: Diagnostic[] = [...analysis.diagnostics];
  const stats = {
    words: countWords(source),
    characters: source.length,
    sections: analysis.sections,
    equations: analysis.equations,
  };

  if (!main) {
    diagnostics.push({ severity: "error", message: "This project has no .tex file to compile.", source: "compile" });
  }

  const tryBuiltin = (): CompileResult => ({
    html: renderBuiltinPreview(source, project.files),
    engineUsed: "builtin",
    diagnostics,
    durationMs: Math.round(performance.now() - started),
    compiledAt: Date.now(),
    stats,
  });

  if (enginePref === "builtin" || source.trim() === "") return tryBuiltin();
  // "auto" goes straight to the built-in renderer for documents using
  // constructs latex.js can't handle, instead of failing slowly first.
  if (enginePref === "auto" && LATEXJS_UNSUPPORTED.test(source)) return tryBuiltin();

  try {
    const html = await renderWithLatexJs(source);
    const textLen = html.replace(/<[^>]*>/g, "").trim().length;
    if (textLen < 1) throw new Error("latex.js produced no output for this document.");
    return {
      html,
      engineUsed: "latexjs",
      diagnostics,
      durationMs: Math.round(performance.now() - started),
      compiledAt: Date.now(),
      stats,
    };
  } catch (err) {
    diagnostics.push({
      severity: "info",
      message: `latex.js could not fully render this document (${err instanceof Error ? err.message : "unknown error"}). Showing the built-in preview instead.`,
      source: "compile",
    });
    return tryBuiltin();
  }
}
