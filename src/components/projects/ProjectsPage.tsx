"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Download, FilePlus2, FolderOpen, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createProject } from "@/lib/latex/default-project";
import { DEFAULT_MAIN_TEX } from "@/data/templates";
import { exportProjectZip, importAsNewProject } from "@/lib/files";
import { countWords } from "@/lib/latex/analyze";
import { formatDate } from "@/lib/utils";
import { useEditorStore } from "@/store/editorStore";
import type { Project } from "@/types";

export function ProjectsPage() {
  const router = useRouter();
  const projects = useEditorStore((s) => s.projects);
  const activeProjectId = useEditorStore((s) => s.activeProjectId);
  const setActiveProject = useEditorStore((s) => s.setActiveProject);
  const createNewProject = useEditorStore((s) => s.createNewProject);
  const duplicateProject = useEditorStore((s) => s.duplicateProject);
  const deleteProject = useEditorStore((s) => s.deleteProject);
  const renameProject = useEditorStore((s) => s.renameProject);

  const [query, setQuery] = React.useState("");
  const [renameTarget, setRenameTarget] = React.useState<Project | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<Project | null>(null);
  const [notice, setNotice] = React.useState("");
  const importRef = React.useRef<HTMLInputElement>(null);

  const filtered = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  const openProject = (id: string) => { setActiveProject(id); router.push("/"); };
  const newBlank = () => { const p = createProject("Untitled project", DEFAULT_MAIN_TEX); createNewProject(p); router.push("/"); };
  const handleImport = async (list: FileList | null) => {
    if (!list?.length) return;
    const created = await importAsNewProject(list);
    if (created) { createNewProject(created); router.push("/"); }
    else setNotice("No .tex file found - import at least one .tex file.");
  };

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader active="projects" />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Your projects</h1>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">Stored only in this browser (local storage). Export a .zip to back up or share anywhere - no account needed.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={importRef} type="file" multiple accept=".tex,.bib,.png,.jpg,.jpeg,.gif,.webp,.svg,.zip" className="hidden" onChange={(e) => { void handleImport(e.target.files); e.target.value = ""; }} />
            <Button variant="outline" onClick={() => importRef.current?.click()}><Upload className="size-4" /> Import .tex</Button>
            <Link prefetch={false} href="/templates"><Button variant="outline"><FilePlus2 className="size-4" /> From template</Button></Link>
            <Button onClick={newBlank}><Plus className="size-4" /> New project</Button>
          </div>
        </div>

        <div className="relative mt-6 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects…" className="pl-9" aria-label="Search projects" />
        </div>
        {notice ? <p className="mt-3 text-sm font-medium text-destructive">{notice}</p> : null}

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed p-10 text-center">
            <FolderOpen className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-3 font-medium">{projects.length ? "No projects match your search." : "No projects yet."}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Create a blank document, start from a template, or import an existing .tex file.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={newBlank}><Plus className="size-4" /> New project</Button>
              <Link prefetch={false} href="/templates"><Button variant="outline">Browse templates</Button></Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => {
              const main = p.files.find((f) => f.id === p.mainFileId);
              const words = main ? countWords(main.content) : 0;
              return (
                <article key={p.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md">
                  <div className="flex items-start gap-2">
                    <h2 className="min-w-0 flex-1 truncate text-base font-semibold" title={p.name}>{p.name}</h2>
                    {p.id === activeProjectId ? <Badge variant="secondary">open</Badge> : null}
                  </div>
                  {p.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p> : null}
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-muted/60 px-2 py-2"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Files</dt><dd className="text-sm font-semibold">{p.files.length}</dd></div>
                    <div className="rounded-lg bg-muted/60 px-2 py-2"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Words</dt><dd className="text-sm font-semibold">{words.toLocaleString()}</dd></div>
                    <div className="rounded-lg bg-muted/60 px-2 py-2"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Edited</dt><dd className="text-[11px] font-semibold leading-5">{formatDate(p.updatedAt)}</dd></div>
                  </dl>
                  <p className="mt-3 truncate font-mono text-[11px] text-muted-foreground">{main?.name ?? "no main file"}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 pt-1 mt-auto">
                    <Button size="sm" onClick={() => openProject(p.id)} className="flex-1"><FolderOpen className="size-4" /> Open</Button>
                    <Button variant="outline" size="icon-sm" title="Duplicate" onClick={() => duplicateProject(p.id)}><Copy className="size-4" /></Button>
                    <Button variant="outline" size="icon-sm" title="Rename" onClick={() => { setRenameTarget(p); setRenameValue(p.name); }}><Pencil className="size-4" /></Button>
                    <Button variant="outline" size="icon-sm" title="Download .zip" onClick={() => void exportProjectZip(p)}><Download className="size-4" /></Button>
                    <Button variant="outline" size="icon-sm" title="Delete" className="hover:text-destructive" onClick={() => setDeleteTarget(p)}><Trash2 className="size-4" /></Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Dialog open={!!renameTarget} onClose={() => setRenameTarget(null)} title="Rename project">
        <label className="block text-sm font-medium" htmlFor="rename-project">Project name</label>
        <Input id="rename-project" className="mt-1.5" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus onKeyDown={(e) => { if (e.key === "Enter" && renameTarget && renameValue.trim()) { renameProject(renameTarget.id, renameValue.trim()); setRenameTarget(null); } }} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setRenameTarget(null)}>Cancel</Button>
          <Button onClick={() => { if (renameTarget && renameValue.trim()) renameProject(renameTarget.id, renameValue.trim()); setRenameTarget(null); }}>Rename</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this project?" description={deleteTarget ? `"${deleteTarget.name}" and all its files will be permanently removed from this browser.` : undefined}>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { if (deleteTarget) deleteProject(deleteTarget.id); setDeleteTarget(null); }}>Delete project</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
