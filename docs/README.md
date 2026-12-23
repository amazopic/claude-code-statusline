# Landing — `claude-code-statusline`

The page behaves like a Claude Code session. Scrolling fills the context, the
hero slider uses up the 5-hour limit, and the strip at the bottom of the window
is the script's **real output** for exactly that load. Vanilla HTML / CSS / JS:
**zero build step, zero dependencies**.

## Design rules

- **Weight is fill.** Martian Mono keeps every letter in its cell at any weight,
  so headings work as progress bars: hairline = empty / missing / off, heavy =
  full / present / on. The same rule drives the comparison table, the questions,
  the builder and the toggles.
- **Colour is load.** Page fields go mint → lime → yellow → orange → salmon →
  red from top to bottom, and the hero changes field above 50 % and 70 %.
  Every colour is from the xterm 256 palette.
- **Shape is the bar cell.** Buttons, the slider and the logo are `▰` / `▱`.
- **Nothing imitates the script.** Lines on the page are captured from
  `statusline-bundle.sh`, never written by hand.

## Local preview

The landing uses ES modules (`type="module"`) and `fetch()` — both need an
HTTP server (won't work via `file://`). Pick any of these:

```bash
# Python 3 (built into macOS/Linux)
cd docs && python3 -m http.server 4321
# → open http://localhost:4321/

# Or with npx (if Node is around)
cd docs && npx serve -l 4321 .

# Or PHP (built into macOS, often elsewhere)
cd docs && php -S localhost:4321
```

## Deploy to GitHub Pages

The `docs/` folder is the entire site. To publish:

1. Push to GitHub.
2. **Settings → Pages → Source → Deploy from a branch → `main` / `/docs`.**
3. After ~30s your site is live at
   `https://<your-username>.github.io/claude-code-statusline/`.

## Before publishing, replace `amazopic`

The HTML, sitemap, robots, and JSON-LD reference `amazopic` as a placeholder.
Run from the repo root:

```bash
sed -i '' 's|amazopic|<your-github-username>|g' docs/index.html docs/sitemap.xml docs/robots.txt
```

(On Linux, drop the `''` after `-i`.)

## Custom domain (optional)

1. Buy a domain (e.g. `claudecodestatusline.com`).
2. Create `docs/CNAME` containing the bare domain.
3. In your DNS, point `CNAME` for the chosen subdomain (or `A` records for
   apex) to `<your-username>.github.io`.
4. **Settings → Pages → Custom domain** → set the domain → enable HTTPS.

## File structure

```
docs/
├── index.html              markup, JSON-LD, OG, Twitter, FAQ schemas
├── favicon.svg, apple-touch-icon.png
├── og-image.png            1200×630 social card (source: tools/og-image.html)
├── robots.txt, sitemap.xml, llms.txt, llms-full.txt
├── css/
│   ├── tokens.css          fonts, colours, type scale
│   ├── base.css            reset, fill-up type, buttons, dithered edges
│   └── sections.css        one block per section, then narrow screens
├── js/
│   ├── main.js             language, bottom strip, hero, scroll, /compact
│   ├── meter.js            type that fills up; fits the headline to the screen
│   ├── drum.js             the 82 themes on a drum turned by the scroll
│   ├── builder.js          blocks: toggle, drag, keyboard
│   ├── lines.js            loads the captured lines
│   ├── ansi.js             ANSI escape → HTML
│   ├── themes.js           theme / block / question / comparison data
│   ├── i18n.js, locales/   23 languages, loaded on demand
└── assets/
    ├── fonts/              self-hosted subsets + their OFL licences
    └── lines/              captured output, see below
```

## What you should know

- **Fonts** are self-hosted: Martian Mono, Martian Grotesk, JetBrains Mono
  (all OFL), plus `statusline-cells`, five glyphs (`▰ ▱ ▮ ▯ ⎇`) JetBrains Mono
  lacks. Scripts the display face does not cover use system fonts and fill up
  through opacity.
- **Analytics:** Google Analytics 4 only (measurement id `G-GN8ZDLTY1D`),
  loaded `async`. Pageviews + `language_change` events.
- **Cache busting:** after changing CSS or JS, raise `?v=` in `index.html` and
  the imports, and `ASSET_V` in `js/i18n.js`.
- **Reduced motion:** no intro, no scroll-driven stage, no fold animation.
- **Keyboard:** the limit slider and the line pieces take arrow keys
  (`Delete` removes a piece); themes have a native menu.
- **Languages:** new keys go to `js/i18n.js` first; a missing translation falls
  back to English. In headings, `|` marks the preferred line break for scripts
  without spaces.

## Updating the captured lines

After changing a theme or a block in `statusline-bundle.sh`, run from the repo
root (needs bash, jq, git; about 3 minutes on 12 cores):

```bash
python3 tools/render-site-data.py --jobs 12
```

It renders 82 themes × 2 variants × 101 load levels and every single block in a
throwaway `HOME` and demo repository, and writes `docs/assets/lines/`.

`assets/specimens/*.ansi` belong to the previous version of the page and are no
longer loaded.

## Author / license

- **Author:** Yevgeniy Achin · [amazopic@gmail.com](mailto:amazopic@gmail.com)
- **License:** [Source-Available](../LICENSE) — reuse only with prior
  written permission.
