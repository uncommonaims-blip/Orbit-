import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("quantumCharges", 5);
  orbitContext.initializeBinding("quantumDrag", null);
  orbitContext.initializeBinding("quantumExchange", null);

  orbitContext.render.canvas.addEventListener("pointerdown", (e) => {
    if (
      orbitContext.orbital.horizonFlight ||
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
    )
      return;
    const q = orbitContext.input.point(e);
    if (orbitContext.render.cameraZoom >= 0.12) {
      const p = orbitContext.input.pick(q.x, q.y);
      if (p?.cubeInfection > 0) {
        orbitContext.input.invasionHold(e, p, q);
        return;
      }
    }
    if (
      orbitContext.session.engineeringMode &&
      orbitContext.render.cameraZoom >= 0.12
    ) {
      orbitContext.simulation.engineeringTap(q);
      return;
    }
    if (
      orbitContext.session.weaponMode === "quantum" &&
      orbitContext.render.cameraZoom >= 0.12
    ) {
      orbitContext.simulation.quantumBegin(e, q);
      return;
    }
    if (orbitContext.orbital.beaconArmed || orbitContext.session.pulseArmed) {
      orbitContext.input.gamePress(e, q);
      return;
    }
    if (e.pointerType !== "touch") {
      const p = orbitContext.input.pick(q.x, q.y);
      if (p?.beachhead && p.owner !== "player")
        orbitContext.input.invasionHold(e, p, q);
      else orbitContext.input.gamePress(e, q);
      return;
    }
    orbitContext.input.fingers.set(e.pointerId, orbitContext.input.rawPoint(e));
    orbitContext.render.canvas.setPointerCapture(e.pointerId);
    if (orbitContext.input.fingers.size >= 2) {
      orbitContext.input.blankPan = null;
      orbitContext.orbital.beaconFocus = null;
      if (!orbitContext.input.pinchBlocked) {
        const m = orbitContext.input.fingerMid();
        orbitContext.input.pinch = {
          distance: Math.max(1, orbitContext.input.fingerDistance()),
          zoom: orbitContext.render.cameraZoom,
          wx:
            (m.x - orbitContext.render.center.x - orbitContext.render.cameraX) /
            orbitContext.render.cameraZoom,
          wy:
            (m.y - orbitContext.render.center.y - orbitContext.render.cameraY) /
            orbitContext.render.cameraZoom,
        };
        orbitContext.input.pinchBlocked = true;
        orbitContext.input.touches.clear();
        orbitContext.input.deferredTaps.clear();
      }
      return;
    }
    if (orbitContext.input.pinchBlocked) return;
    const p = orbitContext.input.pick(q.x, q.y);
    if (
      !p &&
      !orbitContext.input.pendingResource &&
      !orbitContext.orbital.beaconArmed &&
      !orbitContext.session.pulseArmed
    ) {
      const r = orbitContext.input.rawPoint(e);
      orbitContext.input.blankPan = {
        id: e.pointerId,
        x: r.x,
        y: r.y,
        startX: r.x,
        startY: r.y,
        moved: false,
        started: performance.now(),
        kind: orbitContext.campaign.resources.some(
          (o) =>
            !o.target &&
            Math.hypot(o.x - q.x, o.y - q.y) <
              Math.max(18, o.size * orbitContext.render.scale + 8) /
                Math.min(1, orbitContext.render.cameraZoom),
        )
          ? "collect"
          : "pan",
      };
    }
    if (p?.beachhead && p.owner !== "player")
      orbitContext.input.invasionHold(e, p, q);
    else if (
      p?.owner === "player" &&
      orbitContext.session.weaponMode !== "atomic" &&
      !orbitContext.input.pendingResource &&
      !orbitContext.campaign.resources.some(
        (o) =>
          !o.target &&
          Math.hypot(o.x - q.x, o.y - q.y) <
            Math.max(32, o.size * 1.5 * orbitContext.render.scale + 16) /
              Math.min(1, orbitContext.render.cameraZoom),
      )
    )
      orbitContext.input.gamePress(e, q);
    else orbitContext.input.deferredTaps.set(e.pointerId, q);
  });

  orbitContext.render.canvas.addEventListener("pointermove", (e) => {
    if (orbitContext.input.quantumDrag?.id === e.pointerId) {
      const q = orbitContext.input.point(e);
      orbitContext.input.quantumDrag.x = q.x;
      orbitContext.input.quantumDrag.y = q.y;
      return;
    }
    if (orbitContext.input.fingers.has(e.pointerId))
      orbitContext.input.fingers.set(
        e.pointerId,
        orbitContext.input.rawPoint(e),
      );
    if (orbitContext.input.pinchBlocked) {
      if (orbitContext.input.pinch && orbitContext.input.fingers.size >= 2) {
        orbitContext.orbital.galaxyFlight = null;
        const m = orbitContext.input.fingerMid();
        orbitContext.render.cameraZoom = Math.max(
          0.009,
          Math.min(
            64,
            (orbitContext.input.pinch.zoom *
              orbitContext.input.fingerDistance()) /
              orbitContext.input.pinch.distance,
          ),
        );
        orbitContext.render.cameraX =
          m.x -
          orbitContext.render.center.x -
          orbitContext.input.pinch.wx * orbitContext.render.cameraZoom;
        orbitContext.render.cameraY =
          m.y -
          orbitContext.render.center.y -
          orbitContext.input.pinch.wy * orbitContext.render.cameraZoom;
        if (
          !orbitContext.orbital.beaconFocus &&
          orbitContext.render.cameraZoom > 3
        ) {
          const cube = orbitContext.orbital
            .beaconObjects()
            .find(
              (o) =>
                o.kind === "cube" &&
                Math.hypot(
                  o.x -
                    orbitContext.render.center.x -
                    orbitContext.input.pinch.wx,
                  o.y -
                    orbitContext.render.center.y -
                    orbitContext.input.pinch.wy,
                ) <
                  30 / Math.max(1, orbitContext.input.pinch.zoom),
            );
          if (cube) orbitContext.orbital.beaconFocus = cube.key;
        }
      }
      return;
    }
    if (orbitContext.session.ideationActive) return;
    if (orbitContext.input.blankPan?.id === e.pointerId) {
      const r = orbitContext.input.rawPoint(e),
        b = orbitContext.input.blankPan;
      if (!b.moved && Math.hypot(r.x - b.startX, r.y - b.startY) < 10) return;
      if (b.kind === "pan") {
        if (performance.now() - b.started < 300) return;
        b.moved = true;
        orbitContext.input.deferredTaps.delete(e.pointerId);
        orbitContext.orbital.galaxyFlight = null;
        orbitContext.orbital.beaconFocus = null;
        orbitContext.render.cameraX += r.x - b.x;
        orbitContext.render.cameraY += r.y - b.y;
        b.x = r.x;
        b.y = r.y;
        return;
      }
      b.moved = true;
      orbitContext.input.deferredTaps.delete(e.pointerId);
      orbitContext.simulation.selectSoleOwnedPlanet();
      if (orbitContext.session.selectedPlanet?.owner === "player") {
        const z = orbitContext.render.cameraZoom,
          x =
            orbitContext.render.center.x +
            (b.x - orbitContext.render.center.x - orbitContext.render.cameraX) /
              z,
          y =
            orbitContext.render.center.y +
            (b.y - orbitContext.render.center.y - orbitContext.render.cameraY) /
              z,
          q = orbitContext.input.point(e);
        let changed = false;
        for (const o of orbitContext.campaign.resources) {
          if (
            !o.target &&
            orbitContext.simulation.segmentDistance(o.x, o.y, x, y, q.x, q.y) <
              Math.max(18, o.size * orbitContext.render.scale + 8) /
                Math.min(1, z)
          ) {
            o.target = orbitContext.session.selectedPlanet;
            changed = true;
          }
        }
        if (changed) orbitContext.interface.showEquipment();
      }
      b.x = r.x;
      b.y = r.y;
      return;
    }
    const touch = orbitContext.input.touches.get(e.pointerId);
    if (!touch) return;
    const q = orbitContext.input.point(e);
    touch.x = q.x;
    touch.y = q.y;
    if (
      Math.hypot(q.x - touch.originX, q.y - touch.originY) *
        orbitContext.render.cameraZoom >
      12
    )
      touch.moved = true;
    if (
      !touch.drag &&
      touch.moved &&
      performance.now() - touch.start >= orbitContext.config.HOLD_MS
    ) {
      touch.drag = true;
      touch.fireClock = orbitContext.config.FIRE_INTERVAL;
    }
  });

  orbitContext.render.canvas.addEventListener("pointerup", (e) =>
    orbitContext.input.endPointer(e),
  );

  orbitContext.render.canvas.addEventListener("pointercancel", (e) =>
    orbitContext.input.endPointer(e, true),
  );

  orbitContext.render.canvas.addEventListener("lostpointercapture", (e) =>
    orbitContext.input.endPointer(e, true),
  );

  orbitContext.initializeBinding("engineeringMode", 0);
  orbitContext.initializeBinding("engineeringHost", null);
  orbitContext.initializeBinding("engineeringDonors", []);

  orbitContext.initializeBinding(
    "engineeringButton",
    document.createElement("button"),
  );

  orbitContext.interface.engineeringButton.textContent = "Engineering: off";

  document
    .getElementById("homeControl")
    .after(orbitContext.interface.engineeringButton);

  orbitContext.interface.engineeringButton.onclick = () => {
    if (
      orbitContext.session.engineeringMode === 2 &&
      orbitContext.session.engineeringHost &&
      orbitContext.session.engineeringDonors.length
    ) {
      const h = orbitContext.session.engineeringHost,
        ds = orbitContext.session.engineeringDonors.filter(
          (p) =>
            orbitContext.campaign.planets.includes(p) &&
            p.owner === "player" &&
            p !== h,
        );
      if (
        orbitContext.campaign.planets.includes(h) &&
        h.owner === "player" &&
        ds.length &&
        orbitContext.campaign.crystalState.energy >= 10
      ) {
        orbitContext.campaign.crystalState.energy -= 10;
        for (const p of ds) {
          for (const k of [
            "units",
            "production",
            "shield",
            "photons",
            "lasers",
            "driveFuel",
            "atomic",
          ])
            h[k] = (h[k] || 0) + (p[k] || 0);
          for (const q of orbitContext.campaign.planets)
            if (q.moonHost === p) orbitContext.simulation.releaseMoon(q);
          for (const o of orbitContext.campaign.resources)
            if (o.target === p) o.target = h;
          for (const o of orbitContext.campaign.ships)
            if (o.target === p) o.target = h;
          orbitContext.campaign.atomicProbes =
            orbitContext.campaign.atomicProbes.filter((o) => o.planet !== p);
          orbitContext.campaign.planets = orbitContext.campaign.planets.filter(
            (q) => q !== p,
          );
        }
        orbitContext.session.selectedPlanet = h;
        orbitContext.interface.updateHUD();
        orbitContext.interface.showEquipment();
      }
      orbitContext.simulation.engineeringReset();
      return;
    }
    orbitContext.session.engineeringMode =
      (orbitContext.session.engineeringMode + 1) % 3;
    orbitContext.session.engineeringHost = null;
    orbitContext.session.engineeringDonors = [];
    orbitContext.interface.engineeringButton.textContent = [
      "Engineering: off",
      "Fission · 10 energy",
      "Fusion · select host",
    ][orbitContext.session.engineeringMode];
  };
}
