import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAnimationMode } from "../src/shell/animation-mode.js";
import { readVisualPreferences } from "../src/shell/visual-preferences.js";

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

test("visual settings retain approved defaults for existing users and invalid storage", () => {
  const defaults = {
    scanlines: true,
    glitches: true,
    desktopEffects: true,
    wallpaper: "orbit"
  };
  assert.deepEqual(readVisualPreferences(null), defaults);
  assert.deepEqual(readVisualPreferences("invalid JSON"), defaults);
  assert.deepEqual(
    readVisualPreferences('{"scanlines":"false","wallpaper":"unknown"}'),
    defaults
  );
});

test("visual settings restore stored properties independently", () => {
  assert.deepEqual(readVisualPreferences('{"scanlines":false,"wallpaper":"stars"}'), {
    scanlines: false,
    glitches: true,
    desktopEffects: true,
    wallpaper: "stars"
  });
  assert.deepEqual(
    readVisualPreferences('{"glitches":false,"desktopEffects":false,"showPet":true}'),
    {
      scanlines: true,
      glitches: false,
      desktopEffects: false,
      wallpaper: "orbit"
    }
  );
});
