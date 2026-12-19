<!-- axiom-capability-registry: schema=axiom-capabilities.v1; kernel=0.12.0-dev.3; digest=a1f671f73c0994f18b8c61d5b6e5ef33c66eaeaf7137e267f978d43b94d4c869 -->
# AXIOM-MESH Rebuild Requirements

**Current build:** `0.12.0-dev.3`

**Updated:** 2026-09-18

**Normative language:** MUST, MUST NOT, SHOULD, and MAY are used in their usual
requirements sense.

## Requirement-state rule

Requirements define the intended system. They do not themselves establish that
a capability is runnable or production-promoted.

The implementation MUST distinguish:

1. **built** code;
2. operator-**enabled** capability;
3. user- or network-**exposed** capability;
4. **production-promoted** capability;
5. publicly **marketed** capability.

The machine-readable capability registry remains authoritative for runnable
status. Public and user-facing claims MUST describe only the exact evidenced
state.

## Core-loop requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| CORE-01 | Every privileged or externally visible effect MUST follow Gateway → Hypervisor → Sandbox → Grid. | End-to-end tests reject direct and bypass paths. |
| CORE-02 | Every request MUST carry a trace ID, versioned schema, and idempotency key where repetition could create another effect. | Duplicate and incompatible-version tests. |
| CORE-03 | Every mutation MUST append a signed hash-linked evidence event transactionally with the state change. | Restart verification and tamper tests. |
| CORE-04 | Services MUST fail closed when identity, policy, consent, approval, grant, verifier, provider, destination, evidence, or required settlement state is unavailable. | Fault-injection tests for each dependency. |
| CORE-05 | Plans MUST name every effect, provider, destination, data scope, dependency, approval, budget, timeout, cancellation rule, and evidence obligation before execution. | Plan-schema validation and negative fixtures. |
| CORE-06 | A model, browser, adapter, administrator, autonomous loop, or settlement process MUST NOT mint or widen its own authority. | Architectural and runtime denial tests. |
| CORE-07 | A production path MUST NOT return mock, synthetic, or fallback success when a real dependency is absent. | Provider-absence and dependency-failure tests. |

## Identity, authorization, and consent

| ID | Requirement | Acceptance evidence |
|---|---|---|
| IAM-01 | Public, user, operator, service, provider, reviewer, and exception-approver identities MUST be distinct where their authority conflicts. | Cross-role denial and self-approval tests. |
| IAM-02 | Service requests MUST be mutually authenticated, audience-bound, body-bound, time-bound, and replay-resistant. | TLS peer, signed-caller, expiry, nonce, body mutation, and wrong-audience tests. |
| IAM-03 | Capability grants MUST be short-lived, single-use, revocable, and bound to principal, intent, plan, policy, tool, provider, destination, data, resource, constraints, and audience. | Sandbox and adapter negative-path suites. |
| IAM-04 | Policy inheritance MUST be deny-dominant. Lower layers may tighten but MUST NOT loosen higher layers. | Property tests across policy stacks. |
| IAM-05 | Consent MUST identify subject, controller, purpose, data scope, destination, retention, expiry, and revocation handle where applicable. | Wrong-purpose, destination, expired, and revoked tests. |
| IAM-06 | Production startup MUST reject default, weak, missing, example, stale, or partially provisioned credentials. | Startup configuration tests. |
| IAM-07 | Device and browser sessions MUST support expiry, idle timeout, revocation, and scope reduction without requiring destruction of the user’s underlying identity. | Session and device-revocation tests. |
| IAM-08 | Core access and identity MUST NOT require a token, settlement account, or platform-controlled social account. | Token-disabled and offline-local onboarding tests. |
| IAM-09 | An authenticated `agent` principal MUST use the constrained machine-principal profile, MUST resolve to a configured human sponsor, MUST NOT receive wildcard scope or administrator role, and MUST bind finite action and purpose ceilings, runtime identity, lifetime/expiry, non-delegation, a current execution-time ceiling, authenticated Gateway request-size, request-rate, concurrency, and response-size ceilings, and a finite destination ceiling enforced against the AXIOM-computed destination for current supported effects. Declared lifetime MUST be revalidated at authenticated request admission and again before a constrained application response is disclosed. Machine constraints may only reduce authority granted by ordinary policy. | `machine-principal`, principal-registry, machine-ingress, machine-response-expiry direct/HTTP, destination, and four-service end-to-end tests. |
| IAM-10 | Machine-principal v1 MUST NOT delegate authority. Any future machine delegation MUST be attenuation-only, explicitly scoped, expiring, revocable, chain-bound, independently evidenced, and separately promoted before use. | Non-delegation validation plus future delegation property and negative-path tests. |
| IAM-11 | Machine discovery MUST be authenticated, constrained-machine-only, filtered by the active deny-dominant policy plus the caller's own scopes, actions, purposes, destinations, and budgets, MUST minimize metadata, and MUST explicitly state that discovery does not grant execution authority. Every discovered action MUST still undergo normal intent evaluation before execution. | Machine-discovery unit, client, service-network, and four-service leakage/authorization tests. |
| IAM-12 | The normalized configured machine principal MUST remain the immutable root authority ceiling for a runtime generation; mutable lifecycle state MUST NOT create authority absent from that root. | Root-digest mismatch, substitution, and widening denial tests. |
| IAM-13 | Grid MUST be the sole durable mutable machine-lifecycle authority source. Missing, corrupt, ambiguous, or unverifiable lifecycle currentness MUST fail closed when enforcement is enabled. | Lifecycle projection, restart, tamper, missing-state, and service-loss tests. |
| IAM-14 | A machine lifecycle `narrow` transition MUST prove a strict same-principal attenuation across roles, scopes, actions, purposes, destinations, budgets, lifetime, sponsor, runtime, and non-delegation; terminal `revoked`, `compromised`, and `expired` states MUST NOT reactivate in v1. | Pure attenuation, terminal-state, schema, and materialization negative tests. |
| IAM-15 | Competing lifecycle successors MUST be ordered against one exact predecessor so at most one commits; exact command replay MAY recover the committed successor, while same-id conflicting replay and stale predecessors MUST deny. | Two-connection concurrency, replay, restart, and rollback tests. |
| IAM-16 | A machine capability issued under lifecycle enforcement MUST bind the exact configured root digest, effective authority digest, retained lifecycle sequence/head, and unique execution attempt, and MUST NOT outlive the effective authority expiry. | Issuance, natural-expiry, stale-head, root-mismatch, and receipt-binding tests. |
| IAM-17 | A consequential machine builtin MUST NOT run until Grid has durably consumed its capability and atomically recorded one logical release against the exact current lifecycle head; Sandbox MUST verify the Grid-signed exact capability/attempt/execution-epoch receipt without a Sandbox-to-Grid network edge. | Effect-release route/store tests and deterministic revoke/narrow no-builtin-on-deny races. |
| IAM-18 | Currentness projections, receipts, checkpoints, digests, and observations MUST remain evidence only and MUST NOT grant execution, disclosure, delegation, mutation, or production-promotion authority. | Wrong-caller, evidence-substitution, generic-commit, and unsupported-authority denials. |
| IAM-19 | Logical release MUST NOT be represented as proof of execution, disclosure, rollback, or exactly-once external effect. Crash recovery MUST preserve uncertainty and permit only exact replay of the same release; a later attempt MUST undergo a new currentness/release decision. | Crash-after-commit, exact/conflicting replay, restart, and duplicate-invocation tests. |

