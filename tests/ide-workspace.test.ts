import assert from "node:assert/strict";
import { test } from "node:test";
import { createVirtualFileSystem } from "../src/filesystem/virtual.js";
import { createTerminalSession } from "../src/terminal/session.js";
import {
  childPath,
  editorLanguage,
  openDocument,
  reconcileDocument,
  saveDocument
} from "../src/ide/documents.js";

const bundle = { "/about/bio.txt": "Bundled biography" };

test("the IDE saves scratch files to the same persisted workspace that Terminal reads", () => {
  let serialized: string | null = null;
  const storage = {
    load: () => serialized,
    save: (value: string) => {
      serialized = value;
    }
  };
  const fs = createVirtualFileSystem(bundle, storage);
  const path = childPath("/scratch", "demo.ts");
  assert.ok(path);
  assert.equal(fs.touch(path), "");
  const opened = openDocument(fs, path);
  assert.ok(opened);
  const draft = { ...opened, text: "const value = 42;" };
  const saved = saveDocument(fs, draft);
  assert.equal(saved.document.saved, draft.text);
  assert.equal(
    createTerminalSession(bundle, fs).run("cat /scratch/demo.ts").output,
    draft.text
  );
  assert.equal(createVirtualFileSystem(bundle, storage).read(path), draft.text);
  assert.equal(fs.move(path, "/scratch/renamed.ts"), "");
  assert.equal(fs.remove("/scratch/renamed.ts"), "");
  assert.equal(
    createVirtualFileSystem(bundle, storage).read("/scratch/renamed.ts"),
    undefined
  );
});

test("IDE filename validation and saves enforce the bundled-file boundary", () => {
  const fs = createVirtualFileSystem(bundle);
  assert.equal(childPath("/scratch", "../about/bio.txt"), undefined);
  assert.equal(childPath("/scratch", "%2e%2e"), undefined);
  assert.equal(childPath("/about", "bio.txt"), undefined);
  const document = openDocument(fs, "/about/bio.txt");
  assert.ok(document);
  assert.match(saveDocument(fs, { ...document, text: "changed" }).message, /read-only/);
  assert.equal(fs.read("/about/bio.txt"), bundle["/about/bio.txt"]);
});

test("external edits refresh clean tabs and preserve dirty drafts with a save conflict", () => {
  const fs = createVirtualFileSystem(bundle);
  fs.write("/scratch/notes.md", "before");
  const document = openDocument(fs, "/scratch/notes.md");
  assert.ok(document);
  const dirty = { ...document, text: "IDE draft" };
  fs.write("/scratch/notes.md", "Terminal update");

  assert.equal(reconcileDocument(fs, document).text, "Terminal update");
  assert.equal(reconcileDocument(fs, dirty), dirty);
  assert.match(saveDocument(fs, dirty).message, /changed outside/);
  assert.equal(fs.read(dirty.path), "Terminal update");
  fs.remove(dirty.path);
  assert.match(saveDocument(fs, dirty).message, /removed/);
  assert.equal(fs.read(dirty.path), undefined);
});

test("file extensions select the six supported language modes", () => {
  assert.deepEqual(
    ["a.ts", "a.JS", "a.py", "a.java", "a.json", "a.md", "a.txt"].map(editorLanguage),
    ["typescript", "javascript", "python", "java", "json", "markdown", "plaintext"]
  );
});
