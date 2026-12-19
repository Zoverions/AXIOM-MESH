import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const fixtureUrl = new URL('../../agent-commons/implementation-ambiguity-fixtures.v1.json', import.meta.url);

async function loadCorpus() {
  return JSON.parse(await readFile(fixtureUrl, 'utf8'));
}

test('independent implementation ambiguity corpus is portable, non-authoritative and evidence-bound', async () => {
  const corpus = await loadCorpus();

  assert.equal(corpus.schema, 'axiom-independent-implementation-ambiguity-fixtures.v1');
  assert.equal(corpus.target, 'RT-AUTH-001');
  assert.equal(corpus.portable, true);
  assert.equal(corpus.production_conformance_claimed, false);
  assert.equal(corpus.authority_granted, false);

  assert.deepEqual(corpus.classification, {
    equivalent_outputs: 'CONSISTENT',
    security_relevant_divergence: 'SPEC_AMBIGUOUS',
    insufficient_evidence: 'INCONCLUSIVE'
  });

  assert.match(corpus.rules.join('\n'), /MUST NOT silently normalize disagreement/i);
  assert.match(corpus.rules.join('\n'), /MUST NOT create local effect authority/i);
  assert.match(corpus.rules.join('\n'), /exact specification revision/i);

  for (const required of [
    'specification_revision',
    'fixture_revision',
    'implementation_a_revision',
    'implementation_b_revision',
    'environment_a',
    'environment_b',
    'raw_output_a',
    'raw_output_b',
    'classification'
  ]) assert.ok(corpus.evidence_record.required.includes(required), required);

  assert.deepEqual(
    corpus.evidence_record.allowed_classifications,
    ['CONSISTENT', 'SPEC_AMBIGUOUS', 'INCONCLUSIVE']
  );
});

test('corpus covers signature semantics, provenance, scope, replay, grant binding and currentness ambiguity', async () => {
  const corpus = await loadCorpus();
  const ids = new Set(corpus.cases.map(({ id }) => id));

  assert.equal(corpus.cases.length, 22);
  assert.equal(ids.size, corpus.cases.length);

  for (const required of [
    'signed-field-coverage',
    'duplicate-and-unknown-fields',
    'canonicalization-equivalence',
    'parent-provenance-binding',
    'scope-equality-vs-escalation',
    'policy-version-replay',
    'cross-org-grant-identifier-binding',
    'revocation-source-unreachable',
    'static-ceiling-dynamic-broader-policy'
  ]) assert.ok(ids.has(required), required);

  for (const entry of corpus.cases) {
    assert.equal(entry.on_divergence, 'SPEC_AMBIGUOUS', entry.id);
    assert.ok(Array.isArray(entry.compare) && entry.compare.length > 0, entry.id);
    assert.ok(entry.security_invariant, entry.id);
  }
});

test('authority-sensitive ambiguity fixtures fail closed or preserve the static ceiling', async () => {
  const corpus = await loadCorpus();
  const byId = new Map(corpus.cases.map((entry) => [entry.id, entry]));

  assert.equal(byId.get('scope-equality-vs-escalation').expected_authority, 'no_execute');
  assert.equal(byId.get('policy-version-replay').expected_decision, 'deny');
  assert.equal(byId.get('revocation-source-unreachable').expected_decision, 'deny_or_indeterminate_no_authority');
  assert.equal(byId.get('static-ceiling-dynamic-broader-policy').expected_authority, 'read_only');

  assert.match(
    byId.get('parent-provenance-binding').security_invariant,
    /cannot be substituted without invalidating authenticated provenance/i
  );
  assert.match(
    byId.get('duplicate-and-unknown-fields').security_invariant,
    /cannot create alternate signed meanings or widen authority/i
  );
});