## Human interface and application requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| UX-01 | Human applications MUST remain outside the trusted zero-dependency kernel and use versioned Gateway contracts. | Dependency-boundary and API compatibility checks. |
| UX-02 | A user MUST be shown the proposed effect, provider, destination, information scope, cost or budget, retention, timeout, cancellation, reversibility, and required approval before a consequential action. | Usability fixtures and browser end-to-end tests. |
| UX-03 | A friendly interface MUST NOT conceal denial, uncertainty, degraded state, unresolved conflict, external transfer, or the difference between integrity evidence and truth. | Content and state-parity tests. |
| UX-04 | Local operation MUST require no advertising identifier, third-party analytics, remote font, account service, or unrelated telemetry destination. | Network inspection and static policy tests. |
| UX-05 | Secrets MUST NOT be persisted in browser storage unless a separately reviewed local key-management design explicitly permits the exact secret class. | Browser storage inspection and negative tests. |
| UX-06 | Browser surfaces MUST implement explicit origin, CSP, CSRF, cookie/token, clickjacking, content-type, upload, download, session, and device-revocation controls. | Browser security suite and threat-model review. |
| UX-07 | Primary workflows MUST support keyboard navigation, screen readers, contrast, reduced motion, phone-size layouts, plain language, and recoverable errors. | Automated accessibility checks and documented human testing. |
| UX-08 | Export, deletion, revocation, receipt inspection, and recovery guidance MUST be reachable from the primary user interface. | User-flow tests. |
| UX-09 | A new user SHOULD reach one useful result without using the CLI or understanding the four-service topology. | Bounded onboarding study and activation evidence. |
| UX-10 | Human-product previews MUST be labeled with their exact support, privacy, recovery, and promotion state. | Claim and release checks. |

## Capsules, tools, providers, and execution

