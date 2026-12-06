import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { getApplication, searchApplications } from "../src/apps/registry.js";
import { portfolio } from "../src/portfolio/content.js";

test("portfolio apps launch as windows and are discoverable through Spotlight", () => {
  for (const [id, query] of [
    ["about", "biography"],
    ["projects", "software projects"],
    ["experience", "career"],
    ["resume", "cv"]
  ]) {
    const app = getApplication(id);
    assert.equal(app?.kind, "window");
    assert.equal(app?.pinned, true);
    assert.ok(searchApplications(query).some((result) => result.id === id));
  }

  const about = getApplication("about");
  assert.ok(about?.kind === "window" && about.startup);
});

test("missing personal information is explicit and the resume assets are bundled", () => {
  assert.equal(portfolio.profile.name, null);
  assert.equal(portfolio.profile.introduction, null);
  assert.equal(portfolio.experience.length, 0);
  assert.equal(portfolio.resume.placeholder, true);
  assert.equal(
    readFileSync(`public/${portfolio.resume.pdf}`).subarray(0, 5).toString(),
    "%PDF-"
  );
  assert.deepEqual(
    readFileSync(`public/${portfolio.resume.preview}`).subarray(1, 4),
    Buffer.from("PNG")
  );
});

test("project screenshot data points to the bundled desktop capture", () => {
  const screenshot = portfolio.projects.find(({ id }) => id === "ascii-os")?.screenshot;
  assert.ok(screenshot?.kind === "image");
  assert.deepEqual(
    readFileSync(`public/${screenshot.src}`).subarray(0, 3),
    Buffer.from([255, 216, 255])
  );
  assert.ok(
    portfolio.projects.some(({ screenshot }) => screenshot.kind === "placeholder")
  );
});
