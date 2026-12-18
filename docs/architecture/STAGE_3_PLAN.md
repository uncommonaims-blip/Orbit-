# ORBIT — Stage 3: Unified Universe and Gameplay Integration

**Status:** Owner-directed specification; implementation pending. Appendix A is part of the specification.

Primary repository: https://github.com/uncommonaims-blip/Orbit-
Preview repository: https://github.com/uncommonaims-blip/Orbit-Preview

## 1. Primary objective

Consolidate all existing Orbit gameplay environments into a cohesive, persistent, navigable universe. Preserve the existing artistic identity, functional mechanics, assets, narrative developments and established gameplay systems while eliminating unnecessary separation between strategic, orbital and terrestrial experiences. The player should experience one game rather than a collection of independent demonstrations.

## 2. Preliminary architecture audit

Before implementation:

- Identify the latest verified production baseline.
- Inventory existing gameplay modules, laboratories, assets, controls and experimental features.
- Identify duplicated simulation, rendering, audio and state-management systems.
- Document existing functionality that must be preserved.
- Establish regression tests and an incremental integration strategy.
- Preserve independent laboratories as development and calibration environments.

Do not replace working systems unnecessarily.

## 3. Authoritative universe engine

Establish a centralized simulation and campaign state responsible for celestial bodies and their physical properties; three-dimensional positions and velocities; planetary rotation and orbital motion; spacecraft, probes, stations and surface vehicles; resources, ownership and technological development; player and companion state; missions, encounters and narrative progression; persistent environmental changes; simulation time and historical states.

Every gameplay perspective must interact with the same authoritative entities. Rendering modules must not maintain contradictory independent versions of the universe.

## 4. Gravitational mechanics

Extract, validate and consolidate the gravitational mechanics developed in the Spacetime Laboratory:

- Mutual gravitational attraction between major celestial bodies.
- Naturally evolving eccentric and inclined orbits.
- Barycentric motion.
- Binary and multiple-star systems.
- Three-dimensional debris trajectories.
- Planetary gravitational influence on surrounding material.
- Collision-based accretion.
- Configurable numerical accuracy.
- Appropriate performance optimization for mobile devices.

Maintain separation between physical simulation and visual representation. The spacetime mesh is optional and must not determine physical trajectories. Use scientifically grounded approximations where practical. Clearly distinguish fictional technologies from conventional physical mechanics.

## 5. Galactic conquest and management interface

Retain the existing strategic gameplay as the primary galactic management environment. Preserve planetary selection, technology deployment, resource management, conquest mechanics, probe deployment, targeting, pause functionality, gameplay speed controls, celestial sprite assets and Chrono capabilities.

Extend the strategic environment to support three-dimensional celestial coordinates while retaining the familiar top-down presentation as its default perspective. Allow strategic actions to remain available from alternative viewing angles wherever appropriate.

## 6. Universal perspective controller

Develop a reusable camera and reference-frame controller supporting traditional top-down strategic view, oblique and freely rotated system views, continuous zoom, camera roll, planetary focus, stellar focus, moon and station focus, spacecraft perspective and independent free navigation.

Separate camera properties:

- **Position anchor:** the celestial body or entity with which the camera travels.
- **Rotation reference:** whether the camera inherits the reference body's axial rotation.
- **Viewing direction:** tracking the reference body, tracking another selected entity or unrestricted free-look.

Allow the player to remain anchored to a planet's orbital movement while independently directing the camera toward other celestial bodies. Preserve target selection throughout camera transitions. Use smooth interpolation, adaptive clipping planes and appropriate coordinate scaling.

## 7. Probe deployment and navigation entry

Integrate existing strategic probes as the primary entry point into space navigation. When a probe is deployed, provide the ability to continue managing it from the strategic interface, enter its navigation perspective, select a destination, navigate manually or engage available autopilot, travel to a station, planet or moon and explore other accessible systems.

Maintain the probe as an identifiable persistent entity within the universe. Entering navigation must not create an unrelated spacecraft or reset campaign state. Where a probe is not suitable for crewed exploration, establish an explicit narrative and gameplay mechanism for transferring control or deploying a crewed exploration vehicle.

## 8. Unified space navigation

Integrate the existing spacecraft navigation experience into the authoritative universe. Preserve and consolidate OSV Mission Command, cockpit presentation, Allie as copilot, navigation cinematics, manual flight, free-look, radar and target indicators, autopilot, warp transitions, asteroid encounters, existing fictional combat mechanics, station approach and docking.