| ID | Requirement | Acceptance evidence |
|---|---|---|
| CAP-01 | Capsules MUST be immutable, content-addressed, signed, versioned, and include provenance, manifest, constraints, schemas, and SBOM. | Registry verification fixtures. |
| CAP-02 | External capsules, MCP tools, provider code, and uploaded executables MUST never execute directly from intake. | Quarantine-state tests. |
| CAP-03 | Install, discovery, listing, invitation, or provider connection MUST NOT imply execution authority. | Execution-without-grant denial. |
| CAP-04 | Revocation MUST block new execution immediately and bound in-flight execution by a declared kill window. | Revocation race tests. |
| CAP-05 | Untrusted execution MUST have no ambient host authority and MUST use explicit digest, command, filesystem, capability, resource, network, timeout, cancellation, and artifact controls. | Runtime policy inspection and escape regression tests. |
| CAP-06 | Every adapter MUST declare credentials, trust anchors, origins, egress, schemas, consent, data scope, budget, timeout, cancellation, retry, retention, deletion, evidence, failure, uninstall, and rollback. | Adapter conformance kit. |
| CAP-07 | Missing or invalid external providers MUST return `capability_unavailable`, not mock output. | Provider-absence tests. |
| CAP-08 | Provider results MUST remain data until a later authorized effect explicitly consumes them. | Model-to-effect separation tests. |
| CAP-09 | An external agent-runtime adapter MUST pin its exact contract, source, artifact, SBOM, Gateway compatibility, grant-verification key, operation mappings, scopes, destinations, opaque credential handles, bounds, and evidence obligations. It MUST reject unsigned, replayed, future, expired, revoked, unmapped, widened, or changed requests; reauthorize immediately before an effect; and preserve `uncertain` outcomes until reconciliation. | Byte-pinned v1 contract verifier, synthetic signed-grant negative suite, commit-bound protected-CI artifact, and separate conformance against each pinned external runtime before exposure. |
| CAP-10 | Arbitrary-code execution MUST remain disabled until an independently reviewed isolation profile and adversarial escape suite are tied to the exact runtime. | Promotion gate. |
| CAP-11 | Supported scriptable surfaces—including CLI, API/SDK, hooks, macros/workflows, plugins, capsules, and agent/runtime adapters—MUST map an equivalent privileged or externally visible effect to the same canonical AXIOM action and the same Gateway → Hypervisor → Sandbox → Grid authority path as an interactive client. | Cross-surface conformance tests prove identical allow/deny semantics and reject client-specific bypasses. |
| CAP-12 | Discovery, catalog presence, installation, import, event subscription, loading, or workflow registration MUST NOT create execution authority. Requested actions, purposes, data scopes, destinations, credentials, network needs, resources, budgets, and expiry MUST remain explicit and reviewable before activation. | Install/import/subscribe-without-grant denial plus permission-diff fixtures. |
| CAP-13 | Hooks and event streams MUST be observation-only by default. A reaction that would create a governed effect MUST submit a new authenticated intent or use an already-valid grant that explicitly covers that exact effect and MUST undergo normal execution-time re-evaluation. | Event-replay, forged-event, callback, revoked-grant, and self-triggering-loop negative tests. |
| CAP-14 | Security-critical authorization, consent, destination, budget, revocation, and evidence checks MUST live behind shared authority boundaries rather than only in a GUI, CLI, SDK, plugin host, or workflow engine. Removing or replacing one client MUST NOT bypass a denial enforced for another. | GUI/CLI/API/plugin parity and client-removal bypass tests. |
| CAP-15 | Bounded macros and workflows MUST bind an authenticated principal, finite action set, purposes, data scopes, destinations, resource/cost/time ceilings, cancellation/revocation behavior, and per-effect evidence. Composition MUST NOT create wildcard authority or widen any constituent grant. | Workflow manifest validation, exhaustion, revoke/cancel, idempotency, and no-self-expansion property tests. |

## Personal AI and bounded orchestration

| ID | Requirement | Acceptance evidence |
|---|---|---|
| AI-01 | Every AI request MUST bind a named provider, model, purpose, information scope, retention rule, budget, deadline, cancellation signal, and result receipt. | Adapter schema and negative tests. |
| AI-02 | The provider MUST receive only the minimum approved data and MUST NOT receive unrelated memory by default. | Data-minimization and leakage tests. |
| AI-03 | Multi-step loops MUST have budgets, deadlines, bounded recursion, cancellation, checkpoint evidence, and emergency halt. | Exhaustion, cancellation, and halt tests. |
| AI-04 | Model output MUST NOT directly authorize external, destructive, public, financial, identity, legal, health, education, government, or embodied effects. | End-to-end denial tests. |
| AI-05 | Useful workflows MUST retain source provenance, uncertainty, corrections, and user edits without claiming private chain-of-thought. | Workflow and receipt tests. |
| AI-06 | Evaluation MUST measure usefulness, latency, cost, correction rate, privacy leakage, cancellation, and recovery rather than only model quality. | User and operational evidence. |
| AI-07 | Agent orchestration MUST be a separately versioned immutable capsule binding implementation and SBOM digests, interfaces, requested authority, budgets, stop conditions, fallback, cancellation, evidence, uninstall, and rollback. | Capsule schema, conformance, revocation, exhaustion, and rollback tests. |
| AI-08 | A Personal Agent Pack MUST keep encrypted memory, policy, preferences, runtime selection, model adapters, evaluation, licences, and recovery portable without containing plaintext credentials or requiring one base model or managed provider. | Cross-provider export/import, secret inspection, licence, deletion, and recovery tests. |
| AI-09 | Compute routing MUST apply privacy, consent, destination, jurisdiction, licence, security, capability, health, freshness, deadline, and budget as hard filters before ranking eligible choices by usefulness, latency, reliability, cost, or energy. | Forbidden-fallback, stale-candidate, budget, and deterministic-selection tests. |
| AI-10 | Routing and evaluation telemetry MUST exclude raw prompts, audio, credentials, identity attributes, payment data, and memory objects by default; shared learning MUST be explicit, purpose-bound, revocable, and unable to alter authority. | Telemetry inspection, consent, revocation, and policy property tests. |

