# Orbit architecture and development conventions

Stage 2 preserves the Stage 1 application and v1 campaign format. Production baseline: `3a60170dfea0a670117faabc8d42d269452b399d`. The source extraction checkpoints have independent AST equivalence evidence in the provenance documents. Later lifecycle, recovery and boundary changes are intentional and require full regression coverage.

## Ownership and flow

| Component | Authority and responsibility |
| --- | --- |
| `src/bootstrap.js` | Creates one application context, services, campaign commands and strategic lifecycle. Installs function modules before ordered initialization. The existing Start control activates gameplay. Saves before final teardown. |
| `src/core/campaign.js` | Owns the one strategic/orbital campaign root. Replacement preflights known and read-only fields; root identity remains stable. Explicit capture detaches selected fields. |
| `src/core/context.js` / `bindings.js` | Defines one owner per original binding, initializes values once, checks completeness and seals campaign fields. Constants remain read-only references. The compatibility facade forwards to owners; it contains no parallel state. |
| `src/strategic/simulation.js` | Strategic fixed-step rules, resources, combat, capture, technology and progression. Requests synchronous interface/audio/view ports; does not access the DOM. |
| `src/strategic/orbital.js` | Galaxy and neighboring systems, navigation, warp, universe transitions, Chrono snapshots/reversal. Uses the same campaign root. Horizon transitions belong here. |
| `src/strategic/render.js` | Canvas painting, camera/view caches, sprites, visual overlays and effects. Chromatic capture waves are presentation state and remain included in Chrono's visual continuity projection. |
| `src/strategic/input.js` / `interface.js` | Pointer/touch conversion and gesture state; existing command selection and DOM presentation. Commands call simulation/orbital operations. Interface ports own labels, notices, workshop creation and UI timing. |
| `src/strategic/scheduler.js` | Existing fixed-step cadence, clocks, branch dispatch and performance accounting. No DOM access. Delegates surface transitions and UI/render phases while preserving call order. |
| `src/strategic/terrestrial.js` | Legacy surface session entry/exit, transition orchestration and fallback movement/collection. Painting is separate. |
| `src/strategic/campaign-commands.js` | Projects a current planet into a mission destination. Validated mission completion affects only a current campaign planet and matching system/planet ID. |
| `src/strategic/rover-host.js` | Owns iframe/session identity, readiness, queued target, prior pause, soundtrack theme lease, explicit retry and safe failure return. Never simulates a vehicle. |
| `src/rover/` | Owns terrestrial vehicle/session state. Imports pinned Three/Rapier dependencies; has no campaign store or strategic save authority. 485 original bindings have explicit owners. |
| R-77 input / vehicle / render / scheduler | Input computes demand; vehicle advances existing driving physics; renderer copies poses and updates the camera; scheduler dispatches phases. Combat, terrain, flight, cockpit and cinematic tools retain their dedicated modules. Flight and cinematic modules orchestrate their existing mode-specific sequences. |
| `surface3d.js` | Existing optional legacy Three engine behind a bridge and lifecycle. Owns its GPU resources and private surface objects. Failure retains the original 2D fallback. |
| `src/strategic/workshop-host.js` | Owns workshop lifecycle, source-bound close channel and removal of its renderer document. |
| `src/core/audio-coordinator.js` | One soundtrack owner, scoped theme requests and tracked FX/media resources. Existing DSP, playlist, levels and crossfades stay in audio adapters. |

The main document remains the strategic/orbital authority while R-77 is active. R-77 receives a destination projection and reports mission outcomes. A child cannot replace parent campaign state. The parent preserves the prior pause state, runs the existing soundtrack, and resumes the same strategic session on return.

The modules use explicit context references. Original public names remain bounded compatibility getters/setters for existing workshops, legacy surface adapters and regression fixtures. New code should use owner objects, services or command ports. Do not add a new global state variable or copy a campaign entity into a second authority.

## Lifecycle and resources

`ModuleLifecycle` states are new, initializing, ready, active, suspended, failed and disposed. Initialization is shared/idempotent, has a 90-second deadline, and uses an abort signal and generation guard. Failed initialization can retry with a fresh scope. A disposed module cannot initialize or activate. Late completion cannot revive it.

`ResourceScope` owns listeners, timers, animation frames and cleanup callbacks. Disposal is idempotent, exhaustive and guards late callbacks. Completed one-shot callbacks stop retaining resources. `createScheduling` provides one shared browser-style adapter; handles are cancellation functions and must be passed to its corresponding clear function. Do not mix those handles with arithmetic or native handle assumptions.

Strategic suspension leaves its existing view/audio scheduling available while simulation is paused by the host. It is a foreground ownership transition, not destruction. R-77 suspension stops simulation through its existing active guard and suspends owned FX. Disposal cancels scheduling, closes audio, frees Rapier and disposes GPU resources. Shared GPU cleanup deduplicates geometry, materials, cached textures and shader textures without importing a Three version.

