/** Splits projects into the ones to lead with and the rest. With none marked as featured, all of them lead. */
export function groupProjects<T extends { featured: boolean }>(projects: T[]) {
  const featured = projects.filter((project) => project.featured);
  return featured.length ? { featured, more: projects.filter((project) => !project.featured) } : { featured: projects, more: [] };
}
