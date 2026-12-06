import type { BearData } from "~/types";

const bear: BearData[] = [
  {
    id: "workspace",
    title: "Workspace",
    icon: "i-lucide:folder",
    md: [
      {
        id: "desktop-guide",
        title: "Desktop guide",
        file: "markdown/desktop-guide.md",
        icon: "i-lucide:monitor",
        excerpt: "Open apps, search the portfolio, and manage windows."
      },
      {
        id: "markdown-sample",
        title: "Markdown sample",
        file: "markdown/markdown-sample.md",
        icon: "i-lucide:file-text",
        excerpt: "A sample note for the Markdown reader."
      }
    ]
  }
];

export default bear;
