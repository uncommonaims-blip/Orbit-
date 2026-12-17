import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.render.galaxyTexture = function galaxyTexture() {
    if (orbitContext.render.galaxyBackdrop)
      return orbitContext.render.galaxyBackdrop;
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const g = c.getContext("2d");
    g.translate(512, 512);
    g.scale(25, 19);
    const core = g.createRadialGradient(0, 0, 0, 0, 0, 6);
    core.addColorStop(0, "#fff1c5");
    core.addColorStop(0.12, "#e9b77c");
    core.addColorStop(0.45, "#78503c88");
    core.addColorStop(1, "#21182b00");
    g.save();
    g.scale(1.5, 0.65);
    g.fillStyle = core;
    g.fillRect(-6, -6, 12, 12);
    g.restore();
    for (let i = 0; i < 12500; i++) {
      const r =
          1.5 +
          17 * Math.pow(orbitContext.orbital.galaxyRandom(i * 5 + 1), 0.8),
        arm = i % 4,
        t =
          (arm * Math.PI) / 2 +
          1.75 * Math.log(r / 2.2) +
          (orbitContext.orbital.galaxyRandom(i * 5 + 2) - 0.5) *
            (0.24 + 0.45 * orbitContext.orbital.galaxyRandom(i * 5 + 3)),
        x = Math.cos(t) * r,
        y = Math.sin(t) * r;
      const size = 0.025 + orbitContext.orbital.galaxyRandom(i * 5 + 4) * 0.075;
      g.globalAlpha =
        0.12 + orbitContext.orbital.galaxyRandom(i * 5 + 5) * 0.55;
      g.fillStyle =
        r < 5
          ? "#ffe0ae"
          : i % 13 === 0
            ? "#e8a3c8"
            : i % 3 === 0
              ? "#b6d6ff"
              : "#698fc7";
      g.beginPath();
      g.arc(x, y, size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    orbitContext.render.galaxyBackdrop = c;
    return c;
  };

  orbitContext.render.horizonScene = function horizonScene({f,u,enter,v}) {
    orbitContext.render.drawGalaxySafe();
    orbitContext.render.context.save();
    orbitContext.render.context.globalAlpha = orbitContext.render.chaseSmooth(
      Math.min(u, 1 - u) * 12,
    );
    orbitContext.render.chaseView(v, f.planet, null, true, !enter);
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawNeighbors = function drawNeighbors() {
    if (
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
    )
      return;
    orbitContext.render.context.save();
    try {
      for (const s of orbitContext.orbital.starNeighbors) {
        const p = orbitContext.orbital.starPoint(s),
          z = orbitContext.render.cameraZoom,
          sx =
            orbitContext.render.center.x +
            orbitContext.render.cameraX +
            (p.x - orbitContext.render.center.x) * z,
          sy =
            orbitContext.render.center.y +
            orbitContext.render.cameraY +
            (p.y - orbitContext.render.center.y) * z,
          margin = 450 * orbitContext.render.scale * z + 80;
        if (
          sx < -margin ||
          sx > orbitContext.render.width + margin ||
          sy < -margin ||
          sy > orbitContext.render.height + margin
        )
          continue;
        const detailed = z > 0.22,
          active = orbitContext.campaign.planets.some(
            (q) => q.systemId === s.id,
          ),
          state = orbitContext.simulation.stellarState(s.id),
          r = detailed
            ? orbitContext.simulation.stellarRadius(s.id)
            : (z < 0.035 ? 2.8 : 5) / z;
        orbitContext.render.context.fillStyle =
          orbitContext.campaign.claimedStars.has(s.id)
            ? "#38aaff"
            : orbitContext.orbital.warpDestination === s
              ? "#7fffe0"
              : "#ffdc99";
        orbitContext.render.context.shadowColor =
          orbitContext.render.context.fillStyle;
        orbitContext.render.context.shadowBlur = 14;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          p.x,
          p.y,
          r,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
        orbitContext.render.context.shadowBlur = 0;
        if (detailed && active)
          orbitContext.render.drawStellarBody(p, r, state.heat, s.id);
        if (state.nova >= 0) {
          const age = (performance.now() - state.nova) / 1000;
          if (age < 7) {
            orbitContext.render.context.strokeStyle =
              "rgba(255,150,70," + (1 - age / 7) + ")";
            orbitContext.render.context.lineWidth = 8 / z;
            orbitContext.render.context.beginPath();
            orbitContext.render.context.arc(
              p.x,
              p.y,
              Math.max(1, age * 140 * orbitContext.render.scale),
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.stroke();
          }
          continue;
        }
        orbitContext.render.context.font = 12 / z + "px system-ui";
        orbitContext.render.context.textAlign = "center";
        if (
          z > 0.035 ||
          orbitContext.campaign.claimedStars.has(s.id) ||
          orbitContext.orbital.warpDestination === s
        )
          orbitContext.render.context.fillText(
            s.name +
              (detailed &&
              Math.hypot(
                p.x - orbitContext.render.center.x,
                p.y - orbitContext.render.center.y,
              ) <=
                Math.max(
                  orbitContext.render.width,
                  orbitContext.render.height,
                ) *
                  3
                ? " · LOCAL"
                : ""),
            p.x,
            p.y + r + 15 / z,
          );
        if (detailed && !active) {
          for (const n of orbitContext.orbital.neighborPlanets(s)) {
            if (
              !Number.isFinite(n.orbit) ||
              !Number.isFinite(n.units) ||
              !Number.isFinite(n.angle) ||
              !Number.isFinite(n.speed)
            )
              continue;
            const rr = n.orbit * orbitContext.render.scale,
              a = n.angle,
              xx =
                p.x +
                rr *
                  (orbitContext.config.ORBIT_X *
                    Math.cos(a) *
                    Math.cos(orbitContext.config.ORBIT_TILT) -
                    orbitContext.config.ORBIT_Y *
                      Math.sin(a) *
                      Math.sin(orbitContext.config.ORBIT_TILT)),
              yy =
                p.y +
                rr *
                  (orbitContext.config.ORBIT_X *
                    Math.cos(a) *
                    Math.sin(orbitContext.config.ORBIT_TILT) +
                    orbitContext.config.ORBIT_Y *
                      Math.sin(a) *
                      Math.cos(orbitContext.config.ORBIT_TILT));
            orbitContext.render.context.strokeStyle = "#7488b64d";
            orbitContext.render.context.lineWidth = 1 / z;
            orbitContext.render.context.beginPath();
            orbitContext.render.context.ellipse(
              p.x,
              p.y,
              rr * orbitContext.config.ORBIT_X,
              rr * orbitContext.config.ORBIT_Y,
              orbitContext.config.ORBIT_TILT,
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.stroke();
            const pr =
                1.5 *
                (11 + Math.sqrt(n.units) * 1.8) *
                orbitContext.render.scale,
              g = orbitContext.render.context.createRadialGradient(
                xx - pr * 0.3,
                yy - pr * 0.4,
                1,
                xx,
                yy,
                Math.max(2, pr),
              );
            g.addColorStop(
              0,
              n.owner === "player"
                ? "#9deaff"
                : n.owner === "enemy"
                  ? "#ffc4cc"
                  : "#f0f3ff",
            );
            g.addColorStop(
              1,
              n.owner === "player"
                ? "#237cda"
                : n.owner === "enemy"
                  ? "#a42a52"
                  : "#46536e",
            );
            orbitContext.render.context.fillStyle = g;
            orbitContext.render.context.beginPath();
            orbitContext.render.context.arc(
              xx,
              yy,
              pr,
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.fill();
            if (z > 0.65) {
              orbitContext.render.context.fillStyle = "#fff";
              orbitContext.render.context.font = 11 / z + "px system-ui";
              orbitContext.render.context.fillText(
                Math.floor(n.units),
                xx,
                yy + 4 / z,
              );
            }
          }
        }
        if (
          detailed &&
          !orbitContext.campaign.planets.some((p) => p.systemId === s.id)
        ) {
          const ns = orbitContext.orbital.neighborPlanets(s),
            state = orbitContext.campaign.livingSystems.get(
              orbitContext.orbital.livingKey(s.id),
            );
          for (const shot of state.shots) {
            const from = ns.find((n) => n.id === shot.from),
              to = ns.find((n) => n.id === shot.to);
            if (!from || !to) continue;
            const a = orbitContext.orbital.neighborPosition(from, p),
              b = orbitContext.orbital.neighborPosition(to, p),
              u = shot.age / 2;
            orbitContext.render.context.fillStyle = "#ff8b87";
            orbitContext.render.context.beginPath();
            orbitContext.render.context.arc(
              a.x + (b.x - a.x) * u,
              a.y + (b.y - a.y) * u,
              2.5 / z,
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.fill();
          }
        }
        if (orbitContext.orbital.warpDestination === s) {
          orbitContext.render.context.strokeStyle = "#7fffe0";
          orbitContext.render.context.lineWidth = 2 / z;
          orbitContext.render.context.beginPath();
          orbitContext.render.context.arc(
            p.x,
            p.y,
            r * 1.8,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.stroke();
        }
      }
    } finally {
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.drawSurface = function drawSurface(t) {
    if (window.orbitSurface3D && window.orbitSurface3D(t)) return;
    const p = orbitContext.terrestrial.surfacePlanet,
      c = orbitContext.terrestrial.surfaceCtx,
      w = innerWidth,
      h = innerHeight,
      d = Math.min(devicePixelRatio || 1, 2),
      dt = orbitContext.terrestrial.roverLast
        ? Math.min(0.05, (t - orbitContext.terrestrial.roverLast) / 1000)
        : 0;
    orbitContext.terrestrial.roverLast = t;
    if (
      orbitContext.terrestrial.surfaceCanvas.width !== Math.round(w * d) ||
      orbitContext.terrestrial.surfaceCanvas.height !== Math.round(h * d)
    ) {
      orbitContext.terrestrial.surfaceCanvas.width = Math.round(w * d);
      orbitContext.terrestrial.surfaceCanvas.height = Math.round(h * d);
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    const hue = [200, 26, 125, 220, 8, 270][p.id % 6],
      arrival = Math.min(
        1,
        (t - orbitContext.terrestrial.surfaceArrival) / 1600,
      ),
      r = orbitContext.terrestrial.rover;
    const {done,deposits} = orbitContext.terrestrial.stepLegacySurface(p,r,arrival,dt);
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "hsl(" + hue + ",25%,26%)");
    bg.addColorStop(1, "hsl(" + hue + ",20%,10%)");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2 - r.x, h * 0.46 - r.y);
    for (let i = 0; i < 1800; i++) {
      const x = Math.sin(i * 127.1 + p.id) * 890,
        y = Math.cos(i * 311.7 + p.id) * 890;
      if (Math.abs(x - r.x) > w / 2 + 50 || Math.abs(y - r.y) > h / 2 + 100)
        continue;
      const sz = 2 + (i % 13);
      c.fillStyle = i % 3 ? "#ffffff0b" : "#00000024";
      c.beginPath();
      c.ellipse(x, y, sz, sz * 0.55, i, 0, orbitContext.config.TAU);
      c.fill();
    }
    for (let i = 0; i < 65; i++) {
      const x = Math.sin(i * 74.3 + 2) * 800,
        y = Math.cos(i * 38.7 + 4) * 800;
      if (Math.hypot(x, y) < 110) continue;
      c.fillStyle = "#0004";
      c.beginPath();
      c.ellipse(x + 7, y + 6, 17, 9, 0, 0, orbitContext.config.TAU);
      c.fill();
      c.fillStyle = "hsl(" + hue + ",15%,32%)";
      c.beginPath();
      c.moveTo(x - 12, y + 5);
      c.lineTo(x - 7, y - 10);
      c.lineTo(x + 6, y - 15);
      c.lineTo(x + 14, y + 2);
      c.closePath();
      c.fill();
    }
    c.fillStyle = "#263d4a";
    c.beginPath();
    c.ellipse(0, 0, 80, 62, 0, 0, orbitContext.config.TAU);
    c.fill();
    c.strokeStyle = "#a0cbd5";
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = "#9bb9c5";
    c.strokeRect(-22, -22, 44, 44);
    c.fillStyle = "#b8d7df";
    c.font = "bold 24px system-ui";
    c.textAlign = "center";
    c.fillText("H", 0, 9);
    const n = Math.min(12, Math.max(3, Math.floor(p.units / 12)));
    for (let i = 0; i < n; i++) {
      const a = (i * orbitContext.config.TAU) / n,
        x = Math.cos(a) * 100,
        y = Math.sin(a) * 78;
      c.fillStyle = "#0005";
      c.fillRect(x - 10, y - 5, 32, 24);
      c.fillStyle = "#43596b";
      c.fillRect(x - 13, y - 20, 26, 26);
      c.fillStyle = "#7795a6";
      c.fillRect(x - 13, y - 24, 26, 7);
      c.fillStyle = "#8de6ff";
      c.fillRect(x - 7, y - 12, 14, 4);
    }
    for (const q of deposits) {
      if (done.includes(q.i) || r.cargo.includes(q.i)) continue;
      c.save();
      c.translate(q.x, q.y);
      c.shadowColor = "#60ffdc";
      c.shadowBlur = 14;
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j === 1 ? "#b7ffed" : "#42c8b4";
        c.beginPath();
        c.moveTo(j * 8 - 12, 7);
        c.lineTo(j * 8 - 10, -12 - j * 4);
        c.lineTo(j * 8 - 4, -19 - j * 4);
        c.lineTo(j * 8 + 1, 1);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    c.save();
    c.translate(r.x, r.y - (1 - arrival) ** 2 * 220);
    c.rotate(r.heading);
    c.fillStyle = "#0007";
    c.beginPath();
    c.ellipse(4, 5, 22, 15, 0, 0, orbitContext.config.TAU);
    c.fill();
    c.fillStyle = "#121a22";
    for (const x of [-12, 8]) for (const y of [-12, 8]) c.fillRect(x, y, 10, 7);
    c.fillStyle = "#9eb6c3";
    c.fillRect(-17, -8, 34, 16);
    c.fillStyle = "#284b60";
    c.fillRect(3, -6, 10, 12);
    c.fillStyle = "#7affdf";
    c.fillRect(15, -6, 3, 4);
    c.fillRect(15, 2, 3, 4);
    c.restore();
    c.restore();
    const target = Math.hypot(r.x, r.y) <= 85;
    document.getElementById("surfacePopulation").textContent =
      "Population " +
      Math.floor(p.units) +
      " · " +
      (8 - done.filter((i) => i < 8).length) +
      " deposits remaining";
    document.getElementById("surfaceInfo").textContent =
      "Cargo " +
      r.cargo.length +
      "/8 · " +
      (target
        ? "At landing site"
        : "Base " + Math.round(Math.hypot(r.x, r.y)) + " m away");
    document.getElementById("surfaceMine").disabled =
      !target || !r.cargo.length;
    if (!r.invasion) {
      window.orbitSurfaceBridge.radar(
        [
          { x: 0, y: 0, kind: "dock" },
          ...deposits
            .filter((q) => !done.includes(q.i) && !r.cargo.includes(q.i))
            .map((q) => ({ ...q, kind: "crystal" })),
        ].map((q) => {
          const dx = q.x - r.x,
            dy = q.y - r.y,
            d = Math.max(600, Math.hypot(dx, dy));
          return { x: dx / d, y: dy / d, kind: q.kind };
        }),
      );
    }
    const a = Math.atan2(-r.y, -r.x);
    if (!target) {
      c.save();
      c.translate(w - 35, 100);
      c.rotate(a);
      c.fillStyle = "#c7eaff";
      c.beginPath();
      c.moveTo(13, 0);
      c.lineTo(-8, -7);
      c.lineTo(-8, 7);
      c.fill();
      c.restore();
      c.fillStyle = "#c7eaff";
      c.font = "11px system-ui";
      c.textAlign = "center";
      c.fillText("BASE", w - 35, 125);
    }
  };

  orbitContext.render.localCubePoint = function localCubePoint(c) {
    const p = orbitContext.campaign.planets.find(
      (p) =>
        p.id === c.localTarget &&
        (p.systemId || orbitContext.campaign.systemNumber) ===
          orbitContext.campaign.systemNumber,
    );
    if (!p) return null;
    const phase = ((((c.age + c.a * 1.7) % 6) + 6) % 6) / 6,
      a = c.a + c.age * 0.4 + phase * 1.8,
      r = orbitContext.simulation.radius(p) + 34 * (1 - phase) * (1 - phase);
    return {
      x: p.x + Math.cos(a) * r,
      y: p.y + Math.sin(a) * r,
      landed: phase > 0.94,
    };
  };

  orbitContext.render.crystalDraw = function crystalDraw() {
    if (
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
    )
      return;
    const sys = orbitContext.interface.crystalSystem();
    if (
      !sys.nodes.length &&
      !sys.launches?.length &&
      !Object.values(orbitContext.campaign.crystalState.systems).some(
        (v) => v.cubes?.length,
      )
    )
      return;
    orbitContext.render.context.save();
    const r = orbitContext.simulation.sunRadius() * 3.2;
    if (orbitContext.render.cameraZoom >= 0.035) {
      const count = sys.nodes.length;
      if (count) {
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle =
          "rgba(90,235,255," + (0.25 + count / 48) + ")";
        orbitContext.render.context.lineWidth =
          2 / orbitContext.render.cameraZoom;
        orbitContext.render.context.shadowColor = "#42dfff";
        orbitContext.render.context.shadowBlur = 0;
        for (const tilt of [0, Math.PI / 3, -Math.PI / 3]) {
          orbitContext.render.context.beginPath();
          orbitContext.render.context.ellipse(
            orbitContext.render.center.x,
            orbitContext.render.center.y,
            r,
            r * 0.72,
            tilt,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.stroke();
        }
        orbitContext.render.context.restore();
      }
      for (const launch of sys.launches || []) {
        const age = orbitContext.campaign.elapsed - launch.at;
        if (age < 0 || age > 2) continue;
        const f = age / 2,
          tx =
            orbitContext.render.center.x +
            Math.cos(launch.a + orbitContext.campaign.elapsed * 0.035) * r,
          ty =
            orbitContext.render.center.y +
            Math.sin(launch.a + orbitContext.campaign.elapsed * 0.035) *
              r *
              0.72,
          x = launch.x + (tx - launch.x) * f,
          y = launch.y + (ty - launch.y) * f;
        orbitContext.render.context.strokeStyle = "#79faff";
        orbitContext.render.context.lineWidth =
          3 / orbitContext.render.cameraZoom;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(
          launch.x + (tx - launch.x) * Math.max(0, f - 0.2),
          launch.y + (ty - launch.y) * Math.max(0, f - 0.2),
        );
        orbitContext.render.context.lineTo(x, y);
        orbitContext.render.context.stroke();
        orbitContext.render.context.fillStyle = "#eaffff";
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          x,
          y,
          5 / orbitContext.render.cameraZoom,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
      }
      for (let i = 0; i < sys.nodes.length; i++) {
        const a = sys.nodes[i] + orbitContext.campaign.elapsed * 0.035,
          x = orbitContext.render.center.x + Math.cos(a) * r,
          y = orbitContext.render.center.y + Math.sin(a) * r * 0.72;
        orbitContext.render.context.save();
        orbitContext.render.context.translate(x, y);
        orbitContext.render.context.rotate(a);
        orbitContext.render.context.fillStyle = "#a0ffe8";
        orbitContext.render.context.shadowColor = "#55d9d0";
        orbitContext.render.context.shadowBlur = 0;
        orbitContext.render.context.fillRect(-4, -9, 8, 18);
        orbitContext.render.context.fillStyle = "#368eae";
        orbitContext.render.context.fillRect(-12, -5, 7, 10);
        orbitContext.render.context.fillRect(5, -5, 7, 10);
        orbitContext.render.context.strokeStyle = "#baffff";
        orbitContext.render.context.strokeRect(-12, -5, 7, 10);
        orbitContext.render.context.strokeRect(5, -5, 7, 10);
        orbitContext.render.context.restore();
      }
    }
    for (const [id, state] of Object.entries(
      orbitContext.campaign.crystalState.systems,
    )) {
      const star = orbitContext.orbital.galaxyStars.find(
        (q) => q.id === Number(id),
      );
      if (!star || !state.cubes?.length) continue;
      const pos = orbitContext.orbital.starPoint(star);
      for (const c of state.cubes.slice(-40)) {
        const a = c.a,
          dist = Math.min(
            Math.max(orbitContext.render.width, orbitContext.render.height) *
              2.2,
            r + c.age * 22,
          ),
          local =
            Number(id) === orbitContext.campaign.systemNumber
              ? orbitContext.render.localCubePoint(c)
              : null,
          x = local?.x ?? pos.x + Math.cos(a) * dist,
          y = local?.y ?? pos.y + Math.sin(a) * dist,
          d = Math.max(2, 1.4 / orbitContext.render.cameraZoom);
        if (local?.landed) continue;
        const sx =
            orbitContext.render.center.x +
            orbitContext.render.cameraX +
            (x - orbitContext.render.center.x) * orbitContext.render.cameraZoom,
          sy =
            orbitContext.render.center.y +
            orbitContext.render.cameraY +
            (y - orbitContext.render.center.y) * orbitContext.render.cameraZoom;
        if (
          sx < -12 ||
          sx > orbitContext.render.width + 12 ||
          sy < -12 ||
          sy > orbitContext.render.height + 12
        )
          continue;
        if (
          orbitContext.render.drawAsset(
            "cube_" + (1 + (Math.floor(Math.abs(a) * 100) % 5)),
            x,
            y,
            Math.max(d * 4, 18 / orbitContext.render.cameraZoom),
          )
        )
          continue;
        orbitContext.render.context.fillStyle = "#020307";
        orbitContext.render.context.strokeStyle = "#414854";
        orbitContext.render.context.lineWidth =
          0.5 / orbitContext.render.cameraZoom;
        orbitContext.render.context.fillRect(x - d, y - d, d * 2, d * 2);
        orbitContext.render.context.strokeRect(x - d, y - d, d * 2, d * 2);
      }
    }
    for (const p of orbitContext.campaign.planets) {
      if (!p.cubeInfection) continue;
      const rr = orbitContext.simulation.radius(p);
      if (orbitContext.render.cubePlanet(p)) {
        orbitContext.render.context.strokeStyle = "#a46bff";
        orbitContext.render.context.lineWidth =
          1.5 / orbitContext.render.cameraZoom;
        orbitContext.render.context.beginPath();
        orbitContext.render.planetOutline(
          p,
          rr + 5 / orbitContext.render.cameraZoom,
          p.cubeInfection / 100,
        );
        orbitContext.render.context.stroke();
        continue;
      }
      orbitContext.render.context.fillStyle =
        "rgba(0,0,0," + p.cubeInfection * 0.009 + ")";
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(p.x, p.y, rr, 0, orbitContext.config.TAU);
      orbitContext.render.context.fill();
      orbitContext.render.context.strokeStyle = "#a46bff";
      orbitContext.render.context.lineWidth =
        2 / orbitContext.render.cameraZoom;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        p.x,
        p.y,
        rr + 4 / orbitContext.render.cameraZoom,
        -Math.PI / 2,
        -Math.PI / 2 + (orbitContext.config.TAU * p.cubeInfection) / 100,
      );
      orbitContext.render.context.stroke();
    }
    if (sys.arc > 0 && sys.cubes.length) {
      const a = sys.cubes[0].a;
      orbitContext.render.context.strokeStyle = "rgba(150,205,240,.48)";
      orbitContext.render.context.lineWidth = 0.8;
      orbitContext.render.context.beginPath();
      for (let i = 0; i < 12; i++) {
        const d =
            r +
            (i *
              Math.max(orbitContext.render.width, orbitContext.render.height)) /
              9,
          x =
            orbitContext.render.center.x +
            Math.cos(a) * d +
            Math.sin(i * 7) * 5,
          y =
            orbitContext.render.center.y +
            Math.sin(a) * d +
            Math.cos(i * 7) * 5;
        if (i === 0) orbitContext.render.context.moveTo(x, y);
        else orbitContext.render.context.lineTo(x, y);
      }
      orbitContext.render.context.stroke();
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawStellarBody = function drawStellarBody(
    p,
    r,
    heat,
    id = orbitContext.campaign.systemNumber,
  ) {
    if (
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      orbitContext.render.celestialStar(p, r, heat, id)
    )
      return;
    const type = orbitContext.simulation.stellarType(id);
    const pulse = 1 + 0.06 * Math.sin(performance.now() / 420);
    const g = orbitContext.render.context.createRadialGradient(
      p.x,
      p.y,
      2,
      p.x,
      p.y,
      r * 2.5 * pulse,
    );
    g.addColorStop(0, "#fff5b1");
    g.addColorStop(0.25, "#ffc65e");
    g.addColorStop(0.55, type.halo);
    g.addColorStop(1, type.halo + "00");
    orbitContext.render.context.fillStyle = g;
    orbitContext.render.context.beginPath();
    orbitContext.render.context.arc(
      p.x,
      p.y,
      r * 2.5 * pulse,
      0,
      orbitContext.config.TAU,
    );
    orbitContext.render.context.fill();
    orbitContext.render.context.fillStyle = type.color;
    orbitContext.render.context.beginPath();
    orbitContext.render.context.arc(p.x, p.y, r, 0, orbitContext.config.TAU);
    orbitContext.render.context.fill();
    if (type.name === "Binary") {
      const a = performance.now() / 2200;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        p.x + Math.cos(a) * r * 2.5,
        p.y + Math.sin(a) * r * 1.5,
        r * 0.65,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
    }
    if (type.name === "Pulsar") {
      orbitContext.render.context.save();
      orbitContext.render.context.translate(p.x, p.y);
      orbitContext.render.context.rotate(performance.now() / 500);
      orbitContext.render.context.strokeStyle = "#a0dfff88";
      orbitContext.render.context.lineWidth = r * 0.5;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(-r * 9, 0);
      orbitContext.render.context.lineTo(r * 9, 0);
      orbitContext.render.context.stroke();
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.drawPulse = function drawPulse() {
    orbitContext.render.context.save();
    for (const b of orbitContext.campaign.pulseSatellites) {
      orbitContext.render.context.strokeStyle = "#75ffcf";
      orbitContext.render.context.fillStyle = "#baffef";
      orbitContext.render.context.lineWidth =
        2 / orbitContext.render.cameraZoom;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        b.x,
        b.y,
        5 / orbitContext.render.cameraZoom,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
      orbitContext.render.context.setLineDash([
        4 / orbitContext.render.cameraZoom,
        5 / orbitContext.render.cameraZoom,
      ]);
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        b.ready ? b.x : b.tx,
        b.ready ? b.y : b.ty,
        75 * orbitContext.render.scale,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
      orbitContext.render.context.setLineDash([]);
      if (!b.ready) {
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(b.x, b.y);
        orbitContext.render.context.lineTo(b.tx, b.ty);
        orbitContext.render.context.stroke();
      }
    }
    for (const w of orbitContext.campaign.pulseWaves) {
      const t = (orbitContext.campaign.elapsed - w.at) / 1.5;
      orbitContext.render.context.globalAlpha = 1 - t;
      orbitContext.render.context.strokeStyle = "#9affed";
      orbitContext.render.context.lineWidth =
        4 / orbitContext.render.cameraZoom;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        w.x,
        w.y,
        150 * orbitContext.render.scale * t + 3,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawCometBlasts = function drawCometBlasts() {
    for (const b of orbitContext.campaign.cometBlasts) {
      const t = orbitContext.campaign.elapsed - b.at;
      if (t < 0 || t > 7) continue;
      const r = b.r,
        fade = Math.max(0, 1 - t / 7);
      orbitContext.render.context.save();
      orbitContext.render.context.translate(b.x, b.y);
      orbitContext.render.context.globalCompositeOperation = "lighter";
      const fire = r * (1 + 5 * (1 - Math.exp(-t * 2)));
      const g = orbitContext.render.context.createRadialGradient(
        0,
        0,
        0,
        0,
        0,
        fire,
      );
      g.addColorStop(0, "rgba(255,255,240," + Math.exp(-t * 1.5) + ")");
      g.addColorStop(0.25, "rgba(255,210,90," + Math.exp(-t * 0.8) * 0.9 + ")");
      g.addColorStop(0.6, "rgba(255,65,12," + Math.exp(-t * 0.65) * 0.65 + ")");
      g.addColorStop(1, "rgba(255,30,0,0)");
      orbitContext.render.context.fillStyle = g;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(0, 0, fire, 0, orbitContext.config.TAU);
      orbitContext.render.context.fill();
      for (let j = 0; j < 3; j++) {
        const a = t - j * 0.22;
        if (a < 0) continue;
        orbitContext.render.context.strokeStyle =
          "rgba(255," +
          (220 - j * 45) +
          ",130," +
          Math.exp(-a * 1.1) * 0.8 +
          ")";
        orbitContext.render.context.lineWidth = Math.max(
          1,
          r * 0.12 * (1 - a / 7),
        );
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          0,
          0,
          r + a * r * (4 - j * 0.65),
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
      for (let i = 0; i < 220; i++) {
        const h = (k) => {
          const v = Math.sin(b.seed + i * 127.1 + k * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };
        const a = h(1) * orbitContext.config.TAU,
          v = r * (0.6 + h(2) * 4),
          d = r * h(3) * 0.7 + v * t,
          x = Math.cos(a) * d,
          y = Math.sin(a) * d,
          size = Math.max(0.6, r * (0.025 + h(4) * 0.13) * fade);
        orbitContext.render.context.globalAlpha = fade * (0.45 + 0.55 * h(5));
        orbitContext.render.context.strokeStyle =
          t < 1.4 ? "#fff3b0" : t < 3 ? "#ff9c45" : "#9b5140";
        orbitContext.render.context.lineWidth = size;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(x, y);
        orbitContext.render.context.lineTo(
          x - Math.cos(a) * v * Math.min(t, 0.12),
          y - Math.sin(a) * v * Math.min(t, 0.12),
        );
        orbitContext.render.context.stroke();
      }
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.drawComets = function drawComets() {
    orbitContext.render.drawPulse();
    for (const c of orbitContext.campaign.comets) {
      orbitContext.render.context.save();
      orbitContext.render.context.strokeStyle = "#87cfff66";
      orbitContext.render.context.setLineDash([
        5 * orbitContext.render.scale,
        8 * orbitContext.render.scale,
      ]);
      orbitContext.render.context.beginPath();
      for (let i = 0; i <= 80; i++) {
        const q = orbitContext.simulation.cometPoint(
          c,
          c.m + ((12 - c.m) * i) / 80,
        );
        if (i === 0) orbitContext.render.context.moveTo(q.x, q.y);
        else orbitContext.render.context.lineTo(q.x, q.y);
      }
      orbitContext.render.context.stroke();
      orbitContext.render.context.setLineDash([]);
      const dx = c.x - orbitContext.render.center.x,
        dy = c.y - orbitContext.render.center.y,
        d = Math.hypot(dx, dy) || 1,
        tx = c.x + (dx / d) * 95 * orbitContext.render.scale,
        ty = c.y + (dy / d) * 95 * orbitContext.render.scale,
        g = orbitContext.render.context.createLinearGradient(c.x, c.y, tx, ty);
      g.addColorStop(0, "#d8faff");
      g.addColorStop(1, "#68bfff00");
      orbitContext.render.context.strokeStyle = g;
      orbitContext.render.context.lineWidth = 9 * orbitContext.render.scale;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(c.x, c.y);
      orbitContext.render.context.lineTo(tx, ty);
      orbitContext.render.context.stroke();
      orbitContext.render.context.fillStyle = "#eaffff";
      orbitContext.render.context.shadowColor = "#7ceaff";
      orbitContext.render.context.shadowBlur = 12;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        c.x,
        c.y,
        5 * orbitContext.render.scale,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
      orbitContext.render.context.shadowBlur = 0;
      orbitContext.render.context.font =
        "bold " + Math.max(11, 12 * orbitContext.render.scale) + "px system-ui";
      orbitContext.render.context.fillText(
        "COMET " + Math.ceil(c.hp) + "%",
        c.x + 9 * orbitContext.render.scale,
        c.y - 10 * orbitContext.render.scale,
      );
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.chaseSmooth = function chaseSmooth(x) {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };

  orbitContext.render.chaseView = function chaseView(
    t,
    planet,
    destination,
    horizon = false,
    exit = false,
  ) {
    const cx = orbitContext.render.width * 0.5,
      cy = orbitContext.render.height * 0.39,
      F =
        Math.min(orbitContext.render.width, orbitContext.render.height) * 0.72,
      D = Math.hypot(orbitContext.render.width, orbitContext.render.height),
      u = orbitContext.render.chaseSmooth(t),
      speed = Math.sin(Math.PI * t),
      beta = 0.94 * speed;
    orbitContext.render.context.save();
    orbitContext.render.context.fillStyle = "#030611";
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    let shadow = 0;
    if (horizon) {
      const R = 1.03 + 80 * Math.pow(1 - u, 3),
        sinA = Math.min(1, (1.5 * Math.sqrt(3) * Math.sqrt(1 - 1 / R)) / R),
        angle = R >= 1.5 ? Math.asin(sinA) : Math.PI - Math.asin(sinA);
      shadow = angle >= Math.PI / 2 ? D * 2 : F * Math.tan(angle);
      if (exit) shadow *= 0.85;
    }
    for (let i = 0; i < 280; i++) {
      const a =
          orbitContext.orbital.galaxyRandom(i * 7 + 2) *
          orbitContext.config.TAU,
        mu = orbitContext.orbital.galaxyRandom(i * 7 + 3) * 2 - 1,
        ab = (mu + beta) / (1 + beta * mu),
        theta = Math.acos(Math.max(-1, Math.min(1, ab)));
      if (theta > 1.48) continue;
      let rr = F * Math.tan(theta);
      if (horizon)
        rr = (rr + Math.sqrt(rr * rr + 4 * shadow * shadow * 0.7)) / 2;
      const x = cx + Math.cos(a) * rr,
        y = cy + Math.sin(a) * rr;
      if (
        x < -D ||
        x > orbitContext.render.width + D ||
        y < -D ||
        y > orbitContext.render.height + D
      )
        continue;
      const doppler = Math.sqrt(1 - beta * beta) / (1 - beta * ab),
        len = speed * (5 + rr * 0.32),
        k = Math.max(0, rr - len);
      orbitContext.render.context.strokeStyle =
        "hsla(" +
        Math.max(
          15,
          Math.min(235, 170 + Math.log(Math.max(0.1, doppler)) * 65),
        ) +
        " 85% 85% / " +
        Math.min(0.95, 0.25 + doppler * 0.2) +
        ")";
      orbitContext.render.context.lineWidth =
        0.6 + orbitContext.orbital.galaxyRandom(i * 7 + 4) * 1.4;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(
        cx + Math.cos(a) * k,
        cy + Math.sin(a) * k,
      );
      orbitContext.render.context.lineTo(x, y);
      orbitContext.render.context.stroke();
    }
    if (horizon) {
      const r = Math.max(2, shadow);
      if (r < D * 1.5) {
        const g = orbitContext.render.context.createRadialGradient(
          cx,
          cy,
          r * 0.98,
          cx,
          cy,
          r * 1.65,
        );
        g.addColorStop(0, "#fff3ce");
        g.addColorStop(0.08, exit ? "#b8edff" : "#ffbd65");
        g.addColorStop(0.3, "#c05a2488");
        g.addColorStop(1, "#00000000");
        orbitContext.render.context.fillStyle = g;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          cx,
          cy,
          r * 1.65,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
        orbitContext.render.context.strokeStyle = "#ffe4b0";
        orbitContext.render.context.lineWidth = Math.max(1, r * 0.015);
        orbitContext.render.context.beginPath();
        orbitContext.render.context.ellipse(
          cx,
          cy,
          r * 1.6,
          r * 1.08,
          -0.18,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
      orbitContext.render.context.fillStyle = "#000";
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(cx, cy, r, 0, orbitContext.config.TAU);
      orbitContext.render.context.fill();
    } else {
      const r =
        2 +
        Math.min(orbitContext.render.width, orbitContext.render.height) *
          0.12 *
          Math.pow(u, 4);
      orbitContext.render.drawStellarBody(
        { x: cx, y: cy },
        r,
        0,
        destination.id,
      );
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + t * 0.5,
          rr = r * (2 + i * 0.65);
        orbitContext.render.context.fillStyle = [
          "#86b9e9",
          "#c58b6c",
          "#a6c98c",
        ][i % 3];
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          cx + Math.cos(a) * rr,
          cy + Math.sin(a) * rr * 0.42,
          Math.max(0.6, r * 0.09),
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
      }
    }
    const pr =
        Math.min(orbitContext.render.width, orbitContext.render.height) * 0.23,
      py = orbitContext.render.height * 0.91;
    const g = orbitContext.render.context.createRadialGradient(
      cx - pr * 0.35,
      py - pr * 0.55,
      pr * 0.08,
      cx,
      py,
      pr,
    );
    g.addColorStop(0, "#b4d7e9");
    g.addColorStop(0.45, "#427c9e");
    g.addColorStop(1, "#081322");
    orbitContext.render.context.fillStyle = g;
    orbitContext.render.context.beginPath();
    orbitContext.render.context.arc(cx, py, pr, 0, orbitContext.config.TAU);
    orbitContext.render.context.fill();
    orbitContext.render.context.strokeStyle = "#8bd8ff88";
    orbitContext.render.context.lineWidth = 2;
    orbitContext.render.context.stroke();
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawWarp = function drawWarp() {
    const run = orbitContext.orbital.warpRun,
      p = run.planet,
      t = Math.min(8, run.age),
      a = orbitContext.render.chaseSmooth(t / 1.3),
      b = orbitContext.render.chaseSmooth((t - 6.7) / 1.3),
      flight = orbitContext.render.chaseSmooth(t / 8);
    p.x = run.from.x + (run.to.x - run.from.x) * flight;
    p.y = run.from.y + (run.to.y - run.from.y) * flight;
    orbitContext.render.cameraZoom = run.zoom + (1 - run.zoom) * flight;
    orbitContext.render.cameraX =
      run.camX * (1 - a) -
      (p.x - orbitContext.render.center.x) * orbitContext.render.cameraZoom * a;
    orbitContext.render.cameraY =
      run.camY * (1 - a) -
      (p.y - orbitContext.render.center.y) * orbitContext.render.cameraZoom * a;
    orbitContext.render.draw();
    orbitContext.render.context.save();
    orbitContext.render.context.globalAlpha = 1;
    const layer = Math.min(a, 1 - b);
    if (layer > 0) {
      if (!run.chaseCanvas) {
        run.chaseCanvas = document.createElement("canvas");
      }
      const c = run.chaseCanvas;
      c.width = orbitContext.render.width;
      c.height = orbitContext.render.height;
      const original = orbitContext.render.context;
      /* render directly with fade via existing canvas compositing */ orbitContext.render.context.globalAlpha =
        layer;
      orbitContext.render.chaseView(t / 8, p, run.destination);
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawCosmosCached = function drawCosmosCached() {
    const key = [
      orbitContext.render.width,
      orbitContext.render.height,
      orbitContext.campaign.systemNumber,
      orbitContext.audio.conquestStage(),
      orbitContext.campaign.inverseUniverse,
    ].join(":");
    if (
      !orbitContext.render.cosmosCache ||
      key !== orbitContext.render.cosmosKey ||
      performance.now() - orbitContext.render.cosmosAt > 1000
    ) {
      orbitContext.render.cosmosKey = key;
      orbitContext.render.cosmosAt = performance.now();
      orbitContext.render.drawCosmos();
      if (!orbitContext.render.cosmosCache)
        orbitContext.render.cosmosCache = document.createElement("canvas");
      if (
        orbitContext.render.cosmosCache.width !==
          orbitContext.render.canvas.width ||
        orbitContext.render.cosmosCache.height !==
          orbitContext.render.canvas.height
      ) {
        orbitContext.render.cosmosCache.width =
          orbitContext.render.canvas.width;
        orbitContext.render.cosmosCache.height =
          orbitContext.render.canvas.height;
      }
      orbitContext.render.cosmosCache
        .getContext("2d")
        .drawImage(orbitContext.render.canvas, 0, 0);
      return;
    }
    orbitContext.render.context.drawImage(
      orbitContext.render.cosmosCache,
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
  };

  orbitContext.render.drawCosmos = function drawCosmos() {
    const visualTime =
      orbitContext.campaign.elapsed +
      (orbitContext.session.ideationActive
        ? 0
        : orbitContext.render.visualTimeOffset);
    const visual = orbitContext.session.ideationActive
      ? orbitContext.session.visualSettings
      : orbitContext.session.gameVisualSettings;
    const progression = orbitContext.audio.conquestStage();
    const intensity = 1 - Math.exp(-progression * 0.115);
    const evolution = Math.log2(1 + progression);
    const world = orbitContext.audio.worldState(),
      phase = orbitContext.audio.dramaticPhase();
    const beatPulse =
      orbitContext.audio.musicEnabled &&
      orbitContext.audio.context &&
      orbitContext.audio.context.state === "running"
        ? Math.pow(1 - (orbitContext.audio.beatIndex % 8) / 8, 2)
        : 0;
    const pulse =
      0.5 +
      0.5 *
        Math.sin(
          (visualTime *
            (orbitContext.audio.musicEnabled ? 2.4 : 1.2) *
            visual.motion) /
            100,
        ) +
      (visual.sync && orbitContext.audio.musicEnabled
        ? (beatPulse * visual.beat) / 180
        : 0);
    const scoreFlash = Math.max(
      0,
      1 - (orbitContext.campaign.elapsed - orbitContext.audio.scoreImpact) * 2,
    );
    const chapter = world.chapter,
      palette = (255 + chapter * 37 + visual.hue) % 360;
    const bg = orbitContext.render.context.createLinearGradient(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    bg.addColorStop(0, "#070c1c");
    bg.addColorStop(
      1,
      intensity > 0.35
        ? "hsl(" + ((268 + progression * 11 + visual.hue) % 360) + " 65% 13%)"
        : "#0a1023",
    );
    orbitContext.render.context.fillStyle = bg;
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    if (scoreFlash > 0) {
      orbitContext.render.context.fillStyle =
        "rgba(145,190,255," + scoreFlash * 0.12 + ")";
      orbitContext.render.context.fillRect(
        0,
        0,
        orbitContext.render.width,
        orbitContext.render.height,
      );
    }
    if (intensity > 0.05) {
      const clouds = [
        [-0.15, 0.23, "165,42,255"],
        [0.92, 0.7, "0,221,255"],
        [0.48, 0.15, "255,32,177"],
      ];
      clouds.forEach(([cx, cy, rgb], i) => {
        const x =
            orbitContext.render.width *
            (cx + 0.06 * Math.sin(visualTime * 0.04 + i)),
          y =
            orbitContext.render.height *
            (cy + 0.07 * Math.cos(visualTime * 0.03 + i));
        const rad =
            Math.max(orbitContext.render.width, orbitContext.render.height) *
            (0.35 + i * 0.07),
          g = orbitContext.render.context.createRadialGradient(
            x,
            y,
            0,
            x,
            y,
            rad,
          );
        g.addColorStop(
          0,
          "hsla(" +
            ((palette + i * 42 + visualTime * 0.12) % 360) +
            " " +
            Math.min(100, 70 + evolution * 5) +
            "% 54% / " +
            (intensity * (0.17 + 0.075 * pulse) * visual.glow) / 100 +
            ")",
        );
        g.addColorStop(1, "rgba(" + rgb + ",0)");
        orbitContext.render.context.fillStyle = g;
        orbitContext.render.context.fillRect(
          0,
          0,
          orbitContext.render.width,
          orbitContext.render.height,
        );
      });
    }
    for (const star of orbitContext.render.stars) {
      const twinkle =
        intensity *
        (0.28 + 0.24 * Math.sin(visualTime * (0.8 + star.r) + star.x * 0.05));
      orbitContext.render.context.globalAlpha = Math.min(0.9, star.a + twinkle);
      orbitContext.render.context.fillStyle =
        intensity > 0.5 && star.x % 3 < 1 ? "#e0a0ff" : "#d7e7ff";
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        star.x,
        star.y,
        star.r * (1 + intensity * 0.4),
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
    }
    orbitContext.render.context.globalAlpha = 1;
    if (intensity > 0.22) {
      orbitContext.render.context.save();
      orbitContext.render.context.translate(
        orbitContext.render.center.x,
        orbitContext.render.center.y,
      );
      orbitContext.render.context.rotate(visualTime * 0.012);
      const rings = Math.min(5, 2 + Math.floor(evolution / 2));
      for (let i = 0; i < rings; i++) {
        const r = (105 + i * 65) * orbitContext.render.scale,
          alpha = (intensity - 0.18) * (0.07 + 0.025 * pulse);
        orbitContext.render.context.strokeStyle =
          "rgba(" + (i % 2 ? "65,240,255" : "225,78,255") + "," + alpha + ")";
        orbitContext.render.context.lineWidth = 1 + intensity;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.ellipse(
          0,
          0,
          r,
          r * 0.78,
          0,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
      orbitContext.render.context.restore();
    }
    // Gentle traveling ultraviolet waves, never full-screen flashes.
    if (progression >= 2) {
      const count = Math.min(3, 1 + Math.floor(evolution / 2));
      for (let j = 0; j < count; j++) {
        const period = 5.5 + j * 0.75,
          phase = (visualTime / period + j * 0.37) % 1;
        const x =
            orbitContext.render.center.x +
            Math.sin(j * 2.4) * orbitContext.render.width * 0.27,
          y =
            orbitContext.render.center.y +
            Math.cos(j * 1.9) * orbitContext.render.height * 0.22;
        orbitContext.render.context.strokeStyle =
          "rgba(" +
          (j % 2 ? "35,195,255" : "185,75,255") +
          "," +
          (1 - phase) * intensity * 0.15 +
          ")";
        orbitContext.render.context.lineWidth = 2 + intensity * 3;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          x,
          y,
          (30 +
            phase *
              Math.max(orbitContext.render.width, orbitContext.render.height) *
              0.55) *
            orbitContext.render.scale,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
    }
    // A starfield distortion around gravity wells, bounded to a few nearby stars.
    if (progression >= 20) {
      for (const p of orbitContext.campaign.planets) {
        const influence = orbitContext.simulation.radius(p) * 2.6;
        orbitContext.render.context.strokeStyle =
          "rgba(158,132,255," + intensity * 0.09 + ")";
        orbitContext.render.context.lineWidth = 1;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          p.x,
          p.y,
          influence,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
    }
    // Each captured planet releases a slowly expanding chromatic wave.
    orbitContext.render.captureWaves = orbitContext.render.captureWaves
      .filter(
        (w) =>
          orbitContext.campaign.elapsed >= w.at &&
          orbitContext.campaign.elapsed - w.at < 4,
      )
      .slice(-4);
    for (const w of orbitContext.render.captureWaves) {
      const age = orbitContext.campaign.elapsed - w.at,
        fade = Math.pow(1 - age / 4, 1.5);
      orbitContext.render.context.strokeStyle =
        "hsla(" + w.hue + " 100% 68% / " + fade * 0.48 + ")";
      orbitContext.render.context.lineWidth = 1.5 + fade * 5;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        w.x,
        w.y,
        (16 + age * 105) * orbitContext.render.scale,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
    // New families of flowing geometry continue unlocking as the campaign grows.
    if (progression >= 5) {
      const strands = Math.min(4, 2 + (chapter % 3));
      orbitContext.render.context.save();
      orbitContext.render.context.translate(
        orbitContext.render.center.x,
        orbitContext.render.center.y,
      );
      for (let k = 0; k < strands; k++) {
        orbitContext.render.context.beginPath();
        const phase =
          visualTime * (0.05 + k * 0.006) +
          (k * orbitContext.config.TAU) / strands;
        for (let j = 0; j <= 65; j++) {
          const a = (j / 65) * orbitContext.config.TAU * 1.7 + phase;
          const symmetry = 3 + world.mood * 2,
            fold = Math.sin(
              a * symmetry + visualTime * (0.12 + 0.03 * world.mood),
            );
          const r =
            (65 +
              j * 2.5 +
              (12 + Math.min(24, world.growth)) *
                (phase === 3 ? 1.4 : 1) *
                fold +
              8 * Math.sin(a * (symmetry + 2) - visualTime * 0.11)) *
            orbitContext.render.scale;
          const warp =
            0.7 + 0.14 * Math.sin(a * 2 + visualTime * 0.09 + world.seed);
          const x = Math.cos(a) * r,
            y = Math.sin(a) * r * warp;
          j
            ? orbitContext.render.context.lineTo(x, y)
            : orbitContext.render.context.moveTo(x, y);
        }
        orbitContext.render.context.strokeStyle =
          "hsla(" +
          ((palette + k * 19 + world.mood * 7) % 360) +
          " 100% 66% / " +
          Math.min(
            0.29,
            (0.045 + evolution * 0.024) *
              (phase === 3 ? 1.55 : phase === 4 ? 0.7 : 1),
          ) +
          ")";
        orbitContext.render.context.lineWidth = 1.2;
        orbitContext.render.context.stroke();
      }
      orbitContext.render.context.restore();
    }
    if (orbitContext.session.transition > 0) {
      const phase = 1 - orbitContext.session.transition / 3;
      orbitContext.render.context.strokeStyle =
        "rgba(155,110,255," +
        Math.min(0.28, orbitContext.session.transition * 0.08) +
        ")";
      orbitContext.render.context.lineWidth = 3;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        orbitContext.render.center.x,
        orbitContext.render.center.y,
        Math.max(0, phase) *
          Math.max(orbitContext.render.width, orbitContext.render.height) *
          0.9,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
  };

  orbitContext.render.resetRenderFrame = function resetRenderFrame() {
    orbitContext.render.context.setTransform(1, 0, 0, 1, 0, 0);
    orbitContext.render.context.globalAlpha = 1;
    orbitContext.render.context.globalCompositeOperation = "source-over";
    orbitContext.render.context.shadowBlur = 0;
    orbitContext.render.context.clearRect(
      0,
      0,
      orbitContext.render.canvas.width,
      orbitContext.render.canvas.height,
    );
    orbitContext.render.context.fillStyle = "#070c1c";
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.canvas.width,
      orbitContext.render.canvas.height,
    );
    orbitContext.render.context.setTransform(
      orbitContext.render.pixelRatio,
      0,
      0,
      orbitContext.render.pixelRatio,
      0,
      0,
    );
  };

  orbitContext.render.resistanceMark = function resistanceMark(p, r) {
    if (!p.cubeResistant) return;
    const d = Math.max(
      r * 0.48,
      5 / Math.max(0.009, orbitContext.render.cameraZoom),
    );
    orbitContext.render.context.save();
    orbitContext.render.context.fillStyle = "#ffffff";
    orbitContext.render.context.strokeStyle = "#68788b";
    orbitContext.render.context.lineWidth =
      1 / Math.max(0.009, orbitContext.render.cameraZoom);
    orbitContext.render.context.beginPath();
    orbitContext.render.context.moveTo(p.x, p.y - d);
    orbitContext.render.context.lineTo(p.x + d, p.y);
    orbitContext.render.context.lineTo(p.x, p.y + d);
    orbitContext.render.context.lineTo(p.x - d, p.y);
    orbitContext.render.context.closePath();
    orbitContext.render.context.fill();
    orbitContext.render.context.stroke();
    orbitContext.render.context.restore();
  };

  orbitContext.render.cubePlanet = function cubePlanet(p) {
    return (p.cubeInfection || 0) >= 75;
  };

  orbitContext.render.squareAngle = function squareAngle(p) {
    return orbitContext.render.axialAngle(p.id, 60, 180);
  };

  orbitContext.render.planetOutline = function planetOutline(p, r, f = 1) {
    if (!orbitContext.render.cubePlanet(p)) {
      orbitContext.render.context.arc(
        p.x,
        p.y,
        r,
        -Math.PI / 2,
        -Math.PI / 2 + orbitContext.config.TAU * f,
      );
      return;
    }
    const d = r,
      ang = orbitContext.render.squareAngle(p),
      c = Math.cos(ang),
      sn = Math.sin(ang),
      pts = [
        [0, -d],
        [d, -d],
        [d, d],
        [-d, d],
        [-d, -d],
        [0, -d],
      ],
      lengths = [d, 2 * d, 2 * d, 2 * d, d];
    const point = (x, y) => [p.x + x * c - y * sn, p.y + x * sn + y * c];
    let left = 8 * d * Math.max(0, Math.min(1, f));
    orbitContext.render.context.moveTo(...point(...pts[0]));
    for (let i = 0; i < 5 && left > 0; i++) {
      const t = Math.min(1, left / lengths[i]);
      orbitContext.render.context.lineTo(
        ...point(
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t,
        ),
      );
      left -= lengths[i];
    }
    if (f >= 1) orbitContext.render.context.closePath();
  };

  orbitContext.render.drawCubePlanet = function drawCubePlanet(p, r) {
    orbitContext.render.context.save();
    orbitContext.render.context.translate(p.x, p.y);
    orbitContext.render.context.rotate(orbitContext.render.squareAngle(p));
    const d = r,
      z = Math.max(0.009, orbitContext.render.cameraZoom),
      g = orbitContext.render.context.createLinearGradient(-d, -d, d, d);
    g.addColorStop(0, "#292832");
    g.addColorStop(0.24, "#15151d");
    g.addColorStop(0.65, "#030408");
    g.addColorStop(1, "#101019");
    orbitContext.render.context.fillStyle = g;
    orbitContext.render.context.fillRect(-d, -d, 2 * d, 2 * d);
    orbitContext.render.context.lineWidth = Math.min(d * 0.15, 1.5 / z);
    orbitContext.render.context.strokeStyle = "#858090";
    orbitContext.render.context.strokeRect(-d, -d, 2 * d, 2 * d);
    if (d * z >= 5) {
      orbitContext.render.context.save();
      orbitContext.render.context.beginPath();
      orbitContext.render.context.rect(-d, -d, 2 * d, 2 * d);
      orbitContext.render.context.clip();
      orbitContext.render.context.lineWidth = Math.min(d * 0.045, 0.7 / z);
      orbitContext.render.context.strokeStyle = "#5c586b88";
      orbitContext.render.context.beginPath();
      for (let i = -3; i <= 3; i++) {
        const k = i * d * 0.48;
        orbitContext.render.context.moveTo(-d, -d + k);
        orbitContext.render.context.lineTo(d, d + k);
      }
      orbitContext.render.context.stroke();
      const q = d * 0.76;
      orbitContext.render.context.strokeStyle = "#777184";
      orbitContext.render.context.strokeRect(-q, -q, 2 * q, 2 * q);
      orbitContext.render.context.strokeStyle = "#80709b";
      orbitContext.render.context.beginPath();
      for (const sign of [-1, 1]) {
        orbitContext.render.context.moveTo(sign * q, -q * 0.4);
        orbitContext.render.context.lineTo(sign * q * 0.42, -q * 0.4);
        orbitContext.render.context.lineTo(sign * q * 0.42, q * 0.4);
        orbitContext.render.context.lineTo(sign * q, q * 0.4);
      }
      orbitContext.render.context.stroke();
      orbitContext.render.context.restore();
    }
    orbitContext.render.context.lineWidth = Math.min(d * 0.12, 1.3 / z);
    orbitContext.render.context.strokeStyle = "#aaa4b4";
    orbitContext.render.context.beginPath();
    orbitContext.render.context.moveTo(-d, d);
    orbitContext.render.context.lineTo(-d, -d);
    orbitContext.render.context.lineTo(d, -d);
    orbitContext.render.context.stroke();
    orbitContext.render.context.restore();
  };

  orbitContext.render.paintSphere = function paintSphere(p, r) {
    if (
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      orbitContext.render.celestialPlanet(p, r)
    )
      return true;
    if (orbitContext.render.cubePlanet(p)) {
      orbitContext.render.drawCubePlanet(p, r);
      return true;
    }
    if (
      orbitContext.render.orbitLite ||
      !orbitContext.render.sphere3D ||
      orbitContext.render.sphereFailed
    )
      return false;
    try {
      orbitContext.render.sphere3D.paint(p, r);
      return true;
    } catch (e) {
      orbitContext.render.sphereFailed = true;
      return false;
    }
  };

  orbitContext.render.galaxyBlend = function galaxyBlend() {
    const u = Math.max(
      0,
      Math.min(1, (0.22 - orbitContext.render.cameraZoom) / 0.15),
    );
    return u * u * (3 - 2 * u);
  };

  orbitContext.render.galaxyProjection = function galaxyProjection() {
    const f = orbitContext.render.galaxyBlend(),
      home =
        orbitContext.orbital.galaxyStars.find(
          (q) => q.id === orbitContext.campaign.systemNumber,
        ) || orbitContext.orbital.galaxyStars[0],
      z = Math.max(
        Math.min(orbitContext.render.width, orbitContext.render.height) / 42,
        Math.max(orbitContext.render.width, orbitContext.render.height) *
          orbitContext.render.cameraZoom *
          (1 - f) +
          (Math.min(orbitContext.render.width, orbitContext.render.height) /
            42) *
            f,
      );
    return {
      z,
      x:
        (orbitContext.render.center.x +
          orbitContext.render.cameraX -
          home.dx *
            Math.max(orbitContext.render.width, orbitContext.render.height) *
            orbitContext.render.cameraZoom) *
          (1 - f) +
        (orbitContext.render.width / 2) * f,
      y:
        (orbitContext.render.center.y +
          orbitContext.render.cameraY -
          home.dy *
            Math.max(orbitContext.render.width, orbitContext.render.height) *
            orbitContext.render.cameraZoom) *
          (1 - f) +
        (orbitContext.render.height / 2) * f,
    };
  };

  orbitContext.render.galaxyMapPoint = function galaxyMapPoint(st) {
    const p = orbitContext.render.galaxyProjection();
    return { x: p.x + st.dx * p.z, y: p.y + st.dy * p.z };
  };

  orbitContext.render.drawGalaxySafe = function drawGalaxySafe(blend = 1) {
    if (blend === 1) orbitContext.render.resetRenderFrame();
    orbitContext.render.context.save();
    orbitContext.render.context.globalAlpha = blend;
    orbitContext.render.context.fillStyle = "#030610";
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    for (const st of orbitContext.render.stars) {
      orbitContext.render.context.fillStyle = "#65728c";
      orbitContext.render.context.fillRect(st.x, st.y, 1, 1);
    }
    const p = orbitContext.render.galaxyProjection(),
      z = p.z;
    orbitContext.render.context.drawImage(
      orbitContext.render.galaxyTexture(),
      p.x - (512 * z) / 25,
      p.y - (512 * z) / 25,
      (1024 * z) / 25,
      (1024 * z) / 25,
    );
    for (const st of orbitContext.orbital.galaxyStars) {
      const q = orbitContext.render.galaxyMapPoint(st),
        active = st.id === orbitContext.campaign.systemNumber,
        claimed = orbitContext.campaign.claimedStars.has(st.id);
      orbitContext.render.context.fillStyle = claimed
        ? "#38aaff"
        : active
          ? "#fff4c0"
          : "#e8d4b4";
      orbitContext.render.context.shadowColor =
        orbitContext.render.context.fillStyle;
      orbitContext.render.context.shadowBlur = active || claimed ? 12 : 3;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        q.x,
        q.y,
        active ? 5 : claimed ? 3.5 : 2.8,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
      orbitContext.render.context.shadowBlur = 0;
      if (active || orbitContext.orbital.warpDestination?.id === st.id) {
        orbitContext.render.context.strokeStyle = "#fff2b0";
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          q.x,
          q.y,
          9,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.font = "11px system-ui";
        orbitContext.render.context.textAlign = "center";
        orbitContext.render.context.fillText(
          st.name + (active ? " · ACTIVE" : " · SELECTED"),
          q.x,
          q.y + 22,
        );
      }
    }
    orbitContext.render.context.fillStyle = "#b9d8ef";
    orbitContext.render.context.textAlign = "center";
    orbitContext.render.context.font = "bold 14px system-ui";
    orbitContext.render.context.fillText(
      orbitContext.campaign.inverseUniverse
        ? "INVERSION · DISPERSION"
        : "GALACTIC ATLAS · CONVERGENCE",
      orbitContext.render.width / 2,
      100,
    );
    orbitContext.render.context.font = "11px system-ui";
    orbitContext.render.context.fillText(
      orbitContext.campaign.claimedStars.size +
        " / " +
        orbitContext.orbital.galaxyStars.length +
        (orbitContext.campaign.inverseUniverse
          ? " systems liberated"
          : " systems conquered"),
      orbitContext.render.width / 2,
      117,
    );
    orbitContext.render.context.save();
    orbitContext.render.context.translate(p.x, p.y);
    const rr = 14 + 3 * Math.sin(performance.now() / 700);
    orbitContext.render.context.rotate(-0.35);
    const hg = orbitContext.render.context.createRadialGradient(
      0,
      0,
      4,
      0,
      0,
      rr * 2.5,
    );
    hg.addColorStop(
      0,
      orbitContext.campaign.inverseUniverse ? "#ffffff" : "#000000",
    );
    hg.addColorStop(
      0.3,
      orbitContext.campaign.inverseUniverse ? "#a7eaff" : "#ffdc8a",
    );
    hg.addColorStop(1, "#ff8a3200");
    orbitContext.render.context.fillStyle = hg;
    orbitContext.render.context.beginPath();
    orbitContext.render.context.ellipse(
      0,
      0,
      rr * 2.5,
      rr * 1.3,
      0,
      0,
      orbitContext.config.TAU,
    );
    orbitContext.render.context.fill();
    orbitContext.render.context.fillStyle = orbitContext.campaign
      .inverseUniverse
      ? "#ffffff"
      : "#000000";
    orbitContext.render.context.beginPath();
    orbitContext.render.context.arc(0, 0, 8, 0, orbitContext.config.TAU);
    orbitContext.render.context.fill();
    orbitContext.render.context.restore();
    orbitContext.render.context.fillStyle = orbitContext.campaign
      .inverseUniverse
      ? "#b9efff"
      : "#ffdda0";
    orbitContext.render.context.font = "10px system-ui";
    orbitContext.render.context.fillText(
      orbitContext.orbital.warpArmed
        ? orbitContext.campaign.inverseUniverse
          ? "WHITE HOLE · WARP TO RETURN"
          : "SINGULARITY · WARP TO ENTER"
        : orbitContext.campaign.inverseUniverse
          ? "WHITE HOLE · ARM WARP"
          : "SINGULARITY · ARM WARP",
      p.x,
      p.y + 32,
    );
    orbitContext.render.context.restore();
  };

  orbitContext.render.reportOrbitRenderError = function reportOrbitRenderError(
    err,
  ) {
    orbitContext.render.orbitRenderErrors++;
    if (
      orbitContext.render.orbitRenderErrors === 1 ||
      orbitContext.render.orbitRenderErrors % 120 === 0
    )
      console.error("Orbit render recovery", err);
    const el = document.getElementById("version");
    if (el)
      el.title =
        "Render errors: " +
        orbitContext.render.orbitRenderErrors +
        " · " +
        String(err.message || err);
  };

  orbitContext.render.recoverLocalView = function recoverLocalView() {
    orbitContext.render.resetRenderFrame();
    orbitContext.render.context.fillStyle = "#070c1c";
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    orbitContext.render.context.save();
    orbitContext.render.context.translate(
      orbitContext.render.center.x + orbitContext.render.cameraX,
      orbitContext.render.center.y + orbitContext.render.cameraY,
    );
    orbitContext.render.context.scale(
      orbitContext.render.cameraZoom,
      orbitContext.render.cameraZoom,
    );
    orbitContext.render.context.translate(
      -orbitContext.render.center.x,
      -orbitContext.render.center.y,
    );
    orbitContext.render.context.fillStyle = "#ffcb78";
    orbitContext.render.context.beginPath();
    orbitContext.render.context.arc(
      orbitContext.render.center.x,
      orbitContext.render.center.y,
      Math.max(4, orbitContext.simulation.sunRadius()),
      0,
      orbitContext.config.TAU,
    );
    orbitContext.render.context.fill();
    for (const p of orbitContext.campaign.planets) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      orbitContext.render.context.fillStyle =
        p.owner === "player"
          ? "#459eff"
          : p.owner === "enemy"
            ? "#ff586a"
            : "#aab5c8";
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        p.x,
        p.y,
        Math.max(3, orbitContext.simulation.radius(p)),
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
      orbitContext.render.context.fillStyle = "#fff";
      orbitContext.render.context.font = "12px system-ui";
      orbitContext.render.context.textAlign = "center";
      orbitContext.render.context.fillText(
        p.name + " · " + Math.floor(p.units),
        p.x,
        p.y - orbitContext.simulation.radius(p) - 5,
      );
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawLayerTest = function drawLayerTest() {
    orbitContext.render.resetRenderFrame();
    if (orbitContext.render.layerTest === 4) orbitContext.render.drawCosmos();
    else {
      orbitContext.render.context.fillStyle = "#080d20";
      orbitContext.render.context.fillRect(
        0,
        0,
        orbitContext.render.width,
        orbitContext.render.height,
      );
    }
    orbitContext.render.context.save();
    orbitContext.render.context.translate(
      orbitContext.render.center.x + orbitContext.render.cameraX,
      orbitContext.render.center.y + orbitContext.render.cameraY,
    );
    orbitContext.render.context.scale(
      orbitContext.render.cameraZoom,
      orbitContext.render.cameraZoom,
    );
    orbitContext.render.context.translate(
      -orbitContext.render.center.x,
      -orbitContext.render.center.y,
    );
    if (orbitContext.render.layerTest === 5)
      orbitContext.render.drawNeighbors();
    if (orbitContext.render.layerTest >= 2)
      orbitContext.render.drawStellarBody(
        orbitContext.render.center,
        orbitContext.simulation.sunRadius(),
        orbitContext.campaign.sunAbsorbed,
        orbitContext.campaign.systemNumber,
      );
    if (orbitContext.render.layerTest === 6) {
      for (const p of orbitContext.campaign.planets) {
        if (!p.orbit || p.moonHost) continue;
        orbitContext.render.context.beginPath();
        for (let j = 0; j <= 48; j++) {
          const q = orbitContext.orbital.orbitPoint(
            p,
            (j * orbitContext.config.TAU) / 48,
          );
          j
            ? orbitContext.render.context.lineTo(q.x, q.y)
            : orbitContext.render.context.moveTo(q.x, q.y);
        }
        orbitContext.render.context.closePath();
        orbitContext.render.context.strokeStyle = "#6e83ae24";
        orbitContext.render.context.stroke();
      }
    }
    for (const p of orbitContext.campaign.planets) {
      const r = orbitContext.simulation.radius(p);
      if (orbitContext.render.layerTest === 7) {
        orbitContext.render.context.shadowColor =
          orbitContext.config.colors[p.owner];
        orbitContext.render.context.shadowBlur = 10;
        orbitContext.render.context.strokeStyle =
          orbitContext.config.colors[p.owner];
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          p.x,
          p.y,
          r,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.shadowBlur = 0;
        const g = orbitContext.render.context.createRadialGradient(
          p.x,
          p.y,
          r * 0.82,
          p.x,
          p.y,
          r * 1.65,
        );
        g.addColorStop(0, "#49caffbb");
        g.addColorStop(1, "#00000000");
        orbitContext.render.context.fillStyle = g;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          p.x,
          p.y,
          r * 1.65,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
      }
      if (
        orbitContext.render.layerTest >= 3 &&
        orbitContext.render.paintSphere(p, r)
      )
        continue;
      orbitContext.render.context.fillStyle =
        orbitContext.config.colors[p.owner];
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(p.x, p.y, r, 0, orbitContext.config.TAU);
      orbitContext.render.context.fill();
    }
    for (const o of orbitContext.campaign.resources) {
      orbitContext.render.context.fillStyle = "#8ba6bf";
      orbitContext.render.context.fillRect(o.x - 2, o.y - 2, 4, 4);
    }
    for (const s of orbitContext.campaign.ships) {
      orbitContext.render.context.fillStyle =
        orbitContext.config.colors[s.owner];
      orbitContext.render.context.fillRect(s.x - 1, s.y - 1, 2, 2);
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawNebula = function drawNebula() {
    if (
      !orbitContext.render.nebulaImage.complete ||
      !orbitContext.render.nebulaImage.naturalWidth
    )
      return false;
    const key = orbitContext.render.width + ":" + orbitContext.render.height;
    if (
      !orbitContext.render.nebulaCache ||
      orbitContext.render.nebulaKey !== key
    ) {
      orbitContext.render.nebulaKey = key;
      orbitContext.render.nebulaCache = document.createElement("canvas");
      orbitContext.render.nebulaCache.width = Math.max(
        1,
        Math.round(orbitContext.render.width),
      );
      orbitContext.render.nebulaCache.height = Math.max(
        1,
        Math.round(orbitContext.render.height),
      );
      const c = orbitContext.render.nebulaCache.getContext("2d"),
        k =
          Math.max(
            orbitContext.render.width /
              orbitContext.render.nebulaImage.naturalWidth,
            orbitContext.render.height /
              orbitContext.render.nebulaImage.naturalHeight,
          ) * 1.12,
        w = orbitContext.render.nebulaImage.naturalWidth * k,
        h = orbitContext.render.nebulaImage.naturalHeight * k;
      c.fillStyle = "#080d20";
      c.fillRect(0, 0, orbitContext.render.width, orbitContext.render.height);
      c.globalAlpha = 0.78;
      c.drawImage(
        orbitContext.render.nebulaImage,
        (orbitContext.render.width - w) / 2,
        (orbitContext.render.height - h) / 2,
        w,
        h,
      );
      c.globalAlpha = 1;
    }
    orbitContext.render.context.drawImage(
      orbitContext.render.nebulaCache,
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    return true;
  };

  orbitContext.render.axialAngle = function axialAngle(
    id,
    min = 60,
    max = 180,
  ) {
    const n = Number(id) || 0;
    const a = orbitContext.orbital.galaxyRandom(n * 13 + 41),
      b = orbitContext.orbital.galaxyRandom(n * 17 + 73);
    return (
      a * orbitContext.config.TAU +
      ((orbitContext.campaign.elapsed * orbitContext.config.TAU) /
        (min + (max - min) * b)) *
        (a < 0.5 ? -1 : 1)
    );
  };

  orbitContext.render.celestialSprite = function celestialSprite(
    atlas,
    key,
    x,
    y,
    size,
    angle = 0,
  ) {
    const a = orbitContext.render.celestialAtlases.get(atlas),
      f = a?.frames?.[key]?.frame;
    if (
      !f ||
      a.failed ||
      !a.image.complete ||
      !a.image.naturalWidth ||
      ![x, y, size, angle, f.x, f.y, f.w, f.h].every(Number.isFinite) ||
      size <= 0 ||
      f.w <= 0 ||
      f.h <= 0 ||
      f.x < 0 ||
      f.y < 0 ||
      f.x + f.w > a.image.naturalWidth ||
      f.y + f.h > a.image.naturalHeight
    )
      return false;
    orbitContext.render.context.save();
    try {
      orbitContext.render.context.translate(x, y);
      orbitContext.render.context.rotate(angle);
      orbitContext.render.context.drawImage(
        a.image,
        f.x,
        f.y,
        f.w,
        f.h,
        -size / 2,
        -size / 2,
        size,
        size,
      );
      return true;
    } catch (err) {
      a.failed = true;
      console.warn("Orbit sprite fallback", atlas, err);
      return false;
    } finally {
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.celestialPlanet = function celestialPlanet(p, r) {
    const id =
        (p.id || 0) + (p.systemId || orbitContext.campaign.systemNumber) * 1009,
      angle = orbitContext.render.axialAngle(id);
    if (orbitContext.render.cubePlanet(p))
      return orbitContext.render.celestialSprite(
        "PlanetStates",
        "assimilated_advanced",
        p.x,
        p.y,
        r * 2.35,
        orbitContext.render.squareAngle(p),
      );
    if (p.cubeResistant)
      return orbitContext.render.celestialSprite(
        "PlanetStates",
        "liberated_city",
        p.x,
        p.y,
        r * 2.35,
        angle,
      );
    if (p.moonHost)
      return orbitContext.render.celestialSprite(
        "SmallBodies",
        ["moon_rocky", "moon_ice", "moon_volcanic", "moon_crystal"][
          Math.abs(id) % 4
        ],
        p.x,
        p.y,
        r * 2.35,
        angle,
      );
    return orbitContext.render.celestialSprite(
      "Planets",
      orbitContext.render.orbitPlanetArt[
        Math.abs(id) % orbitContext.render.orbitPlanetArt.length
      ],
      p.x,
      p.y,
      r * 2.35,
      angle,
    );
  };

  orbitContext.render.celestialStar = function celestialStar(p, r, heat, id) {
    const name = orbitContext.simulation.stellarType(id).name.toLowerCase();
    const key =
      heat > 65
        ? "star_erupting_supergiant"
        : name.includes("binary")
          ? "star_binary_star"
          : name.includes("pulsar")
            ? "star_pulsar"
            : name.includes("blue")
              ? "star_blue_giant"
              : name.includes("white")
                ? "star_white_dwarf"
                : name.includes("neutron")
                  ? "star_neutron_star"
                  : name.includes("red")
                    ? name.includes("giant")
                      ? "star_red_giant"
                      : "star_red_dwarf"
                    : name.includes("black")
                      ? "star_black_hole"
                      : "star_yellow_dwarf";
    return orbitContext.render.celestialSprite(
      "Stars",
      key,
      p.x,
      p.y,
      r * (name.includes("binary") ? 4.5 : 3.1),
      orbitContext.render.axialAngle(id, 90, 240),
    );
  };

  orbitContext.render.drawAsset = function drawAsset(name, x, y, size) {
    const f = orbitContext.render.spriteFrames?.[name]?.frame;
    if (
      !f ||
      !orbitContext.render.spriteAtlas.complete ||
      !orbitContext.render.spriteAtlas.naturalWidth
    )
      return false;
    const ax = orbitContext.render.spriteAtlas.naturalWidth / 2048,
      ay = orbitContext.render.spriteAtlas.naturalHeight / 1280;
    orbitContext.render.context.drawImage(
      orbitContext.render.spriteAtlas,
      f.x * ax,
      f.y * ay,
      f.w * ax,
      f.h * ay,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
    return true;
  };

  orbitContext.render.resourceAsset = function resourceAsset(o) {
    const v = orbitContext.render.spriteVariants[o.type];
    return v ? v[Math.abs(Number(o.id) || 0) % v.length] : o.type;
  };

  orbitContext.render.drawResourceAsset = function drawResourceAsset(o, z, r) {
    const size = Math.max(24 / z, r * 3.2);
    const angle = orbitContext.render.axialAngle(o.id, 20, 90);
    if (
      !(
        ["fleet", "boost", "gravity"].includes(o.type) &&
        orbitContext.render.celestialSprite(
          "SmallBodies",
          ["asteroid_rocky", "asteroid_lava", "body_metallic", "body_carbon"][
            Math.abs(Number(o.id) || 0) % 4
          ],
          o.x,
          o.y,
          size,
          angle,
        )
      )
    ) {
      orbitContext.render.context.save();
      orbitContext.render.context.translate(o.x, o.y);
      orbitContext.render.context.rotate(angle);
      const ok = orbitContext.render.drawAsset(
        orbitContext.render.resourceAsset(o),
        0,
        0,
        size,
      );
      orbitContext.render.context.restore();
      if (!ok) return false;
    }
    if (o.target) {
      orbitContext.render.context.strokeStyle = "#7fffc488";
      orbitContext.render.context.lineWidth = 1 / z;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(o.x, o.y);
      orbitContext.render.context.lineTo(o.target.x, o.target.y);
      orbitContext.render.context.stroke();
    }
    return true;
  };

  orbitContext.render.drawFastOrbit = function drawFastOrbit() {
    orbitContext.render.resetRenderFrame();
    orbitContext.render.context.fillStyle = "#080d20";
    orbitContext.render.context.fillRect(
      0,
      0,
      orbitContext.render.width,
      orbitContext.render.height,
    );
    if (
      !orbitContext.render.drawNebula() &&
      orbitContext.render.fastFlags.Stars
    ) {
      orbitContext.render.context.fillStyle = "#9aafd0";
      for (const st of orbitContext.render.stars)
        orbitContext.render.context.fillRect(
          st.x,
          st.y,
          Math.max(1, st.r),
          Math.max(1, st.r),
        );
    }
    orbitContext.render.context.save();
    const z = Math.max(0.009, orbitContext.render.cameraZoom);
    orbitContext.render.context.translate(
      orbitContext.render.center.x + orbitContext.render.cameraX,
      orbitContext.render.center.y + orbitContext.render.cameraY,
    );
    orbitContext.render.context.scale(z, z);
    orbitContext.render.context.translate(
      -orbitContext.render.center.x,
      -orbitContext.render.center.y,
    );
    try {
      if (orbitContext.render.fastFlags.Neighbors)
        orbitContext.render.drawNeighbors();
      orbitContext.render.drawStellarBody(
        orbitContext.render.center,
        orbitContext.simulation.sunRadius(),
        orbitContext.campaign.sunAbsorbed,
        orbitContext.campaign.systemNumber,
      );
      if (orbitContext.render.fastFlags.Orbits) {
        orbitContext.render.context.strokeStyle = "#6e83ae38";
        orbitContext.render.context.lineWidth = 1 / z;
        orbitContext.render.context.beginPath();
        for (const p of orbitContext.campaign.planets) {
          if (!p.orbit || p.moonHost) continue;
          const c = orbitContext.orbital.planetCenter(p),
            r = p.orbit * orbitContext.render.scale,
            e = p.eccentricity ?? 0,
            a = p.apsis ?? orbitContext.config.ORBIT_TILT,
            x = c.x - r * orbitContext.config.ORBIT_X * e * Math.cos(a),
            y = c.y - r * orbitContext.config.ORBIT_X * e * Math.sin(a);
          orbitContext.render.context.moveTo(
            x + r * orbitContext.config.ORBIT_X * Math.cos(a),
            y + r * orbitContext.config.ORBIT_X * Math.sin(a),
          );
          orbitContext.render.context.ellipse(
            x,
            y,
            r * orbitContext.config.ORBIT_X,
            r * orbitContext.config.ORBIT_Y * Math.sqrt(1 - e * e),
            a,
            0,
            orbitContext.config.TAU,
          );
        }
        orbitContext.render.context.stroke();
      }
      for (const p of orbitContext.campaign.planets) {
        const r = orbitContext.simulation.radius(p);
        if (!orbitContext.render.paintSphere(p, r)) {
          orbitContext.render.context.fillStyle =
            orbitContext.config.colors[p.owner];
          orbitContext.render.context.beginPath();
          orbitContext.render.context.arc(
            p.x,
            p.y,
            r,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.fill();
        }
        if (orbitContext.render.fastFlags.Rings) {
          orbitContext.render.context.strokeStyle =
            p === orbitContext.session.selectedPlanet
              ? "#80ffd0"
              : orbitContext.config.colors[p.owner];
          orbitContext.render.context.lineWidth = 1.5 / z;
          orbitContext.render.context.beginPath();
          orbitContext.render.planetOutline(
            p,
            r + (p === orbitContext.session.selectedPlanet ? 5 / z : 0),
          );
          orbitContext.render.context.stroke();
          if (p.shield > 0) {
            orbitContext.render.context.strokeStyle = "#55ffb9";
            orbitContext.render.context.beginPath();
            orbitContext.render.planetOutline(p, r + 9);
            orbitContext.render.context.stroke();
          }
        }
        if (orbitContext.render.fastFlags.Labels) {
          orbitContext.render.context.fillStyle = "#fff";
          orbitContext.render.context.textAlign = "center";
          orbitContext.render.context.font = "bold " + 12 / z + "px system-ui";
          if (p.cubeResistant) {
            orbitContext.render.resistanceMark(p, r);
            orbitContext.render.context.fillText(
              Math.floor(p.units),
              p.x,
              p.y - r - 5 / z,
            );
          } else
            orbitContext.render.context.fillText(
              Math.floor(p.units),
              p.x,
              p.y + 4 / z,
            );
          orbitContext.render.context.font = 10 / z + "px system-ui";
          orbitContext.render.context.fillText(
            p.name + (orbitContext.render.cubePlanet(p) ? " · INFECTED" : ""),
            p.x,
            p.y + r + 13 / z,
          );
        }
      }
      for (const o of orbitContext.campaign.resources) {
        if (
          orbitContext.render.fastFlags.Debris &&
          orbitContext.render.drawResourceAsset(
            o,
            z,
            (o.size * orbitContext.render.scale) / Math.min(1, z),
          )
        )
          continue;
        orbitContext.render.context.fillStyle = o.target
          ? "#7fffc4"
          : {
              fleet: "#aab5c8",
              laser: "#54eaff",
              photon: "#ef6bff",
              atomic: "#ff673a",
              shield: "#36e3a6",
              chrono: "#c68aff",
              drive: "#ffb94e",
            }[o.type] || "#72eaff";
        const r = orbitContext.render.fastFlags.Debris
          ? Math.max(2 / z, o.size * orbitContext.render.scale * 0.6)
          : 2;
        orbitContext.render.context.fillRect(o.x - r, o.y - r, r * 2, r * 2);
        if (orbitContext.render.fastFlags.Debris && o.target) {
          orbitContext.render.context.strokeStyle = "#7fffc488";
          orbitContext.render.context.beginPath();
          orbitContext.render.context.moveTo(o.x, o.y);
          orbitContext.render.context.lineTo(o.target.x, o.target.y);
          orbitContext.render.context.stroke();
        }
      }
      for (const s of orbitContext.campaign.ships) {
        orbitContext.render.context.fillStyle =
          orbitContext.config.colors[s.owner];
        orbitContext.render.context.fillRect(
          s.x - 2 / z,
          s.y - 2 / z,
          4 / z,
          4 / z,
        );
      }
      for (const touch of orbitContext.input.touches.values()) {
        if (!touch.drag) continue;
        orbitContext.render.context.strokeStyle = "#5bd9ff";
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(touch.from.x, touch.from.y);
        orbitContext.render.context.lineTo(touch.x, touch.y);
        orbitContext.render.context.stroke();
      }
      if (orbitContext.render.fastFlags.Comets)
        orbitContext.render.drawComets();
      if (orbitContext.render.fastFlags.Quantum)
        orbitContext.render.drawQuantum();
      if (orbitContext.render.fastFlags.Crystals)
        orbitContext.render.crystalDraw();
      for (const beam of orbitContext.campaign.laserBeams) {
        orbitContext.render.context.strokeStyle = "#ff4545";
        orbitContext.render.context.lineWidth = 2 / z;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(beam.x, beam.y);
        orbitContext.render.context.lineTo(beam.tx, beam.ty);
        orbitContext.render.context.stroke();
      }
    } finally {
      orbitContext.render.context.restore();
    }
  };

  orbitContext.render.draw = function draw() {
    if (
      orbitContext.render.layerTest === 8 &&
      !orbitContext.campaign.novaTriggered &&
      orbitContext.render.cameraZoom > 0.22 &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      !orbitContext.orbital.warpRun
    ) {
      orbitContext.render.drawFastOrbit();
      return;
    }
    if (orbitContext.render.layerTest && orbitContext.render.layerTest !== 8) {
      orbitContext.render.drawLayerTest();
      return;
    }
    if (
      orbitContext.render.cameraZoom <= 0.07 &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      !orbitContext.orbital.warpRun
    ) {
      orbitContext.render.drawGalaxySafe();
      return;
    }
    orbitContext.render.resetRenderFrame();
    if (
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
    )
      orbitContext.render.drawCosmos();
    else if (!orbitContext.render.drawNebula())
      orbitContext.render.drawCosmosCached();
    if (orbitContext.campaign.inverseUniverse) {
      orbitContext.render.context.fillStyle = "rgba(125,180,220,.20)";
      orbitContext.render.context.fillRect(
        0,
        0,
        orbitContext.render.width,
        orbitContext.render.height,
      );
    }
    orbitContext.render.context.save();
    const z =
      orbitContext.session.ideationActive || orbitContext.session.soundLabActive
        ? 1
        : Math.max(
            0.009,
            Number.isFinite(orbitContext.render.cameraZoom)
              ? orbitContext.render.cameraZoom
              : 1,
          );
    orbitContext.render.context.translate(
      orbitContext.render.center.x +
        (orbitContext.session.ideationActive ||
        orbitContext.session.soundLabActive
          ? 0
          : orbitContext.render.cameraX),
      orbitContext.render.center.y +
        (orbitContext.session.ideationActive ||
        orbitContext.session.soundLabActive
          ? 0
          : orbitContext.render.cameraY),
    );
    orbitContext.render.context.scale(
      z,
      z * (orbitContext.orbital.warpRun?.tiltScale ?? 1),
    );
    orbitContext.render.context.translate(
      -orbitContext.render.center.x,
      -orbitContext.render.center.y,
    );
    try {
      orbitContext.render.drawNeighbors();
      orbitContext.render.crystalDraw();
      orbitContext.render.drawComets();
      orbitContext.render.drawQuantum();
      const sunR = orbitContext.simulation.sunRadius();
      orbitContext.render.drawStellarBody(
        orbitContext.render.center,
        sunR,
        orbitContext.campaign.sunAbsorbed,
        orbitContext.campaign.systemNumber,
      );
      if (orbitContext.campaign.novaTriggered) {
        const t = orbitContext.orbital.novaAge(),
          rad = t * 420;
        orbitContext.render.context.save();
        const shock = orbitContext.render.context.createRadialGradient(
          orbitContext.render.center.x,
          orbitContext.render.center.y,
          0,
          orbitContext.render.center.x,
          orbitContext.render.center.y,
          Math.max(1, rad),
        );
        shock.addColorStop(
          0,
          "rgba(255,255,255," + Math.max(0, 1 - t * 0.22) + ")",
        );
        shock.addColorStop(
          0.18,
          "rgba(255,238,155," + 0.9 * Math.min(1, t * 5) + ")",
        );
        shock.addColorStop(
          0.55,
          "rgba(255,83,29," + 0.45 * Math.min(1, t * 5) + ")",
        );
        shock.addColorStop(1, "rgba(130,25,240,0)");
        orbitContext.render.context.fillStyle = shock;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          orbitContext.render.center.x,
          orbitContext.render.center.y,
          rad,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
        for (const v of orbitContext.campaign.novaParticles) {
          const r = v.v * t;
          orbitContext.render.context.fillStyle =
            "hsla(" + v.hue + ",100%,70%," + Math.max(0, 1 - t * 0.14) + ")";
          orbitContext.render.context.beginPath();
          orbitContext.render.context.arc(
            orbitContext.render.center.x + Math.cos(v.a) * r,
            orbitContext.render.center.y + Math.sin(v.a) * r,
            v.size,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.fill();
        }
        orbitContext.render.context.restore();
        return;
      }
      for (const p of orbitContext.campaign.planets) {
        if (!p.orbit || p.moonHost) continue;
        const c = orbitContext.orbital.planetCenter(p),
          r = p.orbit * orbitContext.render.scale,
          e = p.eccentricity ?? 0,
          tilt = p.apsis ?? orbitContext.config.ORBIT_TILT;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.ellipse(
          c.x - r * orbitContext.config.ORBIT_X * e * Math.cos(tilt),
          c.y - r * orbitContext.config.ORBIT_X * e * Math.sin(tilt),
          r * orbitContext.config.ORBIT_X,
          r * orbitContext.config.ORBIT_Y * Math.sqrt(1 - e * e),
          tilt,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.strokeStyle =
          orbitContext.campaign.systemNumber >= 3 ? "#9e78e844" : "#6e83ae24";
        orbitContext.render.context.lineWidth = 1;
        orbitContext.render.context.stroke();
      }
      for (const p of orbitContext.campaign.planets) {
        if (!p.moonHost) continue;
        const h = p.moonHost;
        orbitContext.render.context.save();
        orbitContext.render.context.beginPath();
        orbitContext.render.context.ellipse(
          h.x,
          h.y,
          p.moonRadius,
          p.moonRadius * 0.83,
          0,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.strokeStyle =
          p.owner === h.owner
            ? "rgba(111,255,210,.32)"
            : "rgba(255,158,213,.45)";
        orbitContext.render.context.setLineDash([4, 6]);
        orbitContext.render.context.lineWidth = 1.5;
        orbitContext.render.context.stroke();
        orbitContext.render.context.restore();
      }
      if (orbitContext.campaign.storm) {
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle = "rgba(190,76,255,.22)";
        orbitContext.render.context.lineWidth =
          orbitContext.campaign.storm.width;
        orbitContext.render.context.setLineDash([14, 28]);
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          orbitContext.render.center.x,
          orbitContext.render.center.y,
          orbitContext.campaign.storm.radius,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.setLineDash([]);
        orbitContext.render.context.restore();
      }
      for (const portal of orbitContext.campaign.portals) {
        const r = 18 * orbitContext.render.scale;
        orbitContext.render.celestialSprite(
          "Phenomena",
          "wormhole",
          portal.x,
          portal.y,
          r * 3,
          orbitContext.render.axialAngle(portal.x, 45, 120),
        );
        const age = orbitContext.campaign.elapsed - (portal.energyAt ?? -100);
        if (age >= 0 && age < 1.8) {
          orbitContext.render.context.save();
          orbitContext.render.context.globalAlpha =
            (1 - age / 1.8) * Math.min(1, 0.4 + portal.energyStrength);
          orbitContext.render.context.strokeStyle = "#e5baff";
          orbitContext.render.context.shadowColor = "#9b5cff";
          orbitContext.render.context.shadowBlur = 22;
          orbitContext.render.context.lineWidth = 4;
          for (let j = 0; j < 3; j++) {
            orbitContext.render.context.beginPath();
            orbitContext.render.context.arc(
              portal.x,
              portal.y,
              r + age * (35 + j * 22) * orbitContext.render.scale,
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.stroke();
          }
          orbitContext.render.context.restore();
        }
        orbitContext.render.context.strokeStyle = "#c55bff";
        orbitContext.render.context.lineWidth = 3;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          portal.x,
          portal.y,
          r,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.strokeStyle = "#5ef5ff";
        orbitContext.render.context.lineWidth = 1.5;
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          portal.x,
          portal.y,
          r * 0.62,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.stroke();
      }
      for (const o of orbitContext.campaign.resources) {
        const r = (o.size * orbitContext.render.scale) / Math.min(1, z),
          angle = o.rotation + orbitContext.campaign.elapsed * o.spin;
        const sx =
            orbitContext.render.center.x +
            (orbitContext.session.ideationActive ||
            orbitContext.session.soundLabActive
              ? 0
              : orbitContext.render.cameraX) +
            (o.x - orbitContext.render.center.x) * z,
          sy =
            orbitContext.render.center.y +
            (orbitContext.session.ideationActive ||
            orbitContext.session.soundLabActive
              ? 0
              : orbitContext.render.cameraY) +
            (o.y - orbitContext.render.center.y) *
              z *
              (orbitContext.orbital.warpRun?.tiltScale ?? 1),
          sr = r * z,
          margin = Math.max(24, sr * 3);
        const visible =
          sx >= -margin &&
          sx <= orbitContext.render.width + margin &&
          sy >= -margin &&
          sy <= orbitContext.render.height + margin;
        if (!visible) {
          if (o.target) {
            const tx =
                orbitContext.render.center.x +
                orbitContext.render.cameraX +
                (o.target.x - orbitContext.render.center.x) * z,
              ty =
                orbitContext.render.center.y +
                orbitContext.render.cameraY +
                (o.target.y - orbitContext.render.center.y) * z;
            if (
              Math.max(sx, tx) >= 0 &&
              Math.min(sx, tx) <= orbitContext.render.width &&
              Math.max(sy, ty) >= 0 &&
              Math.min(sy, ty) <= orbitContext.render.height
            ) {
              orbitContext.render.context.save();
              orbitContext.render.context.strokeStyle = "#7fffc488";
              orbitContext.render.context.lineWidth = 1 / z;
              orbitContext.render.context.beginPath();
              orbitContext.render.context.moveTo(o.x, o.y);
              orbitContext.render.context.lineTo(o.target.x, o.target.y);
              orbitContext.render.context.stroke();
              orbitContext.render.context.restore();
            }
          }
          continue;
        }
        if (z >= 0.22 && orbitContext.render.drawResourceAsset(o, z, r))
          continue;
        if (z < 0.45 || sr < 5) {
          orbitContext.render.context.fillStyle = o.target
            ? "#7fffc4"
            : o.type === "fleet"
              ? "#aab5c8"
              : o.type === "chrono"
                ? "#d5a1ff"
                : "#72eaff";
          const dot = Math.max(1.5, Math.min(3, sr)) / z;
          orbitContext.render.context.fillRect(
            o.x - dot,
            o.y - dot,
            dot * 2,
            dot * 2,
          );
          if (o.target) {
            orbitContext.render.context.save();
            orbitContext.render.context.strokeStyle = "#7fffc488";
            orbitContext.render.context.lineWidth = 1 / z;
            orbitContext.render.context.beginPath();
            orbitContext.render.context.moveTo(o.x, o.y);
            orbitContext.render.context.lineTo(o.target.x, o.target.y);
            orbitContext.render.context.stroke();
            orbitContext.render.context.restore();
          }
          continue;
        }
        orbitContext.render.context.save();
        orbitContext.render.context.translate(o.x, o.y);
        if (o.type === "chrono") {
          orbitContext.render.context.strokeStyle = "#d5a1ff";
          orbitContext.render.context.shadowColor = "#a35cff";
          orbitContext.render.context.shadowBlur = 15;
          for (let j = 0; j < 2; j++) {
            orbitContext.render.context.save();
            orbitContext.render.context.rotate(
              orbitContext.campaign.elapsed * (j ? -0.9 : 0.9),
            );
            orbitContext.render.context.beginPath();
            orbitContext.render.context.ellipse(
              0,
              0,
              r * 2.1,
              r * (j ? 0.65 : 1),
              0,
              0,
              orbitContext.config.TAU,
            );
            orbitContext.render.context.stroke();
            orbitContext.render.context.restore();
          }
          orbitContext.render.context.shadowBlur = 0;
        }
        orbitContext.render.context.rotate(angle);
        orbitContext.render.context.beginPath();
        if (["fleet", "boost", "gravity"].includes(o.type)) {
          o.shape.forEach((v, i) => {
            const theta = (i * orbitContext.config.TAU) / o.shape.length,
              px = Math.cos(theta) * r * v,
              py = Math.sin(theta) * r * v;
            i
              ? orbitContext.render.context.lineTo(px, py)
              : orbitContext.render.context.moveTo(px, py);
          });
        } else {
          const sides =
            o.type === "shield"
              ? 6
              : o.type === "photon"
                ? 3
                : o.type === "laser"
                  ? 4
                  : o.type === "atomic"
                    ? 8
                    : 5;
          for (let i = 0; i < sides; i++) {
            const a = (i * orbitContext.config.TAU) / sides,
              rr = r * (o.type === "laser" && i % 2 ? 1.8 : 1.4);
            i
              ? orbitContext.render.context.lineTo(
                  Math.cos(a) * rr,
                  Math.sin(a) * rr,
                )
              : orbitContext.render.context.moveTo(
                  Math.cos(a) * rr,
                  Math.sin(a) * rr,
                );
          }
        }
        orbitContext.render.context.closePath();
        const rockColor = o.target
          ? "#829c91"
          : {
              boost: "#6489a0",
              gravity: "#8e76a4",
              shield: "#36e3a6",
              photon: "#ef6bff",
              laser: "#54eaff",
              drive: "#ffb94e",
              atomic: "#ff673a",
              chrono: "#c68aff",
              quantum: "#72eaff",
              fleet: "#777d89",
            }[o.type];
        const rg = orbitContext.render.context.createLinearGradient(
          -r,
          -r,
          r,
          r,
        );
        rg.addColorStop(0, "#e3efff");
        rg.addColorStop(0.3, rockColor || "#829c91");
        rg.addColorStop(1, "#182034");
        orbitContext.render.context.fillStyle = rg;
        orbitContext.render.context.shadowColor = rockColor;
        orbitContext.render.context.shadowBlur = [
          "fleet",
          "boost",
          "gravity",
        ].includes(o.type)
          ? 2
          : 12;
        orbitContext.render.context.fill();
        orbitContext.render.context.shadowBlur = 0;
        orbitContext.render.context.strokeStyle = o.target
          ? "#9affce"
          : "#b7bdc8";
        orbitContext.render.context.lineWidth = 1.2;
        orbitContext.render.context.stroke();
        if (!["fleet", "boost", "gravity"].includes(o.type)) {
          orbitContext.render.context.fillStyle = "#ffffff";
          orbitContext.render.context.shadowColor = "#061020";
          orbitContext.render.context.shadowBlur = 4;
          orbitContext.render.context.font =
            "bold " + Math.max(12 / Math.min(1, z), r * 1.5) + "px system-ui";
          orbitContext.render.context.textAlign = "center";
          orbitContext.render.context.fillText(
            {
              shield: "⬡",
              photon: "✦",
              laser: "⚡",
              drive: "➤",
              atomic: "☢",
              chrono: "⏳",
              quantum: "↔",
            }[o.type] || "◇",
            0,
            r * 0.4,
          );
          orbitContext.render.context.restore();
          continue;
        }
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          -r * 0.22,
          -r * 0.18,
          r * 0.22,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fillStyle = "#4c5360";
        orbitContext.render.context.fill();
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          r * 0.3,
          r * 0.22,
          r * 0.13,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fillStyle = "#535b67";
        orbitContext.render.context.fill();
        orbitContext.render.context.restore();
        if (o.target) {
          orbitContext.render.context.save();
          orbitContext.render.context.strokeStyle = "#7fffc4";
          orbitContext.render.context.shadowColor = "#50ffb6";
          orbitContext.render.context.shadowBlur = 8;
          orbitContext.render.context.lineWidth = 1.6;
          orbitContext.render.context.setLineDash([5, 5]);
          orbitContext.render.context.beginPath();
          orbitContext.render.context.moveTo(o.x, o.y);
          orbitContext.render.context.lineTo(o.target.x, o.target.y);
          orbitContext.render.context.stroke();
          orbitContext.render.context.restore();
        }
      }
      for (const probe of orbitContext.campaign.atomicProbes) {
        const p = probe.planet,
          remain = Math.max(
            0,
            probe.explodesAt - orbitContext.campaign.elapsed,
          ),
          r = orbitContext.simulation.radius(p) + 12;
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle =
          remain < 2 ? "#ff3535" : "#ffae46";
        orbitContext.render.context.shadowColor = "#ff4a27";
        orbitContext.render.context.shadowBlur = 12;
        orbitContext.render.context.lineWidth = 3;
        orbitContext.render.context.beginPath();
        orbitContext.render.planetOutline(p, r, 1 - remain / 5);
        orbitContext.render.context.stroke();
        orbitContext.render.context.font = "bold 14px system-ui";
        orbitContext.render.context.fillStyle = "#fff0b0";
        orbitContext.render.context.textAlign = "center";
        orbitContext.render.context.fillText(
          "☢ " + remain.toFixed(1),
          p.x,
          p.y - r - 6,
        );
        orbitContext.render.context.restore();
      }
      for (const beam of orbitContext.campaign.laserBeams) {
        const fade = Math.max(
          0,
          1 - (orbitContext.campaign.elapsed - beam.at) / 0.4,
        );
        orbitContext.render.context.save();
        orbitContext.render.context.lineCap = "round";
        for (const [width, color] of [
          [18, "rgba(255,15,45,.12)"],
          [10, "rgba(255,25,40,.28)"],
          [4, "rgba(255,45,45,.95)"],
          [1.5, "rgba(255,220,200,1)"],
        ]) {
          orbitContext.render.context.strokeStyle = color;
          orbitContext.render.context.globalAlpha = fade;
          orbitContext.render.context.lineWidth = width;
          orbitContext.render.context.shadowBlur = width * 1.5;
          orbitContext.render.context.shadowColor = "#ff1733";
          orbitContext.render.context.beginPath();
          orbitContext.render.context.moveTo(beam.x, beam.y);
          orbitContext.render.context.lineTo(beam.tx, beam.ty);
          orbitContext.render.context.stroke();
        }
        orbitContext.render.context.restore();
      }
      for (const blast of orbitContext.campaign.laserImpacts) {
        const age = (orbitContext.campaign.elapsed - blast.at) / 0.55,
          rr = (6 + blast.r * (blast.atomic ? 2 : 0.5)) * age;
        orbitContext.render.context.save();
        orbitContext.render.context.translate(blast.x, blast.y);
        orbitContext.render.context.globalAlpha = Math.max(0, 1 - age);
        orbitContext.render.context.strokeStyle = "#ff9d55";
        orbitContext.render.context.lineWidth = 3;
        orbitContext.render.context.shadowBlur = 14;
        orbitContext.render.context.shadowColor = "#ff2338";
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(0, 0, rr, 0, orbitContext.config.TAU);
        orbitContext.render.context.stroke();
        for (let i = 0; i < 10; i++) {
          const a = (i * orbitContext.config.TAU) / 10 + blast.at * 5;
          orbitContext.render.context.strokeStyle =
            i % 2 ? "#ff3048" : "#ffdd83";
          orbitContext.render.context.beginPath();
          orbitContext.render.context.moveTo(
            Math.cos(a) * rr * 0.4,
            Math.sin(a) * rr * 0.4,
          );
          orbitContext.render.context.lineTo(
            Math.cos(a) * (rr + 8 + age * 12),
            Math.sin(a) * (rr + 8 + age * 12),
          );
          orbitContext.render.context.stroke();
        }
        orbitContext.render.context.restore();
      }
      for (const s of orbitContext.campaign.ships) {
        orbitContext.render.context.strokeStyle =
          s.owner === "player" ? "#5bd9ff77" : "#ff6e8b77";
        orbitContext.render.context.lineWidth = 1.5;
        orbitContext.render.context.beginPath();
        s.trail.forEach(([x, y], i) =>
          i
            ? orbitContext.render.context.lineTo(x, y)
            : orbitContext.render.context.moveTo(x, y),
        );
        orbitContext.render.context.stroke();
        orbitContext.render.context.fillStyle =
          orbitContext.config.colors[s.owner];
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          s.x,
          s.y,
          2.2,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
      }
      for (const p of orbitContext.campaign.planets) {
        const r =
          orbitContext.simulation.radius(p) *
          orbitContext.orbital.planetDepth(p);
        const col = orbitContext.config.colors[p.owner];
        if (p === orbitContext.orbital.warpArmed) {
          orbitContext.render.context.save();
          orbitContext.render.context.strokeStyle = "#80eaff";
          orbitContext.render.context.globalAlpha =
            0.55 + 0.4 * Math.sin(performance.now() / 130);
          orbitContext.render.context.lineWidth = 3;
          orbitContext.render.context.beginPath();
          orbitContext.render.planetOutline(p, r + 22);
          orbitContext.render.context.stroke();
          orbitContext.render.context.restore();
        }
        if (p === orbitContext.session.selectedPlanet && p.owner === "player") {
          orbitContext.render.context.save();
          orbitContext.render.context.strokeStyle = "#80ffd0";
          orbitContext.render.context.shadowColor = "#58ffd0";
          orbitContext.render.context.shadowBlur =
            orbitContext.render.cubePlanet(p) ? 0 : 16;
          orbitContext.render.context.lineWidth = 2.5;
          orbitContext.render.context.setLineDash([7, 4]);
          orbitContext.render.context.beginPath();
          orbitContext.render.planetOutline(
            p,
            r + 14 + Math.sin(orbitContext.campaign.elapsed * 4) * 2,
          );
          orbitContext.render.context.stroke();
          orbitContext.render.context.restore();
        }
        const g = orbitContext.render.context.createRadialGradient(
          p.x - r * 0.4,
          p.y - r * 0.5,
          1,
          p.x,
          p.y,
          r * 1.6,
        );
        g.addColorStop(
          0,
          p.owner === "player"
            ? "#c9f7ff"
            : p.owner === "enemy"
              ? "#ffc4cc"
              : "#f0f3ff",
        );
        g.addColorStop(0.4, col);
        g.addColorStop(
          1,
          p.owner === "player"
            ? "#225e9a"
            : p.owner === "enemy"
              ? "#873744"
              : "#626e86",
        );
        const halo = orbitContext.render.context.createRadialGradient(
          p.x,
          p.y,
          r * 0.82,
          p.x,
          p.y,
          r * 1.65,
        );
        halo.addColorStop(
          0,
          p.owner === "player"
            ? "#49caffbb"
            : p.owner === "enemy"
              ? "#ff5369bb"
              : "#c8d6efaa",
        );
        halo.addColorStop(
          0.45,
          p.owner === "player"
            ? "#49caff44"
            : p.owner === "enemy"
              ? "#ff536944"
              : "#c8d6ef33",
        );
        halo.addColorStop(1, "#00000000");
        if (!orbitContext.render.cubePlanet(p)) {
          orbitContext.render.context.fillStyle = halo;
          orbitContext.render.context.beginPath();
          orbitContext.render.context.arc(
            p.x,
            p.y,
            r * 1.65,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.fill();
        }
        if (!orbitContext.render.paintSphere(p, r)) {
          orbitContext.render.context.fillStyle = g;
          orbitContext.render.context.beginPath();
          orbitContext.render.context.arc(
            p.x,
            p.y,
            r,
            0,
            orbitContext.config.TAU,
          );
          orbitContext.render.context.fill();
        }
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle = p.allied
          ? "#66ffae"
          : p.owner === "player"
            ? "#a0eaff"
            : p.owner === "enemy"
              ? "#ffabb0"
              : "#e1e9fa";
        orbitContext.render.context.shadowColor =
          orbitContext.render.context.strokeStyle;
        orbitContext.render.context.shadowBlur = orbitContext.render.cubePlanet(
          p,
        )
          ? 0
          : 10;
        orbitContext.render.context.lineWidth = orbitContext.render.cubePlanet(
          p,
        )
          ? 1 / z
          : Math.max(2.5, 2.5 / z);
        orbitContext.render.context.beginPath();
        orbitContext.render.planetOutline(p, r);
        orbitContext.render.context.stroke();
        orbitContext.render.context.restore();
        if (p.shield > 0) {
          orbitContext.render.context.strokeStyle = "#55ffb9";
          orbitContext.render.context.lineWidth =
            2 + Math.min(3, p.shield / 48);
          orbitContext.render.context.beginPath();
          orbitContext.render.planetOutline(p, r + 9);
          orbitContext.render.context.stroke();
        }
        if (orbitContext.campaign.systemNumber >= 2) {
          const aura = Math.min(
            0.32,
            (orbitContext.campaign.systemNumber - 1) * 0.06,
          );
          orbitContext.render.context.strokeStyle =
            p.owner === "player"
              ? "rgba(89,228,255," + aura + ")"
              : p.owner === "enemy"
                ? "rgba(255,98,159," + aura + ")"
                : "rgba(186,163,255," + aura + ")";
          orbitContext.render.context.lineWidth =
            2 + Math.min(4, orbitContext.campaign.systemNumber * 0.5);
          orbitContext.render.context.beginPath();
          orbitContext.render.planetOutline(
            p,
            r + 5 + 2 * Math.sin(orbitContext.campaign.elapsed * 2 + p.id),
          );
          orbitContext.render.context.stroke();
        }
        orbitContext.render.context.fillStyle = "#fff";
        orbitContext.render.context.textAlign = "center";
        orbitContext.render.context.font =
          "bold " +
          Math.max(11, 13 * orbitContext.render.scale) +
          "px system-ui";
        orbitContext.render.context.save();
        orbitContext.render.context.strokeStyle = "#10182f";
        orbitContext.render.context.lineWidth = 2.8;
        orbitContext.render.context.lineJoin = "round";
        if (p.cubeResistant) {
          orbitContext.render.resistanceMark(p, r);
          orbitContext.render.context.strokeText(
            Math.floor(p.units),
            p.x,
            p.y - r - 5,
          );
          orbitContext.render.context.fillText(
            Math.floor(p.units),
            p.x,
            p.y - r - 5,
          );
        } else {
          orbitContext.render.context.strokeText(
            Math.floor(p.units),
            p.x,
            p.y + 4,
          );
          orbitContext.render.context.fillText(
            Math.floor(p.units),
            p.x,
            p.y + 4,
          );
        }
        orbitContext.render.context.restore();
        orbitContext.render.context.font = "11px system-ui";
        orbitContext.render.context.fillStyle = "#cbd5eb";
        orbitContext.render.context.fillText(p.name, p.x, p.y + r + 15);
        if (
          p.boostUntil > orbitContext.campaign.elapsed ||
          p.gravityUntil > orbitContext.campaign.elapsed
        ) {
          orbitContext.render.context.fillStyle = "#e2bcff";
          orbitContext.render.context.font = "10px system-ui";
          orbitContext.render.context.fillText(
            p.boostUntil > orbitContext.campaign.elapsed
              ? "⚡ Production"
              : "◈ Gravity",
            p.x,
            p.y + r + 27,
          );
        }
      }
      for (const touch of orbitContext.input.touches.values()) {
        if (!touch.drag || touch.mode === "photon") continue;
        if (touch.mode === "drive") {
          orbitContext.render.context.strokeStyle = "#ffbd55";
          orbitContext.render.context.lineWidth = 3;
          orbitContext.render.context.beginPath();
          orbitContext.render.context.moveTo(touch.from.x, touch.from.y);
          orbitContext.render.context.lineTo(touch.x, touch.y);
          orbitContext.render.context.stroke();
          continue;
        }
        const dx = touch.from.x - touch.x,
          dy = touch.from.y - touch.y,
          pull = Math.hypot(dx, dy),
          power = Math.min(
            orbitContext.config.MAX_POWER,
            pull * orbitContext.config.POWER_PER_PIXEL,
          );
        if (pull <= 5) continue;
        const pts =
          touch.mode === "laser"
            ? [
                [touch.from.x, touch.from.y],
                [touch.from.x + dx * 3, touch.from.y + dy * 3],
              ]
            : orbitContext.simulation.trajectory(touch.from, dx, dy, power);
        orbitContext.render.context.beginPath();
        pts.forEach(([x, y], i) =>
          i
            ? orbitContext.render.context.lineTo(x, y)
            : orbitContext.render.context.moveTo(x, y),
        );
        orbitContext.render.context.strokeStyle = "#8ceaffb8";
        orbitContext.render.context.lineWidth = 2;
        orbitContext.render.context.setLineDash([5, 5]);
        orbitContext.render.context.stroke();
        orbitContext.render.context.setLineDash([]);
        orbitContext.render.context.beginPath();
        orbitContext.render.context.moveTo(touch.from.x, touch.from.y);
        orbitContext.render.context.lineTo(touch.x, touch.y);
        orbitContext.render.context.strokeStyle = "#5bd9ff";
        orbitContext.render.context.lineWidth = 3;
        orbitContext.render.context.stroke();
        orbitContext.render.context.fillStyle = "#fff";
        orbitContext.render.context.font = "12px system-ui";
        orbitContext.render.context.textAlign = "center";
        orbitContext.render.context.fillText(
          "Power " +
            Math.round((power / orbitContext.config.MAX_POWER) * 100) +
            "%",
          touch.x,
          touch.y - 14,
        );
      }
      orbitContext.render.drawCometBlasts();
    } finally {
      orbitContext.render.context.restore();
    }
    if (
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive &&
      !orbitContext.orbital.warpRun &&
      orbitContext.render.cameraZoom < 0.22
    )
      orbitContext.render.drawGalaxySafe(orbitContext.render.galaxyBlend());
  };

  orbitContext.render.drawVictoryScene = function drawVictoryScene(t) {
    if (
      !orbitContext.render.victoryScene ||
      !orbitContext.campaign.campaignWon ||
      orbitContext.campaign.chronoRun
    )
      return;
    const v = orbitContext.render.victoryScene,
      a = Math.max(0, (t - v.start) / 1000);
    if (v.reported) return;
    const u = Math.min(1, a / 4),
      e = u * u * (3 - 2 * u);
    orbitContext.render.cameraZoom =
      v.z +
      (Math.min(
        1,
        Math.max(
          0.16,
          Math.min(orbitContext.render.width, orbitContext.render.height) /
            (Math.max(
              1,
              ...orbitContext.campaign.planets.map(
                (p) =>
                  Math.hypot(
                    p.x - orbitContext.render.center.x,
                    p.y - orbitContext.render.center.y,
                  ) + orbitContext.simulation.radius(p),
              ),
            ) *
              2.5),
        ),
      ) -
        v.z) *
        e;
    orbitContext.render.cameraX = v.x * (1 - e);
    orbitContext.render.cameraY = v.y * (1 - e);
    orbitContext.render.context.save();
    orbitContext.render.context.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const d = a - i * 0.65;
      if (d < 0) continue;
      orbitContext.render.context.strokeStyle =
        "rgba(80,190,255," + Math.max(0, 0.85 - d * 0.17) + ")";
      orbitContext.render.context.lineWidth = 3;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        orbitContext.render.center.x + orbitContext.render.cameraX,
        orbitContext.render.center.y + orbitContext.render.cameraY,
        Math.max(
          1,
          d *
            Math.max(orbitContext.render.width, orbitContext.render.height) *
            0.32,
        ),
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
    for (const p of orbitContext.campaign.planets.filter(
      (p) => p.owner === "player",
    )) {
      const x =
          orbitContext.render.center.x +
          orbitContext.render.cameraX +
          (p.x - orbitContext.render.center.x) * orbitContext.render.cameraZoom,
        y =
          orbitContext.render.center.y +
          orbitContext.render.cameraY +
          (p.y - orbitContext.render.center.y) * orbitContext.render.cameraZoom,
        r =
          Math.max(
            4,
            orbitContext.simulation.radius(p) * orbitContext.render.cameraZoom,
          ) *
          (1.4 + 0.3 * Math.sin(a * 5));
      const g = orbitContext.render.context.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        r * 2,
      );
      g.addColorStop(0, "#50baff88");
      g.addColorStop(1, "#50baff00");
      orbitContext.render.context.fillStyle = g;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(x, y, r * 2, 0, orbitContext.config.TAU);
      orbitContext.render.context.fill();
    }
    orbitContext.render.context.restore();
    orbitContext.render.context.save();
    orbitContext.render.context.textAlign = "center";
    orbitContext.render.context.globalAlpha = Math.min(1, a * 1.5);
    orbitContext.render.context.shadowColor = "#40baff";
    orbitContext.render.context.shadowBlur = 18;
    orbitContext.render.context.fillStyle = "#e5f7ff";
    orbitContext.render.context.font =
      "bold " +
      Math.min(32, orbitContext.render.width * 0.075) +
      "px system-ui";
    orbitContext.render.context.fillText(
      "SYSTEM CONQUERED",
      orbitContext.render.width / 2,
      orbitContext.render.height * 0.22,
    );
    orbitContext.render.context.shadowBlur = 0;
    orbitContext.render.context.font = "14px system-ui";
    orbitContext.render.context.fillText(
      "The galaxy remembers your victory",
      orbitContext.render.width / 2,
      orbitContext.render.height * 0.22 + 28,
    );
    orbitContext.render.context.restore();
    if (a >= 5.5) {
      v.reported = true;
      orbitContext.interface.claimReport();
    }
  };

  orbitContext.render.drawBeaconOverlay = function drawBeaconOverlay() {
    if (
      !orbitContext.campaign.beaconProbes.length &&
      !orbitContext.campaign.beaconPulses.length &&
      !orbitContext.campaign.beaconRecords.size &&
      !orbitContext.orbital.beaconFocus &&
      !orbitContext.orbital.beaconArmed &&
      orbitContext.render.cameraZoom <= 8 &&
      orbitContext.interface.radarTab.getAttribute("aria-expanded") !== "true"
    )
      return;
    const os = orbitContext.orbital.beaconObjects();
    orbitContext.orbital.tickBeaconProbes(os);
    if (performance.now() - orbitContext.session.lastBeaconRadar >= 150) {
      orbitContext.session.lastBeaconRadar = performance.now();
      orbitContext.interface.radarRefresh();
    }
    if (
      !orbitContext.orbital.beaconFocus &&
      orbitContext.render.cameraZoom > 8
    ) {
      const cube = os.find(
        (o) =>
          o.kind === "cube" &&
          Math.hypot(
            orbitContext.render.cameraX +
              (o.x - orbitContext.render.center.x) *
                orbitContext.render.cameraZoom,
            orbitContext.render.cameraY +
              (o.y - orbitContext.render.center.y) *
                orbitContext.render.cameraZoom,
          ) <
            Math.min(orbitContext.render.width, orbitContext.render.height) *
              0.42,
      );
      if (cube) orbitContext.orbital.beaconFocus = cube.key;
    }
    if (orbitContext.orbital.beaconFocus) {
      const o = os.find((q) => q.key === orbitContext.orbital.beaconFocus);
      if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) {
        orbitContext.render.cameraX =
          -(o.x - orbitContext.render.center.x) *
          orbitContext.render.cameraZoom;
        orbitContext.render.cameraY =
          -(o.y - orbitContext.render.center.y) *
          orbitContext.render.cameraZoom;
        if (o.kind === "cube" && orbitContext.render.cameraZoom > 8) {
          orbitContext.render.resetRenderFrame();
          orbitContext.render.context.fillStyle = "#02050a";
          orbitContext.render.context.fillRect(
            0,
            0,
            orbitContext.render.width,
            orbitContext.render.height,
          );
          const d =
              Math.min(orbitContext.render.width, orbitContext.render.height) *
              0.45,
            t = performance.now() / 1000,
            depth = Math.max(0, Math.log2(orbitContext.render.cameraZoom / 8)),
            layer = Math.floor(depth),
            fraction = depth - layer;
          orbitContext.render.context.save();
          orbitContext.render.context.translate(
            orbitContext.render.width / 2,
            orbitContext.render.height / 2,
          );
          for (let i = 0; i < 90; i++) {
            const a = i * 2.399963 + t * 0.08,
              r = d * Math.sqrt(i / 90) * Math.pow(2, fraction),
              x = Math.cos(a + layer * 0.37) * r,
              y = Math.sin(a + layer * 0.37) * r * 0.75;
            orbitContext.render.context.strokeStyle = "rgba(80,220,215,.28)";
            orbitContext.render.context.beginPath();
            orbitContext.render.context.moveTo(x, y);
            orbitContext.render.context.lineTo(
              Math.cos(a + 2.4) * r,
              Math.sin(a + 2.4) * r * 0.75,
            );
            orbitContext.render.context.stroke();
            orbitContext.render.context.fillStyle =
              "hsl(170 80% " + (35 + 25 * Math.sin(t * 3 + i)) + "%)";
            orbitContext.render.context.save();
            orbitContext.render.context.translate(x, y);
            orbitContext.render.context.rotate(a);
            orbitContext.render.context.fillRect(-3, -3, 6, 6);
            orbitContext.render.context.restore();
          }
          orbitContext.render.context.strokeStyle = "#b4fff2";
          orbitContext.render.context.strokeRect(
            -d * 0.12,
            -d * 0.12,
            d * 0.24,
            d * 0.24,
          );
          for (let j = 0; j < 7; j++) {
            const k = d * 0.12 * Math.pow(0.62, j);
            orbitContext.render.context.save();
            orbitContext.render.context.rotate(j * 0.32 + t * 0.08);
            orbitContext.render.context.strokeStyle =
              "rgba(120,255,220," + (0.7 - j * 0.08) + ")";
            orbitContext.render.context.strokeRect(-k, -k, k * 2, k * 2);
            orbitContext.render.context.restore();
          }
          orbitContext.render.context.restore();
          orbitContext.render.context.fillStyle = "#a7e9de";
          orbitContext.render.context.font = "12px system-ui";
          orbitContext.render.context.textAlign = "center";
          orbitContext.render.context.fillText(
            "CRYSTALLINE REPLICATION MATRIX · DEPTH " + (layer + 1),
            orbitContext.render.width / 2,
            orbitContext.render.height * 0.23,
          );
          return;
        }
      }
    }
    orbitContext.render.context.save();
    orbitContext.render.context.setTransform(
      orbitContext.render.pixelRatio,
      0,
      0,
      orbitContext.render.pixelRatio,
      0,
      0,
    );
    for (const b of orbitContext.campaign.beaconProbes) {
      const x =
          orbitContext.render.center.x +
          orbitContext.render.cameraX +
          (b.x - orbitContext.render.center.x) * orbitContext.render.cameraZoom,
        y =
          orbitContext.render.center.y +
          orbitContext.render.cameraY +
          (b.y - orbitContext.render.center.y) * orbitContext.render.cameraZoom,
        a = Math.atan2(b.vy, b.vx);
      orbitContext.render.context.save();
      orbitContext.render.context.translate(x, y);
      orbitContext.render.context.rotate(a);
      orbitContext.render.context.shadowColor = "#00ffd5";
      orbitContext.render.context.shadowBlur = 18;
      const g = orbitContext.render.context.createLinearGradient(-36, 0, 8, 0);
      g.addColorStop(0, "#00ffd500");
      g.addColorStop(1, "#6affdf");
      orbitContext.render.context.fillStyle = g;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(-36, 0);
      orbitContext.render.context.lineTo(0, -4);
      orbitContext.render.context.lineTo(8, 0);
      orbitContext.render.context.lineTo(0, 4);
      orbitContext.render.context.closePath();
      orbitContext.render.context.fill();
      orbitContext.render.context.fillStyle = "#ffffff";
      orbitContext.render.context.beginPath();
      orbitContext.render.context.ellipse(
        2,
        0,
        6,
        3,
        0,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.fill();
      orbitContext.render.context.restore();
    }
    for (const pulse of orbitContext.campaign.beaconPulses) {
      const o = os.find((o) => o.key === pulse.key);
      if (!o) continue;
      const f = (performance.now() - pulse.at) / 1800,
        x =
          orbitContext.render.center.x +
          orbitContext.render.cameraX +
          (o.x - orbitContext.render.center.x) * orbitContext.render.cameraZoom,
        y =
          orbitContext.render.center.y +
          orbitContext.render.cameraY +
          (o.y - orbitContext.render.center.y) * orbitContext.render.cameraZoom;
      orbitContext.render.context.strokeStyle =
        "rgba(100,255,220," + Math.max(0, 1 - f) + ")";
      orbitContext.render.context.lineWidth = 3;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        x,
        y,
        12 + f * 75,
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
    for (const o of os) {
      if (!orbitContext.campaign.beaconRecords.has(o.key)) continue;
      const x =
          orbitContext.render.center.x +
          orbitContext.render.cameraX +
          (o.x - orbitContext.render.center.x) * orbitContext.render.cameraZoom,
        y =
          orbitContext.render.center.y +
          orbitContext.render.cameraY +
          (o.y - orbitContext.render.center.y) * orbitContext.render.cameraZoom;
      orbitContext.render.context.strokeStyle = "#6affdc";
      orbitContext.render.context.lineWidth = 1;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.arc(
        x,
        y,
        12 + 3 * Math.sin(performance.now() / 250),
        0,
        orbitContext.config.TAU,
      );
      orbitContext.render.context.stroke();
    }
    orbitContext.render.context.restore();
  };

  orbitContext.render.drawQuantum = function drawQuantum() {
    orbitContext.render.context.save();
    orbitContext.render.context.strokeStyle = "#c49aff";
    orbitContext.render.context.lineWidth =
      2 / Math.max(0.12, orbitContext.render.cameraZoom);
    if (orbitContext.input.quantumDrag) {
      orbitContext.render.context.setLineDash([6, 5]);
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(
        orbitContext.input.quantumDrag.p.x,
        orbitContext.input.quantumDrag.p.y,
      );
      orbitContext.render.context.lineTo(
        orbitContext.input.quantumDrag.x,
        orbitContext.input.quantumDrag.y,
      );
      orbitContext.render.context.stroke();
    }
    if (orbitContext.campaign.quantumExchange) {
      const f = orbitContext.campaign.quantumExchange,
        t = orbitContext.campaign.elapsed - f.at;
      orbitContext.render.context.globalAlpha = Math.max(
        0,
        1 - Math.abs(t - 0.3) / 0.4,
      );
      orbitContext.render.context.shadowColor = "#b675ff";
      orbitContext.render.context.shadowBlur = 22;
      orbitContext.render.context.beginPath();
      orbitContext.render.context.moveTo(f.a.x, f.a.y);
      orbitContext.render.context.lineTo(f.b.x, f.b.y);
      orbitContext.render.context.stroke();
      for (const p of [f.a, f.b]) {
        orbitContext.render.context.fillStyle = "#e5c9ff";
        orbitContext.render.context.beginPath();
        orbitContext.render.context.arc(
          p.x,
          p.y,
          orbitContext.simulation.radius(p) * 1.25,
          0,
          orbitContext.config.TAU,
        );
        orbitContext.render.context.fill();
      }
    }
    orbitContext.render.context.restore();
  };
  orbitContext.render.drawFrameTitles = function(t) {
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

  };

  orbitContext.render.drawChronoOverlay = function() {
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

  };

}
