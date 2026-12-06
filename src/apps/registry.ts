import { projectRepository } from "../portfolio/content.js";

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
    icon: "i-lucide:layout-grid",
    keywords: ["launcher", "gallery"],
    pinned: true,
    action: "launchpad"
  },
  {
    id: "about",
    kind: "window",
    title: "About",
    icon: "i-lucide:user-round",
    keywords: ["profile", "biography", "introduction"],
    pinned: true,
    portfolio: true,
    startup: true,
    defaults: { width: 720, height: 440, offsetX: 190, offsetY: -16 }
  },
  {
    id: "projects",
    kind: "window",
    title: "Projects",
    icon: "i-lucide:folder",
    keywords: ["software projects", "work", "technology", "ascii os"],
    pinned: true,
    portfolio: true,
    defaults: { width: 860, height: 570 }
  },
  {
    id: "experience",
    kind: "window",
    title: "Experience",
    icon: "i-lucide:briefcase-business",
    keywords: ["career", "timeline", "employment"],
    pinned: true,
    portfolio: true,
    defaults: { width: 620, height: 400 }
  },
  {
    id: "skills",
    kind: "window",
    title: "Skills",
    icon: "i-lucide:cpu",
    keywords: [
      "technical skills",
      "languages",
      "frameworks",
      "libraries",
      "developer tools",
      "diagnostics"
    ],
    portfolio: true,
    defaults: { width: 1040, height: 585 }
  },
  {
    id: "resume",
    kind: "window",
    title: "Résumé",
    icon: "i-lucide:contact",
    keywords: ["resume", "cv", "pdf", "download"],
    pinned: true,
    portfolio: true,
    defaults: { width: 700, height: 600 }
  },
  {
    id: "contact",
    kind: "window",
    title: "Contact",
    icon: "i-lucide:radio",
    keywords: ["email", "linkedin", "social links", "communication"],
    portfolio: true,
    defaults: { width: 900, height: 510 }
  },
  {
    id: "bear",
    kind: "window",
    title: "Bear",
    icon: "i-lucide:book-open",
    keywords: ["markdown", "notes"],
    pinned: true,
    defaults: { width: 660, height: 460, offsetX: 240, offsetY: -12 }
  },
  {
    id: "typora",
    kind: "window",
    title: "Typora",
    icon: "i-lucide:file-text",
    keywords: ["markdown", "editor"],
    pinned: true,
    defaults: { width: 600, height: 580, offsetY: -20 }
  },
  {
    id: "safari",
    kind: "window",
    title: "Safari",
    icon: "i-lucide:globe",
    keywords: ["web", "browser", "bookmarks"],
    pinned: true,
    defaults: { width: 1024, height: 400, minWidth: 375, minHeight: 200, offsetX: -20 }
  },
  {
    id: "vscode",
    kind: "window",
    title: "IDE",
    icon: "i-lucide:code-xml",
    keywords: ["code", "ide", "vscode", "visual studio code"],
    pinned: true,
    defaults: { width: 900, height: 600, offsetX: 80, offsetY: -30 }
  },
  {
    id: "terminal",
    kind: "window",
    title: "Terminal",
    icon: "i-lucide:terminal",
    keywords: ["shell", "console", "command line"],
    pinned: true,
    defaults: { width: 640, height: 400 }
  },
  {
    id: "github",
    kind: "external",
    title: "Github",
    icon: "i-lucide:github",
    keywords: ["source", "repository"],
    pinned: true,
    group: "application",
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

export const applications: readonly Application[] = definitions;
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
