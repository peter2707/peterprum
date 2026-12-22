import { describe, expect, test } from "vitest";
import { createFilesystem, resolvePath, visitorHome } from "@/components/virtual/filesystem";
import { completeCommand, parseCommand, runCommand } from "@/components/virtual/commands";
import { emptyContent } from "@/content/public";

const fs = createFilesystem({ ...emptyContent,
  projects: [{ slug: "sample", title: "Sample", description: "Example", technologies: [], status: "development", featured: false,
    architecture: "", challenge: "", solution: "", github: "", live: "", screenshot: "" }],
  articles: [{ slug: "notes", title: "Notes", category: "General", tags: [], state: "published", body: "# Notes" }],
});
const run = (command: string) => runCommand(command, visitorHome, [], fs);

describe("virtual workspace", () => {
  test("normalizes paths without accessing the host", () => {
    expect(resolvePath("../../../../etc")).toBe("/etc");
    expect(fs.getNode("/etc/passwd")).toBeUndefined();
    expect(fs.childrenOf("/").map(n => n.name)).toEqual(["home"]);
    expect(fs.childrenOf("~/projects").map(n => n.name)).toContain("sample.md");
  });
  test("parses and bounds commands", () => {
    expect(parseCommand('echo "hello world"')).toEqual(["echo", "hello world"]);
    expect(() => parseCommand('echo "unfinished')).toThrow();
    expect(run("rm -rf /").tone).toBe("error");
    expect(run("cat articles/notes.md").lines.join("\n")).toContain("# Notes");
    expect(run("cd projects").cwd).toBe(visitorHome + "/projects");
    expect(run("open projects").action).toEqual({ type: "open", id: "projects" });
    expect(run("theme light").action).toEqual({ type: "theme", theme: "light" });
    expect(completeCommand("cd proj", visitorHome, fs)).toBe("cd projects/");
  });
  test("indexes directory children once", () => {
    expect(fs.childrenOf("~/projects")).toBe(fs.childrenOf("~/projects"));
    expect(run("tree projects").lines.join("\n")).toContain("sample.md");
    expect(run("search Sample").lines.join("\n")).toContain("sample.md");
  });
});