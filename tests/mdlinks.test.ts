import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { extractLinks, isExternal, resolveTarget, splitTarget } from "../src/links.ts";
import { checkTree, collectMarkdownFiles, formatReport } from "../src/checker.ts";

test("extractLinks reports inline links and images", () => {
  const content = ["# Title", "", "See [setup](./setup.md) and ![logo](img/logo.svg)."].join("\n");
  const links = extractLinks(content);
  assert.equal(links.length, 2);
  assert.equal(links[0].target, "./setup.md");
  assert.equal(links[0].line, 3);
  assert.equal(links[1].text, "logo");
});

test("extractLinks skips fenced code blocks", () => {
  const content = ["```md", "[gone](./gone.md)", "```", "[kept](./kept.md)"].join("\n");
  const links = extractLinks(content);
  assert.equal(links.length, 1);
  assert.equal(links[0].target, "./kept.md");
});

test("isExternal recognises schemes, anchors, and protocol-relative targets", () => {
  assert.equal(isExternal("https://nodejs.org/api/fs.html"), true);
  assert.equal(isExternal("mailto:maintainers"), true);
  assert.equal(isExternal("//cdn.nodejs.org/app.js"), true);
  assert.equal(isExternal("#install"), true);
  assert.equal(isExternal("./install.md"), false);
});

test("splitTarget strips fragments and queries", () => {
  assert.deepEqual(splitTarget("../api/client.md?raw=1#usage"), {
    pathPart: "../api/client.md",
    fragment: "usage",
  });
});

test("resolveTarget joins the directory of the source file", () => {
  assert.equal(resolveTarget("/docs/guide/setup.md", "../api/client.md"), path.resolve("/docs/api/client.md"));
});

test("checkTree reports missing targets and keeps counts", () => {
  const root = mkdtempSync(path.join(tmpdir(), "mdlinks-"));
  try {
    mkdirSync(path.join(root, "guide"));
    writeFileSync(path.join(root, "guide", "setup.md"), "# Setup\n\nBack to [index](../index.md).\n");
    writeFileSync(path.join(root, "index.md"), "# Index\n\nRead [setup](./guide/setup.md) and [old](./guide/old.md).\n");
    const report = checkTree(root, { ignore: [], extensions: [".md"] });
    assert.equal(report.filesChecked, 2);
    assert.equal(report.linksChecked, 3);
    assert.equal(report.issues.length, 1);
    assert.equal(report.issues[0].target, "./guide/old.md");
    assert.match(formatReport(report, root), /1 broken$/m);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("collectMarkdownFiles skips node_modules", () => {
  const root = mkdtempSync(path.join(tmpdir(), "mdlinks-"));
  try {
    mkdirSync(path.join(root, "node_modules", "pkg"), { recursive: true });
    writeFileSync(path.join(root, "node_modules", "pkg", "readme.md"), "# pkg\n");
    writeFileSync(path.join(root, "notes.markdown"), "# notes\n");
    const files = collectMarkdownFiles(root, [".md", ".markdown"]);
    assert.equal(files.length, 1);
    assert.match(files[0], /notes\.markdown$/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
