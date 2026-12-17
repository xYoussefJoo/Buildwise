# Exercise spec (roadmap spike S1)

One JSON file per exercise, the format the web app will load. Built from answer keys and git, so code and keys never drift apart.

```
node tools/exercise-spec/build.mjs                # writes private/exercise-specs/<id>.json
node --test tools/exercise-spec/build.test.mjs    # format + every anchor still resolves
```

**Inputs and outputs are private** (`private/exercise-keys.mjs` → `private/exercise-specs/`): they hold the answers. Only this converter is public.

## Versioned format

Every generated spec has `schema: "buildwise.exercise-spec"` and `version: 1`.
The converter validates the complete 15-exercise inventory before writing output;
an added or missing key fails the build so launch preparation cannot silently
skip an exercise. The public `expectedMinutes` range is retained for backwards
compatibility and is repeated under `review` with the deterministic scoring
mode and the rubric's explanation rules.

## Key fields (what a person writes)

| Field | Meaning |
|---|---|
| `id`, `kind` | `daily-diff`, `placement` or `incident` |
| `track`, `level` | `ts` or `dotnet`; `junior` or `mid` |
| `source` | `repo` (path from the repo root), `path` (folder), `base` and `head` git refs (no `base` for incidents), optional `include` (sub-folders) |
| `bugs[]` | `id`, `title`, `category` (one of the 8), optional unique `alsoAccept`, `file`, **`start` / `end` anchors**, `why`, `fix`, optional `test` |
| `notBugs[]` | distractors: `file`, anchors, `why` (flagging one is a false alarm) |
| `evidence[]`, `redHerrings[]` | incidents only |

**Anchors, not line numbers:** `start` (and optional `end`) are snippets that must appear **exactly once** in the file at `head`. The converter turns them into `lines: { from, to }`. If code moves, an anchor disappears or repeats, or an end anchor occurs before the start, the build fails loudly.

## What the converter adds

`context` (README or brief), `diff` (unified, `base..head`), `files[]` (`path`, `head`, `base` contents of changed files; all files for incidents), and `lines` on every bug, not-bug and evidence item.
Each bug also carries the canonical `explanationRules` map: 0 = vague or unsupported, 1 = what is wrong, 2 = what + why it matters + how to fix it. This is the existing `cohort/rubrics/daily-diff.md` rule, not an answer-key guess. `review.scoring` is `deterministic-catch-plus-explanation`; line/category matching decides caught or missed and explanation quality is scored separately.

**Matching rule the app uses** (roadmap, Phase 1): a finding catches a bug when its line range overlaps `lines` and its category is the bug's `category` or in `alsoAccept`.
