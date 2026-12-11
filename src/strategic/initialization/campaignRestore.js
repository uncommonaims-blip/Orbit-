import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding(
    "commandMenu",
    document.getElementById("commandMenu"),
  );
  orbitContext.initializeBinding(
    "commandToggle",
    document.getElementById("commandToggle"),
  );

  orbitContext.interface.commandToggle.onclick = () => {
    const open = orbitContext.interface.commandMenu.classList.toggle("open");
    orbitContext.interface.commandToggle.setAttribute(
      "aria-expanded",
      String(open),
    );
  };

  orbitContext.interface.commandMenu.addEventListener("click", (e) => {
    if (e.target.closest("button")) {
      orbitContext.interface.commandMenu.classList.remove("open");
      orbitContext.interface.commandToggle.setAttribute(
        "aria-expanded",
        "false",
      );
    }
  });

  document
    .getElementById("warp")
    .addEventListener("click", orbitContext.orbital.startWarp);

  document
    .getElementById("chrono")
    .addEventListener("click", orbitContext.orbital.chronoStart);

  document
    .getElementById("restart")
    .addEventListener("click", orbitContext.orbital.nextSystem);

  orbitContext.initializeBinding(
    "skipSystemButton",
    document.createElement("button"),
  );

  orbitContext.interface.skipSystemButton.textContent = "✦ New System";

  orbitContext.interface.skipSystemButton.title =
    "Skip current star system without conquest credit";

  document
    .getElementById("homeControl")
    .after(orbitContext.interface.skipSystemButton);

  orbitContext.interface.skipSystemButton.onclick = () => {
    if (
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.warpRun ||
      orbitContext.orbital.horizonFlight ||
      orbitContext.terrestrial.surfacePlanet
    )
      return;
    if (!confirm("Leave this system and start a new one?")) return;
    orbitContext.persistence.repository.allowNewCampaign();
    orbitContext.simulation.engineeringReset();
    orbitContext.campaign.tacticalOrders.length = 0;
    orbitContext.session.paused = false;
    orbitContext.interface.pauseButton.textContent = "⏸ Pause";
    orbitContext.interface.pauseButton.setAttribute("aria-pressed", "false");
    orbitContext.campaign.systemNumber =
      orbitContext.orbital.galaxyStars.find(
        (st) =>
          !orbitContext.campaign.claimedStars.has(st.id) &&
          st.id !== orbitContext.campaign.systemNumber,
      )?.id || orbitContext.campaign.systemNumber;
    orbitContext.simulation.init();
  };

  addEventListener("resize", () => {
    orbitContext.interface.resize();
    orbitContext.orbital.position();
  });

  document.getElementById("gravityPulse").onclick = () => {
    orbitContext.session.pulseArmed = !orbitContext.session.pulseArmed;
    orbitContext.orbital.beaconArmed = false;
    document.getElementById("gravityPulse").textContent = orbitContext.session
      .pulseArmed
      ? "◉ Tap interception point"
      : "◉ Gravity pulse · 1 crystal";
    document.getElementById("mode").textContent = orbitContext.session
      .pulseArmed
      ? "Gravity pulse: tap ahead of comet"
      : "Hold to aim";
  };

  orbitContext.interface.resize();

  orbitContext.simulation.init();

  orbitContext.persistence.restoreOrbit();
}
