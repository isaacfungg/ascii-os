import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "zustand/vanilla";
import {
  createWindowSlice,
  getWindowBounds,
  type WindowSlice
} from "../src/stores/slices/windows.js";

import { appBarHeight } from "../src/utils/constants.js";

const workspace = { width: 1280, height: 720, top: 32, bottom: 65 };
const bounds = { x: 320, y: 151, width: 640, height: 400 };

function setup() {
  const store = createStore<WindowSlice>()(createWindowSlice);
  store.getState().setWindowWorkspace(workspace);
  const open = (appId: string, aspectRatio?: number) =>
    store.getState().openWindow({ appId, bounds, aspectRatio });
  return { state: store.getState, open };
}

test("opening an app reuses its window and focuses it", () => {
  const { state, open } = setup();
  const first = open("terminal");
  const second = open("vscode");
  assert.notEqual(first, "terminal");
  assert.notEqual(first, second);
  assert.equal(open("terminal"), first);
  assert.deepEqual(state().windowOrder, [second, first]);
  assert.equal(state().activeWindowId, first);
  state().closeWindow(first);
  assert.notEqual(open("terminal"), first);
});

test("minimize and restore preserve bounds and immutably transfer focus", () => {
  const { state, open } = setup();
  const first = open("terminal");
  const second = open("vscode");
  const third = open("projects");
  state().minimizeWindow(second);
  assert.equal(state().activeWindowId, third);
  const previous = state();
  state().minimizeWindow(third);
  assert.equal(state().activeWindowId, first);
  assert.equal(previous.windows[third].mode, "normal");
  assert.equal(state().windows[third].bounds, previous.windows[third].bounds);
  state().focusWindow(third);
  assert.equal(state().activeWindowId, first);
  state().restoreWindow(third);
  assert.deepEqual(state().windows[third].bounds, bounds);
  assert.equal(state().activeWindowId, third);
  state().closeWindow(third);
  assert.equal(state().activeWindowId, first);
  state().closeWindow(first);
  assert.equal(state().activeWindowId, null);
  assert.equal(open("vscode"), second);
  assert.equal(state().windows[second].mode, "normal");
});

test("move, resize, maximize and restore preserve normal geometry", () => {
  const { state, open } = setup();
  const id = open("terminal");
  state().moveWindow(id, { x: 80, y: 100 });
  state().resizeWindow(id, { x: 60, y: 80, width: 750, height: 450 });
  const normal = state().windows[id].bounds;
  assert.deepEqual(normal, { x: 60, y: 80, width: 750, height: 450 });
  state().maximizeWindow(id);
  assert.equal(state().windows[id].mode, "maximized");
  state().moveWindow(id, { x: 1, y: 1 });
  state().resizeWindow(id, bounds);
  assert.deepEqual(getWindowBounds(state().windows[id], workspace), {
    x: 0,
    y: 0,
    width: 1280,
    height: 720
  });
  state().restoreWindow(id);
  assert.equal(state().windows[id].bounds, normal);
  assert.equal(state().windows[id].mode, "normal");
});

test("viewport changes fit visible and minimized windows without erasing normal bounds", () => {
  const { state, open } = setup();
  const id = open("terminal");
  state().moveWindow(id, { x: 600, y: 220 });
  const normal = state().windows[id].bounds;
  state().minimizeWindow(id);
  const narrow = { ...workspace, width: 390, height: 320 };
  state().setWindowWorkspace(narrow);
  state().restoreWindow(id);
  assert.deepEqual(getWindowBounds(state().windows[id], state().windowWorkspace), {
    x: 0,
    y: 32,
    width: 390,
    height: 288
  });
  state().maximizeWindow(id);
  assert.equal(getWindowBounds(state().windows[id], narrow).height, 320);
  state().setWindowWorkspace(workspace);
  state().restoreWindow(id);
  assert.deepEqual(getWindowBounds(state().windows[id], state().windowWorkspace), normal);
});

test("fixed-aspect windows fit small viewports and cannot maximize", () => {
  const { state, open } = setup();
  const id = open("about", 1.7);
  state().maximizeWindow(id);
  assert.equal(state().windows[id].mode, "normal");
  const fitted = getWindowBounds(state().windows[id], { ...workspace, width: 320 });
  assert.equal(fitted.width, 320);
  assert.ok(Math.abs(fitted.width / (fitted.height - appBarHeight) - 1.7) < 0.0001);
});

test("session reset discards all windows while keeping the current workspace", () => {
  const { state, open } = setup();
  const id = open("vscode");
  state().resetWindows();
  assert.deepEqual(state().windows, {});
  assert.deepEqual(state().windowOrder, []);
  assert.equal(state().activeWindowId, null);
  assert.deepEqual(state().windowWorkspace, workspace);
  assert.notEqual(open("vscode"), id);
});

test("even a very short viewport keeps the title bar within its bounds", () => {
  const { state, open } = setup();
  const id = open("terminal");
  const short = { ...workspace, width: 180, height: 45 };
  const fitted = getWindowBounds(state().windows[id], short);
  assert.ok(fitted.y >= 0);
  assert.equal(fitted.height, appBarHeight);
  assert.ok(fitted.y + fitted.height <= short.height);
});

test("window bodies can extend behind the dock to the viewport bottom", () => {
  const { state, open } = setup();
  const id = open("terminal");
  state().moveWindow(id, { x: 400, y: 900 });
  const fitted = getWindowBounds(state().windows[id], workspace);
  assert.equal(fitted.y + fitted.height, workspace.height);
  assert.ok(fitted.y + appBarHeight <= workspace.height - workspace.bottom);
});

test("a shallow window stops before its title bar can slip behind the dock", () => {
  const { state, open } = setup();
  const id = open("terminal");
  state().resizeWindow(id, { x: 400, y: 900, width: 350, height: 60 });
  const fitted = getWindowBounds(state().windows[id], workspace);
  assert.equal(fitted.y + appBarHeight, workspace.height - workspace.bottom);
  assert.ok(fitted.y + fitted.height > workspace.height - workspace.bottom);
});
