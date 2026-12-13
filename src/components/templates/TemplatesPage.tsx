"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TEMPLATES } from "@/data/templates";
import { createProject } from "@/lib/latex/default-project";
import { useEditorStore } from "@/store/editorStore";
import type { LatexTemplate } from "@/types";

export function TemplatesPage() {
  const router = useRouter();
  const createNewProject = useEditorStore((s) => s.createNewProject);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const categories = ["All", ...[...new Set(TEMPLATES.map((t) => t.category))]];
  const filtered = TEMPLATES.filter(
    (t) => (category === "All" || t.category === category) && `${t.name} ${t.description}`.toLowerCase().includes(query.toLowerCase())
  );

  const applyTemplate = (t: LatexTemplate) => {
    createNewProject(createProject(t.name, t.source, t.extraFiles ?? [], t.description));
    router.push("/");
  };

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader active="templates" />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold tracking-tight">Templates</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">Start from a proven structure, then make it yours. Each template opens as a new project in the editor.</p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates…" className="pl-9" aria-label="Search templates" />
          </div>
          {categories.map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${category === c ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
              {c}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <article key={t.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">{t.name}</h2>
                <Badge variant="secondary">{t.category}</Badge>
              </div>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
              <pre className="mt-3 max-h-20 overflow-hidden rounded-md bg-muted/70 p-2.5 font-mono text-[10px] leading-relaxed text-muted-foreground">{t.source.split("\n").slice(0, 5).join("\n")}</pre>
              <Button className="mt-4" onClick={() => applyTemplate(t)}>Use template <ArrowRight className="size-4" /></Button>
            </article>
          ))}
          {filtered.length === 0 ? <p className="col-span-full py-10 text-center text-sm text-muted-foreground">No templates match. Try clearing the search.</p> : null}
        </div>
      </main>
    </div>
  );
}
