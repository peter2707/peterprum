import { describe, expect, it } from "vitest";
import { projectArchitecture } from "@/content/project-architecture";

describe("project architecture diagrams", () => {
  it.each(Object.entries(projectArchitecture))("%s is a valid diagram", (_slug, a) => {
    const ids = new Map(a.nodes.map(node => [node.id, node]));
    expect(ids.size).toBe(a.nodes.length);
    expect(new Set(a.nodes.map(node => `${node.col}:${node.row}`)).size).toBe(a.nodes.length);
    for (const node of a.nodes) {
      expect(node.col).toBeLessThan(a.columns.length);
      expect(node.title.length).toBeLessThanOrEqual(27);
    }
    for (const edge of a.edges) {
      const from = ids.get(edge.from), to = ids.get(edge.to);
      expect(from && to).toBeTruthy();
      // Lines only join neighbours, so they never cross a box.
      const across = Math.abs(from!.col - to!.col), down = Math.abs(from!.row - to!.row);
      expect(across === 1 || (across === 0 && down === 1)).toBe(true);
      expect((edge.label || "").length).toBeLessThanOrEqual(14);
    }
    for (const node of a.nodes) expect(a.edges.some(edge => edge.from === node.id || edge.to === node.id)).toBe(true);
  });
});
