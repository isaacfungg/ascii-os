import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createFrequencyBands,
  quietSpectrum,
  renderSpectrum
} from "../src/music/spectrum.js";

test("the ASCII spectrum maps frequency bins to a fixed display and renders silence", () => {
  const bands = createFrequencyBands(48000, 2048);
  assert.equal(bands.length, 18);
  assert.ok(
    bands.every(
      ({ start, end }, index) =>
        start >= 0 &&
        end > start &&
        end <= 1024 &&
        (index === 0 || start >= bands[index - 1].start)
    )
  );
  assert.equal(renderSpectrum(new Uint8Array(1024), bands), quietSpectrum);
});

test("bass and treble light different columns", () => {
  const bands = createFrequencyBands(48000, 2048);
  const bass = new Uint8Array(1024);
  const treble = new Uint8Array(1024);
  bass.fill(255, bands[0].start, bands[0].end);
  treble.fill(255, bands[17].start, bands[17].end);
  const low = renderSpectrum(bass, bands).split("\n");
  const high = renderSpectrum(treble, bands).split("\n");
  assert.ok(low[0].startsWith("=="));
  assert.ok(high[0].endsWith("=="));
  assert.ok(low.every((line) => line.length === 53));
  assert.notDeepEqual(low, high);
});
