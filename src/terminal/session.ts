import {
  createVirtualFileSystem,
  resolvePath,
  type VirtualFileSystem
} from "../filesystem/virtual.js";

const commands = [
  "pwd",
  "ls",
  "cd",
  "cat",
  "clear",
  "help",
  "whoami",
  "open",
  "tree",
  "touch",
  "mkdir",
  "echo",
  "rm",
  "mv",
  "write",
  "resetfs"
];
export const maxCommandLength = 2048;

const stripQuotes = (text: string) => {
  const first = text[0];
  return (first === '"' || first === "'") && text.endsWith(first)
    ? text.slice(1, -1)
    : text;
};

export function createTerminalSession(
  bundledFiles: Readonly<Record<string, string>>,
  fs: VirtualFileSystem = createVirtualFileSystem(bundledFiles),
  launcher?: { ids: readonly string[]; open: (id: string) => boolean }
) {
  let directory = "/";
  function cwd() {
    if (fs.type(directory) !== "directory") directory = "/";
    return directory;
  }
  const flatten = (folder: string, depth = 0): string[] =>
    fs
      .list(folder)
      .flatMap(({ path, name, type }) => [
        `${"  ".repeat(depth)}${name}${type === "directory" ? "/" : ""}`,
        ...(type === "directory" ? flatten(path, depth + 1) : [])
      ]);

  return {
    cwd,
    complete(input: string) {
      if (!/\s/.test(input))
        return commands.find((cmd) => cmd.startsWith(input)) ?? input;
      const match = /^(.*\s)([^\s]*)$/.exec(input);
      if (!match) return input;
      const [, before, fragment] = match;
      const command = before.trim().split(/\s+/)[0];
      if (command === "open" && /^open\s+$/.test(before)) {
        const ids = launcher?.ids.filter((id) => id.startsWith(fragment));
        return ids?.length === 1 ? before + ids[0] : input;
      }
      if (
        ![
          "ls",
          "cd",
          "cat",
          "tree",
          "touch",
          "mkdir",
          "rm",
          "mv",
          "write",
          "echo"
        ].includes(command)
      )
        return input;
      if (command === "echo" && !/>\s*$/.test(before)) return input;
      const slash = fragment.lastIndexOf("/");
      const prefix = fragment.slice(0, slash + 1);
      const part = fragment.slice(slash + 1);
      const folder = prefix ? resolvePath(prefix, cwd()) : cwd();
      if (!folder || fs.type(folder) !== "directory") return input;
      const options = fs
        .list(folder)
        .filter(
          ({ name, type }) =>
            name.startsWith(part) && (command !== "cd" || type === "directory")
        );
      const option = options.length === 1 ? options[0] : undefined;
      return option
        ? `${before}${prefix}${option.name}${option.type === "directory" ? "/" : ""}`
        : input;
    },
    run(input: string): { output: string; clear?: boolean } {
      if (input.length > maxCommandLength) return { output: "Command is too long." };
      const [command = "", target = "", ...words] = input.trim().split(/\s+/);
      const path = target ? resolvePath(target, cwd()) : undefined;
      const folder = target ? path : cwd();
      const invalid = { output: "Invalid virtual path." };

      switch (command) {
        case "":
          return { output: "" };
        case "help":
          return {
            output: `${commands.join(", ")}\nopen <app-id> launches a windowed app. echo <text> > <file> writes and >> appends.\nScratch files stay in this browser. resetfs --confirm clears them. Bundled files are read-only.\nCurious? The shell might respond to a beep.`
          };
        case "clear":
          return { output: "", clear: true };
        case "brew":
          return { output: "☕ Simulated coffee. Real productivity sold separately." };
        case "beep":
          return { output: "BEEP. The motherboard says hello." };
        case "stars":
          return {
            output:
              "    .   +   *   :\nThe desktop sky responds to a click in Full motion mode."
          };
        case "whoami":
          return { output: "guest" };
        case "pwd":
          return { output: cwd() };
        case "ls":
        case "tree":
          if (!folder) return invalid;
          if (fs.type(folder) !== "directory") return { output: "Directory not found." };
          return {
            output:
              command === "tree"
                ? [folder, ...flatten(folder)].join("\n")
                : fs
                    .list(folder)
                    .map(({ name, type }) => name + (type === "directory" ? "/" : ""))
                    .join("\n")
          };
        case "cd": {
          const destination = target ? path : "/";
          if (!destination) return invalid;
          if (fs.type(destination) !== "directory")
            return { output: "Directory not found." };
          directory = destination;
          return { output: "" };
        }
        case "cat":
          return path ? { output: fs.read(path) ?? "File not found." } : invalid;
        case "touch":
        case "mkdir":
          return path ? { output: fs[command](path) } : invalid;
        case "rm":
          return path ? { output: fs.remove(path) } : invalid;
        case "mv": {
          const destination =
            words.length === 1 ? resolvePath(words[0], cwd()) : undefined;
          return path && destination ? { output: fs.move(path, destination) } : invalid;
        }
        case "write":
          return path ? { output: fs.write(path, words.join(" ")) } : invalid;
        case "echo": {
          const text = input.trim().slice(4).trimStart();
          const redirection =
            /^((?:"[^"]*"|'[^']*'|[^"'<>])*)\s*(>>?)\s*([^\s<>]+)$/.exec(text);
          if (!redirection) return { output: stripQuotes(text) };
          const destination = resolvePath(redirection[3], cwd());
          return destination
            ? {
                output: fs.write(
                  destination,
                  stripQuotes(redirection[1].trimEnd()) + "\n",
                  redirection[2] === ">>"
                )
              }
            : invalid;
        }
        case "open":
          return {
            output:
              /^[a-z0-9-]+$/.test(target) && words.length === 0 && launcher?.open(target)
                ? ""
                : "Unknown window app. Use open <app-id>."
          };
        case "resetfs": {
          if (target !== "--confirm" || words.length)
            return { output: "Run resetfs --confirm to clear scratch files." };
          const warning = fs.reset();
          return { output: warning || "Scratch filesystem reset." };
        }
        default:
          return { output: "Unknown command. Type help for available commands." };
      }
    }
  };
}
