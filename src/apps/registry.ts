import { applicationFeatures } from "./feature-flags.js";
import type { PixelIconName } from "./pixel-icons.js";
import { projectRepository } from "../portfolio/content.js";

interface ApplicationMetadata {
  id: string;
  title: string;
  icon: PixelIconName;
  keywords: readonly string[];
  pinned?: boolean;
}

export interface WindowApplication extends ApplicationMetadata {
  kind: "window";
  startup?: boolean;
  portfolio?: boolean;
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
    icon: "grid",
    keywords: ["launcher", "gallery"],
    pinned: true,
    action: "launchpad"
  },
  {
    id: "about",
    kind: "window",
    title: "About",
    icon: "profile",
    keywords: ["profile", "biography", "introduction"],
    pinned: true,
    portfolio: true,
    startup: true,
    defaults: { width: 912, height: 530, offsetX: 190, offsetY: -16 }
  },
  {
    id: "projects",
    kind: "window",
    title: "Projects",
    icon: "folder",
    keywords: ["software projects", "work", "technology", "ascii os"],
    portfolio: true,
    defaults: { width: 1032, height: 684 }
  },
  {
    id: "experience",
    kind: "window",
    title: "Experience",
    icon: "briefcase",
    keywords: ["career", "timeline", "employment"],
    portfolio: true,
    defaults: { width: 744, height: 480 }
  },
  {
    id: "skills",
    kind: "window",
    title: "Skills",
    icon: "chip",
    keywords: [
      "technical skills",
      "languages",
      "frameworks",
      "libraries",
      "developer tools",
      "diagnostics"
    ],
    portfolio: true,
    defaults: { width: 1200, height: 585 }
  },
  {
    id: "resume",
    kind: "window",
    title: "Résumé",
    icon: "document",
    keywords: ["resume", "cv", "pdf", "download"],
    portfolio: true,
    defaults: { width: 840, height: 720 }
  },
  {
    id: "contact",
    kind: "window",
    title: "Contact",
    icon: "antenna",
    keywords: ["email", "linkedin", "social links", "communication"],
    portfolio: true,
    defaults: { width: 1080, height: 570 }
  },
  {
    id: "safari",
    kind: "window",
    title: "Safari",
    icon: "globe",
    keywords: ["web", "browser", "bookmarks"],
    pinned: true,
    defaults: { width: 1228, height: 480, minWidth: 375, minHeight: 200, offsetX: -20 }
  },
  {
    id: "vscode",
    kind: "window",
    title: "IDE",
    icon: "code",
    keywords: ["code", "ide", "vscode", "visual studio code"],
    pinned: true,
    defaults: { width: 1080, height: 720, offsetX: 80, offsetY: -30 }
  },
  {
    id: "terminal",
    kind: "window",
    title: "Terminal",
    icon: "terminal",
    keywords: ["shell", "console", "command line"],
    pinned: true,
    defaults: { width: 768, height: 480 }
  },
  {
    id: "music",
    kind: "window",
    title: "Music",
    icon: "cassette",
    keywords: ["audio", "sound", "player", "cassette", "spectrum"],
    pinned: true,
    defaults: { width: 700, height: 530 }
  },
  {
    id: "arcade",
    kind: "window",
    title: "Arcade",
    icon: "controller",
    keywords: ["games", "retro", "personal records", "high scores"],
    pinned: true,
    defaults: { width: 730, height: 560, minWidth: 290 }
  },
  {
    id: "github",
    kind: "external",
    title: "Github",
    icon: "repository",
    keywords: ["source", "repository"],
    group: "portfolio",
    href: projectRepository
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

export const applications: readonly Application[] = definitions.filter(
  (app) => app.id !== "resume" || applicationFeatures.resume
);
const byId = new Map(applications.map((app) => [app.id, app]));

export const getApplication = (id: string): Application | undefined => byId.get(id);
export const isPortfolioApplication = (app: Application) =>
  (app.kind === "window" && app.portfolio === true) ||
  (app.kind === "external" && app.group === "portfolio");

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
