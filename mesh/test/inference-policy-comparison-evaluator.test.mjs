import assert from 'node:assert/strict';
import test from 'node:test';

/*
 * Synthetic evaluator fixture for #1040.
 *
 * This fixture reproduces a measurement boundary described by SelfLoop-RL
 * without importing a model, provider, runtime, tokenizer, or benchmark data.
 * The upstream RFC-002 correction showed that an omitted arm mode can silently
 * select normal/frozen inference. Arm modes and observed adapter state must
 * therefore be explicit, while scored streams remain disjoint.
 */

const fixture = Object.freeze({
  schema: 'axiom-inference-policy-comparison-fixture.v0',
  source_candidate: Object.freeze({
    repository: 'shibing624/selfloop-rl',
    revision: '1456b1214c64d9c1971364acf2734912e399ad96',
    supersedes_revision: '6fa007c679cd42530843c407b26a8c30be1f2fa3',
    evidence_class: 'source-corrected-not-reproduced'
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
  arms: Object.freeze({
    baseline: Object.freeze({
      requested_mode: 'control',
      resolved_mode: 'control',
      control_t1: true,
      lora_active: false,
      worker_count: 1,
      batch_size: 1,
      seed: 101,
      hardware_id: 'synthetic-cpu-a',
      provenance_cohort: 'corrected-rfc002'
    }),
    candidate: Object.freeze({
      requested_mode: 'loop',
      resolved_mode: 'loop',
      control_t1: false,
      lora_active: true,
      worker_count: 1,
      batch_size: 1,
      seed: 202,
      hardware_id: 'synthetic-cpu-a',
      provenance_cohort: 'corrected-rfc002'
    }),
    placebo: Object.freeze({
      requested_mode: 'normal',
      resolved_mode: 'normal',
      control_t1: false,
      lora_active: false,
      worker_count: 1,
      batch_size: 1,
      seed: 303,
      hardware_id: 'synthetic-cpu-a',
      provenance_cohort: 'corrected-rfc002'
    })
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

function validateArmProvenance(arms) {
  assert.deepEqual(Object.keys(arms).sort(), ['baseline', 'candidate', 'placebo']);
  const allowedModes = new Set(['control', 'loop', 'normal']);

  for (const [name, arm] of Object.entries(arms)) {
    assert.equal(Object.hasOwn(arm, 'requested_mode'), true, `${name} requested mode is required`);
    assert.equal(Object.hasOwn(arm, 'resolved_mode'), true, `${name} resolved mode is required`);
    assert.equal(allowedModes.has(arm.requested_mode), true, `${name} requested mode is unknown`);
    assert.equal(arm.resolved_mode, arm.requested_mode, `${name} mode resolution mismatch`);
    assert.equal(typeof arm.control_t1, 'boolean');
    assert.equal(typeof arm.lora_active, 'boolean');
    assert.ok(Number.isInteger(arm.worker_count) && arm.worker_count > 0);
    assert.ok(Number.isInteger(arm.batch_size) && arm.batch_size > 0);
    assert.ok(Number.isInteger(arm.seed) && arm.seed >= 0);
    assert.ok(typeof arm.hardware_id === 'string' && arm.hardware_id.length > 0);
    assert.equal(arm.provenance_cohort, 'corrected-rfc002');

    if (arm.requested_mode === 'control') {
      assert.equal(arm.control_t1, true, `${name} control mode requires control_t1`);
      assert.equal(arm.lora_active, false, `${name} control mode must not activate LoRA`);
    } else if (arm.requested_mode === 'loop') {
      assert.equal(arm.control_t1, false, `${name} loop mode cannot claim control_t1`);
      assert.equal(arm.lora_active, true, `${name} loop mode requires an active adapter`);
    } else {
      assert.equal(arm.control_t1, false, `${name} normal mode cannot claim control_t1`);
      assert.equal(arm.lora_active, false, `${name} normal mode must not activate LoRA`);
    }
  }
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
  validateArmProvenance(fixture.arms);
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

test('missing or mismatched arm semantics fail closed instead of defaulting', () => {
  validateArmProvenance(fixture.arms);

  const missingMode = {
    ...fixture.arms,
    baseline: {
      ...fixture.arms.baseline,
      requested_mode: undefined
    }
  };
  assert.throws(() => validateArmProvenance(missingMode), /requested mode/);

  const silentlyResolvedNormal = {
    ...fixture.arms,
    baseline: {
      ...fixture.arms.baseline,
      resolved_mode: 'normal'
    }
  };
  assert.throws(() => validateArmProvenance(silentlyResolvedNormal), /mode resolution mismatch/);

  const controlWithAdapter = {
    ...fixture.arms,
    baseline: {
      ...fixture.arms.baseline,
      lora_active: true
    }
  };
  assert.throws(() => validateArmProvenance(controlWithAdapter), /must not activate LoRA/);

  const loopWithoutAdapter = {
    ...fixture.arms,
    candidate: {
      ...fixture.arms.candidate,
      lora_active: false
    }
  };
  assert.throws(() => validateArmProvenance(loopWithoutAdapter), /requires an active adapter/);

  const invalidatedCohort = {
    ...fixture.arms,
    baseline: {
      ...fixture.arms.baseline,
      provenance_cohort: 'invalidated-pre-rfc002'
    }
  };
  assert.throws(() => validateArmProvenance(invalidatedCohort));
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
