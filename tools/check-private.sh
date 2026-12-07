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
cd "$(git rev-parse --show-toplevel)" || exit 2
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
  elif git cat-file -p "$blob" 2>/dev/null | head -n 2 | grep -qF "$MARK"; then
    echo "file marked private: $path"; bad=1
  fi
}

if [ "${1:-}" = "--pre-push" ]; then
  while read -r _local_ref local_sha _remote_ref remote_sha; do
    [ "$local_sha" = "$ZERO" ] && continue # deleting a remote branch
    if [ "$remote_sha" = "$ZERO" ]; then range=("$local_sha" --not --remotes); else range=("$remote_sha..$local_sha"); fi
    while read -r commit; do
      while IFS=$'\t' read -r meta path; do
        check "$path" "$(cut -d' ' -f4 <<<"$meta")"
      done < <(git diff-tree -r --root --no-commit-id --diff-filter=AM "$commit")
    done < <(git rev-list "${range[@]}")
  done
else
  while IFS=$'\t' read -r meta path; do
    check "$path" "$(cut -d' ' -f2 <<<"$meta")"
  done < <(git ls-files -s)
fi

[ "$bad" = 0 ] && echo "check-private: clean"
exit "$bad"
