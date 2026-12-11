import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding(
    "musicButton",
    document.getElementById("music"),
  );

  orbitContext.initializeBinding(
    "ideationPanel",
    document.getElementById("ideationPanel"),
  );
  orbitContext.initializeBinding(
    "ideationStageInput",
    document.getElementById("ideationStage"),
  );
  orbitContext.initializeBinding(
    "ideationLevelInput",
    document.getElementById("ideationLevel"),
  );

  orbitContext.initializeBinding("stageNames", [
    "Cosmic solitude",
    "Awakening",
    "Resonance",
    "Harmonic fields",
    "Emergence",
    "Convergence",
    "Transformation",
    "Expansion",
    "Integration",
    "Transcendence",
    "The infinite",
  ]);

  orbitContext.initializeBinding("VISUAL_DEFAULTS", {
    hue: 0,
    glow: 100,
    motion: 100,
    beat: 60,
    sync: true,
  });

  orbitContext.initializeBinding("visualSettings", {
    ...orbitContext.session.VISUAL_DEFAULTS,
  });
  orbitContext.initializeBinding("gameVisualSettings", {
    ...orbitContext.session.VISUAL_DEFAULTS,
  });
  orbitContext.initializeBinding("savedVisualPresets", []);
  orbitContext.initializeBinding("visualSoundPreview", false);

  orbitContext.initializeBinding("visualLocks", {
    hue: false,
    glow: false,
    motion: false,
    beat: false,
  });

  try {
    const stored = JSON.parse(
      localStorage.getItem("orbit-visual-presets") || "[]",
    );
    if (Array.isArray(stored))
      orbitContext.session.savedVisualPresets = stored
        .filter((p) => p && typeof p.name === "string")
        .slice(0, 30)
        .map((p) => ({
          name: p.name.slice(0, 50),
          settings: orbitContext.interface.validateVisual(p.settings),
        }));
  } catch (e) {}

  for (const key of ["hue", "glow", "motion", "beat"]) {
    const input = document.getElementById(
      "visual" + key[0].toUpperCase() + key.slice(1),
    );
    let startX = 0,
      startValue = 0,
      startedOnThumb = false,
      moved = false;
    input.addEventListener("pointerdown", (e) => {
      startX = e.clientX;
      startValue = orbitContext.session.visualSettings[key];
      moved = false;
      const rect = input.getBoundingClientRect(),
        fraction =
          (startValue - Number(input.min)) /
          (Number(input.max) - Number(input.min));
      const thumbX = rect.left + 12 + fraction * Math.max(1, rect.width - 24);
      startedOnThumb = Math.abs(e.clientX - thumbX) < 19;
      if (orbitContext.session.visualLocks[key]) e.preventDefault();
    });
    input.addEventListener("pointermove", (e) => {
      if (e.buttons && Math.abs(e.clientX - startX) > 8) moved = true;
    });
    input.addEventListener("pointerup", (e) => {
      if (startedOnThumb && !moved) {
        orbitContext.session.visualLocks[key] =
          !orbitContext.session.visualLocks[key];
        orbitContext.session.visualSettings[key] = startValue;
        orbitContext.interface.refreshVisual();
      } else if (orbitContext.session.visualLocks[key]) {
        orbitContext.session.visualSettings[key] = startValue;
        orbitContext.interface.refreshVisual();
      }
    });
    input.addEventListener("input", () => {
      if (orbitContext.session.visualLocks[key]) {
        input.value = orbitContext.session.visualSettings[key];
        return;
      }
      orbitContext.session.visualSettings[key] = Number(input.value);
      document.getElementById(input.id + "Value").textContent =
        orbitContext.session.visualSettings[key] + (key === "hue" ? "°" : "%");
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        orbitContext.session.visualLocks[key] =
          !orbitContext.session.visualLocks[key];
        orbitContext.interface.refreshVisual();
      } else if (orbitContext.session.visualLocks[key]) e.preventDefault();
    });
  }

  document.getElementById("visualSync").onclick = () => {
    orbitContext.session.visualSettings.sync =
      !orbitContext.session.visualSettings.sync;
    orbitContext.interface.refreshVisual();
  };

  document.getElementById("visualReset").onclick = () => {
    orbitContext.session.visualSettings = {
      ...orbitContext.session.VISUAL_DEFAULTS,
    };
    orbitContext.interface.refreshVisual();
  };

  document.getElementById("visualSave").onclick = () => {
    const name = prompt(
      "Name this visual preset",
      "Cosmic vision " + (orbitContext.session.savedVisualPresets.length + 1),
    );
    if (!name) return;
    orbitContext.session.savedVisualPresets.push({
      name: name.slice(0, 50),
      settings: { ...orbitContext.session.visualSettings },
    });
    orbitContext.session.savedVisualPresets =
      orbitContext.session.savedVisualPresets.slice(-30);
    try {
      localStorage.setItem(
        "orbit-visual-presets",
        JSON.stringify(orbitContext.session.savedVisualPresets),
      );
    } catch (e) {}
    orbitContext.interface.refreshVisual();
    document.getElementById("visualStatus").textContent = "Saved " + name + ".";
  };

  document.getElementById("visualLoad").onclick = () => {
    const i = Number(document.getElementById("visualPresets").value);
    if (
      !document.getElementById("visualPresets").value ||
      !orbitContext.session.savedVisualPresets[i]
    )
      return;
    orbitContext.session.visualSettings = orbitContext.interface.validateVisual(
      orbitContext.session.savedVisualPresets[i].settings,
    );
    orbitContext.interface.refreshVisual();
  };

  document.getElementById("visualExport").onclick = () => {
    const packageData = {
      format: "orbit-av-workshop",
      version: 1,
      visual: { ...orbitContext.session.visualSettings },
      visualPresets: orbitContext.session.savedVisualPresets,
      sound: {
        settings: { ...orbitContext.audio.soundSettings },
        tracks: orbitContext.audio.validTracks(orbitContext.audio.soundTracks),
        segments: orbitContext.audio.validSegments(
          orbitContext.audio.soundSegments,
        ),
      },
    };
    const blob = new Blob([JSON.stringify(packageData, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "orbit-av-creation.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.getElementById("visualStatus").textContent =
      "Exported linked sound and visual settings.";
  };

  document.getElementById("labToVisual").onclick = () => {
    orbitContext.interface.labOpen(false);
    orbitContext.interface.setIdeationActive(true);
    orbitContext.session.visualSoundPreview = true;
    orbitContext.audio.beatIndex = orbitContext.audio.labTransportBeat;
    if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
      orbitContext.audio.nextBeat =
        orbitContext.audio.context.currentTime + 0.08;
    orbitContext.interface.refreshVisual();
    document.getElementById("visualStatus").textContent =
      "Previewing your Sound Lab composition with the visual effects.";
  };

  orbitContext.interface.refreshVisual();

  document
    .getElementById("ideationToggle")
    .addEventListener("click", () =>
      orbitContext.interface.setIdeationActive(
        !orbitContext.session.ideationActive,
      ),
    );

  document
    .getElementById("ideationClose")
    .addEventListener("click", () =>
      orbitContext.interface.setIdeationActive(false),
    );

  orbitContext.interface.ideationStageInput.addEventListener("input", (e) =>
    orbitContext.interface.setIdeationStage(e.target.value),
  );

  orbitContext.interface.ideationLevelInput.addEventListener("change", (e) => {
    orbitContext.session.ideationLevel = Number(e.target.value);
    orbitContext.interface.setIdeationStage(orbitContext.session.ideationStage);
  });

  document
    .getElementById("ideationPrev")
    .addEventListener("click", () =>
      orbitContext.interface.setIdeationStage(
        orbitContext.session.ideationStage - 1,
      ),
    );

  document
    .getElementById("ideationNext")
    .addEventListener("click", () =>
      orbitContext.interface.setIdeationStage(
        orbitContext.session.ideationStage + 1,
      ),
    );

  document.getElementById("ideationPlay").addEventListener("click", (e) => {
    orbitContext.session.ideationAuto = !orbitContext.session.ideationAuto;
    orbitContext.session.ideationClock = 0;
    e.target.textContent = orbitContext.session.ideationAuto
      ? "Ⅱ Pause evolution"
      : "▶ Auto-evolve";
  });

  document
    .getElementById("ideationMusic")
    .addEventListener("click", async () => {
      await orbitContext.audio.toggleMusic();
      document.getElementById("ideationMusic").textContent = orbitContext.audio
        .musicEnabled
        ? "♫ Mute music"
        : "♫ Enable music";
    });
}
