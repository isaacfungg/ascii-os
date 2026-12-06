import { portfolio } from "~/portfolio/content";
import { createTerminalSession, maxCommandLength } from "~/terminal/session";

const bundled = {
  "/about/bio.txt": portfolio.profile.introduction ?? "Personal introduction pending.",
  "/about/projects.txt": "Open Projects from the dock to explore the portfolio.",
  "/readme.txt": "ASCII OS. Type help for available commands."
};

interface TranscriptRow {
  directory: string;
  input: string;
  output: string;
}

export default function Terminal() {
  const [session] = useState(() => createTerminalSession(bundled));
  const [rows, setRows] = useState<TranscriptRow[]>([]);
  const [input, setInput] = useState("");
  const position = useRef(0);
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
          position.current = 0;
          setInput("");
        }}
      >
        <span>guest@ascii-os {session.cwd()} &gt;</span>
        <input
          ref={field}
          aria-label="Terminal command"
          autoComplete="off"
          autoCapitalize="off"
          maxLength={maxCommandLength}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              const next = position.current + (event.key === "ArrowUp" ? 1 : -1);
              position.current = Math.max(0, Math.min(next, rows.length));
              setInput(rows[rows.length - position.current]?.input ?? "");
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
      </form>
    </div>
  );
}
