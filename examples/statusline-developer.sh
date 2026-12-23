#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# statusline-developer.sh — git-aware Claude Code status line
#
# Preview:
#   Opus 5.6 · 12% █▌░░░░░░░░ · ⎇ main ✚3 ↑1 ↓0 · 0.42$ · /repo
#
# Shows: model · context · git branch with uncommitted/ahead/behind ·
# session cost · folder. Built for active development.
# ─────────────────────────────────────────────────────────────────────────
set -uo pipefail

# Force C numeric formatting (decimal dot) regardless of the user's locale,
# while keeping UTF-8 character handling for glyphs.
# LC_ALL would override LC_NUMERIC, so it must be unset first.
unset LC_ALL
export LC_NUMERIC=C

input=$(cat)

G=$'\e[1;38;5;220m'
GR=$'\e[1;38;5;46m'
GRD=$'\e[38;5;34m'
Y=$'\e[1;38;5;226m'
YD=$'\e[38;5;184m'
R=$'\e[1;38;5;196m'
RU=$'\e[38;5;160m'
GD=$'\e[38;5;178m'
B=$'\e[1;38;5;39m'
C=$'\e[1;38;5;51m'
CD=$'\e[38;5;38m'
M=$'\e[1;38;5;201m'
D=$'\e[38;5;244m'
RD=$'\e[38;5;131m'
N=$'\e[0m'

SEP=" ${D}·${N} "

j() { jq -r "$1 // empty" 2>/dev/null <<<"$input"; }

pct_color() {
  local p=${1%.*}; [[ -z "$p" ]] && p=0
  if   (( p < 50 )); then printf '%s' "$GR"
  elif (( p < 70 )); then printf '%s' "$Y"
  else                    printf '%s' "$R"
  fi
}
pct_color_dim() {
  local p=${1%.*}; [[ -z "$p" ]] && p=0
  if   (( p < 50 )); then printf '%s' "$GRD"
  elif (( p < 70 )); then printf '%s' "$YD"
  else                    printf '%s' "$RU"
  fi
}

bar() {
  local pct=${1%.*}
  [[ -z "$pct" ]] && pct=0
  (( pct > 100 )) && pct=100
  (( pct < 0 ))   && pct=0
  local eighths=$(( (pct * 8 + 5) / 10 ))
  local full=$(( eighths / 8 ))
  local part=$(( eighths % 8 ))
  local empty=$(( 10 - full - (part > 0 ? 1 : 0) ))
  local parts=("" "▏" "▎" "▍" "▌" "▋" "▊" "▉")
  local s="" i
  for (( i=0; i<full; i++ )); do s+="█"; done
  (( part > 0 )) && s+="${parts[$part]}"
  for (( i=0; i<empty; i++ )); do s+="░"; done
  printf '%s' "$s"
}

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

