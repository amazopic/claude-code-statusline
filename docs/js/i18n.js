// ─────────────────────────────────────────────────────────────────────
// i18n — thin core. English dictionary is the permanent inline fallback.
// All other locales are lazy-loaded per-code chunks from ./locales/<code>.js
// ─────────────────────────────────────────────────────────────────────

export const ASSET_V = '30';

export const supportedLocales = [
  { code: 'en',   label: 'English',     native: 'English'    },
  { code: 'ru',   label: 'Russian',     native: 'Русский'    },
  { code: 'fr',   label: 'French',      native: 'Français'   },
  { code: 'de',   label: 'German',      native: 'Deutsch'    },
  { code: 'uk',   label: 'Ukrainian',   native: 'Українська' },
  { code: 'sl',   label: 'Slovenian',   native: 'Slovenščina'},
  { code: 'it',   label: 'Italian',     native: 'Italiano'   },
  { code: 'es',   label: 'Spanish',     native: 'Español'    },
  { code: 'zh',   label: 'Chinese',     native: '中文'        },
  { code: 'ja',   label: 'Japanese',    native: '日本語'      },
  { code: 'ko',   label: 'Korean',      native: '한국어'      },
  { code: 'ar',   label: 'Arabic',      native: 'العربية',     rtl: true },
  { code: 'pt',   label: 'Portuguese',  native: 'Português'  },
  { code: 'tr',   label: 'Turkish',     native: 'Türkçe'     },
  { code: 'id',   label: 'Indonesian',  native: 'Bahasa Indonesia' },
  { code: 'vi',   label: 'Vietnamese',  native: 'Tiếng Việt' },
  { code: 'hi',   label: 'Hindi',       native: 'हिन्दी'       },
  { code: 'zh-tw',label: 'Chinese (Traditional)', native: '繁體中文' },
  { code: 'pl',   label: 'Polish',      native: 'Polski'     },
  { code: 'th',   label: 'Thai',        native: 'ไทย' },
  { code: 'he',   label: 'Hebrew',      native: 'עברית',     rtl: true },
  { code: 'bn',   label: 'Bengali',     native: 'বাংলা' },
  { code: 'ur',   label: 'Urdu',        native: 'اردو',      rtl: true },
];

export const defaultLocale = 'en';

