import { viewportToDesktop } from "../src/shell/desktop-scale.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveAnimationMode,
  resolveInteractionMotion
} from "../src/shell/animation-mode.js";
import { readVisualPreferences } from "../src/shell/visual-preferences.js";

test("animation preference defaults to full and accepts only declared modes", () => {
  assert.equal(resolveAnimationMode(null, false), "full");
  assert.equal(resolveAnimationMode("unknown", false), "full");
  assert.equal(resolveAnimationMode("off", false), "off");
  assert.equal(resolveAnimationMode("subtle", false), "subtle");
});

test("device reduced motion still takes precedence for ambient animation", () => {
  assert.equal(resolveAnimationMode("full", true), "off");
  assert.equal(resolveAnimationMode("subtle", true), "off");
  assert.equal(resolveAnimationMode(null, true), "off");
});

test("interactive motion follows the device unless the visitor selects a mode", () => {
  assert.equal(resolveInteractionMotion("system", true), "off");
  assert.equal(resolveInteractionMotion("system", false), "full");
  assert.equal(resolveInteractionMotion("full", true), "full");
  assert.equal(resolveInteractionMotion("subtle", true), "subtle");
  assert.equal(resolveInteractionMotion("off", false), "off");
});

test("visual settings retain approved defaults for existing users and invalid storage", () => {
  const defaults = {
    uiScale: 55,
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
    uiScale: 55,
    scanlines: false,
    glitches: true,
    desktopEffects: true,
    wallpaper: "stars"
  });
  assert.deepEqual(
    readVisualPreferences('{"glitches":false,"desktopEffects":false,"showPet":true}'),
    {
      uiScale: 55,
      scanlines: true,
      glitches: false,
      desktopEffects: false,
      wallpaper: "orbit"
    }
  );
});

test("only supported UI scale selections are restored from storage", () => {
  for (const uiScale of [55, 75, 100, 125]) {
    assert.equal(readVisualPreferences(JSON.stringify({ uiScale })).uiScale, uiScale);
  }
  assert.equal(readVisualPreferences('{"uiScale": 60}').uiScale, 55);
});

test("viewport coordinates map back to desktop CSS pixels at each scale", () => {
  for (const scale of [0.55, 0.75, 1, 1.25]) {
    const origin = { left: 12, top: 10 };
    const point = viewportToDesktop(
      { x: origin.left + 100 * scale, y: origin.top + 200 * scale },
      origin,
      scale
    );
    assert.ok(Math.abs(point.x - 100) < 1e-9);
    assert.ok(Math.abs(point.y - 200) < 1e-9);
  }
});
