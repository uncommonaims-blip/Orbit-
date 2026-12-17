import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("labEl", document.getElementById("soundLab"));
  orbitContext.initializeBinding(
    "labMessage",
    document.getElementById("labMessage"),
  );

  orbitContext.initializeBinding("labControls", [
    "lead",
    "bass",
    "drums",
    "space",
    "drive",
    "variation",
  ]);

  document
    .getElementById("soundLabToggle")
    .addEventListener("click", () => orbitContext.interface.labOpen(true));

  document
    .getElementById("labClose")
    .addEventListener("click", () => orbitContext.interface.labOpen(false));

  for (const key of orbitContext.session.labControls) {
    const input = document.getElementById(
      "lab" + key[0].toUpperCase() + key.slice(1),
    );
    input.addEventListener("input", () => {
      orbitContext.audio.soundSettings[key] = Number(input.value);
      document.getElementById(input.id + "Value").textContent =
        input.value + "%";
    });
  }

  for (const key of ["motif", "mood"])
    document
      .getElementById("lab" + key[0].toUpperCase() + key.slice(1))
      .addEventListener("change", (e) => {
        orbitContext.audio.soundSettings[key] = Number(e.target.value);
      });

  document.getElementById("labStage").addEventListener("input", (e) => {
    orbitContext.session.soundLabStage = Number(e.target.value);
    document.getElementById("labStageValue").textContent = e.target.value;
    orbitContext.audio.musicPeak = orbitContext.session.soundLabStage;
    orbitContext.audio.scoreEnergy =
      Math.min(1, Math.pow(orbitContext.session.soundLabStage / 20, 0.72)) *
      orbitContext.audio.soundGain("drive");
  });

  document.getElementById("labListen").addEventListener("click", async () => {
    if (!orbitContext.audio.musicEnabled)
      await orbitContext.audio.toggleMusic();
    else await orbitContext.audio.toggleMusic();
    document.getElementById("labListen").textContent = orbitContext.audio
      .musicEnabled
      ? "Ⅱ Stop listening"
      : "▶ Start listening";
  });

  document.getElementById("labRewind").addEventListener("click", () => {
    orbitContext.audio.beatIndex = 0;
    if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
      orbitContext.audio.nextBeat =
        orbitContext.audio.context.currentTime + 0.1;
    orbitContext.interface.labNotify("Composition restarted from A.");
  });

  document.getElementById("labSection").addEventListener("click", () => {
    const section = (Math.floor(orbitContext.audio.beatIndex / 128) + 1) % 5;
    orbitContext.audio.seekLab(section * 128);
    orbitContext.interface.labNotify(
      "Previewing " + ["A", "B", "A′", "B′", "C"][section] + ".",
    );
  });

  document.getElementById("labSave").addEventListener("click", () => {
    const name =
      document.getElementById("labName").value.trim() ||
      "Orbit sound " + (orbitContext.audio.savedSoundVersions.length + 1);
    const entry = {
      id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 7),
      name: name.slice(0, 60),
      settings: orbitContext.audio.validateSoundSettings(
        orbitContext.audio.soundSettings,
      ),
      clips: orbitContext.audio.validClips(orbitContext.audio.clips),
      tracks: orbitContext.audio.validTracks(orbitContext.audio.soundTracks),
    };
    orbitContext.audio.savedSoundVersions.push(entry);
    if (orbitContext.audio.savedSoundVersions.length > 100)
      orbitContext.audio.savedSoundVersions.shift();
    const ok = orbitContext.audio.persistSoundVersions();
    orbitContext.interface.labListVersions();
    document.getElementById("labVersions").value = entry.id;
    orbitContext.interface.labNotify(
      ok
        ? "Saved " + entry.name + " on this device."
        : "Saved in this session. Browser storage unavailable; export a backup now.",
    );
  });

  document.getElementById("labLoad").addEventListener("click", () => {
    const entry = orbitContext.audio.savedSoundVersions.find(
      (p) => p.id === document.getElementById("labVersions").value,
    );
    if (!entry)
      return orbitContext.interface.labNotify("Select a version first.");
    orbitContext.audio.soundSettings = orbitContext.audio.validateSoundSettings(
      entry.settings,
    );
    orbitContext.audio.clips = orbitContext.audio.validClips(entry.clips);
    orbitContext.audio.soundTracks = orbitContext.audio.validTracks(
      entry.tracks,
      entry.clips,
    );
    orbitContext.audio.soundSegments = orbitContext.audio.validSegments(
      entry.segments,
    );
    orbitContext.audio.clipMode = orbitContext.audio.anyTracks();
    orbitContext.interface.renderClips();
    orbitContext.interface.labRefresh();
    document.getElementById("labName").value = entry.name;
    orbitContext.interface.labNotify("Loaded " + entry.name + ".");
  });

  document.getElementById("labDelete").addEventListener("click", () => {
    const id = document.getElementById("labVersions").value;
    if (!id) return orbitContext.interface.labNotify("Select a version first.");
    orbitContext.audio.savedSoundVersions =
      orbitContext.audio.savedSoundVersions.filter((p) => p.id !== id);
    orbitContext.audio.persistSoundVersions();
    orbitContext.interface.labListVersions();
    orbitContext.interface.labNotify("Version deleted from this browser.");
  });

  document.getElementById("labExport").addEventListener("click", () => {
    const data = {
      format: "orbit-sound-lab",
      version: 1,
      exportedAt: new Date().toISOString(),
      versions: orbitContext.audio.savedSoundVersions,
      active: {
        name: document.getElementById("labName").value.trim() || "Current mix",
        settings: orbitContext.audio.validateSoundSettings(
          orbitContext.audio.soundSettings,
        ),
        tracks: orbitContext.audio.validTracks(orbitContext.audio.soundTracks),
        segments: orbitContext.audio.validSegments(
          orbitContext.audio.soundSegments,
        ),
      },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "orbit-sound-versions.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    orbitContext.interface.labNotify(
      "Exported " +
        orbitContext.audio.savedSoundVersions.length +
        " saved version(s) and the current mix.",
    );
  });

  document
    .getElementById("labImport")
    .addEventListener("click", () =>
      document.getElementById("labFile").click(),
    );

  document.getElementById("labFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024)
        throw Error("File is too large (1 MB maximum).");
      const data = JSON.parse(await file.text());
      if (
        data.format !== "orbit-sound-lab" ||
        data.version !== 1 ||
        !Array.isArray(data.versions)
      )
        throw Error("Not a compatible Orbit Sound Lab file.");
      let added = 0;
      for (const p of data.versions.slice(0, 100)) {
        if (!p || typeof p.name !== "string") continue;
        orbitContext.audio.savedSoundVersions.push({
          id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8),
          name: p.name.slice(0, 60),
          settings: orbitContext.audio.validateSoundSettings(p.settings),
          clips: orbitContext.audio.validClips(p.clips),
        });
        added++;
      }
      if (data.active && data.active.settings) {
        orbitContext.audio.soundSettings =
          orbitContext.audio.validateSoundSettings(data.active.settings);
        orbitContext.audio.clips = orbitContext.audio.validClips(
          data.active.clips,
        );
        orbitContext.audio.soundTracks = orbitContext.audio.validTracks(
          data.active.tracks,
          data.active.clips,
        );
        orbitContext.audio.soundSegments = orbitContext.audio.validSegments(
          data.active.segments,
        );
        orbitContext.audio.clipMode = orbitContext.audio.anyTracks();
        orbitContext.interface.renderClips();
        orbitContext.interface.labRefresh();
      }
      orbitContext.audio.savedSoundVersions =
        orbitContext.audio.savedSoundVersions.slice(-100);
      orbitContext.audio.persistSoundVersions();
      orbitContext.interface.labListVersions();
      orbitContext.interface.labNotify(
        "Imported " + added + " version(s). Current mix is ready to audition.",
      );
    } catch (err) {
      orbitContext.interface.labNotify("Import failed: " + err.message);
    } finally {
      e.target.value = "";
    }
  });

  orbitContext.audio.readSoundVersions();

  orbitContext.interface.labRefresh();

  document
    .getElementById("labSeekPlay")
    .addEventListener("click", () => orbitContext.audio.toggleMusic());

  document.getElementById("labResetTempo").addEventListener("click", () => {
    for (const segment of orbitContext.audio.soundSegments) segment.tempo = 128;
    orbitContext.audio.refreshSegmentControls();
    orbitContext.interface.labNotify(
      "All 40 segments reset to 128 BPM. Distortion settings preserved.",
    );
  });

  for (const [key, id] of [
    ["tempo", "labSegmentTempo"],
    ["distortion", "labSegmentDistortion"],
  ])
    document.getElementById(id).addEventListener("input", (e) => {
      orbitContext.audio.soundSegments[orbitContext.audio.currentLabSegment()][
        key
      ] = Number(e.target.value);
      orbitContext.audio.refreshSegmentControls();
    });

  document.getElementById("padErase").onclick = () => {
    orbitContext.audio.clipChoice = null;
    orbitContext.interface.renderClips();
  };

  document.getElementById("padClear").onclick = () => {
    orbitContext.audio.soundTracks = orbitContext.audio.emptyTracks();
    orbitContext.audio.clipMode = false;
    orbitContext.interface.renderClips();
  };

  document.getElementById("padDemo").onclick = () => {
    orbitContext.audio.soundTracks = orbitContext.audio.validTracks(
      null,
      [
        ["pad", "arp", "bass", "lead", "arp", "bass", "riser", "drums"],
        ["kick", "bass", "drums", "wobble", "bass", "lead", "riser", "drums"],
        ["lead", "arp", "bass", "drums", "lead", "arp", "riser", "drums"],
        ["kick", "wobble", "bass", "drums", "wobble", "lead", "riser", "drums"],
        ["kick", "bass", "arp", "lead", "wobble", "drums", "riser", "lead"],
      ].flat(),
    );
    orbitContext.audio.clipMode = true;
    orbitContext.audio.seekLab(0);
  };

  document.getElementById("soundLabToggle").addEventListener("click", () => {
    orbitContext.audio.labSection =
      Math.floor(orbitContext.audio.beatIndex / 128) % 5;
    orbitContext.interface.renderClips();
    orbitContext.audio.labStageOverride = Number(
      document.getElementById("labStage").value,
    );
  });

  document.getElementById("labClose").addEventListener("click", () => {
    orbitContext.audio.labStageOverride = null;
  });

  document.getElementById("labStage").addEventListener("input", (e) => {
    orbitContext.audio.labStageOverride = Number(e.target.value);
  });

  orbitContext.interface.renderClips();

  orbitContext.interface.musicButton.addEventListener(
    "click",
    orbitContext.audio.toggleMusic,
  );

  orbitContext.services.scope.listen(document,"visibilitychange", () => {
    if (!document.hidden && orbitContext.audio.musicEnabled)
      orbitContext.audio.recoverMusic();
  });

  orbitContext.services.scope.listen(window,"focus", () => {
    if (orbitContext.audio.musicEnabled) orbitContext.audio.recoverMusic();
  });
}
