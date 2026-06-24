import path from "node:path";
import { pathToFileURL } from "node:url";

import { DEFAULT_EXTENSIONS, checkTree, formatReport, type CheckOptions } from "./checker.ts";

export interface CliOptions extends CheckOptions {
  root: string;
  json: boolean;
  help: boolean;
}

export const USAGE = [
  "Usage: mdlinks <path> [options]",
  "",
  "Options:",
  "  --ignore <prefix>  skip targets that start with this prefix (repeatable)",
  "  --ext <suffix>     markdown extension to scan, dot optional (default .md)",
  "  --json             print the report as JSON",
  "  --help             show this message",
].join("\n");

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    root: ".",
    ignore: [],
    extensions: [...DEFAULT_EXTENSIONS],
    json: false,
    help: false,
  };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--ignore") {
      const value = argv[i + 1];
      if (!value) throw new Error("--ignore needs a value");
      options.ignore.push(...value.split(","));
      i += 1;
    } else if (arg === "--ext") {
      const value = argv[i + 1];
      if (!value) throw new Error("--ext needs a value");
      options.extensions = value
        .split(",")
        .map((ext) => (ext.startsWith(".") ? ext : `.${ext}`));
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length > 1) throw new Error("expected at most one path");
  if (positional.length === 1) options.root = path.resolve(positional[0]);
  return options;
}

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`mdlinks: ${(error as Error).message}`);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }
  const report = checkTree(options.root, options);
  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatReport(report, options.root));
  }
  return report.issues.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
