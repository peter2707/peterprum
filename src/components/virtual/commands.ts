import type { WindowId } from "../desktop/window-store";
import { displayPath, resolvePath, visitorHome, type VirtualFilesystem } from "./filesystem";

export type TerminalResult = {
  lines: string[];
  tone?: "normal" | "error" | "success";
  cwd?: string;
  action?: { type: "clear" | "exit" } | { type: "open"; id: WindowId } | { type: "theme"; theme: "dark" | "light" } | { type: "wallpaper"; style: "quantum" | "fractal" | "city" };
};

export const commandHelp: Record<string, string> = {
  help: "List available commands",
  ls: "List a directory: ls [path]",
  cd: "Change directory: cd [path]",
  pwd: "Print the current virtual path",
  cat: "Read a virtual file: cat <path>",
  clear: "Clear the terminal",
  tree: "Show a directory tree: tree [path]",
  whoami: "Show the visitor identity",
  hostname: "Show the virtual hostname",
  date: "Show the local date and time",
  echo: "Print text",
  history: "Show this session's command history",
  man: "Describe a command: man <command>",
  about: "Read the profile",
  projects: "List projects",
  education: "Read education entries",
  experience: "Read experience entries",
  skills: "Read skill categories",
  articles: "List published articles",
  certifications: "Read certification entries",
  resume: "Read resume information",
  contact: "Read contact information",
  github: "Show the configured GitHub link",
  linkedin: "Show the configured LinkedIn link",
  socials: "List configured social links",
  open: "Open an application or virtual file: open <name or path>",
  search: "Search virtual file names and content: search <text>",
  theme: "Change the desktop theme: theme <dark|light>",
  neofetch: "Show workspace information",
  exit: "Close this terminal window",
};

export function parseCommand(input: string): string[] {
  const tokens: string[] = [];
  let token = "";
  let quote = "";
  let started = false;
  for (const character of input) {
    if (quote) {
      if (character === quote) quote = "";
      else token += character;
    } else if (character === '"' || character === "'") {
      quote = character;
      started = true;
    } else if (/\s/.test(character)) {
      if (started) { tokens.push(token); token = ""; started = false; }
    } else {
      token += character;
      started = true;
    }
  }
  if (quote) throw new Error("Unclosed quote.");
  if (started) tokens.push(token);
  return tokens;
}