## Personal devices and Local Trust Plane

| ID | Requirement | Acceptance evidence |
|---|---|---|
| DEVICE-01 | Every wearable or companion endpoint MUST have a unique revocable identity, authenticated pairing, signed firmware/software identity, replay defense, bounded capabilities, expiry, update, rollback, loss, and removal behavior. | Copied-device, wrong-owner, downgrade, replay, stale-session, revocation, update, and rollback tests. |
| DEVICE-02 | An audio or camera endpoint MUST expose an independently testable physical privacy control and an unmistakable active-capture indication that no model or capsule can suppress. | Electrical/firmware inspection, bypass tests, and human comprehension evidence on the exact hardware. |
| DEVICE-03 | A wearable MUST NOT hold provider secrets, raw payment credentials, unrestricted Grid access, or durable personal memory, and the first mobile prototype MUST use an authenticated companion relay rather than direct cellular authority. | Storage, network, pairing, loss, and secret-leakage inspection. |
| DEVICE-04 | Voice or face matching MUST NOT be the sole authorization factor for payment, identity disclosure, public communication, deletion, credential release, or embodied control. | Spoof, replay, accessibility, fallback, and high-risk denial tests. |
| DEVICE-05 | Firmware compilation, simulation, or bench operation MUST NOT be represented as RF, battery, charging, acoustic, electrical, thermal, mechanical, manufacturing, accessibility, usability, or consumer-safety validation. | Claim checks and external evidence tied to exact production hardware. |
| TRUST-01 | Identity, authorization, budget, mandate, replay, and settlement-state decisions MUST use canonical structured inputs, deterministic rules, and named verifiers; a generative model MUST NOT participate in the allow/deny calculation. | Determinism, model-unavailable, prompt-injection, tamper, and verifier-substitution tests. |
| TRUST-02 | Identity proofing, authentication, credential verification, local authorization, external authorization, settlement, reversal, and recovery MUST remain separately named states with no synthetic transition. | State-machine, timeout, late-success, reversal, and claim-parity tests. |
| TRUST-03 | A local mandate MUST be short-lived, one-use, replay-resistant, audience-bound, and signed over exact requester, subject, action, resource, data or transaction, policy, credential, confirmation, budget, nonce, and expiry digests. | Mutation, wrong-audience, expiry, reuse, wrong-key, and partial-binding tests. |
| TRUST-04 | Missing, invalid, revoked, expired, or insufficiently fresh credential, trust-anchor, policy, consent, authenticator, resource, or settlement status MUST fail closed as denied or uncertain according to the exact contract. | Dependency-loss, offline, stale-cache, revocation, and recovery tests. |
| TRUST-05 | Identity presentation MUST use one named credential and presentation profile, holder binding, issuer trust, status/revocation, minimum disclosure, correlation analysis, explicit consent, verifier versioning, and readable non-claims. | Interoperability vectors plus forged issuer, wrong holder, over-disclosure, replay, expiry, revocation, and stale-status tests. |
| TRUST-06 | Reusable payment credentials MUST remain behind a reviewed token or custody boundary and MUST NOT enter the wearable, browser storage, Personal Agent Pack, Grid evidence, logs, prompts, model context, or export. | Storage/network inspection, log and evidence scanning, malicious-input tests, and custody review. |
| TRUST-07 | Payment processing MUST bind integer amount, currency, payee, fee ceiling, purpose, credential handle, adapter, confirmation, budget reserve, idempotency, expiry, cancellation, refund, reversal, dispute, uncertain outcome, reconciliation, and final receipt. | Amount/payee mutation, duplicate, timeout, late-success, forged-receipt, reserve-drift, refund, reversal, and reconciliation tests. |
| TRUST-08 | Real identity or value use MUST remain disabled until the exact issuer, verifier, payment adapter, processor role, custody, privacy, accessibility, support, incident, consumer-protection, legal, regulatory, and jurisdictional boundaries pass qualified independent review. | Domain-specific signed promotion dossier; synthetic or sandbox evidence is insufficient. |

## Grid, state, privacy, and reliability

