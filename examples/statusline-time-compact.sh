#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# statusline-time-compact.sh — compact time variant (model · ctx · branch)
# Author: Yevgeniy Achin <amazopic@gmail.com>
# Preview: Opus 5.6 · 12% · ⏱ 1h23m · main
# ─────────────────────────────────────────────────────────────────────────
G=$'\e[1;38;5;220m'; GR=$'\e[1;38;5;46m'; C=$'\e[1;38;5;51m'; B=$'\e[1;38;5;39m'; D=$'\e[38;5;244m'

set -uo pipefail

# Force C numeric formatting (decimal dot) regardless of the user's locale,
# while keeping UTF-8 character handling for glyphs.
# LC_ALL would override LC_NUMERIC, so it must be unset first.
unset LC_ALL
export LC_NUMERIC=C
input=$(cat)
N=$'\e[0m'
j() { jq -r "$1 // empty" 2>/dev/null <<<"$input"; }
model_disp=$(j '.model.display_name'); model_id=$(j '.model.id')
model_name="${model_disp:-${model_id:-Claude}}"; model_name="${model_name// context/}"
cwd=$(j '.workspace.current_dir'); [[ -z "$cwd" ]] && cwd="$PWD"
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
br=""
if git -C "$cwd" rev-parse --git-dir >/dev/null 2>&1; then
  br=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
fi
ctx_max_k=$(awk -v v="$ctx_max" 'BEGIN { printf "%d", v/1000 }')

fmt_dur(){ local s=$1; (( s<0 )) && s=0; local h=$((s/3600)) m=$(((s%3600)/60)); if (( h>0 )); then printf "%dh%02dm" $h $m; elif (( m>0 )); then printf "%dm" $m; else printf "%ds" $s; fi; }
to_ep(){ local t="$1"; [[ -z "$t" ]] && { echo 0; return; }; [[ "$t" =~ ^[0-9]+$ ]] && { echo "$t"; return; }; local c="${t%%.*}"; c="${c%Z}"; c="${c//T/ }"; date -j -f "%Y-%m-%d %H:%M:%S" "$c" +%s 2>/dev/null || date -d "$t" +%s 2>/dev/null || echo 0; }

active=0; first=0; last=0; prev=0
if [[ -n "$transcript" && -f "$transcript" ]]; then
  while IFS= read -r ts; do [[ -z "$ts" ]] && continue; e=$(to_ep "$ts"); (( e==0 )) && continue; (( first==0 )) && first=$e; last=$e; if (( prev>0 )); then g=$((e-prev)); (( g>0 && g<300 )) && active=$((active+g)); fi; prev=$e; done < <(jq -r ".timestamp // .created_at // .message.created_at // empty" "$transcript" 2>/dev/null)
fi
line="${G}${model_name}${N} ${D}·${N} ${GR}${ctx_pct}%${N} ${D}·${N} ${C}⏱ $(fmt_dur $active)${N}"
[[ -n "$br" ]] && line+=" ${D}·${N} ${B}${br}${N}"

# ── ♻ how close auto-compaction is (hidden when it matches the context %) ──
(( ctx_load > ctx_pct )) && line+=$' \e[1;38;5;220m♻ '"${ctx_load}%"$'\e[0m'

# ── 5h / 7d limits with reset countdown (each hidden when not sent) ──
LIM_FMT=$' \e[38;5;240m·\e[0m \e[38;5;75m%s%s:\e[0m \e[1;38;5;226m%s%%\e[0m'        # first meter: label, countdown, used
LIM_NEXT=$' \e[38;5;240m·\e[0m \e[38;5;75m%s%s:\e[0m \e[1;38;5;226m%s%%\e[0m'   # the ones after it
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
