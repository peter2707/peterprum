// Plain text for cards and metadata that cannot contain formatted content.
export function markdownText(value: string) {
  return value.replace(/!?(\[([^\]]*)\])\([^)]*\)/g, "$2")
    .replace(/\*\*([^*]+)\*\*|_([^_]+)_|`([^`]+)`/g, (_, bold, italic, code) => bold || italic || code)
    .replace(/^\s*(?:#{1,6}\s+|[-*]\s+|\d+\.\s+)/gm, "").replace(/\s+/g, " ").trim();
}
