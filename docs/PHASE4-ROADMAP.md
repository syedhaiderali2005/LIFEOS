# LIFEOS — Phase 4: Life Intelligence Engines

## Objective
Move the Intelligence area from descriptive workspace summaries to persisted, user-controlled intelligence. Every graph connection or proposed action must be grounded in the authenticated user's own records. No inferred relationship is presented as fact.

## Sprint 1 — LifeGraph Foundation (implemented in this patch)
- Persist explicit, directional relationships between two user-owned Resource records.
- Support `supports`, `depends_on`, `belongs_to`, `contributes_to`, `blocks`, and `related_to`.
- Provide a user-scoped graph read API with node/edge metadata and a bounded node limit.
- Add create/remove relationship controls to the LifeGraph screen.
- Remove edges when a linked Resource is deleted.
- Validate IDs, reject self-links, prevent duplicate edges, and enforce ownership on both endpoints.

## Sprint 2 — LifeRadar Signals
- Persist alert preferences and read/acknowledged state.
- Generate deterministic deadline, stale-item, dependency-blocked, and priority signals from real records.
- Add deduplication and configurable quiet periods; no unsolicited emails or external notifications.

## Sprint 3 — LifeTwin Scenarios
- Introduce user-owned scenario snapshots with explicit assumptions, affected records, and outcome comparisons.
- Label simulated values clearly and keep them separate from actual workspace data.
- Require user confirmation before applying any scenario changes.

## Sprint 4 — LifePilot Planning
- Convert selected goals and relationships into explainable next-step suggestions.
- Track proposal lifecycle, decision history, and resulting resource IDs.
- Preserve approval-first behavior; the engine never writes to resources without an explicit approval action.

## Non-goals for this phase
- No automatic modification of user records.
- No claims of AI prediction without a configured provider and explicit data basis.
- No replacement of MongoDB Atlas, authentication, or existing resource APIs.
