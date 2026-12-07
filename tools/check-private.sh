#!/usr/bin/env bash
# Fails if private material is tracked by git: anything under private/,
# or any file whose first line carries the private marker.
# Run from anywhere inside the repo. Exit 0 = clean, 1 = leak found.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2
MARK="BUILDWISE-""PRIVATE"
bad=0

while IFS= read -r -d '' f; do
  case "$f" in
    private/*) echo "tracked private file: $f"; bad=1; continue ;;
  esac
  if [ -f "$f" ] && head -n 1 -- "$f" | grep -qF "$MARK"; then
    echo "file marked private: $f"; bad=1
  fi
done < <(git ls-files -z --cached)

[ "$bad" = 0 ] && echo "check-private: clean"
exit "$bad"
