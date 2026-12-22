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

const { resolvePath, getNode, childrenOf, visitorHome } = load("../src/components/virtual/filesystem.ts");
const { parseCommand, runCommand, completeCommand } = load("../src/components/virtual/commands.ts");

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
  assert.equal(runCommand("rm -rf /", visitorHome, []).tone, "error");
});

test("navigation and file reads use only virtual nodes", () => {
  assert.equal(runCommand("cd projects", visitorHome, []).cwd, visitorHome + "/projects");
  assert.equal(runCommand("cd missing", visitorHome, []).tone, "error");
  assert.match(runCommand("cat about/README.md", visitorHome, []).lines.join("\n"), /Peter Prum/);
  assert.equal(runCommand("cat resume/resume.pdf", visitorHome, []).tone, "error");
});

test("actions are structured and completion is bounded to virtual content", () => {
  assert.deepEqual(runCommand("open projects", visitorHome, []).action, { type: "open", id: "projects" });
  assert.deepEqual(runCommand("theme light", visitorHome, []).action, { type: "theme", theme: "light" });
  assert.equal(runCommand("theme unknown", visitorHome, []).tone, "error");
  assert.equal(completeCommand("cd proj", visitorHome), "cd projects/");
  assert.equal(completeCommand("neof", visitorHome), "neofetch ");
});
