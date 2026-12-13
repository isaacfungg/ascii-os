import { test } from "node:test";
import assert from "node:assert/strict";
import { createDraftSession, saveAllDrafts } from "../src/ide/drafts.js";
import { createVirtualFileSystem } from "../src/filesystem/virtual.js";
import { isDirty } from "../src/ide/documents.js";

const draft = { path: "/scratch/a", saved: "old", text: "edits" };
const other = { ...draft, path: "/scratch/b" };

test("simulated session changes keep only unsaved tabs until deliberate discard", () => {
  const session = createDraftSession();
  session.remember([draft, { ...other, text: "old" }]);
  assert.deepEqual(session.recover(), [draft]);
  assert.deepEqual(createDraftSession().recover(), []);
  session.discard();
  assert.deepEqual(session.recover(), []);
});

test("Save All keeps conflicting drafts open and persists independent files", () => {
  const fs = createVirtualFileSystem({});
  fs.write(other.path, "external");
  fs.write(draft.path, "old");
  const result = saveAllDrafts(fs, [draft, other]);
  assert.match(result.error, /scratch\/b/);
  assert.equal(fs.read(other.path), "external");
  assert.equal(fs.read(draft.path), "edits");
  assert.deepEqual(result.documents.filter(isDirty), [other]);
  fs.write(other.path, "old");
  const retry = saveAllDrafts(fs, result.documents);
  assert.equal(retry.error, "");
  assert.equal(retry.documents.some(isDirty), false);
});
