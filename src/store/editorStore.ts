import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createDefaultProject } from "@/lib/latex/default-project";
import { generateId } from "@/lib/utils";
import type { EditorSettings, LatexFile, Project } from "@/types";

export const DEFAULT_SETTINGS: EditorSettings = {
  theme: "dark",
  engine: "builtin",
  sourceMode: "latex",
  editorFontSize: 14,
  tabSize: 2,
  wordWrap: true,
  lineNumbers: true,
  autoCompile: true,
  compileDelayMs: 800,
  previewZoom: 0.85,
  viewMode: "split",
  showFilePanel: true,
  showSymbols: false,
};

interface EditorState {
  projects: Project[];
  activeProjectId: string | null;
  activeFileId: string | null;
  settings: EditorSettings;
  hydrated: boolean;
}

interface EditorActions {
  setHydrated: () => void;
  createNewProject: (project: Project) => string;
  setActiveProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;
  addFile: (projectId: string, file: Omit<LatexFile, "id" | "updatedAt">) => string;
  updateFileContent: (projectId: string, fileId: string, content: string) => void;
  renameFile: (projectId: string, fileId: string, name: string) => void;
  deleteFile: (projectId: string, fileId: string) => void;
  setMainFile: (projectId: string, fileId: string) => void;
  addFiles: (projectId: string, files: LatexFile[]) => void;
  setActiveFile: (id: string | null) => void;
  updateSettings: (patch: Partial<EditorSettings>) => void;
  resetAll: () => void;
}

export type EditorStore = EditorState & EditorActions;

function touch(projects: Project[], id: string): Project[] {
  const now = Date.now();
  return projects.map((p) => (p.id === id ? { ...p, updatedAt: now } : p));
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: null,
      activeFileId: null,
      settings: DEFAULT_SETTINGS,
      hydrated: false,

      setHydrated: () => set({ hydrated: true }),

      createNewProject: (project) => {
        set((s) => ({
          projects: [project, ...s.projects],
          activeProjectId: project.id,
          activeFileId: project.mainFileId,
        }));
        return project.id;
      },

      setActiveProject: (id) => {
        const project = get().projects.find((p) => p.id === id);
        set({ activeProjectId: id, activeFileId: project ? project.mainFileId : null });
      },

      renameProject: (id, name) => set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)) })),

      deleteProject: (id) =>
        set((s) => {
          const projects = s.projects.filter((p) => p.id !== id);
          const activeProjectId = s.activeProjectId === id ? projects[0]?.id ?? null : s.activeProjectId;
          const active = projects.find((p) => p.id === activeProjectId);
          return { projects, activeProjectId, activeFileId: active ? active.mainFileId : null };
        }),

      duplicateProject: (id) => {
        const src = get().projects.find((p) => p.id === id);
        if (!src) return;
        const now = Date.now();
        const fileIdMap = new Map<string, string>();
        const files = src.files.map((f) => {
          const nid = generateId();
          fileIdMap.set(f.id, nid);
          return { ...f, id: nid, updatedAt: now };
        });
        const copy: Project = {
          ...src,
          id: generateId(),
          name: `${src.name} (copy)`,
          createdAt: now,
          updatedAt: now,
          files,
          mainFileId: fileIdMap.get(src.mainFileId) ?? files[0]?.id ?? "",
        };
        set((s) => ({ projects: [copy, ...s.projects], activeProjectId: copy.id, activeFileId: copy.mainFileId }));
      },

      addFile: (projectId, file) => {
        const id = generateId();
        const newFile: LatexFile = { ...file, id, updatedAt: Date.now() };
        set((s) => ({
          projects: touch(s.projects.map((p) => (p.id === projectId ? { ...p, files: [...p.files, newFile] } : p)), projectId),
          activeFileId: id,
        }));
        return id;
      },

      updateFileContent: (projectId, fileId, content) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? { ...p, updatedAt: Date.now(), files: p.files.map((f) => (f.id === fileId ? { ...f, content, updatedAt: Date.now() } : f)) }
              : p
          ),
        })),

      renameFile: (projectId, fileId, name) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  files: p.files.map((f) =>
                    f.id === fileId ? { ...f, name, kind: name.toLowerCase().endsWith(".tex") ? "tex" : f.kind } : f
                  ),
                }
              : p
          ),
        })),

      deleteFile: (projectId, fileId) =>
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p;
            const files = p.files.filter((f) => f.id !== fileId);
            return { ...p, files, mainFileId: p.mainFileId === fileId ? files.find((f) => f.kind === "tex")?.id ?? files[0]?.id ?? "" : p.mainFileId };
          }),
          activeFileId: s.activeFileId === fileId ? null : s.activeFileId,
        })),

      setMainFile: (projectId, fileId) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === projectId ? { ...p, mainFileId: fileId } : p)) })),

      addFiles: (projectId, files) =>
        set((s) => ({
          projects: touch(s.projects.map((p) => (p.id === projectId ? { ...p, files: [...p.files, ...files] } : p)), projectId),
        })),

      setActiveFile: (id) => set({ activeFileId: id }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      resetAll: () => {
        const project = createDefaultProject();
        set({ projects: [project], activeProjectId: project.id, activeFileId: project.mainFileId, settings: DEFAULT_SETTINGS });
      },
    }),
    {
      name: "openlatex-store-v1",
      version: 1,
      partialize: (s) => ({ projects: s.projects, activeProjectId: s.activeProjectId, activeFileId: s.activeFileId, settings: s.settings }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!state.projects || state.projects.length === 0) {
          const project = createDefaultProject();
          state.projects = [project];
          state.activeProjectId = project.id;
          state.activeFileId = project.mainFileId;
        }
        state.settings = { ...DEFAULT_SETTINGS, ...(state.settings ?? {}) };
        state.hydrated = true;
      },
    }
  )
);

export function useActiveProject(): Project | null {
  return useEditorStore((s) => s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0] ?? null);
}
