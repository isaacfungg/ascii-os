import assert from "node:assert/strict";
import { test } from "node:test";
import { createVirtualFileSystem } from "../src/filesystem/virtual.js";
import {
  isDirty,
  openDocument,
  reconcileDocument,
  saveDocument
} from "../src/ide/documents.js";

const path = "/scratch/note";
const other = "/scratch/other";

function browser() {
  const storage = {
    value: JSON.stringify([{ path, type: "file", text: "legacy" }]),
    readable: true,
    writable: true,
    load() {
      if (!this.readable) throw new Error("Access denied");
      return this.value;
    },
    save(value: string) {
      if (!this.writable) throw new Error("Quota exceeded");
      this.value = value;
    }
  };
  const open = () => createVirtualFileSystem({}, storage);
  return { storage, open };
}

test("tabs writing independent paths before storage events preserve legacy files and both changes", () => {
  const { open } = browser();
  const a = open();
  const b = open();
  assert.equal(a.write(other, "created"), "");
  assert.equal(b.write("/scratch/third", "second"), "");
  assert.equal(a.move(other, "/scratch/moved"), "");
  assert.equal(b.remove(path), "");
  const latest = open();
  assert.equal(latest.read("/scratch/moved"), "created");
  assert.equal(latest.read("/scratch/third"), "second");
  assert.equal(latest.read(path), undefined);
  assert.equal(latest.read(other), undefined);
});

test("stale saves preserve the IDE draft and never overwrite newer data", () => {
  const { open } = browser();
  const a = open();
  const b = open();
  const loaded = openDocument(b, path);
  assert.ok(loaded);
  assert.equal(loaded.text, "legacy");
  const draft = { ...loaded, text: "unsaved" };
  a.write(path, "new");
  const result = saveDocument(b, draft);
  assert.match(result.message, /conflict/i);
  assert.equal(reconcileDocument(b, result.document), draft);
  assert.equal(b.read(path), "new");
  assert.equal(open().read(path), "new");
});

test("stale deletes, moves, appends and resets cannot overwrite concurrent updates", () => {
  const { open } = browser();
  const remove = open();
  const rename = open();
  const append = open();
  const reset = open();
  open().write(path, "updated");
  assert.match(remove.remove(path), /conflict/i);
  assert.match(rename.move(path, other), /conflict/i);
  assert.match(append.write(path, "x", true), /conflict/i);
  assert.match(reset.reset(), /conflict/i);
  assert.equal(open().read(path), "updated");
});

test("a concurrent directory move or removal cannot orphan a new child", () => {
  const { open } = browser();
  const child = other + "/child";
  open().mkdir(other);
  const a = open();
  const b = open();
  open().write(child, "kept");
  assert.match(a.move(other, "/scratch/moved"), /conflict/i);
  assert.match(b.remove(other), /conflict/i);
  assert.equal(open().read(child), "kept");
});

test("an IDE save rejected by storage stays dirty and retry persists the draft", () => {
  const { open, storage } = browser();
  const fs = open();
  const original = openDocument(fs, path);
  assert.ok(original);
  storage.writable = false;
  const failed = saveDocument(fs, { ...original, text: "draft" });
  assert.match(failed.message, /not saved/i);
  assert.ok(isDirty(failed.document));
  assert.equal(fs.read(path), "legacy");
  storage.writable = true;
  fs.touch(other);
  assert.equal(open().read(path), "legacy");
  assert.equal(isDirty(saveDocument(fs, failed.document).document), false);
  assert.equal(open().read(path), "draft");
});

test("a failed save for a memory-only file preserves its creation until retry", () => {
  const { open, storage } = browser();
  const fs = open();
  storage.writable = false;
  assert.match(fs.touch(other), /memory only/i);
  const opened = openDocument(fs, other);
  assert.ok(opened);
  const failed = saveDocument(fs, { ...opened, text: "draft" });
  assert.ok(isDirty(failed.document));
  assert.equal(fs.read(other), "");
  assert.ok(fs.hasPendingChanges());
  storage.writable = true;
  open().write(path, "remote");
  fs.refresh();
  assert.equal(fs.read(other), "");
  assert.equal(isDirty(saveDocument(fs, failed.document).document), false);
  assert.equal(fs.hasPendingChanges(), false);
  assert.equal(open().read(other), "draft");
  assert.equal(open().read(path), "remote");
});

test("a pending edit or reset conflicts with later remote edits until explicitly discarded", () => {
  for (const reset of [false, true]) {
    const { open, storage } = browser();
    const fs = open();
    storage.writable = false;
    if (reset) fs.reset();
    else fs.write(path, "local");
    storage.writable = true;
    open().write(path, "remote");
    assert.match(fs.refresh(), /conflict/i);
    assert.match(fs.retryPersistence(), /conflict/i);
    assert.equal(fs.read(path), reset ? undefined : "local");
    assert.equal(open().read(path), "remote");
    assert.equal(fs.discardPendingChanges(), "");
    assert.equal(fs.hasPendingChanges(), false);
    assert.equal(fs.read(path), "remote");
  }
});

test("storage read failures preserve unseen data and pending changes can be retried", () => {
  const { open, storage } = browser();
  storage.readable = false;
  const fs = open();
  assert.match(fs.write(other, "draft"), /memory only/i);
  assert.match(fs.discardPendingChanges(), /could not be read/i);
  assert.equal(fs.read(other), "draft");
  storage.readable = true;
  assert.equal(fs.retryPersistence(), "");
  assert.equal(open().read(path), "legacy");
  assert.equal(open().read(other), "draft");
});
