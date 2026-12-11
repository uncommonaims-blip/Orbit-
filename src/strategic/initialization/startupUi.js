import { disposeThreeResources } from "../../core/three-resources.js";
import { createScheduling } from "../../core/scheduling.js";
import { RoverHost } from "../rover-host.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("chosenDifficulty", 100);

  orbitContext.initializeBinding("difficultyButtons", [
    ...document.querySelectorAll("#difficultyChoices button"),
  ]);

  orbitContext.interface.difficultyButtons.forEach(
    (b) =>
      (b.onclick = () =>
        orbitContext.interface.chooseDifficulty(Number(b.dataset.aggression))),
  );

  orbitContext.interface.chooseDifficulty(100);

  document.getElementById("orbitStart").onclick = () => {
    orbitContext.lifecycle.activate();
    orbitContext.campaign.rivalAggression =
      orbitContext.session.chosenDifficulty;
    orbitContext.interface.syncAggression();
    try {
      localStorage.setItem(
        "orbit.rivalAggression",
        String(orbitContext.campaign.rivalAggression),
      );
    } catch {}
    if (!orbitContext.audio.musicEnabled) void orbitContext.audio.toggleMusic();
    document.getElementById("orbitSplash").remove();
    orbitContext.persistence.presentStatus();
    orbitContext.services.scope.interval(orbitContext.persistence.saveOrbit, 5000);
    orbitContext.services.scope.listen(window,"pagehide", orbitContext.persistence.saveOrbit);
    orbitContext.scheduler.last = 0;
    requestAnimationFrame(function (t) {
      orbitContext.scheduler.frame(t);
      window.orbitStarted = true;
    });
  };

  window.orbitStarted = true;

  orbitContext.initializeBinding("academyLessons", [
    [
      "Launch a fleet",
      "Hold your blue planet, drag to aim, then release.",
      "drag",
      () => orbitContext.campaign.ships.some((o) => o.owner === "player"),
    ],
    [
      "Harvest resources",
      "Tap floating debris, then select your blue planet if prompted.",
      "tap",
      () =>
        orbitContext.campaign.resources.some(
          (o) => o.target?.owner === "player",
        ),
    ],
    [
      "Explore the galaxy",
      "Pinch inward or use the galaxy control to zoom out.",
      "pinch",
      () => orbitContext.render.cameraZoom < 0.12,
    ],
    [
      "Return home",
      "Tap Home to return to your active solar system.",
      "tap",
      () =>
        orbitContext.render.cameraZoom >= 0.9 &&
        Math.abs(orbitContext.render.cameraX) < 2 &&
        Math.abs(orbitContext.render.cameraY) < 2,
    ],
    [
      "Planetary engineering",
      "Cycle Engineering to Fission. Tap an owned planet with at least 20 population and 10 energy.",
      "tap",
      () =>
        orbitContext.campaign.planets.length >
        orbitContext.session.academyBaseline,
    ],
    [
      "Fusion",
      "Cycle Engineering to Fusion, select a host and donor, then tap the Engineering button to confirm.",
      "tap",
      () =>
        orbitContext.campaign.planets.length <
        orbitContext.session.academyBaseline,
    ],
    [
      "Surface exploration",
      "Long-press an owned planet to enter mining mode when available.",
      "hold",
      () => !!orbitContext.terrestrial.surfacePlanet,
    ],
    [
      "Chrono Drive",
      "When charged, tap the hourglass to rewind time.",
      "tap",
      () => !!orbitContext.campaign.chronoRun,
    ],
  ]);

  orbitContext.initializeBinding("academyIndex", 0);
  orbitContext.initializeBinding("academyBaseline", 0);
  orbitContext.initializeBinding("academyTimer", null);
  orbitContext.initializeBinding("academyReady", false);

  orbitContext.initializeBinding("academy", document.createElement("aside"));

  orbitContext.interface.academy.style.cssText =
    "display:none;position:fixed;z-index:25;top:70px;left:50%;transform:translateX(-50%);width:min(340px,90vw);background:#101a32ee;border:1px solid #70dce9;border-radius:12px;padding:10px;box-shadow:0 4px 18px #0008;touch-action:auto";

  orbitContext.interface.academy.innerHTML =
    '<style>@keyframes academyDrag{0%,15%{transform:translate(0,0);opacity:.9}70%,90%{transform:translate(75px,0);opacity:1}100%{opacity:0}}@keyframes academyTap{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(.65);opacity:.45}}@keyframes academyPinch{0%,100%{transform:scale(1)}60%{transform:scale(.35)}}#academyDemo circle{transform-box:fill-box;transform-origin:center}</style><div style="display:flex;justify-content:space-between"><strong id="academyTitle"></strong><button id="academyClose">✕</button></div><svg id="academyDemo" viewBox="0 0 240 56" width="100%" height="56"><circle cx="75" cy="28" r="17" fill="#367cba"/><circle cx="165" cy="28" r="17" fill="#ad4856"/><path d="M95 28H145" stroke="#8de8ff" stroke-dasharray="4 4"/><g id="academyGesture" style="transform-origin:120px 28px"><circle id="academyFinger" cx="75" cy="28" r="8" fill="#fff" stroke="#62e6ff" stroke-width="3"/><circle id="academyFinger2" cx="165" cy="28" r="8" fill="#fff" stroke="#62e6ff" stroke-width="3"/></g></svg><div id="academyText"></div><small id="academyStatus">Try it in the game.</small><div style="display:flex;justify-content:space-between;margin-top:8px"><button id="academyBack">Back</button><button id="academyNext">Skip / next</button></div>';

  document.body.append(orbitContext.interface.academy);

  document.getElementById("academyClose").onclick = () => {
    orbitContext.interface.academy.style.display = "none";
    clearInterval(orbitContext.session.academyTimer);
  };

  document.getElementById("academyBack").onclick = () =>
    orbitContext.interface.academyShow(
      Math.max(0, orbitContext.session.academyIndex - 1),
    );

  document.getElementById("academyNext").onclick = () =>
    orbitContext.interface.academyShow(orbitContext.session.academyIndex + 1);

  orbitContext.initializeBinding(
    "academyLaunch",
    document.createElement("button"),
  );

  orbitContext.interface.academyLaunch.textContent = "Flight Academy";

  document
    .getElementById("orbitStart")
    .after(orbitContext.interface.academyLaunch);

  orbitContext.interface.academyLaunch.onclick = () => {
    document.getElementById("orbitStart").click();
    orbitContext.interface.academyStart();
  };

  orbitContext.initializeBinding(
    "centerControl",
    document.createElement("button"),
  );

  orbitContext.interface.centerControl.textContent = "◎ Center";

  document
    .getElementById("homeControl")
    .after(orbitContext.interface.centerControl);

  orbitContext.interface.centerControl.onclick = () => {
    if (
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.horizonFlight ||
      orbitContext.terrestrial.surfacePlanet
    )
      return;
    orbitContext.orbital.galaxyFlight = null;
    orbitContext.orbital.beaconFocus = null;
    orbitContext.input.blankPan = null;
    orbitContext.input.pinch = null;
    orbitContext.input.pinchBlocked = false;
    orbitContext.input.fingers.clear();
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    const ps = orbitContext.campaign.planets.filter(
      (p) =>
        (p.systemId || orbitContext.campaign.systemNumber) ===
          orbitContext.campaign.systemNumber &&
        Number.isFinite(p.x) &&
        Number.isFinite(p.y),
    );
    const xs = [
        orbitContext.render.center.x,
        ...ps.map((p) => p.x - orbitContext.simulation.radius(p)),
        ...ps.map((p) => p.x + orbitContext.simulation.radius(p)),
      ],
      ys = [
        orbitContext.render.center.y,
        ...ps.map((p) => p.y - orbitContext.simulation.radius(p)),
        ...ps.map((p) => p.y + orbitContext.simulation.radius(p)),
      ];
    const l = Math.min(...xs),
      r = Math.max(...xs),
      u = Math.min(...ys),
      d = Math.max(...ys);
    orbitContext.render.cameraZoom = Math.max(
      0.12,
      Math.min(
        1,
        (orbitContext.render.width * 0.82) / Math.max(1, r - l),
        (orbitContext.render.height * 0.62) / Math.max(1, d - u),
      ),
    );
    orbitContext.render.cameraX =
      (orbitContext.render.center.x - (l + r) / 2) *
      orbitContext.render.cameraZoom;
    orbitContext.render.cameraY =
      (orbitContext.render.center.y - (u + d) / 2) *
      orbitContext.render.cameraZoom;
  };

  orbitContext.initializeBinding(
    "workshopLaunch",
    document.createElement("button"),
  );

  orbitContext.interface.workshopLaunch.textContent = "Workshop";

  document
    .getElementById("orbitStart")
    .after(orbitContext.interface.workshopLaunch);

  orbitContext.interface.workshopLaunch.onclick =
    orbitContext.interface.openWorkshop;


  if (new URLSearchParams(location.search).has("workshop"))
    orbitContext.interface.openWorkshop();

  orbitContext.initializeBinding(
    "academyReplay",
    document.createElement("button"),
  );

  orbitContext.interface.academyReplay.textContent = "Tutorial";

  document
    .getElementById("homeControl")
    .after(orbitContext.interface.academyReplay);

  orbitContext.interface.academyReplay.onclick =
    orbitContext.interface.academyStart;

  (() => {
    const bar = document.createElement("div");
    bar.id = "commandView";
    bar.innerHTML =
      '<button data-view="0">TACTICAL</button><button data-view="1">HYBRID</button><button data-view="2">OBSERVE</button><button id="osvLink">OSV-7</button>';
    document.body.append(bar);
    const win = document.createElement("div");
    win.id = "commandWindow";
    win.innerHTML =
      '<canvas id="commandSpace"></canvas><div class="bridgeLabel">OSV-7 · LIVE STELLAR OBSERVATION</div><div class="bridgeRail"></div>';
    document.body.append(win);
    let mode = 0,
      renderer,
      scene,
      camera,
      T,
      objects = new Map(),
      loading = false,
      failed = false,
      geo,
      star,
      light,
      lines,
      frameTime = 0;
    const c = win.querySelector("canvas");
    let disposed = false;
    orbitContext.services.scope.own(() => {disposed = true;disposeThreeResources(scene,renderer);});
    function setMode(n) {
      mode = n;
      document.body.dataset.commandView = n;
      for (const b of bar.querySelectorAll("[data-view]"))
        b.classList.toggle("active", +b.dataset.view === n);
      if (n && !renderer && !loading && !failed) init();
    }
    bar.onclick = (e) => {
      if (e.target.dataset.view !== undefined) setMode(+e.target.dataset.view);
    };
    const roverHost = new RoverHost(orbitContext, { beforeDeploy() {
      document.getElementById("minimalPanel").hidden = true; setMode(0);
    }});
    orbitContext.services.rover = roverHost;
    orbitContext.services.scope.own(() => roverHost.dispose());
    orbitContext.services.scope.timeout(() => roverHost.warm(), 0);
    document.getElementById("osvLink").textContent = "Deploy R-77";
    document.getElementById("osvLink").onclick = () => roverHost.deploy(orbitContext.session.selectedPlanet);
    window.deployAdvancedRover = target => roverHost.deploy(target);
    async function init() {
      loading = true;
      try {
        T = await import(
          "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
        );
        if (disposed) return;
        renderer = new T.WebGLRenderer({ canvas: c, antialias: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        scene = new T.Scene();
        scene.background = new T.Color(0x030711);
        camera = new T.PerspectiveCamera(48, 1, 0.1, 3000);
        scene.add(new T.AmbientLight(0x99bbff, 0.55));
        light = new T.PointLight(0xffe2b0, 17000, 0, 1.4);
        scene.add(light);
        geo = new T.SphereGeometry(1, 48, 32);
        star = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffd178 }));
        scene.add(star);
        let pts = [];
        for (let i = 0; i < 1800; i++) {
          let a = i * 2.399,
            b = Math.acos(1 - (2 * (i + 0.5)) / 1800);
          pts.push(
            900 * Math.sin(b) * Math.cos(a),
            900 * Math.cos(b),
            900 * Math.sin(b) * Math.sin(a),
          );
        }
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
        scene.add(
          new T.Points(g, new T.PointsMaterial({ color: 0xb8cdeb, size: 1.3 })),
        );
        lines = new T.Group();
        scene.add(lines);
        win.querySelector(".bridgeLabel").textContent =
          "OSV-7 · LIVE STELLAR OBSERVATION";
      } catch (e) {
        failed = true;
        win.querySelector(".bridgeLabel").textContent =
          "Observation unavailable · return to tactical";
      } finally {
        loading = false;
      }
    }
    function texture(p) {
      let a = document.createElement("canvas");
      a.width = 512;
      a.height = 256;
      let x = a.getContext("2d"),
        im = x.createImageData(512, 256),
        base =
          p.owner === "player"
            ? [48, 112, 158]
            : p.owner === "enemy"
              ? [157, 85, 59]
              : [115, 115, 105];
      for (let y = 0; y < 256; y++)
        for (let j = 0; j < 512; j++) {
          let u = (j / 512) * 6.283,
            v = (y / 256) * 3.1416,
            n =
              Math.sin(u * 5 + Math.sin(v * 9) * 2) +
              Math.cos(v * 12 + Math.sin(u * 8)) +
              Math.sin(u * 23 + v * 19) * 0.35,
            idx = (y * 512 + j) * 4;
          for (let k = 0; k < 3; k++)
            im.data[idx + k] = Math.max(
              0,
              Math.min(255, base[k] + n * 25 + (n > 0.8 ? 35 : 0)),
            );
          im.data[idx + 3] = 255;
        }
      x.putImageData(im, 0, 0);
      let t = new T.CanvasTexture(a);
      t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    function tick(t) {
      requestAnimationFrame(tick);
      if (!mode || !renderer || t - frameTime < 33) return;
      frameTime = t;
      if (
        orbitContext.terrestrial.surfacePlanet ||
        orbitContext.session.ideationActive ||
        orbitContext.session.soundLabActive
      ) {
        setMode(0);
        return;
      }
      let w = win.clientWidth,
        h = win.clientHeight;
      if (!w || !h) return;
      if (
        c.clientWidth !== w ||
        c.clientHeight !== h ||
        camera.aspect !== w / h
      ) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      let k =
          100 /
          Math.max(
            1,
            Math.min(orbitContext.render.width, orbitContext.render.height),
          ),
        extent = 100;
      for (const p of orbitContext.campaign.planets)
        extent = Math.max(
          extent,
          Math.hypot(
            p.x - orbitContext.render.center.x,
            p.y - orbitContext.render.center.y,
          ) * k,
        );
      camera.position.set(0, extent * 0.72, extent * 1.8);
      camera.lookAt(0, 0, 0);
      star.scale.setScalar(
        Math.max(2, orbitContext.simulation.sunRadius() * k) *
          (orbitContext.campaign.novaTriggered ? 2.5 : 1),
      );
      star.material.color.set(
        orbitContext.campaign.novaTriggered ? 0xffffff : 0xffd178,
      );
      let live = new Set();
      for (const p of orbitContext.campaign.planets) {
        live.add(p);
        let o = objects.get(p);
        if (!o) {
          o = new T.Mesh(
            geo,
            new T.MeshStandardMaterial({ map: texture(p), roughness: 1 }),
          );
          scene.add(o);
          objects.set(p, o);
        }
        o.position.set(
          (p.x - orbitContext.render.center.x) * k,
          0,
          (p.y - orbitContext.render.center.y) * k,
        );
        o.scale.setScalar(Math.max(0.7, orbitContext.simulation.radius(p) * k));
        o.rotation.y = orbitContext.campaign.elapsed * 0.08;
      }
      for (const [p, o] of objects)
        if (!live.has(p)) {
          scene.remove(o);
          o.material.map.dispose();
          o.material.dispose();
          objects.delete(p);
        }
      while (lines.children.length) {
        let o = lines.children[0];
        lines.remove(o);
        o.geometry.dispose();
        o.material.dispose();
      }
      let pts = [];
      for (const b of orbitContext.campaign.laserBeams)
        pts.push(
          (b.x - orbitContext.render.center.x) * k,
          0,
          (b.y - orbitContext.render.center.y) * k,
          (b.tx - orbitContext.render.center.x) * k,
          0,
          (b.ty - orbitContext.render.center.y) * k,
        );
      if (pts.length) {
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
        lines.add(
          new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x55eeff })),
        );
      }
      let sp = [];
      for (const q of orbitContext.campaign.ships)
        sp.push(
          (q.x - orbitContext.render.center.x) * k,
          0,
          (q.y - orbitContext.render.center.y) * k,
        );
      if (sp.length) {
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
        lines.add(
          new T.Points(g, new T.PointsMaterial({ color: 0xffb66a, size: 1.1 })),
        );
      }
      renderer.render(scene, camera);
    }
    setMode(0);
    requestAnimationFrame(tick);
    let gesture = null;
    orbitContext.render.canvas.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 2)
          gesture = { y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
      },
      { passive: true },
    );
    orbitContext.render.canvas.addEventListener(
      "touchend",
      (e) => {
        if (!e.touches.length) gesture = null;
      },
      { passive: true },
    );
    orbitContext.render.canvas.addEventListener(
      "touchmove",
      (e) => {
        if (gesture && e.touches.length === 2) {
          let dy =
            (e.touches[0].clientY + e.touches[1].clientY) / 2 - gesture.y;
          if (Math.abs(dy) > 65) {
            setMode(Math.max(0, Math.min(2, mode + (dy > 0 ? 1 : -1))));
            gesture = null;
          }
        }
      },
      { passive: true },
    );
  })();

  (() => {
    const body = document.body,
      eq = document.getElementById("equipment"),
      row = document.getElementById("strategicRow"),
      menu = document.getElementById("commandMenu");
    const dock = document.createElement("div");
    dock.id = "minimalDock";
    body.append(dock);
    const panel = document.createElement("aside");
    panel.id = "minimalPanel";
    panel.hidden = true;
    body.append(panel);
    const tabs = document.createElement("div");
    tabs.id = "minimalTabs";
    panel.append(tabs);
    const pages = {};
    for (const name of ["Command", "Weapons", "Systems", "Diagnostics"]) {
      let b = document.createElement("button");
      b.textContent = name;
      tabs.append(b);
      let p = document.createElement("div");
      p.className = "minimalPage";
      p.hidden = true;
      panel.append(p);
      pages[name] = p;
      b.onclick = () => open(name);
    }
    function open(name) {
      panel.hidden = false;
      for (const k in pages) pages[k].hidden = k !== name;
    }
    function move(id, p) {
      let e = document.getElementById(id);
      if (e) p.append(e);
    }
    function btn(label, fn, p = dock) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      p.append(b);
      return b;
    }
    move("homeControl", dock);
    move("pausePlay", dock);
    move("chrono", dock);
    const weapon = btn("🚀", () =>
      panel.hidden ? open("Weapons") : (panel.hidden = true),
    );
    weapon.title = "Weapons";
    btn("☰", () =>
      panel.hidden ? open("Command") : (panel.hidden = true),
    ).title = "Command menu";
    btn("✕", () => (panel.hidden = true), tabs);
    for (const e of [...row.children])
      if (e.id !== "commandToggle") pages.Command.append(e);
    move("commandView", pages.Command);
    move("commandMenu", pages.Command);
    for (const e of [...eq.querySelectorAll(".equipment-slot")])
      pages.Weapons.append(e);
    move("equipStatus", pages.Weapons);
    move("crystalPanel", pages.Systems);
    move("sunMeter", pages.Systems);
    move("localSunMeters", pages.Systems);
    move("radarOpen", pages.Systems);
    for (const e of [
      orbitContext.interface.perfLabel,
      orbitContext.interface.gpuTest,
      orbitContext.interface.benchButton,
      orbitContext.interface.layerButton,
      orbitContext.interface.chronoTest,
      orbitContext.interface.fastPanel,
    ])
      pages.Diagnostics.append(e);
    btn(
      "Fullscreen",
      () => {
        if (!document.fullscreenElement)
          document.documentElement.requestFullscreen?.().catch(() => {});
      },
      pages.Command,
    );
    btn(
      "Radar",
      () => {
        panel.hidden = true;
        document.getElementById("radarOpen").click();
      },
      dock,
    );
    let first = true;
    orbitContext.services.scope.listen(document,
      "pointerup",
      () => {
        if (!first) return;
        first = false;
        if (!document.fullscreenElement)
          try {
            document.documentElement.requestFullscreen?.().catch(() => {});
          } catch {}
      },
      { capture: true },
    );
    pages.Weapons.addEventListener("click", (e) => {
      const b = e.target.closest("[data-weapon]");
      if (b) {
        if (b.dataset.weapon !== "shield")
          orbitContext.session.weaponMode = b.dataset.weapon;
        orbitContext.interface.showEquipment();
        panel.hidden = true;
        refresh();
      }
    });
    function refresh() {
      let b = pages.Weapons.querySelector("[data-weapon].active");
      if (b)
        weapon.textContent =
          (b.querySelector(".weapon-icon")?.textContent || "⚔") +
          " " +
          (b.querySelector("small")?.textContent || "");
    }
    setInterval(refresh, 250);
    refresh();
    document.getElementById("commandView").addEventListener("click", (e) => {
      if (e.target.closest("[data-view]")) panel.hidden = true;
    });
    body.classList.add("minimal-orbit");
  })();
}
