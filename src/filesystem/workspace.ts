import { portfolio } from "~/portfolio/content";
import { createVirtualFileSystem } from "./virtual";

export const bundledWorkspaceFiles = {
  "/about/bio.txt": portfolio.profile.introduction ?? "Personal introduction pending.",
  "/about/projects.txt": portfolio.projects
    .map(({ title, summary }) => `${title}: ${summary}`)
    .join("\n"),
  "/readme.txt": "ASCII OS. Type help for available commands."
};

const key = `ascii-os:filesystem:v1:${new URL(".", document.baseURI).pathname}`;

export const workspace = createVirtualFileSystem(bundledWorkspaceFiles, {
  load: () => localStorage.getItem(key),
  save: (value) => localStorage.setItem(key, value)
});

window.addEventListener("storage", (event) => {
  if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
    workspace.refresh();
  }
});
