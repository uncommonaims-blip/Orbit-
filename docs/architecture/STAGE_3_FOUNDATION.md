# Stage 3 Phase A.1 — Shared numerical foundation

Candidate: Spacetime Laboratory **v0.1.4** (game candidate remains v0.59.14-stage3.1). This is an incremental implementation, not a claim of unified campaign completion. The camera correction at `438286495145efd9de991db5e5d346e5b3e8ae06` passed the [hosted Preview workflow](https://github.com/uncommonaims-blip/Orbit-Preview/actions/runs/49972869632).

## Implemented

- `assets/universe/physics.mjs`: renderer-independent pairwise Newtonian acceleration, velocity-Verlet, barycenter, energy, 3D test-particle motion, swept physical-radius collisions, earliest-impact selection and batch mass/momentum accretion.
- `assets/universe/contracts.mjs`: canonical system/kind/local entity identity (typed and unambiguous), ephemeral original-reference indexing with duplicate rejection, and a fixed-step clock with pause/rate, bounded backlog, explicit discarded-demand diagnostics and snapshot/restore.
- `assets/Spacetime_lab.html`: actively consumes these modules. Existing solar, galaxy and black-hole calibration presets retained; binary stars and inclined/eccentric orbits added. Physical sizes are independent of mesh size/elevation. The clock owns lab simulation time, with frame time and requested rate as inputs. Added a return link, lab version and dropped-time diagnostic.
- Independent numerical/contract tests and a real browser lab test added to existing validation paths without removing previous assertions.

## Units and limitations

This is classical gravitation in scaled simulation units (`G=65` for the lab), not a relativistic solver. Softening is configurable, disabled by default. Numerical accuracy depends on step size and close encounters. Exact coincident pairs with no softening are guarded against division by zero. Major-body collisions/mergers and full debris backreaction are not implemented; debris follows the major field and transfers mass/momentum only at capture. Thus total energy of the major bodies alone is not conserved across accretion. Swept collision is a straight-segment substep approximation, not exact curved-path contact. The galaxy/black-hole presets remain illustrative. Requested time exceeding available substeps is not counted as simulated time; the diagnostic is cumulative. Rebuilding a calibration preset explicitly clears time debt.

## Integration contract and next increment

Stage 2 [PR #89](https://github.com/uncommonaims-blip/Orbit-/pull/89) already owns explicit campaign, lifecycle, module communication and v1 persistence contracts. It is not merged. No new campaign store, save key, or main-game simulation loop is created here. The shared physics and clock are isolated in deployable assets so the lab can validate them without requiring or replacing the pending Stage 2 extraction. The Stage 2 packager supports .mjs local imports and copies assets; reconcile and re-test it against current main before migrating the strategic engine.

Next: integrate into the Stage 2 campaign owner using a migration adapter that converts legacy planet identity and coordinates without replacing valid existing saves. Preserve legacy mission ID messages during migration. Adopt a single simulation scheduler, project authoritative 3D coordinates into the familiar strategic map, and then connect the universal reference-frame controller and persistent Orbiter navigation. Do not run old orbital animation and the new physics concurrently as separate authorities.

## Validation evidence

- Local Node numerical/contract suite: 10 passing tests. Includes equal-mass inclined binary over four periods; eccentric orbit refinement; three-star momentum/energy; render/physics independence; swept collision mass and momentum; capture toggle and massless debris; softened coincident bodies; typed stable IDs/reference indexing; deterministic clock/pacing/restore; bounded backlog and failed-step behavior.
- Local source syntax checks: physics, contracts, lab inline module, regression test and validation script.
- Existing CI/hosted regression and physical Android performance acceptance for this increment are pending; no production merge asserted.
