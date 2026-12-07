export type SitemapEntry = {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
};

export type ParsedSitemap = {
  entries: SitemapEntry[];
  duplicates: string[];
};

export class SitemapParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SitemapParseError";
  }
}

const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeCodePoint(code: number, fallback: string): string {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) {
    return fallback;
  }
  return String.fromCodePoint(code);
}

function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const key = entity.toLowerCase();
    if (key.startsWith("#x")) {
      return decodeCodePoint(Number.parseInt(key.slice(2), 16), match);
    }
    if (key.startsWith("#")) {
      return decodeCodePoint(Number.parseInt(key.slice(1), 10), match);
    }
    return ENTITY_MAP[key] ?? match;
  });
}

function extractTag(block: string, name: string): string | undefined {
  const pattern = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i");
  const match = pattern.exec(block);
  return match ? decodeEntities(match[1].trim()) : undefined;
}

export function canonicalizeLoc(value: string): string {
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    url.hash = "";
    return url.href;
  } catch {
    return trimmed;
  }
}

export function parseSitemap(xml: string, source = "<sitemap>"): ParsedSitemap {
  if (!/<urlset\b/i.test(xml)) {
    throw new SitemapParseError(`${source}: missing <urlset>`);
  }

  const entries: SitemapEntry[] = [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const blockPattern = new RegExp(`<url\\b[^>]*>([\\s\\S]*?)</url>`, "gi");
  let match: RegExpExecArray | null;

  while ((match = blockPattern.exec(xml)) !== null) {
    const block = match[1];
    const rawLoc = extractTag(block, "loc");
    if (!rawLoc) {
      throw new SitemapParseError(`${source}: <url> without <loc>`);
    }

    const loc = canonicalizeLoc(rawLoc);
    if (!loc) {
      throw new SitemapParseError(`${source}: empty <loc>`);
    }

    if (seen.has(loc)) {
      duplicates.add(loc);
    } else {
      seen.add(loc);
    }

    entries.push({
      loc,
      lastmod: extractTag(block, "lastmod"),
      changefreq: extractTag(block, "changefreq"),
      priority: extractTag(block, "priority"),
    });
  }

  return { entries, duplicates: [...duplicates].sort() };
}
