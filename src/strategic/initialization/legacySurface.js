import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("surfacePlanet", null);
  orbitContext.initializeBinding("surfaceArrival", 0);
  orbitContext.initializeBinding("surfaceMining", 0);
  orbitContext.initializeBinding("rover", null);
  orbitContext.initializeBinding("roverInput", { x: 0, y: 0 });
  orbitContext.initializeBinding("roverLast", 0);

  orbitContext.initializeBinding(
    "surfaceView",
    document.getElementById("surfaceView"),
  );
  orbitContext.initializeBinding(
    "surfaceCanvas",
    document.getElementById("surfaceCanvas"),
  );
  orbitContext.initializeBinding(
    "surfaceCtx",
    orbitContext.terrestrial.surfaceCanvas.getContext("2d"),
  );

  orbitContext.initializeBinding("surfaceFlight", null);

  document.getElementById("surfaceExit").onclick =
    orbitContext.terrestrial.exitSurface;

  document.getElementById("testInvasion").onclick = () => {
    if (
      !orbitContext.interface.crystalAvailable() ||
      orbitContext.terrestrial.surfacePlanet
    ) {
      alert("Return to active orbital gameplay first.");
      return;
    }
    const p = orbitContext.campaign.planets.find((q) => q.owner === "enemy");
    if (!p) {
      alert("No rival planets remain. Start a new system to test invasion.");
      return;
    }
    p.beachhead = Math.max(3, p.beachhead || 0);
    if (
      document.getElementById("commandToggle").getAttribute("aria-expanded") ===
      "true"
    )
      document.getElementById("commandToggle").click();
    orbitContext.terrestrial.enterSurface(p);
  };

  orbitContext.initializeBinding(
    "stick",
    document.getElementById("roverStick"),
  );
  orbitContext.initializeBinding("knob", document.getElementById("roverKnob"));

  orbitContext.initializeBinding("stickId", null);
  orbitContext.initializeBinding("gunId", null);
  orbitContext.initializeBinding("gunInput", { x: 0, y: 0 });
  orbitContext.initializeBinding("gunOrigin", { x: 0, y: 0 });

  orbitContext.initializeBinding(
    "gunStick",
    document.getElementById("gunStick"),
  );
  orbitContext.initializeBinding("gunKnob", document.getElementById("gunKnob"));

  orbitContext.initializeBinding("surfaceAudio", null);
  orbitContext.initializeBinding("engineOsc", null);
  orbitContext.initializeBinding("engineGain", null);

  orbitContext.terrestrial.surfaceView.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (e.clientX >= innerWidth / 2) {
      if (orbitContext.input.gunId !== null) return;
      orbitContext.input.gunId = e.pointerId;
      orbitContext.input.gunOrigin = { x: e.clientX, y: e.clientY };
      orbitContext.terrestrial.gunStick.style.left = e.clientX - 56 + "px";
      orbitContext.terrestrial.gunStick.style.top = e.clientY - 56 + "px";
      orbitContext.terrestrial.gunStick.style.display = "block";
      orbitContext.terrestrial.surfaceView.setPointerCapture(e.pointerId);
      orbitContext.audio.surfaceSound("engine");
      orbitContext.input.aimGun(e);
      return;
    }
    if (orbitContext.input.stickId !== null) return;
    orbitContext.input.stickId = e.pointerId;
    orbitContext.terrestrial.stick.style.display = "block";
    orbitContext.terrestrial.stick.style.left = e.clientX - 56 + "px";
    orbitContext.terrestrial.stick.style.top = e.clientY - 56 + "px";
    orbitContext.terrestrial.stick.style.bottom = "auto";
    orbitContext.terrestrial.surfaceView.setPointerCapture(e.pointerId);
    orbitContext.audio.surfaceSound("engine");
    orbitContext.input.steer(e);
  });

  orbitContext.terrestrial.surfaceView.addEventListener("pointermove", (e) => {
    if (e.pointerId === orbitContext.input.stickId) orbitContext.input.steer(e);
    if (e.pointerId === orbitContext.input.gunId) orbitContext.input.aimGun(e);
  });

  orbitContext.terrestrial.surfaceView.addEventListener(
    "pointerup",
    orbitContext.terrestrial.releaseSurface,
  );

  orbitContext.terrestrial.surfaceView.addEventListener(
    "pointercancel",
    orbitContext.terrestrial.releaseSurface,
  );

  orbitContext.terrestrial.surfaceView.addEventListener(
    "lostpointercapture",
    orbitContext.terrestrial.releaseSurface,
  );

  document.getElementById("surfaceMine").onclick = () => {
    if (
      !orbitContext.terrestrial.rover ||
      orbitContext.terrestrial.rover.invasion ||
      (orbitContext.terrestrial.rover.normal
        ? Math.acos(
            Math.max(-1, Math.min(1, orbitContext.terrestrial.rover.normal.y)),
          ) * 260
        : Math.hypot(
            orbitContext.terrestrial.rover.x,
            orbitContext.terrestrial.rover.y,
          )) > 85
    )
      return;
    const full = orbitContext.terrestrial.rover.cargo.length >= 8;
    const done = orbitContext.terrestrial.roverDeposits(
      orbitContext.terrestrial.surfacePlanet,
    );
    for (const i of orbitContext.terrestrial.rover.cargo)
      if (!done.includes(i)) {
        done.push(i);
        orbitContext.campaign.crystalState.stock++;
      }
    orbitContext.terrestrial.rover.cargo = [];
    if (full) {
      orbitContext.campaign.conquestMilestones = Math.min(
        10,
        orbitContext.campaign.conquestMilestones + 1,
      );
      orbitContext.campaign.dramatic = {
        at: orbitContext.campaign.elapsed,
        level: orbitContext.campaign.conquestMilestones,
      };
      orbitContext.audio.surfaceSound("crystal");
    }
  };
}
