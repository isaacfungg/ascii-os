import { AsciiIndicator } from "~/shell/AsciiUI";
import { launchApplication } from "~/apps/launch-application";
import { applications } from "~/apps/registry";
import { bundledWorkspaceFiles, workspace } from "~/filesystem/workspace";
import { createTerminalSession, maxCommandLength } from "~/terminal/session";

interface TranscriptRow {
  directory: string;
  input: string;
  output: string;
}

export default function Terminal() {
  const [session] = useState(() => {
    const ids = applications.filter((app) => app.kind === "window").map(({ id }) => id);
    return createTerminalSession(bundledWorkspaceFiles, workspace, {
      ids,
      open: (id) =>
        ids.some((appId) => appId === id) && launchApplication(id).kind === "window"
    });
  });
  const [rows, setRows] = useState<TranscriptRow[]>([]);
  const [input, setInput] = useState("");
  const position = useRef(0);
  const history = useRef<string[]>([]);
  const historyDraft = useRef("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.scrollIntoView({ block: "nearest" });
  }, [rows]);

  return (
    <div className="terminal font-terminal h-full overflow-y-auto bg-neutral-900 p-3 text-sm text-white">
      <p>Browser-local terminal. Type help for available commands.</p>
      {rows.map(({ directory, input, output }, index) => (
        <div key={index} className="mt-2 whitespace-pre-wrap break-all">
          <div>
            guest@ascii-os {directory} &gt; {input}
          </div>
          {output && <div>{output}</div>}
        </div>
      ))}
      <form
        className="mt-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!input.trim()) return;
          const directory = session.cwd();
          const result = session.run(input);
          setRows((previous) =>
            result.clear
              ? []
              : [...previous.slice(-99), { directory, input, output: result.output }]
          );
          history.current = [...history.current.slice(-99), input];
          position.current = 0;
          historyDraft.current = "";
          setInput("");
        }}
      >
        <span className="max-w-[62%] truncate" title={session.cwd()}>
          guest@ascii-os {session.cwd()} &gt;
        </span>
        <div className="terminal-command-entry" data-empty={!input}>
          <input
            ref={field}
            aria-label="Terminal command"
            autoComplete="off"
            autoCapitalize="off"
            maxLength={maxCommandLength}
            spellCheck={false}
            className="min-w-0 w-full bg-transparent"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                const next = position.current + (event.key === "ArrowUp" ? 1 : -1);
                if (position.current === 0) historyDraft.current = input;
                position.current = Math.max(0, Math.min(next, history.current.length));
                setInput(
                  history.current[history.current.length - position.current] ??
                    historyDraft.current
                );
              } else if (event.key === "Tab" && !event.shiftKey && input) {
                const completed = session.complete(input);
                if (completed !== input) {
                  event.preventDefault();
                  setInput(completed);
                }
              }
            }}
            autoFocus
          />
          {!input && <AsciiIndicator glyph="_" delay={500} />}
        </div>
      </form>
    </div>
  );
}