Ensure celestial bodies, stations and other objects correspond to their strategic positions and persistent states. Do not generate disconnected duplicate planetary systems for first-person navigation.

## 9. Space station integration

Make existing stations accessible through ordinary space navigation. Preserve exterior station architecture, docking ports, airlock and iris mechanisms, boarding and disembarkation, walkable interiors, elevator and deck selection, observation dome, greenhouse and laboratory environments, existing station encounters and Allie companion functionality.

Docking must transition naturally from spacecraft navigation to station exploration. Station departure must return the player to the correct position in the shared universe. Preserve the Centauri Incident and related narrative developments without unnecessarily forcing them during unrelated exploration.

## 10. Planetary approach and landing

Allow the player to select any eligible planet or moon as a navigation destination. The sequence is:

1. Select destination.
2. Navigate or warp to the destination.
3. Enter planetary approach.
4. Establish orbital or planetary reference lock.
5. Select a landing location.
6. Initiate descent.
7. Transition into the terrestrial environment.
8. Begin the Rover experience.

Use existing planetary selection and landing-site functionality wherever possible. Maintain planetary identity, landing coordinates, environmental conditions and mission context throughout the transition. Restrict landing to appropriate celestial bodies. Gas giants, stars and other unsuitable destinations should support alternative exploration experiences.

## 11. R-77 Rover integration

Integrate the existing Rover experience directly into planetary exploration. Remove the requirement to navigate through the standalone Rover splash page during normal campaign gameplay; retain that page separately for future showcases, demonstrations or vehicle selection.

Preserve the R-77 vehicle model and established mechanics, steering and suspension, terrain traversal, ascender separation and reattachment, autonomous wheelbase rendezvous, radar and navigation, surface controls, existing environmental and mission functionality.

Preload Rover assets during planetary approach. Initialize the Rover at the selected landing location with the correct campaign and planetary state. Provide a coherent method for returning from surface exploration to orbital navigation.

## 12. Time management and gameplay pacing

Establish a unified time architecture distinguishing real elapsed time, authoritative universe time, physics integration steps, local gameplay animation time, cinematic playback time and Chrono historical time.

Strategic gameplay may operate at accelerated time scales. First-person spacecraft, station and Rover experiences must default to comfortable, locally appropriate pacing. When entering first-person:

- Smoothly transition from accelerated strategic time.
- Prevent sudden celestial movement.
- Maintain responsive controls.
- Avoid accelerated movement or animations.
- Preserve consistent mission and resource accounting.

Use one authoritative universe clock. Local animation and presentation clocks may operate independently but must not introduce contradictory physical states. Permit controlled time acceleration during appropriate navigation and exploration activities.

## 13. Persistent interaction and targeting

Create a common entity-selection and interaction framework. A selected planet, spacecraft, station or other entity must retain its identity across strategic and first-person perspectives. Ensure existing gameplay technologies and fictional weapon systems operate on authoritative game entities rather than temporary rendering objects. Persistent changes must be reflected across all relevant views. Strategic orders should remain queued or active according to the current simulation-time policy when the player enters another perspective.

## 14. Allie companion integration

Preserve and consolidate Allie's roles as spacecraft copilot, station companion, exploration partner, narrative participant and gameplay assistant. Maintain consistent companion state across transitions and preserve existing cinematic assets and companion presentation. Establish extensible interfaces for future autonomous companion behavior without making continuous external AI calls a requirement for ordinary gameplay.

## 15. Chrono Drive and historical continuity

Integrate Chrono capabilities with the authoritative simulation state. Establish a history system capable of restoring celestial positions and velocities, spacecraft and vehicle states, environmental changes, mission progression, resources and ownership, player and companion state, and relevant narrative events.

Coordinate historical restoration with cinematic reversal. Preserve the established Chrono, Assimilator and Infinity Cube narrative architecture. Do not treat visual reversal alone as authoritative state restoration.

## 16. Audio consolidation

Establish centralized audio ownership and preserve existing soundtrack and sound-effect assets. Support context-sensitive transitions between strategic management, space navigation, station exploration, planetary descent, Rover exploration, cinematic encounters and Chrono events.

Prevent overlapping music, unnecessary restarts and abrupt audio transitions. Maintain consistent volume settings across gameplay environments.

## 17. Mobile performance and asset management

Prioritize Android mobile gameplay. Implement progressive asset loading, destination-aware preloading, adaptive rendering quality, appropriate texture and sprite resolution, efficient simulation updates, suspension of inactive rendering modules, memory management, reusable asset caches, responsive touch controls and portrait/landscape compatibility.

