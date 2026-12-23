# Screenshots — pre-rendered ANSI previews

Each `*.ansi` file contains the literal terminal output (with ANSI color
codes preserved) of the matching example script. To preview any variant
in your terminal — no install needed:

```bash
cat screenshots/statusline-cyberpunk.ansi
```

> 💡 If you've installed [`../statusline-bundle.sh`](../statusline-bundle.sh)
> as `~/.claude/statusline.sh`, you can also generate previews live with
> `~/.claude/statusline.sh preview <theme>` or
> `~/.claude/statusline.sh preview-all`.

## Browse the whole gallery (40 + 1)

```bash
for f in screenshots/*.ansi; do
  printf "\n=== %s ===\n" "$(basename "$f" .ansi)"
  cat "$f"
done
```

## Detailed vs Compact

For every theme there are two screenshots:

- `statusline-<name>.ansi` — the detailed variant
- `statusline-<name>-compact.ansi` — the compact variant (just model · context · branch)

To compare them side by side:

```bash
diff <(cat screenshots/statusline-cyberpunk.ansi) <(cat screenshots/statusline-cyberpunk-compact.ansi)
```

Or just open both:

```bash
cat screenshots/statusline-cyberpunk.ansi
cat screenshots/statusline-cyberpunk-compact.ansi
```

## File index

The 41 files are named after their source scripts. See
[`../examples/README.md`](../examples/README.md) for the complete table
of themes.

- `statusline.ansi` → [`../statusline.sh`](../statusline.sh) — main reference
- `statusline-<name>.ansi` → [`../examples/statusline-<name>.sh`](../examples/) — detailed
- `statusline-<name>-compact.ansi` → [`../examples/statusline-<name>-compact.sh`](../examples/) — compact

## Fixture data

`fixture.jsonl` is a tiny mock Claude Code transcript used to render
these previews. Its timestamps span 35 minutes — enough to drive the time
tracker. Context comes from the `context_window` object in `INPUT` below:
121.4K tokens, which is 12 % of the 1M window and 30 % of the default
auto-compact window (`♻ 30%`).

## Regenerate after editing a script

The `INPUT` now carries `rate_limits` with `resets_at` epochs so the
`limits` block renders its reset countdown (`5h{1h 6m}:` / `7d{1d 2h}:`).
The two offsets are picked to land on round previews:
`NOW+3960` → `3960s = 1h 6m`, `NOW+95040` → `95040s = 1d 2h`.

```bash
cd <repo-root>
NOW=$(date +%s); R5=$((NOW+3960)); R7=$((NOW+95040))   # → exactly {1h 6m} and {1d 2h}
FIXTURE="$(pwd)/screenshots/fixture.jsonl"
INPUT='{"model":{"display_name":"Opus 5.6","id":"claude-opus-5-6"},"workspace":{"current_dir":"'"$(pwd)"'"},"cost":{"total_cost_usd":0.42},"transcript_path":"'"$FIXTURE"'","effort":{"level":"high"},"context_window":{"context_window_size":1000000,"used_percentage":30,"current_usage":{"input_tokens":8400,"output_tokens":1200,"cache_read_input_tokens":96000,"cache_creation_input_tokens":17000}},"rate_limits":{"five_hour":{"used_percentage":15,"resets_at":'$R5'},"seven_day":{"used_percentage":4,"resets_at":'$R7'}}}'

for f in examples/*.sh; do
  name=$(basename "$f" .sh)
  echo "$INPUT" | bash "$f" > "screenshots/${name}.ansi"
done
echo "$INPUT" | bash statusline.sh > screenshots/statusline.ansi
```

---

> Author: **Yevgeniy Achin** · ✉ [amazopic@gmail.com](mailto:amazopic@gmail.com)
> License: **Source-Available** ([../LICENSE](../LICENSE))
