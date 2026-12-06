import { formatPortfolioProjects, portfolio } from "~/portfolio/content";
import { createVirtualFileSystem } from "./virtual";

export const bundledWorkspaceFiles = {
  "/about/bio.txt": portfolio.profile.introduction ?? "Personal introduction pending.",
  "/about/projects.txt": formatPortfolioProjects(),
  "/readme.txt": "ASCII OS. Type help for available commands."
};

const key = `ascii-os:filesystem:v1:${new URL(".", document.baseURI).pathname}`;

export const workspace = createVirtualFileSystem(bundledWorkspaceFiles, {
  load: () => localStorage.getItem(key),
  save: (value) => localStorage.setItem(key, value)
});

const syncStorage = (event: StorageEvent) => {
  if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
    workspace.refresh();
  }
};
window.addEventListener("storage", syncStorage);
import.meta.hot?.dispose(() => window.removeEventListener("storage", syncStorage));
