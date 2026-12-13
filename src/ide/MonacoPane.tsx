import { useAnimationPreferences } from "~/shell/animation-preferences";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { editor, KeyCode, KeyMod } from "monaco-editor/editor.js";
import EditorWorker from "./editor-worker?worker";
import JsonWorker from "monaco-editor/languages/features/json/json.worker.js?worker";
import { editorLanguage, type EditorDocument } from "./documents";

const languageLoaders: Readonly<Record<string, () => Promise<unknown>>> = {
  typescript: () => import("monaco-editor/languages/definitions/typescript/register.js"),
  javascript: () => import("monaco-editor/languages/definitions/javascript/register.js"),
  python: () => import("monaco-editor/languages/definitions/python/register.js"),
  java: () => import("monaco-editor/languages/definitions/java/register.js"),
  markdown: () => import("monaco-editor/languages/definitions/markdown/register.js"),
  json: () => import("monaco-editor/languages/features/json/register.js")
};

// Use same-origin worker scripts so Monaco works with the production CSP.
globalThis.MonacoEnvironment = {
  getWorker: (_id, label) => (label === "json" ? new JsonWorker() : new EditorWorker())
};

editor.defineTheme("ascii-os", {
  base: "vs-dark",
  inherit: false,
  rules: [
    { token: "", foreground: "E8E8E8" },
    { token: "comment", foreground: "A0A0A0", fontStyle: "italic" },
    { token: "keyword", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "string", foreground: "C8C8C8" },
    { token: "string.escape", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "number", foreground: "DADADA", fontStyle: "bold" },
    { token: "constant", foreground: "DADADA", fontStyle: "bold" },
    { token: "operator", foreground: "C2C2C2" },
    { token: "delimiter", foreground: "B4B4B4" },
    { token: "identifier", foreground: "E8E8E8" },
    { token: "key", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "tag", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "attribute.name", foreground: "D5D5D5", fontStyle: "bold" },
    { token: "markup.heading", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "type", foreground: "DADADA", fontStyle: "bold" },
    { token: "invalid", foreground: "FFFFFF", fontStyle: "underline" }
  ],
  colors: {
    "editor.background": "#101010",
    "editor.foreground": "#E8E8E8",
    "editorCursor.foreground": "#E8E8E8",
    "editorLineNumber.foreground": "#858585",
    "editorLineNumber.activeForeground": "#E8E8E8",
    "editor.selectionBackground": "#4A4A4A",
    "editor.inactiveSelectionBackground": "#393939",
    "editor.lineHighlightBackground": "#191919",
    "editorIndentGuide.background1": "#333333",
    "editorIndentGuide.activeBackground1": "#606060",
    "editorError.foreground": "#F0F0F0",
    "editorWarning.foreground": "#A0A0A0"
  }
});

interface Props {
  documents: readonly EditorDocument[];
  active: EditorDocument | undefined;
  readOnly: boolean;
  onChange: (path: string, text: string) => void;
  onSave: (path: string, text: string) => void;
}

interface OpenModel {
  model: editor.ITextModel;
  text: string;
  view?: editor.ICodeEditorViewState | null;
}

export default function MonacoPane(props: Props) {
  const element = useRef<HTMLDivElement>(null);
  const instance = useRef<editor.IStandaloneCodeEditor | null>(null);
  const models = useRef(new Map<string, OpenModel>());
  const activePath = useRef<string | undefined>(undefined);
  const latest = useRef(props);
  const syncing = useRef(false);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!element.current) return;
    const cache = models.current;
    const host = element.current;
    const typography = () => {
      const style = getComputedStyle(host);
      return {
        fontSize: Number(style.getPropertyValue("--os-editor-font")) || 13,
        lineHeight: Number(style.getPropertyValue("--os-editor-line")) || 21
      };
    };
    const codeEditor = editor.create(host, {
      model: null,
      theme: "ascii-os",
      automaticLayout: true,
      ariaLabel: "Code editor",
      fontFamily: '"IBM Plex Mono", monospace',
      ...typography(),
      minimap: { enabled: false },
      overviewRulerLanes: 0,
      scrollBeyondLastLine: false,
      wordWrap: "on",
      links: false,
      readOnly: true,
      dragAndDrop: false,
      tabCompletion: "off"
    });
    const compact = matchMedia("(max-width: 639px)");
    const updateTypography = () => codeEditor.updateOptions(typography());
    compact.addEventListener("change", updateTypography);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () =>
      codeEditor.updateOptions({
        cursorBlinking:
          motion.matches || useAnimationPreferences.getState().preference === "off"
            ? "solid"
            : "blink"
      });
    updateMotion();
    motion.addEventListener("change", updateMotion);
    const unsubscribeMotion = useAnimationPreferences.subscribe(updateMotion);
    instance.current = codeEditor;
    const changes = codeEditor.onDidChangeModelContent(() => {
      const path = activePath.current;
      const model = codeEditor.getModel();
      const entry = path ? models.current.get(path) : undefined;
      if (path && model && entry && !syncing.current) {
        entry.text = model.getValue();
        latest.current.onChange(path, entry.text);
      }
    });

    codeEditor.addCommand(KeyMod.CtrlCmd | KeyCode.KeyS, () => {
      const path = activePath.current;
      const model = codeEditor.getModel();
      if (path && model) latest.current.onSave(path, model.getValue());
    });
    setReady(true);

    return () => {
      unsubscribeMotion();
      motion.removeEventListener("change", updateMotion);
      compact.removeEventListener("change", updateTypography);
      changes.dispose();
      codeEditor.dispose();
      for (const { model } of cache.values()) model.dispose();
      cache.clear();
      instance.current = null;
      activePath.current = undefined;
    };
  }, []);

  const { active, documents, readOnly } = props;
  useLayoutEffect(() => {
    const codeEditor = instance.current;
    if (!ready || !codeEditor) return;
    const cache = models.current;
    const current = activePath.current;

    syncing.current = true;
    try {
      if (current !== active?.path) {
        if (current) {
          const previous = cache.get(current);
          if (previous) previous.view = codeEditor.saveViewState();
        }
        activePath.current = active?.path;
        if (active && !cache.has(active.path)) {
          const model = editor.createModel(active.text);
          cache.set(active.path, { model, text: active.text });
          const language = editorLanguage(active.path);
          void languageLoaders[language]?.()
            .then(() => {
              if (!model.isDisposed()) editor.setModelLanguage(model, language);
            })
            .catch(() => {
              // The model remains usable as plain text if highlighting cannot load.
            });
        }
        const next = active ? cache.get(active.path) : undefined;
        codeEditor.setModel(next?.model ?? null);
        if (next?.view) codeEditor.restoreViewState(next.view);
      }
      if (active) {
        const entry = cache.get(active.path);
        if (entry && entry.text !== active.text) {
          entry.text = active.text;
          entry.model.setValue(active.text);
        }
      }
      const open = new Set(documents.map(({ path }) => path));
      for (const [path, { model }] of cache) {
        if (!open.has(path)) {
          model.dispose();
          cache.delete(path);
        }
      }
    } finally {
      syncing.current = false;
    }
  }, [active, documents, ready]);

  const path = active?.path;
  useLayoutEffect(() => {
    if (!ready) return;
    instance.current?.updateOptions({
      readOnly,
      ariaLabel: path ? `Code editor for ${path}` : "Code editor"
    });
  }, [path, readOnly, ready]);

  return <div className="ide-monaco" ref={element} hidden={!active} />;
}
