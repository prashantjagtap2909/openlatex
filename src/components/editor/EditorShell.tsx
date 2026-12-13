"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Sigma } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TEMPLATES } from "@/data/templates";
import { compileProject } from "@/lib/latex/compile";
import { createProject } from "@/lib/latex/default-project";
import { SNIPPETS, MATH_SYMBOLS } from "@/lib/latex/snippets";
import { latexToMarkdown, lintMarkdown, markdownToLatex, MARKDOWN_SNIPPETS, pairedFileName } from "@/lib/latex/markdown";
import { analyzeLatex, countWords } from "@/lib/latex/analyze";
import { exportMainTex, exportProjectZip } from "@/lib/files";
import { cn } from "@/lib/utils";
import { useActiveProject, useEditorStore } from "@/store/editorStore";
import type { CompileResult, CursorPosition, LatexTemplate, Project } from "@/types";
import { CodeEditor, insertIntoEditor } from "./CodeEditor";
import { FileExplorer } from "./FileExplorer";
import { PreviewPane } from "./PreviewPane";
import { TopBar } from "./TopBar";

const QUICK_INSERTS = ["section", "figure", "table", "equation", "itemize", "bold", "italic", "cite", "href"];

export function EditorShell() {
  const hydrated = useEditorStore((s) => s.hydrated);
  const project = useActiveProject();
  const activeFileId = useEditorStore((s) => s.activeFileId);
  const settings = useEditorStore((s) => s.settings);
  const updateFileContent = useEditorStore((s) => s.updateFileContent);
  const updateSettings = useEditorStore((s) => s.updateSettings);
  const createNewProject = useEditorStore((s) => s.createNewProject);

  const [result, setResult] = React.useState<CompileResult | null>(null);
  const [compiling, setCompiling] = React.useState(false);
  const [showLogs, setShowLogs] = React.useState(true);
  const [cursor, setCursor] = React.useState<CursorPosition>({ line: 1, column: 1 });
  const [splitPct, setSplitPct] = React.useState(52);
  const [templatesOpen, setTemplatesOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const compilingRef = React.useRef(false);
  const firstCompileDone = React.useRef(false);
  const bodyRef = React.useRef<HTMLDivElement>(null);

  const activeFile = project?.files.find((f) => f.id === activeFileId) ?? project?.files.find((f) => f.id === project.mainFileId) ?? project?.files[0];
  const mainContent = project?.files.find((f) => f.id === project.mainFileId)?.content ?? "";

  const compileNow = React.useCallback(async () => {
    if (compilingRef.current) return;
    const state = useEditorStore.getState();
    const proj = state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0];
    if (!proj) return;
    compilingRef.current = true;
    setCompiling(true);
    try {
      let res: CompileResult;
      const mdFile = state.settings.sourceMode === "markdown"
        ? proj.files.find((f) => f.id === state.activeFileId && f.name.toLowerCase().endsWith(".md"))
          ?? proj.files.find((f) => f.name.toLowerCase().endsWith(".md"))
        : undefined;
      if (mdFile) {
        // Direct Markdown → LaTeX conversion, then typeset the generated .tex.
        const generated = markdownToLatex(mdFile.content, mdFile.name.replace(/\.md$/i, ""), proj.files.find((f) => f.kind === "bib")?.name);
        const synth: Project = {
          ...proj,
          files: proj.files.map((f) => (f.id === proj.mainFileId ? { ...f, name: "main.tex", kind: "tex" as const, content: generated } : f)),
        };
        res = await compileProject(synth, "builtin");
      } else {
        res = await compileProject(proj, state.settings.engine);
      }
      setResult(res);
    } catch (err) {
      setResult({
        html: `<div class="ol-page"><p>Sorry - compiling failed: ${err instanceof Error ? err.message : "unknown error"}</p></div>`,
        engineUsed: "builtin",
        diagnostics: [{ severity: "error", message: err instanceof Error ? err.message : "Compile failed.", source: "compile" }],
        durationMs: 0,
        compiledAt: Date.now(),
        stats: { words: 0, characters: 0, sections: 0, equations: 0 },
      });
    } finally {
      compilingRef.current = false;
      setCompiling(false);
    }
  }, []);

  // Manual compile event + Ctrl/Cmd+S.
  React.useEffect(() => {
    const onCompile = () => void compileNow();
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void compileNow(); }
    };
    window.addEventListener("openlatex:compile", onCompile);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("openlatex:compile", onCompile); window.removeEventListener("keydown", onKey); };
  }, [compileNow]);

  // Keep the source mode in sync with the file being edited (.md ↔ Markdown).
  React.useEffect(() => {
    if (!activeFile) return;
    const desired = activeFile.name.toLowerCase().endsWith(".md") ? "markdown" : "latex";
    if (settings.sourceMode !== desired) updateSettings({ sourceMode: desired });
  }, [activeFile, settings.sourceMode, updateSettings]);

  /** LaTeX ⇄ Markdown switch: converts the current document on toggle. */
  const toggleSourceMode = React.useCallback(() => {
    const state = useEditorStore.getState();
    const projLoaded = state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0];
    if (!projLoaded) return;
    const active = projLoaded.files.find((f) => f.id === state.activeFileId);

    if (state.settings.sourceMode === "latex") {
      if (active?.name.toLowerCase().endsWith(".md")) { state.updateSettings({ sourceMode: "markdown" }); return; }
      const texFile = active?.kind === "tex" ? active : projLoaded.files.find((f) => f.id === projLoaded.mainFileId) ?? projLoaded.files[0];
      if (!texFile) return;
      // Reuse the paired .md file (main.tex <-> main.md) so toggling the
      // switch repeatedly never creates main-2.md, main-3.md, …
      const wanted = pairedFileName(texFile.name, "md");
      const existing = projLoaded.files.find((f) => f.name.toLowerCase() === wanted.toLowerCase());
      const converted = latexToMarkdown(texFile.content);
      if (existing) {
        state.updateFileContent(projLoaded.id, existing.id, converted);
        state.setActiveFile(existing.id);
      } else {
        state.addFile(projLoaded.id, { name: wanted, kind: "text", content: converted });
      }
      state.updateSettings({ sourceMode: "markdown" });
    } else {
      if (!active?.name.toLowerCase().endsWith(".md")) { state.updateSettings({ sourceMode: "latex" }); return; }
      const generated = markdownToLatex(active.content, active.name.replace(/\.md$/i, ""), projLoaded.files.find((f) => f.kind === "bib")?.name);
      const wanted = pairedFileName(active.name, "tex");
      const existing = projLoaded.files.find((f) => f.name.toLowerCase() === wanted.toLowerCase());
      if (existing) {
        state.updateFileContent(projLoaded.id, existing.id, generated);
        state.setActiveFile(existing.id);
        state.setMainFile(projLoaded.id, existing.id);
      } else {
        const newId = state.addFile(projLoaded.id, { name: wanted, kind: "tex", content: generated });
        state.setMainFile(projLoaded.id, newId);
      }
      state.updateSettings({ sourceMode: "latex" });
      setResult(null);
      firstCompileDone.current = false;
    }
  }, []);

  // Auto-compile (debounced) whenever any project file changes.
  const filesSignature = project ? project.files.map((f) => `${f.id}:${f.content.length}:${f.dataUrl?.length ?? 0}`).join("|") : "";
  React.useEffect(() => {
    if (!hydrated || !project) return;
    if (!settings.autoCompile && firstCompileDone.current) return;
    const delay = firstCompileDone.current ? settings.compileDelayMs : 350;
    const t = window.setTimeout(() => { firstCompileDone.current = true; void compileNow(); }, delay);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, project?.id, filesSignature, mainContent, settings.autoCompile, settings.compileDelayMs, settings.engine, settings.sourceMode]);

  const lintSource = React.useCallback((text: string) => {
    const state = useEditorStore.getState();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return [];
    const active = proj.files.find((f) => f.id === state.activeFileId);
    if (active?.name.toLowerCase().endsWith(".md")) return lintMarkdown(text);
    const isMain = state.activeFileId === proj.mainFileId || !state.activeFileId;
    let diags = analyzeLatex(text, proj.files).diagnostics;
    if (!isMain) diags = diags.filter((d) => !/\\(begin|end)\{document\}/.test(d.message));
    return diags;
  }, []);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const container = bodyRef.current;
    if (!container) return;
    const move = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.min(78, Math.max(22, pct)));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const createFromTemplate = (template: LatexTemplate) => {
    const created = createProject(template.name, template.source, template.extraFiles ?? [], template.description);
    createNewProject(created);
    setTemplatesOpen(false);
    setResult(null);
    firstCompileDone.current = false;
  };

  if (!hydrated) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><Sigma className="size-6" /></span>
          <p className="text-sm">Loading OpenLaTeX…</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background p-6 text-center">
        <div>
          <p className="text-lg font-semibold">No project found</p>
          <p className="mt-1 text-sm text-muted-foreground">Create your first document to get started.</p>
          <Button className="mt-4" onClick={() => setTemplatesOpen(true)}>Choose a template</Button>
          <TemplatesDialog open={templatesOpen} onClose={() => setTemplatesOpen(false)} onPick={createFromTemplate} />
        </div>
      </div>
    );
  }

  const showEditor = settings.viewMode !== "preview";
  const showPreview = settings.viewMode !== "editor";
  const errors = result?.diagnostics.filter((d) => d.severity === "error").length ?? 0;
  const warnings = result?.diagnostics.filter((d) => d.severity === "warning").length ?? 0;
  const isMarkdown = settings.sourceMode === "markdown";
  const quickSnippets = isMarkdown ? MARKDOWN_SNIPPETS : SNIPPETS.filter((s) => QUICK_INSERTS.includes(s.id));

  return (
    <div className="flex h-dvh flex-col bg-background">
      <TopBar
        compiling={compiling}
        sourceMode={settings.sourceMode}
        onToggleSourceMode={toggleSourceMode}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onExportPdf={() => window.dispatchEvent(new Event("openlatex:print-pdf"))}
        onExportZip={() => exportProjectZip(project)}
        onExportTex={() => exportMainTex(project)}
      />

      <div ref={bodyRef} className="relative flex min-h-0 flex-1">
        {settings.showFilePanel ? (
          <div className="flex max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:shadow-xl">
            <FileExplorer />
          </div>
        ) : null}

        {showEditor ? (
          <section className="flex min-w-0 flex-1 flex-col" style={settings.viewMode === "split" ? { flex: `0 0 ${splitPct}%` } : undefined}>
            <div className="flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b bg-background px-2 scrollbar-hide">
              <Button variant="ghost" size="icon-sm" title={settings.showFilePanel ? "Hide file panel" : "Show file panel"} onClick={() => updateSettings({ showFilePanel: !settings.showFilePanel })}>
                {settings.showFilePanel ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
              </Button>
              <span className="max-w-40 truncate font-mono text-xs text-muted-foreground">{activeFile?.name ?? "-"}</span>
              {activeFile && activeFile.id === project.mainFileId ? <Badge variant="secondary" className="text-[10px]">main</Badge> : null}
              <span className="mx-1 h-5 w-px shrink-0 bg-border" />
              {quickSnippets.map((s) => (
                <button key={s.id} type="button" title={`Insert ${s.label}`} onClick={() => insertIntoEditor(s.insert)} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground cursor-pointer">
                  {s.label}
                </button>
              ))}
              {!isMarkdown ? (
                <>
                  <span className="mx-1 h-5 w-px shrink-0 bg-border" />
                  <Button variant="ghost" size="sm" title="Symbols palette" className={cn("shrink-0", settings.showSymbols && "bg-accent")} onClick={() => updateSettings({ showSymbols: !settings.showSymbols })}>
                    <Sigma className="size-4" /> Symbols
                  </Button>
                </>
              ) : (
                <span className="shrink-0 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary">Markdown → LaTeX preview</span>
              )}
            </div>

            {settings.showSymbols ? (
              <div className="shrink-0 border-b bg-muted/30 px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  {MATH_SYMBOLS.map((sym) => (
                    <button key={sym.insert} type="button" title={sym.insert} onClick={() => insertIntoEditor(sym.insert)} className="flex size-8 items-center justify-center rounded-md border bg-background text-base hover:bg-accent cursor-pointer">
                      {sym.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="min-h-0 flex-1">
              {activeFile?.kind === "image" && activeFile.dataUrl ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-muted/30 p-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activeFile.dataUrl} alt={activeFile.name} className="max-h-[70%] max-w-full rounded-md border object-contain" />
                  <p className="text-xs text-muted-foreground">{activeFile.name} - referenced with \includegraphics in your .tex file.</p>
                </div>
              ) : activeFile ? (
                <CodeEditor
                  key={activeFile.id}
                  value={activeFile.content}
                  onChange={(v) => updateFileContent(project.id, activeFile.id, v)}
                  settings={settings}
                  lintSource={lintSource}
                  onCursor={(line, column) => setCursor({ line, column })}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Select or create a file to start writing.</div>
              )}
            </div>
          </section>
        ) : null}

        {showEditor && showPreview && settings.viewMode === "split" ? (
          <div role="separator" aria-label="Resize editor and preview" onPointerDown={startDrag} className="hidden w-1.5 shrink-0 cursor-col-resize bg-border transition-colors hover:bg-primary/60 md:block" />
        ) : null}

        {showPreview ? (
          <section className={cn("flex min-w-0 flex-1 flex-col", settings.viewMode === "split" && "border-l")}>
            <PreviewPane result={result} compiling={compiling} showLogs={showLogs} onToggleLogs={() => setShowLogs((v) => !v)} />
          </section>
        ) : null}
      </div>

      <footer className="flex h-8 shrink-0 items-center gap-3 overflow-x-auto border-t bg-muted/40 px-3 text-[11px] text-muted-foreground scrollbar-hide">
        <span className="tabular-nums">Ln {cursor.line}, Col {cursor.column}</span>
        <span>{(result?.stats.words ?? countWords(activeFile?.content ?? "")).toLocaleString()} words</span>
        <span className="hidden sm:inline">{(activeFile?.content.length ?? 0).toLocaleString()} chars</span>
        {result ? (
          <>
            <span className={cn("hidden items-center gap-1 sm:flex", errors ? "text-destructive" : "text-emerald-600")}>
              {errors ? <AlertTriangle className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
              {errors ? `${errors} error${errors > 1 ? "s" : ""}` : warnings ? `${warnings} warning${warnings > 1 ? "s" : ""}` : "No problems"}
            </span>
            <span className="hidden md:inline">Compiled in {result.durationMs}ms · {result.engineUsed === "latexjs" ? "latex.js" : "built-in preview"}</span>
          </>
        ) : null}
        {isMarkdown ? <Badge variant="secondary" className="shrink-0">MD → LaTeX</Badge> : null}
        <span className="ml-auto flex items-center gap-1.5">
          <CheckCircle2 className="size-3.5 text-emerald-600" /> Autosaved in this browser
          <span className="hidden lg:inline">· Ctrl+S to compile</span>
        </span>
      </footer>

      {/* Mobile file access */}
      {settings.showFilePanel ? (
        <div className="fixed inset-x-0 bottom-8 z-20 flex md:hidden" />
      ) : null}

      <TemplatesDialog open={templatesOpen} onClose={() => setTemplatesOpen(false)} onPick={createFromTemplate} />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}

function TemplatesDialog({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (t: LatexTemplate) => void }) {
  const [query, setQuery] = React.useState("");
  const filtered = TEMPLATES.filter((t) => `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Dialog open={open} onClose={onClose} title="New document from template" description="Starts a brand-new project. Your current project stays in Projects." className="max-w-3xl">
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates…" className="mb-4 h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]" />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {filtered.map((t) => (
          <button key={t.id} type="button" onClick={() => onPick(t)} className="rounded-lg border p-3.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 cursor-pointer">
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">{t.name}</span>
              <Badge variant="secondary">{t.category}</Badge>
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t.description}</span>
          </button>
        ))}
        {filtered.length === 0 ? <p className="col-span-full py-6 text-center text-sm text-muted-foreground">No templates match “{query}”.</p> : null}
      </div>
    </Dialog>
  );
}

function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const rows: [string, string][] = [
    ["Ctrl / ⌘ + S", "Compile document"],
    ["Ctrl / ⌘ + F", "Find in editor"],
    ["Ctrl / ⌘ + H", "Find & replace"],
    ["Ctrl + Z / Shift + Ctrl + Z", "Undo / redo"],
    ["Ctrl + Space", "LaTeX command autocomplete"],
    ["Tab", "Indent (at line start)"],
    ["Double-click a log line", "Jump to that line in the editor"],
  ];
  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="divide-y">
        {rows.map(([keys, action]) => (
          <li key={keys} className="flex items-center justify-between gap-4 py-2.5 text-sm">
            <span className="text-muted-foreground">{action}</span>
            <kbd className="rounded-md border bg-muted px-2 py-0.5 font-mono text-xs">{keys}</kbd>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Click any warning or error in the compile log to jump straight to that line.</p>
    </Dialog>
  );
}
