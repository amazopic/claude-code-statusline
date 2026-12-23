# Changelog

All notable changes to **claude-code-statusline**.

**Versioning policy — CalVer `YYYY.MM.DD`.** The version lives in `VERSION=` inside
`statusline-bundle.sh` and is what `~/.claude/status-line.sh update` compares against
upstream; the date instantly tells you how stale an install is. A second release on
the same day appends a micro suffix: `YYYY.MM.DD.1`, `.2`, …
Docs-/site-only changes do not bump the bundle version. Every release is also a git
tag `vYYYY.MM.DD` and a [GitHub Release](https://github.com/amazopic/claude-code-statusline/releases).

---

## [2026.12.22] — 2026-12-22

### Fixed
- **Context % no longer contradicts the token counts.** The line could read
  `49% ████▉░░░░░ 196.0K/1000K` when 196K of 1000K is 20%. Since Claude Code
  2.1.336 `context_window.used_percentage` is a share of the *auto-compact*
  window (about 400K by default on 1M models), while the size printed next to
  it is the model's full window. The percentage is now computed from the token
  counts, in the bundle, `statusline.sh`, all 40 standalone examples and the
  `BLOCKS.md` snippets.
- **Standalone examples (`examples/*.sh`)**: they assumed a 200K window unless
  the model id carried `[1m]`, so current 1M models showed ~5× the real usage
  (97% instead of 20%). They now read `context_window` like the bundle does.
- **Standalone examples showed made-up rate limits**: `5h: 15%` / `7d: 5%` were
  hardcoded sample values. They now show the real ones, or nothing.
- Models without effort levels printed raw JSON (`🤖 {"enabled": true}`, broken
  over three lines). They now show `on` / `off`.
- `tokens-session` and the API-mode `tokens:` fallback showed the current
  context size instead of the session total. The total is summed from the
  transcript again, now counting each message once: Claude Code repeats the
  same usage on every content block, which used to inflate the sum.
- `5h: —%` is no longer printed for a window Claude Code did not send.
- `BLOCKS.md`: the `time-active` / `time-wall` snippets failed with "bad
  substitution", and the `limits` snippet still printed decimal countdowns.

### Added
- **`♻ 49%` — auto-compact proximity**, in every theme and in the `context`
  block. Shown only when it differs from the context percentage. Colors, icons
  and theme moods follow the higher of the two numbers, so warnings fire before
  Claude Code compacts.
- **4 new blocks** (30 total): `autocompact`, `cache` (prompt-cache hit ratio,
  plus `cold` once it has expired), `session` (session name), `fast`.
- Spend-limit meter (`spend{12d 3h}: 62%`) behind a Claude apps gateway.

### Changed
- Percentages are rounded instead of truncated, as Claude Code does.
- Samples, previews and docs use current model names. All 165 site specimens
  and 41 `screenshots/` captures were re-rendered.
- `llms-full.txt` is rebuilt from the current README, BLOCKS and examples docs.
- **New landing page.** It behaves like a session: scrolling fills the context,
  a slider uses up the 5-hour limit, and a status line at the bottom shows the
  script's real output for that load in any of the 82 themes. Self-hosted fonts,
  all 23 languages. `tools/render-site-data.py` captures the lines.

## [2026.07.26.2] — 2026-07-26

### Changed
- **Reset countdown now steps down to smaller units.** Instead of one decimal
  unit (`5h{1.1h}` / `7d{1.1d}`) each window shows a compound duration —
  `5h{1h 6m}` / `7d{1d 2h}`: days+hours under a week, hours+minutes under a
  day, plain minutes under an hour (`45m`), `<1m` at the very end. A zero
  second component is dropped (`2d`, `5h`). No decimals, no mental math.
- The countdown is now computed with plain shell arithmetic instead of `awk`,
  so it is also immune to comma-decimal locales by construction.

## [2026.07.26.1] — 2026-07-26

### Changed
- Default theme is now `hard-worker` (was `minimal`) — fresh installs and
  `~/.claude/status-line.sh reset` fall back to it.

## [2026.07.26] — 2026-07-26

### Changed
- `hard-worker`: the verbose git labels are now three-letter abbreviations
  (`●N cmt · ✚N mdf · ↑N psh · ↓N pll`), and the **session cost** (`0.42$`) is
  shown again at the end of the line.

## [2026.07.21] — 2026-07-21

### Added
- **`hard-worker` theme (82 total)** — a heads-down productivity dashboard:
  model · context · folder, then a **verbose git block** spelling out staged
  vs modified files and the commit direction (`●2 staged · ✚3 modified · ↑2 to
  push · ↓1 to pull`), the 5h/7d limits, a **gold-highlighted effort /
  output-style** marker, and the **session LOC accepted** (`LOC +512 −128`,
  from `cost.total_lines_*`). Drops the cost and per-message-token blocks.
  Detailed + compact → **164 specimens**.

## [2026.06.14] — 2026-06-14

### Added
- **Two calm themes (81 total)** — `muted` and `mono`: the git-aware
  `developer` dashboard, recolored. `muted` keeps every block but swaps the
  bright bold palette for soft desaturated tones; `mono` drops color entirely
  for a grayscale ramp where **brightness encodes context load** (dim while
  idle, near-white as the window fills). Both go emoji-free — calm gauge glyphs
  (`◔◑◕●`) and a quiet `◇` effort marker instead of 🚀/🔥/🤖. Each ships a
  detailed and a compact variant (**162 specimens**).

### Changed
- The `developer` dashboard body was factored into a shared `_dev_body` helper
  reused by `developer`/`muted`/`mono`; `developer`'s output is byte-for-byte
  unchanged. Two render globals (`THINK_ICON`, `LIM_WARN`) let calm themes go
  emoji-free without affecting any existing theme.

### Fixed
- Stale counts: og-image social card said **19 BLOCKS** (now 26); bundle header
  subcounts (Auto 15→16, Anime 3→2, Practical/Classic 19→20) brought in line
  with the actual theme arrays.

## [2026.06.07] — 2026-06-07

### Added
- **Payload-first context engine**: context %, window size and token usage now read
  the official `context_window.*` object Claude Code pipes on stdin (single `jq`
  call); the transcript scan remains as a fallback for older Claude Code versions.
  Session tokens and wall-time are payload-first too (`cost.total_duration_ms`).
- **7 new blocks** (26 total): `lines` (+156 −23 session diff), `pr` (number +
  review state), `worktree`, `vim` (mode), `agent` (subagent name), `repo`
  (owner/name), `api-time`. All hide silently when the payload lacks their data.
- **4 new languages** — ไทย (th), עברית (he, RTL), বাংলা (bn), اردو (ur, RTL) —
  **23 languages total**, full README mirrors included.
- **Lazy i18n**: the 352 KB all-locales dictionary was split into a 20 KB core
  (English fallback inline) + 22 per-locale chunks fetched on demand via dynamic
  import. Initial dictionary payload dropped ~94 %.
- `statusLine.refreshInterval: 30` documented across all install snippets, Claude
  prompts and FAQ — keeps the reset countdown ticking while the session is idle.

### Fixed
- Practical/Classic category header said 19; the group has 18 themes (all docs).
- llms pairs: stale version string and an incorrect “158 standalone variants”
  claim for `examples/` (the folder ships 40 standalone scripts for the 20 classic
  themes; the other 59 themes live in the bundle).

### Performance
- Rendering with a 50 000-line transcript: **~91 s → ~0.09 s** on modern payloads
  (the transcript is no longer read when `context_window` is present).

## [2026.06.06] — 2026-06-07

### Added
- **Reset countdown** — the headline feature: `5h{1.1h}: 1% 7d{1.1d}: 0%` shows a
  live countdown to each rate-limit window reset, read from
  `rate_limits.*.resets_at`; gracefully falls back to plain `5h: 1%` when absent.
  Predictability of work — distribute your productivity.
- **7 new languages** — Português (pt-BR), Türkçe, Bahasa Indonesia, Tiếng Việt,
  हिन्दी, 繁體中文 (zh-tw), Polski — 19 total at that point.
- Locale guard (`unset LC_ALL; export LC_NUMERIC=C`) in every renderer and example:
  decimal dot guaranteed under comma-decimal locales (de_DE, ru_RU, …).

### Fixed
- Repo-wide stale-count sweep: 18→19 blocks narrative, 40/72→79 themes leftovers,
  canonical install path `~/.claude/status-line.sh`, og-image social card
  (40→79 themes, OPEN SOURCE→SOURCE-AVAILABLE), dead `specimenCaptions` export,
  `/statusline` cheat-sheet expanded from 20 to all 79 themes.

## [2026.05.09] — 2026-05-09 … 2026-05-10

### Added
- **CalVer + in-place self-update**: `~/.claude/status-line.sh update` fetches the
  upstream bundle, validates it, keeps a timestamped backup and preserves the theme
  config (introduced in the run-up, 2026-05-04).
- **+59 themes** (79 total / 158 variants): 16 auto brands, 8 scientists, more
  anime, 8 Marvel, 10 operating systems, 7 world religions.
- **Arabic (RTL)** — 12th language; full RTL handling on the landing page.
- Unified info tail (`_ext_tail`): every theme shows the same tokens/folder/git/
  limits/thinking dashboard after its branded intro.
- `jq` precheck with install hints; correct API-mode fallback (session tokens when
  the payload carries no subscription limits).
- Vibe-chill install (single Claude Code prompt), hero limits panel, GA4.

### Fixed
- Lighthouse accessibility pass (contrast/aria/headings/touch targets, A11y 85→96).
- Stale numbers swept across SEO, localized READMEs and JSON-LD.

## [2026.05.02] — Initial release

- Status line engine: context bar with fractional cells, session cost, per-message
  tokens, git branch + dirty/ahead/behind, time-on-task, model name with `(1M)`
  indicator, 5h/7d limit slots.
- 20 themes × 2 variants (40), 18-block compose-your-own guide (BLOCKS.md),
  standalone example scripts + pre-rendered ANSI previews.
- Editorial-style landing page (GitHub Pages) in 11 languages with live specimens.

[2026.07.26.2]: https://github.com/amazopic/claude-code-statusline/compare/v2026.07.26.1...v2026.07.26.2
[2026.07.26.1]: https://github.com/amazopic/claude-code-statusline/compare/v2026.07.26...v2026.07.26.1
[2026.07.26]: https://github.com/amazopic/claude-code-statusline/compare/v2026.07.21...v2026.07.26
[2026.07.21]: https://github.com/amazopic/claude-code-statusline/compare/v2026.06.14...v2026.07.21
[2026.06.14]: https://github.com/amazopic/claude-code-statusline/compare/v2026.06.07...v2026.06.14
[2026.06.07]: https://github.com/amazopic/claude-code-statusline/releases/tag/v2026.06.07
[2026.06.06]: https://github.com/amazopic/claude-code-statusline/compare/v2026.05.09...v2026.06.06
[2026.05.09]: https://github.com/amazopic/claude-code-statusline/compare/v2026.05.02...v2026.05.09
[2026.05.02]: https://github.com/amazopic/claude-code-statusline/releases/tag/v2026.05.02
