import { projectArtwork } from "../src/portfolio/project-artwork.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { getApplication, searchApplications } from "../src/apps/registry.js";
import { formatPortfolioProjects, portfolio } from "../src/portfolio/content.js";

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

test("the About profile is populated and the résumé placeholder assets are bundled", () => {
  assert.equal(portfolio.profile.name, "Isaac Fung");
  assert.match(portfolio.profile.education, /University of British Columbia/);
  assert.ok(portfolio.profile.introduction.length > 0);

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

test("featured projects lead the catalog and their screenshots are bundled", () => {
  const featured = portfolio.projects.slice(0, 3);
  assert.deepEqual(
    featured.map(({ id }) => id),
    ["cubingcoach", "nutrisnap", "control-flow-visualizer"]
  );
  for (const project of featured) {
    assert.ok(project.screenshots.length > 0);
    for (const { src } of project.screenshots) {
      assert.equal(readFileSync(`public/${src}`).subarray(8, 12).toString(), "WEBP");
    }
  }

  const desktop = portfolio.projects.find(({ id }) => id === "ascii-os")?.screenshots[0];
  assert.ok(desktop);
  assert.deepEqual(
    readFileSync(`public/${desktop.src}`).subarray(0, 3),
    Buffer.from([255, 216, 255])
  );
  const affinidock = portfolio.projects.find(({ id }) => id === "affinidock");
  assert.ok(affinidock?.screenshots[0]);
  assert.equal(
    readFileSync(`public/${affinidock.screenshots[0].src}`).subarray(8, 12).toString(),
    "WEBP"
  );
  assert.equal(portfolio.projects.length, 7);
});

test("the bundled project listing includes every project's public details", () => {
  const listing = formatPortfolioProjects();
  for (const {
    title,
    summary,
    technologies,
    highlights,
    details
  } of portfolio.projects) {
    for (const item of [
      title,
      summary,
      technologies.join(", "),
      ...(highlights ?? []),
      ...details
    ]) {
      assert.ok(listing.includes(item), `Missing detail for ${title}`);
    }
  }
});

test("experience lists the three résumé roles from newest to oldest", () => {
  assert.deepEqual(
    portfolio.experience.map(({ organization, period }) => [organization, period]),
    [
      ["BC Children’s Hospital Research Institute", "Sep 2024 – Dec 2024"],
      ["University of British Columbia", "May 2024 – Aug 2024"],
      ["Stay Fresh", "Sep 2023 – Apr 2024"]
    ]
  );
});

test("every project has distinct locally bundled ASCII artwork", () => {
  const illustrations = portfolio.projects.map(({ id }) => projectArtwork[id]);
  assert.ok(illustrations.every((art) => art && art.split("\n").length >= 7));
  assert.equal(new Set(illustrations).size, portfolio.projects.length);
});
