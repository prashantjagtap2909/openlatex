"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check, ChevronDown, Download, FileDown, FolderOpen, Keyboard, LayoutTemplate, Loader2,
  Moon, Play, Settings as SettingsIcon, Sigma, Sun, Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { importAsNewProject } from "@/lib/files";
import { cn } from "@/lib/utils";
import { useActiveProject, useEditorStore } from "@/store/editorStore";
import type { ViewMode } from "@/types";

interface TopBarProps {
  compiling: boolean;
  sourceMode: "latex" | "markdown";
  onToggleSourceMode: () => void;
  onOpenTemplates: () => void;
  onOpenShortcuts: () => void;
  onExportPdf: () => void;
  onExportZip: () => Promise<void>;
  onExportTex: () => void;
}

export function TopBar({ compiling, sourceMode, onToggleSourceMode, onOpenTemplates, onOpenShortcuts, onExportPdf, onExportZip, onExportTex }: TopBarProps) {
  const project = useActiveProject();
  const settings = useEditorStore((s) => s.settings);
  const updateSettings = useEditorStore((s) => s.updateSettings);
  const renameProject = useEditorStore((s) => s.renameProject);
  const createNewProject = useEditorStore((s) => s.createNewProject);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [editingName, setEditingName] = React.useState<string | null>(null);
  const importRef = React.useRef<HTMLInputElement>(null);

  const isDark = settings.theme === "dark";
  const compile = () => window.dispatchEvent(new Event("openlatex:compile"));

  const handleImportProject = async (list: FileList | null) => {
    if (!list?.length) return;
    const created = await importAsNewProject(list);
    if (created) createNewProject(created);
    else window.alert("No .tex file found in that selection. Import at least one .tex file.");
  };

  const viewButton = (mode: ViewMode, label: string) => (
    <button
      type="button"
      onClick={() => updateSettings({ viewMode: mode })}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
        settings.viewMode === mode ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
      )}
    >
      {label}
    </button>
  );

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 sm:px-4">
      <Link prefetch={false} href="/" className="flex items-center gap-2.5 shrink-0" title="OpenLaTeX editor">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sigma className="size-5" />
        </span>
        <span className="hidden leading-tight min-[900px]:block">
          <span className="block text-sm font-bold tracking-tight">OpenLaTeX</span>
          <span className="block text-[10px] text-muted-foreground">free · open source · no sign-up</span>
        </span>
      </Link>

      <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

      {project ? (
        editingName !== null ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <Input
              autoFocus
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => { if (editingName.trim()) renameProject(project.id, editingName.trim()); setEditingName(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditingName(null); }}
              className="h-8 w-44 text-sm"
              aria-label="Project name"
            />
          </div>
        ) : (
          <button type="button" className="min-w-0 rounded-md px-2 py-1 text-left hover:bg-accent cursor-pointer" onClick={() => setEditingName(project.name)} title="Rename project">
            <span className="block max-w-[180px] truncate text-sm font-medium sm:max-w-[260px]">{project.name}</span>
          </button>
        )
      ) : null}

      <span className="hidden items-center gap-1 text-[11px] text-muted-foreground lg:flex" title="All changes are saved automatically in this browser">
        <Check className="size-3.5 text-emerald-600" /> Saved locally
      </span>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="flex rounded-lg border bg-muted/50 p-0.5" role="group" aria-label="Editor layout">
          {viewButton("editor", "Editor")}
          {viewButton("split", "Split")}
          {viewButton("preview", "PDF")}
        </div>

        <div className="flex items-center gap-2 rounded-md border px-2 py-1" title={sourceMode === "markdown" ? "Markdown mode: your .md file is converted directly to LaTeX for preview. Switch back to create a .tex file." : "LaTeX mode. Switch on to edit as Markdown and convert directly to LaTeX."}>
          <span className={cn("text-xs", sourceMode === "latex" ? "font-semibold" : "text-muted-foreground")}>LaTeX</span>
          <Switch checked={sourceMode === "markdown"} onCheckedChange={() => onToggleSourceMode()} aria-label="Toggle Markdown mode" />
          <span className={cn("text-xs", sourceMode === "markdown" ? "font-semibold" : "text-muted-foreground")}>Markdown</span>
        </div>

        <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={onOpenTemplates}>
          <LayoutTemplate className="size-4" /> <span className="hidden xl:inline">Templates</span>
        </Button>
        <Link prefetch={false} href="/projects" className="inline-flex">
          <Button variant="ghost" size="sm" title="Projects" aria-label="Projects"><FolderOpen className="size-4" /> <span className="hidden xl:inline">Projects</span></Button>
        </Link>

        <div className="relative">
          <Button variant="outline" size="sm" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen}>
            <Download className="size-4" /> <span className="hidden md:inline">Export</span> <ChevronDown className="size-3.5" />
          </Button>
          {menuOpen ? (
            <>
              <button type="button" aria-label="Close export menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-1.5 w-56 rounded-lg border bg-popover p-1 shadow-lg animate-in fade-in" role="menu">
                <button type="button" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent cursor-pointer" onClick={() => { onExportPdf(); setMenuOpen(false); }}>
                  <FileDown className="size-4" /> Download as PDF…
                </button>
                <button type="button" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent cursor-pointer" onClick={() => { void onExportZip(); setMenuOpen(false); }}>
                  <Download className="size-4" /> Download project (.zip)
                </button>
                <button type="button" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent cursor-pointer" onClick={() => { onExportTex(); setMenuOpen(false); }}>
                  <FileDown className="size-4" /> Download main .tex
                </button>
                <div className="my-1 h-px bg-border" />
                <button type="button" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent cursor-pointer" onClick={() => { importRef.current?.click(); setMenuOpen(false); }}>
                  <Upload className="size-4" /> Import .tex files…
                </button>
              </div>
            </>
          ) : null}
        </div>
        <input ref={importRef} type="file" multiple accept=".tex,.bib,.png,.jpg,.jpeg,.gif,.webp,.svg,.zip" className="hidden" onChange={(e) => { void handleImportProject(e.target.files); e.target.value = ""; }} />

        <Button variant="ghost" size="icon" title="Keyboard shortcuts" onClick={onOpenShortcuts}><Keyboard className="size-4" /></Button>
        <Link prefetch={false} href="/settings">
          <Button variant="ghost" size="icon" title="Settings" aria-label="Settings"><SettingsIcon className="size-4" /></Button>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          title={isDark ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>

        <Button size="sm" onClick={compile} disabled={compiling} className="ml-1 min-w-[92px]">
          {compiling ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {compiling ? "Compiling" : "Compile"}
        </Button>
      </div>
    </header>
  );
}
