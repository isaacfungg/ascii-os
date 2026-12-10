import assert from "node:assert/strict";
import { test } from "node:test";
import { secretWorkspaceFiles } from "../src/filesystem/secret-files.js";
import { createVirtualFileSystem } from "../src/filesystem/virtual.js";
import { createTerminalSession } from "../src/terminal/session.js";

const bundle = { "/about/bio.txt": "Bundled biography" };

test("bundled files are readable and immutable", () => {
  const session = createTerminalSession({ "/about/bio.txt": "Bundled biography" });
  assert.equal(session.run("cd about").output, "");
  assert.equal(session.run("cat bio.txt").output, "Bundled biography");
  assert.match(session.run("write bio.txt changed").output, /read-only/);
  assert.equal(session.run("cat bio.txt").output, "Bundled biography");
});

test("scratch data is isolated across sessions", () => {
  const session = createTerminalSession({});
  const other = createTerminalSession({});
  assert.equal(session.run("write /scratch/note.txt hello").output, "");
  assert.equal(session.run("cat /scratch/note.txt").output, "hello");
  assert.match(other.run("cat /scratch/note.txt").output, /not found/);
});

test("paths and unsupported commands stay inside the virtual filesystem", () => {
  const session = createTerminalSession({});
  assert.match(session.run("write /scratch/../outside.txt no").output, /read-only/);
  assert.match(session.run("cat https://example.org/something").output, /Invalid/);
  assert.match(session.run("curl https://example.org").output, /Unknown command/);
  assert.match(session.run("git push").output, /Unknown command/);
  assert.match(session.run("cd ../../..").output, /Invalid/);
  assert.match(
    session.run("write /scratch/note.txt " + "a".repeat(2048)).output,
    /too long/
  );
});

test("scratch directories and edits are shared and persist across workspace instances", () => {
  let saved: string | null = null;
  const storage = {
    load: () => saved,
    save: (value: string) => {
      saved = value;
    }
  };
  const workspace = createVirtualFileSystem(bundle, storage);
  const session = createTerminalSession(bundle, workspace);
  const other = createTerminalSession(bundle, workspace);

  assert.equal(session.run("mkdir /scratch/notes").output, "");
  assert.equal(session.run("cd /scratch/notes").output, "");
  assert.equal(session.run("pwd").output, "/scratch/notes");
  assert.equal(session.run("touch draft.txt").output, "");
  assert.equal(session.run('echo "first line" > draft.txt').output, "");
  assert.equal(session.run("echo second line >> draft.txt").output, "");
  assert.equal(session.run("mv draft.txt finished.txt").output, "");
  assert.equal(
    other.run("cat /scratch/notes/finished.txt").output,
    "first line\nsecond line\n"
  );
  assert.match(other.run("tree /scratch").output, /notes\/[\s\S]*finished\.txt/);
  assert.equal(
    session.complete("cat /scratch/notes/fin"),
    "cat /scratch/notes/finished.txt"
  );

  const reopened = createTerminalSession(
    bundle,
    createVirtualFileSystem(bundle, storage)
  );
  assert.equal(
    reopened.run("cat /scratch/notes/finished.txt").output,
    "first line\nsecond line\n"
  );
  assert.equal(reopened.run("rm /scratch/notes/finished.txt").output, "");
  assert.equal(reopened.run("rm /scratch/notes").output, "");
  assert.match(reopened.run("cat /scratch/notes/finished.txt").output, /not found/);
});

test("all write commands preserve the bundled tree and scratch root", () => {
  const fs = createVirtualFileSystem(bundle);
  const session = createTerminalSession(bundle, fs);
  session.run("touch /scratch/file.txt");
  for (const attempt of [
    "touch /about/bio.txt",
    "mkdir /scratch/../about/new",
    "echo changed > /scratch/../about/bio.txt",
    "rm /about/bio.txt",
    "rm /scratch",
    "mv /about/bio.txt /scratch/file.txt",
    "mv /scratch/file.txt /about/bio.txt",
    "mv /scratch/file.txt /scratch/../about/bio.txt"
  ]) {
    assert.match(session.run(attempt).output, /read-only/, attempt);
  }
  assert.match(
    session.run("echo changed > /scratch/%2e%2e/outside.txt").output,
    /Invalid/
  );
  assert.equal(session.run("cat /about/bio.txt").output, bundle["/about/bio.txt"]);
  assert.equal(fs.read("/scratch/file.txt"), "");
});

