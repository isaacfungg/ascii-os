import { ApplicationIcon } from "~/components/ApplicationIcon";
import { AsciiStatus, TerminalHeading } from "~/shell/AsciiUI";
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { workspace } from "~/filesystem/workspace";
import Explorer from "~/ide/Explorer";
import {
  childPath,
  editorLanguage,
  fileName,
  fileParent,
  isDirty,
  isScratchFile,
  openDocument,
  reconcileDocument,
  saveDocument,
  type EditorDocument
} from "~/ide/documents";
import { keepDialogFocus } from "~/utils/dialog-focus";
import "~/styles/ide.css";

const MonacoPane = lazy(() => import("~/ide/MonacoPane"));

type Operation =
  | { kind: "file" | "folder"; directory: string }
  | { kind: "rename" | "delete" | "close" | "reload"; path: string };

const operationLabels = {
  file: "New file",
  folder: "New folder",
  rename: "Rename file",
  delete: "Delete file",
  close: "Discard changes",
  reload: "Reload file"
};

export default function VSCode() {
  const root = useRef<HTMLElement>(null);
  const dialogTrigger = useRef<HTMLElement | null>(null);
  const revision = useSyncExternalStore(workspace.subscribe, workspace.revision);
  const [documents, setDocuments] = useState<EditorDocument[]>(() => {
    const initial = openDocument(workspace, "/readme.txt");
    return initial ? [initial] : [];
  });
  const [activePath, setActivePath] = useState<string | undefined>("/readme.txt");
  const [editorEnabled, setEditorEnabled] = useState(false);
  const [folder, setFolder] = useState("/scratch");
  const [expanded, setExpanded] = useState(() => new Set(["/scratch"]));
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const active = documents.find((document) => document.path === activePath);
  const writable =
    !!active && isScratchFile(active.path) && workspace.type(active.path) === "file";
  const targetDirectory =
    (folder === "/scratch" || isScratchFile(folder)) &&
    workspace.type(folder) === "directory"
      ? folder
      : "/scratch";

  useEffect(() => {
    setDocuments((open) => {
      const next = open.map((document) => reconcileDocument(workspace, document));
      return next.some((document, index) => document !== open[index]) ? next : open;
    });
  }, [revision]);

  const updateDocument = (path: string, updated: EditorDocument) =>
    setDocuments((open) => open.map((entry) => (entry.path === path ? updated : entry)));

  const selectFile = (path: string) => {
    const existing = documents.find((document) => document.path === path);
    const document = existing ?? openDocument(workspace, path);
    if (!document) return;
    if (!existing) setDocuments((open) => [...open, document]);
    setActivePath(path);
    setEditorEnabled(true);
    setFolder(fileParent(path));
    setMessage("");
    if ((root.current?.clientWidth ?? 0) < 600) setExplorerOpen(false);
  };

  const closeFile = (path: string) => {
    const remaining = documents.filter((document) => document.path !== path);
    setDocuments(remaining);
    if (activePath === path) {
      const index = documents.findIndex((document) => document.path === path);
      setActivePath(remaining[Math.min(index, remaining.length - 1)]?.path);
    }
  };

  const save = (path: string, text: string) => {
    const document = documents.find((entry) => entry.path === path);
    if (!document) return;
    const result = saveDocument(workspace, { ...document, text });
    updateDocument(path, result.document);
    setMessage(result.message);
  };

  const begin = (next: Operation) => {
    const trigger = window.document.activeElement;
    dialogTrigger.current = trigger instanceof HTMLElement ? trigger : null;
    setOperation(next);
    setName(next.kind === "rename" ? fileName(next.path) : "");
    setMessage("");
  };

  const finish = (status = "") => {
    setOperation(null);
    setMessage(status);
    dialogTrigger.current?.focus();
    dialogTrigger.current = null;
  };

  const applyOperation = (entry: Operation) => {
    switch (entry.kind) {
      case "close":
        closeFile(entry.path);
        finish();
        return;
      case "reload": {
        const current = openDocument(workspace, entry.path);
        if (current) updateDocument(entry.path, current);
        else closeFile(entry.path);
        finish(current ? "Reloaded from workspace." : "File was removed.");
        return;
      }
      case "delete": {
        const error = workspace.remove(entry.path);
        if (workspace.type(entry.path) === undefined) {
          closeFile(entry.path);
          finish(error || "File deleted.");
        } else setMessage(error);
        return;
      }
      case "file":
      case "folder":
      case "rename": {
        const directory = "directory" in entry ? entry.directory : fileParent(entry.path);
        const path = childPath(directory, name.trim());
        if (!path) {
          setMessage("Enter a single valid name inside /scratch.");
          return;
        }
        if (entry.kind === "rename" && entry.path === path) {
          finish();
          return;
        }
        if (workspace.type(path)) {
          setMessage("That name already exists.");
          return;
        }
        if (entry.kind === "rename") {
          const error = workspace.move(entry.path, path);
          if (workspace.type(path) !== "file") {
            setMessage(error);
            return;
          }
          setDocuments((open) =>
            open.map((item) => (item.path === entry.path ? { ...item, path } : item))
          );
          if (activePath === entry.path) setActivePath(path);
          finish(error || "File renamed.");
        } else {
          const error =
            entry.kind === "folder" ? workspace.mkdir(path) : workspace.touch(path);
          if (!workspace.type(path)) {
            setMessage(error);
            return;
          }
          setExpanded(
            (previous) =>
              new Set([
                ...previous,
                directory,
                ...(entry.kind === "folder" ? [path] : [])
              ])
          );
          if (entry.kind === "file") selectFile(path);
          else setFolder(path);
          finish(error || (entry.kind === "file" ? "File created." : "Folder created."));
        }
      }
    }
  };

  const naming =
    operation?.kind === "file" ||
    operation?.kind === "folder" ||
    operation?.kind === "rename";

  return (
    <section
      className="ide"
      aria-label="ASCII OS IDE"
      data-explorer={explorerOpen}
      ref={root}
      onKeyDown={(event) => {
        if (
          event.defaultPrevented ||
          operation ||
          !(event.ctrlKey || event.metaKey) ||
          event.key.toLowerCase() !== "s"
        )
          return;
        event.preventDefault();
        if (active) save(active.path, active.text);
      }}
    >
      <header className="ide-toolbar">
        <button
          type="button"
          className="ide-tool"
          aria-pressed={explorerOpen}
          onClick={() => setExplorerOpen((open) => !open)}
        >
          <ApplicationIcon name="folder" /> Explorer
        </button>
        <span className="ide-spacer" />
        <button
          type="button"
          className="ide-tool"
          disabled={!writable}
          onClick={() => active && save(active.path, active.text)}
        >
          Save
        </button>
        <button
          type="button"
          className="ide-tool"
          disabled={!active}
          onClick={() => {
            if (!active) return;
            const reload = { kind: "reload", path: active.path } as const;
            if (isDirty(active)) begin(reload);
            else applyOperation(reload);
          }}
        >
          Reload file
        </button>
      </header>
      <div className="ide-workspace">
        {explorerOpen && (
          <aside className="ide-explorer" aria-label="File explorer">
            <div className="ide-explorer-heading">
              <TerminalHeading>Workspace</TerminalHeading>
              <p className="ide-tree-path" title={targetDirectory}>
                Create in {targetDirectory}
              </p>
            </div>
            <div className="ide-explorer-actions">
              <button
                type="button"
                className="ide-tool"
                onClick={() => begin({ kind: "file", directory: targetDirectory })}
              >
                New file
              </button>
              <button
                type="button"
                className="ide-tool"
                onClick={() => begin({ kind: "folder", directory: targetDirectory })}
              >
                New folder
              </button>
            </div>
            <Explorer
              fs={workspace}
              expanded={expanded}
              selected={activePath}
              currentFolder={folder}
              onFolder={(path) => {
                setFolder(path);
                setExpanded((previous) => {
                  const next = new Set(previous);
                  if (next.has(path)) next.delete(path);
                  else next.add(path);
                  return next;
                });
              }}
              onFile={selectFile}
            />
            <div className="ide-explorer-actions ide-file-actions">
              <button
                type="button"
                className="ide-tool"
                disabled={!writable}
                onClick={() => active && begin({ kind: "rename", path: active.path })}
              >
                Rename
              </button>
              <button
                type="button"
                className="ide-tool"
                disabled={!writable}
                onClick={() => active && begin({ kind: "delete", path: active.path })}
              >
                Delete
              </button>
            </div>
          </aside>
        )}
        <div className="ide-editor">
          <div
            className="ide-tabs"
            role="tablist"
            aria-label="Open files"
            onKeyDown={(event) => {
              if (
                !(event.target instanceof HTMLButtonElement) ||
                event.target.getAttribute("role") !== "tab"
              )
                return;
              const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
              if (!keys.includes(event.key)) return;
              const index = documents.findIndex(({ path }) => path === activePath);
              const count = documents.length;
              const offsets = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0,
                End: count - 1
              };
              const next = offsets[event.key as keyof typeof offsets];
              const tab =
                event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[
                  next
                ];
              event.preventDefault();
              selectFile(documents[next].path);
              tab?.focus();
            }}
          >
            {documents.map((document) => (
              <div
                className="ide-tab"
                key={document.path}
                data-active={document.path === activePath}
              >
                <button
                  type="button"
                  role="tab"
                  tabIndex={document.path === activePath ? 0 : -1}
                  aria-selected={document.path === activePath}
                  title={document.path}
                  onClick={() => selectFile(document.path)}
                >
                  <ApplicationIcon name="document" />
                  <span className="ide-tab-name">{fileName(document.path)}</span>
                  {isDirty(document) && (
                    <span className="ide-dirty" aria-label="Unsaved changes" />
                  )}
                </button>
                <button
                  type="button"
                  className="ide-tab-close"
                  aria-label={`Close ${fileName(document.path)}`}
                  onClick={() =>
                    isDirty(document)
                      ? begin({ kind: "close", path: document.path })
                      : closeFile(document.path)
                  }
                >
                  <span className="i-lucide:x" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <div className="ide-code">
            {!active && (
              <div className="ide-empty">
                <ApplicationIcon name="folderOpen" />
                <p>Open a file from Explorer.</p>
              </div>
            )}
            {editorEnabled ? (
              <Suspense
                fallback={
                  <p className="ide-empty" role="status">
                    Loading editor…
                  </p>
                }
              >
                <MonacoPane
                  active={active}
                  documents={documents}
                  readOnly={!writable}
                  onChange={(path, text) =>
                    setDocuments((open) =>
                      open.map((document) =>
                        document.path === path ? { ...document, text } : document
                      )
                    )
                  }
                  onSave={save}
                />
              </Suspense>
            ) : (
              active && (
                <div className="ide-preview">
                  <pre>{active.text}</pre>
                  <button
                    type="button"
                    className="os-action"
                    onClick={() => setEditorEnabled(true)}
                  >
                    Open in editor
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </div>
      <footer className="ide-status" aria-label="Editor status">
        <span title={activePath}>{activePath ?? "No file open"}</span>
        {active && <span>{editorLanguage(active.path)}</span>}
        {active && (
          <span className="ide-file-state">
            <AsciiStatus>
              {!workspace.type(active.path)
                ? "File removed"
                : writable
                  ? isDirty(active)
                    ? "Unsaved"
                    : "Scratch"
                  : "Read-only"}
            </AsciiStatus>
          </span>
        )}
        {!operation && <span role="status">{message}</span>}
      </footer>
      {operation && (
        <div className="ide-overlay">
          <form
            className="ide-dialog"
            aria-label={operationLabels[operation.kind]}
            role="dialog"
            aria-modal="true"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                finish();
              } else {
                keepDialogFocus(event);
              }
            }}
            onSubmit={(event) => {
              event.preventDefault();
              applyOperation(operation);
            }}
          >
            <h2>{operationLabels[operation.kind]}</h2>
            {naming ? (
              <label>
                File or folder name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            ) : (
              "path" in operation && (
                <p>
                  {fileName(operation.path)}
                  {operation.kind === "reload" || operation.kind === "close"
                    ? " · unsaved edits will be discarded."
                    : " will be removed from scratch."}
                </p>
              )
            )}
            {message && <p role="status">{message}</p>}
            <div className="ide-dialog-actions">
              <button
                className="ide-tool"
                type="button"
                onClick={() => finish()}
                autoFocus={!naming}
              >
                Cancel
              </button>
              <button className="ide-tool" type="submit">
                {operationLabels[operation.kind]}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
