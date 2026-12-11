import { createScheduling } from "../core/scheduling.js";
// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.audio.surfaceSound = function surfaceSound(kind) {
    try {
      orbitContext.audio.surfaceContext ??= new (window.AudioContext ||
        window.webkitAudioContext)({ latencyHint: "playback" });
      orbitContext.services.audio.track("legacy-surface", orbitContext.audio.surfaceContext);
      orbitContext.audio.surfaceContext.resume();
      if (kind === "engine") {
        if (!orbitContext.audio.engineOsc) {
          orbitContext.audio.engineOsc =
            orbitContext.audio.surfaceContext.createOscillator();
          orbitContext.audio.engineGain =
            orbitContext.audio.surfaceContext.createGain();
          orbitContext.audio.engineOsc.type = "triangle";
          orbitContext.audio.engineOsc.frequency.value = 48;
          orbitContext.audio.engineGain.gain.value = 0;
          orbitContext.audio.engineOsc
            .connect(orbitContext.audio.engineGain)
            .connect(orbitContext.audio.surfaceContext.destination);
          orbitContext.audio.engineOsc.start();
        }
        return;
      }
      if (kind === "shot" || kind === "alienHit" || kind === "drill") {
        const t = orbitContext.audio.surfaceContext.currentTime,
          o = orbitContext.audio.surfaceContext.createOscillator(),
          g = orbitContext.audio.surfaceContext.createGain(),
          hit = kind === "alienHit";
        o.type = hit ? "sawtooth" : "triangle";
        o.frequency.setValueAtTime(
          hit ? 1100 : kind === "shot" ? 1900 : 150,
          t,
        );
        o.frequency.exponentialRampToValueAtTime(
          hit ? 190 : kind === "shot" ? 70 : 90,
          t + 0.32,
        );
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.connect(g).connect(orbitContext.audio.surfaceContext.destination);
        o.start(t);
        o.stop(t + 0.41);
        return;
      }
      if (kind === "alienCall" || kind === "alienChase") {
        const t = orbitContext.audio.surfaceContext.currentTime,
          urgent = kind === "alienChase",
          o = orbitContext.audio.surfaceContext.createOscillator(),
          g = orbitContext.audio.surfaceContext.createGain(),
          l = orbitContext.audio.surfaceContext.createOscillator(),
          lg = orbitContext.audio.surfaceContext.createGain();
        o.type = urgent ? "sawtooth" : "sine";
        o.frequency.setValueAtTime(urgent ? 310 : 520, t);
        o.frequency.exponentialRampToValueAtTime(urgent ? 105 : 240, t + 0.65);
        l.frequency.value = urgent ? 23 : 7;
        lg.gain.value = urgent ? 85 : 45;
        l.connect(lg).connect(o.frequency);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(urgent ? 0.055 : 0.035, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
        o.connect(g).connect(orbitContext.audio.surfaceContext.destination);
        l.start(t);
        o.start(t);
        l.stop(t + 0.76);
        o.stop(t + 0.76);
        return;
      }
      const o = orbitContext.audio.surfaceContext.createOscillator(),
        g = orbitContext.audio.surfaceContext.createGain(),
        t = orbitContext.audio.surfaceContext.currentTime;
      o.type = kind === "crystal" ? "sine" : "triangle";
      o.frequency.setValueAtTime(
        kind === "crystal" ? 880 : kind === "alien" ? 180 : 95,
        t,
      );
      o.frequency.exponentialRampToValueAtTime(
        kind === "crystal" ? 1760 : 45,
        t + 0.16,
      );
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(orbitContext.audio.surfaceContext.destination);
      o.start(t);
      o.stop(t + 0.26);
    } catch {}
  };

  orbitContext.audio.validSegments = function validSegments(source) {
    return orbitContext.audio.defaultSegments().map((d, i) => {
      const v = Array.isArray(source) ? source[i] : null;
      return {
        tempo: Math.max(70, Math.min(200, Math.round(Number(v?.tempo) || 128))),
        distortion: Math.max(
          0,
          Math.min(100, Math.round(Number(v?.distortion) || 0)),
        ),
      };
    });
  };

  orbitContext.audio.currentLabSegment = function currentLabSegment() {
    return Math.min(39, Math.floor((orbitContext.audio.beatIndex % 640) / 16));
  };

  orbitContext.audio.refreshSegmentControls =
    function refreshSegmentControls() {
      const n = orbitContext.audio.currentLabSegment(),
        v = orbitContext.audio.soundSegments[n];
      for (const [key, suffix] of [
        ["tempo", " BPM"],
        ["distortion", "%"],
      ]) {
        const id = key === "tempo" ? "labSegmentTempo" : "labSegmentDistortion";
        document.getElementById(id).value = v[key];
        document.getElementById(id + "Value").textContent = v[key] + suffix;
      }
      document.getElementById("labSegmentInfo").textContent =
        "Editing " +
        ["A", "B", "A′", "B′", "C"][Math.floor(n / 8)] +
        " · Bars " +
        (n * 2 + 1) +
        "–" +
        (n * 2 + 2);
    };

  orbitContext.audio.validTracks = function validTracks(source, legacy) {
    const out = orbitContext.audio.emptyTracks();
    if (source && typeof source === "object" && !Array.isArray(source)) {
      for (const k of orbitContext.audio.clipKeys) {
        if (Array.isArray(source[k]))
          for (let i = 0; i < 40; i++) out[k][i] = source[k][i] === true;
      }
    } else if (Array.isArray(legacy)) {
      for (let i = 0; i < 40; i++) {
        const k = legacy[i];
        if (out[k]) out[k][i] = true;
      }
    }
    return out;
  };

  orbitContext.audio.anyTracks = function anyTracks() {
    return orbitContext.audio.clipKeys.some((k) =>
      orbitContext.audio.soundTracks[k].some(Boolean),
    );
  };

  orbitContext.audio.seekLab = function seekLab(i) {
    orbitContext.audio.beatIndex = Math.max(0, Math.min(639, Math.floor(i)));
    orbitContext.audio.labSection = Math.floor(
      orbitContext.audio.beatIndex / 128,
    );
    if (orbitContext.audio.context && orbitContext.audio.musicEnabled)
      orbitContext.audio.nextBeat =
        orbitContext.audio.context.currentTime + 0.09;
    orbitContext.interface.renderClips();
    orbitContext.audio.refreshSegmentControls();
  };

  orbitContext.audio.validateSoundSettings = function validateSoundSettings(
    source,
  ) {
    const result = { ...orbitContext.audio.SOUND_DEFAULTS };
    if (!source || typeof source !== "object") return result;
    for (const key of [
      "lead",
      "bass",
      "drums",
      "space",
      "drive",
      "variation",
    ]) {
      const value = Number(source[key]);
      if (Number.isFinite(value))
        result[key] = Math.max(
          0,
          Math.min(
            key === "variation" ? 100 : key === "drive" ? 150 : 180,
            Math.round(value),
          ),
        );
    }
    for (const key of ["motif", "mood"]) {
      const v = Number(source[key]);
      if (Number.isInteger(v) && v >= (key === "mood" ? -1 : 0) && v <= 3)
        result[key] = v;
    }
    return result;
  };

  orbitContext.audio.readSoundVersions = function readSoundVersions() {
    try {
      const parsed = JSON.parse(
        localStorage.getItem("orbit-sound-lab-v1") || "[]",
      );
      if (Array.isArray(parsed))
        orbitContext.audio.savedSoundVersions = parsed
          .slice(0, 100)
          .filter((p) => p && typeof p.name === "string")
          .map((p) => ({
            id: String(p.id || Date.now() + Math.random()),
            name: p.name.slice(0, 60),
            settings: orbitContext.audio.validateSoundSettings(p.settings),
            clips: orbitContext.audio.validClips(p.clips),
            tracks: orbitContext.audio.validTracks(p.tracks, p.clips),
            segments: orbitContext.audio.validSegments(p.segments),
            segments: orbitContext.audio.validSegments(p.segments),
          }));
    } catch (e) {
      orbitContext.audio.savedSoundVersions = [];
    }
  };

  orbitContext.audio.persistSoundVersions = function persistSoundVersions() {
    try {
      localStorage.setItem(
        "orbit-sound-lab-v1",
        JSON.stringify(orbitContext.audio.savedSoundVersions),
      );
      return true;
    } catch (e) {
      return false;
    }
  };

  orbitContext.audio.worldState = function worldState() {
    const growth = orbitContext.session.ideationActive
      ? (orbitContext.session.ideationLevel - 1) * 10 +
        orbitContext.session.ideationStage
      : (orbitContext.render.visualStageBase ??
          (Math.min(4, orbitContext.campaign.systemNumber) - 1) * 10) +
        orbitContext.campaign.conquestMilestones;
    return {
      growth,
      chapter: Math.floor(growth / 4),
      mood:
        orbitContext.audio.activeSoundSettings().mood >= 0
          ? orbitContext.audio.activeSoundSettings().mood
          : Math.floor(growth / 4) % 4,
      seed: orbitContext.session.ideationActive
        ? Math.floor(growth / 4) * 17 + orbitContext.campaign.systemNumber * 31
        : (orbitContext.render.visualSeedOverride ??
          Math.floor(growth / 4) * 17 +
            orbitContext.campaign.systemNumber * 31),
    };
  };

  orbitContext.audio.dramaticPhase = function dramaticPhase() {
    const age =
      orbitContext.campaign.elapsed - orbitContext.campaign.dramatic.at;
    return age < 0 || age >= 18
      ? 0
      : age < 3
        ? 1
        : age < 7
          ? 2
          : age < 12
            ? 3
            : 4;
  };

  orbitContext.audio.modeNote = function modeNote(root, degree, mode) {
    const notes = orbitContext.audio.modes[mode % 4],
      oct = Math.floor(degree / 7),
      idx = ((degree % 7) + 7) % 7;
    return root + notes[idx] + oct * 12;
  };

  orbitContext.audio.conquestStage = function conquestStage() {
    return orbitContext.audio.labStageOverride !== null
      ? orbitContext.audio.labStageOverride
      : orbitContext.session.soundLabActive
        ? orbitContext.session.soundLabStage
        : orbitContext.session.ideationActive
          ? (orbitContext.session.ideationLevel - 1) * 10 +
            orbitContext.session.ideationStage
          : Math.max(
              0,
              (orbitContext.render.visualStageBase ??
                (Math.min(4, orbitContext.campaign.systemNumber) - 1) * 10) +
                orbitContext.campaign.conquestMilestones,
            );
  };

  orbitContext.audio.playCapture = function playCapture() {
    if (
      !orbitContext.audio.context ||
      !orbitContext.audio.musicEnabled ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const t = orbitContext.audio.context.currentTime + 0.02;
    const motif = orbitContext.campaign.conquestCount % 4;
    [0, 7, 12, 16].forEach((n, i) =>
      orbitContext.audio.note(
        orbitContext.audio.lastChordRoot + 24 + n + (motif === 3 ? 2 : 0),
        t + i * 0.085,
        0.34,
        "sine",
        0.016,
      ),
    );
  };

  orbitContext.audio.playSupernovaExplosion =
    function playSupernovaExplosion() {
      if (
        !orbitContext.audio.context ||
        !orbitContext.audio.musicEnabled ||
        orbitContext.audio.context.state !== "running" ||
        !orbitContext.audio.master
      )
        return;
      const t = orbitContext.audio.context.currentTime + 0.025,
        duration = 5.8;
      // Momentarily duck the soundtrack so the blast has real impact.
      const base = 0.42;
      orbitContext.audio.master.gain.cancelScheduledValues(t);
      orbitContext.audio.master.gain.setValueAtTime(
        orbitContext.audio.master.gain.value,
        t,
      );
      orbitContext.audio.master.gain.linearRampToValueAtTime(0.14, t + 0.08);
      orbitContext.audio.master.gain.linearRampToValueAtTime(base, t + 4.7);
      const bus = orbitContext.audio.context.createGain(),
        limiter = orbitContext.audio.context.createDynamicsCompressor();
      limiter.threshold.value = -18;
      limiter.knee.value = 12;
      limiter.ratio.value = 10;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.28;
      bus.connect(limiter);
      limiter.connect(orbitContext.audio.context.destination);
      // Broadband detonation: sharp transient followed by rolling, filtered roar.
      const buffer = orbitContext.audio.context.createBuffer(
        1,
        Math.ceil(orbitContext.audio.context.sampleRate * duration),
        orbitContext.audio.context.sampleRate,
      );
      const data = buffer.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        brown = (brown + 0.024 * white) / 1.024;
        data[i] = Math.max(-1, Math.min(1, brown * 3.6 + white * 0.25));
      }
      const roar = orbitContext.audio.context.createBufferSource(),
        lowpass = orbitContext.audio.context.createBiquadFilter(),
        roarGain = orbitContext.audio.context.createGain();
      roar.buffer = buffer;
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(9000, t);
      lowpass.frequency.exponentialRampToValueAtTime(170, t + duration);
      roarGain.gain.setValueAtTime(0.0001, t);
      roarGain.gain.exponentialRampToValueAtTime(0.7, t + 0.025);
      roarGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      roar.connect(lowpass);
      lowpass.connect(roarGain);
      roarGain.connect(bus);
      roar.start(t);
      roar.stop(t + duration);
      // Deep falling shockwave with a second subharmonic pulse.
      for (const [frequency, volume, delay, length] of [
        [112, 0.8, 0, 2.7],
        [49, 0.5, 0.15, 3.9],
        [31, 0.26, 0.48, 4.4],
      ]) {
        const osc = orbitContext.audio.context.createOscillator(),
          gain = orbitContext.audio.context.createGain(),
          start = t + delay;
        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, start);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(18, frequency * 0.32),
          start + length,
        );
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(start);
        osc.stop(start + length + 0.02);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      }
      // Shattering high-frequency fragments that decay into the expanding cloud.
      for (let i = 0; i < 12; i++) {
        const osc = orbitContext.audio.context.createOscillator(),
          g = orbitContext.audio.context.createGain(),
          start = t + 0.1 + i * 0.105,
          length = 0.14 + i * 0.024;
        osc.type = i % 2 ? "triangle" : "sawtooth";
        const freq = 210 + Math.random() * 2300;
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(60, freq * 0.35),
          start + length,
        );
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.032, start + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(g);
        g.connect(bus);
        osc.start(start);
        osc.stop(start + length + 0.01);
        osc.onended = () => {
          osc.disconnect();
          g.disconnect();
        };
      }
      roar.onended = () => {
        roar.disconnect();
        lowpass.disconnect();
        roarGain.disconnect();
        bus.disconnect();
        limiter.disconnect();
      };
    };

  orbitContext.audio.playVictory = function playVictory() {
    if (
      !orbitContext.audio.context ||
      !orbitContext.audio.musicEnabled ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const t = orbitContext.audio.context.currentTime + 0.05;
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) =>
      orbitContext.audio.note(
        orbitContext.audio.lastChordRoot + 12 + n,
        t + i * 0.24,
        2.4,
        "triangle",
        0.032,
        0.12,
      ),
    );
    [0, 7, 12].forEach((n) =>
      orbitContext.audio.note(
        orbitContext.audio.lastChordRoot + n,
        t + 1.7,
        3.2,
        "sine",
        0.035,
        0.35,
      ),
    );
  };

  orbitContext.audio.hz = function hz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  };

  orbitContext.audio.note = function note(m, t, d, type, vol, attack = 0.006) {
    vol *= orbitContext.audio.soundGain("lead");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const o = orbitContext.audio.context.createOscillator(),
      g = orbitContext.audio.context.createGain(),
      end = t + Math.max(0.04, d);
    o.type = type;
    o.frequency.setValueAtTime(orbitContext.audio.hz(m), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, d * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g);
    g.connect(orbitContext.audio.master);
    o.start(t);
    o.stop(end + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  };

  orbitContext.audio.bassPulse = function bassPulse(m, t, d, vol) {
    vol *= orbitContext.audio.soundGain("bass");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const osc = orbitContext.audio.context.createOscillator(),
      sub = orbitContext.audio.context.createOscillator(),
      filter = orbitContext.audio.context.createBiquadFilter(),
      g = orbitContext.audio.context.createGain();
    const end = t + d;
    osc.type = "sawtooth";
    sub.type = "sine";
    osc.frequency.setValueAtTime(orbitContext.audio.hz(m), t);
    sub.frequency.setValueAtTime(orbitContext.audio.hz(m - 12), t);
    filter.type = "lowpass";
    filter.Q.value = 0.75;
    filter.frequency.setValueAtTime(450, t);
    filter.frequency.exponentialRampToValueAtTime(
      110,
      t + Math.min(0.23, d * 0.65),
    );
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    const blend = orbitContext.audio.context.createGain();
    blend.gain.value = 0.65;
    osc.connect(filter);
    filter.connect(g);
    sub.connect(blend);
    blend.connect(g);
    g.connect(orbitContext.audio.master);
    osc.start(t);
    sub.start(t);
    osc.stop(end + 0.01);
    sub.stop(end + 0.01);
    osc.onended = () => {
      osc.disconnect();
      sub.disconnect();
      filter.disconnect();
      blend.disconnect();
      g.disconnect();
    };
  };

  orbitContext.audio.drone = function drone(m, t, d, vol) {
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const filter = orbitContext.audio.context.createBiquadFilter(),
      g = orbitContext.audio.context.createGain(),
      voices = [];
    filter.type = "lowpass";
    filter.frequency.value = 1500;
    filter.Q.value = 0.45;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.8);
    g.gain.setValueAtTime(vol, t + Math.max(0.85, d - 1));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    filter.connect(g);
    g.connect(orbitContext.audio.master);
    for (const [interval, detune, type, level] of [
      [0, -5, "sawtooth", 0.38],
      [0, 5, "sawtooth", 0.38],
      [12, 0, "triangle", 0.24],
      [7, 2, "triangle", 0.18],
    ]) {
      const o = orbitContext.audio.context.createOscillator(),
        v = orbitContext.audio.context.createGain();
      o.type = type;
      o.frequency.value = orbitContext.audio.hz(m + interval);
      o.detune.value = detune;
      v.gain.value = level;
      o.connect(v);
      v.connect(filter);
      o.start(t);
      o.stop(t + d + 0.02);
      voices.push([o, v]);
    }
    voices[0][0].onended = () => {
      voices.forEach(([o, v]) => {
        o.disconnect();
        v.disconnect();
      });
      filter.disconnect();
      g.disconnect();
    };
  };

  orbitContext.audio.createDrums = function createDrums() {
    const rate = orbitContext.audio.context.sampleRate;
    for (const kind of ["kick", "snare", "hat"]) {
      const length = Math.ceil(
        rate * (kind === "kick" ? 0.22 : kind === "snare" ? 0.16 : 0.075),
      );
      const buf = orbitContext.audio.context.createBuffer(1, length, rate),
        d = buf.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < length; i++) {
        const t = i / rate,
          env = Math.exp(
            -t * (kind === "kick" ? 23 : kind === "snare" ? 28 : 70),
          );
        if (kind === "kick") {
          phase += (2 * Math.PI * (45 + 115 * Math.exp(-t * 32))) / rate;
          d[i] = Math.sin(phase) * env * 0.85;
        } else if (kind === "snare")
          d[i] =
            (Math.random() * 2 - 1) * env * 0.6 +
            Math.sin(2 * Math.PI * 175 * t) * env * 0.2;
        else d[i] = (Math.random() * 2 - 1) * env * 0.36;
      }
      orbitContext.audio.drumBuffers[kind] = buf;
    }
  };

  orbitContext.audio.drum = function drum(kind, t, vol) {
    vol *= orbitContext.audio.soundGain("drums");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const src = orbitContext.audio.context.createBufferSource(),
      g = orbitContext.audio.context.createGain();
    src.buffer = orbitContext.audio.drumBuffers[kind];
    g.gain.value = vol;
    src.connect(g);
    g.connect(orbitContext.audio.master);
    src.start(t);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
  };

  orbitContext.audio.cosmicPluck = function cosmicPluck(
    m,
    t,
    d,
    vol,
    brightness = 1,
  ) {
    vol *= orbitContext.audio.soundGain("space");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const o = orbitContext.audio.context.createOscillator(),
      filter = orbitContext.audio.context.createBiquadFilter(),
      g = orbitContext.audio.context.createGain(),
      end = t + d;
    o.type = "sawtooth";
    o.frequency.setValueAtTime(orbitContext.audio.hz(m), t);
    filter.type = "lowpass";
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(1500 + brightness * 1100, t);
    filter.frequency.exponentialRampToValueAtTime(
      180 + brightness * 100,
      t + Math.min(d * 0.8, 0.32),
    );
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(filter);
    filter.connect(g);
    g.connect(orbitContext.audio.master);
    if (orbitContext.audio.spaceBus && brightness > 1) {
      const send = orbitContext.audio.context.createGain();
      send.gain.value = 0.18;
      g.connect(send);
      send.connect(orbitContext.audio.spaceBus);
      o.onended = () => {
        o.disconnect();
        filter.disconnect();
        g.disconnect();
        send.disconnect();
      };
    } else
      o.onended = () => {
        o.disconnect();
        filter.disconnect();
        g.disconnect();
      };
    o.start(t);
    o.stop(end + 0.01);
  };

  orbitContext.audio.wobbleBass = function wobbleBass(m, t, d, vol, rate = 4) {
    vol *= orbitContext.audio.soundGain("bass");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const carrier = orbitContext.audio.context.createOscillator(),
      mod = orbitContext.audio.context.createOscillator(),
      modGain = orbitContext.audio.context.createGain();
    const filter = orbitContext.audio.context.createBiquadFilter(),
      gain = orbitContext.audio.context.createGain(),
      sub = orbitContext.audio.context.createOscillator(),
      subGain = orbitContext.audio.context.createGain(),
      end = t + d;
    carrier.type = "sawtooth";
    carrier.frequency.setValueAtTime(orbitContext.audio.hz(m), t);
    mod.type = "sine";
    mod.frequency.setValueAtTime(rate, t);
    modGain.gain.value = 550;
    filter.type = "lowpass";
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(750, t);
    mod.connect(modGain);
    modGain.connect(filter.frequency);
    sub.type = "sine";
    sub.frequency.setValueAtTime(orbitContext.audio.hz(m - 12), t);
    subGain.gain.value = 0.32;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.018);
    gain.gain.setValueAtTime(vol * 0.85, t + Math.min(0.13, d * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    carrier.connect(filter);
    filter.connect(gain);
    sub.connect(subGain);
    subGain.connect(gain);
    gain.connect(orbitContext.audio.master);
    for (const o of [carrier, mod, sub]) {
      o.start(t);
      o.stop(end + 0.015);
    }
    carrier.onended = () => {
      for (const n of [carrier, mod, sub, modGain, filter, gain, subGain])
        n.disconnect();
    };
  };

  orbitContext.audio.tranceRiser = function tranceRiser(m, t, d, vol) {
    vol *= orbitContext.audio.soundGain("space");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    const o = orbitContext.audio.context.createOscillator(),
      filter = orbitContext.audio.context.createBiquadFilter(),
      g = orbitContext.audio.context.createGain(),
      end = t + d;
    o.type = "sawtooth";
    o.frequency.setValueAtTime(orbitContext.audio.hz(m), t);
    o.frequency.exponentialRampToValueAtTime(
      orbitContext.audio.hz(m + 12),
      end,
    );
    filter.type = "lowpass";
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(3600, end);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + d * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(filter);
    filter.connect(g);
    g.connect(orbitContext.audio.master);
    o.start(t);
    o.stop(end + 0.02);
    o.onended = () => {
      o.disconnect();
      filter.disconnect();
      g.disconnect();
    };
  };

  orbitContext.audio.raveStab = function raveStab(root, t, vol) {
    const intervals = [0, 3, 7, 12];
    intervals.forEach((interval, i) =>
      orbitContext.audio.cosmicPluck(
        root + 12 + interval,
        t + i * 0.008,
        orbitContext.audio.BEAT * 1.45,
        vol * (i === 0 ? 1 : 0.56),
        1.8,
      ),
    );
  };

  orbitContext.audio.psyRoll = function psyRoll(root, t, vol) {
    // Three syncopated 16th notes create a rolling psy bass without constant low-end overlap.
    for (let n = 0; n < 3; n++)
      orbitContext.audio.cosmicPluck(
        root,
        t + orbitContext.audio.BEAT * (0.25 + n * 0.24),
        orbitContext.audio.BEAT * 0.2,
        vol * (n === 2 ? 1.1 : 1),
        0.8,
      );
  };

  orbitContext.audio.spaceShimmer = function spaceShimmer(m, t, d, vol) {
    vol *= orbitContext.audio.soundGain("space");
    if (vol <= 0) return;
    if (
      !orbitContext.audio.context ||
      orbitContext.audio.context.state !== "running"
    )
      return;
    // Two detuned sine partials suggest a vast, weightless electronic environment.
    orbitContext.audio.note(m, t, d, "sine", vol, 0.24);
    orbitContext.audio.note(
      m + 12,
      t + 0.07,
      Math.max(0.2, d - 0.07),
      "sine",
      vol * 0.38,
      0.28,
    );
  };

  orbitContext.audio.scoreState = function scoreState(i) {
    const beat = i % 8,
      bar = Math.floor(i / 8),
      songBar = bar % orbitContext.audio.SONG_BARS;
    const movement = Math.floor(songBar / orbitContext.audio.SECTION_BARS),
      sectionBar = songBar % orbitContext.audio.SECTION_BARS;
    const cycle = Math.floor(bar / orbitContext.audio.SONG_BARS),
      stage = Math.max(
        orbitContext.audio.musicPeak,
        orbitContext.audio.conquestStage(),
      ),
      world = orbitContext.audio.worldState();
    const identity =
      movement === 0 || movement === 2
        ? 0
        : movement === 1 || movement === 3
          ? 1
          : 2;
    const form =
      orbitContext.audio.musicalForms[
        (identity +
          Math.floor(stage / 10) +
          orbitContext.audio.activeSoundSettings().motif) %
          orbitContext.audio.musicalForms.length
      ];
    const route =
      orbitContext.audio.harmonicRoutes[
        (identity +
          Math.floor(stage / 10) +
          orbitContext.audio.activeSoundSettings().motif) %
          orbitContext.audio.harmonicRoutes.length
      ];
    const harmonicDegree = route[Math.floor(sectionBar / 2) % 8],
      root = orbitContext.audio.modeNote(45, harmonicDegree, world.mood);
    const phraseBar = sectionBar % 8,
      question = phraseBar < 4,
      turn = phraseBar % 4;
    const motif =
      identity === 2
        ? orbitContext.audio.musicalForms[
            (2 +
              Math.floor(stage / 10) +
              orbitContext.audio.activeSoundSettings().motif) %
              orbitContext.audio.musicalForms.length
          ][question ? "motif" : "answer"]
        : form[question ? "motif" : "answer"];
    const motifIndex = (beat + turn * 2) % 8,
      original = motif[motifIndex];
    const seed = world.seed + cycle * 71 + identity * 37;
    // Variations happen at the orchestration level; returning themes keep their melodic contour.
    const variation =
      identity === 2 &&
      turn === 2 &&
      orbitContext.audio.hash(seed + motifIndex * 11) >
        1 - orbitContext.audio.activeSoundSettings().variation / 100
        ? 1
        : 0;
    const degree = original === null ? null : original + variation;
    const cadence = sectionBar === 15 && beat >= 6;
    const melodicDegree = cadence ? (beat === 6 ? 1 : 0) : degree;
    const register =
      12 +
      (movement === 2 ? 2 : movement === 3 ? 5 : movement === 4 ? 7 : 0) +
      (stage >= 25 ? 7 : 0);
    return {
      beat,
      bar,
      sentence: cycle * 5 + movement,
      stage,
      world,
      root,
      degree: melodicDegree,
      register,
      question,
      turn,
      seed,
      phase: phraseBar,
      sectionBar,
      movement,
      identity,
      cycle,
    };
  };

  orbitContext.audio.playClip = function playClip(kind, step, t, root, mode) {
    const beat = step % 8,
      bar = Math.floor(step / 8);
    if (kind === "kick" && beat % 2 === 0)
      orbitContext.audio.drum("kick", t, 0.14);
    if (kind === "bass" && beat % 2 === 1)
      orbitContext.audio.bassPulse(
        root - 12,
        t,
        orbitContext.audio.BEAT * 0.8,
        0.075,
      );
    if (kind === "arp")
      orbitContext.audio.cosmicPluck(
        orbitContext.audio.modeNote(
          root + 24,
          [0, 2, 4, 5, 4, 2, 1, 4][(beat + bar * 2) % 8],
          mode,
        ),
        t,
        orbitContext.audio.BEAT * 0.8,
        0.04,
        1.5,
      );
    if (kind === "lead")
      orbitContext.audio.note(
        orbitContext.audio.modeNote(
          root + 24,
          [0, 2, 4, 5, 7, 5, 4, 2, 0, 1, 4, 5, 7, 5, 2, 0][step % 16],
          mode,
        ),
        t,
        orbitContext.audio.BEAT * 1.1,
        "sawtooth",
        0.036,
      );
    if (kind === "wobble") {
      if (beat % 4 === 0)
        orbitContext.audio.wobbleBass(
          root - 12,
          t,
          orbitContext.audio.BEAT * 2.8,
          0.08,
          beat === 0 ? 3 : 7,
        );
      if (beat === 4) orbitContext.audio.drum("snare", t, 0.09);
    }
    if (kind === "drums") {
      if (beat % 2 === 0) orbitContext.audio.drum("kick", t, 0.13);
      if (beat === 2 || beat === 6) orbitContext.audio.drum("snare", t, 0.07);
      if (beat % 2 === 1) orbitContext.audio.drum("hat", t, 0.025);
    }
    if (kind === "pad" && beat === 0)
      orbitContext.audio.spaceShimmer(
        orbitContext.audio.modeNote(root + 12, 4, mode),
        t,
        orbitContext.audio.BEAT * 7,
        0.028,
      );
    if (kind === "riser") {
      if (bar === 0 && beat === 0)
        orbitContext.audio.tranceRiser(
          root + 12,
          t,
          orbitContext.audio.BEAT * 14,
          0.027,
        );
      if (bar === 1 && beat % 2 === 0)
        orbitContext.audio.drum("snare", t, 0.045);
    }
  };

  orbitContext.audio.inferredGameClips = function inferredGameClips(
    movement,
    slot,
    level,
  ) {
    const baseSlot = slot % 8;
    if (movement === 0)
      return orbitContext.audio.clipKeys.filter((k) =>
        orbitContext.audio.GAME_SOURCE_SLOTS[k].includes(baseSlot),
      );
    const base = orbitContext.audio.clipKeys.filter((k) =>
      orbitContext.audio.GAME_SOURCE_SLOTS[k].includes(baseSlot),
    );
    const kinds = new Set(base);
    const energy = Math.max(0, Math.min(10, level));
    if (movement === 1) {
      // B: darker, bass-forward, rhythmically restrained opening
      if (baseSlot < 2) {
        kinds.delete("lead");
        kinds.delete("drums");
        kinds.delete("kick");
      }
      if (baseSlot >= 3 && energy >= 3) kinds.add("wobble");
      if (baseSlot === 7 && energy >= 6) kinds.add("riser");
      if (baseSlot === 6) kinds.delete("riser");
    } else if (movement === 2) {
      // A': recognizable melodic return, brighter counterpoint
      if (baseSlot >= 2 && energy >= 2) kinds.add("lead");
      if (baseSlot >= 4 && energy >= 4) kinds.add("drums");
      if (baseSlot === 6 && energy >= 5) kinds.add("riser");
      if (baseSlot < 4) kinds.delete("wobble");
    } else if (movement === 3) {
      // B': heavier psy-trance syncopation and breaks
      if (baseSlot >= 2 && energy >= 2) kinds.add("kick");
      if (baseSlot >= 3 && energy >= 3) kinds.add("wobble");
      if (baseSlot >= 4 && energy >= 5) kinds.add("drums");
      if (baseSlot === 6) kinds.delete("riser");
      if (baseSlot === 7 && energy >= 6) kinds.add("riser");
    } else {
      // C: final thematic resolution, full-energy finale
      if (energy >= 2 && baseSlot >= 2) kinds.add("lead");
      if (energy >= 3 && baseSlot >= 3) kinds.add("kick");
      if (energy >= 4 && baseSlot >= 4) kinds.add("drums");
      if (energy >= 6 && baseSlot >= 5) kinds.add("wobble");
      if (baseSlot === 7) kinds.add("riser");
    }
    // Intentional breathing room prevents an ever-thickening wall of sound.
    if (movement > 0 && baseSlot === 0) {
      kinds.delete("drums");
      kinds.delete("kick");
      kinds.delete("wobble");
    }
    return [...kinds];
  };

  orbitContext.audio.queueMusicAchievement = function queueMusicAchievement(
    kind,
    points,
  ) {
    if (
      kind !== "rival-conquest" ||
      orbitContext.session.soundLabActive ||
      orbitContext.session.ideationActive
    )
      return;
    orbitContext.audio.queuedMusicPoints += Math.max(0, points);
  };

  orbitContext.audio.resetMusicProgression = function resetMusicProgression() {
    orbitContext.audio.earnedMusicPoints = 0;
    orbitContext.audio.activeMusicPoints = 0;
    orbitContext.audio.queuedMusicPoints = 0;
    orbitContext.audio.gameMusicBeat = 0;
    orbitContext.audio.gameMusicSection = 0;
    orbitContext.audio.scoreClock = 0;
    orbitContext.audio.scoreLast = 0;
    orbitContext.audio.scoreTarget = -1;
    orbitContext.audio.scoreFadeEnd = 0;
    for (const d of orbitContext.audio.scoreDecks) {
      d.gain.gain.cancelScheduledValues(orbitContext.audio.context.currentTime);
      d.gain.gain.value = 0;
      if (d.el.readyState) d.el.currentTime = 0;
    }
  };

  orbitContext.audio.initScoreDecks = function initScoreDecks() {
    if (orbitContext.audio.scoreDecks.length) return;
    orbitContext.audio.scoreDecks = orbitContext.audio.scoreFiles.map(
      (name) => {
        const el = new Audio("assets/music/" + name + ".mp3");
        orbitContext.services.audio.track("strategic", el, "media");
        el.loop = true;
        el.preload = "none";
        const source = orbitContext.audio.context.createMediaElementSource(el),
          gain = orbitContext.audio.context.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(orbitContext.audio.context.destination);
        return {
          el,
          gain,
          pending: false,
          retryAt: 0,
          started: false,
          positioned: false,
        };
      },
    );
  };

  orbitContext.audio.startScoreDeck = function startScoreDeck(d, now) {
    if (d.pending || now < d.retryAt || !d.el.paused) return;
    d.pending = true;
    d.el.preload = "auto";
    d.el
      .play()
      .then(() => {
        d.started = true;
        d.pending = false;
      })
      .catch(() => {
        d.pending = false;
        d.retryAt = orbitContext.audio.context.currentTime + 2;
      });
  };

  orbitContext.audio.updateScoreDecks = function updateScoreDecks(stage) {
    if (!orbitContext.audio.scoreDecks.length) return false;
    const now = orbitContext.audio.context.currentTime,
      preview =
        stage < 0 ||
        orbitContext.session.soundLabActive ||
        orbitContext.session.visualSoundPreview ||
        orbitContext.session.ideationActive;
    if (!preview && orbitContext.audio.scoreLast)
      orbitContext.audio.scoreClock += Math.max(
        0,
        now - orbitContext.audio.scoreLast,
      );
    orbitContext.audio.scoreLast = now;
    if (preview) {
      for (const d of orbitContext.audio.scoreDecks) {
        d.gain.gain.cancelScheduledValues(now);
        d.gain.gain.setValueAtTime(0, now);
        d.el.pause();
        d.positioned = false;
      }
      orbitContext.audio.scoreTarget = -1;
      orbitContext.audio.scoreFadeEnd = 0;
      return false;
    }
    const target = Math.max(
        0,
        Math.min(orbitContext.audio.scoreFiles.length - 1, stage),
      ),
      incoming = orbitContext.audio.scoreDecks[target];
    if (now < orbitContext.audio.scoreFadeEnd) {
      return true;
    }
    for (let j = 0; j < orbitContext.audio.scoreDecks.length; j++) {
      if (j !== orbitContext.audio.scoreTarget && j !== target) {
        const d = orbitContext.audio.scoreDecks[j];
        d.el.pause();
        d.positioned = false;
      }
    }
    if (orbitContext.audio.scoreTarget >= 0)
      orbitContext.audio.startScoreDeck(
        orbitContext.audio.scoreDecks[orbitContext.audio.scoreTarget],
        now,
      );
    orbitContext.audio.startScoreDeck(incoming, now);
    if (
      target !== orbitContext.audio.scoreTarget &&
      incoming.started &&
      !incoming.el.paused &&
      incoming.el.readyState >= 2 &&
      !incoming.el.seeking
    ) {
      incoming.positioned = true;
      const first = orbitContext.audio.scoreTarget < 0;
      orbitContext.audio.scoreTarget = target;
      orbitContext.audio.scoreFadeEnd = now + 0.15;
      for (let j = 0; j < orbitContext.audio.scoreDecks.length; j++) {
        if (j !== target) {
          orbitContext.audio.scoreDecks[j].el.pause();
          orbitContext.audio.scoreDecks[j].gain.gain.cancelScheduledValues(now);
          orbitContext.audio.scoreDecks[j].gain.gain.setValueAtTime(0, now);
        }
      }
      for (let j = 0; j < orbitContext.audio.scoreDecks.length; j++) {
        const g = orbitContext.audio.scoreDecks[j].gain.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(
          j === target ? 0.32 : 0,
          orbitContext.audio.scoreFadeEnd,
        );
      }
    }
    return orbitContext.audio.scoreTarget >= 0;
  };

  orbitContext.audio.trackScoreOwnership = function trackScoreOwnership() {
    for (const p of orbitContext.campaign.planets) {
      const before = orbitContext.audio.scoreOwners.get(p.id);
      if (before === "enemy" && p.owner === "player")
        orbitContext.audio.scoreMerit = orbitContext.audio.scoreMerit + 1;
      else if (before === "player" && p.owner !== "player")
        orbitContext.audio.scoreMerit = Math.max(
          0,
          orbitContext.audio.scoreMerit - 1,
        );
      orbitContext.audio.scoreOwners.set(p.id, p.owner);
    }
    orbitContext.audio.activeMusicPoints =
      Math.min(4, orbitContext.audio.scoreMerit) * 8;
  };

  orbitContext.audio.scheduleGameComposition = function scheduleGameComposition(
    i,
    t,
  ) {
    orbitContext.audio.trackScoreOwnership();
    const desired =
      window.orbitSurfaceMusic === "liberation" ||
      (typeof orbitContext.terrestrial.rover !== "undefined" &&
        orbitContext.terrestrial.rover?.liberationMission &&
        orbitContext.terrestrial.surfacePlanet)
        ? 5
        : Math.min(4, orbitContext.audio.scoreMerit);
    orbitContext.audio.updateScoreDecks(desired);
    const label = document.getElementById("scoreStatus");
    if (label)
      label.textContent =
        "♫ " +
        (orbitContext.audio.scoreTarget < 0
          ? "Loading"
          : orbitContext.audio.scoreFiles[orbitContext.audio.scoreTarget].split(
              "-",
            )[1]) +
        " · " +
        (desired + 1) +
        "/" +
        orbitContext.audio.scoreFiles.length +
        (orbitContext.audio.scoreTarget !== desired
          ? " → " + orbitContext.audio.scoreFiles[desired].split("-")[1]
          : "");
    orbitContext.audio.musicStage = orbitContext.audio.activeMusicPoints;
    orbitContext.audio.musicPeak = Math.max(
      orbitContext.audio.musicPeak,
      orbitContext.audio.musicStage,
    );
    orbitContext.audio.gameMusicBeat++;
  };

  orbitContext.audio.scheduleBeat = function scheduleBeat(i, t) {
    if (
      orbitContext.session.soundLabActive ||
      orbitContext.session.visualSoundPreview
    ) {
      orbitContext.audio.updateScoreDecks(-1);
      const slot = Math.floor((Math.floor(i / 8) % 80) / 2),
        section = Math.floor(slot / 8),
        mode =
          orbitContext.audio.soundSettings.mood < 0
            ? section % 4
            : orbitContext.audio.soundSettings.mood;
      for (const kind of orbitContext.audio.clipKeys) {
        if (orbitContext.audio.soundTracks[kind][slot])
          orbitContext.audio.playClip(
            kind,
            i % 16,
            t,
            [45, 41, 48, 43, 45][section],
            mode,
          );
      }
      if (i % 2 === 0 && orbitContext.session.soundLabActive)
        orbitContext.interface.updateSongPlayhead(i);
      return;
    }
    orbitContext.audio.scheduleGameComposition(i, t);
    return;
    if (i % 8 === 0) {
      orbitContext.audio.musicPeak = Math.max(
        orbitContext.audio.musicPeak,
        orbitContext.audio.conquestStage(),
      );
      orbitContext.audio.musicStage = orbitContext.audio.musicPeak;
    }
    const targetEnergy =
      Math.min(
        1,
        Math.pow(Math.max(0, orbitContext.audio.conquestStage()) / 20, 0.72),
      ) * orbitContext.audio.soundGain("drive");
    orbitContext.audio.scoreEnergy +=
      (targetEnergy - orbitContext.audio.scoreEnergy) * 0.18;
    const m = orbitContext.audio.scoreState(i),
      {
        beat,
        bar,
        stage,
        world,
        root,
        degree,
        register,
        question,
        turn,
        seed,
        phase,
        sectionBar,
        movement,
        identity,
      } = m;
    const arc = orbitContext.audio.dramaticPhase(),
      peak = arc === 3,
      anticipation = arc === 2;
    const resolution = arc === 4,
      quiet = arc === 1 && stage < 3; // Keep the musical engine driving through conquest events.
    // A long-form energy arc: 8-bar cycles, deliberate breakdowns and emphatic arrivals.
    const intensity = orbitContext.audio.scoreEnergy;
    const rise = sectionBar >= 8 && sectionBar <= 13,
      preDrop = sectionBar === 14,
      arrival = sectionBar === 15 && beat >= 6;
    const drop = sectionBar === 0 && bar >= 16 && intensity > 0.2;
    const kinetic = stage >= 3 && intensity > 0.08;
    const breath =
      (preDrop && beat >= 6) || (sectionBar === 15 && beat >= 4 && beat < 6);
    const drive = kinetic && !breath && !quiet;
    const driveVol =
      (0.09 + 0.065 * intensity) *
      (movement === 4 ? 1.12 : 1) *
      orbitContext.audio.soundGain("drive");
    const build = phase === 3 || phase === 6;
    const cadence = phase === 7;
    const rootBass = root - 12,
      leadRoot = 45 + register;
    orbitContext.audio.lastChordRoot = root;
    // Three-part musical sentence: presentation, answer, and cadence.
    // Rhythmic breathing is intentional; no probabilistic removal of the melody.
    const leadPresent =
      degree !== null && !quiet && !breath && (stage >= 2 || beat % 2 === 0);
    const isAccent = beat === 0 || beat === 4 || (cadence && beat >= 6);
    const melodicType = ["triangle", "sine", "triangle", "sawtooth"][
      world.mood
    ];
    if (leadPresent) {
      const pitch = orbitContext.audio.modeNote(
        leadRoot,
        degree + Math.floor(phase / 4) * 0,
        world.mood,
      );
      const duration =
        beat === 0 || beat === 4
          ? orbitContext.audio.BEAT * 1.65
          : orbitContext.audio.BEAT * (cadence ? 1.6 : 0.88);
      orbitContext.audio.note(
        pitch,
        t,
        duration,
        melodicType,
        (peak ? 0.026 : 0.019) * (1 + intensity * 0.28),
        melodicType === "sawtooth" ? 0.018 : 0.012,
      );
    }
    // Countermelody answers the lead in the gaps, instead of doubling every note.
    if (
      stage >= 7 &&
      !quiet &&
      !anticipation &&
      degree === null &&
      beat % 2 === 1
    ) {
      const answerDegree =
        orbitContext.audio.musicalForms[
          (Math.floor(stage / 10) + m.sentence) % 4
        ].answer[(beat + 2) % 8];
      if (answerDegree !== null)
        orbitContext.audio.note(
          orbitContext.audio.modeNote(57, answerDegree, world.mood),
          t,
          orbitContext.audio.BEAT * 1.25,
          "sine",
          0.011,
          0.035,
        );
    }
    // Functional bass movement: roots, fifths, and occasional syncopated approach notes.
    const groove =
      stage < 3 ? [0, 4] : stage < 8 ? [0, 3, 4, 7] : [0, 2, 3, 4, 6, 7];
    const bassOn =
      !quiet && !breath && (groove.includes(beat) || (peak && beat === 5));
    if (bassOn) {
      const approach =
        beat === 7 && phase !== 7 ? -1 : beat === 3 || beat === 6 ? 7 : 0;
      orbitContext.audio.bassPulse(
        rootBass + approach,
        t,
        orbitContext.audio.BEAT * (beat === 0 ? 1.7 : 0.92),
        (peak ? 0.062 : 0.047) * (1 + intensity * 0.27),
      );
    }
    if (stage < 3 && beat === 0)
      orbitContext.audio.note(
        root,
        t,
        orbitContext.audio.BEAT * 3,
        "triangle",
        0.025,
      );
    // Chord changes align to harmonic sentences and never blanket the melody.
    if (beat === 0) {
      const third = orbitContext.audio.modeNote(root, 2, world.mood),
        fifth = orbitContext.audio.modeNote(root, 4, world.mood);
      const voicing = [root + 12, third + 12, fifth + 12];
      voicing.forEach((pitch, j) =>
        orbitContext.audio.note(
          pitch,
          t,
          orbitContext.audio.BEAT * (quiet ? 7 : 3.3),
          "sine",
          0.0065,
          0.12 + j * 0.035,
        ),
      );
    }
    if (stage >= 2 && beat === 0 && bar % 2 === 0)
      orbitContext.audio.drone(
        root - 12,
        t,
        orbitContext.audio.BEAT * 15.2,
        0.021,
      );
    // Percussion grows in sophistication by varying accents and phrase structure.
    if (stage >= 1 && !quiet) {
      if (!breath) {
        if (drive) {
          if (
            beat % 2 === 0 &&
            !(stage >= 11 && sectionBar === 4 && beat === 2)
          )
            orbitContext.audio.drum("kick", t, driveVol);
        } else if (beat === 0 || beat === 4 || (stage >= 14 && beat === 6))
          orbitContext.audio.drum("kick", t, peak ? 0.12 : 0.095);
        if (stage >= 2 && (beat === 2 || beat === 6))
          orbitContext.audio.drum(
            "snare",
            t,
            (peak ? 0.075 : 0.055) * (1 + intensity * 0.35),
          );
        if (stage >= 3 && (beat % 2 === 1 || (stage >= 9 && beat % 2 === 0)))
          orbitContext.audio.drum("hat", t, 0.018 + 0.016 * intensity);
        if (stage >= 6 && build && beat === 7)
          orbitContext.audio.drum(
            "snare",
            t + orbitContext.audio.BEAT * 0.5,
            0.025,
          );
        // Controlled 16th-note percussion fills, reserved for phrase boundaries.
        if (
          rise &&
          stage >= 7 &&
          sectionBar === 13 &&
          beat >= 4 &&
          beat % 2 === 0
        )
          orbitContext.audio.drum(
            "hat",
            t + orbitContext.audio.BEAT * 0.5,
            0.02,
          );
      } else if (preDrop && beat === 0)
        orbitContext.audio.drum("kick", t, 0.085);
    }
    // Rhythmic propulsion: offbeat low pulse interlocks with the kick, never competes with lead.
    if (drive && beat % 2 === 1 && stage >= 5)
      orbitContext.audio.bassPulse(
        rootBass + (beat === 7 ? -1 : 7),
        t + orbitContext.audio.BEAT * 0.48,
        orbitContext.audio.BEAT * 0.42,
        0.022 + 0.019 * intensity,
      );
    // Build tension using rising ostinato; thin it out just before the arrival.
    if (rise && !breath && stage >= 5 && beat % 2 === 1) {
      const riseDegree = (beat + sectionBar - 8) % 7;
      orbitContext.audio.note(
        orbitContext.audio.modeNote(root + 24, riseDegree, world.mood),
        t,
        orbitContext.audio.BEAT * 0.44,
        "triangle",
        0.006 + 0.006 * intensity,
        0.016,
      );
    }
    if (drop && beat === 0) {
      orbitContext.audio.drum("kick", t, 0.16);
      orbitContext.audio.drum("snare", t, 0.07);
      orbitContext.audio.bassPulse(
        rootBass,
        t,
        orbitContext.audio.BEAT * 3,
        0.085,
      );
      orbitContext.audio.note(
        root + 24,
        t,
        orbitContext.audio.BEAT * 3,
        "triangle",
        0.032,
        0.08,
      );
      orbitContext.audio.scoreImpact = orbitContext.campaign.elapsed;
    }
    if (arrival) {
      orbitContext.audio.drum("snare", t, 0.08);
      if (beat === 7) {
        orbitContext.audio.drum(
          "kick",
          t + orbitContext.audio.BEAT * 0.5,
          0.13,
        );
        orbitContext.audio.scoreImpact = orbitContext.campaign.elapsed;
      }
    }

    // Each new evolutionary tier adds a distinctive musical voice, rather than merely volume.
    // The ostinato is chord-aware and only occupies the rhythmic spaces between lead accents.
    if (stage >= 4 && !breath && !quiet && beat % 2 === 1) {
      const pulseDegree = [0, 4, 2, 4][(beat >> 1) % 4];
      orbitContext.audio.note(
        orbitContext.audio.modeNote(root + 19, pulseDegree, world.mood),
        t + orbitContext.audio.BEAT * 0.18,
        orbitContext.audio.BEAT * 0.56,
        "triangle",
        0.009 + 0.008 * intensity,
        0.01,
      );
    }
    // A soaring secondary line enters at the first major ascent; sparse sustained notes
    // preserve the original melody and give the listener a larger emotional horizon.
    if (
      stage >= 8 &&
      !breath &&
      !quiet &&
      (beat === 0 || beat === 4) &&
      sectionBar >= 2
    ) {
      const soaringDegree = sectionBar >= 5 ? 5 : 4;
      orbitContext.audio.note(
        orbitContext.audio.modeNote(root + 24, soaringDegree, world.mood),
        t,
        orbitContext.audio.BEAT * (beat === 0 ? 3.7 : 2.8),
        "sine",
        0.013 + 0.015 * intensity,
        0.16,
      );
    }
    // Higher stages introduce interlocking rhythmic phrases and syncopated percussion.
    if (stage >= 12 && drive && rise && beat % 2 === 0) {
      orbitContext.audio.drum(
        "hat",
        t + orbitContext.audio.BEAT * 0.5,
        0.015 + 0.009 * intensity,
      );
      if (beat === 4 || beat === 6)
        orbitContext.audio.drum(
          "snare",
          t + orbitContext.audio.BEAT * 0.75,
          0.017,
        );
    }
    // Short, distinct downbeat accents reinforce the sense of a new level.
    if (peak && beat === 0 && stage >= 4) {
      orbitContext.audio.drum("kick", t, 0.12);
      orbitContext.audio.note(
        root + 12,
        t,
        orbitContext.audio.BEAT * 2,
        "triangle",
        0.024,
        0.04,
      );
    }
    // Space-rave evolution: distinct psytrance and dubstep phrases, not constant layering.
    const psy = stage >= 4,
      deep = stage >= 7,
      heavy = stage >= 11;
    const dubstepBar =
      heavy &&
      (movement === 1 || movement === 3) &&
      (sectionBar === 4 || sectionBar === 5 || sectionBar === 12); // Half-time bass passage creates contrast.
    if (psy && !breath && !quiet) {
      // Gated 16th-note psytrance arpeggio with controlled rests.
      if (beat % 2 === 1 || (stage >= 9 && rise && beat % 2 === 0)) {
        const pattern = [0, 4, 2, 5, 4, 2, 1, 4];
        const degree = pattern[(beat + bar) % 8];
        orbitContext.audio.cosmicPluck(
          orbitContext.audio.modeNote(root + 24, degree, world.mood),
          t + orbitContext.audio.BEAT * 0.22,
          orbitContext.audio.BEAT * 0.46,
          0.012 + 0.012 * intensity,
          intensity,
        );
      }
    }
    if (deep && !breath && !quiet) {
      // The rolling psy bass answers the four-on-the-floor kick on the offbeats.
      if (beat % 2 === 1 && !dubstepBar) {
        if (stage >= 10 && beat % 2 === 1 && sectionBar !== 7)
          orbitContext.audio.psyRoll(rootBass + 12, t, 0.01 + 0.01 * intensity);
        else
          orbitContext.audio.cosmicPluck(
            rootBass + 12,
            t + orbitContext.audio.BEAT * 0.08,
            orbitContext.audio.BEAT * 0.58,
            0.018 + 0.018 * intensity,
            1.4,
          );
      }
      // Distant, spacious harmonic signal at phrase openings.
      if (beat === 0 && sectionBar === 2)
        orbitContext.audio.spaceShimmer(
          orbitContext.audio.modeNote(root + 24, 4, world.mood),
          t,
          orbitContext.audio.BEAT * 6,
          0.012 + 0.006 * intensity,
        );
    }
    if (heavy && !quiet && dubstepBar) {
      // Half-time dubstep: fewer kicks, larger snare and rhythmic filter-modulated bass.
      if (beat === 0 || beat === 4)
        orbitContext.audio.wobbleBass(
          rootBass,
          t,
          orbitContext.audio.BEAT * 1.8,
          0.058 + 0.04 * intensity,
          beat === 0 ? 2 : 7,
        );
      if (beat === 4) orbitContext.audio.drum("snare", t, 0.09);
      if (beat === 6)
        orbitContext.audio.wobbleBass(
          rootBass + 7,
          t,
          orbitContext.audio.BEAT * 1.5,
          0.042 + 0.03 * intensity,
          8,
        );
    }
    if (stage >= 15 && !quiet && sectionBar === 0 && beat === 0) {
      // Euphoric arrival: a spacious harmonic bloom, not a wall of noise.
      orbitContext.audio.spaceShimmer(
        orbitContext.audio.modeNote(root + 24, 4, world.mood),
        t,
        orbitContext.audio.BEAT * 7,
        0.021 + 0.01 * intensity,
      );
      orbitContext.audio.scoreImpact = orbitContext.campaign.elapsed;
    }
    // Psytrance-to-rave architecture: dramatic pre-drop vacuum, risers, and a huge return.
    // These events are phrase-locked so the climax feels earned rather than random.
    if (stage >= 6 && !quiet && sectionBar === 14 && beat === 0)
      orbitContext.audio.tranceRiser(
        root + 12,
        t,
        orbitContext.audio.BEAT * 5.7,
        0.009 + 0.014 * intensity,
      );
    if (stage >= 9 && !quiet && sectionBar === 15 && beat === 6) {
      orbitContext.audio.tranceRiser(
        root + 19,
        t,
        orbitContext.audio.BEAT * 1.6,
        0.014 + 0.016 * intensity,
      );
      if (stage >= 15)
        orbitContext.audio.drum(
          "snare",
          t + orbitContext.audio.BEAT * 0.5,
          0.05,
        );
    }
    if (stage >= 7 && !quiet && sectionBar === 0 && beat === 0 && bar >= 8) {
      orbitContext.audio.raveStab(root, t, 0.021 + 0.013 * intensity);
      orbitContext.audio.spaceShimmer(
        root + 24,
        t,
        orbitContext.audio.BEAT * 6,
        0.017 + 0.012 * intensity,
      );
    }
    if (stage >= 13 && !quiet && sectionBar === 6 && beat === 0)
      orbitContext.audio.raveStab(root, t, 0.015 + 0.011 * intensity);
    // Higher evolution introduces rhythmic call-and-response between bass and lead.
    if (stage >= 18 && !quiet && dubstepBar && beat === 2) {
      orbitContext.audio.wobbleBass(
        rootBass + 5,
        t,
        orbitContext.audio.BEAT * 1.1,
        0.045 + 0.025 * intensity,
        11,
      );
    }
    if (stage >= 24 && !quiet && sectionBar === 11 && beat === 0) {
      // A euphoric octave leap opens the harmonic landscape before the next build.
      orbitContext.audio.spaceShimmer(
        orbitContext.audio.modeNote(root + 36, 4, world.mood),
        t,
        orbitContext.audio.BEAT * 7,
        0.022 + 0.011 * intensity,
      );
    }
    // Movement C is the earned culmination of the full 80-bar song form.
    // Preserve A/B themes by saving the densest euphoric counterline for C.
    if (movement === 4 && stage >= 8 && !quiet && !breath) {
      if (beat === 0 && sectionBar % 4 === 0)
        orbitContext.audio.spaceShimmer(
          orbitContext.audio.modeNote(root + 36, 4, world.mood),
          t,
          orbitContext.audio.BEAT * 7,
          0.024 + 0.014 * intensity,
        );
      if (stage >= 12 && beat === 3 && sectionBar >= 8)
        orbitContext.audio.raveStab(root, t, 0.015 + 0.009 * intensity);
      if (stage >= 16 && beat === 7 && rise)
        orbitContext.audio.cosmicPluck(
          orbitContext.audio.modeNote(root + 31, 5, world.mood),
          t,
          orbitContext.audio.BEAT * 0.75,
          0.019 + 0.009 * intensity,
          1.7,
        );
    }
    // At major arrivals, the familiar motif is harmonized, not replaced by noise.
    if (peak && degree !== null && isAccent) {
      const harmonyDegree = degree + 2;
      orbitContext.audio.note(
        orbitContext.audio.modeNote(leadRoot - 12, harmonyDegree, world.mood),
        t,
        orbitContext.audio.BEAT * 1.4,
        "triangle",
        0.012,
        0.05,
      );
    }
    // Suspended anticipations and gentle decompression between climaxes.
    if (anticipation && beat === 0)
      orbitContext.audio.note(
        orbitContext.audio.modeNote(root, 4, world.mood),
        t,
        orbitContext.audio.BEAT * 4,
        "sine",
        0.018,
        0.16,
      );
    if (resolution && beat === 0)
      orbitContext.audio.note(
        root - 12,
        t,
        orbitContext.audio.BEAT * 6,
        "sine",
        0.029,
        0.18,
      );
  };

  orbitContext.audio.applySegmentDistortion = function applySegmentDistortion(
    amount,
    when,
  ) {
    if (
      !orbitContext.audio.context ||
      !orbitContext.audio.distortionWet ||
      !orbitContext.audio.distortionDry
    )
      return;
    const wet = Math.min(0.65, (Math.max(0, amount) / 100) * 0.65),
      t = Math.max(orbitContext.audio.context.currentTime, when);
    orbitContext.audio.distortionWet.gain.setTargetAtTime(wet, t, 0.04);
    orbitContext.audio.distortionDry.gain.setTargetAtTime(
      1 - wet * 0.65,
      t,
      0.04,
    );
  };

  orbitContext.audio.safeScheduleMusic = function safeScheduleMusic() {
    try {
      orbitContext.audio.scheduleMusic();
    } catch (err) {
      console.warn("Orbit soundtrack error", err);
    }
  };

  orbitContext.audio.scheduleMusic = function scheduleMusic() {
    if (!orbitContext.audio.musicEnabled || !orbitContext.audio.context) return;
    if (orbitContext.audio.context.state !== "running") {
      orbitContext.audio.recoverMusic();
      return;
    }
    // A throttled background tab must never attempt to synthesize thousands of overdue beats.
    if (
      orbitContext.audio.nextBeat <
      orbitContext.audio.context.currentTime - 0.12
    )
      orbitContext.audio.nextBeat =
        orbitContext.audio.context.currentTime + 0.035;
    let count = 0;
    while (
      orbitContext.audio.nextBeat <
        orbitContext.audio.context.currentTime + orbitContext.audio.LOOKAHEAD &&
      count++ < 5
    ) {
      const step = orbitContext.audio.beatIndex++;
      const segment =
        orbitContext.session.soundLabActive ||
        orbitContext.session.visualSoundPreview
          ? orbitContext.audio.soundSegments[Math.floor((step % 640) / 16)]
          : null;
      const tempo = segment
        ? segment.tempo
        : Math.round(
            orbitContext.audio.BPM +
              Math.min(
                1,
                orbitContext.campaign.sunAbsorbed /
                  orbitContext.config.SUN_CRITICAL,
              ) *
                52,
          );
      orbitContext.audio.applySegmentDistortion(
        segment ? segment.distortion : 0,
        orbitContext.audio.nextBeat,
      );
      orbitContext.audio.scheduleBeat(step, orbitContext.audio.nextBeat);
      orbitContext.audio.nextBeat += 60 / tempo / 2;
    }
  };

  orbitContext.audio.recoverMusic = async function recoverMusic() {
    if (
      !orbitContext.audio.musicEnabled ||
      !orbitContext.audio.context ||
      orbitContext.audio.musicRecovering ||
      document.hidden
    )
      return;
    orbitContext.audio.musicRecovering = true;
    try {
      await orbitContext.audio.context.resume();
      if (orbitContext.audio.context.state === "running") {
        orbitContext.audio.nextBeat =
          orbitContext.audio.context.currentTime + 0.05;
        if (!orbitContext.audio.musicTimer)
          orbitContext.audio.musicTimer = setInterval(
            orbitContext.audio.safeScheduleMusic,
            70,
          );
      }
    } catch (err) {
      console.warn("Orbit audio resume failed", err);
    } finally {
      orbitContext.audio.musicRecovering = false;
    }
  };

  orbitContext.audio.toggleMusic = async function toggleMusic() {
    if (!orbitContext.audio.musicEnabled) {
      try {
        if (!orbitContext.audio.context) {
          orbitContext.audio.context = new (window.AudioContext ||
            window.webkitAudioContext)();
          orbitContext.services.audio.track("strategic", orbitContext.audio.context);
          orbitContext.audio.master = orbitContext.audio.context.createGain();
          orbitContext.audio.master.gain.value = 0.42;
          const compressor =
            orbitContext.audio.context.createDynamicsCompressor();
          compressor.threshold.value = -17;
          compressor.knee.value = 14;
          compressor.ratio.value = 5;
          compressor.attack.value = 0.004;
          compressor.release.value = 0.16;
          orbitContext.audio.distortionDry =
            orbitContext.audio.context.createGain();
          orbitContext.audio.distortionWet =
            orbitContext.audio.context.createGain();
          orbitContext.audio.distortionNode =
            orbitContext.audio.context.createWaveShaper();
          orbitContext.audio.distortionNode.oversample = "none";
          const curve = new Float32Array(2048);
          for (let i = 0; i < curve.length; i++) {
            const x = (i * 2) / (curve.length - 1) - 1;
            curve[i] = Math.tanh(x * 5) / Math.tanh(5);
          }
          orbitContext.audio.distortionNode.curve = curve;
          orbitContext.audio.distortionDry.gain.value = 1;
          orbitContext.audio.distortionWet.gain.value = 0;
          orbitContext.audio.master.connect(orbitContext.audio.distortionDry);
          orbitContext.audio.master.connect(orbitContext.audio.distortionNode);
          orbitContext.audio.distortionNode.connect(
            orbitContext.audio.distortionWet,
          );
          orbitContext.audio.distortionDry.connect(compressor);
          orbitContext.audio.distortionWet.connect(compressor);
          compressor.connect(orbitContext.audio.context.destination);
          orbitContext.audio.spaceBus = orbitContext.audio.context.createGain();
          orbitContext.audio.spaceBus.gain.value = 0.35;
          orbitContext.audio.spaceDelay =
            orbitContext.audio.context.createDelay(0.8);
          orbitContext.audio.spaceDelay.delayTime.value =
            orbitContext.audio.BEAT * 1.5;
          orbitContext.audio.spaceFeedback =
            orbitContext.audio.context.createGain();
          orbitContext.audio.spaceFeedback.gain.value = 0.24;
          orbitContext.audio.spaceWet =
            orbitContext.audio.context.createBiquadFilter();
          orbitContext.audio.spaceWet.type = "lowpass";
          orbitContext.audio.spaceWet.frequency.value = 2500;
          orbitContext.audio.spaceBus.connect(orbitContext.audio.spaceDelay);
          orbitContext.audio.spaceDelay.connect(orbitContext.audio.spaceWet);
          orbitContext.audio.spaceWet.connect(orbitContext.audio.master);
          orbitContext.audio.spaceDelay.connect(
            orbitContext.audio.spaceFeedback,
          );
          orbitContext.audio.spaceFeedback.connect(
            orbitContext.audio.spaceDelay,
          );
          orbitContext.audio.createDrums();
        }
        await orbitContext.audio.context.resume();
        orbitContext.audio.initScoreDecks();
        orbitContext.audio.scoreLast = 0;
        const initial =
          orbitContext.audio.scoreDecks[
            orbitContext.audio.scoreTarget >= 0
              ? orbitContext.audio.scoreTarget
              : Math.min(
                  4,
                  Math.floor(orbitContext.audio.activeMusicPoints / 8),
                )
          ];
        initial.retryAt = 0;
        orbitContext.audio.startScoreDeck(
          initial,
          orbitContext.audio.context.currentTime,
        );
        orbitContext.audio.musicEnabled = true;
        orbitContext.audio.musicStage = orbitContext.audio.conquestStage();
        orbitContext.audio.scoreEnergy = Math.min(
          1,
          Math.pow(Math.max(0, orbitContext.audio.conquestStage()) / 20, 0.72),
        );
        orbitContext.audio.nextBeat =
          orbitContext.audio.context.currentTime + 0.04;
        orbitContext.audio.musicTimer = setInterval(
          orbitContext.audio.safeScheduleMusic,
          70,
        );
        orbitContext.audio.safeScheduleMusic();
      } catch (err) {
        orbitContext.audio.musicEnabled = false;
        orbitContext.interface.musicButton.title = "Audio unavailable";
        return;
      }
    } else {
      orbitContext.audio.musicEnabled = false;
      for (const d of orbitContext.audio.scoreDecks) d.el.pause();
      orbitContext.audio.scoreLast = 0;
      clearInterval(orbitContext.audio.musicTimer);
      orbitContext.audio.musicTimer = null;
      if (orbitContext.audio.context)
        await orbitContext.audio.context.suspend();
    }
    orbitContext.interface.musicButton.textContent = orbitContext.audio
      .musicEnabled
      ? "♫ On"
      : "♫ Off";
    orbitContext.interface.musicButton.setAttribute(
      "aria-pressed",
      String(orbitContext.audio.musicEnabled),
    );
    orbitContext.interface.musicButton.setAttribute(
      "aria-label",
      orbitContext.audio.musicEnabled ? "Turn music off" : "Turn music on",
    );
    const seekPlay = document.getElementById("labSeekPlay");
    if (seekPlay) {
      seekPlay.textContent = orbitContext.audio.musicEnabled
        ? "■ Stop"
        : "▶ Play";
      seekPlay.setAttribute(
        "aria-pressed",
        String(orbitContext.audio.musicEnabled),
      );
      seekPlay.setAttribute(
        "aria-label",
        orbitContext.audio.musicEnabled
          ? "Stop composition"
          : "Play composition",
      );
    }
    const listen = document.getElementById("labListen");
    if (listen)
      listen.textContent = orbitContext.audio.musicEnabled
        ? "Ⅱ Stop listening"
        : "▶ Start listening";
  };
}
