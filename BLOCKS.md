# Compose your own status line — block library

This is a catalog of **30 blocks** (segments) you can mix and match to build
your own custom Claude Code status line. Pick a style pack, list the
blocks you want, paste them into a script — done.

> Author: **Yevgeniy Achin** · ✉ amazopic@gmail.com
> License: **Source-Available** ([LICENSE](LICENSE)) — reuse only with
> the author's prior permission.

> 💡 **Don't want to assemble blocks by hand?** Use the all-in-one
> [`statusline-bundle.sh`](statusline-bundle.sh) and run
> `~/.claude/status-line.sh custom model context-bar git cost` — same
> blocks, no copy-paste. See the bundle section in the [main
> README](README.md#-all-in-one-bundle-statusline-bundlesh).

---

## How to compose

```
┌────────────────┬──────────────────────────────────────────┐
│ Step 1 — pick a STYLE pack       (colors, separator, vibe)│
│ Step 2 — pick the BLOCKS you want (in order)              │
│ Step 3 — paste shared HEADER + chosen BLOCKS + FOOTER     │
└───────────────────────────────────────────────────────────┘
```

Every statusline script in this repo follows the same pattern:

```bash
#!/usr/bin/env bash
[ STYLE — colors and SEP ]
[ HEADER — input parsing helpers, shared variables ]
[ BLOCK 1 ]   →   appends to $line
[ BLOCK 2 ]   →   appends to $line
[ BLOCK N ]   →   appends to $line
[ FOOTER — printf '%s\n' "$line" ]
```

You can grab the header + footer from any example script (they are
identical) and only swap the middle.

---

## Step 1 — style packs

Each style pack defines: separator (`SEP`), color palette, and
optional accent glyphs. Drop the pack near the top of your script.

### `classic` — gold / green / cyan, vertical bar separator

```bash
G=$'\e[1;38;5;220m';  GD=$'\e[38;5;178m'
GR=$'\e[1;38;5;46m';  GRD=$'\e[38;5;34m'
Y=$'\e[1;38;5;226m';  YD=$'\e[38;5;184m'
R=$'\e[1;38;5;196m';  RU=$'\e[38;5;160m'
B=$'\e[1;38;5;39m';   C=$'\e[1;38;5;51m';   CD=$'\e[38;5;38m'
M=$'\e[1;38;5;201m';  W=$'\e[1;38;5;255m'
D=$'\e[38;5;244m';    RD=$'\e[38;5;131m';   N=$'\e[0m'
SEP=" ${D}│${N} "
```

### `compact` — same palette, dot separator

```bash
# (same colors as classic)
SEP=" ${D}·${N} "
```

### `anime` — pink / magenta / violet, 🌸 separator

```bash
P=$'\e[1;38;5;213m';  PD=$'\e[38;5;218m'
M=$'\e[1;38;5;201m';  V=$'\e[1;38;5;177m'
W=$'\e[1;38;5;231m';  D=$'\e[38;5;244m'
N=$'\e[0m'
SEP=" 🌸 "
```

### `hacker` — phosphor green Matrix terminal

```bash
GR=$'\e[1;38;5;46m';   GRD=$'\e[38;5;28m';  GRDD=$'\e[38;5;22m'
W=$'\e[1;38;5;255m';   N=$'\e[0m'
SEP=" ${GRD}::${N} "
```

### `cyberpunk` — neon pink / cyan / yellow

```bash
P=$'\e[1;38;5;201m';   PD=$'\e[38;5;163m'
C=$'\e[1;38;5;51m';    CD=$'\e[38;5;38m'
Y=$'\e[1;38;5;227m';   W=$'\e[1;38;5;231m'
D=$'\e[38;5;238m';     N=$'\e[0m'
SEP=" ${PD}//${N} "
```

### `zen` — no colors, plain ASCII

```bash
SEP="  "
N=""
```

---

## Step 2 — shared HEADER

Paste this once, near the top of your script (after the style pack).
Every block below relies on the variables it sets. The locale guard keeps
every number (`0.42$`, `87.5K`, `{1h 6m}`) formatted with a decimal **dot**
even when the shell runs under a comma-decimal locale (de_DE, ru_RU, …).

The context-window setup is **payload-first**: when Claude Code supplies a
`.context_window` object on stdin, the window size and token counts come from
it (one `jq` call) and the transcript is not read at all. Older Claude Code
versions omit that object, so the snippet falls back to the historical
heuristic (`[1m]`/`1M`/`exceeds_200k` → `ctx_max`) plus a last-`usage` grep of
the transcript file.

It sets three context variables — pick the right one for your block:

| Variable | Meaning | Use it for |
|---|---|---|
| `ctx_pct` | share of the model's **full window** (`used / max`) | the number and the bar next to `196.0K/1000K` |
| `ctx_cmp` | share of the **auto-compact window**; empty when it matches `ctx_pct` | the `♻ 49%` marker |
| `ctx_load` | the higher of the two | colors, icons, moods — anything that warns |

> ⚠️ **Don't print `.context_window.used_percentage` next to the token
> counts.** Since Claude Code 2.1.336 it is a percentage of the *auto-compact*
> window, not of `context_window_size`. On 1M models that window defaults to
> about 400K, so a session holding 196K tokens reports `49`, while it uses 20%
> of the model's window.

```bash
set -uo pipefail

# Force C numeric formatting (decimal dot) regardless of the user's locale,
# while keeping UTF-8 character handling for glyphs.
# LC_ALL would override LC_NUMERIC, so it must be unset first.
unset LC_ALL
export LC_NUMERIC=C

input=$(cat)
j() { jq -r "$1 // empty" 2>/dev/null <<<"$input"; }

model_disp=$(j '.model.display_name')
model_id=$(j '.model.id')
model_name="${model_disp:-${model_id:-Claude}}"
model_name="${model_name// context/}"

cwd=$(j '.workspace.current_dir')
[[ -z "$cwd" ]] && cwd=$(j '.cwd')
[[ -z "$cwd" ]] && cwd="$PWD"

cost=$(j '.cost.total_cost_usd'); cost=${cost:-0}
cost_fmt=$(awk -v c="$cost" 'BEGIN { printf "%.2f", c+0 }')

transcript=$(j '.transcript_path')
exceeds_200k=$(j '.exceeds_200k_tokens')

# Context window — payload-first, transcript fallback.
ctx_window_present=$(j 'if .context_window then "1" else "" end')
in_tok=0; out_tok=0; cr=0; cc=0
ctx_max=""; cw_pct=""

if [[ -n "$ctx_window_present" ]]; then
  # New schema: read all six fields in one jq call.
  IFS=$'\t' read -r cw_size cw_pct in_tok out_tok cr cc < <(
    jq -r '.context_window as $w
           | [ ($w.context_window_size // 0),
               ($w.used_percentage // "-"),
               ($w.current_usage.input_tokens // 0),
               ($w.current_usage.output_tokens // 0),
               ($w.current_usage.cache_read_input_tokens // 0),
               ($w.current_usage.cache_creation_input_tokens // 0) ]
           | @tsv' 2>/dev/null <<<"$input")
  in_tok=${in_tok:-0}; out_tok=${out_tok:-0}; cr=${cr:-0}; cc=${cc:-0}
  ctx_max=${cw_size:-0}; (( ctx_max == 0 )) && ctx_max=200000
  # May be null (new session, right after /compact) or fractional.
  cw_pct=${cw_pct%%.*}; [[ "$cw_pct" =~ ^[0-9]+$ ]] || cw_pct=""
else
  # Legacy fallback: heuristic ctx_max + last-usage grep of the transcript.
  if [[ "$model_id" == *"[1m]"* ]] || [[ "$model_disp" == *"1M"* ]] \
     || [[ "$exceeds_200k" == "true" ]]; then
    ctx_max=1000000
  else
    ctx_max=200000
  fi
  if [[ -n "$transcript" && -f "$transcript" ]]; then
    last=$(grep '"usage"' "$transcript" 2>/dev/null | tail -1)
    if [[ -n "$last" ]]; then
      in_tok=$(jq  -r '.message.usage.input_tokens // 0'                <<<"$last" 2>/dev/null || echo 0)
      out_tok=$(jq -r '.message.usage.output_tokens // 0'               <<<"$last" 2>/dev/null || echo 0)
      cr=$(jq      -r '.message.usage.cache_read_input_tokens // 0'     <<<"$last" 2>/dev/null || echo 0)
      cc=$(jq      -r '.message.usage.cache_creation_input_tokens // 0' <<<"$last" 2>/dev/null || echo 0)
    fi
  fi
fi

ctx_used=$(( in_tok + cr + cc ))
ctx_pct=$(awk -v u="$ctx_used" -v m="$ctx_max" 'BEGIN { p = m>0 ? int(u*100/m + 0.5) : 0; print (p>100 ? 100 : p) }')
ctx_cmp=""; ctx_load=$ctx_pct
# A 1-point gap is rounding, not a different window.
if [[ -n "$cw_pct" ]] && (( cw_pct > ctx_pct + 1 )); then
  ctx_cmp=$cw_pct; ctx_load=$cw_pct
fi

line=""
```

---

## Step 3 — block catalog

For every block: a one-line description, a copy-paste snippet that
**appends** to `$line`. The first block in your line should NOT have
a leading `${SEP}` — drop the leading `${SEP}` on whichever block you
choose first.

### `model` — model name (with `(1M)` when Claude Code marks the 1M variant)

```bash
line+="${G}${model_name}${N}"
```

### `context` — icon + percent + bar + tokens + `♻` auto-compact marker

```bash
# pct icon
if   (( ctx_load < 40 )); then ctx_icon="🚀"
elif (( ctx_load < 50 )); then ctx_icon="🚗"
else                          ctx_icon="⚠️"
fi
# pct color
if   (( ctx_load < 50 )); then cc_=$GR; cd_=$GRD
elif (( ctx_load < 70 )); then cc_=$Y;  cd_=$YD
else                          cc_=$R;  cd_=$RU
fi
# bar (8 levels per cell)
eighths=$(( (ctx_pct * 8 + 5) / 10 ))
full=$(( eighths / 8 )); part=$(( eighths % 8 ))
empty=$(( 10 - full - (part > 0 ? 1 : 0) ))
parts=("" "▏" "▎" "▍" "▌" "▋" "▊" "▉")
ctx_bar=""
for (( i=0; i<full; i++ )); do ctx_bar+="█"; done
(( part > 0 )) && ctx_bar+="${parts[$part]}"
for (( i=0; i<empty; i++ )); do ctx_bar+="░"; done
ctx_used_k=$(awk -v v="$ctx_used" 'BEGIN { printf "%.1f", v/1000 }')
ctx_max_k=$(awk -v v="$ctx_max"  'BEGIN { printf "%d",   v/1000 }')
line+="${SEP}${ctx_icon} ${cc_}${ctx_pct}${cd_}% ${cc_}${ctx_bar} ${ctx_used_k}${cd_}K${D}/${cc_}${ctx_max_k}${cd_}K${N}"
[[ -n "$ctx_cmp" ]] && line+=" ${cc_}♻ ${ctx_cmp}${cd_}%${N}"
```

### `autocompact` — how close auto-compaction is (`♻ 49%`)

Share of the auto-compact window in use; Claude Code compacts the conversation
when it fills up. Already part of `context` — add it next to `context-pct` or
`context-bar`. Hidden when it would only repeat the context percentage: older
Claude Code versions, auto-compact turned off, or its window set to the full
model window (`/autocompact 1M`).

```bash
if [[ -n "$ctx_cmp" ]]; then
  if   (( ctx_cmp < 50 )); then ca_=$GR
  elif (( ctx_cmp < 70 )); then ca_=$Y
  else                          ca_=$R
  fi
  line+="${SEP}${ca_}♻ ${ctx_cmp}%${N}"
fi
```

### `context-pct` — just the percentage

```bash
line+="${SEP}${GR}${ctx_pct}${GRD}%${N}"
```

### `context-bar` — just the bar (vertical fractional, 8 levels)

```bash
eighths=$(( (ctx_pct * 8 + 5) / 10 ))
full=$(( eighths / 8 )); part=$(( eighths % 8 ))
empty=$(( 10 - full - (part > 0 ? 1 : 0) ))
parts=("" "▏" "▎" "▍" "▌" "▋" "▊" "▉")
ctx_bar=""
for (( i=0; i<full; i++ )); do ctx_bar+="█"; done
(( part > 0 )) && ctx_bar+="${parts[$part]}"
for (( i=0; i<empty; i++ )); do ctx_bar+="░"; done
line+="${SEP}${GR}${ctx_bar}${N}"
```

### `context-bar-quadrant` — bar with quadrant glyphs (4 levels = 2.5% step)

> **Style variant of `context-bar`, for hand-rolled scripts only.** This is
> a higher-resolution rendering of `context-bar` you can paste into your own
> self-assembled status line. It is **not** part of the engine's block list
> (`BLOCKS_LIST`) and is **not** available via
> `~/.claude/status-line.sh custom` — the bundle exposes the standard
> `context-bar` block instead.

```bash
quarters=$(( (ctx_pct * 4 + 5) / 10 ))
full=$(( quarters / 4 )); part=$(( quarters % 4 ))
empty=$(( 10 - full - (part > 0 ? 1 : 0) ))
parts=("" "▖" "▄" "▙")
ctx_bar=""
for (( i=0; i<full; i++ )); do ctx_bar+="█"; done
(( part > 0 )) && ctx_bar+="${parts[$part]}"
for (( i=0; i<empty; i++ )); do ctx_bar+="░"; done
line+="${SEP}${GR}${ctx_bar}${N}"
```

### `cost` — session cost in USD

```bash
line+="${SEP}${G}${cost_fmt}${GD}\$${N}"
```

### `tokens-msg` — last message ↑ output / ↓ input

```bash
out_k=$(awk -v v="$out_tok"  'BEGIN { printf "%.1f", v/1000 }')
in_k=$(awk  -v v="$ctx_used" 'BEGIN { printf "%.1f", v/1000 }')
line+="${SEP}${CD}↑${C}${out_k}${CD}K ${CD}↓${C}${in_k}${CD}K${N}"
```

### `tokens-session` — total session tokens (API-mode fallback)

Always summed from the transcript. `.context_window.total_input_tokens` /
`.total_output_tokens` are *not* session totals — they describe what is in the
context right now. Claude Code writes one transcript line per content block and
repeats the same `usage` on each, so lines are de-duplicated by message id.

```bash
sess_total=0
if [[ -n "$transcript" && -f "$transcript" ]]; then
  sess_total=$(grep '"usage"' "$transcript" 2>/dev/null \
    | jq -Rn 'reduce (inputs | fromjson? | select(.message.usage?)) as $m ({n: 0, by: {}};
                .n += 1
                | .by[$m.message.id // $m.uuid // "line-\(.n)"] = ($m.message.usage
                    | (.input_tokens // 0) + (.output_tokens // 0)
                      + (.cache_creation_input_tokens // 0)
                      + (.cache_read_input_tokens // 0)))
              | [.by[]] | add // 0' 2>/dev/null)
fi
sess_k=$(( ${sess_total:-0} / 1000 ))
# thin-space thousand separator
fmt_thin() {
  local n=$1 result="" len i; len=${#n}
  for ((i=0; i<len; i++)); do
    (( i > 0 && (len-i) % 3 == 0 )) && result+=$'\xe2\x80\x89'
    result+="${n:$i:1}"
  done
  printf '%s' "$result"
}
sess_fmt=$(fmt_thin "$sess_k")
line+="${SEP}${GRD}tokens: ${C}${sess_fmt}${CD}K${N}"
```

### `folder` — current directory basename

```bash
folder=$(basename "$cwd")
line+="${SEP}${B}${folder}${N}"
```

### `git-branch` — git branch only

```bash
br=""
if git -C "$cwd" rev-parse --git-dir >/dev/null 2>&1; then
  br=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null \
       || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
  line+="${SEP}${B}⎇ ${br}${N}"
fi
```

### `git` — branch + dirty count + ahead / behind

```bash
git_part=""
if git -C "$cwd" rev-parse --git-dir >/dev/null 2>&1; then
  br=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null \
       || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
  dirty=$(git -C "$cwd" status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  ahead=0; behind=0
  upstream=$(git -C "$cwd" rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null)
  if [[ -n "$upstream" ]]; then
    counts=$(git -C "$cwd" rev-list --left-right --count HEAD...@{u} 2>/dev/null)
    ahead=${counts%%	*}; behind=${counts##*	}
  fi
  git_part="${B}⎇ ${br}${N}"
  (( dirty  > 0 )) && git_part+=" ${Y}✚${dirty}${N}"
  (( ahead  > 0 )) && git_part+=" ${GR}↑${ahead}${N}"
  (( behind > 0 )) && git_part+=" ${R}↓${behind}${N}"
  line+="${SEP}${git_part}"
fi
```

### `limits` — 5h / 7d rate limits with ⚠️ at > 50 % and reset countdown

Renders `5h{1h 6m}: 1% 7d{1d 2h}: 0%` — each meter carries a live countdown to
the moment its window resets (`{1h 6m}` = 5-hour window resets in 1 hour 6 minutes,
`{1d 2h}` = weekly window resets in 1 day 2 hours). The countdown is read from
`rate_limits.*.resets_at` (unix epoch seconds) on every render — **predictability
of work: distribute your productivity** by scheduling heavy work right after a
reset. If `resets_at` is missing/null/0, the block **gracefully falls back** to
plain `5h: 1% 7d: 0%` (no braces) for backward compatibility. The countdown text
uses the same dim `${GRD}` color as the `5h:`/`7d:` labels.

Claude Code sends each window independently and drops it once it has reset, so
a missing window is simply left out. Behind a Claude apps gateway there are no
5h / 7d windows; the block shows the spend limit instead (`spend{12d 3h}: 62%`).

```bash
# seconds until reset → "{1d 2h}" / "{1h 6m}" / "{45m}", or "" without a reset time
fmt_reset() {
  local at="${1%.*}" s d h m
  [[ -z "$at" || "$at" == 0 ]] && return
  s=$(( at - $(date +%s) )); (( s < 0 )) && s=0
  d=$(( s / 86400 )); h=$(( s % 86400 / 3600 )); m=$(( s % 3600 / 60 ))
  if   (( d > 0 )); then printf '{%dd %dh}' "$d" "$h"
  elif (( h > 0 )); then printf '{%dh %dm}' "$h" "$m"
  else                   printf '{%dm}' "$m"
  fi
}
add_limit() {  # $1 = label, $2 = used %, $3 = resets_at epoch
  local v="${2%.*}" w=""
  [[ -z "$v" ]] && return
  (( v > 50 )) && w="⚠️ "
  lims+="${lims:+ }${GRD}${1}$(fmt_reset "$3"):${N} ${w}${GR}${v}${GRD}%${N}"
}
lims=""
add_limit 5h    "$(j '.rate_limits.five_hour.used_percentage')"   "$(j '.rate_limits.five_hour.resets_at')"
add_limit 7d    "$(j '.rate_limits.seven_day.used_percentage')"   "$(j '.rate_limits.seven_day.resets_at')"
add_limit spend "$(j '.rate_limits.spend_limit.used_percentage')" "$(j '.rate_limits.spend_limit.resets_at')"
[[ -n "$lims" ]] && line+="${SEP}${lims}"
```

### `thinking` — effort level (with 🤖)

Shows `.effort.level`; on models without effort levels, whether extended
thinking is `on` or `off`.

```bash
thinking=$(j '.effort.level // (.thinking | objects | if .enabled then "on" else "off" end) // .output_style.name')
[[ -z "$thinking" ]] && thinking="default"
line+="${SEP}🤖 ${C}${thinking}${N}"
```

### `time-active` — sum of inter-message gaps < 5 min ("on keyboard")

```bash
IDLE=300
to_epoch() { local ts="$1"; [[ -z "$ts" ]] && { echo 0; return; }
  [[ "$ts" =~ ^[0-9]+$ ]] && { echo "$ts"; return; }
  local c="${ts%%.*}"; c="${c%Z}"; c="${c//T/ }"
  date -j -f '%Y-%m-%d %H:%M:%S' "$c" +%s 2>/dev/null \
    || date -d "$ts" +%s 2>/dev/null || echo 0; }
fmt_dur() { local s=$1; (( s<0 )) && s=0
  local h=$((s/3600)) m=$(((s%3600)/60))
  if (( h>0 )); then printf '%dh%02dm' $h $m
  elif (( m>0 )); then printf '%dm' $m
  else printf '%ds' $s; fi; }
active_s=0; first=0; last=0; turns=0
if [[ -n "$transcript" && -f "$transcript" ]]; then
  prev=0
  while IFS= read -r ts; do
    [[ -z "$ts" ]] && continue
    e=$(to_epoch "$ts"); (( e==0 )) && continue
    (( first==0 )) && first=$e; last=$e
    if (( prev>0 )); then
      gap=$(( e - prev ))
      (( gap > 0 && gap < IDLE )) && active_s=$(( active_s + gap ))
    fi
    prev=$e; turns=$(( turns + 1 ))
  done < <(jq -r '.timestamp // .created_at // .message.created_at // empty' "$transcript" 2>/dev/null)
fi
wall_s=$(( last > 0 && first > 0 ? last - first : 0 ))
line+="${SEP}${C}⏱ active $(fmt_dur "$active_s")${N}"
```

### `time-wall` — total session span (first → last message)

```bash
# requires the same setup as time-active above
line+="${SEP}${C}⏱ wall $(fmt_dur "$wall_s")${N}"
```

### `turns` — number of message pairs

```bash
# requires turn counting from time-active block
line+="${SEP}${B}${turns}${D} turns${N}"
```

### `host` — short hostname

```bash
host=$(hostname -s 2>/dev/null || echo localhost)
line+="${SEP}${C}${host}${N}"
```

### `cups` — cost-derived "coffee cup" count

```bash
cups=$(awk -v c="$cost" 'BEGIN { printf "%d", c*4 }')   # 1 cup ≈ $0.25
line+="${SEP}☕ ${G}${cups}${N}"
```

### `level` — RPG-style level from cost

```bash
level=$(awk -v c="$cost" 'BEGIN { printf "%d", c+1 }')
line+="${SEP}${M}LV ${level}${N}"
```

### `mood-icon` — emoji that changes as compaction gets closer

```bash
if   (( ctx_load < 30 )); then mood="☀"
elif (( ctx_load < 60 )); then mood="⛅"
elif (( ctx_load < 80 )); then mood="🌧"
else                          mood="⛈"
fi
line+="${SEP}${mood}"
```

### `lines` — diff churn `+added −removed` (green plus, red minus)

Reads `.cost.total_lines_added` / `.total_lines_removed`. Hidden when both
fields are absent or both are zero.

```bash
add=$(j '.cost.total_lines_added'); rem=$(j '.cost.total_lines_removed')
add=${add%.*}; rem=${rem%.*}; add=${add:-0}; rem=${rem:-0}
if (( add != 0 || rem != 0 )); then
  line+="${SEP}${GR}+${add}${N} ${R}−${rem}${N}"
fi
```

### `pr` — pull-request number + review state (`✅`/`❌`/`⏳`)

Reads `.pr.number` + `.pr.review_state`. Icon by state: `approved` → ✅,
`changes_requested` → ❌, anything else → ⏳. Number bright, state muted.
Hidden when there's no PR number.

```bash
pr_num=$(j '.pr.number')
if [[ -n "$pr_num" ]]; then
  pr_st=$(j '.pr.review_state')
  case "$pr_st" in
    approved)          pr_icon="✅" ;;
    changes_requested) pr_icon="❌" ;;
    *)                 pr_icon="⏳" ;;
  esac
  line+="${SEP}${pr_icon} ${B}PR #${pr_num}${N}"
  [[ -n "$pr_st" ]] && line+=" ${D}${pr_st}${N}"
fi
```

### `worktree` — git worktree name (`⧉ <name>`)

Reads `.worktree.name`, falling back to `.workspace.git_worktree`. Hidden
when neither is present.

```bash
wt=$(j '.worktree.name // .workspace.git_worktree')
if [[ -n "$wt" ]]; then
  line+="${SEP}${B}⧉ ${wt}${N}"
fi
```

### `vim` — vim editing mode (`-- NORMAL --`)

Reads `.vim.mode` and upper-cases it, vim-style. Hidden when absent.

```bash
vim_mode=$(j '.vim.mode')
if [[ -n "$vim_mode" ]]; then
  vim_up=$(printf '%s' "$vim_mode" | tr '[:lower:]' '[:upper:]')
  line+="${SEP}${Y}-- ${vim_up} --${N}"
fi
```

### `agent` — active subagent name (`⚙ <name>`)

Reads `.agent.name`, rendered in magenta. Hidden when absent.

```bash
agent_name=$(j '.agent.name')
if [[ -n "$agent_name" ]]; then
  line+="${SEP}${M}⚙ ${agent_name}${N}"
fi
```

### `repo` — `owner/name` of the workspace repo (owner muted, name bright)

Reads `.workspace.repo.owner` + `.workspace.repo.name`. Hidden when both are
absent; degrades gracefully to whichever single part is present.

```bash
repo_owner=$(j '.workspace.repo.owner'); repo_name=$(j '.workspace.repo.name')
if [[ -n "$repo_owner" || -n "$repo_name" ]]; then
  if [[ -n "$repo_owner" && -n "$repo_name" ]]; then
    line+="${SEP}${D}${repo_owner}${N}${D}/${N}${B}${repo_name}${N}"
  elif [[ -n "$repo_name" ]]; then
    line+="${SEP}${B}${repo_name}${N}"
  else
    line+="${SEP}${D}${repo_owner}${N}"
  fi
fi
```

### `api-time` — cumulative API time (`⚡ api <dur>`)

Reads `.cost.total_api_duration_ms`. Under 60 s shows `X.Xs` (awk `%.1f`,
relying on the header's global `LC_NUMERIC=C` for the decimal dot); 60 s and
over uses `fmt_dur` on whole seconds (define it from the `time-active` block,
or use the equivalent `format_duration`). Hidden when the field is absent or
non-numeric.

```bash
api_ms=$(j '.cost.total_api_duration_ms')
if [[ -n "$api_ms" && "$api_ms" =~ ^[0-9]+([.][0-9]+)?$ ]]; then
  if awk -v m="$api_ms" 'BEGIN { exit !(m < 60000) }'; then
    api_dur=$(awk -v m="$api_ms" 'BEGIN { printf "%.1fs", m/1000 }')
  else
    api_s=$(awk -v m="$api_ms" 'BEGIN { printf "%d", m/1000 }')
    api_dur=$(fmt_dur "$api_s")
  fi
  line+="${SEP}${C}⚡ api ${api_dur}${N}"
fi
```

### `cache` — prompt-cache hit ratio (`cache 91%`)

Reads `.prompt_cache.hit_ratio`: how much of the session's input was served
from the prompt cache. Adds `cold` once the cached prefix has expired
(`.prompt_cache.warm` is `false`) — the next message re-caches it. Hidden until
the first response. Requires Claude Code 2.1.251+.

```bash
hit=$(j '.prompt_cache.hit_ratio | numbers | . * 100 + 0.5 | floor')
if [[ -n "$hit" ]]; then
  line+="${SEP}${CD}cache ${C}${hit}${CD}%${N}"
  [[ "$(j 'if .prompt_cache.warm == false then "cold" else "" end')" == cold ]] && line+=" ${B}cold${N}"
fi
```

### `session` — session name (`“my session”`)

Reads `.session_name` — the name you set with `/rename` or `--name`, otherwise
the AI-generated title — cut to 32 characters. Hidden while there is none.

```bash
sess_name=$(j '.session_name | strings | gsub("[[:cntrl:]]"; " ") | if length > 32 then .[:31] + "…" else . end')
[[ -n "$sess_name" ]] && line+="${SEP}${D}“${sess_name}”${N}"
```

### `fast` — fast-mode marker (`↯ fast`)

Reads `.fast_mode`. Hidden while fast mode is off.

```bash
[[ "$(j '.fast_mode')" == true ]] && line+="${SEP}${Y}↯ fast${N}"
```

---

## Footer

Always end with:

```bash
printf '%s\n' "$line"
```

---

## Worked example — build a developer-friendly compact line

Goal: `Opus 5.6 · 12% █▌░░░░░░░░ · ⎇ main ✚3 · 0.42$`

1. Style: `compact` (dot separator)
2. Blocks (in order): `model`, `context-pct`, `context-bar`, `git`, `cost`

Final script:

```bash
#!/usr/bin/env bash
# my-statusline.sh — composed from BLOCKS.md
# style: compact; blocks: model · context-pct + context-bar · git · cost

set -uo pipefail

# Force C numeric formatting (decimal dot) regardless of the user's locale.
unset LC_ALL
export LC_NUMERIC=C

input=$(cat)

# ── style: compact ───────────────────────────────────────────────────
G=$'\e[1;38;5;220m';  GD=$'\e[38;5;178m'
GR=$'\e[1;38;5;46m';  GRD=$'\e[38;5;34m'
Y=$'\e[1;38;5;226m'
R=$'\e[1;38;5;196m'
B=$'\e[1;38;5;39m'
D=$'\e[38;5;244m';    N=$'\e[0m'
SEP=" ${D}·${N} "

# ── header ───────────────────────────────────────────────────────────
j() { jq -r "$1 // empty" 2>/dev/null <<<"$input"; }
model_disp=$(j '.model.display_name'); model_id=$(j '.model.id')
model_name="${model_disp:-${model_id:-Claude}}"; model_name="${model_name// context/}"
cwd=$(j '.workspace.current_dir'); [[ -z "$cwd" ]] && cwd="$PWD"
cost=$(j '.cost.total_cost_usd'); cost=${cost:-0}
cost_fmt=$(awk -v c="$cost" 'BEGIN { printf "%.2f", c+0 }')
# context: share of the model's full window (see Step 2 for the old-version fallback)
IFS=$'\t' read -r ctx_max ctx_used < <(jq -r '.context_window // {}
  | [ (.context_window_size // 200000),
      ((.current_usage // {}) | (.input_tokens // 0) + (.cache_read_input_tokens // 0)
                                + (.cache_creation_input_tokens // 0)) ]
  | @tsv' 2>/dev/null <<<"$input")
ctx_pct=$(awk -v u="$ctx_used" -v m="$ctx_max" 'BEGIN { printf "%d", u*100/m + 0.5 }')

line=""

# ── block: model ─────────────────────────────────────────────────────
line+="${G}${model_name}${N}"

# ── block: context-pct + context-bar ─────────────────────────────────
eighths=$(( (ctx_pct * 8 + 5) / 10 ))
full=$(( eighths / 8 )); part=$(( eighths % 8 ))
empty=$(( 10 - full - (part > 0 ? 1 : 0) ))
parts=("" "▏" "▎" "▍" "▌" "▋" "▊" "▉")
ctx_bar=""
for (( i=0; i<full; i++ )); do ctx_bar+="█"; done
(( part > 0 )) && ctx_bar+="${parts[$part]}"
for (( i=0; i<empty; i++ )); do ctx_bar+="░"; done
line+="${SEP}${GR}${ctx_pct}${GRD}% ${GR}${ctx_bar}${N}"

# ── block: git ───────────────────────────────────────────────────────
if git -C "$cwd" rev-parse --git-dir >/dev/null 2>&1; then
  br=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
  dirty=$(git -C "$cwd" status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  git_part="${B}⎇ ${br}${N}"
  (( dirty > 0 )) && git_part+=" ${Y}✚${dirty}${N}"
  line+="${SEP}${git_part}"
fi

# ── block: cost ──────────────────────────────────────────────────────
line+="${SEP}${G}${cost_fmt}${GD}\$${N}"

# ── footer ───────────────────────────────────────────────────────────
printf '%s\n' "$line"
```

---

## See also

- [`statusline.sh`](statusline.sh) — full reference implementation
- [`examples/`](examples/) — 164 ready-made variants (82 detailed + 82 compact)
- [`screenshots/`](screenshots/) — pre-rendered ANSI previews
- [`README.md`](README.md) — main project documentation

---

For permission to reuse any of these blocks in another project,
contact: **amazopic@gmail.com**.
