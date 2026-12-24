import { Home, FolderCode, BriefcaseBusiness, GraduationCap, Terminal, Files, BookOpenText, Mail, Layers, BadgeCheck, FileText, Activity, History, Music2, GitBranch, ChartNoAxesCombined, Globe2 } from "lucide-react";

export const desktopApps = [
  { id: "about", label: "About", icon: Home, color: "cyan" },
  { id: "projects", label: "Projects", icon: FolderCode, color: "amber" },
  { id: "earth", label: "Earth Live", icon: Globe2, color: "teal" },
  { id: "experience", label: "Experience", icon: BriefcaseBusiness, color: "violet" },
  { id: "education", label: "Education", icon: GraduationCap, color: "blue" },
  { id: "articles", label: "Articles", icon: BookOpenText, color: "rose" },
  { id: "contact", label: "Contact", icon: Mail, color: "teal" },
  { id: "terminal", label: "Terminal", icon: Terminal, color: "gray" },
  { id: "files", label: "Files", icon: Files, color: "blue" },
  { id: "skills", label: "Skills", icon: Layers, color: "teal" },
  { id: "certifications", label: "Certifications", icon: BadgeCheck, color: "amber" },
  { id: "resume", label: "Resume", icon: FileText, color: "violet" },
  { id: "system", label: "System Monitor", icon: Activity, color: "gray" },
  { id: "music", label: "Music", icon: Music2, color: "gray" },
  { id: "github", label: "GitHub activity", icon: GitBranch, color: "gray" },
  { id: "stats", label: "Developer stats", icon: ChartNoAxesCombined, color: "gray" },
  { id: "timeline", label: "Timeline", icon: History, color: "violet" },
] as const;

export type DesktopApp = (typeof desktopApps)[number];
