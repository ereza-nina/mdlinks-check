# mdlinks-check

Docs drift. A page gets renamed, an image moves, and the relative links in the
Markdown quietly rot until someone clicks one. `mdlinks-check` walks a
directory of Markdown files and checks that every relative link and image
target actually exists on disk.

## What it does

- Scans `.md` and `.markdown` files under the given path, skipping `node_modules` and `.git`.
- Extracts inline links and images (`[text](./doc.md)`, `![alt](./img.png)`).
- Skips anything with a scheme (`https:`, `mailto:`), protocol-relative `//` targets, and bare `#anchors`.
- Ignores targets that start with a prefix passed to `--ignore`.
- Strips `?query` and `#fragment` before resolving the path on disk.
- Decodes percent-encoded targets, so `my%20notes.md` is checked as `my notes.md`.
- Lines inside fenced code blocks are not treated as links.
- Prints `file:line target (missing target)` per problem, then a one-line summary.
- Exits 0 when everything resolves, 1 when something is broken, 2 on bad usage.

## Usage

    node --experimental-strip-types src/cli.ts docs/

Sample output:

    docs/guide/setup.md:12 ../api/old.md (missing target)
    docs/index.md:4 ./images/logo.svg (missing target)
    2 files, 9 links, 2 broken

Skip external targets when you keep them in the same list:

    node --experimental-strip-types src/cli.ts docs/ --ignore http --ignore mailto

`--json` prints the same report as a JSON object, and `--ext .mdx` widens the scan.

## Caveats

- Reference-style links (`[text][ref]`) are not resolved.
- Only triple-backtick fences are tracked; indented code blocks are scanned as prose.
- A directory target counts as resolved when the directory exists; no `index.md` lookup is attempted.

## Tests

    node --experimental-strip-types --test tests/
