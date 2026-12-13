"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, FileText, Info, Loader2, Minus, Plus, Printer, TerminalSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/store/editorStore";
import type { CompileResult } from "@/types";
import { cn } from "@/lib/utils";
import { scrollEditorToLine } from "./CodeEditor";

interface PreviewPaneProps {
  result: CompileResult | null;
  compiling: boolean;
  showLogs: boolean;
  onToggleLogs: () => void;
}

export function PreviewPane({ result, compiling, showLogs, onToggleLogs }: PreviewPaneProps) {
  const previewZoom = useEditorStore((s) => s.settings.previewZoom);
  const sourceMode = useEditorStore((s) => s.settings.sourceMode);
  const updateSettings = useEditorStore((s) => s.updateSettings);
  const errors = result?.diagnostics.filter((d) => d.severity === "error").length ?? 0;
  const warnings = result?.diagnostics.filter((d) => d.severity === "warning").length ?? 0;
  const [fit, setFit] = React.useState(true);
  const [paneWidth, setPaneWidth] = React.useState(800);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPaneWidth(el.clientWidth));
    ro.observe(el);
    setPaneWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const PAGE_WIDTH = 794;
  const effectiveZoom = fit ? Math.min(1, Math.max(0.25, (paneWidth - 32) / PAGE_WIDTH)) : previewZoom;

  React.useEffect(() => {
    const onPrint = () => window.print();
    window.addEventListener("openlatex:print-pdf", onPrint);
    return () => window.removeEventListener("openlatex:print-pdf", onPrint);
  }, []);

  React.useEffect(() => {
    if (result?.engineUsed !== "latexjs") return;
    const hrefs = ["/latexjs/katex.css", "/latexjs/base.css", "/latexjs/article.css"];
    const added: HTMLLinkElement[] = [];
    for (const href of hrefs) {
      if (document.querySelector(`link[href="${href}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
      added.push(link);
    }
    return () => added.forEach((l) => l.remove());
  }, [result?.engineUsed]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-muted/40">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b bg-background px-3">
        <FileText className="size-4 shrink-0 text-muted-foreground" />
        <span className="whitespace-nowrap text-sm font-medium">PDF Preview</span>
        {sourceMode === "markdown" ? (
          <Badge variant="secondary" className="hidden font-mono text-[10px] lg:inline-flex">MD → LaTeX</Badge>
        ) : null}
        {result ? (
          <Badge variant="secondary" className="hidden font-mono text-[10px] lg:inline-flex">
            {result.engineUsed === "latexjs" ? "latex.js" : "built-in"} · {result.durationMs}ms
          </Badge>
        ) : null}
        {compiling ? <Loader2 className="size-4 animate-spin text-primary" /> : null}
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" title="Zoom out" onClick={() => { setFit(false); updateSettings({ previewZoom: Math.max(0.3, +(effectiveZoom - 0.1).toFixed(2)) }); }}>
            <Minus className="size-4" />
          </Button>
          <span className="w-11 text-center text-xs tabular-nums text-muted-foreground">{Math.round(effectiveZoom * 100)}%</span>
          <Button variant="ghost" size="icon-sm" title="Zoom in" onClick={() => { setFit(false); updateSettings({ previewZoom: Math.min(1.6, +(effectiveZoom + 0.1).toFixed(2)) }); }}>
            <Plus className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" title="Fit page to pane width" onClick={() => setFit(true)} className={cn(fit && "bg-accent")}>
            <span className="text-[10px] font-semibold">FIT</span>
          </Button>
          <Button variant="ghost" size="icon-sm" title="Download as PDF (browser print)" onClick={() => window.dispatchEvent(new Event("openlatex:print-pdf"))}>
            <Printer className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" title="Toggle compile log" onClick={onToggleLogs} className={cn(showLogs && "bg-accent")}>
            <TerminalSquare className="size-4" />
          </Button>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto p-4">
        {compiling && !result ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="size-8 animate-spin" />
            <p className="text-sm">Compiling your document…</p>
          </div>
        ) : result ? (
          <div style={{ zoom: effectiveZoom } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: result.html }} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
            <FileText className="size-10" />
            <p className="max-w-xs text-sm">Press <strong>Compile</strong> to typeset your document here.</p>
          </div>
        )}
      </div>

      {showLogs ? (
        <div className="max-h-52 shrink-0 overflow-auto border-t bg-background">
          <div className="flex items-center gap-2 px-3 py-2 text-xs font-medium">
            <TerminalSquare className="size-4" /> Compile log
            {errors > 0 ? <Badge variant="destructive">{errors} error{errors > 1 ? "s" : ""}</Badge> : null}
            {warnings > 0 ? <Badge variant="secondary">{warnings} warning{warnings > 1 ? "s" : ""}</Badge> : null}
            {!result ? <span className="text-muted-foreground">No compile yet.</span> : null}
          </div>
          {result ? (
            result.diagnostics.length === 0 ? (
              <p className="flex items-center gap-2 px-3 pb-3 text-xs text-muted-foreground">
                <CheckCircle2 className="size-4 text-emerald-600" /> No errors or warnings. {result.stats.words} words · {result.stats.sections} sections · {result.stats.equations} equations.
              </p>
            ) : (
              <ul className="space-y-1 px-3 pb-3">
                {result.diagnostics.map((d, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={!d.line}
                      onClick={() => d.line && scrollEditorToLine(d.line)}
                      className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent disabled:cursor-default"
                    >
                      {d.severity === "error" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" /> : d.severity === "warning" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-500" /> : <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />}
                      <span>
                        {d.line ? <span className="font-mono text-muted-foreground">Line {d.line}: </span> : null}
                        {d.message}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </div>
      ) : null}

      {/* Print-only copy: @media print shows just this. */}
      {result ? <div className="ol-print-area" dangerouslySetInnerHTML={{ __html: result.html }} /> : null}
    </div>
  );
}
