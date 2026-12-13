import type { LatexTemplate } from "@/types";

export const DEFAULT_BIB = String.raw`@article{knuth1984,
  author    = {Knuth, Donald E.},
  title     = {Literate Programming},
  journal   = {The Computer Journal},
  year      = {1984},
  volume    = {27},
  number    = {2},
  pages     = {97--111}
}

@book{lamport1994,
  author    = {Lamport, Leslie},
  title     = {LaTeX: A Document Preparation System},
  publisher = {Addison-Wesley},
  year      = {1994}
}

@inproceedings{einstein1905,
  author    = {Einstein, Albert},
  title     = {On the Electrodynamics of Moving Bodies},
  booktitle = {Annalen der Physik},
  year      = {1905}
}
`;

export const DEFAULT_MAIN_TEX = String.raw`\documentclass[11pt]{article}

\usepackage[utf8]{inputenc}
\usepackage{amsmath, amssymb}
\usepackage{graphicx}
\usepackage{hyperref}

\title{Getting Started with OpenLaTeX}
\author{Your Name}
\date{\today}

\begin{document}

\maketitle

\begin{abstract}
OpenLaTeX is a free, open-source LaTeX editor that runs entirely in your
browser. No account, no server, no uploads - your document never leaves
this device. Edit on the left, watch the typeset result on the right.
\end{abstract}

\section{Welcome}

This project is yours. Everything is saved automatically in your browser
(local storage), so you can close the tab and come back later.

\begin{itemize}
  \item Write LaTeX in the editor, or start from a template in \textbf{File \textgreater{} New from template}.
  \item Press \textbf{Compile} (or just keep typing - it recompiles automatically).
  \item Download the finished document as a \textbf{PDF}, or export the whole project as a \textbf{.zip}.
\end{itemize}

\section{Mathematics}

Inline mathematics like $E = mc^2$ sits naturally in a sentence, and
display equations get their own line:

\begin{equation}
  \int_{a}^{b} f(x)\,dx = F(b) - F(a)
  \label{eq:fundamental}
\end{equation}

See Equation~\ref{eq:fundamental}. Greek letters such as $\alpha$,
$\beta$ and $\theta$ are inserted from the symbols panel (\textbf{fx} in
the toolbar), or typed directly as \texttt{\textbackslash alpha}.

\section{Citations}

You can cite work from your bibliography file. Knuth introduced literate
programming in \cite{knuth1984}, and Lamport created \LaTeX{} itself
\cite{lamport1994}.

\section{Figures and Tables}

Include images by uploading them to the project files panel, then refer
to them with \texttt{\textbackslash includegraphics}. Tables work too:

\begin{table}[h]
  \centering
  \begin{tabular}{lll}
    \hline
    Language & Year & Creator \\
    \hline
    TeX      & 1978 & Donald Knuth \\
    LaTeX    & 1984 & Leslie Lamport \\
    \hline
  \end{tabular}
  \caption{A short history of typesetting}
  \label{tab:history}
\end{table}

\section{Next Steps}

\begin{enumerate}
  \item Rename this project from the title in the top bar.
  \item Create a new file with the \textbf{+} button in the file panel.
  \item Try a different template, or import an existing \texttt{.tex} file with \textbf{Import}.
\end{enumerate}

\bibliographystyle{plain}
\bibliography{refs}

\end{document}
`;

const article = String.raw`\documentclass[11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, amssymb, graphicx, hyperref}
\title{Your Article Title}
\author{Author Name \\ \small Affiliation}
\date{\today}
\begin{document}
\maketitle
\begin{abstract}
Write a concise summary of your paper here.
\end{abstract}
\section{Introduction}
Your introduction goes here. Cite prior work like \cite{knuth1984} when relevant.
\section{Methods}
Describe your approach. Display math looks like this:
\begin{equation}
  \sum_{i=1}^{n} x_i = \bar{x}
\end{equation}
\section{Results}
Present your findings here.
\bibliographystyle{plain}
\bibliography{refs}
\end{document}
`;

const report = String.raw`\documentclass[11pt]{report}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, graphicx, hyperref}
\title{Your Report Title}
\author{Author Name}
\date{\today}
\begin{document}
\maketitle
\tableofcontents
\chapter{Executive Summary}
A one-page summary of the whole report.
\chapter{Background}
Context and objectives.
\section{Scope}
What this report covers.
\section{Methodology}
How the work was done.
\chapter{Findings}
Detailed findings go here.
\chapter{Recommendations}
What should happen next.
\end{document}
`;

const thesis = String.raw`\documentclass[12pt]{book}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, amssymb, graphicx, hyperref}
\title{Thesis Title}
\author{Your Name}
\date{\today}
\begin{document}
\frontmatter
\maketitle
\begin{abstract}
A thorough abstract of this thesis.
\end{abstract}
\tableofcontents
\mainmatter
\chapter{Introduction}
State the research question and motivation.
\chapter{Literature Review}
Survey the relevant prior work \cite{lamport1994}.
\chapter{Methodology}
Your methods, in detail.
\chapter{Results}
Results, tables and figures.
\chapter{Discussion}
Interpretation and limitations.
\chapter{Conclusion}
Conclusions and future work.
\bibliographystyle{plain}
\bibliography{refs}
\end{document}
`;

