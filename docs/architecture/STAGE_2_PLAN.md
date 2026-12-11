# Stage 2: architectural consolidation plan

Status: architectural plan established before implementation. Production baseline: `3a60170dfea0a670117faabc8d42d269452b399d`. Stage 3 has not started. [Issue #88](https://github.com/uncommonaims-blip/Orbit-/issues/88) remains a nonblocking Stage 3 visual defect and must not be fixed here.

## Audit of the verified baseline

- `index.html`: 298,160 bytes, including a 259,867-byte classic gameplay script, 533 root bindings, 226 root function declarations and 548 ordered top-level statements. Gameplay state, display caches, interface elements, input, music, persistence and module hosting share those bindings. Its other inline script handles startup errors.
- `assets/R77_rapier_lab.html`: 195,476 bytes. It mixes asset boot, Rapier simulation, Three rendering, touch/keyboard input, standalone music, embedded activation and mission messages. Its local vehicle state is a session projection, while strategic campaign outcomes are applied by the parent.
- `surface3d.js`: 36,826 bytes. It owns the existing legacy surface renderer and private simulation objects through a window bridge. It has no common lifecycle/disposal contract.
- Campaign save contract: `orbit.campaign.v1`, with `quantumCharges`, `systemNumber`, `inverseUniverse`, `planets`, `elapsed`, `sunAbsorbed`, `crystalState`, `chronoCharges`, `conquestCount`, `systemsConquered`, `beacons`, `beaconSerial`, `cameraZoom`, `cameraX`, `cameraY`. Restore currently starts the existing system, replaces saved fields and homes the camera. Existing auxiliary preference/claim/workshop keys and Preview isolation must remain compatible.
- Campaign persistence currently catches storage errors and parses the primary save, without a validated recovery copy. Serialization is an implicit list of lexical bindings.
- Main/R-77 communication uses unversioned message names and repeated origin/source checks. Readiness and startup recovery improved in Stage 1, but lifecycle, session identity and cleanup ownership are implicit. The embedded workshop uses a separate close-message convention.
- Music policy already intends a single parent soundtrack during embedded R-77 gameplay, but contexts, score ownership and standalone policies live in separate implementations. Preserve the actual playlist, synthesis, timing, levels and crossfades.
- Dependencies: Three 0.170.0 for R-77/legacy surface/workshops, Three 0.160.1 for the optional strategic sphere compositor, Rapier 0.17.3 for R-77. Keep these versions and existing art/audio assets unchanged during extraction. A version upgrade is not required for consolidation.
- No root `this`, direct eval or root destructuring patterns were found in the strategic gameplay script. Syntax-aware reference analysis makes incremental extraction feasible without regex rewriting of strings or shadowed local variables. Analysis tools live outside the application; no runtime package dependency or bundler is planned.

## Target responsibilities

| Owner | Responsibility |
| --- | --- |
| Campaign store | One authoritative strategic/orbital campaign object: entities, progression, resources, technology and simulation state. UI selections may refer to its entities but must not mirror their data. Only explicit persistence projection enters a save. |
| Strategic simulation | Existing fixed-step rules, capture, resources, combat and progression; request presentation/audio through explicit ports. Preserve equations, ordering, damage, costs and timing. |
| Orbital engine | Existing galaxy/neighbors, navigation, gravity, warp and Chrono operations on the authoritative campaign. |
| Renderers | Canvas/Three drawing, view/caches, camera projection and rendering diagnostics. No alternate campaign authority. |
| Interface and input | Existing DOM presentation and command wiring; pointer, touch, keyboard and coordinate conversion. Input invokes commands rather than implementing a second simulation. |
| Terrestrial engines | Existing legacy surface and R-77 session logic, with explicit initialization, activation, suspension and disposal. Mission results are validated commands to the parent campaign authority. |
| Audio coordinator | Explicit soundtrack owner and theme requests; tracked module FX contexts/resources; standalone R-77 policy remains available. Embedded modules never start an independent soundtrack. |
| Protocol and lifecycle | Shared message envelope/version/session validation, source/origin/schema checks, bounded readiness, fault propagation, idempotent activation/suspension and owned cleanup. |
| Persistence | Explicit v1 encoder/decoder, compatibility/defaults, corruption/storage-failure recovery and Preview-aware storage through the existing shim. Preserve valid save values and nested planet data. |
| Bootstrap/scheduler | Install modules, create the context/store, perform ordered initialization and dispatch existing simulation/render/UI work. Own startup and final teardown. |

A bounded compatibility facade may retain legacy public names used by existing workshops, the surface adapter and Stage 1 fixtures. Its getters/setters must forward to the authoritative owner, with no shadow state. Internal production modules use explicit context/ports. Document and test the facade; do not use it to create another state model.

## Ordered implementation increments

1. **Ownership and extraction.** Create the campaign/context authority and split existing strategic function bodies into simulation, orbital, rendering, interface, input, audio, persistence and terrestrial modules. Preserve original ordered initialization and unchanged HTML/CSS/art. Use syntax-aware binding qualification, preserve shorthand keys and shadowed locals, and retain compatible public observations. Establish deployment copying and syntax checks for all source modules. Run the complete Stage 1 suite before continuing.
2. **Persistence and recovery.** Make the save projection explicit, retain `orbit.campaign.v1`, preserve valid legacy values/unknown planet properties, and add validated recovery/failed-write behavior. Add legacy fixture, round-trip, malformed-save and storage-denial tests. Run all existing regressions again.
3. **Module and audio contracts.** Add shared versioned/session-bound communication, lifecycle/resource scopes, and soundtrack/context ownership. Integrate strategic hosting, R-77, legacy surface and workshop close behavior. Verify stale/foreign/malformed messages, failed/repeated initialization, suspend/resume/dispose and single audio ownership. Preserve Stage 1 startup recovery and inactive-preload containment.
4. **Boundary completion and acceptance.** Finish scheduler/UI/simulation separation and terrestrial responsibility extraction as independently tested commits. Document actual interfaces, ownership and conventions. Run architectural unit/browser tests plus all original regressions. Deploy an immutable candidate to isolated Preview, verify packaging/save isolation and hosted behavior, and run both full 30-minute endurance profiles on identical application content. Obtain physical Android acceptance and explicit owner release approval before any protected production merge.

Each significant increment is a separate reviewable commit with its own green CI evidence. Correct failures before advancing. No assertion may be weakened to make a restructuring pass. Test adapters may follow relocated module boundaries while retaining the original outcome assertions and real movement/combat code.

## Validation and release discipline

- Keep the original campaign, weapon/technology, fleet/resources, camera/home, Chrono/supernova, surface transition, rover movement/combat/liberation, strategic return, audio and recovery assertions.
- Add architectural tests for authoritative state identity, module dependency/packaging boundaries, old-save compatibility, recovery, message/session validation, lifecycle cleanup and audio ownership. Use built-in test tooling and real browser integration; avoid new application dependencies.
- Package every new module in Preview, Pages artifacts and the Android web bundle. Module extraction must never produce a locally working build with missing deployed source files.
- Use `draft/stage-2-architecture` for development. Use a final isolated release candidate/ref for full endurance validation, avoiding repeated cancellation of a valid final soak. Production stays unchanged during development.
- Keep required `validate`, up-to-date PRs, conversation resolution, administrator enforcement, force-push/deletion prohibitions, main-only deployment and release validation/soak gates. Never substitute an artifact for a hosted Preview.
- Record exact candidate SHA, baseline compatibility, timings, source/hosted run links, accepted limitations and physical acceptance in the final Stage 2 report. Preserve the production rollback reference.
- Stage 2 is complete only when architectural documentation/tests, all regressions, both 30-minute soaks, save compatibility, isolated hosted Preview, physical Android acceptance and explicit owner release approval are satisfied. Stop before Stage 3.
