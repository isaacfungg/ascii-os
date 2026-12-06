interface Profile {
  name: string | null;
  introduction: string | null;
  portrait: string;
}

type Screenshot =
  | { kind: "image"; src: string; alt: string }
  | { kind: "placeholder"; label: string };

interface Project {
  id: string;
  title: string;
  summary: string;
  details: readonly string[];
  technologies: readonly string[];
  screenshot: Screenshot;
  repository?: string;
}

interface Experience {
  id: string;
  role: string;
  organization: string;
  period: string;
  highlights: readonly string[];
}

interface PortfolioContent {
  profile: Profile;
  projects: readonly Project[];
  experience: readonly Experience[];
  resume: {
    pdf: string;
    preview: string;
    filename: string;
    placeholder: boolean;
  };
}

export const projectRepository = "https://github.com/isaacfungg/ascii-os";

export const portfolio: PortfolioContent = {
  profile: {
    name: null,
    introduction: null,
    portrait: [
      "       .-=======-.       ",
      "     .'###########'.     ",
      "    /####=======####\\    ",
      "   |###/         \\###|   ",
      "   |##|  o     o  |##|   ",
      "    \\#|     ^     |#/    ",
      "     \\|   '---'   |/     ",
      "      '.         .'      ",
      "        '-.___.-'        ",
      "        .--| |--.        ",
      "     .-'   | |   '-.     ",
      "   .'______|_|______'.   ",
      "  /:::::::::::::::::::\\  "
    ].join("\n")
  },
  projects: [
    {
      id: "ascii-os",
      title: "ASCII OS",
      summary: "A browser desktop for exploring a software portfolio.",
      details: [
        "A typed registry connects the dock, Launchpad, and searchable app launcher.",
        "The window manager keeps app state while windows are minimized and fits windows to smaller viewports.",
        "The monochrome shell uses a code-rendered orbital wallpaper and a responsive ASCII starfield."
      ],
      technologies: ["React", "TypeScript", "Zustand", "Vite", "UnoCSS"],
      screenshot: {
        kind: "image",
        src: "portfolio/ascii-os-desktop.jpg",
        alt: "Monochrome ASCII OS desktop with the ringed planet wallpaper, About window, and dock"
      },
      repository: projectRepository
    },
    {
      id: "project-placeholder",
      title: "Additional project pending",
      summary: "Project details will appear here when supplied.",
      details: ["Description, responsibilities, and results are pending."],
      technologies: [],
      screenshot: { kind: "placeholder", label: "Screenshot pending" }
    }
  ],
  experience: [],
  resume: {
    pdf: "portfolio/resume-placeholder.pdf",
    preview: "portfolio/resume-placeholder.png",
    filename: "resume-placeholder.pdf",
    placeholder: true
  }
};
