// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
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
      if (t - orbitContext.scheduler.benchStart >= 1000) {
        orbitContext.interface.perfLabel.textContent =
          "Benchmark " +
          [
            "Game",
            "Blank canvas",
            "No draw",
            "Render only",
            "Physics only",
            "Combined",
            "Split clock",
          ][orbitContext.scheduler.orbitBench] +
          " | FPS " +
          Math.round(
            (orbitContext.scheduler.benchCount * 1000) /
              (t - orbitContext.scheduler.benchStart),
          );
        orbitContext.scheduler.benchStart = t;
        orbitContext.scheduler.benchCount = 0;
      }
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
      orbitContext.render.horizonFrame(t);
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
    orbitContext.render.drawVictoryScene(t);
    if (orbitContext.campaign.inverseUniverse) {
      orbitContext.render.context.save();
      orbitContext.render.context.fillStyle = "#d0efff";
      orbitContext.render.context.font = "bold 11px system-ui";
      orbitContext.render.context.textAlign = "center";
      orbitContext.render.context.fillText(
        "INVERSION · Local time " +
          Math.round(orbitContext.orbital.localTimeRate() * 100) +
          "%",
        orbitContext.render.width / 2,
        78,
      );
      orbitContext.render.context.restore();
    }
    if (t - orbitContext.scheduler.lastOrbitHud >= 125) {
      orbitContext.scheduler.lastOrbitHud = t;
      const wb = document.getElementById("warp");
      if (
        orbitContext.orbital.warpArmed &&
        orbitContext.orbital.warpArmed.owner !== "player"
      )
        orbitContext.orbital.warpArmed = null;
      wb.textContent = orbitContext.orbital.warpRun
        ? "✧ In transit"
        : orbitContext.orbital.warpArmed
          ? "✧ Choose star"
          : "✧ Warp";
      wb.style.boxShadow = orbitContext.orbital.warpArmed
        ? "0 0 " + (10 + 8 * Math.sin(performance.now() / 130)) + "px #50cfff"
        : "";
      wb.disabled =
        !!orbitContext.orbital.warpRun ||
        !!orbitContext.campaign.chronoRun ||
        orbitContext.campaign.gameOver ||
        orbitContext.session.ideationActive ||
        orbitContext.session.soundLabActive;
      orbitContext.interface.chronoUI();
      orbitContext.interface.crystalUI();
      const cp = document.getElementById("crystalPanel");
      cp.style.bottom = "auto";
      cp.style.top =
        Math.max(
          82,
          orbitContext.interface.equip.offsetTop - cp.offsetHeight - 4,
        ) + "px";
    }
    if (orbitContext.campaign.chronoRun) {
      orbitContext.render.context.save();
      orbitContext.render.context.fillStyle = "rgba(132,65,230,.12)";
      orbitContext.render.context.fillRect(
        0,
        0,
        orbitContext.render.width,
        orbitContext.render.height,
      );
      orbitContext.render.context.strokeStyle = "#d9aaff";
      orbitContext.render.context.lineWidth = 3;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        orbitContext.render.center.x,
        orbitContext.render.center.y,
        Math.max(
          1,
          ((1 - orbitContext.campaign.chronoRun.age / 5) *
            Math.hypot(orbitContext.render.width, orbitContext.render.height)) /
            2,
        ),
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
      orbitContext.render.context.fillStyle = "#e6caff";
      orbitContext.render.context.textAlign = "center";
      orbitContext.render.context.font = "bold 18px system-ui";
      orbitContext.render.context.fillText(
        "CHRONO DRIVE · REVERSING",
        orbitContext.render.width / 2,
        orbitContext.render.height * 0.25,
      );
      orbitContext.render.context.restore();
    }
    if (orbitContext.session.ideationActive) {
      const preview = document.getElementById("visualPreview");
      if (preview) {
        const pc = preview.getContext("2d");
        if (pc) {
          pc.clearRect(0, 0, preview.width, preview.height);
          const aspect = orbitContext.render.width / orbitContext.render.height,
            targetAspect = preview.width / preview.height;
          let dw = preview.width,
            dh = preview.height,
            dx = 0,
            dy = 0;
          if (aspect > targetAspect) {
            dh = dw / aspect;
            dy = (preview.height - dh) / 2;
          } else {
            dw = dh * aspect;
            dx = (preview.width - dw) / 2;
          }
          pc.drawImage(
            orbitContext.render.canvas,
            0,
            0,
            orbitContext.render.canvas.width,
            orbitContext.render.canvas.height,
            dx,
            dy,
            dw,
            dh,
          );
        }
      }
    }
    const pf = orbitContext.scheduler.perfOrbit;
    pf.count++;
    pf.interval += frameGap;
    pf.physics += renderStart - physicsStart;
    pf.render += renderEnd - renderStart;
    pf.other += physicsStart - frameStart + performance.now() - renderEnd;
    pf.max = Math.max(pf.max, frameGap);
    if (frameGap > 50) pf.stalls++;
    if (pf.interval >= 1000) {
      orbitContext.interface.perfLabel.textContent =
        "FPS " +
        Math.round((pf.count * 1000) / pf.interval) +
        " | P " +
        (pf.physics / pf.count).toFixed(1) +
        " R " +
        (pf.render / pf.count).toFixed(1) +
        " O " +
        (pf.other / pf.count).toFixed(1) +
        " ms\nMax " +
        Math.round(pf.max) +
        "ms | stalls " +
        pf.stalls +
        " | debris " +
        orbitContext.campaign.resources.length +
        " ships " +
        orbitContext.campaign.ships.length;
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
