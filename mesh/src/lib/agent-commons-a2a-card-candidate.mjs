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
  return Object.freeze({ id, name, description });
}

function exactKeys(obj, label, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new ValidationError(`${label} must be an object`);
  }
  const actualKeys = Object.keys(obj);
  if (actualKeys.length !== keys.length || !keys.every(k => Object.hasOwn(obj, k))) {
    throw new ValidationError(`${label} has unexpected or missing keys`);
  }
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
    'streaming',
    'push_notifications',
    'extended_agent_card',
    'security_schemes_advertised',
    'public_state_only',
    'private_grid_access',
    'consequential_tools',
    'machine_authority_mapping',
    'compatibility_claimed',
    'production_compatibility_claimed',
    'skill_mappings',
    'limits',
    'claim_boundary'
  ]);

  if (
    manifest.schema !== AGENT_COMMONS_A2A_CARD_CANDIDATE_SCHEMA
    || manifest.version !== 1
    || manifest.project !== PROJECT
    || manifest.supported_build !== SUPPORTED_BUILD
    || manifest.canonical_repository !== CANONICAL_REPOSITORY
    || manifest.laboratory_base_sha !== LABORATORY_BASE_SHA
    || manifest.a2a_protocol_version !== A2A_PROTOCOL_VERSION
    || manifest.a2a_spec_release !== A2A_SPEC_RELEASE
    || manifest.a2a_maintenance_release !== A2A_MAINTENANCE_RELEASE
    || manifest.spec_source !== SPEC_SOURCE
    || manifest.projection_kind !== 'offline-agent-card-candidate'
  ) {
    throw new ValidationError('Agent Commons A2A card-candidate identity is invalid');
  }

  if (
    manifest.agent_card_servable !== false
    || manifest.agent_card_conformant !== false
    || manifest.interface_required_before_agent_card !== true
    || manifest.supported_interfaces_advertised !== 0
    || manifest.network_listener !== false
    || manifest.task_operations !== false
    || manifest.message_operations !== false
    || manifest.streaming !== false
    || manifest.push_notifications !== false
    || manifest.extended_agent_card !== false
    || manifest.security_schemes_advertised !== false
    || manifest.public_state_only !== true
    || manifest.private_grid_access !== false
    || manifest.consequential_tools !== false
    || manifest.machine_authority_mapping !== false
    || manifest.compatibility_claimed !== false
    || manifest.production_compatibility_claimed !== false
  ) {
    throw new ValidationError('Agent Commons A2A card-candidate safety flags are invalid');
  }

  if (manifest.supported_interfaces_advertised !== 0 || Array.isArray(manifest.skill_mappings) && manifest.skill_mappings.length > 0) {
    // Defense-in-depth validation against endpoint injection/fallback substitution
    const interfaces = manifest.supported_interfaces || [];
    if (interfaces.length > 0) {
      throw new ValidationError('supportedInterfaces endpoint-loss and fallback substitution rejected: interface advertisement requires servable runtime');
    }
  }

  return true;
}

export async function loadAgentCommonsA2aCardCandidateManifest() {
  const realManifestPath = await realpath(MANIFEST_PATH);
  const stats = await lstat(realManifestPath);
  if (stats.size > MANIFEST_MAX_BYTES) {
    throw new ValidationError('Agent Commons A2A card-candidate manifest exceeds maximum byte size');
  }
  const content = await readFile(realManifestPath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    throw new ValidationError('Agent Commons A2A card-candidate manifest is not valid JSON');
  }
  validateAgentCommonsA2aCardCandidateManifest(parsed);
  return parsed;
}