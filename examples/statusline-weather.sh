#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# statusline-weather.sh — context as weather forecast
#
# Preview:
#   ☀ Opus 5.6 · clear skies · 12% ▁▂▂▃▃▄▅▆▇█ · 0.42$
#
# Mood by context %:
#   <30%  ☀  clear skies         (sunny)
#   <60%  ⛅ partly cloudy        (warming up)
#   <80%  🌧 rain incoming        (slowing down)
#   ≥80%  ⛈ severe storm warning (compact soon!)
# ─────────────────────────────────────────────────────────────────────────
set -uo pipefail

# Force C numeric formatting (decimal dot) regardless of the user's locale,
# while keeping UTF-8 character handling for glyphs.
# LC_ALL would override LC_NUMERIC, so it must be unset first.
unset LC_ALL
export LC_NUMERIC=C
input=$(cat)

Y=$'\e[1;38;5;226m'    # sun
WD=$'\e[38;5;250m'     # cloud gray
B=$'\e[1;38;5;39m'     # rain blue
PR=$'\e[1;38;5;55m'    # storm purple
W=$'\e[1;38;5;255m'
D=$'\e[38;5;244m'
N=$'\e[0m'

j() { jq -r "$1 // empty" 2>/dev/null <<<"$input"; }

# Sparkline-style bar — fixed sequence ▁▂▃▄▅▆▇█, only first N chars colored
bar_sparks() {
  local pct=${1%.*}
  [[ -z "$pct" ]] && pct=0
  local cells=$(( (pct + 5) / 10 ))
  local glyphs=("▁" "▂" "▂" "▃" "▃" "▄" "▅" "▆" "▇" "█")
  local s="" i col dim
  if   (( pct < 30 )); then col=$Y;  dim=$WD
  elif (( pct < 60 )); then col=$WD; dim=$D
  elif (( pct < 80 )); then col=$B;  dim=$D
  else                      col=$PR; dim=$D
  fi
  for (( i=0; i<10; i++ )); do
    if (( i < cells )); then s+="${col}${glyphs[$i]}"
    else                     s+="${dim}${glyphs[$i]}"
    fi
  done
  s+="${N}"
  printf '%s' "$s"
}

icon_and_label() {
  local pct=${1%.*}
  if   (( pct < 30 )); then printf '%s' "${Y}☀${N} ${WD}clear skies${N}"
  elif (( pct < 60 )); then printf '%s' "${WD}⛅ partly cloudy${N}"
  elif (( pct < 80 )); then printf '%s' "${B}🌧 rain incoming${N}"
  else                      printf '%s' "${PR}⛈ STORM — compact soon${N}"
  fi
}

model_disp=$(j '.model.display_name'); model_id=$(j '.model.id')
model_name="${model_disp:-${model_id:-Claude}}"
model_name="${model_name// context/}"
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

line="${W}${model_name}${N}"
line+=" ${D}·${N} $(icon_and_label "$ctx_load")"
line+=" ${D}·${N} ${ctx_pct}% $(bar_sparks "$ctx_pct")"
line+=" ${D}·${N} ${cost_fmt}\$"

# ── ♻ how close auto-compaction is (hidden when it matches the context %) ──
(( ctx_load > ctx_pct )) && line+=$' \e[1;38;5;220m♻ '"${ctx_load}%"$'\e[0m'

# ── 5h / 7d limits with reset countdown (each hidden when not sent) ──
LIM_FMT=$' ☀ \e[1;38;5;220m%s%s:\e[0m \e[1;38;5;39m%s%%\e[0m'        # first meter: label, countdown, used
LIM_NEXT=$' \e[38;5;245m·\e[0m \e[1;38;5;220m%s%s:\e[0m \e[1;38;5;39m%s%%\e[0m'   # the ones after it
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
