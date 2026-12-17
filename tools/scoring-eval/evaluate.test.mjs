import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateScoringBatch } from './evaluate.mjs';

const H1 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const H2 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

test('synthetic batch separates caught/missed and computes caught agreement and costs', () => {
  const result = evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, bug_id: 'b1', caught: true, human_explanation_score: 2, model_explanation_score: 2, cost_usd: 0.01 },
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, bug_id: 'b2', caught: true, human_explanation_score: 1, model_explanation_score: 0, cost_usd: 0.02 },
    { submission_id: 'S2', member_id_hash: H2, consent_reuse: true, consent_claude: true, bug_id: 'b1', caught: false, human_explanation_score: null, model_explanation_score: null, cost_usd: 0.03 },
  ]);
  assert.deepEqual(result.caughtMissed, { caught: 2, missed: 1 });
  assert.deepEqual(result.explanationAgreement, { agreements: 1, evaluated: 2, exact_agreement: 0.5 });
  assert.deepEqual(result.cost, { submissions: 2, total_usd: 0.06, average_usd_per_submission: 0.03 });
});

test('rejects non-consented or identifying records', () => {
  assert.throws(() => evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: false, bug_id: 'b1', caught: true, human_explanation_score: 2, model_explanation_score: 2, cost_usd: 0 },
  ]), /consent_reuse/);
  assert.throws(() => evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: false, bug_id: 'b1', caught: true, human_explanation_score: 2, model_explanation_score: 2, cost_usd: 0 },
  ]), /consent_claude/);
  assert.throws(() => evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, email: 'a@example.test', bug_id: 'b1', caught: true, human_explanation_score: 2, model_explanation_score: 2, cost_usd: 0 },
  ]), /identifying field/);
});

test('requires 0/1/2 scores only for caught bugs and null for misses', () => {
  assert.throws(() => evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, bug_id: 'b1', caught: true, human_explanation_score: 3, model_explanation_score: 2, cost_usd: 0 },
  ]), /score/);
  assert.throws(() => evaluateScoringBatch([
    { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, bug_id: 'b1', caught: false, human_explanation_score: 0, model_explanation_score: null, cost_usd: 0 },
  ]), /missed bug/);
});

test('rejects duplicate submission and bug pairs and weak anonymization', () => {
  const row = { submission_id: 'S1', member_id_hash: H1, consent_reuse: true, consent_claude: true, bug_id: 'b1', caught: true, human_explanation_score: 2, model_explanation_score: 2, cost_usd: 0.01 };
  assert.throws(() => evaluateScoringBatch([row, { ...row }]), /duplicate submission_id \+ bug_id/);
  assert.throws(() => evaluateScoringBatch([{ ...row, member_id_hash: 'h1' }]), /SHA-256/);
  assert.throws(() => evaluateScoringBatch([{ ...row, submission_id: 'member@example.test' }]), /opaque token/);
});
