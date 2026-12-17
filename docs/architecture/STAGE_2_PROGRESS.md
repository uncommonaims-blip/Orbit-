# Stage 2 implementation evidence

Baseline: `3a60170dfea0a670117faabc8d42d269452b399d`. Work is isolated in draft PR #89. Production is unchanged. Issue #88 stays assigned to Stage 3.

| Increment | Revision | Evidence | Status |
| --- | --- | --- | --- |
| Architecture plan before implementation | `1cd14ebf7facc4e2a1dc83196a3b9bf04d531df3` | STAGE_2_PLAN.md | Established |
| Campaign ownership and strategic extraction | `b235f30c6842bafc16b38c7fb59b782be30ec0e9` | [CI run 66](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48824566976), desktop/mobile/aggregate PASS; 226 function bodies and 486 ordered initialization statements verified equivalent | PASS |
| Compatible persistence and recovery | `58cb4fae30eece551ba816003d355e75c87704ec` | [CI run 68](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48829036152), desktop/mobile/aggregate PASS; 24 contracts and real legacy/autosave/recovery browser cases | PASS |

The extraction proof is a checkpoint for increment 1, not a claim that later intentional architectural changes are identical source transformations. All original gameplay assertions remain required.

The persistence wire key and format stay `orbit.campaign.v1`. Backup is `orbit.campaign.v1.backup`; an unrecoverable original is protected from autosave and archived to `orbit.campaign.v1.damaged` only after an explicit existing new-campaign/restart command. Preview storage isolation applies to these keys through the existing shim. Valid legacy data, zero charges, beacon-name pairs, nested planet metadata and opaque top-level metadata are preserved. The view still homes after restoration, matching baseline behavior.

Remaining: common module protocol/lifecycle/audio ownership, final boundary completion, immutable module packaging/cache coherence, full documentation and architectural tests, both 30-minute final endurance runs, isolated hosted Preview verification, physical Android acceptance and explicit owner release approval. Stage 2 is not yet complete. Stage 3 has not started.

## Revision-coherent packaging increment

Native browser modules use `.js`, with a dependency-free scoped `src/package.json` declaring module type for Node contract tests. One site packager supplies Preview, Pages and Android web assets. It assigns every local module a filename containing the exact source SHA, rewrites local static/dynamic imports and HTML entries to the same revision, injects a build identity, and emits a digest manifest. Raw compatibility sources remain available. Pinned external libraries are unchanged. A new revision requires a fresh prepared directory; missing local dependencies and changed prepared files fail packaging. The Preview storage bootstrap is explicitly marked and all original storage-isolation assertions remain required.

The execution workspace disconnected after the persistence checkpoint. All verified code is committed. Development continues through isolated GitHub commits and read-only CI validation; production remains at the verified Stage 1 baseline. No new service, runtime dependency or credential is introduced.

## Packaging and lifecycle contracts

Revision `10e978b94d665e86b96124fb44e315fc4c640cff` passed desktop/mobile regression and Preview storage isolation in [CI 48838504396](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48838504396). Revision-bound native JavaScript and deployment manifests are verified. Resource scopes and a bounded lifecycle are added next as independently tested contracts before integration. The R-77 read-only binding audit found 485 module bindings, 116 function declarations, no root destructuring declarations and no `this` expressions; dependency versions stay pinned.

## R-77 responsibility extraction

Lifecycle contracts passed [CI 48850507956](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48850507956). R-77 now uses 14 function modules, 13 ordered initialization phases and 485 explicit owned bindings; 3,624 root references were qualified using Acorn/eslint-scope ranges. No `this` expressions or root destructuring declarations required behavioral substitution. The child owns vehicle/session state, never a strategic campaign store. The test adapter follows relocated bindings; all real movement, weapon, damage, liberation and recovery outcome assertions remain in place. Startup exception injection now targets the actual relocated bootstrap call. Art, styles, dependency versions and winch function bodies are retained. Shared message schema contracts are introduced before their integration.

## Engine protocol, lifecycle and audio integration

