#!/usr/bin/env bash
# Blocks private material from reaching the public repo.
#
#   check-private.sh             checks what git tracks now (the index)
#   check-private.sh --pre-push  reads "<local ref> <local sha> <remote ref> <remote sha>" lines
#                                on stdin (as git's pre-push hook does) and checks every commit
#                                being pushed, including files added and later removed
#
# A file is private if any of these is true:
#   - a folder in its path has "private" in its name, in any case (private/, Private-old/)
#   - it is a spreadsheet (.xlsx, .xls), because member data lives in those
#   - its first two lines carry the private marker (two, so a script's shebang can come first);
#     a copied private file keeps its marker, so copies are caught too
# Exit 0 = clean, 1 = leak found.
set -u
ROOT=$(git rev-parse --show-toplevel) || { echo "check-private: git rev-parse failed" >&2; exit 2; }
cd "$ROOT" || { echo "check-private: cannot cd to repository root" >&2; exit 2; }
MARK="BUILDWISE-""PRIVATE"
ZERO=0000000000000000000000000000000000000000
bad=0

declare -A SEEN=()
check() { # <path> <blob id>
  local path="$1" blob="$2" lower="${1,,}"
  [ -n "${SEEN[$blob:$path]:-}" ] && return
  SEEN[$blob:$path]=1
  if [[ "/$lower" =~ /[^/]*private[^/]*/ ]]; then
    echo "private folder: $path"; bad=1
  elif [[ "$lower" == *.xlsx || "$lower" == *.xls ]]; then
    echo "spreadsheet: $path"; bad=1
  else
    local content_file
    content_file=$(mktemp "${TMPDIR:-/tmp}/buildwise-private.XXXXXX") || {
      echo "check-private: cannot create temporary file for $path" >&2
      bad=1
      return
    }
    if ! git cat-file -p "$blob" >"$content_file" 2>/dev/null; then
      rm -f "$content_file"
      echo "check-private: git cat-file failed for $path" >&2
      bad=1
      return
    fi
    if head -n 2 "$content_file" | grep -qF "$MARK"; then
      echo "file marked private: $path"; bad=1
    fi
    rm -f "$content_file"
  fi
}

if [ "${1:-}" = "--pre-push" ]; then
  while read -r _local_ref local_sha _remote_ref remote_sha; do
    [ "$local_sha" = "$ZERO" ] && continue # deleting a remote branch
    if [ "$remote_sha" = "$ZERO" ]; then range=("$local_sha" --not --remotes); else range=("$remote_sha..$local_sha"); fi
    commits=$(git rev-list "${range[@]}") || {
      echo "check-private: git rev-list failed" >&2
      bad=1
      continue
    }
    while read -r commit; do
      [ -z "$commit" ] && continue
      changes=$(git diff-tree -r --root --no-commit-id --diff-filter=AM "$commit") || {
        echo "check-private: git diff-tree failed for $commit" >&2
        bad=1
        continue
      }
      while IFS=$'\t' read -r meta path; do
        [ -z "$meta" ] && continue
        check "$path" "$(cut -d' ' -f4 <<<"$meta")"
      done <<< "$changes"
    done <<< "$commits"
  done
else
  files=$(git ls-files -s) || { echo "check-private: git ls-files failed" >&2; exit 2; }
  while IFS=$'\t' read -r meta path; do
    [ -z "$meta" ] && continue
    check "$path" "$(cut -d' ' -f2 <<<"$meta")"
  done <<< "$files"
fi

[ "$bad" = 0 ] && echo "check-private: clean"
exit "$bad"
