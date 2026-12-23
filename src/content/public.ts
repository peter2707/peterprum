import { defaultSettings } from "@/lib/cms/resources";

export type PublicContent = {
  settings: typeof defaultSettings;
  profile: { name: string; introduction: string; background: string; interests: string[]; email: string; image: string; resume: string; socials: { label: string; url: string }[] };
  projects: { slug: string; title: string; description: string; technologies: string[]; status: string; featured: boolean; architecture: string; challenge: string; solution: string; github: string; live: string; screenshot: string; images?: { src: string; alt: string }[] }[];
  education: { title: string; institution: string; period: string; major: string; coursework: string[]; achievements: string[] }[];
  experience: { title: string; organisation: string; period: string; responsibilities: string[]; achievements: string[]; technologies: string[] }[];
  certifications: { title: string; issuer: string; date: string; url: string; image: string }[];
  skillCategories: { name: string; skills: string[] }[];
  articles: { slug: string; title: string; category: string; tags: string[]; state: "published"; body: string }[];
  timeline: { title: string; period: string; category: string; description: string }[];
};

export const emptyContent: PublicContent = {
  settings: defaultSettings,
  profile: { name: "Peter Prum", introduction: "", background: "", interests: [], email: "", image: "", resume: "", socials: [] },
  projects: [], education: [], experience: [], certifications: [], skillCategories: [], articles: [], timeline: [],
};