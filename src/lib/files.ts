import JSZip from "jszip";
import { downloadBlob, generateId, fileKindFromName } from "@/lib/utils";
import type { LatexFile, Project } from "@/types";
import { createProject } from "./latex/default-project";

export async function exportProjectZip(project: Project): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder(project.name.replace(/[^\w\- ]+/g, "").trim() || "document")!;
  for (const file of project.files) {
    if (file.kind === "image" && file.dataUrl) {
      const base64 = file.dataUrl.split(",")[1] ?? "";
      folder.file(file.name, base64, { base64: true });
    } else {
      folder.file(file.name, file.content);
    }
  }
  const main = project.files.find((f) => f.id === project.mainFileId);
  if (main) folder.file("README.txt", `Main file: ${main.name}\n\nOpen this project in OpenLaTeX (https://github.com/prashantjagtap2909/openlatex) or any LaTeX editor.\n`);
  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, `${project.name.replace(/\s+/g, "-").toLowerCase()}.zip`);
}

export function exportMainTex(project: Project): void {
  const main = project.files.find((f) => f.id === project.mainFileId) ?? project.files[0];
  if (main) downloadBlob(main.content, main.name.endsWith(".tex") ? main.name : `${main.name}.tex`);
}

export async function importFilesToProject(projectId: string, list: FileList | File[], addFiles: (projectId: string, files: LatexFile[]) => void): Promise<number> {
  const now = Date.now();
  const imported: LatexFile[] = [];
  for (const file of Array.from(list)) {
    const kind = fileKindFromName(file.name);
    if (file.name.toLowerCase().endsWith(".zip")) {
      const zip = await JSZip.loadAsync(file);
      for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        const name = entry.name.split("/").pop() ?? entry.name;
        const entryKind = fileKindFromName(name);
        if (entryKind === "image") {
          const b64 = await entry.async("base64");
          const mime = name.endsWith(".png") ? "image/png" : name.endsWith(".svg") ? "image/svg+xml" : "image/jpeg";
          imported.push({ id: generateId(), name, kind: entryKind, content: "", dataUrl: `data:${mime};base64,${b64}`, updatedAt: now });
        } else if (/\.(tex|bib|cls|sty|txt|md)$/i.test(name)) {
          imported.push({ id: generateId(), name, kind: entryKind, content: await entry.async("string"), updatedAt: now });
        }
      }
    } else if (kind === "image") {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.readAsDataURL(file);
      });
      imported.push({ id: generateId(), name: file.name, kind, content: "", dataUrl, updatedAt: now });
    } else {
      imported.push({ id: generateId(), name: file.name, kind, content: await file.text(), updatedAt: now });
    }
  }
  if (imported.length) addFiles(projectId, imported);
  return imported.length;
}

export async function importAsNewProject(list: FileList | File[]): Promise<Project | null> {
  const files = Array.from(list);
  const firstTex = files.find((f) => f.name.toLowerCase().endsWith(".tex"));
  if (!firstTex) return null;
  const mainContent = await firstTex.text();
  const project = createProject(firstTex.name.replace(/\.tex$/i, "") || "Imported project", mainContent);
  const now = Date.now();
  for (const file of files) {
    if (file === firstTex) continue;
    const kind = fileKindFromName(file.name);
    if (kind === "image") {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
      project.files.push({ id: generateId(), name: file.name, kind, content: "", dataUrl, updatedAt: now });
    } else {
      project.files.push({ id: generateId(), name: file.name, kind, content: await file.text(), updatedAt: now });
    }
  }
  // Keep the imported .tex as the main file.
  project.mainFileId = project.files[0].id;
  project.files[0].name = "main.tex";
  return project;
}
