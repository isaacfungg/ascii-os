import { resolvePath, type VirtualFileSystem } from "../filesystem/virtual.js";

export interface EditorDocument {
  path: string;
  saved: string;
  text: string;
}

const languages: Readonly<Record<string, string>> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  py: "python",
  java: "java",
  json: "json",
  md: "markdown",
  markdown: "markdown"
};

export const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
export const fileParent = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
export const isDirty = (document: EditorDocument) => document.text !== document.saved;
export const isScratchFile = (path: string) =>
  path.startsWith("/scratch/") && resolvePath(path) === path;

export function editorLanguage(path: string) {
  const name = fileName(path);
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  return Object.hasOwn(languages, extension) ? languages[extension] : "plaintext";
}

export function childPath(folder: string, name: string) {
  if (!/^[\w.-]+$/.test(name) || name === "." || name === "..") return undefined;
  const path = `${folder}/${name}`;
  return isScratchFile(path) ? path : undefined;
}

export function openDocument(
  fs: VirtualFileSystem,
  path: string
): EditorDocument | undefined {
  const text = fs.read(path);
  return text === undefined ? undefined : { path, saved: text, text };
}

export function reconcileDocument(fs: VirtualFileSystem, document: EditorDocument) {
  if (isDirty(document)) return document;
  const current = fs.read(document.path);
  if (current === undefined || current === document.saved) return document;
  return { ...document, text: current, saved: current };
}

export function saveDocument(fs: VirtualFileSystem, document: EditorDocument) {
  const { path, text, saved } = document;
  if (!isScratchFile(path)) return { document, message: "Bundled files are read-only." };

  const current = fs.read(path);
  if (current === undefined)
    return { document, message: "File was removed outside the IDE." };
  if (current !== saved)
    return {
      document,
      message: "File changed outside the IDE. Reload the tab to use the current file."
    };
  if (text === saved && !fs.hasPendingChanges())
    return { document, message: "Already saved." };

  const message = fs.write(path, text, false, true);
  return {
    document: !message ? { ...document, saved: text } : document,
    message: message || `Saved ${fileName(path)}.`
  };
}
