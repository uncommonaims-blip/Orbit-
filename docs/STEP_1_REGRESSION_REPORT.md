# Stage 1 regression and release approval report

Date: December 11, 2026 (America/New_York).

**Validation verdict: PASS. Owner Android acceptance: PASS with accepted nonblocking defect #88. Owner release authorization: recorded.** The owner reported significantly improved loading speed and smooth gameplay on the latest Preview, accepted the backward tire animation during winch hoisting as nonblocking, assigned it to Stage 3, and instructed completion of the Stage 1 release approval process. The earlier physical Android startup blocker is closed by this acceptance.

Production release execution must use protected PR [#87](https://github.com/uncommonaims-blip/Orbit-/pull/87) and the required main Pages validation, soak, build and deployment jobs. Their final successful result and the release closeout review on that PR are the formal completion record. No guard may be skipped. Stage 2 has not started.

## Exact accepted version and evidence

The physical Android acceptance applies to [Orbit Preview](https://uncommonaims-blip.github.io/Orbit-Preview/?build=d598d04), **Orbit v0.59.13, source `d598d045a3cc903a64774b35c1d980433febbfd8`**, R-77 cache key `6.75-step1-mobile`. The hosted `build-sha.txt` was independently fetched again during release approval and matched this SHA. Preview repository main is `0654e434686325831fc2c66ea57e7628a694fcc1`.

The final source test revision is `ba69aa88becc6ef610958151a87251719e4bd3a0`. Its application files, assets, preview preparation scripts and workflows are identical to the accepted Preview and the `bb6a084` soak revision. Git comparisons confirmed that later changes only strengthen tests and documentation. This report update changes documentation only. The production rollback reference before release is `8fb3fac5f67f600d848fdd7b08dd9c607b0710ed`.

| Evidence | Exact revision | Verified result |
| --- | --- | --- |
| Final source suite [run 59](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48734765373) | `ba69aa88becc6ef610958151a87251719e4bd3a0` | PASS: desktop, mobile and aggregate `validate`; all gameplay scenarios, actual WebGL loss, portrait startup/rotation, constrained CPU, real loading watchdog and postfailure strategic resume |
| Accepted hosted Preview [run 6](https://github.com/uncommonaims-blip/Orbit-Preview/actions/runs/48732523947) | Source `d598d045a3cc903a64774b35c1d980433febbfd8` | PASS: prepared-build storage isolation, both full regression profiles, constrained startup/watchdog, build, deployment, hosted SHA, rover round trip, audio and production-save isolation |
| Required endurance [run 8](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48731485785) | `bb6a08438beeb1ac81a9743345c0d8d20d5a3be6`, identical packaged application | PASS: uninterrupted 30-minute desktop and mobile sessions, repeated surface transitions, strategic recovery, audio ownership and no unexpected runtime/console errors |
| Physical Android acceptance | Hosted source `d598d045a3cc903a64774b35c1d980433febbfd8` | Owner reports improved loading and smooth gameplay; only the accepted Stage 3 animation defect remains |
| Non-main production guard [run 483](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48727675142) | Development branch | PASS: every production validation/soak/build/deploy job skipped, with no production deployment |
| Negative Preview gate [run 5](https://github.com/uncommonaims-blip/Orbit-Preview/actions/runs/48728640952) | Isolated probe `687b247fc2aef3f61cddb9e1f3908d9d8ad67639` | PASS as a negative test: deliberate regression failure blocked artifact publication and deployment; previous live SHA stayed unchanged |

The final constrained mobile test used 4× CPU throttling, DPR 2, a 60-second hidden readiness polling interval, portrait startup and rotation to landscape. Its logged maximum parent heartbeat gap was **1126 ms**. This is a controlled responsiveness observation, not a claim of a physical-device frame rate or inaudible audio scheduling.

Each endurance profile ran for at least 1800 wall-clock seconds after real rover startup. The logs contain 30 periodic FPS observations per profile: mobile **26–56 FPS**, desktop **10–45 FPS**. These are parent HUD samples under Ubuntu/SwiftShader, including intervals when strategic simulation is paused for the rover; they are not rover GPU benchmarks or Android FPS certification. JSON artifacts contain the denser samples, timings and normal round-end/retry history.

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

## Corrections and failure evidence

The earlier accepted-candidate failure was real: physical Android on source `4eec6ce` showed a gray rectangle over the art, permanent deployment queue, music stutter and a black screen despite passing emulated tests. It blocked acceptance until the corrected deployment received the owner's hardware acceptance.

The correction moves the hidden preload layer fully outside the tactical viewport and contains its paint; emits readiness immediately instead of relying on a hidden iframe polling timer; yields between sprite conversions, horizon row batches and initial terrain chunks; preserves the world/physics initialization barrier; and displays the loading stage while a deployment is queued. Initialization errors and a real 90-second watchdog unload a failed module, clear pending deployment, preserve strategic state/current pause, and allow an explicit fresh deployment.

The graphics test now requests actual `WEBGL_lose_context` loss and asserts `isContextLost()` before recovery. Startup exception injection throws an actual module error. The stalled-download test holds the real rover model request, requires at least 89 seconds before watchdog recovery, verifies that frame unloading aborts that exact request, preserves an existing pause, and then requires the strategic clock to advance after resume. A possible `Failed to fetch` page error is accepted only for the deliberately aborted request's module and watchdog time window; other runtime errors still fail. This distinction fixed a false failure in runs 55/57 without suppressing unrelated errors.

Startup checks retain JSON, loading-stage information, trace and failure screenshot/HTML. Other regression scenarios retain traces, JSON and failure evidence. Artifacts are retained for 14 days. Fleet creation/cost are observed atomically on resume because a legitimately launched ship can collide before a later browser round trip. Combat fixtures arrange a clear corridor but leave production projectile, collision, damage and liberation code responsible for outcomes. No test adapter ships in the build.

The soak uses actual Retry/New System controls after normal loss/supernova endings without reloading the app. Its full 30-minute clock continues across rounds. Runtime failures, broken transitions, failed retries and lost audio ownership remain failures.

## Release safeguards and approval

- Main requires a PR, GitHub Actions `validate`, an up-to-date branch and resolved conversations. The protection applies to administrators, prohibits force pushes and prohibits deletion. Rule [87719745](https://github.com/uncommonaims-blip/Orbit-/settings/branch_protection_rules/87719745) and the selected `validate` source were rechecked during approval. The GitHub branch API also reports `protected: true`, enforcement for everyone and Actions app ID 15368.
- The production `github-pages` environment allows one branch, `main`, and zero tags. Administrator bypass is disabled. These saved settings were rechecked before release; no protection was changed or bypassed.
- The aggregate `validate` job requires both regression profiles. Main Pages packaging/deployment additionally requires both reusable 30-minute soak jobs. Production jobs reject non-main refs. The protected main merge will run these gates again before publishing.
- Android packaging requires the same validation and soak. Its trigger remains manual or version-tag only; this approval creates no tag and releases no APK. `surface3d.js` is included in its bundle.
- Model compression uses read-only repository permissions and uploads a candidate artifact for review; it cannot push generated content to production. Its candidate [run](https://github.com/uncommonaims-blip/Orbit-/actions/runs/48726892582) passed.
- Preview workflow improvements were merged through [PR #1](https://github.com/uncommonaims-blip/Orbit-Preview/pull/1) and [PR #2](https://github.com/uncommonaims-blip/Orbit-Preview/pull/2). Publishing requires tests on the isolated prepared build and hosted verification afterward. Local/session storage is prefixed `orbit-preview:` in every deployed HTML and embedded workshop realm. Production HTML is not rewritten.
- The owner instruction of December 11 supplies release authorization after the verified Preview and stability results. The accepted exception is only issue #88. Approval does not authorize bypassing a red/missing required check, introducing a gameplay feature, or beginning Stage 2.

## Accepted defect and limits

[Issue #88: R-77 tires appear to rotate backward during winch hoist](https://github.com/uncommonaims-blip/Orbit-/issues/88) is a **nonblocking visual defect assigned to Stage 3: Stability**, explicitly accepted by the owner. Its correction is deferred; no tire or hoist behavior is changed in Stage 1.

Physical acceptance is the owner's Android report, not an instrumented device benchmark; the browser name was not provided. Desktop and Android-emulated tests use pinned Playwright 1.56.1/Chromium on Ubuntu 24.04 with SwiftShader. Firefox, Safari and installed Android APKs were not certified. Audio automation checks playback, clocks and ownership; it does not certify subjective loudness or every audible transition.

Campaign persistence covers the existing save contract. In-flight ships, floating resources and current R-77 vehicle/mission state are not serialized by `saveOrbit`; no new save format or migration system was introduced. Terrain, balance, every weapon interaction and screenshot equivalence are not exhaustively certified. These are explicit limits rather than hidden test skips.

## Stage 1 assessment

The requested regression infrastructure, corrected startup/recovery behavior, source and hosted tests, 30-minute stability checks, physical Android acceptance, save isolation, safeguards and owner release authorization have passed. The accepted Stage 3 visual issue does not block Stage 1. Formal release closeout requires the protected merge and successful main Pages gate/deployment result recorded on PR #87. On that closeout, Stage 1 is complete and the project is ready for Stage 2; Stage 2 must not begin in this work session.

See [DEVELOPMENT.md](DEVELOPMENT.md) for reproduction, artifacts, release gates and rollback. Preserve the prior production SHA and revert through a tested PR if rollback is needed.
