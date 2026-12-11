import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.input.aimGun = function aimGun(e) {
    const x = (e.clientX - orbitContext.input.gunOrigin.x) / 42,
      y = (e.clientY - orbitContext.input.gunOrigin.y) / 42,
      m = Math.max(1, Math.hypot(x, y));
    orbitContext.input.gunInput = { x: x / m, y: y / m };
    orbitContext.terrestrial.gunKnob.style.transform =
      "translate(" +
      orbitContext.input.gunInput.x * 35 +
      "px," +
      orbitContext.input.gunInput.y * 35 +
      "px)";
  };

  orbitContext.input.stopGun = function stopGun() {
    orbitContext.input.gunId = null;
    orbitContext.input.gunInput = { x: 0, y: 0 };
    orbitContext.terrestrial.gunStick.style.display = "none";
    orbitContext.terrestrial.gunKnob.style.transform = "";
  };

  orbitContext.input.steer = function steer(e) {
    const r = orbitContext.terrestrial.stick.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / 42,
      y = (e.clientY - r.top - r.height / 2) / 42,
      m = Math.max(1, Math.hypot(x, y));
    orbitContext.input.roverInput = { x: x / m, y: y / m };
    orbitContext.terrestrial.knob.style.transform =
      "translate(" +
      orbitContext.input.roverInput.x * 35 +
      "px," +
      orbitContext.input.roverInput.y * 35 +
      "px)";
  };

  orbitContext.input.stopSteer = function stopSteer() {
    orbitContext.input.stickId = null;
    orbitContext.input.roverInput = { x: 0, y: 0 };
    orbitContext.terrestrial.knob.style.transform = "";
    orbitContext.terrestrial.stick.style.display = "none";
    if (orbitContext.audio.engineGain)
      orbitContext.audio.engineGain.gain.value = 0;
  };

  orbitContext.input.rawPoint = function rawPoint(e) {
    const r = orbitContext.render.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  orbitContext.input.point = function point(e) {
    const q = orbitContext.input.rawPoint(e);
    return {
      x:
        orbitContext.render.center.x +
        (q.x - orbitContext.render.center.x - orbitContext.render.cameraX) /
          orbitContext.render.cameraZoom,
      y:
        orbitContext.render.center.y +
        (q.y - orbitContext.render.center.y - orbitContext.render.cameraY) /
          orbitContext.render.cameraZoom,
    };
  };

  orbitContext.input.fingerMid = function fingerMid() {
    const [a, b] = orbitContext.input.fingers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  orbitContext.input.fingerDistance = function fingerDistance() {
    const [a, b] = orbitContext.input.fingers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  orbitContext.input.pick = function pick(x, y) {
    return orbitContext.campaign.planets
      .filter(
        (p) =>
          Math.hypot(x - p.x, y - p.y) <
          Math.max(
            orbitContext.simulation.radius(p) + 13,
            22 / Math.max(0.12, orbitContext.render.cameraZoom),
          ),
      )
      .sort(
        (a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y),
      )[0];
  };

  orbitContext.input.invasionHold = function invasionHold(e, p, q) {
    orbitContext.input.touches.set(e.pointerId, {
      from: p,
      x: q.x,
      y: q.y,
      originX: q.x,
      originY: q.y,
      moved: false,
      start: performance.now(),
      drag: false,
      fireClock: 0,
      mode: "invasion-entry",
    });
    if (e.buttons) orbitContext.render.canvas.setPointerCapture(e.pointerId);
  };

  orbitContext.input.legacyLocalNavigate = function legacyLocalNavigate(st) {
    if (
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.horizonFlight ||
      orbitContext.terrestrial.surfacePlanet
    )
      return;
    const dest = orbitContext.orbital.starPoint(st);
    if (
      Math.hypot(
        dest.x - orbitContext.render.center.x,
        dest.y - orbitContext.render.center.y,
      ) >
      Math.max(orbitContext.render.width, orbitContext.render.height) * 3
    )
      return;
    const ns = orbitContext.orbital.neighborPlanets(st).map((n) => ({ ...n })),
      z = orbitContext.render.cameraZoom,
      x =
        orbitContext.render.cameraX +
        (dest.x - orbitContext.render.center.x) * z,
      y =
        orbitContext.render.cameraY +
        (dest.y - orbitContext.render.center.y) * z;
    orbitContext.orbital.saveLivingSystem();
    orbitContext.campaign.systemNumber = st.id;
    orbitContext.simulation.init();
    const defaults = orbitContext.campaign.planets;
    orbitContext.campaign.planets = ns.map((n, i) => ({
      ...defaults[i % defaults.length],
      ...n,
      id: n.id ?? i,
      moonHost: null,
      freeOrbit: false,
      perturbX: 0,
      perturbY: 0,
      perturbVX: 0,
      perturbVY: 0,
      dx: 0,
      dy: 0,
    }));
    if (!orbitContext.campaign.planets.some((p) => p.owner === "player")) {
      const neutral = orbitContext.campaign.planets.find(
        (p) => p.owner === "neutral",
      );
      if (neutral) {
        neutral.owner = "player";
        neutral.units = Math.max(12, neutral.units);
      }
    }
    orbitContext.audio.scoreOwners = new Map(
      orbitContext.campaign.planets.map((p) => [p.id, p.owner]),
    );
    orbitContext.session.selectedPlanet =
      orbitContext.campaign.planets.find((p) => p.owner === "player") || null;
    orbitContext.orbital.position();
    orbitContext.render.cameraZoom = z;
    orbitContext.render.cameraX = x;
    orbitContext.render.cameraY = y;
    orbitContext.orbital.galaxyFlight = {
      start: performance.now(),
      z,
      x,
      y,
      target: Math.max(0.65, z),
    };
    orbitContext.campaign.chronoHistory = [];
    orbitContext.orbital.chronoRecord();
    orbitContext.interface.updateHUD();
    orbitContext.interface.showEquipment();
  };

  orbitContext.input.gamePress = function gamePress(e, q) {
    if (orbitContext.simulation.engineeringTap(q)) return;
    if (orbitContext.session.pulseArmed) {
      if (orbitContext.render.cameraZoom >= 0.12)
        orbitContext.simulation.launchPulse(q);
      return;
    }
    if (orbitContext.orbital.beaconArmed) {
      const o = orbitContext.orbital
        .beaconObjects()
        .sort(
          (a, b) =>
            Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y),
        )[0];
      if (
        o &&
        Math.hypot(o.x - q.x, o.y - q.y) * orbitContext.render.cameraZoom < 30
      ) {
        orbitContext.orbital.launchBeacon(o);
        orbitContext.orbital.beaconArmed = false;
        document.getElementById("beaconArm").textContent = "⌖ Beacon ∞";
      }
      return;
    }
    const cube = orbitContext.orbital
      .beaconObjects()
      .find(
        (o) =>
          o.kind === "cube" &&
          Math.hypot(o.x - q.x, o.y - q.y) * orbitContext.render.cameraZoom <
            20,
      );
    if (cube && orbitContext.render.cameraZoom >= 0.12) {
      orbitContext.orbital.beaconFocus = cube.key;
      return;
    }
    orbitContext.orbital.beaconFocus = null;
    if (orbitContext.render.cameraZoom < 0.12) {
      const raw = orbitContext.input.rawPoint(e),
        h = orbitContext.render.galaxyProjection();
      if (Math.hypot(raw.x - h.x, raw.y - h.y) < 10) {
        if (orbitContext.orbital.warpArmed) orbitContext.orbital.crossHorizon();
        else {
          const w = document.getElementById("warp");
          w.textContent = "✧ Activate Warp";
          w.animate?.([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], {
            duration: 650,
            iterations: 2,
          });
        }
        return;
      }
      const st = orbitContext.orbital.galaxyStars
        .filter((s) => s.id !== orbitContext.campaign.systemNumber)
        .map((s) => ({ s, p: orbitContext.render.galaxyMapPoint(s) }))
        .sort(
          (a, b) =>
            Math.hypot(a.p.x - raw.x, a.p.y - raw.y) -
            Math.hypot(b.p.x - raw.x, b.p.y - raw.y),
        )[0];
      if (st && Math.hypot(st.p.x - raw.x, st.p.y - raw.y) < 18) {
        orbitContext.orbital.warpDestination = st.s;
        if (orbitContext.orbital.warpArmed) {
          orbitContext.orbital.launchWarp(st.s);
        } else {
          const p = orbitContext.orbital.starPoint(st.s);
          orbitContext.orbital.galaxyFlight = null;
          orbitContext.render.cameraZoom = 0.22;
          orbitContext.render.cameraX =
            -(p.x - orbitContext.render.center.x) *
            orbitContext.render.cameraZoom;
          orbitContext.render.cameraY =
            -(p.y - orbitContext.render.center.y) *
            orbitContext.render.cameraZoom;
          if (!orbitContext.orbital.starNeighbors.some((n) => n.id === st.s.id))
            orbitContext.orbital.starNeighbors.push(st.s);
        }
      }
      return;
    }
    {
      const s = orbitContext.orbital.starNeighbors.find((s) => {
        const p = orbitContext.orbital.starPoint(s);
        return (
          Math.hypot(p.x - q.x, p.y - q.y) * orbitContext.render.cameraZoom < 26
        );
      });
      if (s) {
        orbitContext.orbital.warpDestination = s;
        if (orbitContext.orbital.warpArmed) orbitContext.orbital.launchWarp(s);
        else {
          const p = orbitContext.orbital.starPoint(s);
          orbitContext.render.cameraX =
            -(p.x - orbitContext.render.center.x) *
            orbitContext.render.cameraZoom;
          orbitContext.render.cameraY =
            -(p.y - orbitContext.render.center.y) *
            orbitContext.render.cameraZoom;
        }
        return;
      }
    }
    if (orbitContext.simulation.claimResource(q.x, q.y)) return;
    const local = orbitContext.orbital.starNeighbors.find((st) => {
      const sp = orbitContext.orbital.starPoint(st);
      if (
        Math.hypot(
          sp.x - orbitContext.render.center.x,
          sp.y - orbitContext.render.center.y,
        ) >
        Math.max(orbitContext.render.width, orbitContext.render.height) * 3
      )
        return false;
      return orbitContext.orbital.neighborPlanets(st).some((n) => {
        const np = orbitContext.orbital.neighborPosition(n, sp);
        return (
          Math.hypot(np.x - q.x, np.y - q.y) * orbitContext.render.cameraZoom <
          18
        );
      });
    });
    const p = orbitContext.input.pick(q.x, q.y);
    if (orbitContext.input.pendingResource && p?.owner === "player") {
      orbitContext.input.pendingResource.target = p;
      orbitContext.input.pendingResource = null;
      orbitContext.session.selectedPlanet = p;
      orbitContext.interface.showEquipment();
      return;
    }
    if (
      orbitContext.session.weaponMode === "atomic" &&
      p &&
      p.owner !== "player"
    ) {
      orbitContext.simulation.plantAtomicProbe(p);
      return;
    }
    if (
      orbitContext.session.weaponMode === "photon" &&
      orbitContext.session.selectedPlanet?.owner === "player" &&
      p &&
      p !== orbitContext.session.selectedPlanet &&
      p.owner !== "player"
    ) {
      orbitContext.input.photonTarget = p;
      orbitContext.simulation.launchPhoton(
        orbitContext.session.selectedPlanet,
        p,
      );
      orbitContext.interface.showEquipment();
      return;
    }
    if (p?.owner === "player") {
      orbitContext.session.selectedPlanet = p;
      orbitContext.interface.showEquipment();
    }
    if (
      p?.owner === "player" &&
      orbitContext.session.weaponMode !== "atomic" &&
      !orbitContext.campaign.gameOver &&
      ![...orbitContext.input.touches.values()].some((t) => t.from === p)
    ) {
      orbitContext.input.touches.set(e.pointerId, {
        from: p,
        x: q.x,
        y: q.y,
        originX: q.x,
        originY: q.y,
        moved: false,
        start: performance.now(),
        drag: false,
        fireClock: 0,
        mode: orbitContext.session.weaponMode,
        target: orbitContext.input.photonTarget,
      });
      if (e.buttons) orbitContext.render.canvas.setPointerCapture(e.pointerId);
    }
  };

  orbitContext.input.endPointer = function endPointer(e, cancel = false) {
    if (orbitContext.input.blankPan?.id === e.pointerId)
      orbitContext.input.blankPan = null;
    if (orbitContext.simulation.quantumEnd(e, cancel)) return;
    if (orbitContext.orbital.warpRun) cancel = true;
    const held = orbitContext.input.touches.get(e.pointerId);
    if (
      held?.mode === "invasion-entry" &&
      !cancel &&
      !orbitContext.input.pinchBlocked &&
      !held.moved &&
      performance.now() - held.start < 1000
    ) {
      if (
        orbitContext.session.weaponMode === "photon" &&
        orbitContext.session.selectedPlanet?.owner === "player"
      )
        orbitContext.simulation.launchPhoton(
          orbitContext.session.selectedPlanet,
          held.from,
        );
      else if (orbitContext.session.weaponMode === "atomic")
        orbitContext.simulation.plantAtomicProbe(held.from);
    }
    if (
      orbitContext.session.paused &&
      held?.moved &&
      !cancel &&
      !orbitContext.input.pinchBlocked &&
      held.mode !== "invasion-entry"
    ) {
      const p = held.from,
        dx = p.x - held.x,
        dy = p.y - held.y,
        pull = Math.hypot(dx, dy),
        mode = held.mode,
        target = held.target;
      if (pull >= orbitContext.config.MIN_PULL)
        orbitContext.simulation.queueOrder(() => {
          if (
            !orbitContext.campaign.planets.includes(p) ||
            p.owner !== "player"
          )
            return;
          if (mode === "laser") orbitContext.simulation.fireLaser(p, dx, dy);
          else if (mode === "photon")
            orbitContext.simulation.launchPhoton(p, target);
          else if (mode === "invasion")
            orbitContext.simulation.launchInvasion(
              p,
              dx,
              dy,
              Math.min(
                orbitContext.config.MAX_POWER,
                pull * orbitContext.config.POWER_PER_PIXEL,
              ),
            );
          else if (mode === "drive") {
            if (p.driveFuel > 0) {
              if (p.moonHost) orbitContext.simulation.releaseMoon(p);
              p.freeOrbit = true;
              p.dx -= (dx / pull) * 20;
              p.dy -= (dy / pull) * 20;
              p.driveFuel = Math.max(0, p.driveFuel - 0.5);
            }
          } else if (p.units >= 1)
            orbitContext.simulation.shoot(
              p,
              dx,
              dy,
              Math.min(
                orbitContext.config.MAX_POWER,
                pull * orbitContext.config.POWER_PER_PIXEL,
              ),
            );
        });
    }
    const q = orbitContext.input.deferredTaps.get(e.pointerId);
    if (
      q &&
      !cancel &&
      !orbitContext.input.pinchBlocked &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive
    )
      orbitContext.input.gamePress(e, q);
    orbitContext.input.deferredTaps.delete(e.pointerId);
    orbitContext.input.touches.delete(e.pointerId);
    orbitContext.input.fingers.delete(e.pointerId);
    if (orbitContext.input.fingers.size < 2) {
      orbitContext.input.pinch = null;
      orbitContext.input.pinchBlocked = false;
      if (orbitContext.input.fingers.size === 1)
        orbitContext.input.blankPan = null;
    }
  };

  orbitContext.input.stopConsole = function stopConsole() {
    clearTimeout(orbitContext.input.consoleHold);
    if (
      orbitContext.input.consoleDrag &&
      orbitContext.input.consoleDrag.active
    ) {
      try {
        localStorage.setItem(
          "orbit-console-top",
          orbitContext.interface.equip.style.top,
        );
      } catch (e) {}
    }
    orbitContext.input.consoleDrag = null;
    orbitContext.interface.equip.classList.remove("wobble");
  };
}