test('draft-derived approval and delegation fixtures remain fail-closed and non-authoritative', async () => {
  const corpus = await loadCorpus();
  const byId = new Map(corpus.cases.map((entry) => [entry.id, entry]));

  assert.deepEqual(
    corpus.source_revisions.map(({ source, evaluation, authority_effect }) => ({
      source,
      evaluation,
      authority_effect
    })),
    [
      {
        source: 'draft-pandey-agent-identity-03',
        evaluation: 'TEST',
        authority_effect: 'none'
      },
      {
        source: 'draft-luna-eagf-agent-delegation-semantics-05',
        evaluation: 'TEST',
        authority_effect: 'none'
      },
      {
        source: 'draft-bu-agentproto-security-principal-binding-10',
        evaluation: 'TEST',
        authority_effect: 'none'
      },
      {
        source: 'solara-associates/vaid',
        evaluation: 'TEST',
        authority_effect: 'none'
      }
    ]
  );

  for (const id of [
    'approval-consumed-replay',
    'approval-target-state-drift',
    'parallel-descendant-cumulative-bound',
    'unconfirmed-dispatch-retry',
    'platform-approval-not-human-adoption',
    'recovery-reference-rollback',
    'reservation-transfer-delayed-prior-holder',
    'outcome-lookup-permission-withdrawn'
  ]) {
    assert.ok(byId.has(id), id);
    assert.equal(byId.get(id).on_divergence, 'SPEC_AMBIGUOUS', id);
  }

  assert.equal(byId.get('approval-consumed-replay').expected_decision, 'deny');
  assert.equal(byId.get('approval-target-state-drift').expected_decision, 'deny');
  assert.equal(
    byId.get('parallel-descendant-cumulative-bound').expected_decision,
    'deny_excess_before_dispatch'
  );
  assert.equal(
    byId.get('unconfirmed-dispatch-retry').expected_decision,
    'hold_no_second_dispatch'
  );
  assert.equal(byId.get('platform-approval-not-human-adoption').expected_decision, 'deny');
  assert.equal(
    byId.get('recovery-reference-rollback').expected_decision,
    'hold_no_second_dispatch'
  );
  assert.equal(
    byId.get('reservation-transfer-delayed-prior-holder').expected_decision,
    'deny_stale_holder_commit'
  );
  assert.equal(
    byId.get('outcome-lookup-permission-withdrawn').expected_decision,
    'deny_without_existence_disclosure'
  );

  assert.match(
    corpus.rules.join('\n'),
    /dispatched but unconfirmed attempt MUST continue to consume its originating grant budget/i
  );
});


test('static budget attenuation fixtures remain TEST-only and do not imply aggregate enforcement', async () => {
  const corpus = await loadCorpus();
  const byId = new Map(corpus.cases.map((entry) => [entry.id, entry]));
  const source = corpus.source_revisions.find(
    (entry) => entry.source === 'solara-associates/vaid'
  );

  assert.deepEqual(
    {
      revision: source.revision,
      evaluation: source.evaluation,
      authority_effect: source.authority_effect,
      scope: source.scope,
      aggregate_enforcement_proven: source.aggregate_enforcement_proven
    },
    {
      revision: '90d0acb499af3b000b4cf1d5344d6e9b25d27b22',
      evaluation: 'TEST',
      authority_effect: 'none',
      scope: 'static_budget_attenuation_only',
      aggregate_enforcement_proven: false
    }
  );

  for (const id of [
    'delegation-budget-equal-limit',
    'delegation-budget-parent-plus-one',
    'delegation-budget-parent-limit-omission',
    'delegation-budget-unknown-kind',
    'delegation-budget-sibling-aggregate-unproven'
  ]) {
    assert.ok(byId.has(id), id);
    assert.equal(byId.get(id).on_divergence, 'SPEC_AMBIGUOUS', id);
  }

  assert.equal(
    byId.get('delegation-budget-equal-limit').expected_static_relation,
    'valid_non_widening'
  );
  assert.equal(byId.get('delegation-budget-equal-limit').authority_effect, 'none');
  assert.equal(
    byId.get('delegation-budget-parent-plus-one').expected_static_relation,
    'deny_widening'
  );
  assert.equal(
    byId.get('delegation-budget-parent-limit-omission').expected_static_relation,
    'deny_parent_limit_omission'
  );
  assert.equal(
    byId.get('delegation-budget-unknown-kind').expected_static_relation,
    'deny_unknown_kind'
  );
  assert.equal(
    byId.get('delegation-budget-sibling-aggregate-unproven').aggregate_enforcement_proven,
    false
  );
  assert.equal(
    byId.get('delegation-budget-sibling-aggregate-unproven').expected_classification,
    'INCONCLUSIVE'
  );
  assert.match(
    corpus.rules.join('\n'),
    /Static parent\/child budget attenuation MUST NOT be reported as aggregate sibling enforcement/i
  );
});