R-77 extraction passed desktop/mobile and Preview isolation in [CI 48852605720](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48852605720), with AST equivalence independently proved in [analysis 48852754555](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48852754555). Parent hosting now owns a fresh browsing context/session on retry and a bounded lifecycle. A shared strict version/session/build envelope validates origin, window source, direction and every payload. Only explicit campaign commands apply terrestrial results. A narrowly selected legacy adapter supports an already-cached Stage 1 parent; nonce-bearing Stage 2 sessions never accept flat packets. Embedded R-77 owns FX and no soundtrack; the parent owns music and bounded theme leases. Rover timers, animation frames, listeners, GPU resources, physics and audio have disposable ownership. New browser contracts reject malformed/stale messages and verify actual disposal; original outcome assertions remain.

The first integrated run (48853663456) retained all gameplay assertions and passed the new protocol/disposal browser scenario. Its mobile progress probe still observed the former flat message shape and failed the unchanged 100% progress assertion. The recorder now requires the actual source, origin, session and build envelope and observes its progress payload. The 100%, heartbeat, resize, real 90-second timeout, aborted request and current-pause safeguards are retained. Final pagehide saving now runs before teardown removes callbacks.

The corrected progress probe passed constrained portrait/landscape startup with a 2,148 ms maximum heartbeat gap. Its real stalled-model watchdog then exposed a lifecycle cancellation escaping the rover entrypoint as `Module disposed` during iframe unload. Disposal remains a rejecting contract for callers, but the rover document now consumes expected unload cancellation while retaining real initialization exceptions. No runtime-error assertion was relaxed. Full validation is repeated after this correction.

## Responsibility boundaries and remaining validation

The next increment makes the R-77 scheduler a small dispatcher for input demand, driving physics, vehicle poses, camera, combat and presentation; existing equations and frame ordering are retained. Strategic simulation and scheduling no longer access the DOM, horizon transitions belong to the orbital owner, and rewindable chromatic waves belong to presentation. Legacy fallback movement/collection is separate from drawing. Strategic, R-77, legacy surface and workshop documents expose common lifecycle/disposal ownership, with shared scoped scheduling. Save errors/recovery are displayed through the existing notice without changing the save contract. Added browser cases verify write-failure visibility and recovery, strict workshop closing, and teardown of actual engines. Stage 3 issue #88 remains untouched.

Integrated lifecycle/protocol/audio corrections at `1ed05a93cfc702a73b3b9f825d9c3950451257c8` passed full desktop/mobile validation, constrained startup, the real 90-second stalled-model watchdog and Preview storage isolation in [CI 48855443499](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48855443499). This is the green checkpoint before responsibility-boundary completion. A compile-only preflight checked the authored/relocated source and browser helpers before the next CI run.

The boundary contract caught a remaining direct banner class change in campaign initialization before browser tests ran (CI 48856705584). It now goes through the interface hide-banner port; the contract remains unchanged.

A read-only undeclared-binding audit found two pre-existing cinematic references (`demoTarget`, `demoPark`) in the baseline, outside ordinary strategic/rover regression paths. The cinematic target is now explicitly owned, and trailer placement reuses the existing `demoPlace` physics pose/reset helper instead of the missing helper. This repairs an existing tool while consolidating duplicated placement logic; it adds no feature or timing change. A real standalone browser test now requires the existing full 32-second trailer to finish without runtime errors and retain standalone audio ownership. Browser globals `Blob` and `Option` are valid platform dependencies, not missing application bindings.

The scheduler boundary test also caught its remaining direct document-visibility read (CI 48856973217). Visibility now enters through the module's view port; the scheduler's no-DOM assertion is retained.

The workshop integration test caught a cross-realm ownership error: reusing a parent-defined sender caused browser messages to carry the parent's window identity, so the strict receiver correctly refused to close the child. The workshop now loads the same protocol implementation in its own document realm. Module packaging stamps literal `new URL(..., import.meta.url)` JavaScript dependencies, with a missing-URL failure contract; valid close must still pass exact source/session checks. No protocol or browser assertion was relaxed.
