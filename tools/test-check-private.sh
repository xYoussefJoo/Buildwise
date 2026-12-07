#!/usr/bin/env bash
# Tests tools/check-private.sh in a throwaway repo.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
CHECK="$HERE/check-private.sh"
MARK="BUILDWISE-""PRIVATE"
pass=0; fail=0

run_case() { # name, expected exit, expected text in output
  local out code
  out="$(cd "$REPO" && bash "$CHECK" 2>&1)"; code=$?
  if [ "$code" = "$2" ] && { [ -z "$3" ] || grep -qF "$3" <<<"$out"; }; then
    pass=$((pass+1)); echo "ok   $1"
  else
    fail=$((fail+1)); echo "FAIL $1 (exit $code, output: $out)"
  fi
}

REPO="$(mktemp -d)"
trap 'rm -rf "$REPO"' EXIT
git -C "$REPO" init -q && git -C "$REPO" config core.autocrlf false
printf 'private/\n' > "$REPO/.gitignore"
printf '# Public\nMentions %s in the middle, which is fine.\n' "$MARK" > "$REPO/README.md"
git -C "$REPO" add -A && git -C "$REPO" -c user.name=t -c user.email=t@t commit -qm init

run_case "clean tree passes" 0 ""

mkdir -p "$REPO/private" && echo "secret" > "$REPO/private/x.md"
git -C "$REPO" add -f private/x.md
run_case "tracked private/ file fails" 1 "private/x.md"
git -C "$REPO" rm -q --cached private/x.md

mkdir -p "$REPO/cohort" && printf '<!-- %s -->\nanswer\n' "$MARK" > "$REPO/cohort/leak.md"
git -C "$REPO" add cohort/leak.md
run_case "file starting with the marker fails" 1 "cohort/leak.md"

echo "$pass passed, $fail failed"
[ "$fail" = 0 ]
