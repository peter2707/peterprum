// Development content. Replace examples with verified portfolio information in Phase 7.
export const profile = {
  name: "Peter Prum",
  introduction: "Welcome to my portfolio workspace.",
  background: "",
  image: "",
  interests: [] as string[],
  email: "",
  socials: [] as { label: string; url: string }[],
};

export const projects = [
  {
    slug: "workspace-shell",
    title: "Workspace Shell",
    description: "A sample desktop interface with movable windows and a shared application state.",
    technologies: ["React", "TypeScript", "Zustand"],
    status: "Development example",
    featured: true,
    architecture: "A client-side state store tracks window geometry and focus. Reusable views render each application inside a shared shell.",
    challenge: "Keeping window interactions consistent across applications.",
    solution: "Centralise geometry and visibility in a single store and reuse the same window component.",
    github: "",
    live: "",
    screenshot: "",
  },
  {
    slug: "content-service",
    title: "Content Service",
    description: "A sample content API design for publishing structured portfolio entries.",
    technologies: ["Next.js", "TypeScript"],
    status: "Development example",
    featured: false,
    architecture: "Route handlers validate requests and return structured content through a shared data layer.",
    challenge: "Keeping draft content separate from public responses.",
    solution: "Apply publication filters in the server-side data layer.",
    github: "",
    live: "",
    screenshot: "",
  },
];

export const education: { title: string; institution: string; period: string; major: string; coursework: string[]; achievements: string[] }[] = [];
export const experience: { title: string; organisation: string; period: string; responsibilities: string[]; achievements: string[]; technologies: string[] }[] = [];
export const certifications: { title: string; issuer: string; date: string; url: string; image: string }[] = [];

export const skillCategories = [
  "Programming", "Frontend", "Backend", "Cloud computing", "DevOps",
  "Databases", "Networking", "Cybersecurity", "Data engineering", "Machine learning",
].map((name) => {
  const examples: Record<string, string[]> = {
    Programming: ["TypeScript"], Frontend: ["React", "Tailwind CSS"],
    Backend: ["Next.js"], DevOps: ["Git"],
  };
  return { name, skills: examples[name] ?? [] };
});

export const articles = [
  {
    slug: "window-state",
    title: "Managing desktop window state",
    category: "Architecture",
    tags: ["React", "State"],
    state: "published" as "published" | "draft",
    paragraphs: [
      "A desktop interface needs a consistent way to track open windows, their positions and the currently focused application.",
      "A shared store makes these transitions explicit. Each window can retain its normal geometry while a separate mode controls maximisation and snapping.",
    ],
    code: 'type WindowMode = "normal" | "maximized" | "left" | "right";',
  },
  {
    slug: "virtual-files",
    title: "Designing a virtual filesystem",
    category: "Architecture",
    tags: ["Filesystem", "Design"],
    state: "published" as "published" | "draft",
    paragraphs: [
      "A virtual filesystem can represent public content as a tree of directories and files.",
      "A path resolver can navigate that tree while keeping all operations inside the simulated workspace.",
    ],
    code: "",
  },
];

export const timeline: { title: string; period: string; category: string; description: string }[] = [
  { title: "Next.js foundation", period: "Phase 1", category: "Project", description: "Established the App Router, TypeScript and Tailwind foundation." },
  { title: "Desktop design", period: "Phase 2", category: "Project", description: "Created the terrain wallpaper and responsive desktop layout." },
  { title: "Window management", period: "Phase 3", category: "Project", description: "Added shared window state, the dock and the launcher." },
];
