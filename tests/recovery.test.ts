import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ShellRecovery } from "../src/shell/ShellRecovery.js";

test("shell failure replaces the broken desktop with an explicit reload action", () => {
  const boundary = new ShellRecovery({ children: "desktop contents" });
  assert.equal(boundary.render(), "desktop contents");

  boundary.state = ShellRecovery.getDerivedStateFromError();
  // Rendering with no browser globals also guards against reloading during render.
  const screen = renderToStaticMarkup(boundary.render());
  assert.doesNotMatch(screen, /desktop contents/);
  assert.match(screen, /role="alert"/);
  assert.match(screen, /unsaved work/);
  assert.match(screen, /<button[^>]*>Reload Desktop<\/button>/);
});
