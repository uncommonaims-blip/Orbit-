import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.interface.claimReport = function claimReport() {
    orbitContext.campaign.claimedStars.add(orbitContext.campaign.systemNumber);
    try {
      localStorage.setItem(
        orbitContext.orbital.universeClaimsKey(),
        JSON.stringify([...orbitContext.campaign.claimedStars]),
      );
    } catch {}
    const own = orbitContext.campaign.planets.filter(
      (p) => p.owner === "player",
    );
    const panel = document.getElementById("conquestReport");
    panel.querySelector("h2").textContent =
      (orbitContext.orbital.galaxyStars.find(
        (s) => s.id === orbitContext.campaign.systemNumber,
      )?.name || "System " + orbitContext.campaign.systemNumber) + " conquered";
    panel.querySelector("section").textContent =
      "Planets controlled: " +
      own.length +
      " / " +
      orbitContext.campaign.planets.length +
      " · Population: " +
      Math.floor(own.reduce((n, p) => n + p.units, 0)) +
      " · Time: " +
      Math.floor(orbitContext.campaign.elapsed / 60) +
      "m " +
      Math.floor(orbitContext.campaign.elapsed % 60) +
      "s · Galaxy claimed: " +
      orbitContext.campaign.claimedStars.size +
      " / " +
      orbitContext.orbital.galaxyStars.length;
    if (!panel.open) panel.showModal();
  };

  orbitContext.interface.chronoUI = function chronoUI() {
    const b = document.getElementById("chrono");
    b.disabled =
      !!orbitContext.orbital.warpRun ||
      !!orbitContext.campaign.chronoRun ||
      (orbitContext.campaign.novaTriggered &&
        orbitContext.orbital.novaAge() >= 5) ||
      (!orbitContext.campaign.chronoCharges &&
        orbitContext.campaign.crystalState.energy < 50) ||
      orbitContext.campaign.chronoHistory.length < 2 ||
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive;
    b.textContent = orbitContext.campaign.chronoRun
      ? "⏪ " + Math.ceil(5 - orbitContext.campaign.chronoRun.age) + "s"
      : orbitContext.campaign.novaTriggered &&
          orbitContext.orbital.novaAge() < 5 &&
          orbitContext.campaign.chronoCharges
        ? "⏳ " +
          Math.ceil(5 - orbitContext.orbital.novaAge()) +
          "s · " +
          orbitContext.campaign.chronoCharges
        : "⏳ " + orbitContext.campaign.chronoCharges;
  };

  orbitContext.interface.feedCube = function feedCube(amount) {
    orbitContext.campaign.crystalState.surplus += amount;
    const sys = orbitContext.interface.crystalSystem();
    sys.charge += amount;
    if (sys.charge >= 35) {
      sys.charge -= 35;
      sys.cubes.push({ age: 0, a: sys.nodes[0] ?? 1.7 });
      if (sys.nodes.length) sys.arc = 0.13;
    }
  };

  orbitContext.interface.crystalSystem = function crystalSystem() {
    const key =
      (orbitContext.campaign.inverseUniverse ? "inverse:" : "") +
      orbitContext.campaign.systemNumber;
    return (
      orbitContext.campaign.crystalState.systems[key] ??
      (orbitContext.campaign.crystalState.systems[key] = {
        nodes: [],
        queue: [],
        clock: 0,
        charge: 0,
        cubes: [],
        arc: 0,
      })
    );
  };

  orbitContext.interface.crystalAvailable = function crystalAvailable() {
    return (
      !orbitContext.campaign.gameOver &&
      !orbitContext.orbital.warpRun &&
      !orbitContext.campaign.chronoRun &&
      !orbitContext.session.ideationActive &&
      !orbitContext.session.soundLabActive
    );
  };

  orbitContext.interface.crystalKey = function crystalKey(p) {
    return orbitContext.campaign.systemNumber + ":" + p.id;
  };

  orbitContext.interface.crystalUI = function crystalUI() {
    const p = orbitContext.session.selectedPlanet,
      own = p?.owner === "player",
      sys = orbitContext.interface.crystalSystem(),
      ready = orbitContext.interface.crystalAvailable();
    document.getElementById("crystalPanel").hidden =
      orbitContext.session.ideationActive ||
      orbitContext.session.soundLabActive ||
      !own;
    document.getElementById("energyLabel").textContent =
      "ϟ " + Math.floor(orbitContext.campaign.crystalState.energy) + "%";
    document.getElementById("topEnergyFill").style.width =
      orbitContext.campaign.crystalState.energy + "%";
    document.getElementById("crystalStatus").textContent =
      p?.name +
      " · ◇ " +
      orbitContext.campaign.crystalState.stock +
      " · Ring " +
      sys.nodes.length +
      "/24" +
      (sys.cubes.length >= 3 ? " · ⚠ LOCAL INFECTION" : "");
    document.getElementById("energyFill").style.width =
      orbitContext.campaign.crystalState.energy + "%";
    document.getElementById("crystalExtract").disabled =
      !ready ||
      !own ||
      p.units < 30 ||
      (Array.isArray(
        orbitContext.campaign.crystalState.sites[
          orbitContext.interface.crystalKey(p)
        ],
      )
        ? orbitContext.campaign.crystalState.sites[
            orbitContext.interface.crystalKey(p)
          ].length
        : Number(
            orbitContext.campaign.crystalState.sites[
              orbitContext.interface.crystalKey(p)
            ] || 0,
          )) >= 8;
    document.getElementById("crystalBuild").disabled =
      !ready ||
      !own ||
      orbitContext.campaign.crystalState.stock < 1 ||
      sys.nodes.length + sys.queue.length + (sys.launches?.length || 0) >= 24;
    document.getElementById("crystalSpend").disabled =
      !ready || !own || orbitContext.campaign.crystalState.energy < 20;
    document.getElementById("crystalHint").textContent = own
      ? p.name +
        " · " +
        (8 -
          (Array.isArray(
            orbitContext.campaign.crystalState.sites[
              orbitContext.interface.crystalKey(p)
            ],
          )
            ? orbitContext.campaign.crystalState.sites[
                orbitContext.interface.crystalKey(p)
              ].length
            : Number(
                orbitContext.campaign.crystalState.sites[
                  orbitContext.interface.crystalKey(p)
                ] || 0,
              ))) +
        " core deposits · " +
        sys.queue.length +
        " queued"
      : "Select a blue planet to survey its core";
  };

  orbitContext.interface.crystalTick = function crystalTick(dt) {
    const sys = orbitContext.interface.crystalSystem();
    if (orbitContext.campaign.inverseUniverse) {
      sys.clock += dt;
      if (sys.clock >= 3) {
        sys.clock = 0;
        if (sys.cubes.length) {
          sys.cubes.pop();
          orbitContext.campaign.crystalState.stock++;
        } else if (sys.nodes.length) {
          sys.nodes.pop();
          orbitContext.campaign.crystalState.stock++;
        }
      }
      orbitContext.campaign.crystalState.energy = Math.max(
        0,
        orbitContext.campaign.crystalState.energy - dt * 0.2,
      );
      return;
    }
    sys.clock += dt;
    if (sys.launches) {
      for (const q of sys.launches)
        if (orbitContext.campaign.elapsed - q.at >= 2) sys.nodes.push(q.a);
      sys.launches = sys.launches.filter(
        (q) => orbitContext.campaign.elapsed - q.at < 2,
      );
    }
    sys.arc = Math.max(0, sys.arc - dt);
    if (sys.queue.length && sys.clock >= 2.5) {
      sys.clock = 0;
      const id = sys.queue.shift(),
        p = orbitContext.campaign.planets.find(
          (q) => q.id === id && q.owner === "player",
        );
      if (p) {
        const a = Math.atan2(
          p.y - orbitContext.render.center.y,
          p.x - orbitContext.render.center.x,
        );
        (sys.launches ??= []).push({
          x: p.x,
          y: p.y,
          a,
          at: orbitContext.campaign.elapsed,
        });
      } else orbitContext.campaign.crystalState.stock++;
    }
    const density = sys.nodes.length / 24;
    orbitContext.campaign.sunAbsorbed = Math.max(
      0,
      orbitContext.campaign.sunAbsorbed - dt * density * 3,
    );
    const generated = dt * density * 12,
      stored = Math.min(
        generated,
        100 - orbitContext.campaign.crystalState.energy,
      );
    orbitContext.campaign.crystalState.energy += stored;
    const excess = generated - stored;
    orbitContext.campaign.crystalState.surplus += excess;
    if (sys.nodes.length >= 8) {
      sys.charge += excess + generated * 0.04;
      if (sys.charge >= 35) {
        sys.charge -= 35;
        sys.cubes.push({
          age: 0,
          a: sys.nodes[sys.cubes.length % sys.nodes.length],
        });
        sys.arc = 0.13;
      }
      if (
        sys.cubes.length &&
        Math.floor(orbitContext.campaign.elapsed / 13) !==
          Math.floor((orbitContext.campaign.elapsed - dt) / 13)
      )
        sys.arc = 0.13;
    }
    for (const c of sys.cubes) c.age += dt;
    orbitContext.interface.tickLocalAssimilation(sys, dt);
  };

  orbitContext.interface.tickLocalAssimilation = function tickLocalAssimilation(
    sys,
    dt,
  ) {
    if (sys.cubes.length < 3) return;
    sys.infectionClock = (sys.infectionClock || 0) + dt;
    const local = orbitContext.campaign.planets.filter(
      (p) =>
        (p.systemId || orbitContext.campaign.systemNumber) ===
        orbitContext.campaign.systemNumber,
    );
    if (!local.length) return;
    for (let i = 2; i < sys.cubes.length; i += 3) {
      const c = sys.cubes[i];
      if (c.age < 8 || c.localRetired) continue;
      let p = local.find((p) => p.id === c.localTarget && !p.cubeResistant);
      if (!p) {
        p = local
          .filter((p) => !p.cubeResistant && (p.cubeInfection || 0) < 100)
          .sort((a, b) => (b.cubeInfection || 0) - (a.cubeInfection || 0))[0];
        if (!p) continue;
        c.localTarget = p.id;
      }
      p.cubeInfection = Math.min(100, (p.cubeInfection || 0) + dt * 2);
      p.units = Math.max(
        1,
        p.units - dt * (p.cubeInfection / 100) * (p.production + 1),
      );
    }
  };

  orbitContext.interface.resize = function resize() {
    orbitContext.render.pixelRatio = Math.min(
      devicePixelRatio || 1,
      orbitContext.render.orbitLite ? 0.75 : 1.25,
    );
    orbitContext.render.width = innerWidth;
    orbitContext.render.height = innerHeight;
    orbitContext.render.canvas.width = Math.round(
      orbitContext.render.width * orbitContext.render.pixelRatio,
    );
    orbitContext.render.canvas.height = Math.round(
      orbitContext.render.height * orbitContext.render.pixelRatio,
    );
    orbitContext.render.context.setTransform(
      orbitContext.render.pixelRatio,
      0,
      0,
      orbitContext.render.pixelRatio,
      0,
      0,
    );
    orbitContext.render.center = {
      x: orbitContext.render.width / 2,
      y: orbitContext.render.height / 2 + 16,
    };
    orbitContext.render.scale = Math.min(
      orbitContext.render.width / 850,
      orbitContext.render.height / 750,
      1.1,
    );
    orbitContext.render.stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * orbitContext.render.width,
      y: Math.random() * orbitContext.render.height,
      r: Math.random() * 1.2 + 0.2,
      a: Math.random() * 0.5 + 0.15,
    }));
  };

  orbitContext.interface.landingNotice = function landingNotice(p) {
    document.getElementById("landingNotice").textContent =
      "Landing established: " + p.name + " · Hold planet to invade";
    document.getElementById("landingNotice").style.display = "block";
    setTimeout(
      () => (document.getElementById("landingNotice").style.display = "none"),
      5000,
    );
    orbitContext.audio.playCapture();
  };

  orbitContext.interface.syncAggression = function syncAggression() {
    orbitContext.interface.aggressionSlider.value = String(
      orbitContext.campaign.rivalAggression,
    );
    document.getElementById("aggressionValue").textContent =
      orbitContext.campaign.rivalAggression + "%";
  };

  orbitContext.interface.updateHUD = function updateHUD() {
    orbitContext.simulation.selectSoleOwnedPlanet();
    orbitContext.interface.stats.textContent =
      "SYS " +
      orbitContext.campaign.systemNumber +
      " · EVO " +
      orbitContext.campaign.conquestMilestones +
      "/10 · 🔵 " +
      orbitContext.campaign.planets.filter((p) => p.owner === "player").length +
      " · 🔴 " +
      orbitContext.campaign.planets.filter((p) => p.owner === "enemy").length;
  };

  orbitContext.interface.updateSystemButton = function updateSystemButton() {
    document.getElementById("restart").textContent = orbitContext.campaign
      .gameOver
      ? orbitContext.campaign.campaignWon
        ? "Next system"
        : "Retry system"
      : "New system";
  };

  orbitContext.interface.setGameSpeed = function setGameSpeed(v) {
    orbitContext.campaign.gameSpeed = Math.max(
      0.25,
      Math.min(3, Number(v) || 1),
    );
    orbitContext.session.speedRange.value = orbitContext.campaign.gameSpeed;
    orbitContext.interface.speedToggle.textContent =
      orbitContext.campaign.gameSpeed + "×";
  };

  orbitContext.interface.toggleSpeed = function toggleSpeed(open) {
    orbitContext.interface.speedPanel.hidden = !open;
    orbitContext.interface.speedToggle.setAttribute(
      "aria-expanded",
      String(open),
    );
  };

  orbitContext.interface.radarRefresh = function radarRefresh() {
    if (
      orbitContext.interface.radarTab.getAttribute("aria-expanded") !== "true"
    )
      return;
    const c = orbitContext.interface.radarMap.getContext("2d"),
      os = orbitContext.orbital.beaconObjects(),
      range =
        Math.max(orbitContext.render.width, orbitContext.render.height) * 3;
    const pts = os.map((o) => ({
      ...o,
      rx: 150 + ((o.x - orbitContext.render.center.x) / range) * 135,
      ry: 110 + ((o.y - orbitContext.render.center.y) / range) * 95,
    }));
    c.fillStyle = "#07111e";
    c.fillRect(0, 0, 300, 220);
    c.strokeStyle = "#294e62";
    for (let r = 25; r < 110; r += 25) {
      c.beginPath();
      c.arc(150, 110, r, 0, orbitContext.config.TAU);
      c.stroke();
    }
    orbitContext.session.radarHits = [];
    for (const o of pts) {
      const x = Math.max(5, Math.min(295, o.rx)),
        y = Math.max(5, Math.min(215, o.ry)),
        tag = orbitContext.campaign.beaconRecords.has(o.key);
      c.fillStyle = tag
        ? "#6affdc"
        : o.kind === "enemy"
          ? "#ff6464"
          : o.kind === "player"
            ? "#62aaff"
            : o.kind === "comet"
              ? "#ffd078"
              : "#8393a8";
      c.beginPath();
      c.arc(x, y, tag ? 5 : 2, 0, orbitContext.config.TAU);
      c.fill();
      if (tag) orbitContext.session.radarHits.push({ ...o, rx: x, ry: y });
    }
    const list = document.getElementById("radarList");
    const live = new Set(os.map((o) => o.key));
    const signature =
      [...orbitContext.campaign.beaconRecords.keys()]
        .map((k) => k + ":" + live.has(k))
        .join("|") +
      ";" +
      orbitContext.campaign.beaconProbes.map((b) => b.key).join("|");
    if (list.dataset.sig !== signature) {
      list.dataset.sig = signature;
      list.replaceChildren();
      for (const probe of orbitContext.campaign.beaconProbes) {
        const b = document.createElement("div");
        b.textContent =
          "↗ " +
          (os.find((o) => o.key === probe.key)?.name || "Target") +
          " · En route";
        b.style.color = "#ffd078";
        list.append(b);
      }
      for (const [key, name] of orbitContext.campaign.beaconRecords) {
        const b = document.createElement("button");
        b.textContent = "⌖ " + name + (live.has(key) ? "" : " · Signal lost");
        b.disabled = !live.has(key);
        b.style.display = "block";
        b.onclick = () => orbitContext.orbital.beaconNavigate(key);
        list.append(b);
      }
    }
  };

  orbitContext.interface.setRadar = function setRadar(open) {
    orbitContext.interface.radar.style.visibility = open ? "visible" : "hidden";
    orbitContext.interface.radar.style.pointerEvents = open ? "auto" : "none";
    orbitContext.interface.radar.style.transform = open
      ? "translateX(0)"
      : "translateX(105%)";
    orbitContext.interface.radarTab.style.right = open
      ? "min(330px, 88vw)"
      : "0";
    orbitContext.interface.radarTab.setAttribute("aria-expanded", String(open));
    orbitContext.interface.radarTab.textContent = open ? "› Radar" : "⌖ Radar";
    if (open) orbitContext.interface.radarRefresh();
  };

  orbitContext.interface.showEquipment = function showEquipment() {
    const meters = document.getElementById("localSunMeters");
    if (meters) {
      const top = document.getElementById("sunMeter");
      meters.style.top = top.offsetTop + top.offsetHeight + 4 + "px";
      const markup = orbitContext.simulation
        .localStars()
        .map((st) => {
          const h = Math.min(
            100,
            Math.floor(
              (orbitContext.simulation.stellarState(st.id).heat /
                orbitContext.config.SUN_CRITICAL) *
                100,
            ),
          );
          return (
            '<div style="background:#10192de8;border:1px solid #536078;border-radius:5px;padding:3px 6px;color:#ffca79;font:10px system-ui;min-width:75px">☀ ' +
            st.name +
            " · " +
            orbitContext.simulation.stellarType(st.id).name +
            " · " +
            h +
            '%<div style="height:4px;background:#293448;border-radius:3px"><div style="height:4px;background:linear-gradient(90deg,#ffd05c,#f32961);width:' +
            h +
            '%"></div></div></div>'
          );
        })
        .join("");
      if (meters.dataset.markup !== markup) {
        meters.dataset.markup = markup;
        meters.innerHTML = markup;
      }
    }
    document.getElementById("sunFill").style.width =
      Math.min(
        100,
        (orbitContext.campaign.sunAbsorbed / orbitContext.config.SUN_CRITICAL) *
          100,
      ) + "%";
    document.getElementById("sunLabel").textContent =
      "☀ SUN · " +
      Math.floor(
        (orbitContext.campaign.sunAbsorbed / orbitContext.config.SUN_CRITICAL) *
          100,
      ) +
      "%" +
      (orbitContext.campaign.sunAbsorbed / orbitContext.config.SUN_CRITICAL >
      0.75
        ? " · CRITICAL"
        : "");
    const p = orbitContext.session.selectedPlanet;
    orbitContext.interface.equipStatus.textContent = p
      ? orbitContext.input.pendingResource
        ? "Choose destination"
        : p.name + " · TRACTOR ACTIVE"
      : "Select planet";
    const values = {
      quantum: orbitContext.campaign.quantumCharges,
      invasion: p ? orbitContext.simulation.invasionReady(p) : 0,
      rocket: p ? Math.floor(p.units) : "—",
      laser: p
        ? p.lasers
          ? Math.max(
              0,
              Math.ceil(p.laserReadyAt - orbitContext.campaign.elapsed),
            ) +
            "s · " +
            p.lasers
          : p.lasers
        : "—",
      photon: p ? p.photons : "—",
      drive: p ? Math.ceil(p.driveFuel) : "—",
      shield: p ? p.shield : "—",
      atomic: p ? p.atomic : "—",
    };
    for (const [key, value] of Object.entries(values))
      document.getElementById("stat-" + key).textContent = value;
    for (const b of document.querySelectorAll("[data-weapon]"))
      b.classList.toggle(
        "active",
        b.dataset.weapon === orbitContext.session.weaponMode,
      );
  };

  orbitContext.interface.setIdeationStage = function setIdeationStage(value) {
    orbitContext.session.ideationStage = Math.max(
      0,
      Math.min(10, Number(value)),
    );
    orbitContext.session.ideationClock = 0;
    orbitContext.interface.ideationStageInput.value = String(
      orbitContext.session.ideationStage,
    );
    document.getElementById("ideationValue").textContent =
      orbitContext.session.ideationStage + " / 10";
    document.getElementById("ideationDescription").textContent =
      orbitContext.session.stageNames[orbitContext.session.ideationStage] +
      " · Chapter " +
      orbitContext.session.ideationLevel;
    orbitContext.campaign.dramatic = {
      at: orbitContext.campaign.elapsed,
      level: orbitContext.session.ideationStage,
    };
    orbitContext.audio.musicPeak = orbitContext.audio.conquestStage();
    orbitContext.audio.musicStage = orbitContext.audio.musicPeak;
  };

  orbitContext.interface.validateVisual = function validateVisual(v) {
    return {
      hue: Math.max(0, Math.min(360, Number(v?.hue) || 0)),
      glow: Math.max(0, Math.min(200, Number(v?.glow ?? 100) || 0)),
      motion: Math.max(0, Math.min(200, Number(v?.motion ?? 100) || 0)),
      beat: Math.max(0, Math.min(100, Number(v?.beat ?? 60) || 0)),
      sync: v?.sync !== false,
    };
  };

  orbitContext.interface.setIdeationActive = function setIdeationActive(on) {
    if (on === orbitContext.session.ideationActive) return;
    if (on) {
      orbitContext.session.ideationSaved = {
        elapsed: orbitContext.campaign.elapsed,
        visualClock: orbitContext.render.visualClock,
        dramatic: { ...orbitContext.campaign.dramatic },
        musicPeak: orbitContext.audio.musicPeak,
        musicStage: orbitContext.audio.musicStage,
      };
      orbitContext.session.ideationActive = true;
      orbitContext.session.ideationAuto = false;
      document.body.classList.add("ideating");
      orbitContext.input.touches.clear();
      orbitContext.interface.setIdeationStage(
        orbitContext.session.ideationStage,
      );
    } else {
      if (orbitContext.session.visualSoundPreview) {
        orbitContext.audio.labTransportBeat = orbitContext.audio.beatIndex;
        orbitContext.session.visualSoundPreview = false;
        if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
          orbitContext.audio.nextBeat =
            orbitContext.audio.context.currentTime + 0.08;
      }
      orbitContext.session.ideationActive = false;
      orbitContext.session.ideationAuto = false;
      document.body.classList.remove("ideating");
      if (orbitContext.session.ideationSaved) {
        orbitContext.campaign.elapsed =
          orbitContext.session.ideationSaved.elapsed;
        orbitContext.render.visualClock =
          orbitContext.session.ideationSaved.visualClock;
        orbitContext.campaign.dramatic =
          orbitContext.session.ideationSaved.dramatic;
        orbitContext.audio.musicPeak =
          orbitContext.session.ideationSaved.musicPeak;
        orbitContext.audio.musicStage =
          orbitContext.session.ideationSaved.musicStage;
      }
      orbitContext.orbital.position();
    }
    document.getElementById("ideationToggle").textContent = on
      ? "✧ Studio"
      : "✧ Ideation";
    document.getElementById("ideationPlay").textContent = "▶ Auto-evolve";
  };

  orbitContext.interface.refreshVisual = function refreshVisual() {
    for (const key of ["hue", "glow", "motion", "beat"]) {
      const input = document.getElementById(
        "visual" + key[0].toUpperCase() + key.slice(1),
      );
      input.value = orbitContext.session.visualSettings[key];
      document.getElementById(input.id + "Value").textContent =
        orbitContext.session.visualSettings[key] + (key === "hue" ? "°" : "%");
      input.classList.toggle("locked", orbitContext.session.visualLocks[key]);
      input.title = orbitContext.session.visualLocks[key]
        ? "Locked: tap red thumb to unlock"
        : "Tap green thumb to lock; drag track to adjust";
      input.setAttribute(
        "aria-label",
        key +
          " slider, " +
          (orbitContext.session.visualLocks[key] ? "locked" : "unlocked"),
      );
    }
    document.getElementById("visualSync").textContent = orbitContext.session
      .visualSettings.sync
      ? "♫ Sync on"
      : "♫ Sync off";
    const select = document.getElementById("visualPresets");
    const old = select.value;
    select.replaceChildren(new Option("Saved visual presets", ""));
    orbitContext.session.savedVisualPresets.forEach((p, i) =>
      select.add(new Option(p.name, String(i))),
    );
    if (old) select.value = old;
  };

  orbitContext.interface.labNotify = function labNotify(message) {
    orbitContext.interface.labMessage.textContent = message;
  };

  orbitContext.interface.labRefresh = function labRefresh() {
    for (const key of orbitContext.session.labControls) {
      const input = document.getElementById(
        "lab" + key[0].toUpperCase() + key.slice(1),
      );
      input.value = orbitContext.audio.soundSettings[key];
      document.getElementById(input.id + "Value").textContent =
        orbitContext.audio.soundSettings[key] + "%";
    }
    document.getElementById("labMotif").value = String(
      orbitContext.audio.soundSettings.motif,
    );
    document.getElementById("labMood").value = String(
      orbitContext.audio.soundSettings.mood,
    );
  };

  orbitContext.interface.labListVersions = function labListVersions() {
    const select = document.getElementById("labVersions"),
      selected = select.value;
    select.replaceChildren(new Option("Select a saved version", ""));
    for (const item of orbitContext.audio.savedSoundVersions)
      select.add(new Option(item.name, item.id));
    if (orbitContext.audio.savedSoundVersions.some((p) => p.id === selected))
      select.value = selected;
  };

  orbitContext.interface.labOpen = function labOpen(open) {
    if (open === orbitContext.session.soundLabActive) return;
    if (open) {
      orbitContext.session.soundLabSaved = {
        ideationActive: orbitContext.session.ideationActive,
        ideationLevel: orbitContext.session.ideationLevel,
        ideationStage: orbitContext.session.ideationStage,
        musicPeak: orbitContext.audio.musicPeak,
        musicStage: orbitContext.audio.musicStage,
        beatIndex: orbitContext.audio.beatIndex,
        scoreEnergy: orbitContext.audio.scoreEnergy,
      };
      orbitContext.session.soundLabActive = true;
      orbitContext.audio.beatIndex = orbitContext.audio.labTransportBeat;
      document.body.classList.add("sound-lab");
      orbitContext.input.touches.clear();
      orbitContext.interface.labRefresh();
      orbitContext.interface.labListVersions();
      orbitContext.interface.renderClips();
      orbitContext.interface.labNotify(
        "Choose A, B, A′, B′ or C. Each sound has its own row.",
      );
    } else {
      orbitContext.audio.labTransportBeat = orbitContext.audio.beatIndex;
      orbitContext.session.soundLabActive = false;
      document.body.classList.remove("sound-lab");
      if (orbitContext.session.soundLabSaved) {
        orbitContext.audio.musicPeak =
          orbitContext.session.soundLabSaved.musicPeak;
        orbitContext.audio.musicStage =
          orbitContext.session.soundLabSaved.musicStage;
        orbitContext.audio.beatIndex =
          orbitContext.session.soundLabSaved.beatIndex;
        orbitContext.audio.scoreEnergy =
          orbitContext.session.soundLabSaved.scoreEnergy;
      }
      if (orbitContext.audio.context && orbitContext.audio.musicEnabled) {
        orbitContext.audio.nextBeat =
          orbitContext.audio.context.currentTime + 0.08;
      }
    }
  };

  orbitContext.interface.updateSongPlayhead = function updateSongPlayhead(i) {
    if (!orbitContext.session.soundLabActive) return;
    const bar = Math.floor(i / 8) % 80,
      section = Math.floor(bar / 16),
      slot = Math.floor(bar / 2),
      progress = (i % 16) / 16;
    document.getElementById("labRulerSeek").value = i % 128;
    document.getElementById("labSeekValue").textContent = bar + 1 + " / 80";
    if (section !== orbitContext.audio.labSection) {
      orbitContext.audio.labSection = section;
      orbitContext.interface.renderClips();
      return;
    }
    const grid = document.getElementById("songGrid"),
      marker = document.getElementById("fullSongPlayhead");
    const cells = grid.querySelectorAll("[data-slot]");
    for (const cell of cells)
      cell.classList.toggle("playhead", Number(cell.dataset.slot) === slot);
    const active = grid.querySelector('[data-slot="' + slot + '"]');
    if (marker && active) {
      const g = grid.getBoundingClientRect(),
        c = active.getBoundingClientRect();
      marker.style.left = c.left - g.left + c.width * progress + "px";
      marker.style.display = "block";
    }
    document.getElementById("labTimelineStatus").textContent =
      "Playing " +
      ["A", "B", "A′", "B′", "C"][section] +
      " · Bar " +
      (bar + 1) +
      " of 80";
  };

  orbitContext.interface.previewLabSound = async function previewLabSound(
    kind,
    slot,
  ) {
    // Mobile browsers require an explicit gesture to initialize or resume audio.
    // Preview the selected instrument on demand, even if the transport was stopped.
    if (!orbitContext.audio.context || !orbitContext.audio.musicEnabled) {
      await orbitContext.audio.toggleMusic();
    }
    if (!orbitContext.audio.context) return;
    try {
      await orbitContext.audio.context.resume();
      const t = orbitContext.audio.context.currentTime + 0.035,
        segment =
          orbitContext.audio.soundSegments[Math.max(0, Math.min(39, slot))];
      orbitContext.audio.applySegmentDistortion(segment.distortion, t);
      orbitContext.audio.playClip(
        kind,
        kind === "pad" || kind === "riser"
          ? 0
          : kind === "bass"
            ? 1
            : kind === "wobble"
              ? 0
              : kind === "drums"
                ? 2
                : kind === "lead"
                  ? 3
                  : kind === "arp"
                    ? 2
                    : 0,
        t,
        orbitContext.audio.GAME_MUSIC_ROOTS[Math.floor(slot / 8)],
        Math.floor(slot / 8) % 4,
      );
    } catch (e) {
      console.warn("Sound Lab preview unavailable", e);
    }
  };

  orbitContext.interface.renderClips = function renderClips() {
    const bank = document.getElementById("padBank"),
      grid = document.getElementById("songGrid"),
      sections = document.getElementById("labSections");
    bank.replaceChildren();
    grid.replaceChildren();
    sections.replaceChildren();
    for (const [key, name] of Object.entries(orbitContext.audio.clipTypes)) {
      const b = document.createElement("button");
      b.className =
        "pad" + (orbitContext.audio.clipChoice === key ? " selected" : "");
      b.textContent = name;
      b.onclick = async () => {
        orbitContext.audio.clipChoice = key;
        orbitContext.interface.renderClips();
        await orbitContext.interface.previewLabSound(key, 0);
      };
      bank.append(b);
    }
    ["A", "B", "A′", "B′", "C"].forEach((name, index) => {
      const button = document.createElement("button");
      button.textContent = name;
      button.className =
        index === orbitContext.audio.labSection ? "active" : "";
      button.onclick = () => orbitContext.audio.seekLab(index * 128);
      sections.append(button);
    });
    const heading = document.createElement("p");
    heading.textContent =
      ["A", "B", "A′", "B′", "C"][orbitContext.audio.labSection] +
      " · Bars " +
      (orbitContext.audio.labSection * 16 + 1) +
      "–" +
      (orbitContext.audio.labSection * 16 + 16) +
      " · Tap cells to toggle sounds";
    grid.append(heading);
    const ruler = document.createElement("div");
    ruler.className = "timeline-ruler";
    const rulerLabel = document.createElement("span");
    rulerLabel.className = "ruler-label";
    rulerLabel.textContent = "Drag ▶";
    const scrub = document.createElement("input");
    scrub.type = "range";
    scrub.id = "labRulerSeek";
    scrub.min = 0;
    scrub.max = 127;
    scrub.step = 1;
    scrub.value = orbitContext.audio.beatIndex % 128;
    scrub.setAttribute("aria-label", "Scrub current section");
    scrub.addEventListener("input", () => {
      orbitContext.audio.beatIndex =
        orbitContext.audio.labSection * 128 + Number(scrub.value);
      if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
        orbitContext.audio.nextBeat =
          orbitContext.audio.context.currentTime + 0.06;
      orbitContext.interface.updateSongPlayhead(orbitContext.audio.beatIndex);
      orbitContext.audio.refreshSegmentControls();
    });
    ruler.append(rulerLabel, scrub);
    grid.append(ruler);
    const marker = document.createElement("div");
    marker.id = "fullSongPlayhead";
    marker.className = "full-playhead";
    marker.title = "Tap line to play or pause; drag to scrub";
    marker.setAttribute("role", "button");
    marker.setAttribute("aria-label", "Tap to play or pause, drag to scrub");
    marker.tabIndex = 0;
    let markerStart = 0,
      markerDragged = false;
    marker.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      markerStart = e.clientX;
      markerDragged = false;
      marker.setPointerCapture(e.pointerId);
    });
    marker.addEventListener("pointermove", (e) => {
      if (!marker.hasPointerCapture(e.pointerId)) return;
      if (Math.abs(e.clientX - markerStart) > 5) markerDragged = true;
      if (markerDragged) {
        const first = grid.querySelector(".track .cells button"),
          last = grid.querySelector(".track .cells button:last-child");
        if (first && last) {
          const a = first.getBoundingClientRect(),
            b = last.getBoundingClientRect(),
            fraction = Math.max(
              0,
              Math.min(1, (e.clientX - a.left) / (b.right - a.left)),
            );
          const beat = Math.min(127, Math.floor(fraction * 128));
          orbitContext.audio.beatIndex =
            orbitContext.audio.labSection * 128 + beat;
          if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
            orbitContext.audio.nextBeat =
              orbitContext.audio.context.currentTime + 0.06;
          orbitContext.interface.updateSongPlayhead(
            orbitContext.audio.beatIndex,
          );
          orbitContext.audio.refreshSegmentControls();
        }
      }
    });
    marker.addEventListener("pointerup", () => {
      if (!markerDragged) orbitContext.audio.toggleMusic();
    });
    marker.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        orbitContext.audio.toggleMusic();
      }
    });
    grid.append(marker);
    for (const [kind, name] of Object.entries(orbitContext.audio.clipTypes)) {
      const row = document.createElement("div");
      row.className = "track";
      const label = document.createElement("div");
      label.className = "track-name";
      label.textContent = name;
      row.append(label);
      const cells = document.createElement("div");
      cells.className = "cells";
      for (let j = 0; j < 8; j++) {
        const slot = orbitContext.audio.labSection * 8 + j,
          b = document.createElement("button"),
          active = orbitContext.audio.soundTracks[kind][slot];
        b.dataset.slot = slot;
        b.textContent = active ? "■" : "＋";
        b.setAttribute(
          "aria-label",
          name +
            ", bars " +
            (slot * 2 + 1) +
            "–" +
            (slot * 2 + 2) +
            (active ? ", active" : ""),
        );
        b.style.background = active ? "#316d87" : "#1c2942";
        b.style.color = active ? "#fff" : "#8ca1bf";
        b.onclick = async () => {
          const enabled = !orbitContext.audio.soundTracks[kind][slot];
          orbitContext.audio.soundTracks[kind][slot] = enabled;
          orbitContext.audio.clipMode = orbitContext.audio.anyTracks();
          orbitContext.audio.labEditSlot = slot;
          orbitContext.interface.renderClips();
          if (enabled) await orbitContext.interface.previewLabSound(kind, slot);
        };
        cells.append(b);
      }
      row.append(cells);
      grid.append(row);
    }
    const current = Math.floor(orbitContext.audio.beatIndex / 8) % 80;
    document.getElementById("labRulerSeek").value =
      orbitContext.audio.beatIndex % 128;
    document.getElementById("labSeekValue").textContent = current + 1 + " / 80";
    orbitContext.audio.refreshSegmentControls();
    const slot = Math.floor(current / 2),
      active = grid.querySelector('[data-slot="' + slot + '"]');
    if (active) {
      const g = grid.getBoundingClientRect(),
        c = active.getBoundingClientRect();
      marker.style.left =
        c.left -
        g.left +
        (c.width * (orbitContext.audio.beatIndex % 16)) / 16 +
        "px";
      marker.style.display = "block";
    }
  };

  orbitContext.interface.chooseDifficulty = function chooseDifficulty(n) {
    orbitContext.session.chosenDifficulty = n;
    for (const b of orbitContext.interface.difficultyButtons) {
      const active = Number(b.dataset.aggression) === n;
      b.setAttribute("aria-pressed", String(active));
      b.style.borderColor = active ? "#9affed" : "#6882b3";
      b.style.background = active ? "#225b68" : "#263b65";
    }
  };

  orbitContext.interface.academyShow = function academyShow(i) {
    orbitContext.session.academyIndex = i;
    orbitContext.session.academyBaseline = orbitContext.campaign.planets.length;
    orbitContext.session.academyReady = false;
    if (i >= orbitContext.session.academyLessons.length) {
      orbitContext.interface.academy.style.display = "none";
      clearInterval(orbitContext.session.academyTimer);
      try {
        localStorage.setItem("orbit.academy.complete", "1");
      } catch {}
      return;
    }
    const [title, description, gesture] =
      orbitContext.session.academyLessons[i];
    document.getElementById("academyTitle").textContent =
      i +
      1 +
      " / " +
      orbitContext.session.academyLessons.length +
      " · " +
      title;
    document.getElementById("academyText").textContent = description;
    document.getElementById("academyStatus").textContent =
      "Try it in the game.";
    document.getElementById("academyBack").disabled = i === 0;
    const f = document.getElementById("academyFinger"),
      f2 = document.getElementById("academyFinger2"),
      g = document.getElementById("academyGesture");
    f2.style.display = gesture === "pinch" ? "" : "none";
    g.style.animation = gesture === "pinch" ? "academyPinch 2s infinite" : "";
    f.style.animation =
      gesture === "drag"
        ? "academyDrag 2s infinite"
        : gesture === "pinch"
          ? ""
          : "academyTap " + (gesture === "hold" ? "3s" : "1s") + " infinite";
    orbitContext.interface.academy.style.display = "block";
  };

  orbitContext.interface.academyStart = function academyStart() {
    clearInterval(orbitContext.session.academyTimer);
    orbitContext.interface.academyShow(0);
    orbitContext.session.academyTimer = setInterval(() => {
      if (
        orbitContext.interface.academy.style.display === "none" ||
        orbitContext.session.academyIndex >=
          orbitContext.session.academyLessons.length
      )
        return;
      const success =
        orbitContext.session.academyLessons[
          orbitContext.session.academyIndex
        ][3]();
      if (!success) {
        orbitContext.session.academyReady = true;
        return;
      }
      if (orbitContext.session.academyReady) {
        orbitContext.session.academyReady = false;
        document.getElementById("academyStatus").textContent = "Completed!";
        orbitContext.interface.academyShow(
          orbitContext.session.academyIndex + 1,
        );
      }
    }, 350);
  };

  orbitContext.interface.openWorkshop = function openWorkshop() {
    const old = document.getElementById("workshopFrame");
    if (old) return;
    const frame = document.createElement("iframe");
    frame.id = "workshopFrame";
    frame.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#09121d";
    frame.srcdoc =
      "\u003c!doctype html>\u003chtml>\u003chead>\u003cmeta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\u003ctitle>Orbit Workshop\u003c/title>\u003cstyle> *{box-sizing:border-box}body{margin:0;background:#09121d;color:#d9edf5;font:15px system-ui}header{padding:12px;display:flex;justify-content:space-between;align-items:center}a{color:#8de8ff}#preview{position:sticky;top:0;height:43vh;background:#101e2b;z-index:2}canvas{display:block;touch-action:none}main{max-width:720px;margin:auto;padding:12px}button,select{background:#183447;color:#e2f5ff;border:1px solid #45677c;border-radius:8px;padding:10px}button.locked{background:#793b42}button.unlocked{background:#225b49}.param{display:grid;grid-template-columns:115px 1fr 65px;align-items:center;gap:8px;margin:9px 0}input{width:100%;accent-color:#61dce9}h2{font-size:16px;color:#8de8ff}#status{font-size:12px;color:#9cb8c8}\u003c/style>\u003c/head>\u003cbody>\u003cheader>\u003cstrong>ORBIT / Creature Studio\u003c/strong>\u003ca href=\"#\" onclick=\"window.orbitWorkshopClose();return false;\">Return to Orbit\u003c/a>\u003c/header>\u003cdiv id=\"preview\">\u003c/div>\u003cmain>\u003cdiv id=\"status\">Loading 3D preview…\u003c/div>\u003ch2>Anatomy & materials\u003c/h2>\u003cdiv id=\"params\">\u003c/div>\u003ch2>Animation\u003c/h2>\u003cselect id=\"motion\">\u003coption>Idle\u003c/option>\u003coption>Walk\u003c/option>\u003coption>Run\u003c/option>\u003coption>Attack\u003c/option>\u003c/select> \u003cbutton id=\"random\">Explore variation\u003c/button> \u003cbutton id=\"save\">Save design\u003c/button> \u003cbutton id=\"load\">Load design\u003c/button>\u003cp>Drag preview to rotate. Scroll or pinch to zoom. Green parameters are unlocked; red parameters are locked.\u003c/p>\u003c/main>\u003cscript type=\"importmap\">{\"imports\":{\"three\":\"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js\"}}\u003c/script>\u003cscript type=\"module\">\nimport * as T from 'three';import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';\nconst defaults={torso:60,neck:65,legs:65,armor:70,crest:60,glow:65,assimilation:0,limbPairs:25,stance:50,segments:0,eyes:25,tentacles:0,asymmetry:0,headShape:50,kneeBend:35,jointFlex:65},p={...defaults},locks={},host=document.querySelector('#preview'),scene=new T.Scene();scene.background=new T.Color(0x101e2b);const camera=new T.PerspectiveCamera(38,1,.1,100);camera.position.set(9,5,10);const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);renderer.toneMapping=T.ACESFilmicToneMapping;const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,2,0);controls.enableDamping=true;scene.add(new T.HemisphereLight(0xc6eaff,0x514035,2));for(const [x,y,z,c,i] of [[5,8,4,0xffe3bd,3],[-5,3,-4,0x55caff,2]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);}const floor=new T.GridHelper(24,24,0x38566a,0x223748);scene.add(floor);let root,limbs=[],head;\nfunction build(){if(root){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}root=new T.Group();scene.add(root);limbs=[];const skin=new T.MeshStandardMaterial({color:0xb9c4c8,roughness:.48,metalness:.15}),dark=new T.MeshStandardMaterial({color:0x243c49,roughness:.7}),light=new T.MeshStandardMaterial({color:0x39d9ee,emissive:0x25b9df,emissiveIntensity:p.glow/25}),black=new T.MeshStandardMaterial({color:0x08090c,metalness:.65});function ell(parent,x,y,z,a,b,c,m=skin){const o=new T.Mesh(new T.SphereGeometry(1,20,14),m.clone());o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o;}const len=1+p.torso/90,legScale=.55+p.legs/65,h=(.65+.96*Math.cos(p.kneeBend/100*.85))*legScale;ell(root,0,h,0,.65,.65,len,dark);ell(root,0,h+.2,0,.7,.48,len*.95);const pairs=1+Math.round(p.limbPairs/25);for(const side of [-1,1])for(let j=0;j\u003cpairs;j++){const z=pairs===1?0:-1+2*j/(pairs-1);const g=new T.Group();g.position.set(side*(.35+p.stance/150),h,z*len*.75);g.scale.y=legScale*(1+side*p.asymmetry/300);g.rotation.z=side*(p.stance-50)/180;root.add(g);limbs.push(g);ell(g,side*.15,-.25,0,.32,.55,.36);const lower=new T.Group();lower.position.set(side*.25,-.65,0);g.add(lower);g.userData.knee=lower;ell(g,side*.25,-.65,0,.22,.22,.23,dark);ell(lower,0,-.38,.13,.18,.48,.2);ell(lower,0,-.78,-.04,.29,.18,.36);ell(g,side*.28,-.2,0,.08,.3,.12,light);}head=new T.Group();head.position.set(0,h+.25,-len*.65);root.add(head);const n=.6+p.neck/65;const neck=ell(head,0,n*.45,-.23,.34,n*.7,.37);neck.rotation.x=-.32;ell(head,0,n,-.48,.25+p.headShape/180,.22+p.headShape/400,.85-p.headShape/250);for(const side of [-1,1]){ell(head,side*.34,n+.05,-.75,.09,.11,.2,light);const horn=ell(head,side*.26,n+.26,-.15,.13,.12,.4+p.crest/100);horn.rotation.x=-.35;}for(let i=0;i\u003cMath.round(p.eyes/12);i++){const a=i*2.4;ell(head,Math.sin(a)*.35,n+.18+Math.cos(a)*.18,-.85,.075,.075,.09,light);}for(let i=0;i\u003cMath.round(p.segments/15);i++){ell(root,0,h, len+i*.45,.55-i*.045,.43-i*.035,.48,dark);ell(root,0,h+.35,len+i*.45,.42-i*.035,.18,.38);}for(let i=0;i\u003cMath.round(p.tentacles/12);i++){const a=i*2.399;for(let j=0;j\u003c6;j++){const d=.45+j*.22;ell(head,Math.cos(a+j*.19)*d,n-.15-j*.13,-.45+Math.sin(a+j*.19)*d,.15-j*.016,.15-j*.016,.22,dark);}}for(let i=0;i\u003c5;i++){const z=-len+i*len*.45;ell(root,0,h+.58,z,.24+p.armor/250,.16,.35);for(const side of [-1,1])ell(root,side*.53,h+.2,z,.09,.12,.22,light);}for(let i=0;i\u003c4;i++)ell(root,0,h-.1-i*.12,len+i*.36,.25-i*.045,.24-i*.035,.4);for(let i=0;i\u003cMath.floor(p.assimilation/3);i++){const a=i*2.399,z=Math.sin(i*4.7)*len,o=new T.Mesh(new T.BoxGeometry(.28,.28,.28),black.clone());o.position.set(Math.cos(a)*.66,h+.35+Math.sin(a)*.38,z);o.rotation.set(a,i*.4,a*.3);root.add(o);}}\nconst params=document.querySelector('#params');for(const k of Object.keys(p)){const row=document.createElement('div');row.className='param';row.innerHTML='\u003cspan>'+k[0].toUpperCase()+k.slice(1)+'\u003c/span>\u003cinput type=\"range\" min=\"0\" max=\"100\" value=\"'+p[k]+'\">\u003cbutton class=\"unlocked\">Open\u003c/button>';const input=row.querySelector('input'),b=row.querySelector('button');input.oninput=()=>{p[k]=+input.value;build()};b.onclick=()=>{locks[k]=!locks[k];b.className=locks[k]?'locked':'unlocked';b.textContent=locks[k]?'Locked':'Open';input.disabled=locks[k]};input.dataset.key=k;params.append(row);}function refresh(){for(const i of params.querySelectorAll('input'))i.value=p[i.dataset.key];build()}document.querySelector('#random').onclick=()=>{for(const k in p)if(!locks[k])p[k]=Math.round(Math.random()*100);refresh()};document.querySelector('#save').onclick=()=>{localStorage.setItem('orbit.creature.design',JSON.stringify(p));document.querySelector('#status').textContent='Design saved locally'};document.querySelector('#load').onclick=()=>{try{Object.assign(p,JSON.parse(localStorage.getItem('orbit.creature.design')||'{}'));refresh()}catch{}};function resize(){renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(host);resize();build();document.querySelector('#status').textContent='Live procedural preview · Workshop prototype';renderer.setAnimationLoop(t=>{const mode=document.querySelector('#motion').value,f=mode==='Run'?9:mode==='Walk'?4:0;limbs.forEach((g,i)=>{g.rotation.x=f?Math.sin(t*.001*f+i*Math.PI*.5)*.45:0;const phase=t*.001*f+i*Math.PI*.5,bend=p.kneeBend/100*.85,flex=p.jointFlex/100;g.rotation.x=(f?Math.sin(phase)*.55*flex:0)-bend*.45;g.userData.knee.rotation.x=bend+(f?Math.max(0,Math.sin(phase+.8))*1.05*flex:0)});head.rotation.x=mode==='Attack'?Math.sin(t*.008)*.3:Math.sin(t*.002)*.04;root.position.y=f?Math.abs(Math.sin(t*.001*f))* .08:Math.sin(t*.002)*.025;controls.update();renderer.render(scene,camera)});\n\u003c/script>\u003c/body>\u003c/html>";
    orbitContext.services.workshops.mount(frame);
  };
  orbitContext.interface.setControlText = function(key, value) {
    const element = orbitContext.interface[key] || document.getElementById(key);
    element.textContent = value;
  };
  orbitContext.interface.showBanner = function() { orbitContext.interface.banner.classList.add("visible"); };

  orbitContext.interface.refreshFlightControls = function(t) {
    if (t - orbitContext.scheduler.lastOrbitHud >= 125) {
      orbitContext.scheduler.lastOrbitHud = t;
      const wb = document.getElementById("warp");
      orbitContext.orbital.validateWarpSelection();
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

  };

  orbitContext.interface.refreshVisualPreview = function() {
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

  };

  orbitContext.interface.showFrameStatistics = function(pf) {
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

  };

  orbitContext.interface.refreshBenchmarkStatistics = function(t) {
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

  };

  orbitContext.interface.hideBanner = function() {orbitContext.interface.banner.classList.remove("visible");};

}
