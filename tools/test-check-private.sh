#!/usr/bin/env bash
# Tests tools/check-private.sh (both modes) in a throwaway repo.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
CHECK="$HERE/check-private.sh"
MARK="BUILDWISE-""PRIVATE"
ZERO=0000000000000000000000000000000000000000
pass=0; fail=0

# run_case name expected_exit expected_text [pre-push stdin]
run_case() {
  local out code
  if [ $# -ge 4 ]; then
    out="$(cd "$REPO" && printf '%s\n' "$4" | bash "$CHECK" --pre-push 2>&1)"; code=$?
  else
    out="$(cd "$REPO" && bash "$CHECK" 2>&1)"; code=$?
  fi
  if [ "$code" = "$2" ] && { [ -z "$3" ] || grep -qF "$3" <<<"$out"; }; then
    pass=$((pass+1)); echo "ok   $1"
  else
    fail=$((fail+1)); echo "FAIL $1 (exit $code, output: $out)"
  fi
}
commit() { git -C "$REPO" -c user.name=t -c user.email=t@t commit -qm "$1"; }

REPO="$(mktemp -d)"
trap 'rm -rf "$REPO"' EXIT

REAL_GIT="$(command -v git)"
FAIL_GIT_DIR="$REPO/failing-git"
mkdir -p "$FAIL_GIT_DIR"
cat > "$FAIL_GIT_DIR/git" <<EOF
#!/usr/bin/env bash
if [ "\${1:-}" = "\${FAIL_GIT_SUBCOMMAND:-}" ]; then
  echo "simulated git failure: \${1:-}" >&2
  exit 74
fi
exec "$REAL_GIT" "\$@"
EOF
chmod +x "$FAIL_GIT_DIR/git"

run_git_failure_case() {
  local name="$1" subcommand="$2" input="${3:-}" out code
  if [ -n "$input" ]; then
    out="$(cd "$REPO" && printf '%s\n' "$input" | PATH="$FAIL_GIT_DIR:$PATH" FAIL_GIT_SUBCOMMAND="$subcommand" bash "$CHECK" --pre-push 2>&1)"; code=$?
  else
    out="$(cd "$REPO" && PATH="$FAIL_GIT_DIR:$PATH" FAIL_GIT_SUBCOMMAND="$subcommand" bash "$CHECK" 2>&1)"; code=$?
  fi
  if [ "$code" -ne 0 ] && grep -qF "git $subcommand failed" <<<"$out"; then
    pass=$((pass+1)); echo "ok   $name"
  else
    fail=$((fail+1)); echo "FAIL $name (exit $code, output: $out)"
  fi
}

git -C "$REPO" init -q -b main && git -C "$REPO" config core.autocrlf false
printf 'private/\n' > "$REPO/.gitignore"
printf '# Public\n\nMentions %s further down, which is fine.\n' "$MARK" > "$REPO/README.md"
mkdir -p "$REPO/private" && printf '<!-- %s -->\nanswer: the token never expires\n' "$MARK" > "$REPO/private/secret.txt"
git -C "$REPO" add -A && commit init

# --- index mode ---
run_case "clean tree passes" 0 "clean"

git -C "$REPO" add -f private/secret.txt
run_case "tracked private/ file fails" 1 "private/secret.txt"
git -C "$REPO" rm -q --cached private/secret.txt

mkdir -p "$REPO/cohort" && printf '<!-- %s -->\nanswer\n' "$MARK" > "$REPO/cohort/leak.md"
git -C "$REPO" add cohort/leak.md
run_case "file starting with the marker fails" 1 "cohort/leak.md"
git -C "$REPO" rm -q --cached cohort/leak.md

printf '#!/usr/bin/env bash\n# %s\necho hi\n' "$MARK" > "$REPO/run.sh"
git -C "$REPO" add run.sh
run_case "script with the marker under a shebang fails" 1 "run.sh"
git -C "$REPO" rm -q --cached run.sh

mkdir -p "$REPO/Private-old" && printf 'old notes\n' > "$REPO/Private-old/notes.md"
git -C "$REPO" add Private-old/notes.md
run_case "renamed private folder fails" 1 "Private-old/notes.md"
git -C "$REPO" rm -q --cached Private-old/notes.md

printf 'PK fake' > "$REPO/scores.xlsx"
git -C "$REPO" add scores.xlsx
run_case "spreadsheet fails" 1 "scores.xlsx"
git -C "$REPO" rm -q --cached scores.xlsx

mkdir -p "$REPO/notes" && cp "$REPO/private/secret.txt" "$REPO/notes/copy.txt"
git -C "$REPO" add notes/copy.txt
run_case "a private file copied to a public folder keeps its marker and fails" 1 "notes/copy.txt"
git -C "$REPO" rm -q --cached notes/copy.txt

# --- pre-push mode: checks the commits being pushed, not the checkout ---
run_case "clean push passes" 0 "clean" "refs/heads/main $(git -C "$REPO" rev-parse HEAD) refs/heads/main $ZERO"

git -C "$REPO" add -f private/secret.txt && commit "oops"
git -C "$REPO" rm -q --cached private/secret.txt && commit "remove it again"
run_case "file added then removed in history fails" 1 "private/secret.txt" \
  "refs/heads/main $(git -C "$REPO" rev-parse HEAD) refs/heads/main $ZERO"

git -C "$REPO" checkout -q -b leaky
printf '<!-- %s -->\nanswer\n' "$MARK" > "$REPO/cohort/leak.md" && git -C "$REPO" add cohort/leak.md && commit leak
leaky=$(git -C "$REPO" rev-parse HEAD)
git -C "$REPO" checkout -q main
run_case "other branch pushed from main fails" 1 "cohort/leak.md" "refs/heads/leaky $leaky refs/heads/leaky $ZERO"

run_case "deleting a remote branch passes" 0 "clean" "(delete) $ZERO refs/heads/old $leaky"

# --- Git command failures must fail closed ---
run_git_failure_case "git ls-files failure blocks index check" "ls-files"
head_sha=$(git -C "$REPO" rev-parse HEAD)
push_line="refs/heads/main $head_sha refs/heads/main $ZERO"
run_git_failure_case "git rev-list failure blocks pre-push check" "rev-list" "$push_line"
run_git_failure_case "git diff-tree failure blocks pre-push check" "diff-tree" "$push_line"
run_git_failure_case "git cat-file failure blocks index check" "cat-file"

# --- the real repo ---
mode=$(git -C "$HERE/.." ls-files -s tools/hooks/pre-push | cut -d' ' -f1)
if [ "$mode" = 100755 ]; then pass=$((pass+1)); echo "ok   pre-push hook is executable in git"
else fail=$((fail+1)); echo "FAIL pre-push hook mode is $mode, not 100755"; fi

echo "$pass passed, $fail failed"
[ "$fail" = 0 ]