test("stored data is validated and explicit reset affects scratch only", () => {
  let saved = JSON.stringify([
    { path: "/about/bio.txt", type: "file", text: "changed" },
    { path: "/scratch/../outside.txt", type: "file", text: "bad" },
    { path: "/scratch/orphan/file.txt", type: "file", text: "bad" },
    { path: "/scratch/good.txt", type: "file", text: "kept" }
  ]);
  const fs = createVirtualFileSystem(bundle, {
    load: () => saved,
    save: (value) => {
      saved = value;
    }
  });
  const session = createTerminalSession(bundle, fs);
  assert.equal(fs.read("/about/bio.txt"), bundle["/about/bio.txt"]);
  assert.equal(fs.read("/scratch/orphan/file.txt"), undefined);
  assert.equal(fs.read("/scratch/good.txt"), "kept");
  assert.match(session.run("resetfs").output, /--confirm/);
  assert.equal(fs.read("/scratch/good.txt"), "kept");
  assert.equal(session.run("resetfs --confirm").output, "Scratch filesystem reset.");
  assert.equal(fs.read("/scratch/good.txt"), undefined);
  assert.equal(fs.read("/about/bio.txt"), bundle["/about/bio.txt"]);
  assert.equal(saved, "[]");
});

test("open delegates only to a trusted app launcher and rejects URLs", () => {
  const opened: string[] = [];
  const session = createTerminalSession(bundle, createVirtualFileSystem(bundle), {
    ids: ["about"],
    open(id) {
      opened.push(id);
      return id === "about";
    }
  });
  assert.equal(session.run("whoami").output, "guest");
  assert.equal(session.complete("open abo"), "open about");
  assert.equal(session.run("open about").output, "");
  assert.match(session.run("open https://github.com").output, /window app/);
  assert.deepEqual(opened, ["about"]);
});

test("refresh updates subscribers after another workspace changes shared storage", () => {
  let saved: string | null = null;
  const storage = {
    load: () => saved,
    save: (value: string) => {
      saved = value;
    }
  };
  const first = createVirtualFileSystem(bundle, storage);
  const second = createVirtualFileSystem(bundle, storage);
  let updates = 0;
  const unsubscribe = second.subscribe(() => {
    updates++;
  });
  first.write("/scratch/shared.txt", "hello");
  second.refresh();
  assert.equal(second.read("/scratch/shared.txt"), "hello");
  first.reset();
  second.refresh();
  assert.equal(second.read("/scratch/shared.txt"), undefined);
  assert.equal(updates, 2);
  unsubscribe();
});

test("terminal Easter eggs offer discoverable text without filesystem side effects", () => {
  const workspace = createVirtualFileSystem(bundle);
  const session = createTerminalSession(bundle, workspace);
  assert.match(session.run("help").output, /might respond to a beep/);
  assert.match(session.run("beep").output, /motherboard/);
  assert.match(session.run("brew").output, /Simulated coffee/);
  assert.match(session.run("stars").output, /desktop sky/);
  assert.deepEqual(workspace.list("/scratch"), []);
});

test("terminal help groups command usage and the ASCII tree marks the last branch", () => {
  const session = createTerminalSession({});
  assert.match(
    session.run("help").output,
    /\[ Browse \][\s\S]*tree \[-a\] \[directory\]/
  );
  assert.match(
    session.run("help").output,
    /\[ Scratch files \][\s\S]*Bundled files are read-only/
  );
  session.run("mkdir /scratch/docs");
  session.run("touch /scratch/docs/first.md");
  session.run("touch /scratch/docs/last.md");
  session.run("touch /scratch/top.txt");
  assert.equal(
    session.run("tree /scratch").output,
    ["/scratch", "|-- docs/", "|   |-- first.md", "|   `-- last.md", "`-- top.txt"].join(
      "\n"
    )
  );
});

test("hidden Easter egg files are discoverable without changing the shared explorer", () => {
  const files = { ...bundle, ...secretWorkspaceFiles };
  const fs = createVirtualFileSystem(files);
  const session = createTerminalSession(files, fs);
  assert.doesNotMatch(session.run("ls").output, /\.archive|\.system/);
  assert.doesNotMatch(session.run("tree /").output, /\.archive|\.system/);
  assert.match(session.run("ls -a").output, /\.archive\/[\s\S]*\.system\//);
  assert.match(session.run("ls / -a").output, /\.system\//);
  assert.match(session.run("tree -a /").output, /unknown-signal\.txt/);
  assert.equal(session.complete("cd .s"), "cd .system/");
  assert.equal(session.run("cd /.system").output, "");
  assert.match(session.run("cat field-notes.txt").output, /five/);
  assert.ok(
    fs.list("/").some(({ path, type }) => path === "/.system" && type === "directory")
  );
  assert.equal(
    fs.read("/.archive/unknown-signal.txt"),
    secretWorkspaceFiles["/.archive/unknown-signal.txt"]
  );
  assert.match(session.run("write field-notes.txt changed").output, /read-only/);
  assert.match(session.run("rm /.archive/dev-jokes.txt").output, /read-only/);
  assert.match(session.run("mv /.archive /scratch/archive").output, /read-only/);
  assert.equal(session.run("write /scratch/notes.txt mine").output, "");
  assert.equal(session.run("cat /scratch/notes.txt").output, "mine");
});
