import type { VirtualFileSystem } from "~/filesystem/virtual";

interface Props {
  fs: VirtualFileSystem;
  folder?: string;
  depth?: number;
  expanded: ReadonlySet<string>;
  selected: string | undefined;
  onFolder: (path: string) => void;
  onFile: (path: string) => void;
}

export default function Explorer({
  fs,
  folder = "/",
  depth = 0,
  expanded,
  selected,
  onFolder,
  onFile
}: Props) {
  return (
    <ul className="ide-tree">
      {fs.list(folder).map(({ path, name, type }) => {
        const directory = type === "directory";
        const open = expanded.has(path);
        return (
          <li key={path}>
            <button
              type="button"
              className="ide-tree-row"
              style={{ paddingInlineStart: 10 + depth * 14 }}
              title={path}
              aria-current={selected === path ? "true" : undefined}
              aria-expanded={directory ? open : undefined}
              onClick={() => (directory ? onFolder(path) : onFile(path))}
            >
              <span
                className={
                  directory
                    ? open
                      ? "i-lucide:chevron-down"
                      : "i-lucide:chevron-right"
                    : "i-lucide:file-text"
                }
                aria-hidden="true"
              />
              <span>{name}</span>
            </button>
            {directory && open && (
              <Explorer
                fs={fs}
                folder={path}
                depth={depth + 1}
                expanded={expanded}
                selected={selected}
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
