export type FileKind = "tex" | "bib" | "cls" | "sty" | "image" | "text";

export interface LatexFile {
  id: string;
  name: string;
  kind: FileKind;
  /** Text content for tex/bib/cls/sty/text files. Empty for images. */
  content: string;
  /** Data URL for uploaded images (never leaves the browser). */
  dataUrl?: string;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  mainFileId: string;
  files: LatexFile[];
}

export type CompileEngine = "auto" | "latexjs" | "builtin";
export type SourceMode = "latex" | "markdown";
export type ViewMode = "split" | "editor" | "preview";
export type ThemeMode = "light" | "dark" | "system";

export interface EditorSettings {
  theme: ThemeMode;
  engine: CompileEngine;
  sourceMode: SourceMode;
  editorFontSize: number;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  autoCompile: boolean;
  compileDelayMs: number;
  previewZoom: number;
  viewMode: ViewMode;
  showFilePanel: boolean;
  showSymbols: boolean;
}

export interface Diagnostic {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
  source: string;
}

export interface CompileResult {
  html: string;
  engineUsed: "latexjs" | "builtin";
  diagnostics: Diagnostic[];
  durationMs: number;
  compiledAt: number;
  stats: { words: number; characters: number; sections: number; equations: number };
}

export interface LatexTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  source: string;
  extraFiles?: { name: string; content: string }[];
}

export interface CursorPosition {
  line: number;
  column: number;
}
