import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { createRequire } from "node:module";
const load = createRequire(import.meta.url);

// Compile the pure TypeScript modules for Node's built-in test runner.
load.extensions[".ts"] = (module, filename) => {
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  module._compile(source, filename);
};

const { resolvePath, createFilesystem, visitorHome } = load("../src/components/virtual/filesystem.ts");
const development = load("../src/content/development.ts");
const filesystem = createFilesystem({ ...development, profile: { ...development.profile, resume: "/documents/peter-prum-resume.pdf" }, articles: development.articles.filter(a => a.state === "published").map(a => ({ slug: a.slug, title: a.title, category: a.category, tags: a.tags, state: "published", body: a.paragraphs.join("\n\n") + (a.code ? "\n\n```ts\n" + a.code + "\n```" : "") })) });
const { getNode, childrenOf } = filesystem;
const { parseCommand, runCommand, completeCommand } = load("../src/components/virtual/commands.ts");
const execute = (input, cwd, history) => runCommand(input, cwd, history, filesystem);
const complete = (line, cwd) => completeCommand(line, cwd, filesystem);

test("paths resolve within the virtual tree", () => {
  assert.equal(resolvePath("../projects", visitorHome + "/about"), visitorHome + "/projects");
  assert.equal(resolvePath("~/skills"), visitorHome + "/skills");
  assert.equal(resolvePath("../../../../etc"), "/etc");
  assert.equal(getNode("/etc/passwd"), undefined);
  assert.ok(childrenOf(visitorHome).some((node) => node.name === "projects"));
});

test("commands parse quotes and reject incomplete input", () => {
  assert.deepEqual(parseCommand('echo "hello world"'), ["echo", "hello world"]);
  assert.throws(() => parseCommand('echo "hello'), /Unclosed quote/);
  assert.equal(execute("rm -rf /", visitorHome, []).tone, "error");
});

test("navigation and file reads use only virtual nodes", () => {
  assert.equal(execute("cd projects", visitorHome, []).cwd, visitorHome + "/projects");
  assert.equal(execute("cd missing", visitorHome, []).tone, "error");
  assert.match(execute("cat about/README.md", visitorHome, []).lines.join("\n"), /Peter Prum/);
  assert.equal(execute("cat resume/resume.pdf", visitorHome, []).tone, "error");
});

test("actions are structured and completion is bounded to virtual content", () => {
  assert.deepEqual(execute("open projects", visitorHome, []).action, { type: "open", id: "projects" });
  assert.deepEqual(execute("theme light", visitorHome, []).action, { type: "theme", theme: "light" });
  assert.equal(execute("theme unknown", visitorHome, []).tone, "error");
  assert.equal(complete("cd proj", visitorHome), "cd projects/");
  assert.equal(complete("neof", visitorHome), "neofetch ");
});

test("hidden terminal commands remain virtual and absent from completion", () => {
  assert.equal(execute("coffee", visitorHome, []).tone, "success");
  assert.equal(execute("sudo anything", visitorHome, []).tone, undefined);
  assert.equal(complete("coff", visitorHome), "coff");
  assert.deepEqual(execute("open music", visitorHome, []).action, { type: "open", id: "music" });
});

test("secret wallpaper commands return bounded actions", () => {
  for (const [command, style] of [["warp", "fractal"], ["starlight", "quantum"], ["neon", "city"]]) {
    assert.deepEqual(execute(command, visitorHome, []).action, { type: "wallpaper", style });
    assert.equal(complete(command, visitorHome), command);
  }
});
