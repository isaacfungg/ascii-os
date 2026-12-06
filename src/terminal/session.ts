const commands = ["help", "ls", "cd", "cat", "write", "clear"];
export const maxCommandLength = 2048;

function resolvePath(path: string, directory: string) {
  if (path === "~") return "/";
  if (!/^[\w./-]+$/.test(path)) return undefined;
  const parts = path.startsWith("/") ? [] : directory.split("/").filter(Boolean);

  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return undefined;
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return "/" + parts.join("/");
}

export function createTerminalSession(bundledFiles: Readonly<Record<string, string>>) {
  const bundled = new Map(Object.entries(bundledFiles));
  const scratch = new Map<string, string>();
  const directories = new Set(["/", "/scratch"]);
  for (const path of bundled.keys()) {
    for (
      let index = path.lastIndexOf("/");
      index > 0;
      index = path.lastIndexOf("/", index - 1)
    ) {
      directories.add(path.slice(0, index));
    }
  }
  let directory = "/";

  function entries(folder: string) {
    const prefix = folder === "/" ? "/" : folder + "/";
    return [
      ...new Set(
        [...directories, ...bundled.keys(), ...scratch.keys()]
          .filter((path) => path !== folder && path.startsWith(prefix))
          .map((path) => path.slice(prefix.length).split("/")[0])
      )
    ].sort();
  }

  return {
    cwd: () => directory,
    complete(input: string) {
      const [command, argument] = input.split(/\s+/);
      if (argument === undefined)
        return commands.find((item) => item.startsWith(command)) ?? input;
      if (command !== "cat" && command !== "cd") return input;
      const match = entries(directory).find((name) => {
        const path = resolvePath(name, directory);
        return (
          name.startsWith(argument) && directories.has(path ?? "") === (command === "cd")
        );
      });
      return match ? `${command} ${match}` : input;
    },
    run(input: string): { output: string; clear?: boolean } {
      if (input.length > maxCommandLength) return { output: "Command is too long." };
      const [command = "", target = "", ...words] = input.trim().split(/\s+/);
      const path = target ? resolvePath(target, directory) : undefined;
      switch (command) {
        case "":
          return { output: "" };
        case "help":
          return {
            output:
              "ls [path], cd [directory], cat <file>, write <scratch-file> <text>, clear, help\nBundled files are read-only. Scratch files are discarded when Terminal closes."
          };
        case "clear":
          return { output: "", clear: true };
        case "ls": {
          const folder = target ? path : directory;
          if (!folder) return { output: "Invalid virtual path." };
          return {
            output: directories.has(folder)
              ? entries(folder).join("\n")
              : "Directory not found."
          };
        }
        case "cd": {
          const folder = target ? path : "/";
          if (!folder) return { output: "Invalid virtual path." };
          if (!directories.has(folder)) return { output: "Directory not found." };
          directory = folder;
          return { output: "" };
        }
        case "cat":
          if (!path) return { output: "Invalid virtual path." };
          return { output: bundled.get(path) ?? scratch.get(path) ?? "File not found." };
        case "write":
          if (!path) return { output: "Invalid virtual path." };
          if (bundled.has(path) || !/^\/scratch\/[\w.-]+$/.test(path))
            return { output: "Bundled files and paths outside /scratch are read-only." };
          if (scratch.size >= 32 && !scratch.has(path))
            return { output: "Scratch file limit reached." };
          scratch.set(path, words.join(" "));
          return { output: "" };
        default:
          return { output: "Unknown command. Type help for available commands." };
      }
    }
  };
}