export function runCommand(input: string, cwd: string, history: string[], filesystem: VirtualFilesystem): TerminalResult {
  const { childrenOf, getNode, virtualFiles } = filesystem;
  let tokens: string[];
  try { tokens = parseCommand(input); } catch { return { lines: ["Unclosed quote."], tone: "error" }; }
  const [rawCommand, ...args] = tokens;
  const command = rawCommand?.toLowerCase();
  const path = args[0] || ".";
  const error = (message: string): TerminalResult => ({ lines: [message], tone: "error" });
  if (!command) return { lines: [] };
  const surprises: Record<string, string[]> = {
    coffee: ["   ( (", "    ) )", "  .______.", "  |      |]", "  \\______/", "Coffee break complete."],
    fortune: ["A small, well-tested change goes a long way."],
    matrix: ["01 10 01 11", "10 01 11 00", "11 00 10 01"],
  };
  const secrets = { warp: "fractal", starlight: "quantum", neon: "city" } as const;
  if (Object.hasOwn(secrets, command)) {
    const style = secrets[command as keyof typeof secrets];
    return { lines: ["Secret unlocked: " + style + "."], tone: "success", action: { type: "wallpaper", style } };
  }
  if (Object.hasOwn(surprises, command)) return { lines: surprises[command], tone: "success" };
  if (command === "sudo") return { lines: ["This virtual workspace has no elevated shell."] };
  if (!Object.hasOwn(commandHelp, command)) return error(`Command not found: ${command}. Type help for commands.`);
  if (command === "help") return { lines: ["Available commands", ...Object.keys(commandHelp).join("  ").match(/.{1,65}(?:\s|$)/g) ?? []] };
  if (command === "clear" || command === "exit") return { lines: [], action: { type: command } };
  if (command === "pwd") return { lines: [cwd] };
  if (command === "whoami") return { lines: ["visitor"] };
  if (command === "hostname") return { lines: ["portfolio"] };
  if (command === "date") return { lines: [new Date().toLocaleString()] };
  if (command === "echo") return { lines: [args.join(" ")] };
  if (command === "history") return { lines: history.map((entry, index) => `${index + 1}  ${entry}`) };
  if (command === "man") return args[0] && Object.hasOwn(commandHelp, args[0])
    ? { lines: [`${args[0]} — ${commandHelp[args[0]]}`] } : error("Usage: man <command>");
  if (command === "theme") return args[0] === "dark" || args[0] === "light"
    ? { lines: [`Theme set to ${args[0]}.`], tone: "success", action: { type: "theme", theme: args[0] } }
    : error("Usage: theme <dark|light>");
  if (command === "neofetch") return { tone: "success", lines: [
    "  /\\   peterprum", " /__\\  ──────────", " /  \\  User: visitor",
    "/____\\ Shell: virtual", "       Workspace: peterprum", "       Runtime: browser",
  ] };
  if (command === "ls" || command === "cd" || command === "cat" || command === "tree") {
    const target = resolvePath(command === "cd" && !args.length ? visitorHome : path, cwd);
    const node = getNode(target);
    if (!node) return error(`${command}: ${path}: No such file or directory`);
    if (command === "cat") {
      if (!args.length) return error("Usage: cat <path>");
      if (node.kind === "directory") return error(`cat: ${path}: Is a directory`);
      if (node.download) return error(`cat: ${path}: Binary document. Use open or Files.`);
      return { lines: (node.text || "").split("\n") };
    }
    if (node.kind !== "directory") return error(`${command}: ${path}: Not a directory`);
    if (command === "cd") return { lines: [], cwd: target };
    if (command === "ls") return { lines: [childrenOf(target).map((entry) => entry.name + (entry.kind === "directory" ? "/" : "")).join("  ")] };
    const lines = [displayPath(target)];
    function walk(parent: string, prefix: string) {
      const children = childrenOf(parent);
      children.forEach((entry, index) => {
        const last = index === children.length - 1;
        lines.push(prefix + (last ? "└── " : "├── ") + entry.name);
        if (entry.kind === "directory") walk(entry.path, prefix + (last ? "    " : "│   "));
      });
    }
    walk(target, "");
    return { lines };
  }
  if (command === "open") {
    if (!args[0]) return error("Usage: open <application or path>");
    const appIds: WindowId[] = ["home", "about", "projects", "education", "experience", "skills", "articles", "certifications", "resume", "contact", "timeline", "terminal", "files", "system", "music", "github", "stats", "appearance"];
    const id = appIds.find((item) => item === args[0].toLowerCase()) ?? getNode(args[0], cwd)?.app;
    return id ? { lines: [`Opening ${id}.`], action: { type: "open", id } } : error(`open: ${args[0]}: Application or file not found`);
  }
  if (command === "search") {
    if (!args.length) return error("Usage: search <text>");
    const query = args.join(" ").toLowerCase();
    const matches = [...virtualFiles.values()].filter((node) => node.kind === "file"
      && (node.name + " " + (node.text || "")).toLowerCase().includes(query));
    return { lines: matches.length ? matches.map((node) => displayPath(node.path)) : ["No matches."] };
  }
  if (command === "github" || command === "linkedin" || command === "socials") {
    const text = getNode("contact/README.md")?.text || "";
    const socialLines = text.split("\n").filter((line) => line.includes(" | "));
    const filtered = command === "socials" ? socialLines : socialLines.filter((line) => line.toLowerCase().startsWith(command + " | "));
    return { lines: filtered.length ? filtered : ["No matching social links configured."] };
  }
  const node = getNode(`${command}/README.md`);
  return node?.text ? { lines: node.text.split("\n") } : error("Content unavailable.");
}

export function completeCommand(line: string, cwd: string, filesystem: VirtualFilesystem): string {
  const { childrenOf } = filesystem;
  const match = line.match(/^(.*?)([^\s]*)$/);
  if (!match) return line;
  const [, prefix, fragment] = match;
  const candidates = prefix.trim() === ""
    ? Object.keys(commandHelp).filter((name) => name.startsWith(fragment))
    : (() => {
      const slash = fragment.lastIndexOf("/");
      const base = slash >= 0 ? fragment.slice(0, slash + 1) : "";
      const partial = fragment.slice(slash + 1);
      const parent = resolvePath(base || ".", cwd);
      return childrenOf(parent).filter((node) => node.name.startsWith(partial))
        .map((node) => base + node.name + (node.kind === "directory" ? "/" : ""));
    })();
  return candidates.length === 1 ? prefix + candidates[0] + (candidates[0].endsWith("/") ? "" : " ") : line;
}
