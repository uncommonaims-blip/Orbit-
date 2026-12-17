import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.orbital.galaxyRandom = function galaxyRandom(i) {
    const x = Math.sin(i * 127.1 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  orbitContext.orbital.universeClaimsKey = function universeClaimsKey() {
    return orbitContext.campaign.inverseUniverse
      ? "orbit.inverse.claimedStars"
      : "orbit.claimedStars";
  };

  orbitContext.orbital.loadUniverseClaims = function loadUniverseClaims() {
    try {
      return new Set(
        JSON.parse(
          localStorage.getItem(orbitContext.orbital.universeClaimsKey()) ||
            "[]",
        ),
      );
    } catch {
      return new Set();
    }
  };

  orbitContext.orbital.horizonDistance = function horizonDistance() {
    const h =
      orbitContext.orbital.galaxyStars.find(
        (q) => q.id === orbitContext.campaign.systemNumber,
      ) || orbitContext.orbital.galaxyStars[0];
    return Math.hypot(h.dx, h.dy);
  };

  orbitContext.orbital.localTimeRate = function localTimeRate() {
    return (
      0.35 + 0.65 * Math.min(1, orbitContext.orbital.horizonDistance() / 9)
    );
  };

  orbitContext.orbital.crossHorizon = function crossHorizon() {
    if (orbitContext.session.paused) {
      orbitContext.simulation.queueOrder(() =>
        orbitContext.orbital.crossHorizon(),
      );
      return;
    }
    if (
      orbitContext.orbital.horizonFlight ||
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.terrestrial.surfacePlanet ||
      !orbitContext.orbital.warpArmed ||
      orbitContext.orbital.warpArmed.owner !== "player"
    )
      return;
    const source = orbitContext.orbital.warpArmed;
    orbitContext.orbital.warpArmed = null;
    orbitContext.orbital.warpDestination = null;
    orbitContext.orbital.galaxyFlight = null;
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.orbital.horizonFlight = {
      start: performance.now(),
      changed: false,
      source: source.name,
      planet: { ...source },
    };
    document.getElementById("warp").textContent = "✧ Horizon transit";
  };

  orbitContext.orbital.refreshGalaxy = function refreshGalaxy() {
    orbitContext.orbital.starNeighbors = orbitContext.orbital.galaxyStars
      .filter((s) => s.id !== orbitContext.campaign.systemNumber)
      .map((s) => ({
        ...s,
        offset: s.id - orbitContext.campaign.systemNumber,
      }));
  };

  orbitContext.orbital.starPoint = function starPoint(s) {
    const home =
      orbitContext.orbital.galaxyStars.find(
        (q) => q.id === orbitContext.campaign.systemNumber,
      ) || orbitContext.orbital.galaxyStars[0];
    return {
      x:
        orbitContext.render.center.x +
        (s.dx - home.dx) *
          Math.max(orbitContext.render.width, orbitContext.render.height),
      y:
        orbitContext.render.center.y +
        (s.dy - home.dy) *
          Math.max(orbitContext.render.width, orbitContext.render.height),
    };
  };

  orbitContext.orbital.livingKey = function livingKey(id) {
    return (orbitContext.campaign.inverseUniverse ? "I:" : "C:") + id;
  };

  orbitContext.orbital.neighborPlanets = function neighborPlanets(s) {
    const key = orbitContext.orbital.livingKey(s.id);
    if (!orbitContext.campaign.livingSystems.has(key))
      orbitContext.campaign.livingSystems.set(key, {
        clock: 0,
        age: 0,
        shots: [],
        planets: Array.from({ length: 6 }, (_, i) => ({
          id: i,
          orbit: [230, 135, 210, 285, 345, 390][i],
          angle:
            [3.45, 0.25, 2.4, 4.2, 1.25, 3][i] +
            (s.id - 1) * 0.37 * (i % 2 ? 1 : -1),
          speed: [0.1, 0.18, -0.11, 0.08, -0.055, 0.042][i],
          owner: orbitContext.campaign.claimedStars.has(s.id)
            ? "player"
            : ["neutral", "neutral", "neutral", "enemy", "enemy", "neutral"][i],
          units: [42, 18, 25, 32, 34, 15][i],
          production: [1.7, 1.05, 1.2, 1.35, 1.4, 1][i],
        })),
      });
    return orbitContext.campaign.livingSystems.get(key).planets;
  };

  orbitContext.orbital.neighborPosition = function neighborPosition(n, p) {
    const a = n.angle,
      rr = n.orbit * orbitContext.render.scale;
    return {
      x:
        p.x +
        rr *
          (orbitContext.config.ORBIT_X *
            Math.cos(a) *
            Math.cos(orbitContext.config.ORBIT_TILT) -
            orbitContext.config.ORBIT_Y *
              Math.sin(a) *
              Math.sin(orbitContext.config.ORBIT_TILT)),
      y:
        p.y +
        rr *
          (orbitContext.config.ORBIT_X *
            Math.cos(a) *
            Math.sin(orbitContext.config.ORBIT_TILT) +
            orbitContext.config.ORBIT_Y *
              Math.sin(a) *
              Math.cos(orbitContext.config.ORBIT_TILT)),
    };
  };

  orbitContext.orbital.tickNeighbors = function tickNeighbors(dt) {
    orbitContext.campaign.neighborClock += dt;
    if (orbitContext.campaign.neighborClock < 0.1) return;
    const d = orbitContext.campaign.neighborClock;
    orbitContext.campaign.neighborClock = 0;
    for (const st of orbitContext.orbital.starNeighbors) {
      const p = orbitContext.orbital.starPoint(st);
      if (
        Math.hypot(
          p.x - orbitContext.render.center.x,
          p.y - orbitContext.render.center.y,
        ) >
        Math.max(orbitContext.render.width, orbitContext.render.height) * 3
      )
        continue;
      if (orbitContext.campaign.planets.some((p) => p.systemId === st.id))
        continue;
      const ns = orbitContext.orbital.neighborPlanets(st),
        state = orbitContext.campaign.livingSystems.get(
          orbitContext.orbital.livingKey(st.id),
        );
      state.age += d;
      state.clock += (d * orbitContext.campaign.rivalAggression) / 100;
      for (const n of ns) {
        n.angle +=
          n.speed * d * (orbitContext.campaign.inverseUniverse ? -1 : 1);
        if (n.owner !== "neutral")
          n.units = Math.max(
            1,
            n.units +
              n.production *
                d *
                (orbitContext.campaign.inverseUniverse ? -0.25 : 1),
          );
      }
      if (orbitContext.campaign.rivalAggression > 0 && state.clock >= 3) {
        state.clock = 0;
        for (const n of ns.filter(
          (n) => n.owner === "enemy" && !n.allied && n.units > 12,
        )) {
          const target = ns
            .filter((q) => q.owner !== "enemy")
            .sort((a, b) => a.units - b.units)[0];
          if (target) {
            n.units -= 3;
            state.shots.push({ from: n.id, to: target.id, age: 0 });
          }
        }
      }
      for (const shot of state.shots) {
        shot.age += d;
        if (shot.age >= 2) {
          const q = ns.find((n) => n.id === shot.to);
          if (q) {
            q.units -= 3;
            if (q.units <= 0) {
              q.owner = "enemy";
              q.units = 1;
            }
          }
        }
      }
      state.shots = state.shots.filter((q) => q.age < 2);
    }
  };

  orbitContext.orbital.saveLivingSystem = function saveLivingSystem() {
    for (const id of new Set(
      orbitContext.campaign.planets.map(
        (p) => p.systemId || orbitContext.campaign.systemNumber,
      ),
    )) {
      orbitContext.campaign.livingSystems.set(
        orbitContext.orbital.livingKey(id),
        {
          clock: 0,
          age: orbitContext.campaign.elapsed,
          shots: [],
          planets: orbitContext.campaign.planets
            .filter(
              (p) => (p.systemId || orbitContext.campaign.systemNumber) === id,
            )
            .map((p) => ({
              ...p,
              moonHost: null,
              freeOrbit: false,
              angle:
                p.angle +
                orbitContext.campaign.elapsed *
                  p.speed *
                  (orbitContext.campaign.inverseUniverse ? -1 : 1),
            })),
        },
      );
    }
  };

  orbitContext.orbital.activateLocalSystems = function activateLocalSystems() {
    const template = orbitContext.campaign.planets[0];
    if (!template) return;
    for (const st of orbitContext.orbital.starNeighbors) {
      const q = orbitContext.orbital.starPoint(st);
      if (
        orbitContext.simulation.stellarState(st.id).nova >= 0 ||
        Math.hypot(
          q.x - orbitContext.render.center.x,
          q.y - orbitContext.render.center.y,
        ) >
          Math.max(orbitContext.render.width, orbitContext.render.height) *
            1.6 ||
        orbitContext.campaign.planets.some((p) => p.systemId === st.id)
      )
        continue;
      for (const [i, n] of orbitContext.orbital.neighborPlanets(st).entries()) {
        orbitContext.campaign.planets.push({
          ...template,
          ...n,
          id: st.id * 1000 + i,
          systemId: st.id,
          name: ["Home", "Cinder", "Moss", "Azure", "Ember", "Drift"][i % 6],
          angle:
            n.angle -
            orbitContext.campaign.elapsed *
              n.speed *
              (orbitContext.campaign.inverseUniverse ? -1 : 1),
          eccentricity:
            n.eccentricity ?? [0.06, 0.12, 0.36, 0.24, 0.52, 0.64][i % 6],
          moonHost: null,
          freeOrbit: false,
          perturbX: 0,
          perturbY: 0,
          perturbVX: 0,
          perturbVY: 0,
          dx: 0,
          dy: 0,
          shield: n.shield ?? 0,
          photons: n.photons ?? 0,
          lasers: n.lasers ?? 0,
          atomic: n.atomic ?? 0,
          driveFuel: n.driveFuel ?? 0,
        });
      }
    }
    orbitContext.orbital.position();
  };

  orbitContext.orbital.novaAge = function novaAge() {
    return orbitContext.campaign.chronoRun?.nova &&
      orbitContext.campaign.chronoRun.age <
        orbitContext.campaign.chronoRun.novaDuration
      ? Math.max(
          0,
          orbitContext.campaign.chronoRun.novaAge *
            (1 -
              orbitContext.campaign.chronoRun.age /
                orbitContext.campaign.chronoRun.novaDuration),
        )
      : Math.max(
          0,
          (performance.now() - orbitContext.campaign.novaAtWall) / 1000,
        );
  };

  orbitContext.orbital.chronoRecord = function chronoRecord() {
    if (!orbitContext.campaign.chronoRecording) return;
    orbitContext.campaign.chronoHistory.push(
      structuredClone({
        planets: orbitContext.campaign.planets,
        ships: orbitContext.campaign.ships,
        resources: orbitContext.campaign.resources,
        comets: orbitContext.campaign.comets,
        cometNext: orbitContext.campaign.cometNext,
        cometBlasts: orbitContext.campaign.cometBlasts,
        portals: orbitContext.campaign.portals,
        storm: orbitContext.campaign.storm,
        selectedPlanet: orbitContext.session.selectedPlanet,
        pendingResource: orbitContext.input.pendingResource,
        photonTarget: orbitContext.input.photonTarget,
        laserBeams: orbitContext.campaign.laserBeams,
        laserImpacts: orbitContext.campaign.laserImpacts,
        atomicProbes: orbitContext.campaign.atomicProbes,
        captureWaves: orbitContext.render.captureWaves,
        dramatic: orbitContext.campaign.dramatic,
        elapsed: orbitContext.campaign.elapsed,
        seed: orbitContext.campaign.seed,
        resourceClock: orbitContext.campaign.resourceClock,
        enemyClock: orbitContext.campaign.enemyClock,
        transition: orbitContext.session.transition,
        visualClock: orbitContext.render.visualClock,
        captureChime: orbitContext.session.captureChime,
        conquestCount: orbitContext.campaign.conquestCount,
        conquestMilestones: orbitContext.campaign.conquestMilestones,
        sunAbsorbed: orbitContext.campaign.sunAbsorbed,
        gameOver: orbitContext.campaign.gameOver,
        campaignWon: orbitContext.campaign.campaignWon,
        systemsConquered: orbitContext.campaign.systemsConquered,
        weaponMode: orbitContext.session.weaponMode,
        novaTriggered: orbitContext.campaign.novaTriggered,
        novaAt: orbitContext.campaign.novaAt,
        novaParticles: orbitContext.campaign.novaParticles,
        crystalState: orbitContext.campaign.crystalState,
      }),
    );
    while (orbitContext.campaign.chronoHistory.length > 51)
      orbitContext.campaign.chronoHistory.shift();
  };

  orbitContext.orbital.chronoRestore = function chronoRestore(s) {
    orbitContext.render.victoryScene = null;
    ({
      planets: orbitContext.campaign.planets,
      ships: orbitContext.campaign.ships,
      resources: orbitContext.campaign.resources,
      comets: orbitContext.campaign.comets,
      cometNext: orbitContext.campaign.cometNext,
      cometBlasts: orbitContext.campaign.cometBlasts,
      portals: orbitContext.campaign.portals,
      storm: orbitContext.campaign.storm,
      selectedPlanet: orbitContext.session.selectedPlanet,
      pendingResource: orbitContext.input.pendingResource,
      photonTarget: orbitContext.input.photonTarget,
      laserBeams: orbitContext.campaign.laserBeams,
      laserImpacts: orbitContext.campaign.laserImpacts,
      atomicProbes: orbitContext.campaign.atomicProbes,
      captureWaves: orbitContext.render.captureWaves,
      dramatic: orbitContext.campaign.dramatic,
      elapsed: orbitContext.campaign.elapsed,
      seed: orbitContext.campaign.seed,
      resourceClock: orbitContext.campaign.resourceClock,
      enemyClock: orbitContext.campaign.enemyClock,
      transition: orbitContext.session.transition,
      visualClock: orbitContext.render.visualClock,
      captureChime: orbitContext.session.captureChime,
      conquestCount: orbitContext.campaign.conquestCount,
      conquestMilestones: orbitContext.campaign.conquestMilestones,
      sunAbsorbed: orbitContext.campaign.sunAbsorbed,
      gameOver: orbitContext.campaign.gameOver,
      campaignWon: orbitContext.campaign.campaignWon,
      systemsConquered: orbitContext.campaign.systemsConquered,
      weaponMode: orbitContext.session.weaponMode,
      novaTriggered: orbitContext.campaign.novaTriggered,
      novaAt: orbitContext.campaign.novaAt,
      novaParticles: orbitContext.campaign.novaParticles,
      crystalState: orbitContext.campaign.crystalState,
    } = structuredClone(s));
    orbitContext.campaign.resources = orbitContext.campaign.resources.filter(
      (o) => !orbitContext.campaign.chronoSpent.has(o.id),
    );
    if (
      orbitContext.input.pendingResource &&
      orbitContext.campaign.chronoSpent.has(
        orbitContext.input.pendingResource.id,
      )
    )
      orbitContext.input.pendingResource = null;
    orbitContext.interface.banner.classList.toggle(
      "visible",
      orbitContext.campaign.gameOver,
    );
    orbitContext.interface.updateHUD();
    orbitContext.interface.showEquipment();
    orbitContext.interface.updateSystemButton();
  };

  orbitContext.orbital.chronoStart = function chronoStart() {
    orbitContext.orbital.warpArmed = null;
    if (
      (orbitContext.campaign.novaTriggered &&
        orbitContext.orbital.novaAge() >= 5) ||
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      (!orbitContext.campaign.chronoCharges &&
        orbitContext.campaign.crystalState.energy < 50) ||
      orbitContext.campaign.chronoHistory.length < 2 ||
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive
    )
      return;
    const energyCost = orbitContext.campaign.crystalState.energy >= 50 ? 50 : 0;
    if (!energyCost) orbitContext.campaign.chronoCharges--;
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    const explosionAge = orbitContext.campaign.novaTriggered
      ? orbitContext.orbital.novaAge()
      : 0;
    orbitContext.campaign.chronoRun = {
      energyCost,
      age: 0,
      frames: orbitContext.campaign.chronoHistory.slice(),
      nova: orbitContext.campaign.novaTriggered,
      novaAge: explosionAge,
      novaDuration: orbitContext.campaign.novaTriggered
        ? Math.max(0.15, explosionAge / 2)
        : 0,
    };
    orbitContext.interface.chronoUI();
    if (
      orbitContext.audio.context &&
      orbitContext.audio.musicEnabled &&
      orbitContext.audio.context.state === "running"
    ) {
      const t = orbitContext.audio.context.currentTime;
      for (let i = 0; i < 10; i++)
        orbitContext.audio.note(84 - i * 3, t + i * 0.45, 0.42, "sine", 0.035);
    }
  };

  orbitContext.orbital.chronoTick = function chronoTick(dt) {
    const run = orbitContext.campaign.chronoRun;
    run.age = Math.min(5, run.age + dt);
    if (run.nova && run.age < run.novaDuration) {
      orbitContext.interface.chronoUI();
      return;
    }
    const frames = run.frames,
      index = Math.max(
        0,
        Math.round(
          (frames.length - 1) *
            (1 - (run.age - run.novaDuration) / (5 - run.novaDuration)),
        ),
      );
    orbitContext.orbital.chronoRestore(frames[index]);
    if (run.age >= 5) {
      orbitContext.campaign.crystalState.energy = Math.max(
        0,
        orbitContext.campaign.crystalState.energy - run.energyCost,
      );
      orbitContext.campaign.chronoHistory = [];
      orbitContext.orbital.chronoRecord();
      orbitContext.campaign.chronoSample = 0;
      orbitContext.campaign.chronoRun = null;
      orbitContext.input.touches.clear();
    }
    orbitContext.interface.chronoUI();
  };

  orbitContext.orbital.planetCenter = function planetCenter(p) {
    const st =
      p.systemId && p.systemId !== orbitContext.campaign.systemNumber
        ? orbitContext.orbital.galaxyStars.find((s) => s.id === p.systemId)
        : null;
    return st ? orbitContext.orbital.starPoint(st) : orbitContext.render.center;
  };

  orbitContext.orbital.orbitPoint = function orbitPoint(p, a) {
    const c = orbitContext.orbital.planetCenter(p);
    const r = p.orbit * orbitContext.render.scale,
      e = p.eccentricity ?? 0,
      tilt = p.apsis ?? orbitContext.config.ORBIT_TILT;
    let E = a;
    for (let i = 0; i < 7; i++)
      E -= (E - e * Math.sin(E) - a) / (1 - e * Math.cos(E));
    const x = r * orbitContext.config.ORBIT_X * (Math.cos(E) - e),
      y = r * orbitContext.config.ORBIT_Y * Math.sqrt(1 - e * e) * Math.sin(E);
    return {
      x: c.x + x * Math.cos(tilt) - y * Math.sin(tilt),
      y: c.y + x * Math.sin(tilt) + y * Math.cos(tilt),
    };
  };

  orbitContext.orbital.pursuitVelocity = function pursuitVelocity(p) {
    if (p && p._pvTime === orbitContext.campaign.elapsed && p._pv) return p._pv;
    return orbitContext.orbital.pursuitVelocityRaw(p);
  };

  orbitContext.orbital.pursuitVelocityRaw = function pursuitVelocityRaw(p) {
    if (!p) return { vx: 0, vy: 0 };
    if (p.freeOrbit) return { vx: p.dx || 0, vy: p.dy || 0 };
    if (p.moonHost) {
      const h = orbitContext.orbital.pursuitVelocity(p.moonHost),
        v = p.moonRadius * p.moonSpeed;
      return {
        vx: h.vx - Math.sin(p.moonAngle) * v,
        vy: h.vy + Math.cos(p.moonAngle) * v * 0.83,
      };
    }
    const v = orbitContext.orbital.orbitVelocity(
        p,
        p.angle +
          orbitContext.campaign.elapsed *
            p.speed *
            (orbitContext.campaign.inverseUniverse ? -1 : 1),
      ),
      sign = orbitContext.campaign.inverseUniverse ? -1 : 1;
    p._pvTime = orbitContext.campaign.elapsed;
    return (p._pv = {
      vx: v.vx * sign + (p.perturbVX || 0),
      vy: v.vy * sign + (p.perturbVY || 0),
    });
  };

  orbitContext.orbital.pursuitFloor = function pursuitFloor(o, vx, vy, x, y) {
    const min = 1.1 * Math.hypot(vx, vy),
      speed = Math.hypot(o.vx, o.vy);
    if (Number.isFinite(min) && speed < min) {
      const a =
        speed > 0 ? Math.atan2(o.vy, o.vx) : Math.atan2(y - o.y, x - o.x);
      o.vx = Math.cos(a) * min;
      o.vy = Math.sin(a) * min;
    }
  };

  orbitContext.orbital.orbitVelocity = function orbitVelocity(p, a) {
    const h = 0.0001,
      A = orbitContext.orbital.orbitPoint(p, a - h),
      B = orbitContext.orbital.orbitPoint(p, a + h),
      f = p.speed / (2 * h);
    return { vx: (B.x - A.x) * f, vy: (B.y - A.y) * f };
  };

  orbitContext.orbital.planetDepth = function planetDepth(p) {
    const extent = Math.max(
        1,
        p.orbit * orbitContext.render.scale * orbitContext.config.ORBIT_Y,
      ),
      relative = (p.y - orbitContext.render.center.y) / extent;
    return Math.max(0.72, Math.min(1.32, 1 + relative * 0.24));
  };

  orbitContext.orbital.position = function position() {
    for (const p of orbitContext.campaign.planets) {
      if (p.freeOrbit || p.moonHost) continue;
      const a =
          p.angle +
          orbitContext.campaign.elapsed *
            p.speed *
            (orbitContext.campaign.inverseUniverse ? -1 : 1),
        point = orbitContext.orbital.orbitPoint(p, a);
      p.x = point.x + p.perturbX;
      p.y = point.y + p.perturbY;
    }
    for (const p of orbitContext.campaign.planets) {
      if (!p.moonHost) continue;
      const h = p.moonHost;
      if (h.units <= 0) {
        orbitContext.simulation.releaseMoon(p);
        continue;
      }
      p.moonRadius = Math.max(
        p.moonRadius,
        (1.75 *
          (orbitContext.simulation.radius(p) +
            orbitContext.simulation.radius(h) +
            14 * orbitContext.render.scale)) /
          0.83,
      );
      const solarDistance = Math.hypot(
          p.x - orbitContext.render.center.x,
          p.y - orbitContext.render.center.y,
        ),
        hostDistance = Math.hypot(
          h.x - orbitContext.render.center.x,
          h.y - orbitContext.render.center.y,
        ),
        soft = Math.max(
          orbitContext.simulation.sunRadius(),
          30 * orbitContext.render.scale,
        );
      const tidal = Math.max(
        -0.12,
        Math.min(
          0.12,
          (0.12 * (hostDistance - solarDistance)) /
            Math.max(soft, p.moonRadius),
        ),
      );
      p.moonAngle += (p.moonSpeed * (1 + tidal)) / 60;
      const a = p.moonAngle;
      p.x = h.x + Math.cos(a) * p.moonRadius;
      p.y = h.y + Math.sin(a) * p.moonRadius * 0.83;
    }
    // Projected orbital crossings are not physical collisions; preserve continuous paths.
  };

  orbitContext.orbital.startWarp = function startWarp() {
    if (
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive ||
      orbitContext.campaign.gameOver
    )
      return;
    if (orbitContext.orbital.warpArmed) {
      orbitContext.orbital.warpArmed = null;
      return;
    }
    orbitContext.orbital.warpArmed =
      orbitContext.session.selectedPlanet?.owner === "player"
        ? orbitContext.session.selectedPlanet
        : orbitContext.campaign.planets.find((p) => p.owner === "player");
    if (orbitContext.orbital.warpArmed)
      orbitContext.session.selectedPlanet = orbitContext.orbital.warpArmed;
  };

  orbitContext.orbital.launchWarp = function launchWarp(s) {
    if (orbitContext.session.paused) {
      const source = orbitContext.orbital.warpArmed;
      orbitContext.simulation.queueOrder(() => {
        orbitContext.orbital.warpArmed = source;
        orbitContext.orbital.launchWarp(s);
      });
      return;
    }
    const p = orbitContext.orbital.warpArmed;
    if (
      !p ||
      p.owner !== "player" ||
      orbitContext.campaign.gameOver ||
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.warpRun
    )
      return;
    const dest = orbitContext.orbital.starPoint(s),
      arrival = orbitContext.orbital.neighborPlanets(s)[0],
      a = arrival.angle,
      rr = 470 * orbitContext.render.scale;
    orbitContext.orbital.warpRun = {
      destination: s,
      visualStage: orbitContext.audio.conquestStage(),
      visualSeed: orbitContext.audio.worldState().seed,
      visualTime:
        orbitContext.campaign.elapsed + orbitContext.render.visualTimeOffset,
      visualClockAt: orbitContext.render.visualClock,
      dramaticAge:
        orbitContext.campaign.elapsed - orbitContext.campaign.dramatic.at,
      dramaticLevel: orbitContext.campaign.dramatic.level,
      scoreAge: orbitContext.campaign.elapsed - orbitContext.audio.scoreImpact,
      preview: orbitContext.orbital.neighborPlanets(s).map((n) => ({ ...n })),
      arrivalAngle: a,
      departureTime: orbitContext.campaign.elapsed,
      age: 0,
      planet: p,
      charges: orbitContext.campaign.chronoCharges,
      from: { x: p.x, y: p.y },
      to: {
        x:
          dest.x +
          rr *
            (orbitContext.config.ORBIT_X *
              Math.cos(a) *
              Math.cos(orbitContext.config.ORBIT_TILT) -
              orbitContext.config.ORBIT_Y *
                Math.sin(a) *
                Math.sin(orbitContext.config.ORBIT_TILT)),
        y:
          dest.y +
          rr *
            (orbitContext.config.ORBIT_X *
              Math.cos(a) *
              Math.sin(orbitContext.config.ORBIT_TILT) +
              orbitContext.config.ORBIT_Y *
                Math.sin(a) *
                Math.cos(orbitContext.config.ORBIT_TILT)),
      },
      zoom: orbitContext.render.cameraZoom,
      camX: orbitContext.render.cameraX,
      camY: orbitContext.render.cameraY,
    };
    orbitContext.orbital.warpArmed = null;
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
  };

  orbitContext.orbital.tickWarp = function tickWarp(dt) {
    orbitContext.orbital.warpRun.age += dt;
    if (orbitContext.orbital.warpRun.age < 8) return;
    const run = orbitContext.orbital.warpRun,
      old = run.planet,
      dest = orbitContext.orbital.starPoint(run.destination);
    orbitContext.orbital.warpRun = null;
    orbitContext.orbital.saveLivingSystem();
    orbitContext.campaign.systemNumber = run.destination.id;
    orbitContext.simulation.init();
    orbitContext.render.visualStageBase = run.visualStage;
    orbitContext.render.visualSeedOverride = run.visualSeed;
    orbitContext.render.visualTimeOffset = run.visualTime;
    orbitContext.render.visualClock = run.visualClockAt;
    orbitContext.campaign.dramatic = {
      at: -run.dramaticAge,
      level: run.dramaticLevel,
    };
    orbitContext.audio.scoreImpact = -run.scoreAge;
    const template = orbitContext.campaign.planets[0];
    orbitContext.campaign.planets = run.preview.map((n, i) => ({
      ...template,
      ...n,
      id: n.id ?? i,
      angle: n.angle,
      moonHost: null,
      freeOrbit: false,
      perturbX: 0,
      perturbY: 0,
      perturbVX: 0,
      perturbVY: 0,
      dx: 0,
      dy: 0,
    }));
    const p = {
      ...template,
      ...old,
      id: Math.max(...orbitContext.campaign.planets.map((q) => q.id)) + 1,
      orbit: 470,
      angle: run.arrivalAngle,
      speed: 0.045,
      freeOrbit: false,
      moonHost: null,
      perturbX: 0,
      perturbY: 0,
      perturbVX: 0,
      perturbVY: 0,
      dx: 0,
      dy: 0,
      boostUntil: Math.max(0, old.boostUntil - run.departureTime),
      gravityUntil: Math.max(0, old.gravityUntil - run.departureTime),
      laserReadyAt: Math.max(0, old.laserReadyAt - run.departureTime),
    };
    orbitContext.campaign.planets.push(p);
    orbitContext.orbital.activateLocalSystems();
    orbitContext.audio.scoreOwners = new Map(
      orbitContext.campaign.planets.map((q) => [q.id, q.owner]),
    );
    orbitContext.orbital.position();
    orbitContext.render.cameraZoom = 1;
    orbitContext.render.cameraX = orbitContext.render.center.x - p.x;
    orbitContext.render.cameraY = orbitContext.render.center.y - p.y;
    orbitContext.session.transition = 0;
    orbitContext.session.selectedPlanet = p;
    orbitContext.campaign.chronoCharges = run.charges;
    orbitContext.campaign.chronoHistory = [];
    orbitContext.orbital.chronoRecord();
    orbitContext.interface.updateHUD();
    orbitContext.interface.showEquipment();
    orbitContext.interface.chronoUI();
  };

  orbitContext.orbital.nextSystem = function nextSystem() {
    if (orbitContext.campaign.chronoRun || orbitContext.orbital.warpRun) return;
    orbitContext.persistence.repository.allowNewCampaign();
    if (
      (orbitContext.campaign.gameOver && orbitContext.campaign.campaignWon) ||
      !orbitContext.campaign.gameOver
    )
      orbitContext.campaign.systemNumber =
        orbitContext.orbital.galaxyStars.find(
          (s) =>
            !orbitContext.campaign.claimedStars.has(s.id) &&
            s.id !== orbitContext.campaign.systemNumber,
        )?.id || orbitContext.campaign.systemNumber;
    orbitContext.simulation.init();
  };

  orbitContext.orbital.launchBeacon = function launchBeacon(o) {
    if (orbitContext.session.paused) {
      const source = orbitContext.session.selectedPlanet;
      orbitContext.simulation.queueOrder(() => {
        const old = orbitContext.session.selectedPlanet;
        orbitContext.session.selectedPlanet = source;
        orbitContext.orbital.launchBeacon(o);
        orbitContext.session.selectedPlanet = old;
      });
      return;
    }
    const p =
      orbitContext.session.selectedPlanet?.owner === "player"
        ? orbitContext.session.selectedPlanet
        : orbitContext.campaign.planets.find(
            (p) => p.owner === "player" && !p.systemId,
          ) || orbitContext.campaign.planets.find((p) => p.owner === "player");
    if (
      !p ||
      orbitContext.campaign.beaconRecords.has(o.key) ||
      orbitContext.campaign.beaconProbes.some((b) => b.key === o.key)
    )
      return;
    const a = Math.atan2(o.y - p.y, o.x - p.x),
      r = orbitContext.simulation.radius(p) + 4;
    orbitContext.campaign.beaconProbes.push({
      key: o.key,
      x: p.x + Math.cos(a) * r,
      y: p.y + Math.sin(a) * r,
      vx: Math.cos(a) * 45,
      vy: Math.sin(a) * 45,
      age: 0,
      system: orbitContext.orbital.livingKey(
        orbitContext.campaign.systemNumber,
      ),
    });
  };

  orbitContext.orbital.tickBeaconProbes = function tickBeaconProbes(os) {
    if (orbitContext.session.paused) return;
    const now = performance.now(),
      dt =
        Math.min(
          0.05,
          Math.max(
            0,
            (now - (orbitContext.orbital.beaconTickAt || now)) / 1000,
          ),
        ) * orbitContext.campaign.gameSpeed;
    orbitContext.orbital.beaconTickAt = now;
    for (let i = orbitContext.campaign.beaconProbes.length - 1; i >= 0; i--) {
      const b = orbitContext.campaign.beaconProbes[i],
        o = os.find((o) => o.key === b.key);
      if (
        !o ||
        b.system !==
          orbitContext.orbital.livingKey(orbitContext.campaign.systemNumber) ||
        b.age > 45 ||
        ![b.x, b.y, b.vx, b.vy, o.x, o.y].every(Number.isFinite)
      ) {
        orbitContext.campaign.beaconProbes.splice(i, 1);
        continue;
      }
      const dx = o.x - b.x,
        dy = o.y - b.y,
        d = Math.hypot(dx, dy),
        reach = o.p ? orbitContext.simulation.radius(o.p) + 3 : 5;
      if (d <= reach && b.age > 0.25) {
        orbitContext.campaign.beaconRecords.set(o.key, o.name);
        orbitContext.campaign.beaconPulses.push({ key: o.key, at: now });
        orbitContext.campaign.beaconProbes.splice(i, 1);
        continue;
      }
      const future =
          o.kind === "comet"
            ? orbitContext.simulation.cometPoint(o.c, o.c.m + 0.115)
            : null,
        tvx = future
          ? (future.x - o.x) * 10
          : o.p
            ? orbitContext.orbital.pursuitVelocity(o.p).vx
            : 0,
        tvy = future
          ? (future.y - o.y) * 10
          : o.p
            ? orbitContext.orbital.pursuitVelocity(o.p).vy
            : 0,
        speed = Math.max(320, Math.hypot(tvx, tvy) * 1.6 + 80);
      let lead = Math.min(8, d / speed),
        aim = { x: o.x, y: o.y };
      if (!b.aim || now - (b.aimAt || 0) >= 100) {
        for (let j = 0; j < 2; j++) {
          aim =
            o.kind === "comet"
              ? orbitContext.simulation.cometPoint(o.c, o.c.m + 1.15 * lead)
              : { x: o.x + tvx * lead, y: o.y + tvy * lead };
          lead = Math.min(8, Math.hypot(aim.x - b.x, aim.y - b.y) / speed);
        }
        b.aim =
          Number.isFinite(aim.x) && Number.isFinite(aim.y)
            ? aim
            : { x: o.x, y: o.y };
        b.aimAt = now;
      }
      aim = d < 40 ? { x: o.x, y: o.y } : b.aim;
      const ad = Math.hypot(aim.x - b.x, aim.y - b.y) || 1,
        v = Math.min(speed, Math.max(45, d * 3)),
        blend = Math.max(0, 1 - d / 40),
        g = orbitContext.simulation.gravity(b.x, b.y),
        ax = (((aim.x - b.x) / ad) * v + tvx * blend - b.vx) * 6 - g.ax,
        ay = (((aim.y - b.y) / ad) * v + tvy * blend - b.vy) * 6 - g.ay,
        thrust = Math.hypot(ax, ay) || 1,
        k = Math.min(1, Math.max(3000, speed * 12) / thrust);
      b.vx += (g.ax + ax * k) * dt;
      b.vy += (g.ay + ay * k) * dt;
      if (o.kind === "comet") {
        const next = orbitContext.simulation.cometPoint(o.c, o.c.m + 0.00115),
          cometSpeed = Math.hypot(next.x - o.x, next.y - o.y) * 1000,
          minSpeed = cometSpeed * 1.1,
          actual = Math.hypot(b.vx, b.vy);
        if (Number.isFinite(minSpeed) && actual < minSpeed) {
          const heading =
            actual > 0
              ? Math.atan2(b.vy, b.vx)
              : Math.atan2(aim.y - b.y, aim.x - b.x);
          b.vx = Math.cos(heading) * minSpeed;
          b.vy = Math.sin(heading) * minSpeed;
        }
      }
      if (o.p) orbitContext.orbital.pursuitFloor(b, tvx, tvy, o.x, o.y);
      const ox = b.x,
        oy = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.age += dt;
      if (
        b.age > 0.25 &&
        orbitContext.simulation.segmentDistance(o.x, o.y, ox, oy, b.x, b.y) <=
          reach
      ) {
        orbitContext.campaign.beaconRecords.set(o.key, o.name);
        orbitContext.campaign.beaconPulses.push({ key: o.key, at: now });
        orbitContext.campaign.beaconProbes.splice(i, 1);
      }
    }
    while (
      orbitContext.campaign.beaconPulses.length &&
      now - orbitContext.campaign.beaconPulses[0].at > 1800
    )
      orbitContext.campaign.beaconPulses.shift();
  };

  orbitContext.orbital.beaconObjects = function beaconObjects() {
    const out = orbitContext.campaign.planets.map((p) => ({
      key:
        "p:" +
        orbitContext.orbital.livingKey(
          p.systemId || orbitContext.campaign.systemNumber,
        ) +
        ":" +
        p.id,
      name: p.name,
      kind: p.owner,
      x: p.x,
      y: p.y,
      p,
    }));
    for (const c of orbitContext.campaign.comets) {
      c.beaconId ??= ++orbitContext.campaign.beaconSerial;
      out.push({
        key:
          "comet:" +
          orbitContext.orbital.livingKey(orbitContext.campaign.systemNumber) +
          ":" +
          c.beaconId,
        name: "Comet " + c.beaconId,
        kind: "comet",
        x: c.x,
        y: c.y,
        c,
      });
    }
    for (const [id, state] of Object.entries(
      orbitContext.campaign.crystalState.systems,
    )) {
      const star = orbitContext.orbital.galaxyStars.find(
        (q) => q.id === Number(String(id).replace(/^(?:I:|inverse:)/, "")),
      );
      if (!star) continue;
      const pos = orbitContext.orbital.starPoint(star);
      for (const c of state.cubes) {
        c.beaconId ??= ++orbitContext.campaign.beaconSerial;
        const dist = Math.min(
          Math.max(orbitContext.render.width, orbitContext.render.height) * 2.2,
          orbitContext.simulation.sunRadius() * 3.2 + c.age * 22,
        );
        out.push({
          key: "c:" + id + ":" + c.beaconId,
          name: "Black cube " + c.beaconId,
          kind: "cube",
          x:
            (Number(id) === orbitContext.campaign.systemNumber
              ? orbitContext.render.localCubePoint(c)?.x
              : undefined) ?? pos.x + Math.cos(c.a) * dist,
          y:
            (Number(id) === orbitContext.campaign.systemNumber
              ? orbitContext.render.localCubePoint(c)?.y
              : undefined) ?? pos.y + Math.sin(c.a) * dist,
          c,
        });
      }
    }
    return out;
  };

  orbitContext.orbital.beaconNavigate = function beaconNavigate(key) {
    const o = orbitContext.orbital.beaconObjects().find((q) => q.key === key);
    if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return;
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.orbital.beaconFocus = key;
    orbitContext.orbital.galaxyFlight = null;
    orbitContext.render.cameraZoom = 1;
    orbitContext.render.cameraX = -(o.x - orbitContext.render.center.x);
    orbitContext.render.cameraY = -(o.y - orbitContext.render.center.y);
    if (
      !Number.isFinite(orbitContext.render.cameraX) ||
      !Number.isFinite(orbitContext.render.cameraY)
    ) {
      orbitContext.orbital.beaconFocus = null;
      orbitContext.render.cameraX = orbitContext.render.cameraY = 0;
    }
    orbitContext.interface.setRadar(false);
  };
  orbitContext.orbital.horizonFrame = function horizonFrame(t) {
    const f = orbitContext.orbital.horizonFlight,
      u = Math.min(1, (t - f.start) / 10000),
      enter = u < 0.5,
      v = enter ? u * 2 : (1 - u) * 2;
    if (!enter && !f.changed) {
      f.changed = true;
      orbitContext.orbital.saveLivingSystem();
      orbitContext.campaign.inverseUniverse =
        !orbitContext.campaign.inverseUniverse;
      try {
        localStorage.setItem(
          "orbit.inverse",
          orbitContext.campaign.inverseUniverse ? "1" : "0",
        );
      } catch {}
      orbitContext.campaign.claimedStars =
        orbitContext.orbital.loadUniverseClaims();
      orbitContext.campaign.systemNumber = 1;
      orbitContext.simulation.init();
      orbitContext.render.cameraZoom = 0.06;
    }
    orbitContext.render.horizonScene({f,u,enter,v});
    if (u >= 1) orbitContext.orbital.horizonFlight = null;
  };

  orbitContext.orbital.validateWarpSelection = function() {
      if (
        orbitContext.orbital.warpArmed &&
        orbitContext.orbital.warpArmed.owner !== "player"
      )
        orbitContext.orbital.warpArmed = null;
  };

}
