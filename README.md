# L.B ONLINE website

The website for L.B ONLINE (리뱅 온라인), a Minecraft team from Korea: https://www.libang.online

It's a static site with no build step. Cloudflare Pages (project `lb-online`) serves the `main` branch as it is, and every push to `main` goes live.

- `index.html`, `ko.html`: home page
- `team.html`: everyone on the team
- `glyph.html`: the Glyph plugin
- `eclipse.html`, `dongwon.html`, `reability.html`: server pages
- `skkaemok.html`: Skkaemok page, text from Modrinth
- `ko-*.html`: Korean versions
- `404.html`: page not found
- `site.js`: copy button, draggable papers, top bar, language flip, card shuffle, snow, back-to-top button, eclipse
- `img/`: pictures, including the link previews (`og-*.png`)

## The old site

The code for web.libang.online is in the `old-site` branch. That site runs on the Cloudflare Worker `libang-website`, which no longer builds from GitHub. To reconnect it, use these settings:

- Branch: `old-site`
- Build command: `pnpm build`
- Deploy command: `pnpm run deploy`
- Build variables: `NODE_VERSION=24`, `PNPM_VERSION=11.25.0`
