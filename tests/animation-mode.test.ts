import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAnimationMode } from "../src/shell/animation-mode.js";

test("animation preference defaults to full and accepts only declared modes", () => {
  assert.equal(resolveAnimationMode(null, false), "full");
  assert.equal(resolveAnimationMode("unknown", false), "full");
  assert.equal(resolveAnimationMode("off", false), "off");
  assert.equal(resolveAnimationMode("subtle", false), "subtle");
});

test("reduced motion overrides any stored animation preference", () => {
  assert.equal(resolveAnimationMode("full", true), "off");
  assert.equal(resolveAnimationMode("subtle", true), "off");
  assert.equal(resolveAnimationMode(null, true), "off");
});