| ID | Requirement | Acceptance evidence |
|---|---|---|
| GRID-01 | Grid MUST be unable to originate user effects or mint capability grants. | Import boundary and runtime denial. |
| GRID-02 | Durable state MUST be encrypted, transactional, restart-safe, migration-versioned, and context-bound. | Crash, wrong-key, migration, and storage inspection tests. |
| GRID-03 | Evidence continuity MUST survive authorized key rotation through explicit signed transitions and MUST fail closed on unresolved lineage. | Rotation and verification tests. |
| GRID-04 | Grid in single-node mode MUST describe itself as a transparency log, not BFT consensus. | Runtime and documentation parity checks. |
| GRID-05 | Memory MUST be owner-bound, provenance-preserving, selectively disclosable, exportable, tombstonable, and deletable where the retention contract permits. | Memory, consent, export, and deletion tests. |
| GRID-06 | Node admission MUST bind identity, owner, origin, failure domain, roles, software digest, security profile, resource ceilings, expiry, and quarantine. | Admission and renewal tests. |
| GRID-07 | Discovery MUST exclude ineligible nodes and return bounded Grid-signed results. | Query, expiry, quarantine, and signature tests. |
| GRID-08 | Scheduling MUST reserve only a complete deterministic placement inside declared capability, capacity, concurrency, owner, domain, security, and lease limits. | Determinism, capacity, and restart tests. |
| GRID-09 | Scheduling MUST NOT imply resource truth, remote dispatch, result authenticity, federation, or consensus. | Claim and API tests. |
| GRID-10 | Backup and restore MUST verify signatures, schema, exact digest, evidence head, runtime lock, retention policy, and recovery chronology. | Backup, tamper, retention, kill, restore, and rollback drills. |
| GRID-11 | Data-key rotation MUST cover every supported live and recovery context, reject wrong keys, recover interrupted cutover, and preserve later evidence through rollback. | Signed real-stack rotation evidence. |
| GRID-12 | Operational telemetry MUST exclude raw user content, secrets, prompts, object identifiers, and user-controlled high-cardinality labels. | Telemetry inspection tests. |

## Portability, sharing, and Circles

| ID | Requirement | Acceptance evidence |
|---|---|---|
| PORT-01 | Users MUST be able to export supported identity, consent, intent, memory, receipt, governance, accounting, and causal records. | Coverage tests against the data registry. |
| PORT-02 | Exports MUST support time, type, object, capsule, and recipient scopes without leaking unrelated records. | Selective-export tests. |
| PORT-03 | Bundles MUST contain canonical data, signed manifests, file digests, schema versions, continuity metadata, and explicit non-claims. | Independent verifier command. |
| PORT-04 | Import MUST support validate-only and deterministic dry-run diff before mutation. | Round-trip and no-write tests. |
| PORT-05 | Sensitive exports SHOULD support recipient-key encryption and MUST not weaken manifest verification. | Cryptographic tests. |
| PORT-06 | AXIOM Verify MUST operate locally or statically and explain signer identity, integrity, continuity, scope, alteration, and non-claims. | Independent fixture suite. |
| CIRCLE-01 | Circle membership MUST be invitation-based or otherwise explicitly admitted, role-bound, device-aware, expiring or revocable, and evidence-linked. | Membership lifecycle tests. |
| CIRCLE-02 | Shared records MUST use selective disclosure and explicit consent compatible with every affected subject and controller. | Consent and disclosure tests. |
| CIRCLE-03 | Concurrent non-commutative changes MUST remain visible until an explicit complete resolution. | Partition and conflict tests. |
| CIRCLE-04 | Circle proposals, tasks, commitments, approvals, and policies MUST NOT silently enable payroll, settlement, public publication, or external effects. | Scope-separation tests. |
| CIRCLE-05 | Members MUST be able to leave, revoke devices, export their records, and understand what shared evidence remains legitimately retained. | Exit and retention tests. |

## Network and remote execution

| ID | Requirement | Acceptance evidence |
|---|---|---|
| NET-01 | Production internal traffic MUST use mutually authenticated TLS 1.3 plus signed replay-protected request envelopes. | Transport negative paths and rotation drill. |
| NET-02 | Services MUST be independently deployable with least-privilege identities, explicit ingress/egress, dependency-aware readiness, and Grid-only durable authority. | Unit and multi-container tests. |
| NET-03 | Online causal exchange MUST verify pinned source evidence, preserve encrypted ordered state, require independent destination approval, and retain visible conflicts. | Two-stack partition/rejoin drill. |
| NET-04 | Remote dispatch MUST bind exact workload digest, capsule, policy, grant, node identity, measured resources, input digest, budget, deadline, cancellation, and output provenance. | Dispatcher and remote-node negative tests. |
| NET-05 | Remote results MUST be authenticated and evidence-linked before any downstream effect may consume them. | Forged, replayed, stale, partial, and wrong-node tests. |
| NET-06 | Multi-host claims MUST be based on independently operated hosts and measured WAN delay, loss, partition, clock, backlog, recovery, and key-custody evidence. | External pilot evidence. |
| NET-07 | Federation or consensus MUST NOT be inferred from causal transport or placement reservations. | Claim parity tests. |

## Governance and societal safety

| ID | Requirement | Acceptance evidence |
|---|---|---|
| GOV-01 | Policy changes MUST use proposal → approval → timelock → activation → verification, with rollback metadata. | Governance lifecycle test. |
| GOV-02 | Emergency action MAY only reduce authority, MUST expire, and MUST be reviewed. | Emergency-policy property tests. |
| GOV-03 | Automated governance MUST NOT expand its own authority or lower a safety requirement. | Negative tests. |
| GOV-04 | Human appeal MUST exist for consequential institutional and Circle decisions. | Appeal workflow tests. |
| GOV-05 | Embodied or high-autonomy actions MUST bind device, geofence, time, tool/force ceiling, approvals, telemetry, and halt state. | Simulation and policy fixtures. |
| GOV-06 | Sentience uncertainty MAY trigger protected mode but MUST NOT be represented as a sentience detector. | Terminology and policy tests. |
| GOV-07 | Governance delegation MUST be scoped, expiring, revocable, auditable, and unable to delegate more authority than the delegator possesses. | Delegation property tests. |

