const glyphs: Readonly<Record<string, string>> = {
  launchpad: "[#]",
  about: "(o)",
  projects: "[/]",
  experience: "|=|",
  skills: "[+]",
  resume: "[=]",
  contact: ")))",
  safari: "(*)",
  vscode: "</>",
  terminal: ">_",
  github: "{@}"
};

export function LauncherIcon({ id }: { id: string }) {
  return (
    <span className="os-launcher-icon" aria-hidden="true">
      {glyphs[id] ?? "[?]"}
    </span>
  );
}