Avoid loading every gameplay environment into active memory simultaneously. Retain persistent simulation state while suspending inactive presentation modules.

## 18. Transition architecture

Standardize transitions between all gameplay environments. Each transition must preserve campaign state, preserve selected entities and destinations, save necessary local state, preload destination assets, coordinate camera movement and audio, transfer input ownership, prevent duplicate simulation loops, and recover gracefully from loading failures.

Use cinematics to conceal loading where appropriate, without introducing unnecessary delays.

## 19. Save compatibility and recovery

Implement versioned persistent campaign saves supporting restoration of the current environment, player and companion locations, spacecraft and Rover states, strategic progression, simulation time, recovery from interrupted transitions, and migration of compatible existing saves.

Do not silently discard existing campaign progress.

## 20. Implementation sequence

| Phase | Scope |
| --- | --- |
| A: Foundation | Audit architecture, establish regression baseline, centralize universe state and extract gravitational mechanics. |
| B: Strategic integration | Integrate physical simulation, universal camera controls, entity selection and reference-frame functionality. |
| C: Space navigation | Connect probe deployment to persistent spacecraft navigation and destination selection. |
| D: Station integration | Connect existing docking, boarding, interiors, laboratories and departure functionality. |
| E: Planetary and Rover integration | Implement planetary approach, landing-site selection, descent, direct Rover initialization and return to orbit. |
| F: Continuity | Consolidate time management, audio, Allie, Chrono history, campaign persistence and narrative encounters. |
| G: Validation and optimization | Complete end-to-end testing, mobile optimization, transition refinement and production deployment. |

## 21. Acceptance criteria

The integration is successful when the player can complete this journey:

- Begin in the strategic galactic management environment.
- Deploy and select a probe.
- Enter space navigation.
- Select and travel to a space station.
- Dock, disembark and explore the station.
- Return to the spacecraft.
- Select a planet and navigate to it.
- Select a landing site.
- Land and enter the Rover experience without a standalone splash page.
- Explore the planetary surface.
- Return to orbit.
- Resume strategic management without losing campaign progress.

The player must also be able to change camera perspectives and reference frames without losing target selection or altering the underlying physical state. Validate the complete journey on mobile hardware.

## 22. Development protocol

Implement incrementally through independently testable commits. Preserve working features and established visual assets. Run regression tests after each significant integration. Do not weaken existing tests to obtain passing results. Maintain version identifiers and development documentation. Use the preview environment for substantial architectural changes before production integration. Report completed work, outstanding issues, validation results and deployment links.

**One universe. One persistent campaign. One physical simulation. Multiple seamless ways to experience it.**

# Appendix A: Orbiter Integration and Primary Space Navigation Vessel

## A.1. Primary spacecraft designation

Designate the existing 3D Orbiter assets as the primary spacecraft for crewed space navigation within Orbit. The Orbiter shall serve as the physical vessel connecting strategic gameplay, orbital exploration, space station visitation and planetary exploration. Preserve the established Orbiter design, geometry, proportions and visual identity.

## A.2. Cockpit integration

Integrate the previously developed spacecraft cockpit experience as the interior of the Orbiter. Preserve existing cockpit cinematic assets, player seating position, Allie's copilot position, boarding and seating sequences, continuous navigation loop, transparent windshield presentation, navigation instruments and targeting interface, free-look and navigation zoom functionality, and existing cinematic destruction and Chrono reversal sequences.

The cockpit must be understood as the interior perspective of the same physical Orbiter represented by the exterior 3D model.

## A.3. Exterior and interior continuity

Maintain a single authoritative Orbiter entity across strategic representation, third-person exterior view, first-person cockpit view, station docking and departure, planetary approach and descent, and parked or landed configuration.

Changes in perspective must preserve spacecraft position, orientation, velocity, destination, condition and occupancy. Align cockpit orientation and forward visibility with the exterior model's physical orientation.

## A.4. Probe deployment integration

Use existing strategic probe deployment mechanics as an entry point into space exploration. Where appropriate, allow the player to assume direct control of the Orbiter through the probe deployment interface. Distinguish autonomous reconnaissance probes from crewed Orbiter deployments while maintaining a consistent navigation and destination-selection interface.

## A.5. Planetary and station connectivity

The Orbiter shall provide the primary transportation mechanism between player-controlled planets, unexplored planets and moons, orbital stations, deep-space destinations, planetary landing sites and terrestrial Rover experiences.

