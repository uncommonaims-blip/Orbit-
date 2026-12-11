import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.scheduler.frame = function frame(t) {
    if (orbitContext.scheduler.orbitBench) {
      const dt = orbitContext.scheduler.last
        ? Math.min(0.05, Math.max(0, (t - orbitContext.scheduler.last) / 1000))
        : 0;
      orbitContext.scheduler.last = t;
      orbitContext.orbital.beaconTickAt = t;
      orbitContext.scheduler.perfOrbit.last = t;
      if (!orbitContext.scheduler.benchStart)
        orbitContext.scheduler.benchStart = t;
      orbitContext.scheduler.benchCount++;
      if (orbitContext.scheduler.orbitBench === 1) {
        orbitContext.render.context.setTransform(
          orbitContext.render.pixelRatio,
          0,
          0,
          orbitContext.render.pixelRatio,
          0,
          0,
        );
        orbitContext.render.context.fillStyle = "#080d20";
        orbitContext.render.context.fillRect(
          0,
          0,
          orbitContext.render.width,
          orbitContext.render.height,
        );
        orbitContext.render.context.fillStyle = "#72eaff";
        orbitContext.render.context.fillRect(
          (t * 0.12) % Math.max(1, orbitContext.render.width - 20),
          orbitContext.render.height / 2,
          20,
          20,
        );
      }
      if (
        (orbitContext.scheduler.orbitBench === 4 ||
          orbitContext.scheduler.orbitBench === 5) &&
        !orbitContext.campaign.gameOver
      ) {
        orbitContext.scheduler.acc = Math.min(
          0.05,
          orbitContext.scheduler.acc + dt,
        );
        while (orbitContext.scheduler.acc >= 1 / 60) {
          orbitContext.simulation.step(1 / 60);
          orbitContext.scheduler.acc -= 1 / 60;
        }
      }
      if (
        orbitContext.scheduler.orbitBench === 3 ||
        orbitContext.scheduler.orbitBench === 5 ||
        orbitContext.scheduler.orbitBench === 6
      ) {
        try {
          orbitContext.render.draw();
          orbitContext.render.drawBeaconOverlay();
        } catch (err) {
          orbitContext.render.reportOrbitRenderError(err);
        }
      }
      orbitContext.interface.refreshBenchmarkStatistics(t);
      requestAnimationFrame(orbitContext.scheduler.frame);
      return;
    }
    const frameStart = performance.now(),
      frameGap = orbitContext.scheduler.perfOrbit.last
        ? t - orbitContext.scheduler.perfOrbit.last
        : 0;
    orbitContext.scheduler.perfOrbit.last = t;
    if (
      orbitContext.session.paused &&
      !orbitContext.terrestrial.surfacePlanet
    ) {
      for (const touch of orbitContext.input.touches.values()) {
        if (
          !touch.moved &&
          orbitContext.input.touches.size === 1 &&
          t - touch.start >= 1000
        ) {
          orbitContext.terrestrial.enterSurface(touch.from);
          if (orbitContext.terrestrial.surfacePlanet) {
            requestAnimationFrame(orbitContext.scheduler.frame);
            return;
          }
        }
      }
      orbitContext.scheduler.last = t;
      orbitContext.orbital.beaconTickAt = t;
      try {
        orbitContext.render.draw();
        orbitContext.render.drawBeaconOverlay();
      } catch (err) {
        console.error(err);
      }
      requestAnimationFrame(orbitContext.scheduler.frame);
      return;
    }
    if (
      !orbitContext.terrestrial.surfacePlanet &&
      !orbitContext.orbital.horizonFlight &&
      !orbitContext.orbital.warpRun &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      orbitContext.scheduler.last
    )
      orbitContext.orbital.tickNeighbors(
        Math.min(0.05, Math.max(0, (t - orbitContext.scheduler.last) / 1000)) *
          orbitContext.campaign.gameSpeed,
      );
    if (orbitContext.orbital.horizonFlight) {
      orbitContext.scheduler.last = t;
      orbitContext.orbital.horizonFrame(t);
      requestAnimationFrame(orbitContext.scheduler.frame);
      return;
    }
    if (orbitContext.orbital.galaxyFlight) {
      const f = orbitContext.orbital.galaxyFlight,
        u = Math.max(0, Math.min(1, (t - f.start) / 1800)),
        e = u * u * (3 - 2 * u);
      orbitContext.render.cameraZoom = f.z * Math.pow(f.target / f.z, e);
      orbitContext.render.cameraX = f.x * (1 - e);
      orbitContext.render.cameraY = f.y * (1 - e);
      if (u >= 1) orbitContext.orbital.galaxyFlight = null;
    }
    if (orbitContext.terrestrial.surfacePlanet) {
      orbitContext.terrestrial.frameSurface(t);
      return;
    }
    for (const touch of orbitContext.input.touches.values()) {
      if (
        (touch.from.owner === "player" ||
          touch.from.allied ||
          touch.from.beachhead ||
          touch.from.cubeInfection > 0) &&
        !touch.moved &&
        performance.now() - touch.start >=
          (touch.from.cubeInfection ? 750 : 1000) &&
        orbitContext.input.touches.size === 1
      ) {
        orbitContext.terrestrial.enterSurface(touch.from);
        if (orbitContext.terrestrial.surfacePlanet) {
          requestAnimationFrame(orbitContext.scheduler.frame);
          return;
        }
      }
    }
    if (!orbitContext.scheduler.last) orbitContext.scheduler.last = t;
    for (const touch of orbitContext.input.touches.values())
      if (
        !touch.drag &&
        touch.moved &&
        performance.now() - touch.start >= orbitContext.config.HOLD_MS
      ) {
        touch.drag = true;
        touch.fireClock = orbitContext.config.FIRE_INTERVAL;
      }
    const speed =
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
        ? 1
        : orbitContext.campaign.gameSpeed;
    orbitContext.scheduler.acc = Math.min(
      orbitContext.scheduler.acc +
        Math.min(Math.max(0, (t - orbitContext.scheduler.last) / 1000), 0.1) *
          speed,
      0.1 * Math.max(1, speed),
    );
    orbitContext.scheduler.last = t;
    const physicsStart = performance.now();
    let frameSteps = 0;
    while (
      orbitContext.scheduler.acc >= 1 / 60 &&
      frameSteps++ < Math.ceil(4 * Math.max(1, speed))
    ) {
      if (orbitContext.orbital.warpRun) orbitContext.orbital.tickWarp(1 / 60);
      else if (
        orbitContext.session.ideationActive ||
        orbitContext.session.soundLabActive
      ) {
        orbitContext.campaign.elapsed += 1 / 60;
        orbitContext.render.visualClock += 1 / 60;
        orbitContext.session.ideationClock += 1 / 60;
        orbitContext.orbital.position();
        if (
          orbitContext.session.ideationActive &&
          orbitContext.session.ideationAuto &&
          orbitContext.session.ideationClock >= 9
        ) {
          orbitContext.session.ideationClock = 0;
          orbitContext.interface.setIdeationStage(
            (orbitContext.session.ideationStage + 1) % 11,
          );
        }
      } else if (orbitContext.campaign.chronoRun)
        orbitContext.orbital.chronoTick(1 / 60);
      else if (!orbitContext.campaign.gameOver) {
        orbitContext.simulation.step(1 / 60);
        orbitContext.campaign.chronoSample += 1 / 60;
        if (
          !orbitContext.campaign.gameOver &&
          orbitContext.campaign.chronoSample >= 0.2 - 1e-8
        ) {
          orbitContext.campaign.chronoSample = 0;
          orbitContext.orbital.chronoRecord();
        }
      }
      orbitContext.scheduler.acc -= 1 / 60;
    }
    if (orbitContext.scheduler.acc >= 1 / 60)
      orbitContext.scheduler.acc %= 1 / 60;
    const renderStart = performance.now();
    if (orbitContext.orbital.warpRun) orbitContext.render.drawWarp();
    else {
      if (orbitContext.orbital.beaconFocus) {
        const o = orbitContext.orbital
          .beaconObjects()
          .find((q) => q.key === orbitContext.orbital.beaconFocus);
        if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) {
          orbitContext.render.cameraX =
            -(o.x - orbitContext.render.center.x) *
            orbitContext.render.cameraZoom;
          orbitContext.render.cameraY =
            -(o.y - orbitContext.render.center.y) *
            orbitContext.render.cameraZoom;
        } else orbitContext.orbital.beaconFocus = null;
      }
      try {
        orbitContext.render.draw();
      } catch (err) {
        orbitContext.render.reportOrbitRenderError(err);
        orbitContext.render.recoverLocalView();
      }
      for (const p of orbitContext.campaign.planets.filter(
        (p) => p.beachhead && p.owner !== "player",
      )) {
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle = "#72ffad";
        orbitContext.render.context.lineWidth = 2;
        orbitContext.render.context.setLineDash([5, 4]);
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          orbitContext.render.center.x +
            orbitContext.render.cameraX +
            (p.x - orbitContext.render.center.x) *
              orbitContext.render.cameraZoom,
          orbitContext.render.center.y +
            orbitContext.render.cameraY +
            (p.y - orbitContext.render.center.y) *
              orbitContext.render.cameraZoom,
          orbitContext.simulation.radius(p) * orbitContext.render.cameraZoom +
            7,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.restore();
      }
    }
    if (
      !orbitContext.orbital.warpRun &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive
    ) {
      try {
        orbitContext.render.drawBeaconOverlay();
      } catch (err) {
        console.error("Beacon render recovery", err);
        orbitContext.orbital.beaconFocus = null;
        orbitContext.campaign.beaconProbes.length = 0;
      }
    }
    const renderEnd = performance.now();
    orbitContext.render.drawFrameTitles(t);
    orbitContext.interface.refreshFlightControls(t);
    orbitContext.render.drawChronoOverlay();
    orbitContext.interface.refreshVisualPreview();
    const pf = orbitContext.scheduler.perfOrbit;
    pf.count++;
    pf.interval += frameGap;
    pf.physics += renderStart - physicsStart;
    pf.render += renderEnd - renderStart;
    pf.other += physicsStart - frameStart + performance.now() - renderEnd;
    pf.max = Math.max(pf.max, frameGap);
    if (frameGap > 50) pf.stalls++;
    if (pf.interval >= 1000) {
      orbitContext.interface.showFrameStatistics(pf);
      pf.count =
        pf.interval =
        pf.physics =
        pf.render =
        pf.other =
        pf.max =
        pf.stalls =
          0;
    }
    requestAnimationFrame(orbitContext.scheduler.frame);
  };
}
