# Strategic playability pass (v0.59.14-stage3.2)

The player should not have to memorize the interface to discover gameplay. This increment keeps the existing strategic simulation, campaign, controls and assets, and changes only how actions are presented.

- A labeled, responsive quick-action dock exposes Home, Pause/Play, Speed, Chrono, Views, Explore, Tools, Resources, Radar and Help. Layout changes from a single row to two rows on narrow screens; primary buttons have at least 44 CSS pixels of height.
- The current selection and actionable next-step hint are visible without opening a panel. The selected equipment name appears directly on the Tools button.
- Views & travel provides the existing tactical, hybrid, observation, galaxy and travel controls. The alternate-view return control remains available.
- Explore invokes the existing selected-planet R-77 deployment, rather than inventing a separate spacecraft or campaign. It is unavailable without a valid selected planet.
- Resource engineering and collection are grouped under Resources. Help contains the existing replayable tutorial, preferences and settings. Diagnostics are separated from gameplay.
- Panel switching is direct even while another panel is open; Home, entering alternate views, and tool selection dismiss the panel.
- This pass does not finish Stage 3's navigation, station, or shared simulation integrations. It is a playable-interface increment on the Stage 3 preview branch.

Validation: inline JavaScript and regression test syntax checked; isolated UI routing, state preservation, action guard, tab switching and contextual hints passed. Desktop and mobile hosted regression tests include touch-target size, portrait/landscape bounds, discoverability, and direct R-77 launch using the actual mission path. Full browser/mobile device validation remains required before production integration.