// ─── English dictionary — eternal fallback, always resident ──────────────
const en = {
  "meta.title": "Claude Code Status Line — Limit control · 82 themes · CLI",
  "meta.description": "Drop-in replacement for the Claude Code default status line. Track 5h/7d rate limits in real time, watch context fill, see session cost — never blow past the window. 82 themes, 30 blocks, /statusline slash command.",
  "lang.label": "Language",
  "hero.limits.label5h": "5-hour limit",
  "hero.context.tip_compacted": "✓ Just compacted — sharp again.",
  "hero.cta.install": "Install in 30s",
  "hero.title": "See the limit coming.",
  "hero.lede": "One bash file replaces the default line at the bottom of Claude Code. It shows how much of your 5-hour and 7-day limits is used, when they reset, how full the context is and what the session costs.",
  "hero.drag": "Drag to use up the limit",
  "hero.reset": "resets in {t}",
  "hero.themes": "See all 82 themes",
  "hero.strip": "The line below is the real script. Its context is how far you have scrolled.",
  "nav.themes": "Themes",
  "nav.build": "Builder",
  "nav.install": "Install",
  "nav.faq": "Questions",
  "read.title": "How to read it",
  "read.model.h": "Model",
  "read.model.d": "The model that is answering right now.",
  "read.context.h": "Context",
  "read.context.d": "How much of the model's full window is in use. The bar moves in steps of 1.25%, so small changes show too.",
  "read.compact.h": "Auto-compact",
  "read.compact.d": "How close the session is to being compacted. On 1M models that starts at about 400K tokens by default, long before the window is full.",
  "read.limits.h": "Limits",
  "read.limits.d": "What you have used of the 5-hour and 7-day limits, and the time until each one resets. Above 50% a ⚠️ appears.",
  "read.git.h": "Git",
  "read.git.d": "The branch, the number of changed files, and commits ahead of and behind the remote.",
  "read.cost.h": "Cost",
  "read.cost.d": "What this session has cost so far, in US dollars.",
  "read.effort.h": "Effort",
  "read.effort.d": "The effort level Claude is working at.",
  "themes.title": "82 themes",
  "themes.jump": "Go to a theme",
  "themes.wear": "Use on this page",
  "themes.worn": "In use on this page",
  "build.intro": "Click a block to add or remove it. Drag the pieces of the line to put them in order.",
  "install.hand": "Or by hand",
  "end.title": "Context is full.",
  "end.body": "You have scrolled to 100%. This is where Claude Code would compact the conversation.",
  "strip.next": "Next theme",
  "specimens.detailed": "Detailed",
  "specimens.compact": "Compact",
  "compare.title": "vs. the default<br/>status line",
  "compare.col.feature": "Capability",
  "compare.col.default": "Default Claude Code",
  "compare.col.ours": "This project",
  "compare.yes": "yes",
  "compare.no": "no",
  "recipe.title": "Compose<br/>your own",
  "recipe.empty.preview": "// add blocks to see your status line",
  "vibe.title": "Why touch a terminal<br/>when you have <em>Claude Code</em>?",
  "vibe.intro": "Paste this one prompt into your Claude Code session. Say \"y\" when it asks for permission. Done.",
  "vibe.prompt": "Install claude-code-statusline by amazopic for me. First make sure jq is installed (run `which jq`) — if missing, install it for the platform: `sudo apt-get install -y jq` (Ubuntu/Debian), `sudo dnf install -y jq` (Fedora), `brew install jq` (macOS), `sudo apk add jq` (Alpine). Then read ~/.claude/settings.json — if it has a statusLine.command pointing to an existing file (e.g. ~/.claude/status-line.sh or another path), back up that file by appending .bak (overwrite any existing .bak). Also if ~/.claude/status-line.sh already exists, back it up the same way. Then clone github.com/amazopic/claude-code-statusline, copy statusline-bundle.sh to ~/.claude/status-line.sh and make it executable, also copy commands/statusline.md to ~/.claude/commands/. Update ~/.claude/settings.json so statusLine is { type: \"command\", command: \"<absolute path to ~/.claude/status-line.sh>\", \"refreshInterval\": 30 }. Finally run ~/.claude/status-line.sh use hard-worker to test the hard-worker theme and tell me to restart Claude Code.",
  "install.title": "Install in 30 seconds",
  "install.step1.title": "Clone &amp; copy",
  "install.step2.title": "Pick a theme",
  "install.step3.title": "Wire it up",
  "install.step3.desc": "Tell Claude Code about it in <code>settings.json</code>, restart.",
  "install.codelabel.slash": "Optional: <code>/statusline</code> slash command",
  "install.refreshTip": "refreshInterval: 30 re-runs the line every 30 seconds even while the session is idle — keeps the reset countdown (5h{1h 6m}), the time tracker and post-reset flips live. 30 is a sensible default; 60 is battery-frugal; omit to refresh on events only (new assistant message, /compact, vim toggle).",
  "faq.title": "Frequently<br/>Asked",
  "faq.q.limits": "Why is the 5h / 7d limit display the headline feature?",
  "faq.a.limits": "Because it's the #1 thing users complain about after buying a Claude plan: the default Claude Code status line gives you <strong>zero visibility</strong> into your 5-hour and 7-day rate limits. You only find out you hit them when Claude refuses to respond mid-task. This script reads <code>limits</code> data from the live JSON, renders both meters in real time, and triggers a ⚠️ visual alert when you cross 50 % — so you can plan your session before you crash into the wall.",
  "faq.q.what": "What is \"Claude Code Status Line\"?",
  "faq.a.what": "A bash-based replacement for the default status line in <a href=\"https://claude.com/claude-code\">Claude Code</a> (Anthropic's CLI). It turns the bottom-of-screen line into a real dashboard: model, context %, progress bar, session cost, <strong>5h / 7d limits</strong>, git status, time-on-task, and more.",
  "faq.q.install": "How is it installed?",
  "faq.a.install": "Copy <code>statusline-bundle.sh</code> to <code>~/.claude/status-line.sh</code>, <code>chmod +x</code>, then point Claude Code's <code>~/.claude/settings.json</code> <code>statusLine.command</code> at that path. Full instructions are in the install section above.",
  "faq.q.update": "How do I update to the latest version?",
  "faq.a.update": "Run <code>~/.claude/status-line.sh update</code>. It fetches the latest bundle from GitHub, creates a timestamped backup (<code>~/.claude/status-line.sh.bak.&lt;YYYYMMDD-HHMMSS&gt;</code>), and preserves your theme config. Restart Claude Code afterwards. Check what you have with <code>~/.claude/status-line.sh version</code>.",
  "faq.q.1m": "Does it support the 1M context window models?",
  "faq.a.1m": "Yes. The window size comes from Claude Code itself: <code>Opus 5.6 … 20% ██░░░░░░░░ 196.0K/1000K ♻ 49%</code>. The percentage is the share of the model's full window; <code>♻ 49%</code> shows how close the session is to auto-compaction, which on 1M models starts at about 400K tokens by default. The marker is hidden when both numbers match.",
  "faq.q.models": "What models does it work with?",
  "faq.a.models": "Any model Claude Code supports — Opus 5.6, Sonnet 5.6, Haiku 5.5, Fable 5.2, etc. The script reads <code>model.display_name</code> and <code>model.id</code> from stdin JSON; it doesn't hardcode model names.",
  "faq.q.customize": "Can I customize colors, themes, or add my own?",
  "faq.a.customize": "Yes, in three ways: pick one of the <strong>164 ready-made variants</strong> under “Themes”, put your own line together from <strong>blocks</strong> in the “Builder”, or edit the colors and the bar style in <code>statusline.sh</code>.",
  "faq.q.perf": "Will it slow down Claude Code?",
  "faq.a.perf": "No. Each render runs once per status redraw, parses the piped JSON with <code>jq</code>, optionally <code>grep</code>s the latest line of the transcript, and prints. Typical render is ≤ 50 ms even with the time-tracker enabled.",
  "faq.q.jq": "Does it work without jq?",
  "faq.a.jq": "<code>jq</code> is required — it parses the JSON Claude Code sends on stdin. Install via <code>brew install jq</code> (macOS), <code>apt install jq</code> (Debian/Ubuntu), or <code>choco install jq</code> (Windows).",
  "faq.q.win": "Does it work on Windows?",
  "faq.a.win": "Yes, in any environment that runs <code>bash</code> 4+ and <code>jq</code> — Git Bash, WSL, MSYS2, Cygwin. Pure CMD/PowerShell aren't supported.",
  "faq.q.conf": "Where is the configuration stored?",
  "faq.a.conf": "<code>~/.claude/statusline.conf</code> — a tiny shell-sourced file written by the bundle's CLI (<code>statusline.sh use &lt;theme&gt;</code>, etc.). Persists across restarts.",
  "faq.q.free": "Is it free? Can I use it commercially?",
  "faq.a.free": "Personal local use is free — see the <a href=\"https://github.com/amazopic/claude-code-statusline/blob/main/LICENSE\">Source-Available License</a>. Any reuse, redistribution, fork, or inclusion in another project requires <strong>prior written permission</strong> from the author. Reasonable requests for personal, educational, and non-commercial use are typically granted.",
  "faq.q.time": "How does the human-hours tracker work?",
  "faq.a.time": "The <strong>time</strong> theme reads timestamps from the JSONL transcript and reports two durations: <strong>active</strong> (sum of inter-message gaps shorter than 5 minutes) and <strong>wall</strong> (total span from first to last message). The 5-minute idle threshold is configurable.",
  "faq.q.revert": "How do I revert to the default Claude Code status line?",
  "faq.a.revert": "Either remove the <code>statusLine</code> block from <code>~/.claude/settings.json</code>, or run <code>~/.claude/status-line.sh reset</code> and switch to the <code>minimal</code> theme that closely matches the default.",
  "faq.q.reset": "What does 5h{1h 6m}: 1% mean?",
  "faq.a.reset": "You've used 1% of the 5-hour window, and <code>{1h 6m}</code> is a live countdown — the window resets in 1 hour 6 minutes (<code>7d{1d 2h}</code>: the weekly window resets in 1 day 2 hours). Read from <code>rate_limits.*.resets_at</code> on every render. No reset timestamp in your build? The meter falls back to plain <code>5h: 1%</code>.",
  "faq.q.refresh": "Does the status line update by itself? My {1h 6m} countdown looks frozen.",
  "faq.a.refresh": "Claude Code re-renders on events — new assistant message, /compact, permission-mode or vim-mode change (debounced at 300 ms) — so between events the line freezes. Add <code>\"refreshInterval\": 30</code> to the statusLine block in <code>~/.claude/settings.json</code> and it also re-runs on a fixed 30-second timer, keeping the countdown and time tracker ticking while idle. A render costs ~0.1 s, so 30 s is negligible; use <code>60</code> on battery or in huge repos (<code>git status</code> runs each render); minimum is <code>1</code>.",
  "colo.license.body": "Source-Available — reuse only with prior written permission.",
  "colo.license.read": "Read full license",
  "colo.links.repo": "GitHub repo",
  "colo.links.readme": "Read README",
  "colo.links.blocks": "Blocks library",
  "colo.links.cc": "Claude Code",
  "ui.copy": "Copy",
  "ui.copied": "✓ copied to clipboard",
  "ui.copyfail": "✗ copy failed",
  "cmp.f.model": "Active model name",
  "cmp.f.ctx": "Context window % used",
  "cmp.f.bar": "Progress bar for context",
  "cmp.f.cost": "Session cost in USD",
  "cmp.f.tokmsg": "Per-message tokens (in / out)",
  "cmp.f.toksess": "Total session tokens (API mode)",
  "cmp.f.limits": "★ 5h / 7d rate-limit warnings",
  "cmp.f.git": "Git branch + dirty + ahead/behind",
  "cmp.f.time": "Time-on-task (active vs wall)",
  "cmp.f.think": "Thinking / effort level",
  "cmp.f.themes": "Themed presets",
  "cmp.f.blocks": "Compose from named blocks",
  "cmp.f.cli": "Built-in CLI configurator",
  "cmp.f.slash": "/statusline slash command",
  "cmp.f.deps": "Dependencies",
  "cmp.f.reset": "Reset countdown in limit meters (5h{1h 6m})",
};

