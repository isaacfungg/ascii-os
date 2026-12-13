import ScratchWarning from "~/filesystem/ScratchWarning";
import { AsciiIndicator } from "~/shell/AsciiUI";
import { launchApplication } from "~/apps/launch-application";
import { applications } from "~/apps/registry";
import {
  bundledWorkspaceFiles,
  workspace,
  withWorkspaceLock
} from "~/filesystem/workspace";
import { createTerminalSession, maxCommandLength } from "~/terminal/session";
import "~/styles/terminal.css";

interface TranscriptRow {
  id: number;
  directory: string;
  input: string;
  output: string;
}

function Prompt({ directory }: { directory: string }) {
  return (
    <span className="terminal-prompt" title={directory}>
      <span className="terminal-user">guest@ascii-os</span>{" "}
      <span className="terminal-path">{directory}</span>{" "}
      <span className="terminal-chevron">&gt;</span>
    </span>
  );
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
  const sequence = useRef(0);
  const position = useRef(0);
  const history = useRef<string[]>([]);
  const historyDraft = useRef("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.scrollIntoView({ block: "nearest" });
  }, [rows]);

  return (
    <div className="terminal">
      <p className="terminal-intro">
        Browser-local terminal. Type <kbd>help</kbd> for commands.
      </p>
      <ScratchWarning />
      <div role="log" aria-label="Terminal output">
        {rows.map(({ id, directory, input, output }, index) => (
          <div key={id} className="terminal-row" data-latest={index === rows.length - 1}>
            <div className="terminal-echo">
              <Prompt directory={directory} /> {input}
            </div>
            {output ? (
              <pre
                className="terminal-output"
                data-aligned={/^(?:tree|help)(?:\s|$)/.test(input.trimStart())}
                tabIndex={
                  /^(?:tree|help)(?:\s|$)/.test(input.trimStart()) ? 0 : undefined
                }
              >
                {output}
              </pre>
            ) : (
              <span className="terminal-done">[done]</span>
            )}
          </div>
        ))}
      </div>
      <form
        className="terminal-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!input.trim()) return;
          const id = ++sequence.current;
          void withWorkspaceLock(() => {
            const directory = session.cwd();
            const result = session.run(input);
            setRows((previous) =>
              result.clear
                ? []
                : [
                    ...previous.slice(-99),
                    { id, directory, input, output: result.output }
                  ]
            );
          });
          history.current = [...history.current.slice(-99), input];
          position.current = 0;
          historyDraft.current = "";
          setInput("");
        }}
      >
        <Prompt directory={session.cwd()} />
        <div className="terminal-command-entry" data-empty={!input}>
          <input
            ref={field}
            aria-label="Terminal command"
            autoComplete="off"
            autoCapitalize="off"
            maxLength={maxCommandLength}
            spellCheck={false}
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
