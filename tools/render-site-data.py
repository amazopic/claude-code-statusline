#!/usr/bin/env python3
"""Capture real status-line output for the landing page.

Runs statusline-bundle.sh once per theme, variant and load level (0-100 %),
splits every line into "before the limits", "the limits" and "after the
limits", and writes what the page needs:

  docs/assets/lines/index.json     every theme at a glance, the blocks, the limits
  docs/assets/lines/<theme>.json   one theme at all 101 load levels

Nothing on the page imitates the script: what you see there is what it prints.

Usage (from the repo root, needs bash, jq and git):
  python3 tools/render-site-data.py [--jobs N]
"""
import argparse, json, os, re, shutil, subprocess, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUNDLE = ROOT / "statusline-bundle.sh"
OUT = ROOT / "docs/assets/lines"
LEVELS = range(101)
GLANCE_CTX, GLANCE_5H = 44, 31          # the load shown in the theme list
SGR = re.compile(r"((?:\x1b\[[0-9;]*m)+)")
LIMITS = re.compile(r"(?:\x1b\[[0-9;]*m)*5h\{.*?7d\{[^}]*\}[^%]*%(?:\x1b\[0m)?", re.S)


def payload(ctx, used5h, cwd, transcript, compact=None):
    """The JSON Claude Code would send at this load."""
    now, tok = time.time(), ctx * 10_000
    out = 0 if ctx == 0 else 1200
    return {
        "model": {"id": "claude-opus-5-6", "display_name": "Opus 5.6"},
        "workspace": {"current_dir": str(cwd), "repo": {"owner": "you", "name": "project"}, "git_worktree": "hotfix"},
        "session_name": "fix login redirect",
        "cost": {"total_cost_usd": round(ctx * 0.042, 2), "total_lines_added": ctx * 9, "total_lines_removed": ctx * 2,
                 "total_duration_ms": ctx * 99_000, "total_api_duration_ms": 41_300},
        "transcript_path": str(transcript),
        "effort": {"level": "high"}, "thinking": {"enabled": True}, "fast_mode": True,
        "pr": {"number": 128, "review_state": "approved"}, "vim": {"mode": "NORMAL"}, "agent": {"name": "reviewer"},
        "prompt_cache": {"hit_ratio": 0.91, "warm": True},
        "context_window": {
            "context_window_size": 1_000_000, "used_percentage": ctx if compact is None else compact,
            "total_input_tokens": tok, "total_output_tokens": out,
            "current_usage": {"input_tokens": tok - tok * 9 // 10, "output_tokens": out,
                              "cache_read_input_tokens": tok * 9 // 10, "cache_creation_input_tokens": 0}},
        "rate_limits": {
            "five_hour": {"used_percentage": used5h, "resets_at": int(now) + 45 + round(294 - 2.4 * used5h) * 60},
            "seven_day": {"used_percentage": round(4 + used5h * .36), "resets_at": int(now) + 1830 + (164 - used5h) * 3600}},
    }


def demo_repo(base):
    """A throwaway repo: main, 2 ahead, 1 behind, 2 staged and 3 modified files."""
    d = base / "project"; d.mkdir()
    env = dict(os.environ, GIT_AUTHOR_NAME="demo", GIT_AUTHOR_EMAIL="demo@example.com", GIT_COMMITTER_NAME="demo",
               GIT_COMMITTER_EMAIL="demo@example.com", GIT_CONFIG_GLOBAL="/dev/null", GIT_CONFIG_NOSYSTEM="1")
    git = lambda *a: subprocess.run(["git", "-C", str(d), *a], env=env, check=True, capture_output=True)
    git("init", "-q", "-b", "main")
    for i in range(5): (d / f"f{i}").write_text("a\n")
    git("add", "."); git("commit", "-qm", "base"); git("branch", "up")
    git("commit", "-qm", "a", "--allow-empty"); git("commit", "-qm", "b", "--allow-empty")
    git("checkout", "-q", "up"); git("commit", "-qm", "c", "--allow-empty"); git("checkout", "-q", "main")
    git("branch", "-q", "--set-upstream-to=up", "main")
    for i in range(5): (d / f"f{i}").write_text("b\n")
    git("add", "f0", "f1")
    return d


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--jobs", type=int, default=max(2, (os.cpu_count() or 4) // 2))
    jobs = ap.parse_args().jobs
    base = Path(tempfile.mkdtemp(prefix="statusline-site-"))
    bin_ = base / "bin"; bin_.mkdir()
    (bin_ / "hostname").write_text("#!/bin/sh\necho laptop\n"); (bin_ / "hostname").chmod(0o755)
    cwd, transcript = demo_repo(base), ROOT / "screenshots/fixture.jsonl"
    env = dict(os.environ, PATH=f"{bin_}:{os.environ['PATH']}", LC_ALL="C.UTF-8")

    def home(name, conf):
        h = base / "home" / name / ".claude"; h.mkdir(parents=True, exist_ok=True)
        (h / "statusline.conf").write_text(conf); return str(h.parent)

    def run(h, *load, **kw):          # the payload is built here: its reset times count from now
        data = payload(*load, cwd, transcript, **kw)
        r = subprocess.run(["bash", str(BUNDLE)], input=json.dumps(data), env=dict(env, HOME=h), capture_output=True, text=True)
        if r.returncode or r.stderr: raise SystemExit(f"{h}: {r.stderr or r.returncode}")
        return r.stdout.rstrip("\n")

    listing = subprocess.run(["bash", str(BUNDLE), "list"], env=dict(env, HOME=home("_", "")), capture_output=True, text=True).stdout
    names = [l.split()[0] for l in listing.splitlines()[1:] if l.strip()]
    homes = {n + v: home(n + v, f'THEME={n + v}\nBLOCKS=""\n') for n in names for v in ("", "-compact")}

    limits, out = [], {n: {"t": [], "d": [], "c": []} for n in names}
    index = {"limits": limits, "lines": {}, "blocks": {}}
    with ThreadPoolExecutor(jobs) as ex:
        grid = {(k, l): ex.submit(run, h, l, l) for k, h in homes.items() for l in LEVELS}
        for n in names:
            o, seen = out[n], {}
            ref = lambda s: [seen.setdefault(p, len(seen)) for p in re.sub(SGR, "\0\\1", s).split("\0") if p]
            for key, k in (("d", n), ("c", n + "-compact")):
                rows, lims = [], []
                for l in LEVELS:
                    line = grid[k, l].result(); m = LIMITS.search(line)
                    if not m: raise SystemExit(f"{k}: no limits in {line!r}")
                    rows.append([ref(line[:m.start()]), ref(line[m.end():])]); lims.append(m[0])
                if lims not in limits: limits.append(lims)
                o[key] = rows; o[key + "l"] = limits.index(lims)
            o["t"] = list(seen)
            glance = lambda key: "".join(o["t"][i] for i in o[key][GLANCE_CTX][0]) + limits[o[key + "l"]][GLANCE_5H] + \
                                 "".join(o["t"][i] for i in o[key][GLANCE_CTX][1])
            index["lines"][n] = [glance("d"), glance("c")]

    # Single blocks, at the load the "Read the line" section talks about
    blocks = re.findall(r"^block_(\w+)\(\)", BUNDLE.read_text(), re.M)
    for b in dict.fromkeys(blocks):
        b = b.replace("_", "-")
        index["blocks"][b] = run(home("_" + b, f'THEME=custom\nBLOCKS="{b}"\n'), 20, 62, compact=49)

    OUT.mkdir(parents=True, exist_ok=True)
    dump = lambda p, d: p.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    dump(OUT / "index.json", index)
    for n, d in out.items(): dump(OUT / f"{n}.json", d)
    shutil.rmtree(base)
    print(f"{len(names)} themes x 2 x {len(LEVELS)} levels, {len(index['blocks'])} blocks, {len(limits)} limit styles")


if __name__ == "__main__":
    main()