## Economics and settlement

| ID | Requirement | Acceptance evidence |
|---|---|---|
| ECON-01 | Core access and identity MUST NOT require a token. | Token-disabled end-to-end tests. |
| ECON-02 | Accounting MUST use balanced double-entry journals with integer units. | Balance property tests. |
| ECON-03 | Real-value token, reward, bond, treasury, escrow, payroll, bridge, liquidity, and settlement paths MUST remain disabled until separately promoted. | Configuration and release gates. |
| ECON-04 | Useful-compute or reputation scores MUST NOT substitute for Sybil-resistant membership or consensus. | Architecture and adversarial tests. |
| ECON-05 | Settlement adapters MUST be isolated, idempotent, finality-aware, replay-safe, reorganization-aware, budgeted, cancellable where possible, and disabled without exact deployment metadata. | Adapter contract and chain-simulation tests. |
| ECON-06 | Economic invariants MUST be tested under adversarial sequencing, insolvency, oracle failure, duplicate delivery, rollback, and governance capture. | Property and model tests. |
| ECON-07 | No contract or tokenomics module may be described as audited without an independent artifact tied to exact source and deployed bytecode. | Release-claim gate. |
| ECON-08 | Frontier economic experiments MUST use test value only and MUST NOT custody real user funds. | Environment and key-policy checks. |

## Sovereign information, evidence, privacy, and authority

| ID | Requirement | Acceptance evidence |
|---|---|---|
| SIEA-01 | Consequential information MUST represent subject, originator, custodian, controller, affected-party, beneficiary, disclosure-authority, and retention-authority relationships independently where applicable; no single relationship creates universal ownership or access. | Information-rights schema/negative tests. |
| SIEA-02 | Provenance, signature, attestation, institutional status, consensus, or confidence MUST NOT be represented as proof that an assertion is true. | Evidence-schema and forbidden-field tests. |
| SIEA-03 | Consequential evidence workflows MUST preserve retrievable supporting evidence, contradictory evidence, missing evidence, alternative explanations, challenge, correction, and supersession relationships. | Evidence-context adversarial tests. |
| SIEA-04 | Known, acquired, integrity-verified, indexed, machine-reviewed, human-reviewed, relied-upon, disclosed, challenged, and adjudicated states MUST remain explicitly distinguishable. | Review-state tests. |
| SIEA-05 | Consequence classification MUST determine minimum assurance requirements, not permission. High-consequence authorized actions MAY proceed when the applicable authority and required safeguards are satisfied. | Assurance evaluator and authority-separation tests. |
| SIEA-06 | A delegated gate mandate MUST be purpose-, action-, domain-, data-, destination-, assurance-, time-, and revocation-bounded and MUST NOT silently expand from inferred user preference. | Mandate scope/expiry/revocation tests. |
| SIEA-07 | Contextual disclosure SHOULD prefer the minimum sufficient claim/proof over unrelated raw profile data, subject to applicable authority, law, and policy. | Projection minimization tests. |
| SIEA-08 | Identity, credential, reputation, risk, review state, or institutional role MUST NOT independently mint execution authority. | Cross-cutting authority-confusion tests. |
| SIEA-09 | Personalization data MUST NOT become externally disclosable merely because a local agent possesses or derived it. | Disclosure unknown-field/minimization tests. |
| SIEA-10 | Collective analytics SHOULD avoid stable cross-domain person identifiers and raw cross-domain dossiers by default; production privacy mechanisms require separate threat-model, reconstruction, composition, and independent-review evidence. | Future privacy-lab promotion gate; current non-claim tests. |
| SIEA-11 | Domain adapters MAY impose stronger lawful/privacy/safety requirements but MUST NOT bypass or weaken non-waivable substrate protections. | Domain-adapter property tests before promotion. |
| SIEA-12 | Real Health, Justice, Work/Payroll, Education, Finance, or Government deployments MUST remain disabled until exact legal, privacy, security, accessibility, operational, support, incident, jurisdictional, and independent-review boundaries are evidenced for the deployment. | Domain-specific signed promotion dossier; synthetic evidence is insufficient. |
| SIEA-13 | Reputation queries MUST bind exact subject, domain, purpose, criterion, verifier policy, evidence window, review floor, requester, and expiry; no universal person/entity reputation score is permitted. | Query validation and no-score tests. |
| SIEA-14 | Reputation evidence MUST be bound to the queried subject through information-rights relationships and exact-purpose policy rather than inferred from free-form proposition text. | Cross-subject/domain/purpose tests. |
| SIEA-15 | Challenged, disputed, stale, future, unavailable, or insufficiently reviewed evidence MUST NOT silently satisfy a clean contextual reputation claim; uncertainty remains explicit. | Challenge/currentness/review tests. |
| SIEA-16 | Negative or absence-style reputation conclusions MUST NOT be represented as complete `not-met` claims without separately verified criterion-completeness evidence. | Completeness/absence tests. |
| SIEA-17 | External reputation presentations MUST be audience-, purpose-, subject-, domain-, criterion-, and time-bound, privacy-minimized by default, non-transferable, and non-authorizing. | Presentation replay/privacy/authority tests. |