Each rover retry uses a new iframe and random session. Failure blanks the failed iframe, clears queued deployment, releases its theme and preserves the current campaign/pause. Retry occurs through the existing Deploy control. Expected initialization cancellation during iframe unload is consumed at the document entrypoint; genuine initialization exceptions remain errors. Final navigation disposes engines; a browser back-forward-cache suspension is preserved.

## Module communication

The shared protocol is a dependency-free classic/ES-compatible script. The fixed envelope is:

```json
{"channel":"orbit-module","version":1,"session":"random-session","revision":"source-sha","type":"orbit-active","payload":{"active":true}}
```

Receivers require exact origin, exact peer window, session, build revision, envelope keys, permitted direction and payload schema. Unknown versions, flat packets in modern sessions, stale/foreign sources, reserved extra payload keys, nonfinite numbers and invalid mission modes are ignored. Senders reject invalid payloads. Closing a channel removes its listener.

Messages retain existing intent: boot progress, ready, active, destination, acknowledgement, mission-applied, liberated and fault. Disposal adds an explicit resource-management handshake. Workshop closing uses its own validated session instead of a wildcard/string command.

A child loaded with `mission=preload` and no session can explicitly speak the old flat protocol to an already-cached Stage 1 parent. It still validates source, origin and payload. A session-bearing Stage 2 frame never falls back to that adapter. This is rolling cache compatibility, not a negotiated downgrade.

## Audio ownership

The strategic application claims the soundtrack. Embedded R-77 can create tracked FX contexts but cannot claim or play an independent soundtrack. Standalone R-77 retains its original playlist policy. Module theme requests use idempotent leases; a stale release cannot clear a newer request. The legacy `orbitSurfaceMusic` property forwards to the coordinator. Returning/failing/disposal releases the rover theme while the parent score continues. Only the existing two score decks may overlap during a crossfade.

## Persistence and compatibility

The wire format and primary key remain `orbit.campaign.v1`. The explicit projection contains the original 15 fields. Valid zero values, string beacon names, unknown campaign metadata and nested planet data survive round trips. Missing historical optional values receive compatible defaults. Restore retains the original home-camera behavior.

Load validates the primary, then a validated backup at `orbit.campaign.v1.backup`. A corrupt primary is not erased merely by loading. If neither copy is usable, autosave is protected. Only existing explicit New System/Restart actions may archive unrecoverable raw data to `orbit.campaign.v1.damaged` and permit a new campaign. Failed archiving leaves protection intact. A failed/quota-denied primary write retains the previous save. The repository reports status; the interface presents recovery/failure through the existing notice.

Preview's existing storage shim prefixes every `orbit` key. Recovery keys follow that same policy. Isolation tests cover read/write/remove/clear/key/enumeration and fresh-browser same-origin production sentinels. Test fixtures never access a user's browser storage.

## Deployment and dependency rules

Native browser modules use .js and a scoped package metadata file for Node contract tests. No application runtime package or bundler was added. The shared site packager copies index, surface3d, assets and all source modules for Preview, Pages and Android web bundles.

Each prepared build has source-SHA-qualified module filenames, rewritten relative imports, a build identity in each HTML document, build-sha.txt and a SHA-256 module/HTML manifest. Reusing a prepared directory with changed source or a different revision fails; use a fresh preparation. Pinned CDN dependencies remain unchanged: Three 0.170.0, optional strategic compositor Three 0.160.1, Rapier 0.17.3. Different Three graphs remain separate adapters. Dependency upgrades belong in a separately validated task.

## Change discipline

1. Make one coherent change on an isolated draft branch. Document new authority or interface changes before expanding the implementation.
2. Keep equations, costs, damage, timing, input and visuals unchanged during consolidation. Add no gameplay feature.
3. Run `node scripts/validate.mjs` and the full desktop/mobile browser suite after a significant change. Use the existing Actions workflows when local execution is unavailable.
4. Architectural tests must exercise ownership, compatibility, protocol rejection, lifecycle cleanup and recovery. Test adapters may follow relocated code; outcome assertions must stay intact.
5. Final release requires an exact tested source, all regressions, both uninterrupted 30-minute endurance profiles, hosted isolated Preview verification, physical Android acceptance and explicit owner release approval.
6. Keep branch/environment protection and production validation/soak gates. Do not push development builds to production.
7. Record failures and their corrections, exact SHA/run links, accepted limits and rollback reference. Stop before Stage 3. Issue #88 remains deferred.

## Scope limits

This is incremental consolidation of existing adapters and algorithms. It does not replace the engines, upgrade dependencies, change art/audio, guarantee every possible historical malformed save is recoverable, or replace physical Android testing with browser emulation. Existing inline art/studio tools remain document-local; cross-document ownership is explicit. Further performance tuning and the winch tire visual defect are outside Stage 2.
