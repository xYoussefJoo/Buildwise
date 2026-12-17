# S2 scoring evaluation spike

This directory is a dependency-free, offline protocol for evaluating AI explanation scores against paired human scores. It deliberately does not call a model or read answer keys.

## Input contract

`evaluateScoringBatch(rows)` accepts anonymised rows with:

- `submission_id`: stable opaque batch identifier using only letters, digits, `.`, `_`, or `-`.
- `member_id_hash`: lowercase SHA-256 hex digest of the member ID; never a name, email, repository URL, or other direct identifier.
- `consent_reuse: true`: only opted-in work may enter evaluation.
- `consent_claude: true`: the member explicitly allowed an anonymised first-pass score; this is the workbook's `Members!claude_allowed` gate.
- `bug_id` and deterministic `caught` boolean. Caught/missed is computed by the answer-key matcher elsewhere and is not inferred from the model.
- For caught bugs only: `human_explanation_score` and `model_explanation_score`, each exactly 0, 1, or 2.
- For missed bugs: both explanation scores must be `null`.
- `cost_usd`: measured per row; totals and average are reported per submission.

Each `submission_id` + `bug_id` pair may occur exactly once. Duplicate rows are rejected so agreement and cost metrics cannot be inflated.

The result reports caught/missed counts, exact agreement for caught explanation scores, and total/average cost. A `null` agreement means no caught bugs were evaluated; it is not evidence for the roadmap's 80% target.

## Run the synthetic check

```sh
node --test tools/scoring-eval/evaluate.test.mjs
```

The synthetic fixture proves validation and arithmetic only. Actual model selection, cost, and the 80% human/AI agreement target require opted-in anonymised cohort submissions paired with human 0/1/2 scores during the cohort. Keep answer keys server-side/local and do not add member or placement records here.
