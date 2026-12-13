import { expect, test, type Locator, type Page } from "@playwright/test";

const app = (page: Page, id: string) => page.locator(`[data-app-id="${id}"]`);
const dock = (page: Page, id: string) => page.locator(`#dock-${id}`);
const button = (target: Page | Locator, name: string | RegExp) =>
  target.getByRole("button", { name, exact: typeof name === "string" });

async function login(page: Page, touch = false) {
  await page.goto("/");
  await expect(page.getByLabel("Password")).toHaveValue("");
  if (touch) await button(page, /Sign In/).tap();
  else await page.getByLabel("Password").press("Enter");
  await expect(app(page, "about")).toBeVisible();
}

async function command(page: Page, input: string) {
  const prompt = page.getByRole("textbox", { name: "Terminal command" });
  await prompt.fill(input);
  await prompt.press("Enter");
  return page.locator(".terminal-row").filter({ hasText: input }).last();
}

async function drag(page: Page, handle: Locator, dx: number, dy: number, inset = false) {
  const box = await handle.boundingBox();
  if (!box) throw new Error("Drag handle is not visible");
  const x = box.x + box.width * (inset ? 0.15 : 0.5);
  const y = box.y + box.height * (inset ? 0.15 : 0.5);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}

test("login, search launch and scaled window geometry", async ({ page }) => {
  await login(page);
  await button(page, "Search apps").click();
  const search = page.getByRole("combobox", { name: "Spotlight Search" });
  await search.fill("Projects");
  await search.press("Enter");
  await expect(app(page, "projects")).toBeVisible();
  await button(app(page, "projects"), "Close window").click();

  const about = app(page, "about");
  const initial = (await about.boundingBox())!;
  await drag(page, about.locator(".window-bar"), 75, 50);
  await expect
    .poll(async () => (await about.boundingBox())!.x)
    .toBeGreaterThan(initial.x + 50);
  await drag(page, about.locator('[style*="cursor: se-resize"]'), 65, 40, true);
  await expect
    .poll(async () => (await about.boundingBox())!.width)
    .toBeGreaterThan(initial.width + 35);

  await button(page, "Settings").click();
  const scale = page.getByLabel("UI Scale (desktop)");
  for (const value of ["75", "100", "125", "55"]) {
    await scale.selectOption(value);
    await expect(page.locator(".os-desktop")).toHaveCSS(
      "zoom",
      String(Number(value) / 100)
    );
    const title = (await about.locator(".window-bar").boundingBox())!;
    expect(title.y).toBeGreaterThanOrEqual(0);
    expect(title.y + title.height).toBeLessThanOrEqual(900);
  }
});

test("Terminal and IDE share durable edits", async ({ page }) => {
  await login(page);
  await dock(page, "terminal").click();
  await expect(await command(page, "touch /scratch/smoke.txt")).toContainText("[done]");
  await dock(page, "vscode").click();
  await page.locator(".ide-tree-row").filter({ hasText: "smoke.txt" }).click();
  await page.locator(".monaco-editor .view-lines").first().click();
  await page.keyboard.type("saved from the IDE");
  await expect(page.locator(".ide-dirty")).toBeVisible();
  await button(app(page, "vscode"), "Save").click();
  await expect(page.locator(".ide-dirty")).toHaveCount(0);
  await login(page);
  await dock(page, "terminal").click();
  await expect(await command(page, "cat /scratch/smoke.txt")).toContainText(
    "saved from the IDE"
  );
});

test("Neko can be petted, roam, and return", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("ascii-os:animation:v1:/", "subtle")
  );
  await login(page);
  await dock(page, "neko").click();
  await button(page, "Pet Neko").click();
  await button(page, "Open expansion").click();
  await button(page, /\bRoam\b/).click();
  const sprite = page.locator("#neko-roaming");
  await expect(sprite).toBeVisible();
  const start = (await sprite.boundingBox())!;
  await expect
    .poll(async () => {
      const next = (await sprite.boundingBox())!;
      return Math.hypot(next.x - start.x, next.y - start.y);
    })
    .toBeGreaterThan(8);
  await button(page, "Settings").click();
  const scale = page.getByLabel("UI Scale (desktop)");
  await scale.focus();
  await scale.selectOption("75");
  await expect(page.locator(".os-desktop")).toHaveCSS("zoom", "0.75");
  await expect(scale).toBeFocused();
  await expect(sprite).toBeVisible();
  await button(page, "Settings").click();
  await button(page, /\bRecall\b/).click();
  await expect(sprite).toHaveCount(0);
  await expect(button(page, "Pet Neko")).toBeVisible();
});

test("maximized windows pause the wallpaper until restored", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() =>
    localStorage.setItem("ascii-os:animation:v1:/", "subtle")
  );
  await login(page);
  const wallpaper = page.locator(".os-wallpaper");
  const planet = wallpaper.locator(".os-wallpaper-planet");
  const about = app(page, "about");
  await button(about, "Maximize window").click();
  await expect(wallpaper).toHaveAttribute("data-occluded", "true");
  const frozen = await planet.textContent();
  await button(about, "Restore window").click();
  await expect(wallpaper).toHaveAttribute("data-occluded", "false");
  await expect.poll(() => planet.textContent()).not.toBe(frozen);
});

test("Arcade starts, pauses, restarts and exits", async ({ page }) => {
  await login(page);
  await dock(page, "arcade").click();
  const arcade = app(page, "arcade");
  await button(arcade, /\bPlay\b/).click();
  const screen = arcade.getByRole("region", { name: /Game screen/ });
  await expect(screen).toBeFocused();
  await screen.press("ArrowLeft");
  await screen.press("p");
  await expect(arcade.getByRole("status")).toHaveText("Paused");
  await button(arcade, /Restart/).click();
  await expect(screen).toBeFocused();
  await screen.press("Escape");
  await expect(button(arcade, /\bPlay\b/)).toBeVisible();
});

test.describe("mobile touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("tap a launcher and restart through the planet shortcut", async ({ page }) => {
    await login(page, true);
    await expect(page.locator(".os-desktop")).toHaveCSS("zoom", "1");
    await dock(page, "neko").tap();
    await expect(button(page, "Pet Neko")).toBeVisible();
    await dock(page, "neko").tap();
    await expect(button(page, "Pet Neko")).toBeHidden();

    const system = button(page, "ASCII OS system menu");
    const inspect = button(page, "Inspect planet");
    for (let tap = 0; tap < 5; tap++) {
      if (!(await inspect.isVisible())) await system.tap();
      await inspect.tap();
    }
    const encounter = page.locator(".black-hole-event");
    await expect(encounter).toBeVisible();
    await expect(encounter).toHaveCount(0);
    await expect(app(page, "about")).toBeVisible();
    await expect(page.getByLabel("Password")).toHaveCount(0);
  });
});
