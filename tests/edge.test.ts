import test from "node:test";
import assert from "node:assert/strict";

import { isIgnored, splitTarget } from "../src/links.ts";

test("splitTarget keeps the path and drops the query", () => {
  assert.deepEqual(splitTarget("./guide.md?v=2#intro"), {
    pathPart: "./guide.md",
    fragment: "intro",
  });
});

test("splitTarget returns an empty path for pure anchors", () => {
  assert.deepEqual(splitTarget("#install"), { pathPart: "", fragment: "install" });
});

test("isIgnored matches configured prefixes", () => {
  assert.equal(isIgnored("https://nodejs.org/api/fs.html", ["http"]), true);
  assert.equal(isIgnored("./local.md", ["http"]), false);
  assert.equal(isIgnored("./local.md", []), false);
});