// Locale registry. 'en' is always present; others fill in lazily.
const registry = { en };

// Lazy-load a locale chunk. Idempotent; safe to await repeatedly.
// On failure, registers an empty dict so callers transparently fall back to en.
export async function ensureLocale(code) {
  if (registry[code]) return registry[code];
  try {
    registry[code] = (await import(`./locales/${code}.js?v=${ASSET_V}`)).default;
  } catch (e) {
    console.warn('i18n: failed to load locale', code, e);
    registry[code] = {};
  }
  return registry[code];
}

// ─── Helpers ───────────────────────────────────────────────────────────

export function t(key, locale = defaultLocale) {
  return (registry[locale] && registry[locale][key]) ?? en[key] ?? key;
}

// Backfill English-canon strings for keys added after the chunk snapshot.
// Only fills keys not already present, so the shipped dictionary wins.
export function registerEnCanon(obj) {
  for (const [k, v] of Object.entries(obj)) {
    if (en[k] === undefined) en[k] = v;
  }
}

export function detectLocale() {
  // English is the default. The user explicitly opts into another language
  // via the switcher or via ?lang=xx — we do NOT auto-detect from the browser.
  try {
    const saved = localStorage.getItem('lang');
    if (saved && supportedLocales.some(l => l.code === saved)) return saved;
  } catch (_) { /* private mode etc. */ }
  return defaultLocale;
}

export function persistLocale(code) {
  try { localStorage.setItem('lang', code); } catch (_) {}
}
