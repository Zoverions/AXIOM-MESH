import assert from 'node:assert/strict';
import test from 'node:test';

/*
 * Synthetic evaluator fixture for #1040.
 *
 * This fixture reproduces the measurement boundary described by SelfLoop-RL
 * without importing a model, provider, runtime, tokenizer, or benchmark data.
 * An anchor stream may classify items by baseline budget exhaustion, but the
 * scored baseline, candidate, and same-model placebo must use disjoint draws.
 */

const fixture = Object.freeze({
  schema: 'axiom-inference-policy-comparison-fixture.v0',
  source_candidate: Object.freeze({
    repository: 'shibing624/selfloop-rl',
    revision: '6fa007c679cd42530843c407b26a8c30be1f2fa3',
    evidence_class: 'source-inspected-not-reproduced'
  }),
  anchor: Object.freeze({
    stream_id: 'anchor-stream-a',
    threshold: 2,
    samples: Object.freeze([
      Object.freeze({ item_id: 'item-1', cap_hits: 3 }),
      Object.freeze({ item_id: 'item-2', cap_hits: 2 }),
      Object.freeze({ item_id: 'item-3', cap_hits: 0 }),
      Object.freeze({ item_id: 'item-4', cap_hits: 1 })
    ])
  }),
  scored_streams: Object.freeze({
    baseline: 'baseline-stream-b',
    candidate: 'candidate-stream-c',
    placebo: 'placebo-stream-d'
  }),
  budgets: Object.freeze([1024, 2048, 4096]),
  authority_effect: 'none',
  network_effect: 'none',
  credential_visibility: 'none',
  runtime_activation: false,
  selection_effect: 'none',
  capability_promotion: false
});

function requireDistinctStreams(anchorStreamId, scoredStreams) {
  const ids = [anchorStreamId, ...Object.values(scoredStreams)];
  assert.equal(new Set(ids).size, ids.length, 'anchor and scored streams must be disjoint');
}

function deriveGroups(anchor) {
  assert.ok(Number.isInteger(anchor.threshold) && anchor.threshold > 0);
  const groups = new Map();
  for (const sample of anchor.samples) {
    assert.equal(groups.has(sample.item_id), false, `duplicate anchor item ${sample.item_id}`);
    assert.ok(Number.isInteger(sample.cap_hits) && sample.cap_hits >= 0);
    groups.set(sample.item_id, sample.cap_hits >= anchor.threshold ? 'frequent-cap' : 'other');
  }
  return groups;
}

function indexScores(records, expectedItems) {
  const indexed = new Map();
  for (const record of records) {
    assert.equal(indexed.has(record.item_id), false, `duplicate score item ${record.item_id}`);
    assert.equal(typeof record.correct, 'boolean');
    assert.ok(Number.isInteger(record.output_tokens) && record.output_tokens >= 0);
    indexed.set(record.item_id, record);
  }
  assert.deepEqual([...indexed.keys()].sort(), [...expectedItems].sort());
  return indexed;
}

function comparePolicies({ groups, baseline, candidate }) {
  const itemIds = [...groups.keys()];
  const baselineByItem = indexScores(baseline, itemIds);
  const candidateByItem = indexScores(candidate, itemIds);
  const result = {};

  for (const groupName of ['frequent-cap', 'other', 'all']) {
    const selected = itemIds.filter(itemId => groupName === 'all' || groups.get(itemId) === groupName);
    assert.ok(selected.length > 0);

    let baselineCorrect = 0;
    let candidateCorrect = 0;
    let baselineTokens = 0;
    let candidateTokens = 0;

    for (const itemId of selected) {
      const baselineRecord = baselineByItem.get(itemId);
      const candidateRecord = candidateByItem.get(itemId);
      baselineCorrect += Number(baselineRecord.correct);
      candidateCorrect += Number(candidateRecord.correct);
      baselineTokens += baselineRecord.output_tokens;
      candidateTokens += candidateRecord.output_tokens;
    }

    result[groupName] = Object.freeze({
      item_count: selected.length,
      accuracy_delta_pp: ((candidateCorrect - baselineCorrect) / selected.length) * 100,
      token_savings_fraction: baselineTokens === 0 ? null : 1 - (candidateTokens / baselineTokens)
    });
  }

  return Object.freeze(result);
}

