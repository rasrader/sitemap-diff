import type { ParsedSitemap } from "./sitemap.ts";

export type SitemapDiff = {
  added: string[];
  removed: string[];
  unchanged: string[];
  oldDuplicates: string[];
  newDuplicates: string[];
};

export type DiffFormatOptions = {
  includeUnchanged?: boolean;
};

export function diffSitemaps(oldMap: ParsedSitemap, newMap: ParsedSitemap): SitemapDiff {
  const oldLocations = new Set(oldMap.entries.map((entry) => entry.loc));
  const newLocations = new Set(newMap.entries.map((entry) => entry.loc));
  const added = [...newLocations].filter((loc) => !oldLocations.has(loc)).sort();
  const removed = [...oldLocations].filter((loc) => !newLocations.has(loc)).sort();
  const unchanged = [...oldLocations].filter((loc) => newLocations.has(loc)).sort();

  return {
    added,
    removed,
    unchanged,
    oldDuplicates: oldMap.duplicates,
    newDuplicates: newMap.duplicates,
  };
}

export function formatDiff(diff: SitemapDiff, options: DiffFormatOptions = {}): string {
  const lines = [
    `added: ${diff.added.length}`,
    `removed: ${diff.removed.length}`,
  ];

  if (options.includeUnchanged) {
    lines.push(`unchanged: ${diff.unchanged.length}`);
  }
  for (const loc of diff.added) {
    lines.push(`+ ${loc}`);
  }
  for (const loc of diff.removed) {
    lines.push(`- ${loc}`);
  }
  if (diff.oldDuplicates.length > 0 || diff.newDuplicates.length > 0) {
    lines.push(`duplicates: old=${diff.oldDuplicates.length} new=${diff.newDuplicates.length}`);
  }

  return `${lines.join("\n")}\n`;
}
