# Step 1 regression report

Date: December 11, 2026 (America/New_York).

Status: **Step 1 is incomplete and blocked by a physical Android failure.** The user reported a gray rectangle obscuring the art, permanently queued R-77 deployment, stuttering music and a black screen on hosted source `4eec6ce`. Automated passing results do not override this failure. Mobile startup corrections and additional constrained startup tests are under validation. Step 2 has not started.

## Tested versions and evidence

| Evidence | Revision | Result |
| --- | --- | --- |
| Starting draft PR [#86](https://github.com/uncommonaims-blip/Orbit-/pull/86) | `f8bd9b0759737592293f5e5aed64216c358016c9` | Original smoke CI passed; requested surface/combat/fleet/Chrono coverage was incomplete |
| Expanded source suite [run 39](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48727151996) | `4eec6ce5a3905a2f955d1e0272001f146d856cce` | PASS, desktop and Android-emulated profiles, 12 scenarios per profile |
| Pull request integration [run 40](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48727157531) | PR #87 merge candidate | PASS |
| Hosted preview [run 4](https://github.com/uncommonaims-blip/Orbit-Preview/actions/runs/48727548109) | `4eec6ce5a3905a2f955d1e0272001f146d856cce` | PASS, build, predeployment regressions, deployment and hosted verification |
| Current source suite [run 43](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48728223759) | `6aaead7ddfcae6bec673b8dcfc1f27991ec3b215` | PASS |
| Release soak [run 7](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48728223741) | `6aaead7ddfcae6bec673b8dcfc1f27991ec3b215` | In progress |
| Non-main production guard [run 483](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48727675142) | Development branch | PASS: validation, soak, build and deploy jobs all skipped; no production deployment |
| Negative preview gate [run 5](https://github.com/uncommonaims-blip/Orbit-Preview/actions/runs/48728640952) | Probe commit `687b247fc2aef3f61cddb9e1f3908d9d8ad67639` | PASS: intentional regression failure blocked Pages artifact upload, deployment and hosted verification; previous live SHA remained unchanged |

Hosted preview: https://uncommonaims-blip.github.io/Orbit-Preview/

Preview version: **Orbit v0.59.13, source `4eec6ce5a3905a2f955d1e0272001f146d856cce`**, identified by its hosted `build-sha.txt`. R-77 uses the `6.75-step1` cache key. The subsequent soak-driver/documentation commits do not change packaged application files or preview preparation scripts; this was checked with Git.

Production stayed at `8fb3fac5f67f600d848fdd7b08dd9c607b0710ed`. No Step 1 source branch was merged or deployed to production.

## Coverage

| Requirement | Assertions and execution |
| --- | --- |
| Campaign saving/restoration | Real five-second autosave, reload, exact planet IDs/owners/units/equipment, resistance flag, system number, quantum/Chrono charges, crystal stock and conquest count |
| Weapons and technology | All selectable weapon modes; real resource capture and inventory awards; laser damage and ammo cost; photon homing creation; atomic probe placement and cost; drive thrust/fuel use; boost, gravity, shield, quantum and Chrono resource awards |
| Technology activation | Actual quantum drag exchanges orbital slots and consumes a charge; gravity pulse consumes stock and creates a satellite; warp arms, transits, changes system and retains player ownership |
| Fleet deployment | Actual drag while paused queues an order; resume creates a player ship, spends exactly one unit and drains the queue |
| Camera/home | Galaxy animation, real CDP pinch and one-finger hold/pan input, zoom changes, home resetting zoom/pan/focus/armed warp state |
| Chrono | Button activation, charge consumption, real fixed-step rewind restoring population/time, supernova reversal and removal of game-over state |
| Orbit to surface | Real preloaded R-77 iframe remains hidden until requested; public deployment UI applies an exploration mission and pauses strategic simulation |
| Rover motion/combat | Real Rapier vehicle with six wheels; keyboard driving on desktop and real touch steering/fire input in Android emulation; real projectiles/raycast damage defeat a rival and destroy infestation colonies |
| Liberation | Production completion message reaches the parent, clears infection, grants resistance and establishes the expected enemy-world alliance |
| Strategic return | Repeated deployment/return, correct restoration of an existing pause, inactive rover suspension, strategic clock resumes |
| Audio continuity | Parent score playback/time advances; rover standalone playlist stays silent while embedded; at most two score decks overlap; inactive rover audio context suspends |
| Module failures | Graphics-loss handler preserves strategic state and allows explicit redeployment; actual injected initialization exception preserves strategic play and explicit retry succeeds |
| Save isolation | Local/session storage methods, properties, enumeration, deletion, clear, reload and embedded workshop realm; live preview clearing preserves same-origin production sentinels in a fresh test context |

Both profiles run pinned Playwright 1.56.1 / Chromium on Ubuntu 24.04 with SwiftShader. Desktop viewport is 1280×800; Android emulation uses 915×412, touch support and an Android user agent. The existing smoke checks also run. Traces and JSON reports are attached to Actions runs.

Combat uses a test-only adapter injected into the actual rover ES module. It arranges clear firing corridors but does not assign expected damage or liberation outcomes. No adapter is shipped in the preview. The production weapon, collision, HP and message handlers produce the asserted outcomes.

## Corrections

The Android report prompted additional startup corrections: the hidden preload layer is fully outside the tactical viewport and paint-contained; module readiness emits an immediate event instead of depending on a hidden iframe timer; atlas conversion yields between sprites and horizon row batches; initial terrain construction yields between chunks while preserving the world/physics initialization barrier. Queued deployment displays the last loading stage, and failure includes that stage. These changes are candidates until the new CI, Preview and physical checks pass. The new constrained test uses 4× CPU throttling, DPR 2 and a 60-second hidden readiness polling interval, then separately holds the actual rover model request to verify the real 90-second watchdog.

Rover initialization errors/unhandled rejections now report to mission command. Failed loading has a bounded 90-second timeout. Recovery unloads the failed iframe, clears queued deployment, preserves the strategic campaign and previous pause state, displays a retry notice and permits a fresh explicit deployment. This avoids repeated automatic reload loops and stale queued deployment. The iframe cache key changed so a new parent build requests the matching module.

Test failures were investigated rather than hidden: resource fixtures now reset campaign technology, warp fixtures reset saved neighboring systems, targets use a clear firing corridor, and queued fleet creation/cost are observed atomically at the resume event. A ship can legitimately collide before a later browser round trip, so survival after an arbitrary delay is not used as evidence of whether launch occurred.

The soak driver records normal round endings and requires the actual Retry/New System UI to restore play without reloading the application. Its full 30-minute wall clock continues across rounds. Runtime/console errors, failed transitions, failed retries or broken audio remain failures.

## Release safeguards

The source PR requires both regression profiles for the aggregate `validate` job. Proposed production Pages and Android release workflows require validation plus both 30-minute soak profiles. Production Pages jobs explicitly require `refs/heads/main`. The model compression workflow now has read-only repository permissions and uploads a review candidate; it no longer pushes generated changes. Its candidate workflow executed successfully, without modifying production.

The preview repository's strengthened workflow was merged through [preview PR #1](https://github.com/uncommonaims-blip/Orbit-Preview/pull/1). It validates the exact prepared build before publishing and verifies the hosted build afterward. The source changes remain isolated in [draft PR #87](https://github.com/uncommonaims-blip/Orbit-/pull/87), which incorporates the starting PR #86 changes.

GitHub initially reported **no branch protection rules or rulesets**. After the owner completed GitHub account verification, [main rule 87719745](https://github.com/uncommonaims-blip/Orbit-/settings/branch_protection_rules/87719745) was saved and verified active: required PR, GitHub Actions `validate`, up-to-date branches, conversation resolution, administrator enforcement, force pushes disabled and deletion disabled. API branch metadata independently reports `protected: true` and enforcement for everyone. The production `github-pages` environment permits only main, with administrator bypass disabled and saved. No protection was bypassed. Owner approval of a production release remains required.

## Limits and remaining human checks

- **Physical Android testing failed:** permanent rover queue, gray background obstruction, music stutter and eventual black screen. A corrected Preview and another hardware check are required. Touch/Android browser emulation does not certify phone GPU/browser behavior. Firefox and Safari were not exercised.
- Audio checks measure playback state, clocks and ownership; a human listening pass is still needed for subjective sound quality, loudness and gaps.
- The graphics regression injects the context-loss event; startup failure injection throws an actual module error. The separate cloud review browser had WebGL disabled and naturally exercised the hosted fallback: strategic controls continued working. That browser cannot certify rover rendering.
- Campaign persistence checks cover the existing save contract. In-flight ships, floating resources and current R-77 vehicle/mission state are not serialized by `saveOrbit`; no new save format, migration system or gameplay feature was introduced.
- No claim of exhaustive balance, terrain collision, every weapon/target interaction, screenshot equivalence or physical-device performance certification is made. Software-renderer FPS samples belong to the soak evidence and are not a phone benchmark.
- The APK release dependency guards and inclusion of `surface3d.js` were reviewed and parsed; an Android APK was not built, installed or released in this task.
- The production workflow safeguards remain proposed until the owner approves and merges the source PR. Account-level branch and deployment protections are active.

See [DEVELOPMENT.md](DEVELOPMENT.md) for reproduction, artifacts, preview isolation, release gates and rollback steps. Step 2 remains out of scope.
