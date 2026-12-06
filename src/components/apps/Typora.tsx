import type { MouseEvent } from "react";
import {
  Editor,
  rootCtx,
  defaultValueCtx,
  serializerCtx,
  editorViewCtx
} from "@milkdown/core";
import { Milkdown, MilkdownProvider, useEditor } from "@milkdown/react";
import { commonmark } from "@milkdown/preset-commonmark";
import { gfm } from "@milkdown/preset-gfm";
import { history } from "@milkdown/plugin-history";
import { listener, listenerCtx } from "@milkdown/plugin-listener";

import { workspace } from "~/filesystem/workspace";
import "~/styles/typora.css";

const notesPath = "/scratch/notes.md";

const MilkdownEditor = ({
  load,
  setStatus
}: {
  load: () => void;
  setStatus: (message: string) => void;
}) => {
  const [initialMarkdown] = useState(() => useStore.getState().typoraMd);

  const { get } = useEditor((root) =>
    Editor.make()
      .config((ctx) => {
        ctx.set(rootCtx, root);
        ctx.set(defaultValueCtx, initialMarkdown);
        ctx
          .get(listenerCtx)
          .mounted((ctx) => {
            const wrapper = ctx.get(rootCtx) as HTMLDivElement;
            const editor = wrapper.querySelector(
              ".editor[role='textbox']"
            ) as HTMLDivElement;
            wrapper.onclick = () => editor?.focus();
          })
          .destroy(() => {
            root.onclick = null;
          })
          .markdownUpdated((_, markdown) => useStore.getState().setTyporaMd(markdown));

        root.className =
          "typora bg-white dark:bg-gray-800 text-c-700 h-full overflow-y-scroll";
      })
      .use(listener)
      .use(commonmark)
      .use(gfm)
      .use(history)
  );

  const preventNavigation = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a"))
      event.preventDefault();
  };

  const save = () => {
    const editor = get();
    if (!editor) return;
    const markdown = editor.action((ctx) =>
      ctx.get(serializerCtx)(ctx.get(editorViewCtx).state.doc)
    );
    setStatus(workspace.write(notesPath, markdown) || "Saved /scratch/notes.md");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-700 bg-neutral-900 p-2 text-sm text-neutral-200">
        <button className="os-action" onClick={load}>
          Load scratch notes
        </button>
        <button className="os-action" onClick={save}>
          Save scratch notes
        </button>
        <span>/scratch/notes.md</span>
      </div>
      <div
        className="min-h-0 flex-1"
        onClickCapture={preventNavigation}
        onAuxClickCapture={preventNavigation}
      >
        <Milkdown />
      </div>
    </div>
  );
};

export default function Typora() {
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState("");

  const load = () => {
    const notes = workspace.read(notesPath);
    if (notes === undefined) {
      setStatus("No scratch notes file yet.");
      return;
    }
    useStore.getState().setTyporaMd(notes);
    setRevision((current) => current + 1);
    setStatus("Loaded /scratch/notes.md");
  };

  return (
    <div className="flex h-full flex-col bg-neutral-900 text-neutral-200">
      <div className="min-h-0 flex-1">
        <MilkdownProvider key={revision}>
          <MilkdownEditor load={load} setStatus={setStatus} />
        </MilkdownProvider>
      </div>
      {status && (
        <p className="border-t border-neutral-700 px-3 py-1 text-xs" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