## Regulated and high-impact domains

| ID | Requirement | Acceptance evidence |
|---|---|---|
| DOM-01 | Education, health, government, legal, employment, finance, and minor-related capsules MUST default to data minimization, strict purpose-bound consent, human appeal, and domain-specific retention. | Domain-policy fixtures. |
| DOM-02 | Technical correctness MUST NOT be represented as legal, clinical, educational, financial, or regulatory compliance. | Claim review and release gate. |
| DOM-03 | Domain systems MUST use synthetic or separately governed test data until an exact jurisdictional deployment is independently approved. | Environment and data-provenance checks. |
| DOM-04 | Clinical, legal, financial, eligibility, discipline, custody, or liberty-affecting decisions MUST require qualified human authority and record the decision boundary. | Workflow denial and approval tests. |
| DOM-05 | Domain deployment MUST document jurisdiction, controller, processor, appeal, records, deletion, incident, accessibility, and decommissioning responsibilities. | Deployment dossier. |

## Frontier isolation requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| LAB-01 | Frontier code MUST be disabled by default and isolated from production identities, secrets, data, value, and public authority. | Configuration and environment inspection. |
| LAB-02 | Laboratory experiments MUST declare hypothesis, threat model, assumptions, data provenance, failure criteria, halt procedure, and reproducibility steps. | Experiment manifest verifier. |
| LAB-03 | BFT or distributed-authority work MUST specify safety, liveness, membership, fault, synchrony, recovery, and governance assumptions. | Formal specification and adversarial simulation. |
| LAB-04 | Autonomous research and agent loops MUST have explicit budgets, recursion limits, evaluation gates, artifact provenance, cancellation, and emergency halt. | Loop and fault-injection tests. |
| LAB-05 | Embodied-system work MUST remain in simulation or separately approved hardware test environments until device-specific safety evidence exists. | Environment attestation and halt tests. |
| LAB-06 | Post-quantum migration MUST use named algorithms, hybrid transition rules, downgrade resistance, key lifecycle, evidence compatibility, and rollback. | Interoperability and downgrade tests. |
| LAB-07 | Laboratory code MUST NOT change the current capability or production status without the normal promotion process. | Registry and release checks. |

## Operations and supply chain

| ID | Requirement | Acceptance evidence |
|---|---|---|
| OPS-01 | A clean checkout MUST validate the supported Node.js/npm toolchain, install exact committed locks with lifecycle scripts disabled, prove locks unchanged, and run kernel/release gates without provisioning production credentials. | `npm run setup` and protected CI. |
| OPS-02 | Containers MUST use non-root users, read-only filesystems where possible, pinned images, dropped capabilities, explicit networks, explicit resources, and health checks. | Deployment policy tests. |
| OPS-03 | Secrets, private keys, generated credentials, binaries, caches, and build artifacts MUST NOT be tracked. | Repository hygiene gate. |
| OPS-04 | Logs MUST be structured, redact secrets and sensitive data, and include traceability without storing raw user content by default. | Log-redaction tests. |
| OPS-05 | Releases MUST include tests, SBOM, provenance, migrations, rollback, status, documentation, evidence freshness, and non-claims. | Release verifier. |
| OPS-06 | External telemetry MUST preserve kernel deny-egress and use exact origins, least-privilege credentials, fixed schemas, bounded queues, retry, idempotency, redaction, receipts, and visible dead letters. | Relay tests and signed drill. |
| OPS-07 | Claims MUST match the capability registry, current project status, and deployment evidence. | Documentation/status consistency gate. |
| OPS-08 | Production supervisors MUST bound request pressure, propagate dependency loss, exit fail-closed after child death, and preserve Grid state through recovery. | Signed resilience drill. |
| OPS-09 | Secret and policy providers MUST use independent signers, digest-pinned command chains, nonce-bound exact inventories, bounded execution, semantic validation, private materialization, and fail-closed cleanup. | Provider conformance drill. |
| OPS-10 | Every user-facing and frontier component MUST have an owner, threat model, support boundary, update path, rollback, uninstall or decommissioning procedure, and incident contact before exposure. | Release checklist and deployment dossier. |
| OPS-11 | Internal service communication MUST default deny, authorize an exact caller, destination, method, and route before request signing or network I/O, derive active mTLS peers from the same policy, keep plaintext development traffic on loopback, and remove unrelated unit-network adjacency. | Policy/route/Compose negative tests, protected required-path readiness, selected forbidden-edge container probes, and release-provenance binding. |
| OPS-12 | A fresh-host installer MUST keep host compatibility, signed-release admission, artifact-byte verification, existing-installed-state classification, and privileged mutation as separate gates. Reruns MUST NOT automatically downgrade a newer release, overwrite divergent state, treat partial secrets as repairable, infer runtime readiness from installer completion, or use synthetic/supplied host facts as live mutation admission. | Host-plan/release-verifier/install-session negative tests plus disposable-host install, repair, update, recovery, rollback/uninstall and readiness evidence before promotion. |

## Production and marketing promotion

