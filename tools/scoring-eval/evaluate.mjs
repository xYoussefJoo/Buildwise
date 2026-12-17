const IDENTIFYING_FIELDS = new Set([
  'name', 'email', 'phone', 'repo_url', 'github_url', 'member_id', 'member_name',
  'username', 'full_name', 'address', 'location', 'repo', 'repository_url', 'url',
]);
const SCORES = new Set([0, 1, 2]);
const OPAQUE_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;

function assertScore(value, label) {
  if (!Number.isInteger(value) || !SCORES.has(value)) {
    throw new TypeError(`${label} score must be 0, 1, or 2`);
  }
}

function round(value) {
  return Number(value.toFixed(6));
}

/**
 * Evaluate anonymised, consented explanation scores.
 *
 * `caught` is deterministic bug matching and is never inferred from model scores.
 * AI/human explanation agreement is calculated only for caught bugs.
 */
export function evaluateScoringBatch(rows) {
  if (!Array.isArray(rows)) throw new TypeError('rows must be an array');

  let caught = 0;
  let missed = 0;
  let agreements = 0;
  let evaluated = 0;
  let totalCost = 0;
  const submissions = new Set();
  const seenPairs = new Set();

  for (const [index, row] of rows.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new TypeError(`row ${index} must be an object`);
    }
    for (const field of IDENTIFYING_FIELDS) {
      if (Object.hasOwn(row, field) && row[field] !== undefined && row[field] !== null && row[field] !== '') {
        throw new Error(`identifying field '${field}' is not allowed`);
      }
    }
    if (row.consent_reuse !== true) throw new Error(`row ${index} requires consent_reuse=true`);
    if (row.consent_claude !== true) throw new Error(`row ${index} requires consent_claude=true`);
    if (typeof row.submission_id !== 'string' || !OPAQUE_TOKEN.test(row.submission_id)) {
      throw new TypeError(`row ${index} submission_id is required and must be an opaque token`);
    }
    if (typeof row.member_id_hash !== 'string' || !SHA256.test(row.member_id_hash)) {
      throw new TypeError(`row ${index} member_id_hash must be a SHA-256 hex digest`);
    }
    if (typeof row.bug_id !== 'string' || !OPAQUE_TOKEN.test(row.bug_id)) throw new TypeError(`row ${index} bug_id is required and must be an opaque token`);
    if (typeof row.caught !== 'boolean') throw new TypeError(`row ${index} caught must be boolean`);
    if (typeof row.cost_usd !== 'number' || !Number.isFinite(row.cost_usd) || row.cost_usd < 0) {
      throw new TypeError(`row ${index} cost_usd must be a non-negative number`);
    }

    const pair = `${row.submission_id}\u0000${row.bug_id}`;
    if (seenPairs.has(pair)) throw new Error(`duplicate submission_id + bug_id: ${row.submission_id}/${row.bug_id}`);
    seenPairs.add(pair);
    submissions.add(row.submission_id);
    totalCost += row.cost_usd;
    if (row.caught) {
      caught += 1;
      assertScore(row.human_explanation_score, `row ${index} human_explanation`);
      assertScore(row.model_explanation_score, `row ${index} model_explanation`);
      evaluated += 1;
      if (row.human_explanation_score === row.model_explanation_score) agreements += 1;
    } else {
      missed += 1;
      if (row.human_explanation_score !== null || row.model_explanation_score !== null) {
        throw new Error(`row ${index} missed bug must have null explanation scores`);
      }
    }
  }

  return {
    caughtMissed: { caught, missed },
    explanationAgreement: {
      agreements,
      evaluated,
      exact_agreement: evaluated === 0 ? null : round(agreements / evaluated),
    },
    cost: {
      submissions: submissions.size,
      total_usd: round(totalCost),
      average_usd_per_submission: submissions.size === 0 ? 0 : round(totalCost / submissions.size),
    },
  };
}
