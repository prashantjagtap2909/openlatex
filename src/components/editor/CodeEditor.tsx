"use client";

import * as React from "react";
import { autocompletion, type CompletionContext } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, foldGutter, indentOnInput, indentUnit, LanguageSupport, StreamLanguage, syntaxHighlighting, HighlightStyle } from "@codemirror/language";
import { linter, type Diagnostic as CmDiagnostic } from "@codemirror/lint";
import { search, searchKeymap } from "@codemirror/search";
import { Compartment, EditorSelection, EditorState } from "@codemirror/state";
import { drawSelection, EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { LATEX_COMMANDS } from "@/lib/latex/snippets";
import type { Diagnostic, EditorSettings } from "@/types";
import { cn } from "@/lib/utils";

interface LatexState { inMath: boolean }

const latexLanguage = StreamLanguage.define<LatexState>({
  startState: () => ({ inMath: false }),
  token(stream, state) {
    if (state.inMath) {
      if (stream.peek() === "$") { stream.next(); state.inMath = false; return "mathEnd"; }
      if (stream.match(/\\[a-zA-Z]+/)) return "command";
      stream.next();
      return "math";
    }
    if (stream.peek() === "%") { stream.skipToEnd(); return "comment"; }
    if (stream.peek() === "$") { stream.next(); state.inMath = true; return "mathStart"; }
    if (stream.match(/\\begin\{[a-zA-Z*]+\}/)) return "envBegin";
    if (stream.match(/\\end\{[a-zA-Z*]+\}/)) return "envEnd";
    if (stream.match(/@[a-zA-Z]+\s*\{/)) return "bibType";
    if (stream.match(/\\[a-zA-Z@]+\*?/)) return "command";
    if (stream.match(/\\./)) return "escape";
    if (stream.match(/[{}[\]]/)) return "bracket";
    if (stream.match(/\d+(?:\.\d+)?/)) return "number";
    stream.next();
    return null;
  },
  tokenTable: {
    comment: t.comment,
    command: t.keyword,
    escape: t.string,
    bracket: t.bracket,
    number: t.number,
    math: t.string,
    mathStart: t.string,
    mathEnd: t.string,
    envBegin: t.typeName,
    envEnd: t.typeName,
    bibType: t.typeName,
  },
});

const latexHighlightStyle = HighlightStyle.define([
  { tag: t.comment, color: "var(--muted-foreground)", fontStyle: "italic" },
  { tag: t.keyword, color: "var(--primary)", fontWeight: "600" },
  { tag: t.string, color: "oklch(0.55 0.17 45)" },
  { tag: t.number, color: "oklch(0.55 0.15 230)" },
  { tag: t.typeName, color: "oklch(0.52 0.14 160)", fontWeight: "600" },
  { tag: t.bracket, color: "var(--muted-foreground)" },
]);

function latexCompletions(ctx: CompletionContext) {
  const word = ctx.matchBefore(/\\[a-zA-Z@]*/);
  if (!word && !ctx.explicit) return null;
  const from = word ? word.from : ctx.pos;
  return {
    from,
    options: LATEX_COMMANDS.map((c) => ({ label: `\\${c}`, type: "keyword" as const })),
    validFor: /^[a-zA-Z@\\]*$/,
  };
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  settings: EditorSettings;
  lintSource?: (text: string) => Diagnostic[];
  onCursor?: (line: number, column: number) => void;
  className?: string;
}

export function CodeEditor({ value, onChange, settings, lintSource, onCursor }: CodeEditorProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const viewRef = React.useRef<EditorView | null>(null);
  const themeCompartment = React.useRef(new Compartment());
  const wrapCompartment = React.useRef(new Compartment());
  const lineNumbersCompartment = React.useRef(new Compartment());
  const indentCompartment = React.useRef(new Compartment());
  const onChangeRef = React.useRef(onChange);
  const lintRef = React.useRef(lintSource);
  const cursorRef = React.useRef(onCursor);
  React.useEffect(() => {
    onChangeRef.current = onChange;
    lintRef.current = lintSource;
    cursorRef.current = onCursor;
  });

  const makeTheme = React.useCallback(() => EditorView.theme({
    "&": { backgroundColor: "var(--background)", color: "var(--foreground)", fontSize: `${settings.editorFontSize}px`, height: "100%" },
    ".cm-content": { fontFamily: "var(--font-mono)", caretColor: "var(--primary)", padding: "12px 0" },
    ".cm-cursor": { borderLeftColor: "var(--primary)" },
    ".cm-selectionBackground": { backgroundColor: "color-mix(in srgb, var(--primary) 22%, transparent)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "color-mix(in srgb, var(--primary) 22%, transparent)" },
    ".cm-gutters": { backgroundColor: "var(--background)", borderRight: "1px solid var(--border)", color: "var(--muted-foreground)", fontSize: `${Math.max(11, settings.editorFontSize - 2)}px` },
    ".cm-activeLineGutter": { backgroundColor: "color-mix(in srgb, var(--primary) 10%, transparent)" },
    ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--primary) 6%, transparent)" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 14px" },
    ".cm-matchingBracket": { backgroundColor: "color-mix(in srgb, var(--primary) 25%, transparent)", outline: "1px solid var(--primary)" },
    ".cm-tooltip": { backgroundColor: "var(--popover)", border: "1px solid var(--border)", color: "var(--popover-foreground)", borderRadius: "8px" },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--accent)", color: "var(--accent-foreground)" },
    ".cm-search, .cm-panels": { backgroundColor: "var(--popover)", color: "var(--popover-foreground)" },
    ".cm-panel input": { backgroundColor: "var(--input)", color: "var(--foreground)", border: "1px solid var(--border)", borderRadius: "6px" },
    ".cm-button": { backgroundColor: "var(--secondary)", color: "var(--secondary-foreground)", borderRadius: "6px", border: "1px solid var(--border)" },
  }, { dark: true }), [settings.editorFontSize]);

  React.useEffect(() => {
    if (!hostRef.current) return;
    const lint = linter((view) => {
      const fn = lintRef.current;
      if (!fn) return [];
      const text = view.state.doc.toString();
      return fn(text)
        .filter((d) => d.line)
        .map((d): CmDiagnostic => {
          const lineNo = Math.min(d.line!, view.state.doc.lines);
          const line = view.state.doc.line(lineNo);
          return { from: line.from, to: Math.min(line.to, line.from + 1), severity: d.severity === "info" ? "info" : d.severity, message: d.message };
        });
    }, { delay: 600 });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbersCompartment.current.of(settings.lineNumbers ? lineNumbers() : []),
        indentCompartment.current.of(indentUnit.of(" ".repeat(settings.tabSize))),
        highlightActiveLineGutter(),
        history(),
        foldGutter(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        highlightActiveLine(),
        wrapCompartment.current.of(settings.wordWrap ? EditorView.lineWrapping : []),
        keymap.of([...defaultKeymap, indentWithTab, ...searchKeymap, ...historyKeymap]),
        search({ top: true }),
        autocompletion({ override: [latexCompletions], activateOnTyping: true }),
        syntaxHighlighting(latexHighlightStyle),
        new LanguageSupport(latexLanguage),
        lint,
        themeCompartment.current.of(makeTheme()),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          if (update.selectionSet || update.docChanged) {
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            cursorRef.current?.(line.number, pos - line.from + 1);
          }
        }),
      ],
    });
    // Note: word-wrap is applied by toggling EditorView.lineWrapping via class below.
    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    const onInsert = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text !== "string" || !text) return;
      const { from, to } = view.state.selection.main;
      view.dispatch({ changes: { from, to, insert: text }, selection: EditorSelection.cursor(from + text.length), scrollIntoView: true });
      view.focus();
    };
    const onScrollToLine = (e: Event) => {
      const lineNo = (e as CustomEvent<number>).detail;
      if (typeof lineNo !== "number") return;
      const target = Math.min(Math.max(1, lineNo), view.state.doc.lines);
      const line = view.state.doc.line(target);
      view.dispatch({ selection: EditorSelection.cursor(line.from), scrollIntoView: true });
      view.focus();
    };
    window.addEventListener("openlatex:insert", onInsert);
    window.addEventListener("openlatex:scroll-to-line", onScrollToLine);
    return () => {
      window.removeEventListener("openlatex:insert", onInsert);
      window.removeEventListener("openlatex:scroll-to-line", onScrollToLine);
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-theme / reconfigure on settings change without losing state.
  React.useEffect(() => {
    viewRef.current?.dispatch({ effects: themeCompartment.current.reconfigure(makeTheme()) });
  }, [makeTheme]);

  React.useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        wrapCompartment.current.reconfigure(settings.wordWrap ? EditorView.lineWrapping : []),
        lineNumbersCompartment.current.reconfigure(settings.lineNumbers ? lineNumbers() : []),
        indentCompartment.current.reconfigure(indentUnit.of(" ".repeat(settings.tabSize))),
      ],
    });
  }, [settings.wordWrap, settings.lineNumbers, settings.tabSize]);

  // External value changes (e.g. undo of a project switch handled by remount; template insert).
  React.useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      data-wordwrap={settings.wordWrap}
      className={cn("h-full min-h-0 [&_.cm-scroller]:overflow-auto", settings.wordWrap ? "[&_.cm-content]:whitespace-pre-wrap [&_.cm-line]:break-words" : "[&_.cm-content]:whitespace-pre")}
    />
  );
}

export function insertIntoEditor(text: string) {
  window.dispatchEvent(new CustomEvent<string>("openlatex:insert", { detail: text }));
}

export function scrollEditorToLine(line: number) {
  window.dispatchEvent(new CustomEvent<number>("openlatex:scroll-to-line", { detail: line }));
}
