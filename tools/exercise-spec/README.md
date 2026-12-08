# Exercise spec (roadmap spike S1)

One JSON file per exercise, the format the web app will load. Built from answer keys and git, so code and keys never drift apart.

```
node tools/exercise-spec/build.mjs                # writes private/exercise-specs/<id>.json
node --test tools/exercise-spec/build.test.mjs    # format + every anchor still resolves
```

**Inputs and outputs are private** (`private/exercise-keys.mjs` → `private/exercise-specs/`): they hold the answers. Only this converter is public.

## Key fields (what a person writes)

| Field | Meaning |
|---|---|
| `id`, `kind` | `daily-diff`, `placement` or `incident` |
| `track`, `level` | `ts` or `dotnet`; `junior` or `mid` |
| `source` | `repo` (path from the repo root), `path` (folder), `base` and `head` git refs (no `base` for incidents), optional `include` (sub-folders) |
| `bugs[]` | `id`, `title`, `category` (one of the 8), optional `alsoAccept`, `file`, **`start` / `end` anchors**, `why`, `fix`, optional `test` |
| `notBugs[]` | distractors: `file`, anchors, `why` (flagging one is a false alarm) |
| `evidence[]`, `redHerrings[]` | incidents only |

**Anchors, not line numbers:** `start` (and optional `end`) are snippets that must appear **exactly once** in the file at `head`. The converter turns them into `lines: { from, to }`. If code moves, the lines follow; if an anchor disappears or repeats, the build fails loudly.

## What the converter adds

`context` (README or brief), `diff` (unified, `base..head`), `files[]` (`path`, `head`, `base` contents of changed files; all files for incidents), and `lines` on every bug, not-bug and evidence item.

**Matching rule the app uses** (roadmap, Phase 1): a finding catches a bug when its line range overlaps `lines` and its category is the bug's `category` or in `alsoAccept`.
