import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("equip", document.getElementById("equipment"));
  orbitContext.initializeBinding(
    "equipStatus",
    document.getElementById("equipStatus"),
  );

  document.getElementById("galaxyControl").addEventListener("click", () => {
    if (orbitContext.orbital.warpRun || orbitContext.campaign.chronoRun) return;
    orbitContext.orbital.galaxyFlight = {
      start: performance.now(),
      z: orbitContext.render.cameraZoom,
      x: orbitContext.render.cameraX,
      y: orbitContext.render.cameraY,
      target: orbitContext.render.cameraZoom < 0.12 ? 1 : 0.06,
    };
  });

  document.getElementById("homeControl").onclick = () => {
    orbitContext.input.blankPan = null;
    orbitContext.simulation.engineeringReset();
    if (
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.horizonFlight
    )
      return;
    orbitContext.render.victoryScene = null;
    orbitContext.orbital.galaxyFlight = null;
    orbitContext.orbital.beaconFocus = null;
    orbitContext.orbital.beaconArmed = false;
    orbitContext.session.pulseArmed = false;
    orbitContext.input.quantumDrag = null;
    orbitContext.orbital.warpArmed = null;
    orbitContext.orbital.warpDestination = null;
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.input.fingers.clear();
    orbitContext.input.pinch = null;
    orbitContext.input.pinchBlocked = false;
    orbitContext.render.cameraZoom = 1;
    orbitContext.render.cameraX = 0;
    orbitContext.render.cameraY = 0;
    orbitContext.interface.setRadar(false);
    document.getElementById("beaconArm").textContent = "⌖ Beacon ∞";
    document.getElementById("gravityPulse").textContent =
      "◉ Gravity pulse · 1 crystal";
    document.getElementById("warp").textContent = "✧ Warp";
    if (
      !orbitContext.session.selectedPlanet ||
      orbitContext.session.selectedPlanet.owner !== "player" ||
      !orbitContext.campaign.planets.includes(
        orbitContext.session.selectedPlanet,
      )
    )
      orbitContext.session.selectedPlanet =
        orbitContext.campaign.planets.find(
          (q) =>
            q.owner === "player" &&
            (!q.systemId || q.systemId === orbitContext.campaign.systemNumber),
        ) ||
        orbitContext.campaign.planets.find((q) => q.owner === "player") ||
        null;
    orbitContext.interface.showEquipment();
  };

  for (const b of document.querySelectorAll("[data-weapon]"))
    b.addEventListener("click", () => {
      if (b.dataset.weapon === "shield") {
        orbitContext.interface.showEquipment();
        return;
      }
      orbitContext.session.weaponMode = b.dataset.weapon;
      orbitContext.interface.showEquipment();
    });

  orbitContext.initializeBinding("grip", document.getElementById("grip"));

  orbitContext.interface.grip.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    orbitContext.input.consoleDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: orbitContext.interface.equip.offsetLeft,
      top: orbitContext.interface.equip.offsetTop,
      active: false,
    };
    orbitContext.interface.grip.setPointerCapture(e.pointerId);
    orbitContext.input.consoleHold = setTimeout(() => {
      if (orbitContext.input.consoleDrag) {
        orbitContext.input.consoleDrag.active = true;
        orbitContext.interface.equip.classList.add("wobble");
      }
    }, 450);
  });

  orbitContext.interface.grip.addEventListener("pointermove", (e) => {
    if (
      !orbitContext.input.consoleDrag ||
      e.pointerId !== orbitContext.input.consoleDrag.id ||
      !orbitContext.input.consoleDrag.active
    )
      return;
    orbitContext.interface.equip.style.left = "0px";
    orbitContext.interface.equip.style.top =
      Math.max(
        0,
        Math.min(
          innerHeight - orbitContext.interface.equip.offsetHeight,
          orbitContext.input.consoleDrag.top +
            e.clientY -
            orbitContext.input.consoleDrag.y,
        ),
      ) + "px";
    orbitContext.interface.equip.style.bottom = "auto";
  });

  orbitContext.interface.grip.addEventListener(
    "pointerup",
    orbitContext.input.stopConsole,
  );

  orbitContext.interface.grip.addEventListener(
    "pointercancel",
    orbitContext.input.stopConsole,
  );

  try {
    const savedTop = localStorage.getItem("orbit-console-top");
    if (savedTop && /^\\d+(?:\\.\\d+)?px$/.test(savedTop)) {
      orbitContext.interface.equip.style.top =
        Math.max(
          0,
          Math.min(
            innerHeight - orbitContext.interface.equip.offsetHeight,
            parseFloat(savedTop),
          ),
        ) + "px";
      orbitContext.interface.equip.style.bottom = "auto";
    }
  } catch (e) {}
}
