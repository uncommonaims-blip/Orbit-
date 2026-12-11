import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.simulation.init = function init() {
    orbitContext.input.quantumDrag = null;
    orbitContext.campaign.quantumExchange = null;
    orbitContext.campaign.pulseSatellites = [];
    orbitContext.campaign.pulseWaves = [];
    orbitContext.session.pulseArmed = false;
    orbitContext.orbital.galaxyFlight = null;
    orbitContext.render.victoryScene = null;
    orbitContext.orbital.refreshGalaxy();
    orbitContext.render.visualStageBase = null;
    orbitContext.render.visualSeedOverride = null;
    orbitContext.render.visualTimeOffset = 0;
    orbitContext.orbital.warpArmed = null;
    orbitContext.orbital.warpDestination = null;
    orbitContext.interface.setControlText("warp", "✧ Warp");
    orbitContext.render.cameraZoom = 1;
    orbitContext.render.cameraX = 0;
    orbitContext.render.cameraY = 0;
    orbitContext.campaign.chronoHistory = [];
    orbitContext.campaign.chronoCharges = 5;
    orbitContext.campaign.chronoSpent.clear();
    orbitContext.campaign.chronoNext = 180;
    orbitContext.campaign.chronoSample = 0;
    orbitContext.campaign.chronoRun = null;
    if (orbitContext.campaign.systemNumber === 1)
      orbitContext.audio.resetMusicProgression();
    orbitContext.campaign.seed =
      45219 + orbitContext.campaign.systemNumber * 7919;
    orbitContext.campaign.elapsed = 0;
    orbitContext.render.captureWaves = [];
    orbitContext.campaign.resources = [];
    orbitContext.campaign.comets = [];
    orbitContext.campaign.cometNext = 45;
    orbitContext.campaign.cometBlasts = [];
    orbitContext.campaign.sunAbsorbed = 0;
    orbitContext.campaign.laserImpacts = [];
    orbitContext.campaign.atomicProbes = [];
    orbitContext.campaign.novaAt = -1;
    orbitContext.campaign.novaParticles = [];
    orbitContext.campaign.novaTriggered = false;
    orbitContext.session.selectedPlanet = null;
    orbitContext.input.pendingResource = null;
    orbitContext.input.photonTarget = null;
    orbitContext.campaign.laserBeams = [];
    orbitContext.campaign.conquestMilestones = 0;
    orbitContext.campaign.resourceClock = 0;
    orbitContext.campaign.portals = [];
    orbitContext.campaign.storm = null;
    orbitContext.session.transition = 2.8;
    orbitContext.render.visualClock = 0;
    orbitContext.campaign.enemyClock = 0;
    orbitContext.campaign.campaignWon = false;
    orbitContext.campaign.ships = [];
    orbitContext.input.drag = null;
    orbitContext.input.pointer = null;
    orbitContext.campaign.fireClock = 0;
    orbitContext.input.touches.clear();
    orbitContext.campaign.gameOver = false;
    orbitContext.interface.banner.classList.remove("visible");
    const specs = [
      ["Home", 230, 3.45, 0.1, 24, "player", 42, 1.7, 0],
      ["Cinder", 135, 0.25, 0.18, 18, "neutral", 18, 1.05, 0],
      ["Moss", 210, 2.4, -0.11, 21, "neutral", 25, 1.2, 0],
      ["Azure", 285, 4.2, 0.08, 22, "enemy", 32, 1.35, 0],
      ["Ember", 345, 1.25, -0.055, 23, "enemy", 34, 1.4, 0],
      ["Drift", 390, 3.0, 0.042, 17, "neutral", 15, 1, 0],
    ];
    orbitContext.campaign.planets = specs.map((s, i) => ({
      id: i,
      name: s[0],
      orbit: s[1],
      eccentricity: [0.06, 0.12, 0.36, 0.24, 0.52, 0.64][i],
      apsis:
        orbitContext.config.ORBIT_TILT +
        [0, 0.35, 1.1, -0.65, 2.2, -1.4][i] +
        (orbitContext.campaign.systemNumber - 1) * 0.19,
      angle:
        s[2] +
        (orbitContext.campaign.systemNumber - 1) * 0.37 * (i % 2 ? 1 : -1),
      speed:
        s[3] *
        (1 + Math.min(0.22, (orbitContext.campaign.systemNumber - 1) * 0.035)),
      radius: s[4],
      owner: s[5],
      units:
        s[6] +
        (s[5] === "enemy"
          ? Math.min(55, (orbitContext.campaign.systemNumber - 1) * 9)
          : 0),
      production: s[7],
      boostUntil: 0,
      gravityUntil: 0,
      shield: 0,
      photons: 0,
      lasers: 0,
      driveFuel: 0,
      atomic: 0,
      laserReadyAt: 0,
      dx: 0,
      dy: 0,
      freeOrbit: false,
      moonHost: null,
      moonAngle: 0,
      moonRadius: 0,
      moonSpeed: 0,
      moonCooldown: 0,
      perturbX: 0,
      perturbY: 0,
      perturbVX: 0,
      perturbVY: 0,
      phase: s[8],
      x: 0,
      y: 0,
    }));
    orbitContext.audio.scoreOwners = new Map(
      orbitContext.campaign.planets.map((p) => [p.id, p.owner]),
    );
    orbitContext.audio.scoreMerit = 0;
    orbitContext.audio.activeMusicPoints = 0;
    orbitContext.orbital.activateLocalSystems();
    orbitContext.audio.scoreOwners = new Map(
      orbitContext.campaign.planets.map((p) => [p.id, p.owner]),
    );
    orbitContext.orbital.position();
    orbitContext.simulation.setupEnvironment();
    orbitContext.interface.updateHUD();
    orbitContext.interface.updateSystemButton();
    orbitContext.orbital.chronoRecord();
    orbitContext.interface.chronoUI();
  };

  orbitContext.simulation.setupEnvironment = function setupEnvironment() {
    const tier = (orbitContext.campaign.systemNumber - 1) % 4;
    if (orbitContext.campaign.systemNumber >= 3 && tier === 2) {
      orbitContext.campaign.portals = [
        {
          x: orbitContext.render.center.x - 145 * orbitContext.render.scale,
          y: orbitContext.render.center.y - 115 * orbitContext.render.scale,
        },
        {
          x: orbitContext.render.center.x + 150 * orbitContext.render.scale,
          y: orbitContext.render.center.y + 110 * orbitContext.render.scale,
        },
      ];
    }
    if (orbitContext.campaign.systemNumber >= 4 && tier === 3)
      orbitContext.campaign.storm = {
        angle: 0,
        radius: 155 * orbitContext.render.scale,
        width: 65 * orbitContext.render.scale,
      };
    if (orbitContext.campaign.systemNumber >= 5 && tier === 0)
      orbitContext.campaign.portals = [
        {
          x: orbitContext.render.center.x - 160 * orbitContext.render.scale,
          y: orbitContext.render.center.y + 95 * orbitContext.render.scale,
        },
        {
          x: orbitContext.render.center.x + 155 * orbitContext.render.scale,
          y: orbitContext.render.center.y - 100 * orbitContext.render.scale,
        },
      ];
  };

  orbitContext.simulation.resourceType = function resourceType() {
    if (Math.random() < 0.07) return "quantum";
    const n = Math.random();
    return n < 0.075
      ? "atomic"
      : n < 0.16
        ? "shield"
        : n < 0.245
          ? "photon"
          : n < 0.33
            ? "laser"
            : n < 0.41
              ? "drive"
              : n < 0.49
                ? "gravity"
                : n < 0.62
                  ? "boost"
                  : "fleet";
  };

  orbitContext.simulation.spawnResource = function spawnResource(
    type = orbitContext.simulation.resourceType(),
  ) {
    const edge = Math.floor(Math.random() * 4),
      margin = 18,
      x =
        edge === 0
          ? -margin
          : edge === 1
            ? orbitContext.render.width + margin
            : Math.random() * orbitContext.render.width,
      y =
        edge === 2
          ? -margin
          : edge === 3
            ? orbitContext.render.height + margin
            : Math.random() * orbitContext.render.height;
    const theta =
      Math.atan2(
        orbitContext.render.center.y - y,
        orbitContext.render.center.x - x,
      ) +
      (Math.random() - 0.5) * 1.6;
    orbitContext.campaign.resources.push({
      id: orbitContext.campaign.resourceId++,
      x,
      y,
      vx: Math.cos(theta) * (12 + Math.random() * 12),
      vy: Math.sin(theta) * (12 + Math.random() * 12),
      type,
      value: 8 + Math.floor(Math.random() * 9),
      size: (5 + Math.random() * 7) * 1.5,
      rotation: Math.random() * orbitContext.config.TAU,
      spin: (Math.random() - 0.5) * 1.2,
      shape: Array.from({ length: 9 }, () => 0.73 + Math.random() * 0.5),
      target: null,
      life: 0,
    });
  };

  orbitContext.simulation.claimResource = function claimResource(x, y) {
    orbitContext.simulation.selectSoleOwnedPlanet();
    const r = orbitContext.campaign.resources.find(
      (o) =>
        !o.target &&
        Math.hypot(o.x - x, o.y - y) <
          Math.max(32, o.size * 1.5 * orbitContext.render.scale + 16) /
            Math.min(1, orbitContext.render.cameraZoom),
    );
    if (!r) return false;
    if (orbitContext.session.selectedPlanet?.owner === "player") {
      r.target = orbitContext.session.selectedPlanet;
      orbitContext.input.pendingResource = null;
    } else orbitContext.input.pendingResource = r;
    orbitContext.interface.showEquipment();
    return true;
  };

  orbitContext.simulation.updateResources = function updateResources(dt) {
    const owned = orbitContext.campaign.planets.filter(
      (p) => p.owner === "player",
    );
    if (orbitContext.campaign.elapsed >= orbitContext.campaign.chronoNext) {
      orbitContext.campaign.chronoNext += 180;
      orbitContext.simulation.spawnResource("chrono");
    }
    orbitContext.campaign.resourceClock += dt;
    const density = Math.max(1, orbitContext.campaign.planets.length / 6);
    const interval =
      (owned.length <= 1 ? 5 / 3 : 11 / 3) / Math.min(4, density);
    if (orbitContext.campaign.resourceClock >= interval) {
      orbitContext.campaign.resourceClock = 0;
      if (orbitContext.campaign.resources.length < Math.min(72, 24 * density))
        orbitContext.simulation.spawnResource();
    }
    for (let i = orbitContext.campaign.resources.length - 1; i >= 0; i--) {
      const o = orbitContext.campaign.resources[i];
      o.life += dt;
      if (o.target) {
        if (o.target.owner !== "player") o.target = owned[0] || null;
        if (o.target) {
          const dx = o.target.x - o.x,
            dy = o.target.y - o.y,
            d = Math.hypot(dx, dy) || 1;
          const tv = orbitContext.orbital.pursuitVelocity(o.target),
            speed = Math.max(260, 1.1 * Math.hypot(tv.vx, tv.vy));
          if (d < Math.max(30, orbitContext.simulation.radius(o.target) * 2)) {
            const travel = Math.min(d, Math.max(25, d * 5) * dt);
            o.x += (dx / d) * travel;
            o.y += (dy / d) * travel;
            o.vx = tv.vx;
            o.vy = tv.vy;
            if (
              d >= Math.max(1, orbitContext.simulation.radius(o.target) * 0.18)
            )
              continue;
          } else {
            o.vx += ((dx / d) * speed - o.vx) * Math.min(1, dt * 3);
            o.vy += ((dy / d) * speed - o.vy) * Math.min(1, dt * 3);
          }
          if (
            d < Math.max(1, orbitContext.simulation.radius(o.target) * 0.18)
          ) {
            if (o.type !== "chrono")
              orbitContext.campaign.crystalState.energy = Math.min(
                100,
                orbitContext.campaign.crystalState.energy + 3,
              );
            orbitContext.campaign.conquestMilestones = Math.min(
              10,
              orbitContext.campaign.conquestMilestones + 1,
            );
            orbitContext.campaign.dramatic = {
              at: orbitContext.campaign.elapsed,
              level: orbitContext.campaign.conquestMilestones,
            };
            if (o.type === "chrono") {
              if (!orbitContext.campaign.chronoSpent.has(o.id)) {
                orbitContext.campaign.chronoSpent.add(o.id);
                orbitContext.campaign.chronoCharges++;
                orbitContext.interface.chronoUI();
              }
            } else if (o.type === "quantum") {
              orbitContext.campaign.quantumCharges++;
              orbitContext.interface.showEquipment();
            } else if (o.type === "boost")
              o.target.boostUntil = orbitContext.campaign.elapsed + 14;
            else if (o.type === "gravity")
              o.target.gravityUntil = orbitContext.campaign.elapsed + 14;
            else if (o.type === "shield")
              o.target.shield = Math.min(192, o.target.shield + 96);
            else if (o.type === "laser") o.target.lasers += 12;
            else if (o.type === "atomic") o.target.atomic += 1;
            else if (o.type === "photon") o.target.photons += 5;
            else if (o.type === "drive")
              o.target.driveFuel = Math.min(30, o.target.driveFuel + 12);
            else o.target.units = o.target.units + o.value;
            orbitContext.campaign.resources.splice(i, 1);
            continue;
          }
        }
      }
      const sx = orbitContext.render.center.x - o.x,
        sy = orbitContext.render.center.y - o.y,
        sd = Math.max(
          orbitContext.simulation.sunRadius() * 1.3,
          Math.hypot(sx, sy),
        );
      const pull = Math.min(
        38,
        ((orbitContext.simulation.sunMu() *
          orbitContext.render.scale *
          orbitContext.render.scale) /
          (sd * sd)) *
          0.012,
      );
      o.vx += (sx / sd) * pull * dt;
      o.vy += (sy / sd) * pull * dt;
      if (o.target) {
        const v = orbitContext.orbital.pursuitVelocity(o.target);
        orbitContext.orbital.pursuitFloor(
          o,
          v.vx,
          v.vy,
          o.target.x,
          o.target.y,
        );
      }
      const oldX = o.x,
        oldY = o.y;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.type === "fleet" && !o.target) {
        const landed = orbitContext.campaign.planets.find(
          (p) =>
            orbitContext.simulation.segmentDistance(
              p.x,
              p.y,
              oldX,
              oldY,
              o.x,
              o.y,
            ) <
            orbitContext.simulation.radius(p) + o.size * 0.4,
        );
        if (landed) {
          landed.units += o.value;
          if (landed.owner === "player") {
            orbitContext.campaign.crystalState.energy = Math.min(
              100,
              orbitContext.campaign.crystalState.energy + 3,
            );
            orbitContext.campaign.conquestMilestones = Math.min(
              10,
              orbitContext.campaign.conquestMilestones + 1,
            );
            orbitContext.campaign.dramatic = {
              at: orbitContext.campaign.elapsed,
              level: orbitContext.campaign.conquestMilestones,
            };
          }
          orbitContext.campaign.resources.splice(i, 1);
          continue;
        }
      }
      if (
        Math.hypot(
          o.x - orbitContext.render.center.x,
          o.y - orbitContext.render.center.y,
        ) <
        orbitContext.simulation.sunRadius() +
          o.size * orbitContext.render.scale * 0.4
      ) {
        orbitContext.simulation.absorbSun(o.type === "fleet" ? 1 : 2);
        orbitContext.campaign.resources.splice(i, 1);
        continue;
      }
      if (
        o.life > 45 ||
        o.x < -80 ||
        o.x > orbitContext.render.width + 80 ||
        o.y < -80 ||
        o.y > orbitContext.render.height + 80
      )
        orbitContext.campaign.resources.splice(i, 1);
    }
  };

  orbitContext.simulation.stellarType = function stellarType(id) {
    return orbitContext.simulation.stellarTypes[
      id === 1
        ? 0
        : Math.floor(
            orbitContext.orbital.galaxyRandom(id * 19 + 7) *
              orbitContext.simulation.stellarTypes.length,
          )
    ];
  };

  orbitContext.simulation.stellarState = function stellarState(id) {
    const key = orbitContext.orbital.livingKey(id);
    if (!orbitContext.simulation.stellarHealth.has(key))
      orbitContext.simulation.stellarHealth.set(key, { heat: 0, nova: -1 });
    return orbitContext.simulation.stellarHealth.get(key);
  };

  orbitContext.simulation.stellarRadius = function stellarRadius(id) {
    return id === orbitContext.campaign.systemNumber
      ? orbitContext.simulation.sunRadius()
      : (orbitContext.config.SUN_RADIUS +
          Math.min(
            40,
            Math.sqrt(orbitContext.simulation.stellarState(id).heat) * 3,
          )) *
          orbitContext.render.scale *
          orbitContext.simulation.stellarType(id).size;
  };

  orbitContext.simulation.localStars = function localStars() {
    return orbitContext.orbital.starNeighbors.filter((st) =>
      orbitContext.campaign.planets.some((p) => p.systemId === st.id),
    );
  };

  orbitContext.simulation.absorbNeighbor = function absorbNeighbor(id, amount) {
    const q = orbitContext.simulation.stellarState(id);
    if (q.nova >= 0) return;
    q.heat = Math.max(
      0,
      q.heat +
        amount *
          orbitContext.simulation.stellarType(id).heat *
          (orbitContext.campaign.inverseUniverse ? -1 : 1),
    );
    if (q.heat >= orbitContext.config.SUN_CRITICAL) {
      q.nova = performance.now();
      for (const p of orbitContext.campaign.planets.filter(
        (p) => p.systemId === id,
      )) {
        p.units = 0;
        p.owner = "neutral";
        p.production = 0;
      }
      orbitContext.campaign.planets = orbitContext.campaign.planets.filter(
        (p) => p.systemId !== id,
      );
      if (orbitContext.session.selectedPlanet?.systemId === id)
        orbitContext.session.selectedPlanet = null;
      orbitContext.audio.playSupernovaExplosion();
    }
  };

  orbitContext.simulation.sunRadius = function sunRadius() {
    return (
      (orbitContext.config.SUN_RADIUS +
        Math.min(40, Math.sqrt(orbitContext.campaign.sunAbsorbed) * 3)) *
      orbitContext.render.scale *
      orbitContext.simulation.stellarType(orbitContext.campaign.systemNumber)
        .size
    );
  };

  orbitContext.simulation.sunMu = function sunMu() {
    return (
      orbitContext.config.SUN_MU *
      orbitContext.simulation.stellarType(orbitContext.campaign.systemNumber)
        .mass *
      (1 + Math.min(1.2, orbitContext.campaign.sunAbsorbed * 0.018))
    );
  };

  orbitContext.simulation.absorbSun = function absorbSun(amount = 1) {
    if (orbitContext.campaign.novaTriggered) return;
    if (orbitContext.campaign.inverseUniverse) {
      orbitContext.campaign.sunAbsorbed = Math.max(
        0,
        orbitContext.campaign.sunAbsorbed - amount,
      );
      return;
    }
    orbitContext.campaign.sunAbsorbed +=
      amount *
      orbitContext.simulation.stellarType(orbitContext.campaign.systemNumber)
        .heat *
      (1 - (0.85 * orbitContext.interface.crystalSystem().nodes.length) / 24);
    if (orbitContext.campaign.sunAbsorbed >= orbitContext.config.SUN_CRITICAL)
      orbitContext.simulation.triggerSupernova();
  };

  orbitContext.simulation.triggerSupernova = function triggerSupernova() {
    if (orbitContext.campaign.novaTriggered) return;
    orbitContext.campaign.novaTriggered = true;
    orbitContext.audio.playSupernovaExplosion();
    orbitContext.campaign.novaAt = orbitContext.campaign.elapsed;
    orbitContext.campaign.novaAtWall = performance.now();
    orbitContext.campaign.gameOver = true;
    orbitContext.campaign.campaignWon = false;
    orbitContext.input.touches.clear();
    orbitContext.campaign.atomicProbes = [];
    orbitContext.campaign.laserBeams = [];
    orbitContext.campaign.novaParticles = Array.from(
      { length: 180 },
      (_, i) => {
        const a = (i * orbitContext.config.TAU) / 180 + Math.random() * 0.12,
          v = 70 + Math.random() * 460;
        return {
          a,
          v,
          size: 1 + Math.random() * 4,
          hue: Math.random() < 0.7 ? 25 : 280,
        };
      },
    );
    orbitContext.interface.setControlText("banner", "SUPERNOVA · Solar system destroyed");
    orbitContext.interface.showBanner();
    orbitContext.interface.updateSystemButton();
  };

  orbitContext.simulation.applyBlastDamage = function applyBlastDamage(
    p,
    damage,
  ) {
    if (damage <= 0) return;
    const blocked = Math.min(p.shield, damage);
    p.shield -= blocked;
    p.units -= damage - blocked;
    if (p.units <= 0) {
      p.units = 0;
      p.owner = "neutral";
      p.production = 0;
    }
  };

  orbitContext.simulation.plantAtomicProbe = function plantAtomicProbe(p) {
    if (orbitContext.session.paused) {
      const source = orbitContext.session.selectedPlanet;
      orbitContext.simulation.queueOrder(() => {
        if (
          !orbitContext.campaign.planets.includes(p) ||
          !orbitContext.campaign.planets.includes(source)
        )
          return;
        const old = orbitContext.session.selectedPlanet;
        orbitContext.session.selectedPlanet = source;
        orbitContext.simulation.plantAtomicProbe(p);
        orbitContext.session.selectedPlanet = old;
        orbitContext.interface.showEquipment();
      });
      return;
    }
    if (
      !orbitContext.session.selectedPlanet ||
      orbitContext.session.selectedPlanet.owner !== "player" ||
      orbitContext.session.selectedPlanet.atomic < 1 ||
      p.owner === "player" ||
      orbitContext.campaign.gameOver
    )
      return;
    orbitContext.session.selectedPlanet.atomic--;
    orbitContext.campaign.atomicProbes.push({
      planet: p,
      at: orbitContext.campaign.elapsed,
      explodesAt: orbitContext.campaign.elapsed + 5,
    });
    orbitContext.interface.showEquipment();
  };

  orbitContext.simulation.detonateAtomicProbe = function detonateAtomicProbe(
    probe,
  ) {
    const p = probe.planet,
      x = p.x,
      y = p.y;
    for (const c of [...orbitContext.campaign.comets])
      orbitContext.simulation.cometDamage(
        c,
        Math.max(
          0,
          Math.round(
            85 *
              (1 -
                Math.hypot(c.x - x, c.y - y) /
                  (260 * orbitContext.render.scale)),
          ),
        ),
      );
    orbitContext.campaign.laserImpacts.push({
      x,
      y,
      at: orbitContext.campaign.elapsed,
      r: orbitContext.simulation.radius(p) * 3,
      atomic: true,
    });
    for (const q of orbitContext.campaign.planets) {
      const d = Math.hypot(q.x - x, q.y - y);
      const damage =
        q === p
          ? 50
          : Math.max(
              0,
              Math.round(50 * (1 - d / (260 * orbitContext.render.scale))),
            );
      orbitContext.simulation.applyBlastDamage(q, damage);
    }
    if (orbitContext.campaign.portals.length === 2) {
      const entry = orbitContext.campaign.portals.reduce((a, b) =>
          Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b,
        ),
        exit = orbitContext.campaign.portals.find((q) => q !== entry),
        distance = Math.max(
          0,
          Math.hypot(entry.x - x, entry.y - y) -
            orbitContext.simulation.radius(p),
        ),
        reach = 150 * orbitContext.render.scale;
      if (distance < reach) {
        const strength = 0.8 * (1 - distance / reach);
        entry.energyAt = exit.energyAt = orbitContext.campaign.elapsed;
        entry.energyStrength = exit.energyStrength = strength;
        orbitContext.campaign.laserImpacts.push({
          x: exit.x,
          y: exit.y,
          at: orbitContext.campaign.elapsed,
          r: 220 * orbitContext.render.scale,
          atomic: true,
        });
        for (const q of orbitContext.campaign.planets) {
          const d = Math.max(
            0,
            Math.hypot(q.x - exit.x, q.y - exit.y) -
              orbitContext.simulation.radius(q),
          );
          orbitContext.simulation.applyBlastDamage(
            q,
            Math.max(
              0,
              Math.round(
                50 * strength * (1 - d / (220 * orbitContext.render.scale)),
              ),
            ),
          );
        }
        if (
          Math.hypot(
            exit.x - orbitContext.render.center.x,
            exit.y - orbitContext.render.center.y,
          ) <
          orbitContext.simulation.sunRadius() + 100 * orbitContext.render.scale
        )
          orbitContext.simulation.absorbSun(12 * strength);
      }
    }
    if (
      Math.hypot(
        x - orbitContext.render.center.x,
        y - orbitContext.render.center.y,
      ) <
      orbitContext.simulation.sunRadius() +
        orbitContext.simulation.radius(p) * 2
    )
      orbitContext.simulation.absorbSun(12);
  };

  orbitContext.simulation.launchPulse = function launchPulse(q) {
    if (orbitContext.session.paused) {
      const source = orbitContext.session.selectedPlanet;
      orbitContext.simulation.queueOrder(() => {
        const old = orbitContext.session.selectedPlanet;
        orbitContext.session.selectedPlanet = source;
        orbitContext.simulation.launchPulse(q);
        orbitContext.session.selectedPlanet = old;
      });
      orbitContext.session.pulseArmed = false;
      return;
    }
    const p =
      orbitContext.session.selectedPlanet?.owner === "player"
        ? orbitContext.session.selectedPlanet
        : orbitContext.campaign.planets.find((p) => p.owner === "player");
    if (!p || orbitContext.campaign.crystalState.stock < 1) return;
    orbitContext.campaign.crystalState.stock--;
    orbitContext.campaign.pulseSatellites.push({
      x: p.x,
      y: p.y,
      tx: q.x,
      ty: q.y,
      vx: 0,
      vy: 0,
      ready: false,
      age: 0,
    });
    orbitContext.session.pulseArmed = false;
    orbitContext.interface.setControlText("gravityPulse", "◉ Gravity pulse · 1 crystal");
    orbitContext.interface.crystalUI();
  };

  orbitContext.simulation.tickPulse = function tickPulse(dt) {
    for (
      let i = orbitContext.campaign.pulseSatellites.length - 1;
      i >= 0;
      i--
    ) {
      const b = orbitContext.campaign.pulseSatellites[i];
      b.age += dt;
      const dx = b.tx - b.x,
        dy = b.ty - b.y,
        d = Math.hypot(dx, dy);
      if (d < 5) {
        b.ready = true;
        b.x = b.tx;
        b.y = b.ty;
      }
      if (!b.ready) {
        const v = Math.min(420, Math.max(25, d * 5)),
          g = orbitContext.simulation.gravity(b.x, b.y),
          k = Math.min(1, dt * 8);
        b.vx += ((dx / Math.max(1, d)) * v - b.vx) * k + g.ax * dt * 0.1;
        b.vy += ((dy / Math.max(1, d)) * v - b.vy) * k + g.ay * dt * 0.1;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      } else {
        const c = orbitContext.campaign.comets.find(
          (c) =>
            Math.hypot(c.x - b.x, c.y - b.y) < 75 * orbitContext.render.scale,
        );
        if (c) {
          const dx = c.x - b.x,
            dy = c.y - b.y,
            d = Math.hypot(dx, dy) || 1;
          c.kvx = (c.kvx || 0) + (dx / d) * 180 * orbitContext.render.scale;
          c.kvy = (c.kvy || 0) + (dy / d) * 180 * orbitContext.render.scale;
          orbitContext.campaign.pulseWaves.push({
            x: b.x,
            y: b.y,
            at: orbitContext.campaign.elapsed,
          });
          orbitContext.campaign.pulseSatellites.splice(i, 1);
          continue;
        }
      }
      if (b.age > 120) orbitContext.campaign.pulseSatellites.splice(i, 1);
    }
    orbitContext.campaign.pulseWaves = orbitContext.campaign.pulseWaves.filter(
      (w) => orbitContext.campaign.elapsed - w.at < 1.5,
    );
  };

  orbitContext.simulation.cometPoint = function cometPoint(c, m) {
    let h = Math.asinh(m / 1.65);
    for (let i = 0; i < 8; i++)
      h -= (1.65 * Math.sinh(h) - h - m) / (1.65 * Math.cosh(h) - 1);
    const a = (c.peri / 0.65) * orbitContext.render.scale,
      x = a * (1.65 - Math.cosh(h)),
      y = a * Math.sqrt(1.65 ** 2 - 1) * Math.sinh(h) * c.dir;
    const t = (m - c.m) / 1.15;
    return {
      x:
        orbitContext.render.center.x +
        x * Math.cos(c.angle) -
        y * Math.sin(c.angle) +
        (c.kx || 0) +
        (c.kvx || 0) * t,
      y:
        orbitContext.render.center.y +
        x * Math.sin(c.angle) +
        y * Math.cos(c.angle) +
        (c.ky || 0) +
        (c.kvy || 0) * t,
    };
  };

  orbitContext.simulation.cometDamage = function cometDamage(c, n) {
    c.hp -= n;
    if (c.hp <= 0) {
      orbitContext.campaign.laserImpacts.push({
        x: c.x,
        y: c.y,
        at: orbitContext.campaign.elapsed,
        r: 65 * orbitContext.render.scale,
        atomic: true,
      });
      orbitContext.campaign.comets = orbitContext.campaign.comets.filter(
        (q) => q !== c,
      );
    }
  };

  orbitContext.simulation.destroyCometPlanet = function destroyCometPlanet(p) {
    const count = Math.min(
      12,
      Math.max(3, Math.ceil(p.units / 12)),
      Math.max(0, 96 - orbitContext.campaign.resources.length),
    );
    for (let j = 0; j < count; j++) {
      const a = (j * orbitContext.config.TAU) / count + Math.random() * 0.2,
        r = orbitContext.simulation.radius(p) + 12,
        v = 45 + Math.random() * 85;
      orbitContext.campaign.resources.push({
        id: orbitContext.campaign.resourceId++,
        x: p.x + Math.cos(a) * r,
        y: p.y + Math.sin(a) * r,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        type: "fleet",
        value: Math.max(1, Math.floor(p.units / count)),
        size: 5 + Math.random() * 8,
        rotation: a,
        spin: (Math.random() - 0.5) * 2,
        shape: Array.from({ length: 9 }, () => 0.73 + Math.random() * 0.5),
        target: null,
        life: 0,
      });
    }
    orbitContext.campaign.cometBlasts.push({
      x: p.x,
      y: p.y,
      at: orbitContext.campaign.elapsed,
      r: orbitContext.simulation.radius(p),
      seed: Math.random() * 10000,
    });
    for (const q of orbitContext.campaign.planets)
      if (q.moonHost === p) orbitContext.simulation.releaseMoon(q);
    p.owner = "neutral";
    p.units = 0;
    orbitContext.audio.trackScoreOwnership();
    orbitContext.campaign.planets = orbitContext.campaign.planets.filter(
      (q) => q !== p,
    );
    orbitContext.campaign.atomicProbes =
      orbitContext.campaign.atomicProbes.filter((q) => q.planet !== p);
    orbitContext.campaign.ships = orbitContext.campaign.ships.filter(
      (q) => q.target !== p,
    );
    for (const q of orbitContext.campaign.resources)
      if (q.target === p) q.target = null;
    for (const [id, t] of orbitContext.input.touches)
      if (t.from === p || t.target === p) orbitContext.input.touches.delete(id);
    if (orbitContext.session.selectedPlanet === p)
      orbitContext.session.selectedPlanet = null;
    if (orbitContext.input.photonTarget === p)
      orbitContext.input.photonTarget = null;
    if (orbitContext.orbital.warpArmed === p)
      orbitContext.orbital.warpArmed = null;
    orbitContext.interface.updateHUD();
    orbitContext.interface.showEquipment();
  };

  orbitContext.simulation.segmentDistance = function segmentDistance(
    x,
    y,
    ax,
    ay,
    bx,
    by,
  ) {
    const dx = bx - ax,
      dy = by - ay,
      t = Math.max(
        0,
        Math.min(
          1,
          ((x - ax) * dx + (y - ay) * dy) /
            Math.max(0.00001, dx * dx + dy * dy),
        ),
      );
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };

  orbitContext.simulation.tickComets = function tickComets(dt) {
    orbitContext.campaign.cometBlasts =
      orbitContext.campaign.cometBlasts.filter(
        (b) => orbitContext.campaign.elapsed - b.at < 7,
      );
    if (orbitContext.campaign.elapsed >= orbitContext.campaign.cometNext) {
      orbitContext.campaign.cometNext =
        orbitContext.campaign.elapsed + 65 + Math.random() * 40;
      const c = {
        peri:
          Math.max(
            85,
            orbitContext.simulation.sunRadius() / orbitContext.render.scale +
              25,
          ) +
          Math.random() * 70,
        angle: Math.random() * orbitContext.config.TAU,
        dir: Math.random() < 0.5 ? -1 : 1,
        m: -12,
        hp: 100,
      };
      Object.assign(c, orbitContext.simulation.cometPoint(c, c.m));
      orbitContext.campaign.comets.push(c);
    }
    for (const c of [...orbitContext.campaign.comets]) {
      const x = c.x,
        y = c.y;
      c.kx = (c.kx || 0) + (c.kvx || 0) * dt;
      c.ky = (c.ky || 0) + (c.kvy || 0) * dt;
      c.m += dt * 1.15;
      Object.assign(c, orbitContext.simulation.cometPoint(c, c.m));
      const p = orbitContext.campaign.planets.find(
        (q) =>
          orbitContext.simulation.segmentDistance(q.x, q.y, x, y, c.x, c.y) <
          orbitContext.simulation.radius(q) + 5 * orbitContext.render.scale,
      );
      if (p) {
        orbitContext.simulation.destroyCometPlanet(p);
        orbitContext.simulation.cometDamage(c, 1000);
      } else if (c.m > 12)
        orbitContext.campaign.comets = orbitContext.campaign.comets.filter(
          (q) => q !== c,
        );
    }
  };

  orbitContext.simulation.radius = function radius(p) {
    return (
      1.5 *
      (11 + Math.sqrt(Math.max(0, p.units)) * 1.8) *
      orbitContext.render.scale
    );
  };

  orbitContext.simulation.mass = function mass(p) {
    return (
      orbitContext.config.PLANET_MU *
      (0.55 + Math.max(0, p.units) / 65) *
      (p.gravityUntil > orbitContext.campaign.elapsed ? 1.65 : 1)
    );
  };

  orbitContext.simulation.releaseMoon = function releaseMoon(p) {
    const h = p.moonHost;
    if (!h) return;
    p.moonHost = null;
    p.moonCooldown = orbitContext.campaign.elapsed + 8;
    const a = p.angle + orbitContext.campaign.elapsed * p.speed,
      base = orbitContext.orbital.orbitPoint(p, a);
    p.perturbX = p.x - base.x;
    p.perturbY = p.y - base.y;
    p.perturbVX = 0;
    p.perturbVY = 0;
  };

  orbitContext.simulation.updatePlanetGravity = function updatePlanetGravity(
    dt,
  ) {
    // Ratio and proximity, rather than historical losses, determine interaction.
    // Guided perturbations keep ordinary orbits legible while allowing close
    // encounters to reshape them. Opposing factions can become orbital partners.
    for (const p of orbitContext.campaign.planets) {
      if (p.freeOrbit) continue;
      if (p.moonHost) {
        const h = p.moonHost;
        const ratio =
          orbitContext.simulation.mass(h) /
          Math.max(0.1, orbitContext.simulation.mass(p));
        if (ratio < 1.45) {
          orbitContext.simulation.releaseMoon(p);
        }
        continue;
      }
      let ax = -p.perturbX * 0.65 - p.perturbVX * 0.95,
        ay = -p.perturbY * 0.65 - p.perturbVY * 0.95;
      let host = null,
        best = 0;
      for (const h of orbitContext.campaign.planets) {
        if (h === p || h.moonHost || h.units <= 0) continue;
        const ratio =
          orbitContext.simulation.mass(h) /
          Math.max(0.1, orbitContext.simulation.mass(p));
        if (ratio < 1.45) continue;
        const dx = h.x - p.x,
          dy = h.y - p.y,
          d = Math.hypot(dx, dy) || 1;
        const reach = Math.max(
          65 * orbitContext.render.scale,
          (orbitContext.simulation.radius(h) +
            orbitContext.simulation.radius(p)) *
            3.3,
        );
        if (d > reach * 1.8) continue;
        const strength =
          Math.min(105, Math.max(0, (ratio - 1) * 28)) *
          (1 - d / (reach * 1.8));
        ax += (dx / d) * strength;
        ay += (dy / d) * strength;
        if (
          d < reach &&
          ratio > best &&
          orbitContext.campaign.elapsed > p.moonCooldown
        ) {
          best = ratio;
          host = h;
        }
      }
      p.perturbVX = (p.perturbVX + ax * dt) * 0.996;
      p.perturbVY = (p.perturbVY + ay * dt) * 0.996;
      const maxV = 55 * orbitContext.render.scale,
        v = Math.hypot(p.perturbVX, p.perturbVY);
      if (v > maxV) {
        p.perturbVX *= maxV / v;
        p.perturbVY *= maxV / v;
      }
      p.perturbX = Math.max(
        -85 * orbitContext.render.scale,
        Math.min(85 * orbitContext.render.scale, p.perturbX + p.perturbVX * dt),
      );
      p.perturbY = Math.max(
        -85 * orbitContext.render.scale,
        Math.min(85 * orbitContext.render.scale, p.perturbY + p.perturbVY * dt),
      );
      if (host && best >= 2.7) {
        const dx = p.x - host.x,
          dy = p.y - host.y,
          d = Math.hypot(dx, dy);
        const minR =
          orbitContext.simulation.radius(p) +
          orbitContext.simulation.radius(host) +
          14 * orbitContext.render.scale;
        const maxR = Math.max(
          minR + 8 * orbitContext.render.scale,
          Math.min(
            95 * orbitContext.render.scale,
            Math.max(40 * orbitContext.render.scale, d),
          ),
        );
        if (d < maxR + 20 * orbitContext.render.scale) {
          p.moonHost = host;
          p.moonRadius = 3.0625 * Math.max(minR, Math.min(maxR, d));
          p.moonAngle = Math.atan2(dy / 0.83, dx);
          p.moonSpeed =
            (p.speed >= 0 ? 1 : -1) *
            Math.max(0.3, Math.min(1.6, 1.1 * Math.sqrt(best / 3)));
          orbitContext.render.captureWaves.push({
            x: p.x,
            y: p.y,
            at: orbitContext.campaign.elapsed,
            hue: 180,
          });
        }
      }
    }
  };

  orbitContext.simulation.shoot = function shoot(
    from,
    dx,
    dy,
    power,
    owner = "player",
  ) {
    if (from.units < 1) return;
    const d = Math.hypot(dx, dy);
    if (d < 1) return;
    from.units -= 1;
    const nx = dx / d,
      ny = dy / d,
      r = orbitContext.simulation.radius(from) + 6;
    const a = from.angle + orbitContext.campaign.elapsed * from.speed;
    const { vx: orbitalVX, vy: orbitalVY } = from.freeOrbit
      ? { vx: from.dx || 0, vy: from.dy || 0 }
      : from.moonHost
        ? {
            vx:
              (-Math.sin(from.moonAngle) * from.moonRadius * from.moonSpeed) /
              60,
            vy:
              (Math.cos(from.moonAngle) *
                from.moonRadius *
                0.83 *
                from.moonSpeed) /
              60,
          }
        : orbitContext.orbital.orbitVelocity(from, a);
    orbitContext.campaign.ships.push({
      x: from.x + nx * r,
      y: from.y + ny * r,
      vx: nx * power + orbitalVX,
      vy: ny * power + orbitalVY,
      owner,
      life: 0,
      trail: [],
      source: from.id,
      exitedSource: false,
      portalCooldown: 0,
    });
  };

  orbitContext.simulation.invasionCap = function invasionCap(p) {
    return p.units >= 180 ? 5 : Math.floor(p.units / 45);
  };

  orbitContext.simulation.invasionReady = function invasionReady(p) {
    return Math.min(
      orbitContext.simulation.invasionCap(p),
      p.invasionAmmo ?? orbitContext.simulation.invasionCap(p),
    );
  };

  orbitContext.simulation.launchInvasion = function launchInvasion(
    p,
    dx,
    dy,
    power,
  ) {
    if (
      !orbitContext.simulation.invasionReady(p) ||
      orbitContext.campaign.elapsed < (p.invasionLaunchAt || 0)
    )
      return;
    p.invasionAmmo = orbitContext.simulation.invasionReady(p) - 1;
    p.invasionLaunchAt = orbitContext.campaign.elapsed + 1;
    const d = Math.hypot(dx, dy) || 1;
    const target = orbitContext.campaign.planets
      .filter((q) => q.owner !== "player" && !q.allied && q !== p)
      .map((q) => {
        const x = q.x - p.x,
          y = q.y - p.y,
          m = Math.hypot(x, y) || 1;
        return { q, score: (x * dx + y * dy) / (m * d) - m * 0.00005 };
      })
      .sort((a, b) => b.score - a.score)[0]?.q;
    if (!target) return;
    const count = orbitContext.campaign.ships.length;
    orbitContext.simulation.shoot(
      p,
      target.x - p.x,
      target.y - p.y,
      Math.max(180, power),
    );
    if (orbitContext.campaign.ships.length > count) {
      orbitContext.campaign.ships[
        orbitContext.campaign.ships.length - 1
      ].invasion = true;
      orbitContext.campaign.ships[
        orbitContext.campaign.ships.length - 1
      ].target = target;
      p.units++;
    }
  };

  orbitContext.simulation.enemyLaunch = function enemyLaunch(from, to) {
    if (from.allied || to.allied || from.units < 12) return;
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const burst = Math.min(
      8,
      2 +
        Math.floor(from.units / 65) +
        Math.floor((orbitContext.campaign.systemNumber - 1) / 2),
    );
    for (let i = 0; i < burst && from.units >= 12; i++)
      orbitContext.simulation.shoot(
        from,
        dx,
        dy,
        Math.min(205, 155 + orbitContext.campaign.systemNumber * 5),
        "enemy",
      );
  };

  orbitContext.simulation.gravity = function gravity(x, y) {
    let ax = 0,
      ay = 0;
    const bodies =
      orbitContext.simulation.gravityCacheTime ===
        orbitContext.campaign.elapsed && orbitContext.simulation.gravityCache
        ? orbitContext.simulation.gravityCache
        : [
            {
              x: orbitContext.render.center.x,
              y: orbitContext.render.center.y,
              mu:
                orbitContext.simulation.sunMu() *
                orbitContext.render.scale *
                orbitContext.render.scale,
              soft: orbitContext.simulation.sunRadius() * 0.7,
            },
            ...orbitContext.orbital.starNeighbors
              .filter((st) =>
                orbitContext.campaign.planets.some((p) => p.systemId === st.id),
              )
              .map((st) => ({
                ...orbitContext.orbital.starPoint(st),
                mu:
                  orbitContext.config.SUN_MU *
                  orbitContext.simulation.stellarType(st.id).mass *
                  (1 +
                    Math.min(
                      1.2,
                      orbitContext.simulation.stellarState(st.id).heat * 0.018,
                    )) *
                  orbitContext.render.scale *
                  orbitContext.render.scale,
                soft: orbitContext.simulation.stellarRadius(st.id) * 0.7,
              })),
            ...orbitContext.campaign.planets.map((p) => ({
              x: p.x,
              y: p.y,
              mu:
                orbitContext.simulation.mass(p) *
                orbitContext.render.scale *
                orbitContext.render.scale,
              soft: orbitContext.simulation.radius(p) * 0.85,
            })),
          ];
    orbitContext.simulation.gravityCache = bodies;
    orbitContext.simulation.gravityCacheTime = orbitContext.campaign.elapsed;
    for (const p of bodies) {
      const dx = p.x - x,
        dy = p.y - y,
        d2 = Math.max(dx * dx + dy * dy, p.soft * p.soft),
        f = p.mu / (d2 * Math.sqrt(d2));
      ax += dx * f;
      ay += dy * f;
    }
    return { ax, ay };
  };

  orbitContext.simulation.integrate = function integrate(s, dt) {
    const a = orbitContext.simulation.gravity(s.x, s.y);
    const nx = s.x + s.vx * dt + 0.5 * a.ax * dt * dt,
      ny = s.y + s.vy * dt + 0.5 * a.ay * dt * dt;
    const b = orbitContext.simulation.gravity(nx, ny);
    s.vx += (a.ax + b.ax) * 0.5 * dt;
    s.vy += (a.ay + b.ay) * 0.5 * dt;
    s.x = nx;
    s.y = ny;
  };

  orbitContext.simulation.trajectory = function trajectory(
    from,
    dx,
    dy,
    power,
  ) {
    const d = Math.hypot(dx, dy) || 1,
      nx = dx / d,
      ny = dy / d,
      r = orbitContext.simulation.radius(from) + 5;
    const a = from.angle + orbitContext.campaign.elapsed * from.speed;
    const sim = {
      x: from.x + nx * r,
      y: from.y + ny * r,
      vx: nx * power + orbitContext.orbital.orbitVelocity(from, a).vx,
      vy: ny * power + orbitContext.orbital.orbitVelocity(from, a).vy,
    };
    const pts = [];
    for (let i = 0; i < 240; i++) {
      orbitContext.simulation.integrate(sim, 0.035);
      if (i % 3 === 0) pts.push([sim.x, sim.y]);
      if (
        Math.hypot(
          sim.x - orbitContext.render.center.x,
          sim.y - orbitContext.render.center.y,
        ) < orbitContext.simulation.sunRadius() ||
        orbitContext.campaign.planets.some(
          (p) =>
            p.id !== from.id &&
            Math.hypot(sim.x - p.x, sim.y - p.y) <
              orbitContext.simulation.radius(p),
        ) ||
        Math.abs(sim.x - orbitContext.render.center.x) >
          orbitContext.render.width * 2 ||
        Math.abs(sim.y - orbitContext.render.center.y) >
          orbitContext.render.height * 2
      )
        break;
    }
    return pts;
  };

  orbitContext.simulation.capture = function capture(p, owner) {
    if (p.allied && owner === "player") return;
    if (p.owner !== owner && p.shield > 0) {
      p.shield = Math.max(0, p.shield - 1);
      return;
    }
    if (p.owner === owner) p.units++;
    else {
      p.units--;
      if (p.units <= 0) {
        const wasRival = p.owner === "enemy";
        p.owner = owner;
        p.units = 1;
        orbitContext.session.captureChime = orbitContext.campaign.elapsed;
        if (owner === "player") {
          if (wasRival)
            orbitContext.audio.queueMusicAchievement("rival-conquest", 2);
          orbitContext.campaign.conquestCount++;
          orbitContext.campaign.conquestMilestones = Math.min(
            10,
            orbitContext.campaign.conquestMilestones + 1,
          );
          orbitContext.campaign.dramatic = {
            at: orbitContext.campaign.elapsed,
            level: orbitContext.campaign.conquestCount,
          };
          orbitContext.render.captureWaves.push({
            x: p.x,
            y: p.y,
            at: orbitContext.campaign.elapsed,
            hue: (orbitContext.campaign.conquestCount * 53) % 360,
          });
          if (orbitContext.render.captureWaves.length > 16)
            orbitContext.render.captureWaves.shift();
          orbitContext.audio.playCapture();
        }
      }
    }
  };

  orbitContext.simulation.step = function step(dt) {
    orbitContext.simulation.selectSoleOwnedPlanet();
    orbitContext.audio.trackScoreOwnership();
    if (orbitContext.campaign.gameOver) return;
    dt *= orbitContext.campaign.inverseUniverse
      ? orbitContext.orbital.localTimeRate()
      : 1;
    orbitContext.campaign.elapsed += dt;
    orbitContext.interface.crystalTick(dt);
    for (let i = orbitContext.campaign.atomicProbes.length - 1; i >= 0; i--) {
      if (
        orbitContext.campaign.elapsed >=
        orbitContext.campaign.atomicProbes[i].explodesAt
      ) {
        const probe = orbitContext.campaign.atomicProbes.splice(i, 1)[0];
        orbitContext.simulation.detonateAtomicProbe(probe);
        if (orbitContext.campaign.novaTriggered) return;
      }
    }
    orbitContext.render.visualClock += dt;
    orbitContext.campaign.laserBeams = orbitContext.campaign.laserBeams.filter(
      (b) => orbitContext.campaign.elapsed - b.at < 0.4,
    );
    orbitContext.campaign.laserImpacts =
      orbitContext.campaign.laserImpacts.filter(
        (b) => orbitContext.campaign.elapsed - b.at < 0.55,
      );
    orbitContext.session.transition = Math.max(
      0,
      orbitContext.session.transition - dt,
    );
    orbitContext.orbital.position();
    orbitContext.simulation.updatePlanetGravity(dt);
    orbitContext.simulation.tickQuantum();
    orbitContext.simulation.tickPulse(dt);
    orbitContext.simulation.tickComets(dt);
    for (const p of orbitContext.campaign.planets) {
      if (
        !p.freeOrbit ||
        (p.systemId && p.systemId !== orbitContext.campaign.systemNumber)
      )
        continue;
      const rx = p.x - orbitContext.render.center.x,
        ry = p.y - orbitContext.render.center.y,
        dist = Math.max(1, Math.hypot(rx, ry)),
        ux = rx / dist,
        uy = ry / dist;
      // Bounded orbital corridor: a soft outer wall and damping prevent runaway planets.
      const safeX = Math.max(55, orbitContext.render.width / 2 - 26),
        safeY = Math.max(65, orbitContext.render.height / 2 - 44);
      const edge = Math.sqrt((rx / safeX) ** 2 + (ry / safeY) ** 2);
      const outer = Math.max(
        65 * orbitContext.render.scale,
        Math.min(safeX, safeY) * 0.94,
      );
      const minOrbit = Math.max(
        (orbitContext.config.SUN_RADIUS +
          orbitContext.simulation.radius(p) / orbitContext.render.scale +
          20) *
          orbitContext.render.scale,
        65 * orbitContext.render.scale,
      );
      const target = Math.max(minOrbit, Math.min(outer, dist));
      const radialSpeed = p.dx * ux + p.dy * uy;
      const tangentialSpeed = p.dx * -uy + p.dy * ux;
      // Solar pull plus a gentle restoring force toward a nearby stable orbital band.
      const gravityPull =
        (orbitContext.simulation.sunMu() *
          orbitContext.render.scale *
          orbitContext.render.scale) /
        Math.max(
          dist * dist,
          (orbitContext.config.SUN_RADIUS * orbitContext.render.scale) ** 2,
        );
      let radialAccel =
        -gravityPull +
        Math.min(
          120,
          Math.max(-120, (target - dist) * 0.85 - radialSpeed * 0.75),
        );
      if (edge > 0.82)
        radialAccel -= Math.min(
          380,
          (edge - 0.82) * 330 + Math.max(0, radialSpeed) * 2.3,
        );
      if (dist < minOrbit + 20 * orbitContext.render.scale)
        radialAccel += Math.min(
          270,
          (minOrbit + 20 * orbitContext.render.scale - dist) * 3,
        );
      // A little tangential assistance maintains circulation, without forcing a fixed orbit.
      const desiredOrbitSpeed = Math.sqrt(
        (orbitContext.simulation.sunMu() *
          orbitContext.render.scale *
          orbitContext.render.scale) /
          Math.max(dist, 40 * orbitContext.render.scale),
      );
      const direction = Math.sign(tangentialSpeed) || Math.sign(p.speed) || 1;
      const tangentialAccel =
        (direction * desiredOrbitSpeed - tangentialSpeed) * 0.22;
      p.dx += (ux * radialAccel - uy * tangentialAccel) * dt;
      p.dy += (uy * radialAccel + ux * tangentialAccel) * dt;
      const maxSpeed = 240 * orbitContext.render.scale,
        velocity = Math.hypot(p.dx, p.dy);
      if (velocity > maxSpeed) {
        p.dx *= maxSpeed / velocity;
        p.dy *= maxSpeed / velocity;
      }
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      // Hard safety limit only beyond the soft buffer, never outside the playable screen.
      const nx = p.x - orbitContext.render.center.x,
        ny = p.y - orbitContext.render.center.y,
        newEdge = Math.sqrt((nx / safeX) ** 2 + (ny / safeY) ** 2);
      if (newEdge > 1) {
        p.x = orbitContext.render.center.x + (nx / newEdge) * 0.995;
        p.y = orbitContext.render.center.y + (ny / newEdge) * 0.995;
        const ex = nx / (safeX * safeX),
          ey = ny / (safeY * safeY),
          ed = Math.hypot(ex, ey) || 1,
          normal = (p.dx * ex + p.dy * ey) / ed;
        if (normal > 0) {
          p.dx -= ((normal * ex) / ed) * 1.25;
          p.dy -= ((normal * ey) / ed) * 1.25;
        }
      }
      const d = Math.hypot(
        p.x - orbitContext.render.center.x,
        p.y - orbitContext.render.center.y,
      );
      if (
        d <
        orbitContext.simulation.sunRadius() +
          orbitContext.simulation.radius(p) * 0.4
      ) {
        orbitContext.simulation.absorbSun(8 + Math.floor(p.units / 8));
        p.units = 0;
        p.owner = "neutral";
        p.freeOrbit = false;
        p.orbit = 50;
        p.angle = 0;
        p.speed = 0;
        p.x = orbitContext.render.center.x;
        p.y = orbitContext.render.center.y;
      }
    }
    orbitContext.simulation.updateResources(dt);
    for (const touch of orbitContext.input.touches.values()) {
      if (!touch.drag || touch.from.owner !== "player") continue;
      if (touch.mode === "invasion-entry") continue;
      if (touch.mode === "drive") {
        const p = touch.from;
        if (p.driveFuel > 0) {
          if (p.moonHost) orbitContext.simulation.releaseMoon(p);
          p.freeOrbit = true;
          const vx = touch.x - p.x,
            vy = touch.y - p.y,
            d = Math.hypot(vx, vy) || 1;
          p.dx += (vx / d) * 115 * dt;
          p.dy += (vy / d) * 115 * dt;
          p.driveFuel = Math.max(0, p.driveFuel - dt * 2.5);
        }
        continue;
      }
      if (touch.mode === "photon") {
        if (touch.from.photons > 0 && touch.target && touch.fireClock <= 0) {
          orbitContext.simulation.launchPhoton(touch.from, touch.target);
          touch.fireClock = 0.45;
        }
        touch.fireClock -= dt;
        continue;
      }
      const dx = touch.from.x - touch.x,
        dy = touch.from.y - touch.y,
        pull = Math.hypot(dx, dy);
      if (pull >= orbitContext.config.MIN_PULL) {
        if (touch.mode === "laser") {
          if (
            touch.from.lasers > 0 &&
            orbitContext.campaign.elapsed >= touch.from.laserReadyAt
          )
            orbitContext.simulation.fireLaser(touch.from, dx, dy);
          continue;
        }
        touch.fireClock = Math.min(
          orbitContext.config.FIRE_INTERVAL * 2,
          touch.fireClock + dt,
        );
        while (
          touch.fireClock >=
            (touch.mode === "laser"
              ? 0.3
              : orbitContext.config.FIRE_INTERVAL) &&
          touch.from.units >= 1
        ) {
          if (touch.mode === "laser") {
            if (touch.from.lasers <= 0) break;
            orbitContext.simulation.fireLaser(touch.from, dx, dy);
            touch.fireClock -= 0.3;
          } else {
            if (touch.mode === "invasion")
              orbitContext.simulation.launchInvasion(
                touch.from,
                dx,
                dy,
                Math.min(
                  orbitContext.config.MAX_POWER,
                  pull * orbitContext.config.POWER_PER_PIXEL,
                ),
              );
            else
              orbitContext.simulation.shoot(
                touch.from,
                dx,
                dy,
                Math.min(
                  orbitContext.config.MAX_POWER,
                  pull * orbitContext.config.POWER_PER_PIXEL,
                ),
              );
            touch.fireClock -= orbitContext.config.FIRE_INTERVAL;
          }
        }
      } else touch.fireClock = 0;
    }
    for (const p of orbitContext.campaign.planets) {
      if (p.owner !== "neutral")
        p.units = orbitContext.campaign.inverseUniverse
          ? Math.max(1, p.units - p.production * dt * 0.25)
          : p.units +
            p.production *
              dt *
              (p.owner === "enemy" ? 1.15 : 1) *
              (p.boostUntil > orbitContext.campaign.elapsed ? 2.1 : 1);
    }
    for (const p of orbitContext.campaign.planets) {
      const cap = orbitContext.simulation.invasionCap(p);
      p.invasionAmmo = Math.min(cap, p.invasionAmmo ?? cap);
      if (p.invasionAmmo < cap) {
        p.invasionRegen = (p.invasionRegen || 0) + dt;
        if (p.invasionRegen >= 25) {
          p.invasionAmmo++;
          p.invasionRegen = 0;
        }
      }
    }
    orbitContext.campaign.enemyClock += orbitContext.terrestrial.surfacePlanet
      ? 0
      : (dt * orbitContext.campaign.rivalAggression) / 100;
    const enemyInterval = Math.max(
      0.65,
      1.9 * Math.pow(0.85, orbitContext.campaign.systemNumber - 1),
    );
    if (
      !orbitContext.terrestrial.surfacePlanet &&
      orbitContext.campaign.rivalAggression > 0 &&
      orbitContext.campaign.enemyClock >= enemyInterval
    ) {
      orbitContext.campaign.enemyClock -= enemyInterval;
      for (const p of orbitContext.campaign.planets
        .filter((p) => p.owner === "enemy" && !p.allied && p.units > 16)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2)) {
        const targets = orbitContext.campaign.planets
          .filter((t) => t !== p && t.owner !== "enemy" && !t.allied)
          .sort(
            (a, b) =>
              Math.hypot(a.x - p.x, a.y - p.y) -
              Math.hypot(b.x - p.x, b.y - p.y),
          );
        if (
          targets[0] &&
          Math.hypot(targets[0].x - p.x, targets[0].y - p.y) <
            Math.max(orbitContext.render.width, orbitContext.render.height) *
              0.8
        )
          orbitContext.simulation.enemyLaunch(p, targets[0]);
      }
    }
    const collisionStars = orbitContext.simulation
      .localStars()
      .map((st) => ({
        id: st.id,
        p: orbitContext.orbital.starPoint(st),
        r: orbitContext.simulation.stellarRadius(st.id),
      }));
    for (let i = orbitContext.campaign.ships.length - 1; i >= 0; i--) {
      const s = orbitContext.campaign.ships[i];
      if (orbitContext.terrestrial.surfacePlanet && s.owner === "enemy")
        continue;
      s.life += dt;
      if (s.owner === "enemy") {
        s.travel = (s.travel || 0) + Math.hypot(s.vx, s.vy) * dt;
        if (
          s.travel >
            Math.max(orbitContext.render.width, orbitContext.render.height) *
              1.1 ||
          s.life > 12
        ) {
          orbitContext.campaign.ships.splice(i, 1);
          continue;
        }
      }
      if (
        s.invasion &&
        s.target &&
        orbitContext.campaign.planets.includes(s.target)
      ) {
        const q = s.target,
          dx = q.x - s.x,
          dy = q.y - s.y,
          d = Math.hypot(dx, dy) || 1,
          v = Math.max(220, 320 * orbitContext.render.scale),
          lead = Math.min(2, d / v),
          ax = dx + (q.dx || 0) * lead,
          ay = dy + (q.dy || 0) * lead,
          m = Math.hypot(ax, ay) || 1,
          k = Math.min(1, dt * 8);
        s.vx += ((ax / m) * v - s.vx) * k;
        s.vy += ((ay / m) * v - s.vy) * k;
      }
      if (s.homing && s.target) {
        const dx = s.target.x - s.x,
          dy = s.target.y - s.y,
          d = Math.hypot(dx, dy) || 1;
        const speed = 320 * orbitContext.render.scale,
          turn = Math.min(1, dt * 9);
        s.vx += ((dx / d) * speed - s.vx) * turn;
        s.vy += ((dy / d) * speed - s.vy) * turn;
      }
      if ((s.homing || s.invasion) && s.target) {
        const v = orbitContext.orbital.pursuitVelocity(s.target);
        orbitContext.orbital.pursuitFloor(
          s,
          v.vx,
          v.vy,
          s.target.x,
          s.target.y,
        );
      }
      if (s.homing) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      } else orbitContext.simulation.integrate(s, dt);
      s.trail.push([s.x, s.y]);
      if (s.trail.length > 12) s.trail.shift();
      let hit =
        Math.hypot(
          s.x - orbitContext.render.center.x,
          s.y - orbitContext.render.center.y,
        ) < orbitContext.simulation.sunRadius();
      if (hit) orbitContext.simulation.absorbSun(s.homing ? 2 : 1);
      if (!hit) {
        for (const st of collisionStars) {
          const p = st.p;
          if (Math.hypot(s.x - p.x, s.y - p.y) < st.r) {
            orbitContext.simulation.absorbNeighbor(st.id, s.homing ? 2 : 1);
            hit = true;
            break;
          }
        }
      }
      if (!hit && !s.invasion) {
        const c = orbitContext.campaign.comets.find(
          (q) =>
            Math.hypot(q.x - s.x, q.y - s.y) < 9 * orbitContext.render.scale,
        );
        if (c) {
          orbitContext.simulation.cometDamage(c, s.homing ? 12 : 3);
          hit = true;
        }
      }
      if (!hit)
        for (const p of orbitContext.campaign.planets) {
          if (p.id === s.source && !s.exitedSource) {
            if (
              Math.hypot(s.x - p.x, s.y - p.y) >
              orbitContext.simulation.radius(p) + 8
            )
              s.exitedSource = true;
            else continue;
          }
          if (
            Math.hypot(s.x - p.x, s.y - p.y) < orbitContext.simulation.radius(p)
          ) {
            if (p.allied && s.owner === "player") continue;
            if (s.homing) {
              if (p === s.target && p.owner !== "player") {
                let damage = s.photonDamage || 10;
                const blocked = Math.min(p.shield, damage);
                p.shield -= blocked;
                damage -= blocked;
                if (damage > 0) {
                  p.units -= damage;
                  if (p.units <= 0) {
                    p.units = 1;
                    p.owner = "player";
                    orbitContext.campaign.conquestCount++;
                    orbitContext.campaign.conquestMilestones = Math.min(
                      10,
                      orbitContext.campaign.conquestMilestones + 1,
                    );
                    orbitContext.audio.queueMusicAchievement(
                      "rival-conquest",
                      2,
                    );
                    orbitContext.campaign.dramatic = {
                      at: orbitContext.campaign.elapsed,
                      level: orbitContext.campaign.conquestCount,
                    };
                    orbitContext.render.captureWaves.push({
                      x: p.x,
                      y: p.y,
                      at: orbitContext.campaign.elapsed,
                      hue: (orbitContext.campaign.conquestCount * 53) % 360,
                    });
                    orbitContext.audio.playCapture();
                  }
                }
                orbitContext.campaign.laserImpacts.push({
                  x: p.x,
                  y: p.y,
                  at: orbitContext.campaign.elapsed,
                  r: orbitContext.simulation.radius(p) * 1.4,
                });
                hit = true;
              } else if (p.owner === "player") {
                continue;
              } else {
                continue;
              }
            } else if (s.invasion) {
              if (p !== s.target) continue;
              if (p.owner !== "player") {
                p.beachhead = (p.beachhead || 0) + 1;
                orbitContext.interface.landingNotice(p);
              }
            } else {
              const shielded = p.shield > 0;
              orbitContext.simulation.capture(p, s.owner);
              if (s.owner === "enemy" && p.owner !== "enemy" && !shielded)
                orbitContext.simulation.capture(p, s.owner);
            }
            hit = true;
            break;
          }
        }
      if (
        !hit &&
        orbitContext.campaign.portals.length === 2 &&
        s.portalCooldown <= 0
      ) {
        for (let j = 0; j < 2; j++) {
          const a = orbitContext.campaign.portals[j],
            b = orbitContext.campaign.portals[1 - j];
          if (
            Math.hypot(s.x - a.x, s.y - a.y) <
            17 * orbitContext.render.scale
          ) {
            s.x = b.x + (s.x - a.x);
            s.y = b.y + (s.y - a.y);
            s.portalCooldown = 0.8;
            break;
          }
        }
      }
      s.portalCooldown = Math.max(0, (s.portalCooldown || 0) - dt);
      if (orbitContext.campaign.storm) {
        const rr = Math.hypot(
          s.x - orbitContext.render.center.x,
          s.y - orbitContext.render.center.y,
        );
        if (
          Math.abs(rr - orbitContext.campaign.storm.radius) <
          orbitContext.campaign.storm.width
        ) {
          const theta = Math.atan2(
            s.y - orbitContext.render.center.y,
            s.x - orbitContext.render.center.x,
          );
          s.vx += -Math.sin(theta) * dt * 13;
          s.vy += Math.cos(theta) * dt * 13;
        }
      }
      if (
        hit ||
        s.life > 45 ||
        Math.abs(s.x - orbitContext.render.center.x) >
          orbitContext.render.width * 2 ||
        Math.abs(s.y - orbitContext.render.center.y) >
          orbitContext.render.height * 2
      )
        orbitContext.campaign.ships.splice(i, 1);
    }
    if (orbitContext.campaign.novaTriggered) return;
    const player = orbitContext.campaign.planets.some(
        (p) => p.owner === "player",
      ),
      enemy = orbitContext.campaign.planets.some(
        (p) => p.owner === "enemy" && !p.allied,
      );
    if (!player || !enemy) {
      orbitContext.campaign.gameOver = true;
      orbitContext.campaign.campaignWon = player;
      if (player) {
        orbitContext.session.transition = 3;
        orbitContext.audio.playVictory();
        orbitContext.campaign.systemsConquered =
          orbitContext.campaign.claimedStars.size +
          (orbitContext.campaign.claimedStars.has(
            orbitContext.campaign.systemNumber,
          )
            ? 0
            : 1);
        orbitContext.render.victoryScene = {
          start: performance.now(),
          z: orbitContext.render.cameraZoom,
          x: orbitContext.render.cameraX,
          y: orbitContext.render.cameraY,
          reported: false,
        };
        orbitContext.input.touches.clear();
        orbitContext.interface.setControlText("banner", "");
      } else
        orbitContext.interface.setControlText("banner", "System lost · Retry this system");
      orbitContext.interface.showBanner();
      orbitContext.interface.updateSystemButton();
    }
    if (
      orbitContext.campaign.elapsed - orbitContext.simulation.lastPhysicsHud >=
        0.15 ||
      orbitContext.campaign.gameOver ||
      orbitContext.campaign.elapsed < orbitContext.simulation.lastPhysicsHud
    ) {
      orbitContext.simulation.lastPhysicsHud = orbitContext.campaign.elapsed;
      orbitContext.interface.updateHUD();
      orbitContext.interface.showEquipment();
    }
  };

  orbitContext.simulation.selectSoleOwnedPlanet =
    function selectSoleOwnedPlanet() {
      let sole = null;
      for (const p of orbitContext.campaign.planets) {
        if (p.owner !== "player") continue;
        if (sole) return;
        sole = p;
      }
      if (sole) orbitContext.session.selectedPlanet = sole;
    };

  orbitContext.simulation.queueOrder = function queueOrder(fn) {
    orbitContext.campaign.tacticalOrders.push(fn);
    orbitContext.interface.setControlText("pauseButton", "▶ Play (" + orbitContext.campaign.tacticalOrders.length + ")");
  };

  orbitContext.simulation.runOrders = function runOrders() {
    for (const fn of orbitContext.campaign.tacticalOrders.splice(0)) {
      try {
        fn();
      } catch (e) {
        console.error(e);
      }
    }
  };

  orbitContext.simulation.quantumBegin = function quantumBegin(e, q) {
    const p = orbitContext.input.pick(q.x, q.y);
    if (
      !p ||
      p.owner !== "player" ||
      !orbitContext.campaign.quantumCharges ||
      orbitContext.campaign.quantumExchange
    )
      return;
    orbitContext.session.selectedPlanet = p;
    orbitContext.input.quantumDrag = { id: e.pointerId, p, x: q.x, y: q.y };
    orbitContext.render.canvas.setPointerCapture(e.pointerId);
    orbitContext.interface.showEquipment();
  };

  orbitContext.simulation.quantumEnd = function quantumEnd(e, cancel) {
    const d = orbitContext.input.quantumDrag;
    if (!d || d.id !== e.pointerId) return false;
    orbitContext.input.quantumDrag = null;
    if (cancel) return true;
    const q = orbitContext.input.point(e),
      p = orbitContext.input.pick(q.x, q.y);
    if (
      p &&
      p !== d.p &&
      d.p.owner === "player" &&
      orbitContext.campaign.quantumCharges
    ) {
      orbitContext.campaign.quantumCharges--;
      orbitContext.campaign.quantumExchange = {
        a: d.p,
        b: p,
        at: orbitContext.campaign.elapsed,
        swapped: false,
      };
      orbitContext.interface.showEquipment();
    }
    return true;
  };

  orbitContext.simulation.tickQuantum = function tickQuantum() {
    const f = orbitContext.campaign.quantumExchange;
    if (!f) return;
    if (
      !orbitContext.campaign.planets.includes(f.a) ||
      !orbitContext.campaign.planets.includes(f.b) ||
      f.a.owner !== "player"
    ) {
      if (!f.swapped) orbitContext.campaign.quantumCharges++;
      orbitContext.campaign.quantumExchange = null;
      return;
    }
    if (!f.swapped && orbitContext.campaign.elapsed - f.at >= 0.3) {
      const a = f.a,
        b = f.b;
      for (const k of [
        "systemId",
        "orbit",
        "eccentricity",
        "apsis",
        "angle",
        "speed",
        "freeOrbit",
        "moonHost",
        "moonAngle",
        "moonRadius",
        "moonSpeed",
        "perturbX",
        "perturbY",
        "perturbVX",
        "perturbVY",
        "dx",
        "dy",
        "x",
        "y",
      ]) {
        const v = a[k];
        a[k] = b[k];
        b[k] = v;
      }
      for (const p of orbitContext.campaign.planets) {
        if (p.moonHost === a) p.moonHost = b;
        else if (p.moonHost === b) p.moonHost = a;
        if (p.moonHost === p) p.moonHost = null;
      }
      f.swapped = true;
      orbitContext.simulation.gravityCacheTime = -1;
    }
    if (orbitContext.campaign.elapsed - f.at > 0.7)
      orbitContext.campaign.quantumExchange = null;
  };

  orbitContext.simulation.launchPhoton = function launchPhoton(p, target) {
    if (orbitContext.session.paused) {
      orbitContext.simulation.queueOrder(() => {
        if (
          orbitContext.campaign.planets.includes(p) &&
          orbitContext.campaign.planets.includes(target) &&
          p.owner === "player"
        )
          orbitContext.simulation.launchPhoton(p, target);
      });
      return;
    }
    if (
      orbitContext.campaign.gameOver ||
      p.photons <= 0 ||
      !target ||
      target.owner === "player"
    )
      return;
    if (orbitContext.campaign.crystalState.energy >= 10) {
      orbitContext.campaign.crystalState.energy -= 10;
      orbitContext.interface.feedCube(2);
    } else p.photons--;
    const dx = target.x - p.x,
      dy = target.y - p.y,
      d = Math.hypot(dx, dy) || 1;
    orbitContext.campaign.ships.push({
      x: p.x + (dx / d) * (orbitContext.simulation.radius(p) + 8),
      y: p.y + (dy / d) * (orbitContext.simulation.radius(p) + 8),
      vx: (dx / d) * 105,
      vy: (dy / d) * 105,
      owner: "player",
      life: 0,
      trail: [],
      source: p.id,
      exitedSource: false,
      portalCooldown: 0,
      homing: true,
      target,
      photonDamage: 10,
    });
  };

  orbitContext.simulation.fireLaser = function fireLaser(p, dx, dy) {
    if (p.lasers <= 0 || orbitContext.campaign.elapsed < p.laserReadyAt) return;
    const d = Math.hypot(dx, dy) || 1,
      nx = dx / d,
      ny = dy / d;
    let hit = null,
      dist =
        Math.max(orbitContext.render.width, orbitContext.render.height) * 2;
    const sx = orbitContext.render.center.x - p.x,
      sy = orbitContext.render.center.y - p.y,
      sunAlong = sx * nx + sy * ny;
    const sunSide = Math.abs(sx * ny - sy * nx),
      sunHit = sunAlong > 0 && sunSide < orbitContext.simulation.sunRadius();
    if (sunHit)
      dist =
        sunAlong -
        Math.sqrt(
          Math.max(0, orbitContext.simulation.sunRadius() ** 2 - sunSide ** 2),
        );
    for (const q of orbitContext.campaign.planets) {
      if (q === p) continue;
      const rx = q.x - p.x,
        ry = q.y - p.y,
        along = rx * nx + ry * ny,
        side = Math.abs(rx * ny - ry * nx),
        r = orbitContext.simulation.radius(q);
      if (along > 0 && side < r) {
        const impact = along - Math.sqrt(Math.max(0, r * r - side * side));
        if (impact < dist) {
          dist = impact;
          hit = q;
        }
      }
    }
    let cometHit = null;
    for (const c of orbitContext.campaign.comets) {
      const rx = c.x - p.x,
        ry = c.y - p.y,
        along = rx * nx + ry * ny,
        side = Math.abs(rx * ny - ry * nx);
      if (along > 0 && along < dist && side < 9 * orbitContext.render.scale) {
        dist = along;
        cometHit = c;
        hit = null;
      }
    }
    if (orbitContext.campaign.crystalState.energy >= 5) {
      orbitContext.campaign.crystalState.energy -= 5;
      orbitContext.interface.feedCube(1);
    } else p.lasers--;
    p.laserReadyAt = orbitContext.campaign.elapsed + 3;
    const tx = p.x + nx * dist,
      ty = p.y + ny * dist;
    orbitContext.campaign.laserBeams.push({
      x: p.x,
      y: p.y,
      tx,
      ty,
      at: orbitContext.campaign.elapsed,
    });
    orbitContext.campaign.laserImpacts.push({
      x: tx,
      y: ty,
      at: orbitContext.campaign.elapsed,
      r: hit
        ? orbitContext.simulation.radius(hit)
        : orbitContext.simulation.sunRadius() * 0.45,
    });
    if (cometHit) {
      orbitContext.simulation.cometDamage(cometHit, 15);
      return;
    }
    if (hit) {
      if (hit.owner === "player") {
        return;
      }
      let damage = 15;
      if (hit.shield > 0) {
        const blocked = Math.min(hit.shield, damage);
        hit.shield -= blocked;
        damage -= blocked;
      }
      if (damage > 0) {
        hit.units -= damage;
        if (hit.units <= 0) {
          hit.units = 1;
          hit.owner = "player";
          orbitContext.campaign.conquestCount++;
          orbitContext.campaign.conquestMilestones = Math.min(
            10,
            orbitContext.campaign.conquestMilestones + 1,
          );
          orbitContext.campaign.dramatic = {
            at: orbitContext.campaign.elapsed,
            level: orbitContext.campaign.conquestCount,
          };
          orbitContext.render.captureWaves.push({
            x: hit.x,
            y: hit.y,
            at: orbitContext.campaign.elapsed,
            hue: (orbitContext.campaign.conquestCount * 53) % 360,
          });
          orbitContext.audio.playCapture();
        }
      }
    } else if (sunHit) orbitContext.simulation.absorbSun(2);
  };

  orbitContext.simulation.engineeringReset = function engineeringReset() {
    orbitContext.session.engineeringMode = 0;
    orbitContext.session.engineeringHost = null;
    orbitContext.session.engineeringDonors = [];
    orbitContext.interface.setControlText("engineeringButton", "Engineering: off");
  };

  orbitContext.simulation.engineeringTap = function engineeringTap(q) {
    if (
      !orbitContext.session.engineeringMode ||
      orbitContext.render.cameraZoom < 0.12
    )
      return false;
    const p = orbitContext.input.pick(q.x, q.y);
    if (!p || p.owner !== "player") return true;
    if (orbitContext.session.engineeringMode === 1) {
      if (p.units < 20 || orbitContext.campaign.crystalState.energy < 10)
        return true;
      orbitContext.campaign.crystalState.energy -= 10;
      const child = {
        ...p,
        id: Math.max(...orbitContext.campaign.planets.map((q) => q.id)) + 1,
        name: p.name + " II",
        moonHost: null,
        freeOrbit: false,
        orbit:
          p.orbit +
          Math.max(
            25,
            orbitContext.simulation.radius(p) / orbitContext.render.scale,
          ),
        angle: p.angle + 0.35,
        perturbX: 0,
        perturbY: 0,
        perturbVX: 0,
        perturbVY: 0,
        moonCooldown: orbitContext.campaign.elapsed + 8,
      };
      for (const k of [
        "units",
        "production",
        "shield",
        "photons",
        "lasers",
        "driveFuel",
        "atomic",
      ]) {
        const v = p[k] || 0;
        child[k] = k === "production" ? v / 2 : Math.floor(v / 2);
        p[k] = v - child[k];
      }
      orbitContext.campaign.planets.push(child);
      orbitContext.orbital.position();
      orbitContext.session.selectedPlanet = p;
      orbitContext.interface.updateHUD();
      orbitContext.interface.showEquipment();
      return true;
    }
    if (!orbitContext.session.engineeringHost) {
      orbitContext.session.engineeringHost = p;
      orbitContext.session.selectedPlanet = p;
    } else if (p !== orbitContext.session.engineeringHost) {
      if (orbitContext.session.engineeringDonors.includes(p))
        orbitContext.session.engineeringDonors =
          orbitContext.session.engineeringDonors.filter((q) => q !== p);
      else if (orbitContext.session.engineeringDonors.length < 4)
        orbitContext.session.engineeringDonors.push(p);
    }
    orbitContext.interface.setControlText("engineeringButton", "Fuse " +
      (1 + orbitContext.session.engineeringDonors.length) +
      " · tap to confirm");
    return true;
  };
}
