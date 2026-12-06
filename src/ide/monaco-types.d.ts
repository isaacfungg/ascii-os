// Monaco exposes this entry through package exports. The project uses Node resolution.
declare module "monaco-editor/editor.js" {
  export * from "monaco-editor/esm/vs/editor/editor.api";
}
