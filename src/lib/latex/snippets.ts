export interface Snippet {
  id: string;
  label: string;
  insert: string;
}

export const SNIPPETS: Snippet[] = [
  { id: "section", label: "Section", insert: "\\section{New Section}\n\n" },
  { id: "subsection", label: "Subsection", insert: "\\subsection{New Subsection}\n\n" },
  { id: "figure", label: "Figure", insert: "\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.8\\textwidth]{image.png}\n  \\caption{Your caption}\n  \\label{fig:your-label}\n\\end{figure}\n\n" },
  { id: "table", label: "Table", insert: "\\begin{table}[h]\n  \\centering\n  \\begin{tabular}{ll}\n    \\hline\n    Column A & Column B \\\\\n    \\hline\n    Value 1 & Value 2 \\\\\n    \\hline\n  \\end{tabular}\n  \\caption{Your caption}\n  \\label{tab:your-label}\n\\end{table}\n\n" },
  { id: "equation", label: "Equation", insert: "\\begin{equation}\n  E = mc^2\n  \\label{eq:your-label}\n\\end{equation}\n\n" },
  { id: "align", label: "Align (multi-line)", insert: "\\begin{align}\n  a &= b + c \\\\\n  d &= e + f\n\\end{align}\n\n" },
  { id: "itemize", label: "Bullet list", insert: "\\begin{itemize}\n  \\item First item\n  \\item Second item\n\\end{itemize}\n\n" },
  { id: "enumerate", label: "Numbered list", insert: "\\begin{enumerate}\n  \\item First item\n  \\item Second item\n\\end{enumerate}\n\n" },
  { id: "bold", label: "Bold", insert: "\\textbf{text}" },
  { id: "italic", label: "Italic", insert: "\\textit{text}" },
  { id: "cite", label: "Citation", insert: "\\cite{key}" },
  { id: "ref", label: "Reference", insert: "\\ref{label}" },
  { id: "href", label: "Link (\\href)", insert: "\\href{https://example.com}{link text}" },
  { id: "frac", label: "Fraction", insert: "\\frac{numerator}{denominator}" },
  { id: "sqrt", label: "Square root", insert: "\\sqrt{x}" },
  { id: "sum", label: "Sum", insert: "\\sum_{i=1}^{n} x_i" },
  { id: "int", label: "Integral", insert: "\\int_{a}^{b} f(x) \\, dx" },
  { id: "abstract", label: "Abstract", insert: "\\begin{abstract}\n  Write your abstract here.\n\\end{abstract}\n\n" },
  { id: "theorem", label: "Theorem", insert: "\\begin{theorem}\n  Statement of the theorem.\n\\end{theorem}\n\n" },
  { id: "codeblock", label: "Code block", insert: "\\begin{verbatim}\ncode here\n\\end{verbatim}\n\n" },
];

export const MATH_SYMBOLS: { label: string; insert: string }[] = [
  { label: "α", insert: "\\alpha " }, { label: "β", insert: "\\beta " },
  { label: "γ", insert: "\\gamma " }, { label: "δ", insert: "\\delta " },
  { label: "ε", insert: "\\epsilon " }, { label: "θ", insert: "\\theta " },
  { label: "λ", insert: "\\lambda " }, { label: "μ", insert: "\\mu " },
  { label: "π", insert: "\\pi " }, { label: "ρ", insert: "\\rho " },
  { label: "σ", insert: "\\sigma " }, { label: "τ", insert: "\\tau " },
  { label: "φ", insert: "\\phi " }, { label: "ω", insert: "\\omega " },
  { label: "∞", insert: "\\infty " }, { label: "∑", insert: "\\sum " },
  { label: "∏", insert: "\\prod " }, { label: "∫", insert: "\\int " },
  { label: "√", insert: "\\sqrt{}" }, { label: "∂", insert: "\\partial " },
  { label: "∇", insert: "\\nabla " }, { label: "∈", insert: "\\in " },
  { label: "∉", insert: "\\notin " }, { label: "⊆", insert: "\\subseteq " },
  { label: "∪", insert: "\\cup " }, { label: "∩", insert: "\\cap " },
  { label: "→", insert: "\\rightarrow " }, { label: "←", insert: "\\leftarrow " },
  { label: "↔", insert: "\\leftrightarrow " }, { label: "⇒", insert: "\\Rightarrow " },
  { label: "≤", insert: "\\le " }, { label: "≥", insert: "\\ge " },
  { label: "≠", insert: "\\ne " }, { label: "≈", insert: "\\approx " },
  { label: "≡", insert: "\\equiv " }, { label: "×", insert: "\\times " },
  { label: "·", insert: "\\cdot " }, { label: "±", insert: "\\pm " },
  { label: "∀", insert: "\\forall " }, { label: "∃", insert: "\\exists " },
];

export const LATEX_COMMANDS: string[] = [
  "section", "subsection", "subsubsection", "chapter", "part",
  "textbf", "textit", "emph", "texttt", "textsc", "underline",
  "begin", "end", "item", "label", "ref", "eqref", "cite", "citep", "citet",
  "includegraphics", "caption", "bibliography", "bibliographystyle",
  "maketitle", "title", "author", "date", "tableofcontents", "newpage",
  "frac", "sqrt", "sum", "prod", "int", "lim", "sin", "cos", "tan", "log", "ln",
  "alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "pi",
  "rho", "sigma", "tau", "phi", "omega", "infty", "partial", "nabla",
  "rightarrow", "leftarrow", "Rightarrow", "Leftarrow", "leftrightarrow",
  "le", "ge", "ne", "approx", "equiv", "times", "cdot", "pm", "in", "notin",
  "subseteq", "supseteq", "cup", "cap", "emptyset", "forall", "exists",
  "href", "url", "footnote", "newline", "hline", "centering", "small", "large",
  "Large", "huge", "bfseries", "itshape", "rmfamily", "sffamily", "ttfamily",
  "displaystyle", "text", "mathrm", "mathbf", "mathit", "mathbb", "mathcal",
];
