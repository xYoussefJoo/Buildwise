import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const module = JSON.parse(await readFile(new URL('../../docs/mvp/clean-code/module.json', import.meta.url), 'utf8'));

test('published Clean Code v1 contains ten ordered TS and C# lessons', () => {
  assert.equal(module.schemaVersion, 1);
  assert.equal(module.moduleSlug, 'clean-code');
  assert.equal(module.version, 1);
  assert.equal(module.lessons.length, 10);
  assert.deepEqual(module.lessons.map((lesson) => lesson.order), Array.from({ length: 10 }, (_, i) => i + 1));
  assert.equal(new Set(module.lessons.map((lesson) => lesson.lessonId)).size, 10);
  for (const lesson of module.lessons) {
    assert.ok(lesson.objective.trim());
    assert.ok(lesson.blocks.length > 0);
    assert.ok(lesson.example.typescript.trim());
    assert.ok(lesson.example.csharp.trim());
    assert.ok(lesson.tradeoff.trim());
    assert.ok(lesson.check.question.trim());
    assert.ok(lesson.check.feedback.trim());
  }
});

test('final challenge has four unique versioned server-scored pins', () => {
  assert.deepEqual(module.finalChallenge.estimatedMinutes, [15, 20]);
  const variants = Object.values(module.finalChallenge.tracks)
    .flatMap((track) => [track.juniorVariant, track.midVariant]);
  assert.equal(variants.length, 4);
  assert.equal(new Set(variants.map((variant) => variant.stableId)).size, 4);
  for (const variant of variants) {
    assert.ok(variant.stableId.startsWith('clean-code-order-discount-'));
    assert.equal(variant.version, 1);
    assert.equal(variant.type, 'dailyDiff');
    assert.ok(variant.brief.trim());
  }
  assert.ok(module.finalChallenge.sampleDiffs.typescript.includes('subtotal > 100'));
  assert.ok(module.finalChallenge.sampleDiffs.csharp.includes('subtotal > 100m'));
});
