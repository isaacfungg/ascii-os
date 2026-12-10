import { pixelIconPaths } from "../src/apps/pixel-icons.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "zustand/vanilla";
import {
  applications,
  dockApplications,
  getApplication,
  launchpadApplications,
  launchpadSearchApplications,
  searchApplications
} from "../src/apps/registry.js";
import { createVirtualFileSystem } from "../src/filesystem/virtual.js";
import { createTerminalSession } from "../src/terminal/session.js";
import { createApplicationLauncher } from "../src/apps/launcher.js";
import { nextLauncherIndex, nextSearchIndex } from "../src/apps/search-navigation.js";
import { createWindowSlice, type WindowSlice } from "../src/stores/slices/windows.js";

test("one registry preserves the dock order and the portfolio gallery", () => {
  assert.equal(new Set(applications.map((app) => app.id)).size, applications.length);
  assert.ok(applications.every((app) => pixelIconPaths[app.icon].length > 0));
  assert.deepEqual(
    dockApplications.map((app) => app.id),
    ["launchpad", "about", "safari", "vscode", "terminal", "music", "arcade"]
  );
  assert.deepEqual(
    launchpadApplications.map((app) => app.id),
    ["about", "projects", "experience", "skills", "contact", "github"]
  );
  for (const id of ["github", "experience", "projects"]) {
    assert.equal(searchApplications(id)[0]?.id, id);
    assert.equal(searchApplications(id, launchpadSearchApplications)[0]?.id, id);
  }
  for (const id of ["bear", "typora", "resume"]) {
    assert.equal(getApplication(id), undefined);
    assert.deepEqual(searchApplications(id), []);
    assert.deepEqual(searchApplications(id, launchpadSearchApplications), []);
  }
  assert.equal(getApplication("facetime"), undefined);
  assert.equal(getApplication("missing"), undefined);
});

test("search matches titles, IDs, and individual keywords regardless of case", () => {
  assert.equal(searchApplications("  COMMAND LINE  ")[0]?.id, "terminal");
  assert.deepEqual(searchApplications("cv"), []);
  assert.equal(searchApplications("diagnostics")[0]?.id, "skills");
  assert.equal(searchApplications("communication")[0]?.id, "contact");
  assert.equal(searchApplications("spectrum")[0]?.id, "music");
  assert.equal(searchApplications("high scores")[0]?.id, "arcade");
  assert.equal(searchApplications("career", launchpadApplications)[0]?.id, "experience");
  assert.deepEqual(searchApplications("terminal", launchpadApplications), []);
  assert.deepEqual(searchApplications("no matching app"), []);
});

test("keyboard selection is bounded by the current results", () => {
  assert.equal(nextSearchIndex(0, "ArrowUp", 2), 0);
  assert.equal(nextSearchIndex(0, "ArrowDown", 2), 1);
  assert.equal(nextSearchIndex(1, "ArrowDown", 2), 1);
  assert.equal(nextSearchIndex(1, "ArrowUp", 2), 0);
  assert.equal(nextSearchIndex(2, "ArrowDown", 1), 0);
  assert.equal(nextSearchIndex(0, "ArrowDown", 0), 0);
});

test("launcher arrow navigation follows desktop and compact grid columns", () => {
  assert.equal(nextLauncherIndex(1, "ArrowDown", 6, 4), 5);
  assert.equal(nextLauncherIndex(3, "ArrowDown", 6, 4), 5);
  assert.equal(nextLauncherIndex(5, "ArrowDown", 6, 4), 5);
  assert.equal(nextLauncherIndex(1, "ArrowDown", 6, 2), 3);
  assert.equal(nextLauncherIndex(3, "ArrowUp", 6, 2), 1);
  assert.equal(nextLauncherIndex(1, "ArrowUp", 6, 2), -1);
  assert.equal(nextLauncherIndex(2, "ArrowLeft", 6, 2), 1);
  assert.equal(nextLauncherIndex(5, "ArrowRight", 6, 2), 5);
});

test("launch dispatches windows, shell actions, and external links by ID", () => {
  const calls: string[] = [];
  const launch = createApplicationLauncher({
    openWindow: (app) => {
      calls.push(`window:${app.id}`);
      return "window-1";
    },
    runShellAction: (action, mode) => calls.push(`shell:${action}:${mode}`),
    openExternal: (href) => calls.push(`external:${href}`)
  });

  assert.deepEqual(launch("terminal"), { kind: "window", windowId: "window-1" });
  assert.deepEqual(launch("launchpad", "toggle"), { kind: "shell" });
  assert.deepEqual(launch("launchpad"), { kind: "shell" });
  assert.deepEqual(launch("github"), { kind: "external" });
  assert.deepEqual(launch("missing"), { kind: "unknown" });
  assert.deepEqual(launch("bear"), { kind: "unknown" });
  assert.deepEqual(launch("typora"), { kind: "unknown" });
  assert.deepEqual(launch("resume"), { kind: "unknown" });

  const terminal = createTerminalSession({}, createVirtualFileSystem({}), {
    ids: applications.filter((app) => app.kind === "window").map(({ id }) => id),
    open: (id) => launch(id).kind === "window"
  });
  assert.match(terminal.run("open resume").output, /Unknown window app/);
  assert.equal(terminal.complete("open res"), "open res");
  assert.deepEqual(calls, [
    "window:terminal",
    "shell:launchpad:toggle",
    "shell:launchpad:open",
    "external:https://github.com/isaacfungg/ascii-os"
  ]);
});

test("launch focuses or restores an unpinned window without changing its geometry", () => {
  const app = getApplication("terminal");
  assert.ok(app?.kind === "window");
  const unpinned = { ...app, pinned: false };
  const store = createStore<WindowSlice>()(createWindowSlice);
  const bounds = { x: 30, y: 50, width: 640, height: 400 };
  const launch = createApplicationLauncher(
    {
      openWindow: (entry) => store.getState().openWindow({ appId: entry.id, bounds }),
      runShellAction: () => assert.fail("unexpected shell action"),
      openExternal: () => assert.fail("unexpected external link")
    },
    (id) => (id === unpinned.id ? unpinned : undefined)
  );

  const result = launch(unpinned.id);
  assert.ok(result.kind === "window");
  const id = result.windowId;
  store.getState().minimizeWindow(id);
  assert.deepEqual(launch(unpinned.id), result);
  assert.equal(store.getState().activeWindowId, id);
  assert.equal(store.getState().windows[id].mode, "normal");
  assert.deepEqual(store.getState().windows[id].bounds, bounds);
});
