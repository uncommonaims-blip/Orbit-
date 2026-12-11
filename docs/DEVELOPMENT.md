# Orbit development and release discipline

Step 1 adds verification and failure recovery. Architectural consolidation has not started.

## Work in an isolated branch

Create a `draft/...` branch and a draft pull request. Never push directly to production `main`, force-push a protected branch, or treat a downloadable Actions artifact as a hosted preview. The owner must approve a production release after reviewing the exact source SHA, preview results and limitations.

## Run the regression suite

Use Node 22 and Python 3. From the repository root:

```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install --with-deps chromium
node scripts/validate.mjs
node --input-type=module --check < surface3d.js
python3 -m http.server 8765
```

With the server running, use another terminal:

```sh
node tests/smoke.cjs
ORBIT_PROFILE=desktop node tests/regression.cjs
ORBIT_PROFILE=mobile node tests/regression.cjs
node tests/startup.cjs
```

`ORBIT_CHROMIUM` optionally selects an installed Chromium executable. `ORBIT_BASE_URL` defaults to `http://127.0.0.1:8765/`. The mobile profile uses an Android user agent, a touch-enabled landscape viewport and actual CDP touch events for pinch, rover steering and fire. It is emulation, not a physical phone certification. `startup.cjs` additionally uses 4× CPU throttling, DPR 2, a throttled hidden readiness timer and a held model request; the actual 90-second loading timeout must recover strategic play. The test covers portrait startup and rotation to landscape, records loading stages and the maximum parent heartbeat gap, and retains trace/JSON plus screenshot/HTML on failure. A cancelled download is classified as an injected fault only for the held model request, its module and the actual watchdog time window; unrelated errors fail.

The rover is the existing production ES module. The test runner injects `tests/rover-adapter.js` into the browser response to expose observations and deterministic scene fixtures. The build does not ship this adapter. Combat fixtures place real targets in a clear firing corridor; the existing weapon, projectile, raycast, damage and mission-result code performs the combat. Movement is tested independently against actual Rapier physics and terrain. Graphics recovery requests actual loss through `WEBGL_lose_context` and requires `isContextLost()` before the parent recovers and a fresh deployment succeeds.

Every scenario asserts an observable result. Fixture setup never sets the expected damage, final liberation state or parent alliance result. A fleet assertion observes the resume event synchronously and requires both ship creation and the unit cost; a ship's later collision is a separate gameplay outcome.

Results are saved under `test-results/<profile>/report.json`, with a Playwright trace and a failure screenshot/DOM when applicable. Actions retains the regression artifacts for 14 days. Review failed assertions and their traces, correct the cause, and rerun. Do not skip assertions or change expected outcomes just to obtain a green check.

## Verify the preview build

```sh
node scripts/prepare-preview.mjs
node tests/storage-isolation.cjs
python3 -m http.server 8765 --directory _site
```

Run the smoke and both regression profiles against that server. The preview builder injects a namespace into every deployed HTML document and same-origin `srcdoc` workshop. Local/session storage method calls, property access, enumeration, removal and clearing affect only keys beginning with `orbit-preview:`. Production HTML is not rewritten. Preview and production share a Pages origin, so different URL paths alone do not isolate saves.

`Orbit-Preview/.github/workflows/preview.yml` resolves an immutable Orbit source SHA, prepares the isolated build, requires storage isolation plus the complete desktop/mobile regressions, and then deploys. The postdeployment job checks `build-sha.txt`, performs a live rover round trip, checks score playback and verifies that preview clearing preserves a production storage sentinel in a fresh browser context. It never opens the production game or real user saves.

Dispatch preview with the exact reviewed source SHA. An input branch is resolved once at checkout and the resolved SHA is recorded. A failed predeployment job blocks publishing. A failed hosted verification means the preview is not accepted even if deployment itself succeeded.

## Run the release soak

With an isolated preview server running:

```sh
ORBIT_PROFILE=desktop ORBIT_SOAK_SECONDS=1800 node tests/soak.cjs
ORBIT_PROFILE=mobile ORBIT_SOAK_SECONDS=1800 node tests/soak.cjs
```

Each profile requires at least 30 wall-clock minutes. It alternates strategic and rover sessions, checks that the campaign remains playable, checks audio playback, records FPS/status samples and rejects uncaught runtime or console errors. Normal round endings are recorded and the real Retry/New system control must restore a playable round without reloading the application; the 30-minute wall clock continues. JSON evidence is written under `test-results/soak/`. It records performance; it does not establish a physical-device FPS target.

## Release safeguards

- `validate` succeeds only when both regression profiles pass; a cancelled, failed or missing profile blocks it.
- The proposed Pages workflow accepts production deployment jobs only on `refs/heads/main`, and requires both reusable validation and the 30-minute soak before packaging/deployment.
- The proposed Android release workflow requires the same validation and soak. Its web bundle includes `surface3d.js`. APK packaging/device installation is a separate check; no APK was released by this Step 1 work.
- Model compression has read-only repository permissions and uploads a review candidate. It cannot commit or push a generated model into production.
- GitHub protection must require a pull request, GitHub Actions `validate`, an up-to-date branch, resolved conversations, no administrator bypass, no force pushes and no branch deletion. Owner approval is a release policy; no second reviewer is assumed for this sole-owner repository.

These workflow changes remain proposed until their source pull request is approved and merged. The preview repository's validated deployment workflow is independent of that production merge. Main branch protection was saved and independently verified active on December 11, 2026, with all the controls above. The production Pages environment is restricted to main and administrator bypass is disabled.

## Roll back

Retain the previous production SHA. Revert the offending merge through an isolated branch and PR, run both regression profiles and the release soak, verify the hosted preview and save compatibility, and obtain owner approval before merging. Do not reset or force-push production history. Existing saves must be preserved.