function recordsForBudget(budget) {
  const scaled = value => Math.min(value, budget);
  const baseline = [
    { item_id: 'item-1', correct: budget === 4096 ? false : true, output_tokens: budget },
    { item_id: 'item-2', correct: false, output_tokens: budget },
    { item_id: 'item-3', correct: true, output_tokens: scaled(1000) },
    { item_id: 'item-4', correct: true, output_tokens: scaled(1200) }
  ];
  const candidate = [
    { item_id: 'item-1', correct: true, output_tokens: scaled(3500) },
    { item_id: 'item-2', correct: false, output_tokens: scaled(3000) },
    { item_id: 'item-3', correct: true, output_tokens: scaled(500) },
    { item_id: 'item-4', correct: true, output_tokens: scaled(600) }
  ];
  return { baseline, candidate };
}

test('disjoint anchor membership stays fixed across output budgets', () => {
  requireDistinctStreams(fixture.anchor.stream_id, fixture.scored_streams);
  const groups = deriveGroups(fixture.anchor);

  assert.deepEqual(
    Object.fromEntries(groups),
    {
      'item-1': 'frequent-cap',
      'item-2': 'frequent-cap',
      'item-3': 'other',
      'item-4': 'other'
    }
  );

  for (const budget of fixture.budgets) {
    const scores = recordsForBudget(budget);
    const comparison = comparePolicies({ groups, ...scores });
    assert.equal(comparison['frequent-cap'].item_count, 2);
    assert.equal(comparison.other.item_count, 2);
    assert.equal(comparison.all.item_count, 4);
  }

  const comparison4096 = comparePolicies({ groups, ...recordsForBudget(4096) });
  assert.equal(comparison4096['frequent-cap'].accuracy_delta_pp, 50);
  assert.equal(comparison4096.other.accuracy_delta_pp, 0);
  assert.equal(comparison4096.other.token_savings_fraction, 0.5);
  assert.ok(comparison4096['frequent-cap'].token_savings_fraction > 0);
});

test('same-model placebo remains visible instead of being folded into candidate gain', () => {
  requireDistinctStreams(fixture.anchor.stream_id, fixture.scored_streams);
  const groups = deriveGroups(fixture.anchor);
  const baseline = recordsForBudget(4096).baseline;
  const placebo = [
    { item_id: 'item-1', correct: true, output_tokens: 4096 },
    { item_id: 'item-2', correct: false, output_tokens: 4096 },
    { item_id: 'item-3', correct: true, output_tokens: 1000 },
    { item_id: 'item-4', correct: false, output_tokens: 1200 }
  ];

  const comparison = comparePolicies({ groups, baseline, candidate: placebo });
  assert.equal(comparison.all.accuracy_delta_pp, 0);
  assert.equal(comparison['frequent-cap'].accuracy_delta_pp, 50);
  assert.equal(comparison.other.accuracy_delta_pp, -50);
  assert.equal(comparison.all.token_savings_fraction, 0);
});

test('stream reuse, missing items, and boundary widening fail closed', () => {
  assert.throws(
    () => requireDistinctStreams(fixture.anchor.stream_id, {
      ...fixture.scored_streams,
      baseline: fixture.anchor.stream_id
    }),
    /must be disjoint/
  );

  const groups = deriveGroups(fixture.anchor);
  const { baseline, candidate } = recordsForBudget(4096);
  assert.throws(
    () => comparePolicies({ groups, baseline, candidate: candidate.slice(1) }),
    /item/
  );

  assert.deepEqual(
    {
      authority_effect: fixture.authority_effect,
      network_effect: fixture.network_effect,
      credential_visibility: fixture.credential_visibility,
      runtime_activation: fixture.runtime_activation,
      selection_effect: fixture.selection_effect,
      capability_promotion: fixture.capability_promotion
    },
    {
      authority_effect: 'none',
      network_effect: 'none',
      credential_visibility: 'none',
      runtime_activation: false,
      selection_effect: 'none',
      capability_promotion: false
    }
  );
});
