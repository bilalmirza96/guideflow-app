#!/usr/bin/env bash
# Rebuilds the hunt's working folder. Usage: bash benchmarks/10wh/setup.sh /path/to/new/folder
# Needs git, node, npm, patch, python3, and Playwright with Chromium. Timing scripts also use flock and timeout (Linux).
set -euo pipefail
[ $# = 1 ] || { echo "usage: $0 <new folder>"; exit 2; }
SRC=$(cd "$(dirname "$0")" && pwd); REPO=$(git -C "$SRC" rev-parse --show-toplevel)
[ ! -e "$1" ] || { echo "$1 already exists; pick a new folder"; exit 2; }
mkdir -p "$1"; W=$(cd "$1" && pwd)
cp -R "$SRC"/. "$W"/; rm "$W/setup.sh"
# The scripts were written with fixed paths; these markers stand in for them.
grep -rlE '@WORK@|@PGDATA@' "$W" --exclude=README.md | while read -r f; do
  sed "s|@WORK@|$W|g;s|@PGDATA@|$W/pgdata|g" "$f" > "$f.tmp"; cat "$f.tmp" > "$f"; rm "$f.tmp"; done
# App versions the scripts compare. Pinned commits, so later pushes don't change the numbers.
tree(){ mkdir -p "$W/trees/$1"
  git -C "$REPO" cat-file -e "$2^{commit}" 2>/dev/null || git -C "$REPO" fetch -q origin "$2"
  git -C "$REPO" archive "$2" prototype docs | tar x -C "$W/trees/$1"; }
tree main 2577453984af9d32cb9766d20c10e47e27945790
tree idle-pulse c612b92a6e4dba0e8c819c0d4024bb6e61677937
tree feed-once 4a4653403c8f261966ed5990d88b660253d4a2c3
tree on-demand-libs 781839590b7b4e6356224327ba77c790f10e711f
# All three PRs combined.
mkdir -p "$W/verify/merged"; cp -R "$W/trees/main/prototype" "$W/verify/merged/"
patch -s --binary "$W/verify/merged/prototype/guideflow-app.html" "$W/variants/merged.patch"
# One-change copies of the app.
while IFS=$'\t' read -r out base patchfile pages; do
  if [ "$base" = main ]; then P="$W/trees/main/prototype"; else P="$W/verify/merged/prototype"; fi
  d=$(dirname "$W/$out"); mkdir -p "$d"; cp "$P/guideflow-app.html" "$W/$out"
  if [ "$patchfile" != - ]; then patch -s --binary "$W/$out" "$W/$patchfile"; fi
  if [ "$pages" = pages ]; then cp "$P"/*.js "$d/"; cp -R "$P/pages" "$d/"; fi
done < "$W/variants.tsv"
(cd "$W/harness/vendor" && npm ci --silent --no-audit --no-fund)
touch "$W/timing.lock"
echo "Ready: $W"
