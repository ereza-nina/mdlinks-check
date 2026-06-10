import path from "node:path";

export interface RawLink {
  target: string;
  text: string;
  line: number;
}

const INLINE_LINK = /(!?)\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g;

export function extractLinks(content: string): RawLink[] {
  const found: RawLink[] = [];
  let inFence = false;
  const lines = content.split("\n");
  lines.forEach((line, index) => {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    INLINE_LINK.lastIndex = 0;
    let match = INLINE_LINK.exec(line);
    while (match !== null) {
      found.push({ target: match[3], text: match[2], line: index + 1 });
      match = INLINE_LINK.exec(line);
    }
  });
  return found;
}

export function isExternal(target: string): boolean {
  if (target.startsWith("#") || target.startsWith("//")) return true;
  return /^[a-z][a-z0-9+.-]*:/i.test(target);
}

export function splitTarget(target: string): { pathPart: string; fragment: string } {
  const hash = target.indexOf("#");
  const withoutFragment = hash === -1 ? target : target.slice(0, hash);
  const fragment = hash === -1 ? "" : target.slice(hash + 1);
  const question = withoutFragment.indexOf("?");
  const pathPart = question === -1 ? withoutFragment : withoutFragment.slice(0, question);
  return { pathPart, fragment };
}

export function isIgnored(target: string, ignore: string[]): boolean {
  return ignore.some((prefix) => prefix.length > 0 && target.startsWith(prefix));
}

export function resolveTarget(filePath: string, pathPart: string): string {
  let decoded = pathPart;
  try {
    decoded = decodeURIComponent(pathPart);
  } catch {
    decoded = pathPart;
  }
  return path.resolve(path.dirname(filePath), decoded);
}
