import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { extractLinks, isExternal, isIgnored, resolveTarget, splitTarget } from "./links.ts";

export interface Issue {
  file: string;
  line: number;
  target: string;
  reason: string;
}

export interface CheckOptions {
  ignore: string[];
  extensions: string[];
}

export interface Report {
  filesChecked: number;
  linksChecked: number;
  issues: Issue[];
}

export const DEFAULT_EXTENSIONS = [".md", ".markdown"];

export function collectMarkdownFiles(root: string, extensions: string[]): string[] {
  const results: string[] = [];
  const pending: string[] = [root];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    if (!existsSync(current)) continue;
    const stat = statSync(current);
    if (stat.isFile()) {
      const lower = current.toLowerCase();
      if (extensions.some((ext) => lower.endsWith(ext.toLowerCase()))) results.push(current);
      continue;
    }
    if (!stat.isDirectory()) continue;
    for (const entry of readdirSync(current)) {
      if (entry === "node_modules" || entry === ".git") continue;
      pending.push(path.join(current, entry));
    }
  }
  return results.sort();
}

export function checkFile(file: string, options: CheckOptions): { issues: Issue[]; links: number } {
  const content = readFileSync(file, "utf8");
  const issues: Issue[] = [];
  let links = 0;
  for (const link of extractLinks(content)) {
    if (isExternal(link.target) || isIgnored(link.target, options.ignore)) continue;
    const { pathPart } = splitTarget(link.target);
    if (pathPart.length === 0) continue;
    links += 1;
    if (!existsSync(resolveTarget(file, pathPart))) {
      issues.push({ file, line: link.line, target: link.target, reason: "missing target" });
    }
  }
  return { issues, links };
}

export function checkTree(root: string, options: CheckOptions): Report {
  const files = collectMarkdownFiles(root, options.extensions);
  const issues: Issue[] = [];
  let linksChecked = 0;
  for (const file of files) {
    const result = checkFile(file, options);
    linksChecked += result.links;
    issues.push(...result.issues);
  }
  return { filesChecked: files.length, linksChecked, issues };
}

export function formatReport(report: Report, root: string): string {
  const lines: string[] = [];
  for (const issue of report.issues) {
    const relative = path.relative(root, issue.file) || issue.file;
    lines.push(`${relative}:${issue.line} ${issue.target} (${issue.reason})`);
  }
  lines.push(`${report.filesChecked} files, ${report.linksChecked} links, ${report.issues.length} broken`);
  return lines.join("\n");
}
