#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { diffSitemaps, formatDiff } from "./diff.ts";
import { parseSitemap } from "./sitemap.ts";

export type CliOptions = {
  oldPath: string;
  newPath: string;
  json: boolean;
  pathsOnly: boolean;
  includeUnchanged: boolean;
  strict: boolean;
  help: boolean;
};

type Writable = {
  write(chunk: string): unknown;
};

const USAGE = `Usage: smdiff [options] <old.xml> <new.xml>

Options:
  --json               print a JSON report
  --paths              print only added and removed locations
  --include-unchanged  include the unchanged count in text output
  --strict             exit 1 when added or removed URLs exist
  -h, --help           show this help
`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    oldPath: "",
    newPath: "",
    json: false,
    pathsOnly: false,
    includeUnchanged: false,
    strict: false,
    help: false,
  };
  const positional: string[] = [];

  for (const arg of argv) {
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--paths") {
      options.pathsOnly = true;
    } else if (arg === "--include-unchanged") {
      options.includeUnchanged = true;
    } else if (arg === "--strict") {
      options.strict = true;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (options.help) {
    return options;
  }
  if (positional.length !== 2) {
    throw new Error("expected two sitemap paths");
  }
  options.oldPath = positional[0];
  options.newPath = positional[1];
  return options;
}

function writePaths(lines: string[], prefix: string, locations: string[]): void {
  for (const loc of locations) {
    lines.push(`${prefix} ${loc}`);
  }
}

export async function run(
  argv: string[],
  stdout: Writable = process.stdout,
  stderr: Writable = process.stderr,
): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`${message}\n\n${USAGE}`);
    return 2;
  }

  if (options.help) {
    stdout.write(USAGE);
    return 0;
  }

  try {
    const [oldXml, newXml] = await Promise.all([
      readFile(options.oldPath, "utf8"),
      readFile(options.newPath, "utf8"),
    ]);
    const oldMap = parseSitemap(oldXml, options.oldPath);
    const newMap = parseSitemap(newXml, options.newPath);
    const diff = diffSitemaps(oldMap, newMap);

    if (options.json) {
      stdout.write(`${JSON.stringify(diff, null, 2)}\n`);
    } else if (options.pathsOnly) {
      const lines: string[] = [];
      writePaths(lines, "+", diff.added);
      writePaths(lines, "-", diff.removed);
      stdout.write(`${lines.join("\n")}\n`);
    } else {
      stdout.write(formatDiff(diff, { includeUnchanged: options.includeUnchanged }));
    }

    if (options.strict && (diff.added.length > 0 || diff.removed.length > 0)) {
      return 1;
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`${message}\n`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
