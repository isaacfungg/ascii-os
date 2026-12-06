type Node = { type: "directory" } | { type: "file"; text: string };

interface ScratchStorage {
  load: () => string | null;
  save: (value: string) => void;
}

const scratchRoot = "/scratch";
const maxEntries = 64;
const maxTextLength = 4096;
const maxPathLength = 240;
const readOnly = "Bundled files and paths outside /scratch are read-only.";

export function resolvePath(path: string, directory = "/") {
  if (path === "~") return "/";
  if (!/^[\w./-]+$/.test(path) || path.length > maxPathLength) return undefined;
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
  const resolved = "/" + parts.join("/");
  return resolved.length <= maxPathLength ? resolved : undefined;
}

const parent = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const inScratch = (path: string) =>
  path.startsWith(scratchRoot + "/") && resolvePath(path) === path;

function loadScratch(storage?: ScratchStorage) {
  const scratch = new Map<string, Node>();
  try {
    const raw = storage?.load();
    if (!raw || raw.length > 2_000_000) return scratch;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > maxEntries) return scratch;
    const entries = parsed.filter(
      (entry): entry is { path: string } & Node =>
        entry &&
        typeof entry.path === "string" &&
        inScratch(entry.path) &&
        (entry.type === "directory" ||
          (entry.type === "file" &&
            typeof entry.text === "string" &&
            entry.text.length <= maxTextLength))
    );
    entries.sort((a, b) => a.path.length - b.path.length);
    for (const entry of entries) {
      const folder = parent(entry.path);
      if (
        scratch.has(entry.path) ||
        (folder !== scratchRoot && scratch.get(folder)?.type !== "directory")
      )
        continue;
      scratch.set(
        entry.path,
        entry.type === "file" ? { type: "file", text: entry.text } : { type: "directory" }
      );
    }
  } catch {
    // A corrupt or unavailable storage area starts with an empty scratch workspace.
  }
  return scratch;
}

export function createVirtualFileSystem(
  bundledFiles: Readonly<Record<string, string>>,
  storage?: ScratchStorage
) {
  const bundled = new Map<string, Node>([
    ["/", { type: "directory" }],
    [scratchRoot, { type: "directory" }]
  ]);

  for (const [path, text] of Object.entries(bundledFiles)) {
    if (
      resolvePath(path) !== path ||
      path === "/" ||
      path === scratchRoot ||
      inScratch(path)
    )
      continue;
    bundled.set(path, { type: "file", text });
    for (let folder = parent(path); folder !== "/"; folder = parent(folder)) {
      bundled.set(folder, { type: "directory" });
    }
  }

  let scratch = loadScratch(storage);
  const listeners = new Set<() => void>();
  let revision = 0;
  const publish = () => {
    revision++;
    for (const notify of listeners) notify();
  };
  const get = (path: string) => bundled.get(path) ?? scratch.get(path);
  const beforeWrite = (path: string) => {
    if (!inScratch(path)) return readOnly;
    if (get(parent(path))?.type !== "directory") return "Parent directory not found.";
    return "";
  };

  function commit(next: Map<string, Node>) {
    scratch = next;
    let warning = "";
    try {
      storage?.save(
        JSON.stringify(Array.from(next, ([path, node]) => ({ path, ...node })))
      );
    } catch {
      warning = "Changed in memory. Browser storage could not be updated.";
    }
    publish();
    return warning;
  }

  function create(path: string, node: Node) {
    const error = beforeWrite(path);
    if (error) return error;
    const existing = get(path);
    if (existing)
      return existing.type === "file" && node.type === "file"
        ? ""
        : "Path already exists.";
    if (scratch.size >= maxEntries) return "Scratch entry limit reached.";
    return commit(new Map(scratch).set(path, node));
  }

  return {
    type: (path: string) => get(path)?.type,
    read(path: string) {
      const node = get(path);
      return node?.type === "file" ? node.text : undefined;
    },
    list(path: string) {
      const direct = [...bundled.keys(), ...scratch.keys()]
        .filter((child) => child !== path && parent(child) === path)
        .sort();
      return direct.map((child) => ({
        path: child,
        name: basename(child),
        type: get(child)!.type
      }));
    },
    revision: () => revision,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    refresh() {
      scratch = loadScratch(storage);
      publish();
    },
    touch: (path: string) => create(path, { type: "file", text: "" }),
    mkdir: (path: string) => create(path, { type: "directory" }),
    write(path: string, text: string, append = false) {
      const error = beforeWrite(path);
      if (error) return error;
      const existing = get(path);
      if (existing?.type === "directory") return "Path is a directory.";
      if (!existing && scratch.size >= maxEntries) return "Scratch entry limit reached.";
      const value = append ? (existing?.text ?? "") + text : text;
      if (value.length > maxTextLength) return "Scratch file size limit reached.";
      return commit(new Map(scratch).set(path, { type: "file", text: value }));
    },
    remove(path: string) {
      if (!inScratch(path)) return readOnly;
      if (!scratch.has(path)) return "Path not found.";
      if ([...scratch.keys()].some((child) => child.startsWith(path + "/")))
        return "Directory is not empty.";
      const next = new Map(scratch);
      next.delete(path);
      return commit(next);
    },
    move(from: string, to: string) {
      if (!inScratch(from) || (to !== scratchRoot && !inScratch(to))) return readOnly;
      if (!scratch.has(from)) return "Source not found.";
      const destination = get(to)?.type === "directory" ? `${to}/${basename(from)}` : to;
      const error = beforeWrite(destination);
      if (error) return error;
      if (destination === from) return "";
      if (destination.startsWith(from + "/") || get(destination))
        return "Destination already exists or is inside the source.";
      const moved = [...scratch].filter(
        ([path]) => path === from || path.startsWith(from + "/")
      );
      const next = new Map(scratch);
      for (const [path, node] of moved) {
        const updated = destination + path.slice(from.length);
        if (!inScratch(updated)) return "Invalid destination path.";
        next.delete(path);
        next.set(updated, node);
      }
      return commit(next);
    },
    reset: () => commit(new Map())
  };
}

export type VirtualFileSystem = ReturnType<typeof createVirtualFileSystem>;
