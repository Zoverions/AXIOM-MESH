import { lstat, readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJson, digestObject, ValidationError } from './canonical.mjs';
import {
  AGENT_COMMONS_READONLY_REQUEST_SCHEMA,
  createAgentCommonsReadonlyLab,
  validateAgentCommonsReadonlyResponse
} from './agent-commons-readonly-lab.mjs';

export const AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA = 'axiom-agent-commons-a2a-card-candidate.v1';
export const A2A_PROTOCOL_VERSION = '1.0';
export const A2A_SPEC_RELEASE = '1.0.0';
export const A2A_MAINTENANCE_RELEASE = '1.0.1';

export const A2A_SKILL_MAP = Object.freeze({
  axiom_project_get: 'project.get',
  axiom_capabilities_list: 'capabilities.list',
  axiom_challenges_list: 'challenges.list',
  axiom_schemas_list: 'schemas.list',
  axiom_verification_get: 'verification.get',
  axiom_protocols_get: 'protocols.get'
});

const PROJECT = 'AXIOM-MESH';
const SUPPORTED_BUILD = '0.12.0-dev.3';
const CANONICAL_REPOSITORY = 'Zoverions/AXIOM-MESH';
const LABORATORY_BASE_SHA = 'ff5539660a960e790d1e9db14232bd1fc6e03d0a';
const SPEC_SOURCE = 'https://a2a-protocol.org/v1.0.0/specification';
const MANIFEST_PATH = resolve(
  fileURLToPath(new URL('../../..', import.meta.url)),
  'agent-commons',
  'a2a-card-candidate.json'
);
const MANIFEST_MAX_BYTES = 65_536;
const LIMITS = Object.freeze({
  max_projection_bytes: 131_072,
  max_skills: 6
});

function skillDefinition(id, name, description) {
  return Object.freeze({
    id,
    name,
    description,
    protocol_version: A2A_PROTOCOL_VERSION
  });
}

const SKILL_DEFINITIONS = Object.freeze([
  skillDefinition(
    'axiom_project_get',
    'AXIOM public project state',
    'Describes bounded public AXIOM-MESH project identity and explicit non-authority state.'
  ),
  skillDefinition(
    'axiom_capabilities_list',
    'AXIOM public capability status',
    'Describes public capability ids, families, statuses, counts, and the validated registry digest.'
  ),
  skillDefinition(
    'axiom_challenges_list',
    'AXIOM public challenges',
    'Describes open public Agent Commons challenges from the validated discovery-only registry.'
  ),
  skillDefinition(
    'axiom_schemas_list',
    'AXIOM public schema inventory',
    'Describes the fixed public schema inventory with byte counts and SHA-256 content hashes.'
  ),
  skillDefinition(
    'axiom_verification_get',
    'AXIOM public verification instructions',
    'Describes bounded public verification commands and explicit external-validation non-claims.'
  ),
  skillDefinition(
    'axiom_protocols_get',
    'AXIOM protocol reference status',
    'Describes candidate protocol references and explicit compatibility non-claims.'
  )
]);

function exactKeys(obj, label, expectedKeys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new ValidationError(`${label} must be a non-null object`);
  }
  const keys = Object.keys(obj);
  if (keys.length !== expectedKeys.length || !expectedKeys.every(k => Object.prototype.hasOwnProperty.call(obj, k))) {
    throw new ValidationError(`${label} keys must match exact expected inventory`);
  }
}

export function validateAgentCommonsA2aCardCandidateManifest(manifest) {
  exactKeys(manifest, 'Agent Commons A2A card-candidate manifest', [
    'schema',
    'version',
    'project',
    'supported_build',
    'canonical_repository',
    'laboratory_base_sha',
    'a2a_protocol_version',
    'a2a_spec_release',
    'a2a_maintenance_release',
    'spec_source',
    'projection_kind',
    'agent_card_servable',
    'agent_card_conformant',
    'interface_required_before_agent_card',
    'supported_interfaces_advertised',
    'network_listener',
    'task_operations',
    'message_operations',
    'skills'
  ]);

  if (manifest.schema !== AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA) {
    throw new ValidationError('Invalid agent-commons A2A card candidate schema');
  }
  if (typeof manifest.version !== 'string' || !manifest.version) {
    throw new ValidationError('Invalid version');
  }
  if (manifest.project !== PROJECT) {
    throw new ValidationError('Invalid project');
  }
  if (manifest.supported_build !== SUPPORTED_BUILD) {
    throw new ValidationError('Invalid supported_build');
  }
  if (manifest.canonical_repository !== CANONICAL_REPOSITORY) {
    throw new ValidationError('Invalid canonical_repository');
  }
  if (manifest.laboratory_base_sha !== LABORATORY_BASE_SHA) {
    throw new ValidationError('Invalid laboratory_base_sha');
  }
  if (manifest.a2a_protocol_version !== A2A_PROTOCOL_VERSION) {
    throw new ValidationError('Invalid a2a_protocol_version');
  }
  if (manifest.a2a_spec_release !== A2A_SPEC_RELEASE) {
    throw new ValidationError('Invalid a2a_spec_release');
  }
  if (manifest.a2a_maintenance_release !== A2A_MAINTENANCE_RELEASE) {
    throw new ValidationError('Invalid a2a_maintenance_release');
  }
  if (manifest.spec_source !== SPEC_SOURCE) {
    throw new ValidationError('Invalid spec_source');
  }
  if (manifest.projection_kind !== 'offline-discovery-candidate') {
    throw new ValidationError('Invalid projection_kind');
  }
  if (manifest.agent_card_servable !== false) {
    throw new ValidationError('agent_card_servable must be false for offline candidates');
  }
  if (manifest.agent_card_conformant !== false) {
    throw new ValidationError('agent_card_conformant must be false prior to servable interface promotion');
  }
  if (manifest.interface_required_before_agent_card !== true) {
    throw new ValidationError('interface_required_before_agent_card must be true');
  }
  if (manifest.supported_interfaces_advertised !== 0) {
    throw new ValidationError('supported_interfaces_advertised must be 0 for offline candidates');
  }
  if (manifest.network_listener !== null) {
    throw new ValidationError('network_listener must be null');
  }
  if (manifest.task_operations !== false) {
    throw new ValidationError('task_operations must be false');
  }
  if (manifest.message_operations !== false) {
    throw new ValidationError('message_operations must be false');
  }
  if (!Array.isArray(manifest.skills) || manifest.skills.length !== SKILL_DEFINITIONS.length) {
    throw new ValidationError('Invalid skills array length');
  }

  for (let i = 0; i < manifest.skills.length; i++) {
    const skill = manifest.skills[i];
    const expected = SKILL_DEFINITIONS[i];
    exactKeys(skill, `Skill[${i}]`, ['id', 'name', 'description', 'protocol_version']);
    if (skill.id !== expected.id || skill.name !== expected.name || skill.description !== expected.description || skill.protocol_version !== expected.protocol_version) {
      throw new ValidationError(`Skill[${i}] does not match definition`);
    }
  }

  return true;
}

export async function loadAgentCommonsA2aCardCandidateManifest() {
  const filePath = await realpath(MANIFEST_PATH);
  const stats = await lstat(filePath);
  if (stats.size > MANIFEST_MAX_BYTES) {
    throw new ValidationError('Manifest exceeds max permitted byte size');
  }
  const raw = await readFile(filePath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new ValidationError(`Failed to parse manifest JSON: ${err.message}`);
  }
  validateAgentCommonsA2aCardCandidateManifest(parsed);
  return parsed;
}