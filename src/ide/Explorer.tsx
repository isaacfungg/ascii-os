import type { KeyboardEvent } from "react";
import { ApplicationIcon } from "~/components/ApplicationIcon";
import type { VirtualFileSystem } from "~/filesystem/virtual";

interface Props {
  fs: VirtualFileSystem;
  folder?: string;
  depth?: number;
  expanded: ReadonlySet<string>;
  selected: string | undefined;
  currentFolder: string;
  onFolder: (path: string) => void;
  onFile: (path: string) => void;
}

function navigate(event: KeyboardEvent<HTMLUListElement>) {
  const row = event.target;
  if (!(row instanceof HTMLButtonElement) || !row.matches(".ide-tree-row")) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const rows = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>(".ide-tree-row")
  );
  const index = rows.indexOf(row);
  const item = row.parentElement;
  const expanded = row.getAttribute("aria-expanded");
  switch (event.key) {
    case "ArrowDown":
      rows[index + 1]?.focus();
      break;
    case "ArrowUp":
      rows[index - 1]?.focus();
      break;
    case "Home":
      rows[0]?.focus();
      break;
    case "End":
      rows.at(-1)?.focus();
      break;
    case "ArrowRight":
      if (expanded === "false") row.click();
      if (expanded === "true")
        item?.querySelector<HTMLButtonElement>(":scope > ul .ide-tree-row")?.focus();
      break;
    case "ArrowLeft":
      if (expanded === "true") row.click();
      else
        item?.parentElement?.parentElement
          ?.querySelector<HTMLButtonElement>(":scope > .ide-tree-row")
          ?.focus();
      break;
    default:
      return;
  }
  event.preventDefault();
}

export default function Explorer({
  fs,
  folder = "/",
  depth = 0,
  expanded,
  selected,
  currentFolder,
  onFolder,
  onFile
}: Props) {
  const entries = fs.list(folder);
  return (
    <ul className="ide-tree" onKeyDown={depth === 0 ? navigate : undefined}>
      {entries.length === 0 && (
        <li
          className="ide-tree-empty"
          style={{ paddingInlineStart: 12 + Math.min(depth, 6) * 12 }}
        >
          Empty directory
        </li>
      )}
      {entries.map(({ path, name, type }) => {
        const directory = type === "directory";
        const open = expanded.has(path);
        return (
          <li key={path}>
            <button
              type="button"
              className="ide-tree-row"
              style={{ paddingInlineStart: 8 + Math.min(depth, 6) * 12 }}
              title={path}
              aria-current={selected === path ? "true" : undefined}
              aria-expanded={directory ? open : undefined}
              data-location={directory && currentFolder === path}
              onClick={() => (directory ? onFolder(path) : onFile(path))}
            >
              <span className="ide-tree-disclosure" aria-hidden="true">
                {directory ? (open ? "−" : "+") : ""}
              </span>
              <ApplicationIcon
                name={directory ? (open ? "folderOpen" : "folder") : "document"}
              />
              <span className="ide-tree-name">{name}</span>
            </button>
            {directory && open && (
              <Explorer
                fs={fs}
                folder={path}
                depth={depth + 1}
                expanded={expanded}
                selected={selected}
                currentFolder={currentFolder}
                onFolder={onFolder}
                onFile={onFile}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
