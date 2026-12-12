# quinnpollock.net

[![Netlify Status](https://api.netlify.com/api/v1/badges/77bf0856-4f88-45b9-9baf-1b56c74dac63/deploy-status)](https://app.netlify.com/sites/quinnpollocksite/deploys)

Quinn Pollock’s website, built with Astro by Goodbyte.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run build` to
generate the static site in `dist/` and `npm run preview` to serve that build.

The npm override for SVGO 4 uses the patched `css-what` parser. Remove it
when SVGO's dependency tree resolves to `css-what` 8.1.0 or later on its own.

## Writing posts

Add a Markdown file to `src/content/ideas/` or `src/content/projects/`.
The filename determines the URL and is case-sensitive. For example,
`src/content/ideas/example.md` becomes `/ideas/example/`.

```md
---
title: Example
date: 2026-01-01
author: Quinn Pollock
short: A summary for archive pages.
description: A description for search engines and feeds.
image: /assets/images/example.jpg
---

A left-aligned paragraph. {.text}
```

The image is optional. Files in `public/assets/` are served under `/assets/`.
The homepage lists the three newest posts in each category. The Atom and
JSON feeds include the ten newest posts across both categories.

## Netlify

`netlify.toml` sets the build command, publish directory, and Node and Go versions.
The build also runs `npm run build:functions` to compile the Go handlers
from `go-src/` into Linux binaries in `functions/`. To run this step locally,
use Go 1.26 or newer. Netlify uses Go 1.27. The Last.fm
function reads `LAST_FM_KEY` from the Netlify environment at runtime.
Keep the key scoped to Functions in the desired deploy contexts.

Astro’s local servers show the Letterboxd and Last.fm fallback links.
Use a Netlify Deploy Preview to check the live widgets and redirects.
