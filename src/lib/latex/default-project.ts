import { DEFAULT_BIB, DEFAULT_MAIN_TEX } from "@/data/templates";
import { generateId } from "@/lib/utils";
import type { LatexFile, Project } from "@/types";

export function createProject(name: string, mainContent: string, extraFiles: { name: string; content: string }[] = [], description = ""): Project {
  const now = Date.now();
  const main: LatexFile = { id: generateId(), name: "main.tex", kind: "tex", content: mainContent, updatedAt: now };
  const files: LatexFile[] = [
    main,
    ...extraFiles.map((f) => ({
      id: generateId(),
      name: f.name,
      kind: (f.name.endsWith(".bib") ? "bib" : "text") as LatexFile["kind"],
      content: f.content,
      updatedAt: now,
    })),
  ];
  return { id: generateId(), name, description, createdAt: now, updatedAt: now, mainFileId: main.id, files };
}

export function createDefaultProject(): Project {
  return createProject("Getting Started", DEFAULT_MAIN_TEX, [{ name: "refs.bib", content: DEFAULT_BIB }], "Welcome to OpenLaTeX - start here.");
}
