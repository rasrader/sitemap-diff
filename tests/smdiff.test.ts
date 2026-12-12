import test from "node:test";
import assert from "node:assert/strict";
import { canonicalizeLoc, parseSitemap, SitemapParseError } from "../src/sitemap.ts";
import { diffSitemaps, formatDiff } from "../src/diff.ts";
import { parseArgs } from "../src/cli.ts";

const OLD = `<?xml version="1.0"?>
<urlset>
  <url><loc>https://alpha.test/a</loc><lastmod>2024-01-01</lastmod></url>
  <url><loc>https://alpha.test/b</loc></url>
</urlset>`;

const NEW = `<?xml version="1.0"?>
<urlset>
  <url><loc>https://alpha.test/b</loc></url>
  <url><loc>https://alpha.test/c</loc></url>
</urlset>`;

test("parses locations and metadata", () => {
  const parsed = parseSitemap(OLD, "old.xml");
  assert.equal(parsed.entries.length, 2);
  assert.equal(parsed.entries[0].loc, "https://alpha.test/a");
  assert.equal(parsed.entries[0].lastmod, "2024-01-01");
  assert.deepEqual(parsed.duplicates, []);
});

test("decodes entities and removes fragments", () => {
  const parsed = parseSitemap(
    `<urlset><url><loc>https://alpha.test/a?x=1&amp;y=2#top</loc></url></urlset>`,
  );
  assert.equal(parsed.entries[0].loc, "https://alpha.test/a?x=1&y=2");
});

test("reports duplicate locations", () => {
  const parsed = parseSitemap(
    `<urlset><url><loc>https://alpha.test/a</loc></url><url><loc>https://alpha.test/a#top</loc></url></urlset>`,
  );
  assert.deepEqual(parsed.duplicates, ["https://alpha.test/a"]);
});

test("rejects documents without a urlset", () => {
  assert.throws(() => parseSitemap("<sitemapindex/>", "index.xml"), SitemapParseError);
});

test("canonicalizes host casing", () => {
  assert.equal(canonicalizeLoc("HTTPS://ALPHA.TEST/a"), "https://alpha.test/a");
});

test("diffs added and removed locations", () => {
  const diff = diffSitemaps(parseSitemap(OLD), parseSitemap(NEW));
  assert.deepEqual(diff.added, ["https://alpha.test/c"]);
  assert.deepEqual(diff.removed, ["https://alpha.test/a"]);
  assert.deepEqual(diff.unchanged, ["https://alpha.test/b"]);
});

test("formats counts and path lines", () => {
  const diff = diffSitemaps(parseSitemap(OLD), parseSitemap(NEW));
  const text = formatDiff(diff, { includeUnchanged: true });
  assert.match(text, /^added: 1$/m);
  assert.match(text, /^removed: 1$/m);
  assert.match(text, /^unchanged: 1$/m);
  assert.ok(text.includes("+ https://alpha.test/c"));
});

test("parses CLI flags and paths", () => {
  const options = parseArgs(["--json", "--strict", "old.xml", "new.xml"]);
  assert.equal(options.json, true);
  assert.equal(options.strict, true);
  assert.equal(options.oldPath, "old.xml");
  assert.equal(options.newPath, "new.xml");
});

test("rejects unknown CLI options", () => {
  assert.throws(() => parseArgs(["--bogus", "a.xml", "b.xml"]), /unknown option/);
});
