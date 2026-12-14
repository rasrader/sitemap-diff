# sitemap-diff

A small TypeScript CLI for comparing two sitemap.xml files. It reports added and removed URLs, canonicalizes locations with the WHATWG URL parser, and lists duplicate `<loc>` values separately.

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```

Use `--json` for machine-readable output or `--strict` to exit 1 when the URL sets differ. Parsing uses only Node.js built-ins and does not fetch remote sitemaps.

Run `npm test` to execute the unit tests.
