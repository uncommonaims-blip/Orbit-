import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding(
    "empControl",
    document.createElement("button"),
  );

  orbitContext.interface.empControl.textContent = "EMP";

  orbitContext.interface.empControl.style.cssText =
    "position:absolute;right:18px;bottom:145px;z-index:30;display:none;background:#12374b;color:#a9faff;border:1px solid #72eaff;border-radius:12px;padding:12px;";

  orbitContext.terrestrial.surfaceView.append(
    orbitContext.interface.empControl,
  );

  orbitContext.interface.empControl.onclick = () => {
    if (
      orbitContext.terrestrial.rover?.infection &&
      !orbitContext.terrestrial.rover.empCooldown
    )
      orbitContext.terrestrial.rover.empRequest = true;
  };

  window.orbitSurfaceBridge = {
    get: () => ({
      p: orbitContext.terrestrial.surfacePlanet,
      r: orbitContext.terrestrial.rover,
      input: orbitContext.input.roverInput,
      gun: orbitContext.input.gunInput,
      arrival: orbitContext.terrestrial.surfaceArrival,
      done: orbitContext.terrestrial.surfacePlanet
        ? orbitContext.terrestrial.roverDeposits(
            orbitContext.terrestrial.surfacePlanet,
          )
        : [],
      stock: orbitContext.campaign.crystalState.stock,
      sky: orbitContext.terrestrial.surfacePlanet
        ? orbitContext.campaign.planets
            .filter((q) => q !== orbitContext.terrestrial.surfacePlanet)
            .map((q) => ({
              angle: Math.atan2(
                q.y - orbitContext.terrestrial.surfacePlanet.y,
                q.x - orbitContext.terrestrial.surfacePlanet.x,
              ),
              size: orbitContext.simulation.radius(q),
              distance: Math.hypot(
                q.x - orbitContext.terrestrial.surfacePlanet.x,
                q.y - orbitContext.terrestrial.surfacePlanet.y,
              ),
              owner: q.owner,
            }))
        : [],
      sunAngle: orbitContext.terrestrial.surfacePlanet
        ? Math.atan2(
            orbitContext.render.center.y -
              orbitContext.terrestrial.surfacePlanet.y,
            orbitContext.render.center.x -
              orbitContext.terrestrial.surfacePlanet.x,
          )
        : 0,
    }),
    fire: () => {
      if (!orbitContext.terrestrial.rover) return false;
      if (
        orbitContext.terrestrial.rover.invasion ||
        orbitContext.terrestrial.rover.infection ||
        orbitContext.terrestrial.rover.liberationMission
      ) {
        orbitContext.audio.surfaceSound("shot");
        return true;
      }
      if (orbitContext.terrestrial.rover.cargo.length) {
        const i = orbitContext.terrestrial.rover.cargo.pop(),
          done = orbitContext.terrestrial.roverDeposits(
            orbitContext.terrestrial.surfacePlanet,
          );
        if (!done.includes(i)) done.push(i);
      } else if (orbitContext.campaign.crystalState.stock > 0)
        orbitContext.campaign.crystalState.stock--;
      else return false;
      orbitContext.interface.feedCube(12);
      orbitContext.audio.surfaceSound("shot");
      return true;
    },
    objective: (kind) => {
      if (!orbitContext.terrestrial.rover?.invasion) return;
      if (orbitContext.terrestrial.rover.infection) {
        if (kind === "cube") {
          orbitContext.terrestrial.rover.cubeObjectives++;
          if (
            orbitContext.terrestrial.rover.cubeObjectives >=
            orbitContext.terrestrial.rover.infectionTargets
          ) {
            orbitContext.terrestrial.surfacePlanet.cubeInfection = 0;
            orbitContext.terrestrial.surfacePlanet.cubeResistant = true;
            const sys = orbitContext.interface.crystalSystem();
            for (const c of sys.cubes)
              if (c.localTarget === orbitContext.terrestrial.surfacePlanet.id) {
                delete c.localTarget;
                c.localRetired = true;
              }
            orbitContext.terrestrial.rover.infection = 0;
            if (!orbitContext.terrestrial.rover.contested) {
              orbitContext.terrestrial.rover.invasion = false;
            } else if (orbitContext.terrestrial.rover.objectives === 0) {
              orbitContext.terrestrial.surfacePlanet.cubeTruce = true;
              orbitContext.terrestrial.rover.invasion = false;
            }
            document.getElementById("surfaceName").textContent =
              orbitContext.terrestrial.surfacePlanet.name.toUpperCase() +
              " · LIBERATED";
            orbitContext.audio.surfaceSound("crystal");
          }
          return;
        }
        orbitContext.terrestrial.rover.objectives++;
        return;
      }
      orbitContext.terrestrial.rover.objectives++;
      orbitContext.terrestrial.surfacePlanet.shield = Math.max(
        0,
        orbitContext.terrestrial.surfacePlanet.shield - 10,
      );
      if (orbitContext.terrestrial.rover.objectives >= 3) {
        orbitContext.terrestrial.surfacePlanet.shield = 0;
        orbitContext.terrestrial.surfacePlanet.units = 1;
        orbitContext.simulation.capture(
          orbitContext.terrestrial.surfacePlanet,
          "player",
        );
        orbitContext.terrestrial.surfacePlanet.beachhead = 0;
        orbitContext.terrestrial.rover.invasion = false;
        document.getElementById("surfaceName").textContent =
          orbitContext.terrestrial.surfacePlanet.name.toUpperCase() +
          " · CONQUERED";
        document.getElementById("invasionRadar").style.display = "none";
        orbitContext.audio.surfaceSound("crystal");
      }
    },
    radar: (points) => {
      const c = document.getElementById("invasionRadar");
      c.style.display = orbitContext.terrestrial.rover ? "block" : "none";
      if (!orbitContext.terrestrial.rover) return;
      const g = c.getContext("2d");
      g.clearRect(0, 0, 240, 240);
      g.fillStyle = "rgba(5,22,30,.88)";
      g.beginPath();
      g.arc(120, 120, 116, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#438b85";
      g.lineWidth = 2;
      for (const r of [38, 76, 115]) {
        g.beginPath();
        g.arc(120, 120, r, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(5, 120);
      g.lineTo(235, 120);
      g.moveTo(120, 5);
      g.lineTo(120, 235);
      g.stroke();
      g.fillStyle = "#72ffda";
      g.beginPath();
      g.arc(120, 120, 5, 0, Math.PI * 2);
      g.fill();
      for (const p of points) {
        g.fillStyle =
          p.kind === "dock"
            ? "#72ff72"
            : p.kind === "crystal"
              ? "#50eaff"
              : p.kind === "cube"
                ? "#b76aff"
                : p.kind === "rover"
                  ? "#f4d77c"
                  : "#ff5058";
        g.beginPath();
        g.arc(120 + p.x * 105, 120 + p.y * 105, 7, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#d5fff4";
      g.font = "16px system-ui";
      g.textAlign = "center";
      g.fillText(
        points.filter((p) => p.kind !== "dock").length +
          (orbitContext.terrestrial.rover.invasion ? " TARGETS" : " CRYSTALS"),
        120,
        224,
      );
    },
    sound: orbitContext.audio.surfaceSound,
    engine: (v) => {
      if (orbitContext.audio.engineGain) {
        orbitContext.audio.engineGain.gain.value = v * 0.055;
        orbitContext.audio.engineOsc.frequency.value = 45 + v * 35;
      }
    },
    ui: (distance, cargo, remaining, hull) => {
      orbitContext.interface.empControl.style.display = orbitContext.terrestrial
        .rover.infection
        ? "block"
        : "none";
      orbitContext.interface.empControl.disabled =
        !!orbitContext.terrestrial.rover.empCooldown;
      orbitContext.interface.empControl.textContent = orbitContext.terrestrial
        .rover.empCooldown
        ? "EMP " + Math.ceil(orbitContext.terrestrial.rover.empCooldown) + "s"
        : "EMP READY";
      if (orbitContext.terrestrial.rover.infection) {
        document.getElementById("surfacePopulation").textContent =
          (orbitContext.terrestrial.rover.contested
            ? "CONTESTED"
            : "RECLAMATION") +
          " · Nodes " +
          orbitContext.terrestrial.rover.cubeObjectives +
          "/" +
          orbitContext.terrestrial.rover.infectionTargets +
          " · Hull " +
          Math.round(hull) +
          "% · Attached " +
          (orbitContext.terrestrial.rover.attached || 0);
        document.getElementById("surfaceInfo").textContent =
          (orbitContext.terrestrial.rover.contested
            ? "Cubes / rival defenses"
            : "Disrupt assimilation rigs") +
          " · Core bore " +
          Math.floor(orbitContext.terrestrial.rover.boreProgress || 0) +
          "%";
        document.getElementById("surfaceMine").disabled = true;
        return;
      }
      if (orbitContext.terrestrial.rover.invasion) {
        document.getElementById("surfacePopulation").textContent =
          "INVASION · " +
          orbitContext.terrestrial.rover.objectives +
          "/3 objectives · Hull " +
          Math.round(hull) +
          "%";
        document.getElementById("surfaceInfo").textContent =
          "Ammo ∞ · Orbital time 50%";
        document.getElementById("surfaceMine").disabled = true;
        return;
      }
      document.getElementById("surfacePopulation").textContent =
        "Hull " + Math.round(hull) + "% · " + remaining + " deposits";
      document.getElementById("surfaceInfo").textContent =
        "Cargo " + cargo + "/8 · Base " + Math.round(distance) + " m";
      document.getElementById("surfaceMine").disabled = distance > 85 || !cargo;
    },
  };

  orbitContext.initializeBinding("crystalState", {
    stock: 25,
    energy: 0,
    sites: {},
    systems: {},
    surplus: 0,
  });

  document.getElementById("crystalExtract").onclick = () =>
    orbitContext.terrestrial.enterSurface(orbitContext.session.selectedPlanet);

  document.getElementById("crystalBuild").onclick = () => {
    const sys = orbitContext.interface.crystalSystem(),
      p = orbitContext.session.selectedPlanet;
    if (
      !orbitContext.interface.crystalAvailable() ||
      p?.owner !== "player" ||
      orbitContext.campaign.crystalState.stock < 1 ||
      sys.nodes.length + sys.queue.length >= 24
    )
      return;
    orbitContext.campaign.crystalState.stock--;
    orbitContext.interface.feedCube(2);
    const a =
      ((sys.nodes.length + (sys.launches?.length || 0)) *
        orbitContext.config.TAU) /
      24;
    (sys.launches ??= []).push({
      x: p.x,
      y: p.y,
      a,
      at: orbitContext.campaign.elapsed,
    });
    orbitContext.interface.crystalUI();
  };

  document.getElementById("crystalSpend").onclick = () => {
    const p = orbitContext.session.selectedPlanet;
    if (
      !orbitContext.interface.crystalAvailable() ||
      p?.owner !== "player" ||
      orbitContext.campaign.crystalState.energy < 20
    )
      return;
    orbitContext.campaign.crystalState.energy -= 20;
    orbitContext.interface.feedCube(4);
    p.shield = Math.min(192, p.shield + 180);
    orbitContext.interface.crystalUI();
  };

  orbitContext.initializeBinding("rand", () => {
    orbitContext.campaign.seed =
      (orbitContext.campaign.seed * 1664525 + 1013904223) >>> 0;
    return orbitContext.campaign.seed / 4294967296;
  });

  orbitContext.initializeBinding("stellarTypes", [
    {
      name: "Yellow dwarf",
      size: 1,
      mass: 1,
      color: "#ffdb78",
      halo: "#f48b32",
      heat: 1,
    },
    {
      name: "Red dwarf",
      size: 0.65,
      mass: 0.65,
      color: "#ff8971",
      halo: "#d83a32",
      heat: 0.65,
    },
    {
      name: "Red giant",
      size: 1.9,
      mass: 1.4,
      color: "#ff9560",
      halo: "#e83d22",
      heat: 1.5,
    },
    {
      name: "White dwarf",
      size: 0.42,
      mass: 1.8,
      color: "#effaff",
      halo: "#79bfff",
      heat: 0.55,
    },
    {
      name: "Blue supergiant",
      size: 1.5,
      mass: 2.3,
      color: "#b8dfff",
      halo: "#487bff",
      heat: 1.8,
    },
    {
      name: "Binary",
      size: 0.8,
      mass: 1.7,
      color: "#ffe4a0",
      halo: "#e99a55",
      heat: 1.1,
    },
    {
      name: "Pulsar",
      size: 0.3,
      mass: 2.1,
      color: "#e5faff",
      halo: "#77baff",
      heat: 0.8,
    },
  ]);

  orbitContext.initializeBinding("stellarHealth", new Map());

  orbitContext.initializeBinding("SUN_CRITICAL", 85);

  orbitContext.initializeBinding("pulseArmed", false);
  orbitContext.initializeBinding("pulseSatellites", []);
  orbitContext.initializeBinding("pulseWaves", []);

  orbitContext.initializeBinding("ORBIT_TILT", -0.2);
  orbitContext.initializeBinding("ORBIT_X", 0.68);
  orbitContext.initializeBinding("ORBIT_Y", 1.12);

  orbitContext.initializeBinding("gravityCache", null);
  orbitContext.initializeBinding("gravityCacheTime", -1);

  orbitContext.initializeBinding("rivalAggression", 100);

  try {
    const stored = localStorage.getItem("orbit.rivalAggression");
    if (stored !== null && Number.isFinite(Number(stored)))
      orbitContext.campaign.rivalAggression = Math.max(
        0,
        Math.min(300, Number(stored)),
      );
  } catch {}

  orbitContext.initializeBinding(
    "aggressionSlider",
    document.getElementById("rivalAggression"),
  );

  orbitContext.interface.syncAggression();

  orbitContext.interface.aggressionSlider.addEventListener("input", () => {
    orbitContext.campaign.rivalAggression = Number(
      orbitContext.interface.aggressionSlider.value,
    );
    orbitContext.interface.syncAggression();
    try {
      localStorage.setItem(
        "orbit.rivalAggression",
        String(orbitContext.campaign.rivalAggression),
      );
    } catch {}
  });

  orbitContext.initializeBinding("lastPhysicsHud", -1);
}
