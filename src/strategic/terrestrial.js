import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.terrestrial.enterSurface = function enterSurface(p) {
    if (
      !p ||
      (!p.cubeInfection &&
        ((p.owner !== "player" && !p.allied && !p.beachhead) ||
          !orbitContext.interface.crystalAvailable()))
    )
      return;
    if (window.deployAdvancedRover) {
      window.deployAdvancedRover(p);
      return;
    }
    orbitContext.terrestrial.surfacePlanet = p;
    orbitContext.terrestrial.rover = {
      x: 0,
      y: 0,
      cargo: [],
      heading: 0,
      invasion: p.owner !== "player" || !!p.cubeInfection,
      infection: p.cubeInfection || 0,
      liberationMission: !!p.cubeInfection,
      contested: p.owner !== "player",
      infectionTargets: Math.max(2, Math.ceil((p.cubeInfection || 0) / 20)),
      cubeObjectives: 0,
      objectives: 0,
      ammo: 12 * (p.beachhead || 1),
    };
    orbitContext.terrestrial.roverLast = 0;
    orbitContext.terrestrial.surfaceArrival = performance.now();
    orbitContext.terrestrial.surfaceMining = 0;
    orbitContext.input.touches.clear();
    orbitContext.input.fingers.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.input.pinch = null;
    orbitContext.input.pinchBlocked = false;
    orbitContext.terrestrial.surfaceFlight = {
      start: performance.now(),
      out: false,
      z: orbitContext.render.cameraZoom,
      x: orbitContext.render.cameraX,
      y: orbitContext.render.cameraY,
    };
    document.getElementById("invasionRadar").style.display = "none";
    orbitContext.terrestrial.surfaceView.hidden = false;
    orbitContext.terrestrial.surfaceView.style.opacity = "0";
    orbitContext.terrestrial.surfaceView.style.pointerEvents = "none";
    document.getElementById("surfaceName").textContent =
      p.name.toUpperCase() +
      (orbitContext.terrestrial.rover.infection
        ? orbitContext.terrestrial.rover.contested
          ? " · CONTESTED"
          : " · RECLAMATION"
        : orbitContext.terrestrial.rover.invasion
          ? " · INVASION"
          : " · SURFACE");
  };

  orbitContext.terrestrial.exitSurface = function exitSurface() {
    if (
      orbitContext.terrestrial.rover?.cargo.length &&
      !confirm("Return to orbit without unloading your rover cargo?")
    )
      return;
    orbitContext.services.legacySurface?.suspend();
    orbitContext.input.stopSteer();
    orbitContext.input.stopGun();
    if (orbitContext.terrestrial.surfaceFlight?.out) return;
    orbitContext.terrestrial.surfaceFlight = {
      ...orbitContext.terrestrial.surfaceFlight,
      start: performance.now(),
      out: true,
      done: false,
    };
    orbitContext.terrestrial.surfaceView.style.pointerEvents = "none";
  };

  orbitContext.terrestrial.releaseSurface = function releaseSurface(e) {
    if (e.pointerId === orbitContext.input.stickId)
      orbitContext.input.stopSteer();
    if (e.pointerId === orbitContext.input.gunId) orbitContext.input.stopGun();
  };

  orbitContext.terrestrial.roverDeposits = function roverDeposits(p) {
    const key = orbitContext.interface.crystalKey(p);
    const old = orbitContext.campaign.crystalState.sites[key];
    if (!Array.isArray(old))
      orbitContext.campaign.crystalState.sites[key] = Array.from(
        { length: Math.min(6, Number(old) || 0) },
        (_, i) => i,
      );
    return orbitContext.campaign.crystalState.sites[key];
  };
  orbitContext.terrestrial.stepLegacySurface = function(p,r,arrival,dt) {
    if (arrival === 1) {
      r.x = Math.max(
        -850,
        Math.min(850, r.x + orbitContext.input.roverInput.x * 140 * dt),
      );
      r.y = Math.max(
        -850,
        Math.min(850, r.y + orbitContext.input.roverInput.y * 140 * dt),
      );
      if (
        Math.hypot(
          orbitContext.input.roverInput.x,
          orbitContext.input.roverInput.y,
        ) > 0.1
      )
        r.heading = Math.atan2(
          orbitContext.input.roverInput.y,
          orbitContext.input.roverInput.x,
        );
    }
    const done = orbitContext.terrestrial.roverDeposits(p),
      deposits = Array.from({ length: 8 }, (_, i) => ({
        i,
        x: Math.cos(i * 2.399 + p.id) * (180 + i * 95),
        y: Math.sin(i * 2.399 + p.id) * (180 + i * 95),
      }));
    for (const q of deposits)
      if (
        !done.includes(q.i) &&
        !r.cargo.includes(q.i) &&
        r.cargo.length < 8 &&
        Math.hypot(r.x - q.x, r.y - q.y) < 30
      )
        r.cargo.push(q.i);
    return {done,deposits};
  };
  orbitContext.terrestrial.frameSurface = function(t) {

      const dt = orbitContext.scheduler.last
        ? Math.min(0.05, Math.max(0, (t - orbitContext.scheduler.last) / 1000))
        : 0;
      orbitContext.scheduler.acc +=
        dt *
        (orbitContext.terrestrial.rover.invasion ? 0.5 : 1) *
        orbitContext.campaign.gameSpeed;
      while (orbitContext.scheduler.acc >= 1 / 60) {
        if (!orbitContext.campaign.gameOver && !orbitContext.session.paused)
          orbitContext.simulation.step(1 / 60);
        orbitContext.scheduler.acc -= 1 / 60;
      }
      if (
        (orbitContext.terrestrial.surfacePlanet.owner !== "player" &&
          !orbitContext.terrestrial.rover.invasion) ||
        orbitContext.campaign.gameOver ||
        !orbitContext.campaign.planets.includes(
          orbitContext.terrestrial.surfacePlanet,
        )
      ) {
        orbitContext.input.stopSteer();
        orbitContext.input.stopGun();
        orbitContext.terrestrial.rover.cargo = [];
        if (orbitContext.terrestrial.surfaceFlight) {
          orbitContext.render.cameraZoom =
            orbitContext.terrestrial.surfaceFlight.z;
          orbitContext.render.cameraX =
            orbitContext.terrestrial.surfaceFlight.x;
          orbitContext.render.cameraY =
            orbitContext.terrestrial.surfaceFlight.y;
        }
        orbitContext.terrestrial.surfacePlanet = null;
        orbitContext.terrestrial.surfaceFlight = null;
        orbitContext.terrestrial.surfaceView.hidden = true;
        document.getElementById("baseArrow").hidden = true;
        orbitContext.scheduler.last = t;
        orbitContext.render.draw();
        orbitContext.render.drawBeaconOverlay();
        requestAnimationFrame(orbitContext.scheduler.frame);
        return;
      }
      const f = orbitContext.terrestrial.surfaceFlight;
      if ((f && !f.done) || f?.out) {
        const u = Math.max(0, Math.min(1, (t - f.start) / 2400)),
          v = f.out ? 1 - u : u,
          e = v * v * (3 - 2 * v),
          p = orbitContext.terrestrial.surfacePlanet,
          z =
            f.z *
            Math.pow(
              Math.max(
                1,
                Math.max(
                  orbitContext.render.width,
                  orbitContext.render.height,
                ) /
                  (Math.max(1, orbitContext.simulation.radius(p)) * 1.5 * f.z),
              ),
              e,
            );
        orbitContext.render.cameraZoom = z;
        orbitContext.render.cameraX =
          f.x * (1 - e) - (p.x - orbitContext.render.center.x) * z * e;
        orbitContext.render.cameraY =
          f.y * (1 - e) - (p.y - orbitContext.render.center.y) * z * e;
        orbitContext.render.draw();
        const blend = Math.max(0, Math.min(1, (v - 0.58) / 0.42));
        orbitContext.terrestrial.surfaceView.style.opacity = String(
          blend * blend * (3 - 2 * blend),
        );
        if (!f.out && u >= 0.58 && !f.landing) {
          f.landing = true;
          orbitContext.terrestrial.surfaceArrival = t;
        }
        if (f.out || u >= 0.58) orbitContext.render.drawSurface(t);
        if (u >= 1) {
          if (f.out) {
            orbitContext.render.cameraZoom = f.z;
            orbitContext.render.cameraX = f.x;
            orbitContext.render.cameraY = f.y;
            orbitContext.terrestrial.surfacePlanet = null;
            orbitContext.terrestrial.surfaceMining = 0;
            orbitContext.terrestrial.surfaceView.hidden = true;
            document.getElementById("baseArrow").hidden = true;
            orbitContext.terrestrial.surfaceFlight = null;
          } else {
            orbitContext.terrestrial.surfaceView.style.opacity = "1";
            orbitContext.terrestrial.surfaceView.style.pointerEvents = "auto";
            f.start = t - 2400;
            f.done = true;
          }
        }
        if (f.done && !f.out) {
          orbitContext.terrestrial.surfaceView.style.opacity = "1";
          orbitContext.terrestrial.surfaceView.style.pointerEvents = "auto";
        }
      } else orbitContext.render.drawSurface(t);
      orbitContext.scheduler.last = t;
      requestAnimationFrame(orbitContext.scheduler.frame);
      return;
    
  };
}
