"use client";

import * as React from "react";
import { BookOpen, FilePlus2, FileText, FileCode2, Image as ImageIcon, Pencil, Star, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { importFilesToProject } from "@/lib/files";
import { fileKindFromName } from "@/lib/utils";
import { useActiveProject, useEditorStore } from "@/store/editorStore";
import type { FileKind, LatexFile } from "@/types";
import { cn } from "@/lib/utils";

function kindIcon(kind: FileKind) {
  if (kind === "image") return ImageIcon;
  if (kind === "bib") return BookOpen;
  if (kind === "tex") return FileText;
  return FileCode2;
}

function starterContent(name: string, kind: string): string {
  if (kind.endsWith(".tex") || kind === "tex") {
    return String.raw`\documentclass{article}
\usepackage[utf8]{inputenc}
\title{Untitled}
\begin{document}
\section{New Section}
Start writing here.
\end{document}
`;
  }
  if (kind.endsWith(".bib")) return "@article{key,\n  author = {Author},\n  title = {Title},\n  year = {2024}\n}\n";
  if (kind.endsWith(".md")) return "# Notes\n\nWrite in **Markdown** here - switch back to LaTeX mode (top bar) to convert this file directly to a `.tex` document.\n\n- First point\n- Second point with $E = mc^2$\n";
  return "";
}

export function FileExplorer() {
  const project = useActiveProject();
  const activeFileId = useEditorStore((s) => s.activeFileId);
  const setActiveFile = useEditorStore((s) => s.setActiveFile);
  const addFile = useEditorStore((s) => s.addFile);
  const addFiles = useEditorStore((s) => s.addFiles);
  const renameFile = useEditorStore((s) => s.renameFile);
  const deleteFile = useEditorStore((s) => s.deleteFile);
  const setMainFile = useEditorStore((s) => s.setMainFile);

  const [newOpen, setNewOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("chapter1.tex");
  const [renameTarget, setRenameTarget] = React.useState<LatexFile | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<LatexFile | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const uploadRef = React.useRef<HTMLInputElement>(null);

  if (!project) return null;

  const uniqueName = (name: string) => {
    const names = new Set(project.files.map((f) => f.name.toLowerCase()));
    if (!names.has(name.toLowerCase())) return name;
    const dot = name.lastIndexOf(".");
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : "";
    let i = 2;
    while (names.has(`${base}-${i}${ext}`.toLowerCase())) i++;
    return `${base}-${i}${ext}`;
  };

  const handleUpload = async (list: FileList | File[]) => {
    if (!list.length) return;
    const count = await importFilesToProject(project.id, list, addFiles);
    setNotice(count ? `Imported ${count} file${count > 1 ? "s" : ""}.` : "No recognisable files (.tex, .bib, .zip, images) found.");
    window.setTimeout(() => setNotice(""), 3500);
  };

  const createFile = () => {
    const name = uniqueName(newName.trim() || "untitled.tex");
    const kind = fileKindFromName(name);
    addFile(project.id, { name, kind, content: kind === "image" ? "" : starterContent(name, kind) });
    setNewOpen(false);
  };

  return (
    <aside
      className={cn("flex w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground", dragOver && "bg-accent/60")}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); void handleUpload(e.dataTransfer.files); }}
    >
      <div className="flex h-11 items-center gap-1 border-b px-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Files</span>
        <span className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon-xs" title="Upload files (.tex, .bib, .zip, images)" onClick={() => uploadRef.current?.click()}>
            <Upload className="size-3.5" />
          </Button>
          <Button variant="ghost" size="icon-xs" title="New file" onClick={() => { setNewName("chapter1.tex"); setNewOpen(true); }}>
            <FilePlus2 className="size-3.5" />
          </Button>
        </span>
      </div>
      <input ref={uploadRef} type="file" multiple accept=".tex,.bib,.cls,.sty,.txt,.md,.zip,.png,.jpg,.jpeg,.gif,.webp,.svg" className="hidden" onChange={(e) => { if (e.target.files) void handleUpload(e.target.files); e.target.value = ""; }} />

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {project.files.map((file) => {
          const Icon = kindIcon(file.kind);
          const isMain = file.id === project.mainFileId;
          const active = file.id === activeFileId;
          return (
            <div key={file.id} className={cn("group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm", active ? "bg-accent text-accent-foreground" : "hover:bg-accent/60")}>
              <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setActiveFile(file.id)}>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
              </button>
              {isMain ? <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">main</Badge> : null}
              <span className="hidden items-center group-hover:flex">
                {!isMain ? (
                  <Button variant="ghost" size="icon-xs" title="Set as main file" onClick={() => setMainFile(project.id, file.id)}><Star className="size-3" /></Button>
                ) : null}
                <Button variant="ghost" size="icon-xs" title="Rename" onClick={() => { setRenameTarget(file); setRenameValue(file.name); }}><Pencil className="size-3" /></Button>
                <Button variant="ghost" size="icon-xs" title="Delete file" disabled={project.files.length <= 1} onClick={() => setDeleteTarget(file)}><Trash2 className="size-3" /></Button>
              </span>
            </div>
          );
        })}
        {project.files.length === 0 ? <p className="px-2 py-4 text-xs text-muted-foreground">No files yet. Create one with +.</p> : null}
      </div>

      <div className="border-t px-3 py-2.5">
        <p className="text-[11px] leading-relaxed text-muted-foreground">Drop .tex / .bib / .zip / images here to add them. Everything stays in your browser.</p>
        {notice ? <p className="mt-1.5 text-[11px] font-medium text-primary">{notice}</p> : null}
      </div>

      <Dialog open={newOpen} onClose={() => setNewOpen(false)} title="New file" description="Name it .tex, .bib, .cls, .sty or .txt - the type is detected from the extension.">
        <label className="block text-sm font-medium" htmlFor="new-file-name">File name</label>
        <Input id="new-file-name" className="mt-1.5" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createFile()} autoFocus placeholder="chapter1.tex" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["chapter1.tex", "references.bib", "notes.md", "notes.txt"].map((n) => (
            <Button key={n} type="button" variant="outline" size="xs" onClick={() => setNewName(n)}>{n}</Button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
          <Button onClick={createFile}>Create file</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!renameTarget} onClose={() => setRenameTarget(null)} title="Rename file">
        <label className="block text-sm font-medium" htmlFor="rename-file">New name</label>
        <Input id="rename-file" className="mt-1.5" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus onKeyDown={(e) => { if (e.key === "Enter" && renameTarget) { renameFile(project.id, renameTarget.id, uniqueName(renameValue.trim())); setRenameTarget(null); } }} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setRenameTarget(null)}>Cancel</Button>
          <Button onClick={() => { if (renameTarget) renameFile(project.id, renameTarget.id, uniqueName(renameValue.trim())); setRenameTarget(null); }}>Rename</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete file?" description={deleteTarget ? `"${deleteTarget.name}" will be removed from this project. This cannot be undone.` : undefined}>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { if (deleteTarget) deleteFile(project.id, deleteTarget.id); setDeleteTarget(null); }}>Delete</Button>
        </DialogFooter>
      </Dialog>

    </aside>
  );
}