| ID | Requirement | Acceptance evidence |
|---|---|---|
| PROMO-01 | A capability may be `implemented` only with production-path code, negative tests, executable evidence, matching documentation, and a protected-commit status record. | Registry and release verifier. |
| PROMO-02 | Production promotion MUST bind the exact source, image, deployment, keys, policies, data lifecycle, SLO, recovery, incident, accessibility, and review evidence. | Signed promotion package. |
| PROMO-03 | Critical/high findings MUST be independently reverified closed. Medium/low exceptions MUST be separately approved, owned, contained, and expiring. | Findings ledger verifier. |
| PROMO-04 | Human products MUST pass privacy, accessibility, phone usability, export, deletion, revocation, onboarding, support, and recovery gates. | Human-product dossier. |
| PROMO-05 | Regulated and economic systems MUST pass separate legal, domain, economic, and custody review. | Domain-specific dossier. |
| PROMO-06 | Marketing MUST NOT describe a built, enabled, exposed, preview, synthetic, or laboratory capability as production-promoted. | Claim and publication review. |

## Verified implementation checkpoint

The active `0.12.0-dev.3` build currently verifies:

- the authenticated Gateway → Hypervisor → Sandbox → Grid intent path;
- human-sponsored constrained agent principals with finite scopes, action and
  purpose ceilings, runtime identity, expiry, non-delegation, an enforced
  execution-time ceiling, authenticated Gateway request-size, request-rate,
  concurrency, response-size, and current built-in destination ceilings, with
authority digests bound into request approval, plans, capability claims, and
execution evidence;
- version negotiation, explicit plans, deny-dominant policy, and independent
  one-use approval for permitted high-risk effects;
- signed replay-resistant internal requests and TLS 1.3 peer identity;
- encrypted transactional Grid state, evidence continuity, migrations, memory,
  consent, governance, local accounting, export/import, backup, and recovery;
- exact source setup, zero-dependency locks, documentation, SBOM, provenance,
  migration, rollback, and release checks;
- bounded telemetry, alert relay, SLO, request pressure, dependency loss,
  supervisor recovery, service-unit isolation, transport rotation, credential
  rotation, data-key rotation, backup retention, and incident evidence;
- signed node admissions, Grid-signed discovery, deterministic encrypted
  placement reservations, expiry, quarantine, and restart persistence;
- signed offline bundles and operator-approved online causal exchange with
  visible conflicts and explicit all-head resolution;
- signed deployment-independent secret and policy provider startup;
- the experimental loopback AXIOM One shell, including an exact human
  explanation contract for six bounded actions, all 20 stable Gateway
  outcomes, all 37 current kernel event kinds, approval states, non-authorizing
  capability-status projection, current owner-scoped consent state, bounded
  evidence-chain verification, raw evidence, fixed directional owner-scoped provenance with correction-without-replacement,
  and same-key uncertain-outcome recovery without claiming an authoritative
  pre-execution kernel plan, per-principal capability authorization, external
  truth, or edge-deletion control;
- strict pilot-evidence and independent-security-review intake verifiers;
- authenticated operator API and CLI;
- an experimental loopback-only AXIOM One PWA foundation with a contract-only
  proxy, memory-only token, public-shell-only cache, owner-scoped private-note
  creation/listing, three fixed directional provenance links,
  correction-without-replacement, confirmation-bound tombstoning, selective
  local export, explicit-only bundle reveal, cross-principal denial evidence,
  capability/consent/Verify read projections, and explicit unavailable Share,
  live Circles, and production-AI states.

The current checkpoint does **not** include a supported AXIOM One browser
application, autonomous-agent runtime, MCP/A2A endpoint, machine delegation,
remote agent execution, external AI provider, AXIOM Verify, Circles, remote
dispatch, authenticated remote results, federation, consensus, arbitrary code,
tokens, settlement, regulated-domain deployment, embodied autonomy, or
post-quantum security. Current local machine-principal destination, rate,
concurrency, request-size, and response-size ceilings are live enforcement
claims; provider/MCP/remote destination semantics, hardware attestation, and
machine delegation remain unresolved and separately gated.

## Capability coverage

Every intended feature family MUST be represented in the capability registry
as `implemented`, `adapter_required`, `experimental`, `specified`, or
`disabled`; only `implemented` may be advertised as runnable:

- core intent, policy, machine principals, grant, execution, and evidence;
- operator API, CLI, AXIOM One, Verify, Circles, Studio, and managed-node tools;
- AI providers, bounded orchestration, memory, and research tools;
- messaging, publishing, identity, credentials, and selective disclosure;
- capsules, signing, revocation, conformance, and catalogue metadata;
- node discovery, scheduling, remote dispatch, result provenance, and causal
  exchange;
- storage, backup, recovery, content transfer, export, and import;
- governance, delegation, emergency controls, appeals, and collaboration;
- education, health, government, legal, employment, business, and finance;
- task markets, workforce, payroll, embodied devices, and digital legacy;
- accounting, rewards, bonds, treasury, tokens, settlement, bridges, and
  liquidity;
- zk verification, arbitrary-code isolation, BFT/distributed authority, and
  post-quantum migration.
