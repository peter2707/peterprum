import { describe, expect, it } from "vitest";
import { groupProjects } from "@/lib/content/project-groups";

const project = (slug: string, featured: boolean) => ({ slug, featured });

describe("groupProjects", () => {
  it("separates featured projects and keeps their order", () => {
    const { featured, more } = groupProjects([project("a", true), project("b", false), project("c", true)]);
    expect(featured.map((p) => p.slug)).toEqual(["a", "c"]);
    expect(more.map((p) => p.slug)).toEqual(["b"]);
  });
  it("leads with every project when none is featured", () => {
    const { featured, more } = groupProjects([project("a", false), project("b", false)]);
    expect(featured).toHaveLength(2);
    expect(more).toEqual([]);
  });
});
