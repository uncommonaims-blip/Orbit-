import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("lastOrbitHud", 0);

  orbitContext.initializeBinding("gamePaused", false);

  orbitContext.initializeBinding("tacticalOrders", []);

  orbitContext.initializeBinding("gameSpeed", 1);

  orbitContext.initializeBinding(
    "speedToggle",
    document.getElementById("timeSpeedToggle"),
  );
  orbitContext.initializeBinding("speedPanel", document.createElement("div"));

  orbitContext.interface.speedPanel.style.cssText =
    "position:fixed;z-index:10001;left:50%;top:50%;transform:translate(-50%,-50%);background:#101d34f5;border:1px solid #6c9ab9;border-radius:12px;padding:14px;width:min(280px,80vw);color:#e3f4ff;box-shadow:0 4px 24px #0008";

  orbitContext.interface.speedPanel.hidden = true;

  orbitContext.interface.speedPanel.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center"><strong>Simulation speed</strong><button id="speedClose">✕</button></div><input aria-label="Simulation speed" id="speedRange" type="range" min="0.25" max="3" step="0.25" value="1" style="width:100%;touch-action:pan-x;margin:16px 0"><div style="display:flex;justify-content:space-between"><span>0.25×</span><button id="speedReset">1× Normal</button><span>3×</span></div>';

  document.body.append(orbitContext.interface.speedPanel);

  orbitContext.initializeBinding(
    "speedRange",
    orbitContext.interface.speedPanel.querySelector("#speedRange"),
  );

  orbitContext.interface.speedToggle.onclick = () =>
    orbitContext.interface.toggleSpeed(
      orbitContext.interface.speedPanel.hidden,
    );

  orbitContext.interface.speedPanel.querySelector("#speedClose").onclick = () =>
    orbitContext.interface.toggleSpeed(false);

  orbitContext.interface.speedPanel.querySelector("#speedReset").onclick = () =>
    orbitContext.interface.setGameSpeed(1);

  orbitContext.session.speedRange.oninput = () =>
    orbitContext.interface.setGameSpeed(orbitContext.session.speedRange.value);

  orbitContext.initializeBinding(
    "pauseButton",
    document.getElementById("pausePlay"),
  );

  orbitContext.interface.pauseButton.onclick = () => {
    orbitContext.session.paused = !orbitContext.session.paused;
    orbitContext.interface.pauseButton.textContent = orbitContext.session.paused
      ? "▶ Play"
      : "⏸ Pause";
    orbitContext.interface.pauseButton.setAttribute(
      "aria-pressed",
      String(orbitContext.session.paused),
    );
    orbitContext.input.touches.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.scheduler.acc = 0;
    if (!orbitContext.session.paused) orbitContext.simulation.runOrders();
  };

  orbitContext.initializeBinding("perfOrbit", {
    last: 0,
    count: 0,
    interval: 0,
    physics: 0,
    render: 0,
    other: 0,
    max: 0,
    stalls: 0,
  });

  orbitContext.initializeBinding("perfLabel", document.createElement("div"));

  orbitContext.interface.perfLabel.style.cssText =
    "position:fixed;top:4px;left:4px;z-index:9999;background:#081222d9;color:#b5e8ff;font:10px monospace;padding:4px;pointer-events:none;white-space:pre";

  orbitContext.interface.perfLabel.style.pointerEvents = "auto";

  orbitContext.interface.perfLabel.style.userSelect = "text";

  orbitContext.interface.perfLabel.style.cursor = "pointer";

  orbitContext.interface.perfLabel.title = "Tap to copy performance report";

  orbitContext.interface.perfLabel.addEventListener("click", async () => {
    const report =
      "Orbit v0.59.13 " +
      (orbitContext.render.orbitLite ? "Lite" : "3D") +
      " / " +
      [
        "Full",
        "Shapes",
        "Sun",
        "Spheres",
        "Cosmos",
        "Neighbors",
        "Orbits",
        "Glow",
        "Fast",
      ][orbitContext.render.layerTest] +
      " / History " +
      (orbitContext.campaign.chronoRecording ? "On" : "Off") +
      " / " +
      (Object.keys(orbitContext.render.fastFlags)
        .filter((k) => orbitContext.render.fastFlags[k])
        .join(",") || "Base") +
      " / Sprites " +
      orbitContext.render.spriteStatus +
      " / Nebula " +
      orbitContext.render.nebulaStatus +
      "\n" +
      orbitContext.interface.perfLabel.textContent;
    try {
      await navigator.clipboard.writeText(report);
      orbitContext.interface.perfLabel.style.color = "#72ffad";
      setTimeout(
        () => (orbitContext.interface.perfLabel.style.color = "#b5e8ff"),
        700,
      );
    } catch {
      const field = document.createElement("textarea");
      field.value = report;
      field.style.cssText =
        "position:fixed;top:40px;left:8px;z-index:10000;width:85%;height:90px";
      document.body.append(field);
      field.focus();
      field.select();
      field.addEventListener("blur", () => field.remove(), { once: true });
    }
  });

  document.body.append(orbitContext.interface.perfLabel);

  orbitContext.initializeBinding("gpuTest", document.createElement("button"));

  orbitContext.interface.gpuTest.textContent = "Graphics: 3D";

  orbitContext.interface.gpuTest.style.cssText =
    "position:fixed;top:40px;left:4px;z-index:9999;font-size:10px;padding:4px 8px";

  orbitContext.interface.gpuTest.onclick = () => {
    orbitContext.render.orbitLite = !orbitContext.render.orbitLite;
    orbitContext.interface.gpuTest.textContent = orbitContext.render.orbitLite
      ? "Graphics: Lite"
      : "Graphics: 3D";
    document.body.classList.toggle("orbit-lite", orbitContext.render.orbitLite);
    orbitContext.render.pixelRatio = Math.min(
      devicePixelRatio || 1,
      orbitContext.render.orbitLite ? 0.75 : 1.25,
    );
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
  };

  document.body.append(orbitContext.interface.gpuTest);

  orbitContext.initializeBinding("liteStyle", document.createElement("style"));

  orbitContext.interface.liteStyle.textContent =
    ".orbit-lite *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}";

  document.head.append(orbitContext.interface.liteStyle);

  orbitContext.initializeBinding("orbitBench", 0);
  orbitContext.initializeBinding("benchLast", 0);
  orbitContext.initializeBinding("benchCount", 0);
  orbitContext.initializeBinding("benchStart", 0);
  orbitContext.initializeBinding("benchPhysicsAt", 0);

  setInterval(() => {
    if (orbitContext.scheduler.orbitBench !== 6) {
      orbitContext.scheduler.benchPhysicsAt = 0;
      return;
    }
    const now = performance.now(),
      dt = orbitContext.scheduler.benchPhysicsAt
        ? Math.min(0.1, (now - orbitContext.scheduler.benchPhysicsAt) / 1000)
        : 0;
    orbitContext.scheduler.benchPhysicsAt = now;
    if (!orbitContext.campaign.gameOver) {
      orbitContext.scheduler.acc = Math.min(
        0.1,
        orbitContext.scheduler.acc + dt,
      );
      while (orbitContext.scheduler.acc >= 1 / 60) {
        orbitContext.simulation.step(1 / 60);
        orbitContext.scheduler.acc -= 1 / 60;
      }
    }
  }, 1000 / 60);

  orbitContext.initializeBinding(
    "benchButton",
    document.createElement("button"),
  );

  orbitContext.interface.benchButton.textContent = "Test: Game";

  orbitContext.interface.benchButton.style.cssText =
    "position:fixed;top:66px;left:4px;z-index:9999;font-size:10px;padding:4px 8px";

  orbitContext.interface.benchButton.onclick = () => {
    orbitContext.scheduler.orbitBench =
      (orbitContext.scheduler.orbitBench + 1) % 7;
    orbitContext.interface.benchButton.textContent = [
      "Test: Game",
      "Test: Blank",
      "Test: No draw",
      "Test: Render only",
      "Test: Physics only",
      "Test: Combined",
      "Test: Split clock",
    ][orbitContext.scheduler.orbitBench];
    orbitContext.scheduler.benchLast =
      orbitContext.scheduler.benchCount =
      orbitContext.scheduler.benchStart =
        0;
  };

  document.body.append(orbitContext.interface.benchButton);

  orbitContext.initializeBinding(
    "layerButton",
    document.createElement("button"),
  );

  orbitContext.interface.layerButton.textContent = "Layers: Fast";

  orbitContext.interface.layerButton.style.cssText =
    "position:fixed;top:92px;left:4px;z-index:9999;font-size:10px;padding:4px 8px";

  orbitContext.interface.layerButton.onclick = () => {
    orbitContext.render.layerTest = (orbitContext.render.layerTest + 1) % 9;
    orbitContext.interface.layerButton.textContent = [
      "Layers: Full",
      "Layers: Shapes",
      "Layers: Sun",
      "Layers: Spheres",
      "Layers: Cosmos",
      "Layers: Neighbors",
      "Layers: Orbits",
      "Layers: Glow",
      "Layers: Fast",
    ][orbitContext.render.layerTest];
  };

  document.body.append(orbitContext.interface.layerButton);

  orbitContext.initializeBinding(
    "chronoTest",
    document.createElement("button"),
  );

  orbitContext.interface.chronoTest.textContent = "History: On";

  orbitContext.interface.chronoTest.style.cssText =
    "position:fixed;top:118px;left:4px;z-index:9999;font-size:10px;padding:4px 8px";

  orbitContext.interface.chronoTest.onclick = () => {
    if (orbitContext.campaign.chronoRun) return;
    orbitContext.campaign.chronoRecording =
      !orbitContext.campaign.chronoRecording;
    orbitContext.campaign.chronoHistory.length = 0;
    orbitContext.interface.chronoTest.textContent = orbitContext.campaign
      .chronoRecording
      ? "History: On"
      : "History: Off";
  };

  document.body.append(orbitContext.interface.chronoTest);

  orbitContext.initializeBinding(
    "fastPanel",
    document.createElement("details"),
  );

  orbitContext.interface.fastPanel.style.cssText =
    "position:fixed;top:144px;left:4px;z-index:9999;background:#10192e;color:white;font:12px system-ui;padding:5px";

  orbitContext.initializeBinding(
    "fastSummary",
    document.createElement("summary"),
  );

  orbitContext.interface.fastSummary.textContent = "Fast layers";

  orbitContext.interface.fastPanel.append(orbitContext.interface.fastSummary);

  for (const key of Object.keys(orbitContext.render.fastFlags)) {
    const label = document.createElement("label");
    label.style.display = "block";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = orbitContext.render.fastFlags[key];
    cb.onchange = () => {
      orbitContext.render.fastFlags[key] = cb.checked;
    };
    label.append(cb, key);
    orbitContext.interface.fastPanel.append(label);
  }

  document.body.append(orbitContext.interface.fastPanel);
}