# ── Context ──────────────────────────────────────────────────────────
# Read from the .context_window object Claude Code sends on stdin.
IFS=$'\t' read -r ctx_max ctx_cmp in_tok out_tok cr cc < <(
  jq -r '.context_window // {}
         | [ (.context_window_size // 0), (.used_percentage // 0 | floor),
             (.current_usage.input_tokens // 0), (.current_usage.output_tokens // 0),
             (.current_usage.cache_read_input_tokens // 0),
             (.current_usage.cache_creation_input_tokens // 0) ]
         | @tsv' 2>/dev/null <<<"$input")
if (( ${ctx_max:-0} == 0 )); then
  # Older Claude Code: guess the window, take usage from the transcript.
  ctx_max=200000; ctx_cmp=${ctx_cmp:-0}; in_tok=0; out_tok=0; cr=0; cc=0
  [[ "$model_id" == *"[1m]"* || "$model_disp" == *"1M"* || "$(j '.exceeds_200k_tokens')" == true ]] && ctx_max=1000000
  if [[ -n "$transcript" && -f "$transcript" ]]; then
    IFS=$'\t' read -r in_tok out_tok cr cc < <(
      grep '"usage"' "$transcript" 2>/dev/null | tail -1 \
        | jq -r '.message.usage // {}
                 | [ (.input_tokens // 0), (.output_tokens // 0),
                     (.cache_read_input_tokens // 0), (.cache_creation_input_tokens // 0) ]
                 | @tsv' 2>/dev/null)
  fi
fi
# ctx_pct  — share of the model's full window.
# ctx_cmp  — share of the auto-compact window (~400K by default on 1M models);
#            this is what .used_percentage means since Claude Code 2.1.336.
# ctx_load — the higher of the two; drives colors and moods.
ctx_used=$(( ${in_tok:-0} + ${cr:-0} + ${cc:-0} ))
ctx_pct=$(awk -v u="$ctx_used" -v m="$ctx_max" 'BEGIN { p = int(u*100/m + 0.5); print (p>100 ? 100 : p) }')
ctx_load=$(( ctx_cmp > ctx_pct + 1 ? ctx_cmp : ctx_pct ))

ctx_color=$(pct_color "$ctx_load")
ctx_color_dim=$(pct_color_dim "$ctx_load")

# Git: branch + dirty count + ahead/behind
git_part="${RD}no git${N}"
if git -C "$cwd" rev-parse --git-dir >/dev/null 2>&1; then
  br=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null \
       || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
  dirty=$(git -C "$cwd" status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  ahead=0; behind=0
  upstream=$(git -C "$cwd" rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null)
  if [[ -n "$upstream" ]]; then
    counts=$(git -C "$cwd" rev-list --left-right --count HEAD...@{u} 2>/dev/null)
    ahead=${counts%%	*}
    behind=${counts##*	}
  fi
  git_part="${B}⎇ ${br}${N}"
  (( dirty > 0 ))  && git_part+=" ${Y}✚${dirty}${N}"
  (( ahead > 0 ))  && git_part+=" ${GR}↑${ahead}${N}"
  (( behind > 0 )) && git_part+=" ${R}↓${behind}${N}"
fi

folder=$(basename "$cwd")

line="${G}${model_name}${N}"
line+="${SEP}${ctx_color}${ctx_pct}${ctx_color_dim}% ${ctx_color}$(bar "$ctx_pct")${N}"
line+="${SEP}${git_part}"
line+="${SEP}${G}${cost_fmt}${GD}\$${N}"
line+="${SEP}${B}${folder}${N}"

# ── ♻ how close auto-compaction is (hidden when it matches the context %) ──
(( ctx_load > ctx_pct )) && line+=$' \e[1;38;5;220m♻ '"${ctx_load}%"$'\e[0m'

# ── 5h / 7d limits with reset countdown (each hidden when not sent) ──
LIM_FMT=$' \e[38;5;244m·\e[0m \e[38;5;244m%s%s:\e[0m \e[1;38;5;46m%s%%\e[0m'        # first meter: label, countdown, used
LIM_NEXT=$' \e[38;5;244m·\e[0m \e[38;5;244m%s%s:\e[0m \e[1;38;5;46m%s%%\e[0m'   # the ones after it
meter() {  # $1 label, $2 used %, $3 resets_at (epoch)
  local v="${2%.*}" r="${3%.*}" eta="" s seg
  [[ -z "$v" ]] && return
  (( v > 50 )) && v="⚠️ $v"
  if [[ -n "$r" ]]; then
    s=$(( r - $(date +%s) )); (( s < 0 )) && s=0
    if   (( s >= 86400 )); then eta="{$(( s / 86400 ))d $(( s % 86400 / 3600 ))h}"
    elif (( s >= 3600  )); then eta="{$(( s / 3600 ))h $(( s % 3600 / 60 ))m}"
    else                        eta="{$(( s / 60 ))m}"
    fi
  fi
  printf -v seg "$LIM_FMT" "$1" "$eta" "$v"
  line+="$seg"; LIM_FMT=$LIM_NEXT
}
meter "5h" "$(j '.rate_limits.five_hour.used_percentage')" "$(j '.rate_limits.five_hour.resets_at')"
meter "7d" "$(j '.rate_limits.seven_day.used_percentage')" "$(j '.rate_limits.seven_day.resets_at')"
printf '%s\n' "$line"
