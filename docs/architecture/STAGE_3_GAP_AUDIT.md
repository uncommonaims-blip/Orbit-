# Stage 3 implementation gap audit

Date: 2026-12-16 (Eastern time). Audited baseline: main `b678d9f66a09a14413f8cde2069a23dcd4b1f8e5` (Orbit v0.59.13; Spacetime Lab v0.1.3). Requirements: [STAGE_3_PLAN.md](STAGE_3_PLAN.md). The Stage 2 architecture draft [#89](https://github.com/uncommonaims-blip/Orbit-/pull/89) is not merged. This is a source/entry-point audit, not a claim that each existing feature was exercised on a phone.

**Status convention:** Existing = identifiable existing functionality to preserve; Partial = implementation/assets exist but do not meet the Stage 3 integration requirement; Missing = no corresponding integration found in the inspected main entry points. A standalone lab or asset is not evidence that its feature works in the campaign.

| Requirement | Source status and evidence | Remaining acceptance work |
| --- | --- | --- |
| 1. Unified universe | **Missing.** `index.html` hosts strategic play and an embedded R-77 iframe. Station, Centauri, Spacetime and Orbiter workshops are independent entry points. | Complete the entire strategic → vessel → station → planet → rover → orbital → strategic journey on one campaign. |
| 2. Audit and regressions | **Partial.** Stage 1 documentation and existing regression suite are present; Stage 2 architecture plan is in the unmerged draft. Initial inventory is recorded in the Stage 3 plan. | Reconcile the active architecture branch with current main, inspect each module and asset, establish exact runtime regression baseline and complete feature inventory. |
| 3. Authoritative universe | **Missing.** Strategic state is in inline main-script bindings; R-77 receives destination messages; lab states are independent. | Shared typed/ID-based entity registry and state, including vessels, stations, vehicles, missions, companions, physical properties and simulation clock. Renderers consume projections only. |
| 4. Gravity | **Partial.** `assets/Spacetime_lab.html` v0.1.3 has mutual acceleration, velocity-Verlet, barycentric initial conditions, debris/accretion and diagnostics. It is separate from strategic simulation. | Extract renderer-independent physics; validate multiple-star, eccentric/inclined orbits, momentum/energy, accretion, accurate substeps and mobile performance; integrate without coupling to the mesh. |
| 5. Strategic management | **Partial.** Existing interface, resources, conquest, targeting, pause, gameplay speed, Chrono and sprites are present. Main still uses planar coordinates; observation places planets on one plane. | Preserve existing actions and outcomes; project shared 3D entities into top-down and alternative views; support selection and orders from applicable perspectives. |
| 6. Camera and frames | **Partial.** Tactical, Hybrid and Observe exist in `index.html`; observation uses a fixed look-at camera and planar scene. Selection menu disappears after choosing a view, and original Home only resets map coordinates. | First fix: persistent one-tap Return to Tactical, Home exit, Escape and renderer-load recovery without selection changes; add independent anchor, rotation reference, free-look/tracking, focus, roll, zoom, clipping and smooth transitions. |
| 7. Probe entry | **Missing.** Main contains existing strategic probe mechanics, but inspected deployment entry directly launches R-77, not persistent crewed space navigation. | Persistent probe IDs, navigation option and an explicit crewed Orbiter transfer/deployment path; choose destination, manual/autopilot travel. |
| 8. Navigation | **Partial.** `assets/centauri_fps.html` has local free-look/autopilot-related logic and navigation assets are present; no campaign navigation entry importing the shared strategic system was found. | Connect the cockpit and Orbiter to actual universe positions, navigation controls, radar, targeting, warp, encounters and docking without duplicating the system. |
| 9. Stations | **Partial.** `Station_lab.html` and `centauri_fps.html` provide standalone visual and exploration features; not linked through main campaign docking. | Persistent station IDs, approach/docking, airlock, boarding, interior, elevator, deck greenhouse/dome, companion, undocking at the same station position; Centauri Incident optional/appropriately triggered. |
| 10. Approach and landing | **Partial.** Existing main planetary selection directly queues R-77; the R-77 source contains landing and splash controls. | Select destination, fly/warp, establish orbit/reference lock, choose valid landing coordinates, descent, then surface mode; alternative exploration for unsuitable bodies. |
| 11. R-77 | **Partial.** Existing embedded destination and active-state messaging, vehicle models, surface experience, comeback control and campaign liberation message. Standalone vehicle features are not proof of Orbiter deployment/recovery integration. | Direct no-splash campaign entry, destination-aware preloading, exact landing and mission state, preserve steering/suspension, ascender and wheelbase, navigation and environment; recover vessel/rover and return to orbit. |
| 12. Time and pacing | **Partial.** Main has elapsed/visual clocks, game speed, pause and local frame timing; direct Rover host pauses/resumes strategic play. Lab clocks are independent. | One authoritative time policy with distinct physics, interface and cinematic clocks; safe first-person pacing and controlled acceleration, consistent resource/mission accounting. |
| 13. Persistent targeting | **Partial.** `selectedPlanet`, tactical orders, and embedded mission destination IDs already exist; independent station/cockpit entities are not bound to this authority. | Common stable IDs and interaction commands across every view; preserve selections and queued orders; propagate persistent changes. |
| 14. Allie | **Partial.** Allie appears in existing main/Centauri/R-77 content and cockpit media exist. | Shared companion location, occupancy, state, narrative and interaction; offline-first interfaces for future behavior. |
| 15. Chrono | **Partial.** Strategic Chrono mechanics and cinematic assets exist. | Restore authoritative history covering all entities, time, ownership, resources, missions, environment and companion/vehicle state; synchronize visual reversal; preserve narrative architecture. |
| 16. Audio | **Partial.** Main contains parent score ownership and surface score requests; individual lab/audio implementations are separate. | One audio owner, transitions and preferences across strategic, cockpit, station, descent, rover, encounters and history; no restart/overlap. |
| 17. Mobile performance | **Partial.** Existing R-77 preload/watchdog, hidden iframe, compressed model and regression infrastructure. | Destination-aware preload instead of all environments, suspend inactive renderers, bounded caches/disposal, adaptive quality, responsive portrait/landscape and physical Android measurement. |
| 18. Transitions | **Partial.** Main direct Rover host readiness, activation, fault recovery and return exist. Alternate view escape repair is this increment. | Reusable transition transaction, save/restore local state, camera/audio/input coordination, single simulation loop and failure/cancel recovery for each destination. |
| 19. Saves | **Partial.** Main `orbit.campaign.v1` supports strategic autosave. | Versioned migration and recovery including environment, spacecraft, companion, rover, mission, transition and authoritative time; preserve old saves/preview isolation. |
| 20. Implementation sequence | **Partial.** Plan committed; camera escape is an isolated usability correction, not completion of Phase B. | Phase A ownership/physics first, then B–G with independently testable commits. |
| 21. End-to-end acceptance | **Missing.** No verified complete journey exists in current main; no Stage 3 hardware acceptance. | Run the full journey including an optional station visit, landing and return; repeated views and reference changes retain state and target. |
| 22. Development protocol | **Partial.** Protected preview/release process and tests exist. | Use exact versioned candidate, report validation and limitations; do not label integration complete without evidence. |

## Appendix A audit

| Requirement | Status and next action |
| --- | --- |
| A.1 Primary Orbiter | **Partial:** `assets/OSV7_v0.20.glb` is present; the main entry points do not assign it as the persistent crewed navigation entity. Designate it and preserve its geometry. |
| A.2 Cockpit | **Partial:** `cockpit-entry.png`, `cockpit-boarded.webm`, `cockpit-seating-refined.webm`, `cockpit-navigation-loop.webm` and `cockpit-destruction.webm` exist. Bind occupancy, presentation, free-look, instruments, zoom and cinematics to the Orbiter. |
| A.3 Exterior/interior continuity | **Missing:** No single shared vessel entity across campaign, exterior and cockpit was identified. Preserve position, orientation, velocity, destination, condition and occupancy. |
| A.4 Probe deployment | **Missing:** Connect crewed Orbiter deployment and distinct reconnaissance probes to the same navigation interface. |
| A.5 Connectivity | **Missing:** Connect the Orbiter to station, deep-space, eligible planets/moons and R-77 deployment/recovery. |
| A.6 Asset preservation | **Partial:** Existing model and cockpit assets are inventoried; visual orientation/geometry compatibility remains to be tested and adapted. |
| A.7 Acceptance | **Missing:** Validate visually and in shared state that exterior, cockpit, docking, descent and parked views depict the same vessel. |

## Immediate correction: perspective exits

Candidate identifier: **v0.59.14-stage3.1**. Main game version remains v0.59.13 until deployment.

- Hybrid and Observe have an independent, visible 44px-minimum **Return to Tactical** control in the top-right safe area, outside the menu that closes on entry.
- Home returns to Tactical when in an alternate view; it retains its original recenter behavior while already in Tactical. Escape also returns.
- Exit changes perspective only, leaving target, campaign state, elapsed time and map zoom alone. This includes an enemy/non-owned selected planet.
- Button indicates the active mode using pressed state. If loading the observation renderer fails while active, return to the map with a notice; retry is possible.
- Add regression coverage for repeated Hybrid/Observe → Tactical, Home, desktop Escape, touch return and preserved selection/state.
- Syntax checks and isolated UI logic test passed locally. Browser launch in the execution environment failed because its Chromium binary is absent. Full interactive suite, hosted Preview and physical Android acceptance remain outstanding.

## Design rule for every future view

Before any new perspective is considered usable, it must have an obvious, touch-accessible, persistently available way to return to its parent environment. The exit cannot depend on remembering a gesture or opening a menu that may be hidden. Provide Home as a fail-safe to strategic management with a safe transition, cancel/back during loading, and failure recovery. For ordinary back navigation, preserve the exact selected entity, camera/reference state, mission and location. Verify both portrait and landscape and ensure modal/cinematic input ownership never traps the player. For boarding/docking/landing transitions, back/cancel must respect the vessel's physical and mission state, not teleport or silently reset it.

## Next priority

Reconcile Stage 2 ownership into current main before connecting the shared universe runtime. Then complete Phase A's entity/clock/physics contracts and sequentially integrate probe/Orbiter, station, planetary approach, Rover, Chrono, audio and persistence. Audit each acceptance criterion as implemented, tested or remaining; do not count independent labs as integration.
