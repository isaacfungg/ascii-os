import { appBarHeight } from "../utils/constants.js";

interface ApplicationMetadata {
  id: string;
  title: string;
  icon: string;
  keywords: readonly string[];
  pinned?: boolean;
}

export interface WindowApplication extends ApplicationMetadata {
  kind: "window";
  startup?: boolean;
  defaults: {
    width: number;
    height: number;
    minWidth?: number;
    minHeight?: number;
    offsetX?: number;
    offsetY?: number;
  };
  capabilities?: {
    aspectRatio: number;
  };
}

export interface ShellApplication extends ApplicationMetadata {
  kind: "shell";
  action: "launchpad";
}

export interface ExternalApplication extends ApplicationMetadata {
  kind: "external";
  href: string;
  group: "application" | "portfolio";
}

type ApplicationDefinition = WindowApplication | ShellApplication | ExternalApplication;

const definitions = [
  {
    id: "launchpad",
    kind: "shell",
    title: "Launchpad",
    icon: "img/icons/launchpad.png",
    keywords: ["launcher", "gallery"],
    pinned: true,
    action: "launchpad"
  },
  {
    id: "bear",
    kind: "window",
    title: "Bear",
    icon: "img/icons/bear.png",
    keywords: ["about", "projects", "notes"],
    pinned: true,
    startup: true,
    defaults: { width: 860, height: 500, offsetY: -40 }
  },
  {
    id: "typora",
    kind: "window",
    title: "Typora",
    icon: "img/icons/typora.png",
    keywords: ["markdown", "editor"],
    pinned: true,
    defaults: { width: 600, height: 580, offsetY: -20 }
  },
  {
    id: "safari",
    kind: "window",
    title: "Safari",
    icon: "img/icons/safari.png",
    keywords: ["web", "browser", "bookmarks"],
    pinned: true,
    defaults: { width: 1024, height: 400, minWidth: 375, minHeight: 200, offsetX: -20 }
  },
  {
    id: "vscode",
    kind: "window",
    title: "VSCode",
    icon: "img/icons/vscode.png",
    keywords: ["code", "ide", "visual studio code"],
    pinned: true,
    defaults: { width: 900, height: 600, offsetX: 80, offsetY: -30 }
  },
  {
    id: "facetime",
    kind: "window",
    title: "FaceTime",
    icon: "img/icons/facetime.png",
    keywords: ["camera", "webcam", "photos"],
    pinned: true,
    defaults: {
      width: 500 * 1.7,
      height: 500 + appBarHeight,
      minWidth: 350 * 1.7,
      minHeight: 350 + appBarHeight,
      offsetX: -80,
      offsetY: 20
    },
    capabilities: { aspectRatio: 1.7 }
  },
  {
    id: "terminal",
    kind: "window",
    title: "Terminal",
    icon: "img/icons/terminal.png",
    keywords: ["shell", "console", "command line"],
    pinned: true,
    defaults: { width: 640, height: 400 }
  },
  {
    id: "github",
    kind: "external",
    title: "Github",
    icon: "img/icons/github.png",
    keywords: ["source", "repository"],
    pinned: true,
    group: "application",
    href: "https://github.com/Renovamen/playground-macos"
  },
  {
    id: "flint",
    kind: "external",
    title: "Flint",
    icon: "img/icons/launchpad/flint.png",
    keywords: ["deep learning"],
    group: "portfolio",
    href: "https://github.com/Renovamen/flint"
  },
  {
    id: "oh-my-cv",
    kind: "external",
    title: "Oh, My CV!",
    icon: "https://ohmycv.app/pwa-512x512.png",
    keywords: ["curriculum vitae", "markdown"],
    group: "portfolio",
    href: "https://ohmycv.app"
  },
  {
    id: "oh-vue-icons",
    kind: "external",
    title: "Oh, Vue Icons!",
    icon: "img/icons/launchpad/oh-vue-icons.png",
    keywords: ["vue", "icons"],
    group: "portfolio",
    href: "https://oh-vue-icons.js.org"
  },
  {
    id: "gungnir",
    kind: "external",
    title: "Gungnir",
    icon: "img/icons/launchpad/gungnir.png",
    keywords: ["vuepress", "theme"],
    group: "portfolio",
    href: "https://vuepress-theme-gungnir.vercel.app/"
  },
  {
    id: "what-if",
    kind: "external",
    title: "My Notebook",
    icon: "img/icons/launchpad/notebook.png",
    keywords: ["blog", "notes"],
    group: "portfolio",
    href: "https://note.zxh.io"
  },
  {
    id: "cube",
    kind: "external",
    title: "Cube Solver",
    icon: "img/icons/launchpad/cube.png",
    keywords: ["rubik", "puzzle"],
    group: "portfolio",
    href: "https://cube.zxh.io/"
  },
  {
    id: "resume",
    kind: "external",
    title: "Résumé",
    icon: "img/icons/launchpad/resume.png",
    keywords: ["cv", "career"],
    group: "portfolio",
    href: "https://resume.zxh.io/"
  },
  {
    id: "zelda",
    kind: "external",
    title: "Webpage for Zelda",
    icon: "img/icons/launchpad/zelda.png",
    keywords: ["game"],
    group: "portfolio",
    href: "https://zelda.zxh.io/"
  },
  {
    id: "fishmail",
    kind: "external",
    title: "Fishmail",
    icon: "img/icons/launchpad/fishmail.png",
    keywords: ["mail", "gmail"],
    group: "portfolio",
    href: "https://fishmail.vercel.app/"
  }
] as const satisfies readonly ApplicationDefinition[];

export type WindowApplicationId = Extract<
  (typeof definitions)[number],
  { kind: "window" }
>["id"];

export type Application =
  | (WindowApplication & { id: WindowApplicationId })
  | ShellApplication
  | ExternalApplication;

export const applications: readonly Application[] = definitions;
const byId = new Map(applications.map((app) => [app.id, app]));

export const getApplication = (id: string): Application | undefined => byId.get(id);
export const isPortfolioApplication = (
  app: Application
): app is ExternalApplication & { group: "portfolio" } =>
  app.kind === "external" && app.group === "portfolio";

export const dockApplications = applications.filter((app) => app.pinned);
export const launchpadApplications = applications.filter(isPortfolioApplication);
export const launchpadSearchApplications = applications.filter(
  (app) => app.kind === "window" || isPortfolioApplication(app)
);

export function searchApplications(
  query: string,
  entries: readonly Application[] = applications
): Application[] {
  const text = query.trim().toLowerCase();

  return entries.filter(
    ({ title, id, keywords }) =>
      title.toLowerCase().includes(text) ||
      id.toLowerCase().includes(text) ||
      keywords.some((keyword) => keyword.toLowerCase().includes(text))
  );
}
