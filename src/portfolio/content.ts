interface Profile {
  name: string;
  role: string;
  education: string;
  location: string;
  interests: readonly string[];
  status: string;
  introduction: string;
  portrait: {
    src: string;
    width: number;
    height: number;
  };
}

interface Screenshot {
  src: string;
  alt: string;
}

interface Project {
  id: string;
  title: string;
  summary: string;
  details: readonly string[];
  technologies: readonly string[];
  screenshots: readonly Screenshot[];
  highlights?: readonly string[];
  repository?: string;
  projectPage?: string;
}

interface Experience {
  id: string;
  role: string;
  organization: string;
  period: string;
  technologies: readonly string[];
  highlights: readonly string[];
}

export type SkillCategory = "Languages" | "Frameworks" | "Libraries" | "Developer Tools";

interface PortfolioContent {
  profile: Profile;
  projects: readonly Project[];
  experience: readonly Experience[];
  skills: Readonly<Record<SkillCategory, readonly string[]>>;
  contact: { email: string; github: string; linkedin: string };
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
    name: "Isaac Fung",
    role: "Software Developer",
    education: "BSc Computer Science, University of British Columbia",
    location: "Richmond, BC, Canada",
    interests: ["Badminton", "Baking", "Golf", "Strategy games"],
    status: "Studying computer science",
    introduction:
      "I build interactive software, from a Rubik’s Cube coach to tools for EEG research.",
    portrait: {
      src: "portfolio/ascii-portrait.webp",
      width: 1580,
      height: 1440
    }
  },
  projects: [
    {
      id: "cubingcoach",
      title: "CubingCoach",
      summary:
        "An interactive Rubik’s Cube training platform with algorithm practice, guided coaching, and optimized solvers.",
      technologies: [
        "TypeScript",
        "React",
        "Vite",
        "Web Workers",
        "cubing.js",
        "IndexedDB",
        "PostHog",
        "Playwright"
      ],
      highlights: [
        "Under 25 ms p95 feedback",
        "11 → 7 median moves",
        "200+ unique users · 1,000+ sessions"
      ],
      details: [
        "An exact cross solver uses reverse breadth-first search across 190,080 states.",
        "Joint cross and first-pair search reduced median solution length from 11 to 7 moves in seeded benchmarks.",
        "Interactive coaching provides hints and guided playback. Algorithm practice covers 57 OLL and 21 PLL cases.",
        "Validated with unit, property-based, and Playwright end-to-end tests."
      ],
      screenshots: [
        {
          src: "portfolio/cubingcoach.webp",
          alt: "CubingCoach showing a 3D cube and step-by-step first-two-layers coaching"
        }
      ]
    },
    {
      id: "nutrisnap",
      title: "NutriSnap",
      summary:
        "A mobile nutrition tracker that identifies food from photos and barcodes and summarizes nutritional intake with AI.",
      technologies: ["Django", "Python", "React Native", "OpenAI API"],
      highlights: ["Second place at nwHacks among 600+ participants"],
      details: [
        "Built in 24 hours at nwHacks.",
        "Uses LogMeal and Open Food Facts to identify food from photos and UPC barcodes.",
        "Generates nutritional summaries and food ratings, and tracks daily intake and meal history."
      ],
      screenshots: [
        {
          src: "portfolio/nutrisnap.webp",
          alt: "NutriSnap showing a breakfast burrito photo beside its nutrition summary and nutrient breakdown"
        }
      ]
    },
    {
      id: "control-flow-visualizer",
      title: "Control Flow Visualizer",
      summary:
        "An interactive static analysis tool that shows how Java programs execute through control flow graphs.",
      technologies: ["Java", "JavaParser", "JUnit", "React", "React Flow"],
      highlights: ["80+ JUnit tests"],
      details: [
        "Builds a control flow graph for each function and detects unreachable code and constant branches.",
        "Uses constant propagation to analyze execution paths through nested conditions.",
        "Visualizes execution paths and exception propagation."
      ],
      screenshots: [
        {
          src: "portfolio/control-flow-visualizer.webp",
          alt: "Java source code, a control flow graph for nested loops, and analysis results"
        }
      ]
    },
    {
      id: "affinidock",
      title: "AffiniDock",
      summary:
        "A molecular docking research prototype that displays predicted affinity scores and interactive molecular visualizations.",
      technologies: ["Python", "Taipy", "MongoDB", "NumPy", "pandas", "PyTorch"],
      highlights: ["Built at Hacklytics 2024"],
      details: [
        "Brings affinity predictions and molecular structure views together in a single research interface.",
        "Shows predicted scores in a comparison table alongside visualizations of the ligand and receptor."
      ],
      screenshots: [
        {
          src: "portfolio/affinidock.webp",
          alt: "AffiniDock interface with an affinity score table and molecular structure visualizations"
        }
      ],
      projectPage: "https://devfolio.co/projects/affinidock-5e5a"
    },
    {
      id: "event-scheduling-dsl",
      title: "Event Scheduling DSL",
      summary:
        "A domain-specific language for scheduling complex events across multiple venues.",
      technologies: ["Java", "ANTLR", "JUnit", "JavaFX"],
      details: [
        "Custom scheduling syntax supports configurable rules and constraints.",
        "Allocates rooms by capacity, equipment, and availability.",
        "Supports recurring sessions and scheduling preferences, detects conflicts, and provides a graphical interface for managing scheduling resources."
      ],
      screenshots: []
    },
    {
      id: "video-game-statistics-platform",
      title: "Video Game Statistics Platform",
      summary:
        "A relational database application for exploring games, player statistics, achievements, and communities.",
      technologies: ["SQL", "OracleDB", "JavaScript", "REST API"],
      details: [
        "Uses a normalized relational schema and REST endpoints for CRUD operations.",
        "Supports game discovery, achievement tracking, and community management.",
        "Uses joins, nested aggregation, and relational division for analytical queries."
      ],
      screenshots: []
    },
    {
      id: "ascii-os",
      title: "ASCII OS",
      summary:
        "A monochrome browser desktop with a custom window manager, interactive Terminal, and Monaco-based IDE.",
      technologies: ["React", "TypeScript", "Zustand", "Vite", "UnoCSS", "Monaco Editor"],
      details: [
        "The custom window manager handles focus, resizing, and minimizing while preserving window geometry and application state.",
        "Terminal, IDE, and Typora share a browser-local virtual filesystem with persistent scratch files and read-only bundled portfolio content.",
        "Terminal provides filesystem commands, command history, and tab completion. The Monaco IDE provides tabs, syntax highlighting, and scratch file editing.",
        "The app registry connects the dock, Spotlight, and Launchpad. The monochrome desktop features an ASCII orbital wallpaper and responsive starfield."
      ],
      screenshots: [
        {
          src: "portfolio/ascii-os-desktop.jpg",
          alt: "Monochrome ASCII OS desktop with the ringed planet wallpaper, About window, and dock"
        }
      ],
      repository: projectRepository
    }
  ],
  experience: [
    {
      id: "bc-childrens-hospital-research",
      role: "Undergraduate Research Assistant",
      organization: "BC Children’s Hospital Research Institute",
      period: "Sep 2024 – Dec 2024",
      technologies: ["UNeXt", "Slurm", "SSH"],
      highlights: [
        "Trained UNeXt to segment kidney cortex and pyramids on 698 ultrasound images. Five-fold cross-validation yielded Dice scores of 0.75 and 0.67, respectively.",
        "Automated a hyperparameter grid search on UBC ARC Sockeye with SSH and Slurm.",
        "Reviewed low-scoring predictions using Dice, IoU, ASSD, and NSD to flag inconsistent annotations."
      ]
    },
    {
      id: "ubc-eeg-research",
      role: "Undergraduate Research Assistant",
      organization: "University of British Columbia",
      period: "May 2024 – Aug 2024",
      technologies: ["Python", "PsychoPy"],
      highlights: [
        "Built a Python and PsychoPy experiment platform that presented 24,000 visual stimuli at 20 images per second for EEG studies.",
        "Used preloading, caching, and multithreaded loading to eliminate dropped frames and cut image load time from 40 ms to 5 ms.",
        "Synchronized stimulus onsets with EEG recordings using trigger markers and verified timing within one frame."
      ]
    },
    {
      id: "stay-fresh-internship",
      role: "Software Developer Intern",
      organization: "Stay Fresh",
      period: "Sep 2023 – Apr 2024",
      technologies: [
        "React Native",
        "TypeScript",
        "Redux",
        "Express",
        "MongoDB",
        "Shopify Storefront API",
        "Jest",
        "React Native Testing Library"
      ],
      highlights: [
        "Built a sneaker e-commerce app with React Native, TypeScript, and Redux for cart state and product browsing.",
        "Designed Express REST APIs backed by MongoDB for product search, filters, wishlists, and user profiles.",
        "Integrated Shopify’s Storefront API for live catalogs and carts, with a stock check at checkout to prevent overselling.",
        "Tested cart, checkout, and authentication flows with Jest and React Native Testing Library, reaching 97% line coverage."
      ]
    }
  ],
  skills: {
    Languages: ["C++", "Java", "JavaScript", "Python", "SQL", "TypeScript"],
    Frameworks: ["React", "React Native", "Node.js", "Express.js", "Django", "JavaFX"],
    Libraries: [
      "PyTorch",
      "NumPy",
      "pandas",
      "scikit-learn",
      "Redux",
      "JavaParser",
      "React Flow"
    ],
    "Developer Tools": [
      "Git",
      "GitHub",
      "GitHub Actions",
      "Jest",
      "JUnit",
      "MongoDB",
      "OracleDB",
      "Playwright",
      "Vercel"
    ]
  },
  contact: {
    email: "isaacfungg@gmail.com",
    github: "https://github.com/isaacfungg",
    linkedin: "https://www.linkedin.com/in/isaac-fung-130ab1270/"
  },
  resume: {
    pdf: "portfolio/resume-placeholder.pdf",
    preview: "portfolio/resume-placeholder.png",
    filename: "resume-placeholder.pdf",
    placeholder: true
  }
};

export function formatPortfolioProjects() {
  return portfolio.projects
    .map(
      ({ title, summary, technologies, highlights, details, repository, projectPage }) =>
        [
          title,
          summary,
          `Stack: ${technologies.join(", ")}`,
          ...(highlights ?? []).map((highlight) => `* ${highlight}`),
          ...details.map((detail) => `- ${detail}`),
          ...(repository ? [`Source: ${repository}`] : []),
          ...(projectPage ? [`Project page: ${projectPage}`] : [])
        ].join("\n")
    )
    .join("\n\n");
}
