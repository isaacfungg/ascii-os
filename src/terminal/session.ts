import {
  createVirtualFileSystem,
  resolvePath,
  type VirtualFileSystem
} from "../filesystem/virtual.js";

const commandGroups = [
  {
    label: "Browse",
    entries: [
      ["pwd", "", "Print the current path"],
      ["ls", "[-a] [directory]", "List directory contents"],
      ["tree", "[-a] [directory]", "Show the directory hierarchy"],
      ["cd", "[directory]", "Change directory"],
      ["cat", "<file>", "Display a file"]
    ]
  },
  {
    label: "Scratch files",
    entries: [
      ["touch", "<file>", "Create an empty file"],
      ["mkdir", "<directory>", "Create a directory"],
      ["write", "<file> <text>", "Replace file contents"],
      ["echo", "<text>", "Print text"],
      ["rm", "<path>", "Remove a scratch file or empty directory"],
      ["mv", "<source> <target>", "Move or rename a scratch entry"],
      ["resetfs", "--confirm", "Clear scratch files"]
    ]
  },
  {
    label: "Session",
    entries: [
      ["open", "<app-id>", "Launch a desktop app"],
      ["whoami", "", "Show the current user"],
      ["clear", "", "Clear the transcript"],
      ["help", "", "Show this reference"]
    ]
  }
] as const;
const commands = commandGroups.flatMap(({ entries }) => entries.map(([name]) => name));
const help = [
  ...commandGroups.map(({ label, entries }) =>
    [
      `[ ${label} ]`,
      ...entries.map(
        ([name, args, description]) =>
          `  ${[name, args].filter(Boolean).join(" ").padEnd(24)}${description}`
      )
    ].join("\n")
  ),
  "Use echo <text> > <file> to write or >> to append.",
  "Scratch files stay in this browser. Bundled files are read-only.",
  "Curious? The shell might respond to a beep."
].join("\n\n");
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
  const list = (folder: string, showHidden: boolean) =>
    fs.list(folder).filter(({ name }) => showHidden || !name.startsWith("."));
  const tree = (folder: string, showHidden: boolean, prefix = ""): string[] => {
    const entries = list(folder, showHidden);
    return entries.flatMap(({ path, name, type }, index) => {
      const last = index === entries.length - 1;
      const branch = `${prefix}${last ? "`-- " : "|-- "}`;
      return type === "directory"
        ? [
            `${branch}${name}/`,
            ...tree(path, showHidden, prefix + (last ? "    " : "|   "))
          ]
        : [branch + name];
    });
  };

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
      const showHidden =
        part.startsWith(".") ||
        ((command === "ls" || command === "tree") && /(?:^|\s)-a\s/.test(before));
      const options = list(folder, showHidden).filter(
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
      const invalid = { output: "Invalid virtual path." };

      switch (command) {
        case "":
          return { output: "" };
        case "help":
          return { output: help };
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
        case "tree": {
          const args = [target, ...words].filter(Boolean);
          const showHidden = args.includes("-a");
          const paths = args.filter((argument) => argument !== "-a");
          if (paths.length > 1 || args.length - paths.length > 1)
            return { output: `Usage: ${command} [-a] [directory]` };
          const folder = paths[0] ? resolvePath(paths[0], cwd()) : cwd();
          if (!folder) return invalid;
          if (fs.type(folder) !== "directory") return { output: "Directory not found." };
          return {
            output:
              command === "tree"
                ? [folder, ...tree(folder, showHidden)].join("\n")
                : list(folder, showHidden)
                    .map(({ name, type }) => name + (type === "directory" ? "/" : ""))
                    .join("\n")
          };
        }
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
