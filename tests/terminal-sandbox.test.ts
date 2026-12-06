import assert from "node:assert/strict";
import { test } from "node:test";
import { createTerminalSession } from "../src/terminal/session.js";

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
