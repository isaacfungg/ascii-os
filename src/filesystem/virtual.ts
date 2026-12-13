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

type Tree = Map<string, Node>;

const conflict =
  "Scratch conflict. Files changed in another tab. Review before retrying.";
const unavailable = "Browser storage could not be updated.";
export const isScratchConflict = (message: string) => message === conflict;

// Keep the v1 array format. The serialized snapshot itself serves as the
// persisted revision token, including for files created before this release.
function loadScratch(storage?: ScratchStorage) {
  const raw = storage?.load() ?? null;
  const scratch: Tree = new Map();
  if (raw === null) return { raw, scratch };
  if (raw.length > 2_000_000) throw new Error("Invalid scratch snapshot.");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > maxEntries)
    throw new Error("Invalid scratch snapshot.");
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
  return { raw, scratch };
}

function sameNode(left?: Node, right?: Node) {
  return (
    left?.type === right?.type &&
    (left?.type !== "file" || (right?.type === "file" && left.text === right.text))
  );
}

// Apply only the local changes onto the latest snapshot. A directory move or
// deletion must never orphan a child added by another tab.
function mergeChanges(base: Tree, local: Tree, latest: Tree) {
  const merged = new Map(latest);
  for (const path of new Set([...base.keys(), ...local.keys()])) {
    const before = base.get(path);
    const after = local.get(path);
    if (before === after) continue;
    if (!sameNode(before, latest.get(path))) return;
    if (after) merged.set(path, after);
    else merged.delete(path);
  }
  if (merged.size > maxEntries) return;
  for (const path of merged.keys()) {
    const folder = parent(path);
    if (folder !== scratchRoot && merged.get(folder)?.type !== "directory") return;
  }
  return merged;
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

  let base: ReturnType<typeof loadScratch> = { raw: null, scratch: new Map() };
  try {
    base = loadScratch(storage);
  } catch {
    // Start in memory. A failed read must never authorize overwriting storage.
  }
  let scratch = base.scratch;
  let pendingReset = false;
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

  function replace(snapshot: ReturnType<typeof loadScratch>) {
    base = snapshot;
    scratch = snapshot.scratch;
    pendingReset = false;
    publish();
  }

  function refresh(discard = false) {
    if (!storage) return "";
    try {
      const latest = loadScratch(storage);
      if (discard) replace(latest);
      else if (latest.raw !== base.raw) {
        if (scratch === base.scratch) replace(latest);
        else {
          const merged =
            !pendingReset && mergeChanges(base.scratch, scratch, latest.scratch);
          if (!merged) return conflict;
          base = latest;
          scratch = merged;
          publish();
        }
      }
      return "";
    } catch {
      return "Browser storage could not be read.";
    }
  }

  function commit(next: Tree, requirePersistence = false, reset = pendingReset) {
    if (!storage) {
      replace({ raw: null, scratch: next });
      return "";
    }
    try {
      const latest = loadScratch(storage);
      const merged =
        latest.raw === base.raw
          ? next
          : !reset && mergeChanges(base.scratch, next, latest.scratch);
      if (!merged) {
        if (scratch === base.scratch) replace(latest);
        return conflict;
      }
      const raw = JSON.stringify(
        Array.from(merged, ([path, node]) => ({ path, ...node }))
      );
      storage.save(raw);
      replace({ raw, scratch: merged });
      return "";
    } catch {
      // IDE drafts already have an owner. Do not put them in the next
      // unrelated Terminal save if the user chooses to discard the draft.
      if (requirePersistence) return "Not saved. " + unavailable;
      pendingReset = reset;
      scratch = next;
      publish();
      return "Changed in memory only. " + unavailable;
    }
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
    refresh: () => refresh(),
    hasPendingChanges: () => scratch !== base.scratch,
    retryPersistence: () => (scratch === base.scratch ? "" : commit(scratch)),
    discardPendingChanges: () => refresh(true),
    touch: (path: string) => create(path, { type: "file", text: "" }),
    mkdir: (path: string) => create(path, { type: "directory" }),
    write(path: string, text: string, append = false, requirePersistence = false) {
      const error = beforeWrite(path);
      if (error) return error;
      const existing = get(path);
      if (existing?.type === "directory") return "Path is a directory.";
      if (!existing && scratch.size >= maxEntries) return "Scratch entry limit reached.";
      const value = append ? (existing?.text ?? "") + text : text;
      if (value.length > maxTextLength) return "Scratch file size limit reached.";
      return commit(
        new Map(scratch).set(path, { type: "file", text: value }),
        requirePersistence
      );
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
    reset: () => commit(new Map(), false, true)
  };
}

export type VirtualFileSystem = ReturnType<typeof createVirtualFileSystem>;
