# sitemap-diff

A small TypeScript CLI for comparing two sitemap.xml files. It reports added and removed URLs and lists duplicate `<loc>` values separately.

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```
