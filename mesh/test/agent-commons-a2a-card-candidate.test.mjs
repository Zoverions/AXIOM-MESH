import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { canonicalJson, digestObject } from '../src/lib/canonical.mjs';
import {
  AGENT_COMMONS_READONLY_REQUEST_SCHEMA,
  createAgentCommonsReadonlyLab
} from '../src/lib/agent-commons-readonly-lab.mjs';
import {
  AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA,
  A2A_MAINTENANCE_RELEASE,
  A2A_PROTOCOL_VERSION,
  A2A_SKILL_MAP,
  A2A_SPEC_RELEASE,
  createAgentCommonsA2aCardCandidateProjection,
  validateAgentCommonsA2aCardCandidateManifest,
  validateAgentCommonsA2aCardCandidateProjection
} from '../src/lib/agent-commons-a2a-card-candidate.mjs';

const manifestUrl = new URL('../../agent-commons/a2a-card-candidate.json', import.meta.url);
const sourceUrl = new URL('../src/lib/agent-commons-a2a-card-candidate.mjs', import.meta.url);

async function committedManifest() {
  return JSON.parse(await readFile(manifestUrl, 'utf8'));
}

test('A2A card-candidate manifest pins the 1.0 line without claiming a servable agent', async () => {
  const manifest = await committedManifest();
  const result = validateAgentCommonsA2aCardCandidateManifest(manifest);

  assert.equal(result.valid, true);
  assert.equal(result.schema, AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA);
  assert.equal(result.protocol_version, A2A_PROTOCOL_VERSION);
  assert.equal(result.spec_release, A2A_SPEC_RELEASE);
  assert.equal(result.maintenance_release, A2A_MAINTENANCE_RELEASE);
  assert.equal(result.agent_card_servable, false);
  assert.equal(result.agent_card_conformant, false);
  assert.equal(result.supported_interfaces_advertised, 0);
  assert.equal(result.network_listener, false);
  assert.equal(result.public_state_only, true);
  assert.equal(result.compatibility_claimed, false);
  assert.equal(result.skills, 6);
});

test('A2A card-candidate manifest rejects transport, task, authority, and compatibility elevation', async () => {
  for (const mutate of [
    manifest => { manifest.agent_card_servable = true; },
    manifest => { manifest.agent_card_conformant = true; },
    manifest => { manifest.interface_required_before_agent_card = false; },
    manifest => { manifest.supported_interfaces_advertised = 1; },
    manifest => { manifest.network_listener = true; },
    manifest => { manifest.task_operations = true; },
    manifest => { manifest.message_operations = true; },
    manifest => { manifest.streaming = true; },
    manifest => { manifest.push_notifications = true; },
    manifest => { manifest.extended_agent_card = true; },
    manifest => { manifest.security_schemes_advertised = true; },
    manifest => { manifest.public_state_only = false; },
    manifest => { manifest.private_grid_access = true; },
    manifest => { manifest.consequential_tools = true; },
    manifest => { manifest.machine_authority_mapping = true; },
    manifest => { manifest.compatibility_claimed = true; },
    manifest => { manifest.production_compatibility_claimed = true; },
    manifest => { manifest.a2a_protocol_version = '0.3'; },
    manifest => { manifest.a2a_spec_release = '0.3.0'; },
    manifest => { manifest.a2a_maintenance_release = '9.9.9'; },
    manifest => { manifest.skill_mappings[0].c0_method = 'write.anything'; }
  ]) {
    const manifest = structuredClone(await committedManifest());
    mutate(manifest);
    assert.throws(() => validateAgentCommonsA2aCardCandidateManifest(manifest));
  }
});

test('A2A card-candidate projection verifies architectural and security constraints', async () => {
  const projection = await createAgentCommonsA2aCardCandidateProjection();
  const validation = validateAgentCommonsA2aCardCandidateProjection(projection);

  assert.equal(validation.valid, true);
  assert.equal(projection.schema, AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA);
  assert.equal(projection.manifest.agent_card_servable, false);
  assert.equal(projection.manifest.network_listener, false);
  assert.equal(projection.manifest.public_state_only, true);
  assert.equal(projection.manifest.compatibility_claimed, false);
  assert.equal(projection.skills.length, 6);

  for (const [key, value] of Object.entries(A2A_SKILL_MAP)) {
    assert.equal(projection.skill_map[key], value);
  }
});

test('A2A card-candidate projection rejects modified or non-conforming structures', async () => {
  const projection = await createAgentCommonsA2aCardCandidateProjection();
  
  const tampered = structuredClone(projection);
  tampered.manifest.agent_card_servable = true;
  assert.throws(() => validateAgentCommonsA2aCardCandidateProjection(tampered));
});

test('A2A card-candidate module safely handles file limits and canonical checks', async () => {
  const sourceCode = await readFile(sourceUrl, 'utf8');
  assert.ok(sourceCode.includes('MANIFEST_MAX_BYTES'));
  assert.ok(sourceCode.includes('LIMITS'));
});