"use client";

import * as React from "react";
import { AlertTriangle, HardDrive } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editorStore";
import type { CompileEngine, ThemeMode } from "@/types";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer", checked ? "bg-primary" : "bg-input")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-background shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {hint ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card px-5 py-2 shadow-xs">
      <h2 className="border-b py-3 text-sm font-semibold">{title}</h2>
      <div className="divide-y">{children}</div>
    </section>
  );
}

const selectCls = "h-9 rounded-md border bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] cursor-pointer";

export function SettingsPage() {
  const settings = useEditorStore((s) => s.settings);
  const updateSettings = useEditorStore((s) => s.updateSettings);
  const resetAll = useEditorStore((s) => s.resetAll);
  const projects = useEditorStore((s) => s.projects);
  const [confirmReset, setConfirmReset] = React.useState(false);

  const storageKb = React.useMemo(
    () => Math.round((JSON.stringify(projects).length / 1024) * 10) / 10,
    [projects]
  );

  const engines: { id: CompileEngine; label: string; hint: string }[] = [
    { id: "builtin", label: "Built-in preview (recommended)", hint: "Fast, reliable rendering with KaTeX maths, figures, tables and bibliography - works for every template." },
    { id: "auto", label: "Auto (latex.js when possible)", hint: "Uses latex.js for simple documents and the built-in preview for anything it can't handle (equations, figures, most packages)." },
    { id: "latexjs", label: "latex.js first", hint: "Always try latex.js first, with automatic fallback to the built-in preview on error." },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader active="settings" />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Applied instantly and saved in this browser.</p>
        </div>

        <Section title="Appearance">
          <Row title="Theme" hint="System follows your operating-system light/dark preference.">
            <div className="flex rounded-lg border bg-muted/50 p-0.5" role="group" aria-label="Theme">
              {(["light", "dark", "system"] as ThemeMode[]).map((m) => (
                <button key={m} type="button" onClick={() => updateSettings({ theme: m })} className={cn("rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer", settings.theme === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>
                  {m}
                </button>
              ))}
            </div>
          </Row>
        </Section>

        <Section title="Editor">
          <Row title="Font size" hint={`${settings.editorFontSize}px`}>
            <input type="range" min={11} max={20} value={settings.editorFontSize} onChange={(e) => updateSettings({ editorFontSize: Number(e.target.value) })} className="w-40 accent-[var(--primary)]" aria-label="Editor font size" />
          </Row>
          <Row title="Tab size" hint="Spaces inserted when you press Tab.">
            <select className={selectCls} value={settings.tabSize} onChange={(e) => updateSettings({ tabSize: Number(e.target.value) })} aria-label="Tab size">
              {[2, 3, 4, 8].map((n) => <option key={n} value={n}>{n} spaces</option>)}
            </select>
          </Row>
          <Row title="Line numbers" hint="Show the gutter line numbers."><Toggle checked={settings.lineNumbers} onChange={(v) => updateSettings({ lineNumbers: v })} label="Line numbers" /></Row>
          <Row title="Word wrap" hint="Wrap long lines to the editor width."><Toggle checked={settings.wordWrap} onChange={(v) => updateSettings({ wordWrap: v })} label="Word wrap" /></Row>
        </Section>

        <Section title="Compiling">
          <Row title="Auto-compile" hint="Typeset automatically as you type, after a short pause."><Toggle checked={settings.autoCompile} onChange={(v) => updateSettings({ autoCompile: v })} label="Auto-compile" /></Row>
          <Row title="Debounce delay" hint="Wait this long after your last keystroke before recompiling.">
            <select className={selectCls} value={settings.compileDelayMs} onChange={(e) => updateSettings({ compileDelayMs: Number(e.target.value) })} aria-label="Compile delay" disabled={!settings.autoCompile}>
              <option value={300}>300 ms - snappy</option>
              <option value={800}>800 ms - balanced</option>
              <option value={1500}>1.5 s - calm</option>
              <option value={3000}>3 s - hands-off</option>
            </select>
          </Row>
          <div className="py-3.5">
            <p className="text-sm font-medium">Preview engine</p>
            <div className="mt-2.5 space-y-2">
              {engines.map((e) => (
                <label key={e.id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3", settings.engine === e.id && "border-primary/60 bg-accent/50")}>
                  <input type="radio" name="engine" className="mt-0.5 accent-[var(--primary)]" checked={settings.engine === e.id} onChange={() => updateSettings({ engine: e.id })} />
                  <span>
                    <span className="block text-sm font-medium">{e.label}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground">{e.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">OpenLaTeX is frontend-only: there is no server-side pdflatex. PDF download uses your browser&apos;s print-to-PDF for a faithful result.</p>
          </div>
          <Row title="Preview zoom" hint={`${Math.round(settings.previewZoom * 100)}%`}>
            <input type="range" min={0.4} max={1.6} step={0.05} value={settings.previewZoom} onChange={(e) => updateSettings({ previewZoom: Number(e.target.value) })} className="w-40 accent-[var(--primary)]" aria-label="Preview zoom" />
          </Row>
        </Section>

        <Section title="Your data">
          <Row title="Stored locally" hint={`${projects.length} project(s) · about ${storageKb} KB in local storage. Nothing is uploaded, ever.`}>
            <Badge variant="secondary"><HardDrive className="size-3.5" /> This browser only</Badge>
          </Row>
          <Row title="Reset everything" hint="Delete all projects and restore default settings. Export a .zip first if you need a backup.">
            <Button variant="destructive" size="sm" onClick={() => setConfirmReset(true)}><AlertTriangle className="size-4" /> Reset data</Button>
          </Row>
        </Section>
      </main>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all OpenLaTeX data?" description="All projects on this device will be deleted and replaced with the starter project. This cannot be undone.">
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { resetAll(); setConfirmReset(false); }}>Yes, reset everything</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
