# Orbit consolidation: release discipline
Production is main / GitHub Pages. Changes belong on draft branches and draft PRs. No feature expansion until stability gates are met.
Before merging: validation workflow green; playable preview tested on Android and desktop; record build SHA, device, results and known defects; explicit owner approval. Never call an artifact a hosted preview.
Regression checklist: cold/warm startup, artwork/audio, fleet launch, all weapon/tech selections, pause/chrono, pinch/pan, save/reload, rover deployment, driving/combat, liberation, return to orbit, single soundtrack, repeated transitions, 30-minute session without critical errors. Record timings and FPS. Any critical failure blocks release.
Rollback: revert the offending merge on main and verify Pages deployment and save compatibility. Preserve prior release SHA.
Roadmap: 1 discipline; 2 architecture; 3 stability; 4 performance; 5 interface (contextual radial commands); 6 strategic loop; 7 surface loop; 8 integration; 9 audiovisual cohesion; 10 emotional engagement; 11 originality; 12 commercial readiness.