Establish a coherent relationship between the Orbiter and R-77 Rover, including vehicle deployment, surface exploration, recovery and departure. Reuse existing transportation and vehicle assets wherever possible.

## A.6. Asset preservation and adaptation

Audit existing Orbiter assets before creating replacements. Adapt existing cockpit assets to the Orbiter's exterior geometry where necessary to achieve visual continuity. Do not introduce an unrelated spacecraft design simply to accommodate the existing cockpit.

Where discrepancies exist between interior and exterior geometry, prioritize preserving the established Orbiter identity and cockpit experience while resolving inconsistencies incrementally.

## A.7. Acceptance criteria

The player must recognize the Orbiter as the same spacecraft whether observing it from the strategic interface, viewing its exterior, sitting inside its cockpit, docking at a station or approaching a planetary landing site.

Transitions must feel like changing viewpoint within a continuous physical environment rather than switching between unrelated gameplay modules.

**The Orbiter is the player's primary vessel for inhabiting and traversing the universe of Orbit.**

---

# Phase A: Initial repository checkpoint (2026-12-16)

This checkpoint is a preliminary inventory, not a completed implementation audit or a release certification.

- Main source at the checkpoint: [b678d9f](https://github.com/uncommonaims-blip/Orbit-/commit/b678d9f66a09a14413f8cde2069a23dcd4b1f8e5), Spacetime Lab v0.1.3, PR #157. Its [Pages workflow](https://github.com/uncommonaims-blip/Orbit-/actions/runs/49951554701) reports success. This is workflow evidence, not fresh physical-device or live byte-for-byte verification of the full game.
- Latest explicitly verified Stage 1 production release: [3a60170](https://github.com/uncommonaims-blip/Orbit-/commit/3a60170dfea0a670117faabc8d42d269452b399d), with documented Android acceptance and regression evidence in [PR #87](https://github.com/uncommonaims-blip/Orbit-/pull/87).
- Stage 2 [PR #89](https://github.com/uncommonaims-blip/Orbit-/pull/89) remains an open draft at 0d5db4bba448ce654b4cad3ce5fcd59762b7f574, not yet merged. Reconcile that branch with current main and confirm its tested ownership contracts before building dependent Stage 3 runtime code. Review [Stage 2's architecture plan](https://github.com/uncommonaims-blip/Orbit-/blob/draft/stage-2-architecture/docs/architecture/STAGE_2_PLAN.md).
- Production main is protected by the required validate check. Follow [development and release discipline](../DEVELOPMENT.md); no production bypass or direct protected-branch push.
- Main inventory (source tree observed): strategic `index.html`, legacy `surface3d.js`, `assets/R77_rapier_lab.html`, `assets/R77_driving_lab_web.html`, `assets/R77_ascender.html`, `assets/OSV7_workshop.html`, `assets/OSV7_v0.20.glb`, `assets/Station_lab.html`, `assets/centauri_fps.html`, `assets/centauri-blueprint-v2.json`, `assets/Spacetime_lab.html`, `assets/Supernova_lab.html`, `assets/Weapons_lab.html`, `assets/dyson_interceptor.html`, celestial sprite metadata, music/SFX manifests, and R-77 model assets. Complete the detailed inventory including cockpit media, runtime entry points and controls before extraction.
- Spacetime Lab v0.1.3 source includes mutual acceleration, velocity-Verlet integration, three-dimensional particles, energy diagnostics and an internal validation function. It currently uses Three vector objects and is embedded in a browser lab. Extract its numerical core without carrying render objects, mesh deformation, or UI globals into authoritative simulation; independently test orbital energy/momentum, barycenter, multiple-star behavior, inclined trajectories, collision/accretion and time-step sensitivity. Retain the lab as an independent calibration consumer.
- Stage 2's audit identifies the main campaign storage key as `orbit.campaign.v1` and notes independent renderer/vehicle state, unversioned module messaging, local audio policies and implicit ownership. Reverify against current main; migrate valid data without overwriting original saves. Preserve Preview storage isolation.
- First runtime increment: after reconciling Stage 2, agree an ID-based entity and simulation-clock contract; add a pure numerical physics module and independent regressions before switching the strategic simulation to it. Keep physical scale separate from render scale. Follow with a compatibility adapter and test one transition at a time.

**Validation status:** This initial commit records requirements and source inspection only. No gameplay files are changed. No new runtime tests, end-to-end mobile journey, or production deployment have been performed for Stage 3.
