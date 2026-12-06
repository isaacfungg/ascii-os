import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeExternalLinks from "rehype-external-links";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula, prism } from "react-syntax-highlighter/dist/esm/styles/prism";
import bear from "~/configs/bear";
import type { BearMdData } from "~/types";

interface ContentProps {
  contentID: string;
  contentURL: string;
}

interface MiddlebarProps {
  items: BearMdData[];
  cur: number;
  setContent: (id: string, url: string, index: number) => void;
}

interface SidebarProps {
  cur: number;
  setMidBar: (items: BearMdData[], index: number) => void;
}

interface BearState extends ContentProps {
  curSidebar: number;
  curMidbar: number;
  midbarList: BearMdData[];
}

const Highlighter = (dark: boolean): any => {
  interface codeProps {
    node: any;
    inline: boolean;
    className: string;
    children: any;
  }

  return {
    code({ node, inline, className, children, ...props }: codeProps) {
      const match = /language-(\w+)/.exec(className || "");
      return !inline && match ? (
        <SyntaxHighlighter
          style={dark ? dracula : prism}
          language={match[1]}
          PreTag="div"
          {...props}
        >
          {String(children).replace(/\n$/, "")}
        </SyntaxHighlighter>
      ) : (
        <code className={className}>{children}</code>
      );
    }
  };
};

const Sidebar = ({ cur, setMidBar }: SidebarProps) => (
  <ul className="bear-categories">
    {bear.map((item, index) => (
      <li key={item.id}>
        <button
          type="button"
          aria-pressed={cur === index}
          onClick={() => setMidBar(item.md, index)}
        >
          <span className={item.icon} aria-hidden="true" />
          <span>{item.title}</span>
        </button>
      </li>
    ))}
  </ul>
);

const Middlebar = ({ items, cur, setContent }: MiddlebarProps) => (
  <ul>
    {items.map((item, index) => (
      <li className="bear-note" key={item.id}>
        <button
          type="button"
          aria-pressed={cur === index}
          onClick={() => setContent(item.id, item.file, index)}
        >
          <strong>
            <span className={item.icon} aria-hidden="true" />
            {item.title}
          </strong>
          <span className="bear-note-excerpt">{item.excerpt}</span>
        </button>
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${item.title} externally`}
          >
            <span className="i-lucide:external-link" aria-hidden="true" />
          </a>
        )}
      </li>
    ))}
  </ul>
);

const Content = ({ contentID, contentURL }: ContentProps) => {
  const [storeMd, setStoreMd] = useState<{ [key: string]: string }>({});
  const dark = useStore((state) => state.dark);

  useEffect(() => {
    if (
      !/^markdown\/[a-z0-9-]+\.md$/.test(contentURL) ||
      storeMd[contentID] !== undefined
    )
      return;

    const controller = new AbortController();
    fetch(contentURL, {
      mode: "same-origin",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load bundled note.");
        return response.text();
      })
      .then((text) => setStoreMd((current) => ({ ...current, [contentID]: text })))
      .catch(() => {
        if (!controller.signal.aborted) {
          setStoreMd((current) => ({
            ...current,
            [contentID]: "Unable to load bundled note."
          }));
        }
      });

    return () => controller.abort();
  }, [contentID, contentURL, storeMd]);

  return (
    <div className="markdown w-2/3 mx-auto px-2 py-6 text-c-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          rehypeKatex,
          [rehypeExternalLinks, { target: "_blank", rel: "noopener noreferrer" }]
        ]}
        components={{ ...Highlighter(dark), img: ({ alt }) => <span>{alt}</span> }}
      >
        {storeMd[contentID]}
      </ReactMarkdown>
    </div>
  );
};

const Bear = () => {
  const [state, setState] = useState<BearState>({
    curSidebar: 0,
    curMidbar: 0,
    midbarList: bear[0].md,
    contentID: bear[0].md[0].id,
    contentURL: bear[0].md[0].file
  });

  const setMidBar = (items: BearMdData[], index: number) => {
    setState({
      curSidebar: index,
      curMidbar: 0,
      midbarList: items,
      contentID: items[0].id,
      contentURL: items[0].file
    });
  };

  const setContent = (id: string, url: string, index: number) => {
    setState({
      ...state,
      curMidbar: index,
      contentID: id,
      contentURL: url
    });
  };

  return (
    <div className="bear font-avenir flex h-full">
      <div className="bear-sidebar w-44 overflow-auto bg-gray-700">
        <Sidebar cur={state.curSidebar} setMidBar={setMidBar} />
      </div>
      <div
        className="bear-notes w-60 overflow-auto border-r border-c-300"
        bg="gray-50 dark:gray-800"
      >
        <Middlebar
          items={state.midbarList}
          cur={state.curMidbar}
          setContent={setContent}
        />
      </div>
      <div className="bear-document flex-1 overflow-auto" bg="gray-50 dark:gray-800">
        <Content contentID={state.contentID} contentURL={state.contentURL} />
      </div>
    </div>
  );
};

export default Bear;
