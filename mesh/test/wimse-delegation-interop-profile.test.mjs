import assert from 'node:assert/strict';
import test from 'node:test';

import {
  translateSyntheticExternalAuthorizationRequest
} from '../src/runtime-adapter-authorization-translation.mjs';
import {
  createSyntheticReferenceAdapterManifest,
  createSyntheticReferenceGrant,
  createSyntheticReferenceGrantAuthority,
  createSyntheticReferenceRequest,
  SyntheticReferenceRuntimeAdapter
} from '../src/runtime-adapter-conformance.mjs';

const NOW = Date.UTC(2026, 11, 23, 14, 24, 0);
const PROFILE = Object.freeze({
  document: 'draft-ezell-wimse-delegation-interop-profile-01',
  source: 'https://datatracker.ietf.org/doc/draft-ezell-wimse-delegation-interop-profile/01/',
  last_updated: '2026-12-22',
  disposition: 'TEST',
  standards_standing: 'individual-internet-draft',
  protocol_implemented: false,
  conformance_claimed: false,
  authority_path_added: false
});

const BUDGET = Object.freeze({
  max_requests_per_minute: 60,
  max_concurrent_requests: 1,
  max_execution_ms: 1_000,
  max_request_bytes: 4_096,
  max_response_bytes: 4_096
});

function fixture() {
  const manifest = createSyntheticReferenceAdapterManifest();
  const grantAuthority = createSyntheticReferenceGrantAuthority();
  const adapter = new SyntheticReferenceRuntimeAdapter({
    manifest,
    now: () => NOW,
    grantAuthority: grantAuthority.verifier
  });
  return { adapter, grantAuthority, manifest };
}

function grant({ grantAuthority, manifest, id, now = NOW, lifetimeMs = 60_000 }) {
  return createSyntheticReferenceGrant({
    grantId: `grant:wimse-profile-${id}`,
    principalId: 'principal:wimse-profile',
    adapterId: manifest.adapter_id,
    runtimeId: manifest.runtime.runtime_id,
    now,
    lifetimeMs,
    signer: grantAuthority.signer
  });
}

function request({ id, grantId, idempotencyKey = `idempotency:wimse-profile-${id}` }) {
  return createSyntheticReferenceRequest({
    requestId: `request:wimse-profile-${id}`,
    principalId: 'principal:wimse-profile',
    grantId,
    idempotencyKey
  });
}

function authorizationDetail(overrides = {}) {
  return {
    type: 'axiom-runtime-effect.v1',
    runtime_operation: 'reference.echo',
    axiom_action: 'adapter.reference.echo',
    purpose: 'test.conformance',
    budget: BUDGET,
    requested_scopes: ['synthetic.read'],
    destinations: ['local:reference'],
    credential_handles: ['credential:synthetic-reference'],
    ...overrides
  };
}

test('WIMSE profile metadata stays evidence-only and cannot replace a current native grant', async () => {
  assert.deepEqual(PROFILE, {
    document: 'draft-ezell-wimse-delegation-interop-profile-01',
    source: 'https://datatracker.ietf.org/doc/draft-ezell-wimse-delegation-interop-profile/01/',
    last_updated: '2026-12-22',
    disposition: 'TEST',
    standards_standing: 'individual-internet-draft',
    protocol_implemented: false,
    conformance_claimed: false,
    authority_path_added: false
  });

  const { adapter } = fixture();
  assert.equal(adapter.install().authority_granted, false);

  const result = await adapter.execute(request({
    id: 'identity-without-grant',
    grantId: 'grant:wimse-profile-not-registered'
  }));
  assert.equal(result.state, 'denied');
  assert.equal(result.code, 'grant-required');
  assert.equal(result.receipt.external_effect_performed, false);
});

test('unknown, unenforceable, and stale delegation constraints fail closed', async () => {
  assert.throws(() => translateSyntheticExternalAuthorizationRequest({
    requestId: 'request:wimse-profile-unknown-constraint',
    principalId: 'principal:wimse-profile',
    grantId: 'grant:wimse-profile-unknown-constraint',
    idempotencyKey: 'idempotency:wimse-profile-unknown-constraint',
    authorization_details: [authorizationDetail({
      wimse_delegation_chain: ['opaque-unverified-chain'],
      approval_floor: 'independent'
    })]
  }), /unsupported authorization detail fields/);

  const { adapter, grantAuthority, manifest } = fixture();
  const stale = grant({
    grantAuthority,
    manifest,
    id: 'stale',
    now: NOW - 60_000,
    lifetimeMs: 60_000
  });
  adapter.registerGrant(stale);
  const result = await adapter.execute(request({
    id: 'stale',
    grantId: stale.grant_id
  }));
  assert.equal(result.state, 'denied');
  assert.equal(result.code, 'grant-expired');
  assert.equal(result.receipt.external_effect_performed, false);
});

test('in-flight collision, uncertain outcome, and exact receipt recovery remain distinct', async () => {
  const { adapter, grantAuthority, manifest } = fixture();
  const current = grant({ grantAuthority, manifest, id: 'uncertain' });
  adapter.registerGrant(current);
  const original = {
    ...request({ id: 'uncertain', grantId: current.grant_id }),
    simulation: 'transport-loss-after-dispatch'
  };

  let release;
  let entered;
  const atBoundary = new Promise(resolve => { entered = resolve; });
  const held = new Promise(resolve => { release = resolve; });
  const firstPromise = adapter.execute(original, {
    beforeEffect: async () => {
      entered();
      await held;
    }
  });
  await atBoundary;

  const collision = await adapter.execute({
    ...original,
    request_id: 'request:wimse-profile-in-flight-collision',
    idempotency_key: 'idempotency:wimse-profile-in-flight-collision'
  });
  assert.equal(collision.state, 'denied');
  assert.equal(collision.code, 'grant-consumed');
  assert.equal(collision.receipt.external_effect_performed, false);

  release();
  const uncertain = await firstPromise;
  assert.equal(uncertain.state, 'uncertain');
  assert.equal(uncertain.code, 'transport-lost-after-dispatch');
  assert.equal(uncertain.receipt.external_effect_performed, false);
  assert.notEqual(collision.code, uncertain.code);

  const recovered = await adapter.execute(original);
  assert.equal(recovered.replayed, true);
  assert.deepEqual(recovered.receipt, uncertain.receipt);

  const changedOperation = await adapter.execute({
    ...original,
    request_id: 'request:wimse-profile-changed-operation'
  });
  assert.equal(changedOperation.state, 'denied');
  assert.equal(changedOperation.code, 'idempotency-conflict');
  assert.equal(changedOperation.receipt.external_effect_performed, false);
});

test('exact current native grant remains the positive control', async () => {
  const { adapter, grantAuthority, manifest } = fixture();
  const current = grant({ grantAuthority, manifest, id: 'positive-control' });
  adapter.registerGrant(current);

  const result = await adapter.execute(request({
    id: 'positive-control',
    grantId: current.grant_id
  }));
  assert.equal(result.state, 'completed');
  assert.equal(result.code, 'synthetic-completed');
  assert.equal(result.receipt.external_effect_performed, false);
  assert.equal(result.receipt.production_conformance_claimed, false);
});