const cv = String.raw`\documentclass[11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage{hyperref}
\usepackage[margin=2cm]{geometry}
\pagestyle{empty}
\begin{document}
\begin{center}
  {\LARGE \textbf{Your Name}}\\[4pt]
  \small City, Country \textbar{} you@example.com \textbar{} \href{https://example.com}{example.com}
\end{center}
\section*{Experience}
\textbf{Senior Engineer} --- Company (2022--Present)
\begin{itemize}
  \item Led a team of five to ship product used by 1M+ users.
  \item Reduced infrastructure cost by 30\%.
\end{itemize}
\textbf{Software Engineer} --- Company (2019--2022)
\begin{itemize}
  \item Built the payments pipeline in TypeScript and Go.
\end{itemize}
\section*{Education}
\textbf{B.Sc. Computer Science} --- University (2015--2019)
\section*{Skills}
TypeScript, React, Go, PostgreSQL, Kubernetes, CI/CD.
\end{document}
`;

const beamer = String.raw`\documentclass{beamer}
\usepackage[utf8]{inputenc}
\title{Your Presentation Title}
\author{Your Name}
\date{\today}
\begin{document}
\begin{frame}
  \titlepage
\end{frame}
\begin{frame}{Outline}
  \begin{itemize}
    \item Motivation
    \item Approach
    \item Results
    \item Conclusion
  \end{itemize}
\end{frame}
\begin{frame}{Motivation}
What is the problem, and why does it matter?
\[
  \text{answer} = \sum_{i} w_i \cdot x_i
\]
\end{frame}
\begin{frame}{Results}
\begin{itemize}
  \item Key result one
  \item Key result two
\end{itemize}
\end{frame}
\begin{frame}{Thank You}
Questions welcome.
\end{frame}
\end{document}
`;

const ieee = String.raw`\documentclass[conference]{IEEEtran}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, graphicx, hyperref}
\title{Your IEEE Paper Title}
\author{\IEEEauthorblockN{Author Name}\IEEEauthorblockA{Affiliation}}
\begin{document}
\maketitle
\begin{abstract}
This paper presents ...
\end{abstract}
\begin{IEEEkeywords}
LaTeX, typesetting, open source
\end{IEEEkeywords}
\section{Introduction}
Introduction text \cite{knuth1984}.
\section{Method}
Method text here.
\section{Results}
Results here.
\section{Conclusion}
Conclusion here.
\bibliographystyle{IEEEtran}
\bibliography{refs}
\end{document}
`;

const letter = String.raw`\documentclass[11pt]{letter}
\usepackage[utf8]{inputenc}
\signature{Your Name}
\address{123 Street \\ City, Country}
\begin{document}
\begin{letter}{Recipient Name \\ Company}
\opening{Dear Sir or Madam,}
I am writing to introduce myself and put forward my application.
This is the body of the letter, in ordinary paragraphs.
Thank you for your time and consideration. I look forward to hearing from you.
\closing{Yours faithfully,}
\end{letter}
\end{document}
`;

const homework = String.raw`\documentclass[11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, amssymb}
\usepackage[margin=2.5cm]{geometry}
\title{Homework 1}
\author{Your Name --- Course Code}
\date{\today}
\begin{document}
\maketitle
\section*{Problem 1}
Restate the problem here.

\textbf{Solution.} Work through it step by step:
\begin{align}
  f(x) &amp;= x^2 + 2x + 1 \\
       &amp;= (x+1)^2
\end{align}

\section*{Problem 2}
Next problem statement.

\textbf{Solution.} Your answer.
\end{document}
`.replaceAll("&amp;", "&");

const book = String.raw`\documentclass[11pt]{book}
\usepackage[utf8]{inputenc}
\usepackage{amsmath, graphicx, hyperref}
\title{Your Book Title}
\author{Your Name}
\date{\today}
\begin{document}
\maketitle
\tableofcontents
\part{Foundations}
\chapter{Getting Started}
This is chapter one. Write in paragraphs, add sections:
\section{A First Section}
Text goes here.
\chapter{Core Ideas}
More content here.
\part{Advanced Topics}
\chapter{Going Further}
To be written.
\end{document}
`;

export const TEMPLATES: LatexTemplate[] = [
  { id: "article", name: "Journal Article", category: "Academic", description: "Two-column-ready article with abstract, math, and bibliography.", source: article, extraFiles: [{ name: "refs.bib", content: DEFAULT_BIB }] },
  { id: "report", name: "Report", category: "Academic", description: "Chapters, table of contents, and a clean professional structure.", source: report },
  { id: "thesis", name: "Thesis / Dissertation", category: "Academic", description: "Book class with front matter, abstract, TOC, and chapters.", source: thesis, extraFiles: [{ name: "refs.bib", content: DEFAULT_BIB }] },
  { id: "cv", name: "CV / Résumé", category: "Documents", description: "One-page clean CV with experience, education, and skills.", source: cv },
  { id: "beamer", name: "Presentation (Beamer)", category: "Documents", description: "Slide deck with title slide, outline, and content frames.", source: beamer },
  { id: "ieee", name: "IEEE Conference Paper", category: "Academic", description: "IEEEtran conference format with keywords and author block.", source: ieee, extraFiles: [{ name: "refs.bib", content: DEFAULT_BIB }] },
  { id: "letter", name: "Business Letter", category: "Documents", description: "Formal letter class with signature and address blocks.", source: letter },
  { id: "homework", name: "Homework / Assignment", category: "Documents", description: "Problem-and-solution layout for problem sets.", source: homework },
  { id: "book", name: "Book", category: "Academic", description: "Parts and chapters for longer manuscripts.", source: book },
  { id: "blank", name: "Blank Document", category: "Documents", description: "Minimal article document - a clean slate.", source: DEFAULT_MAIN_TEX, extraFiles: [{ name: "refs.bib", content: DEFAULT_BIB }] },
];
