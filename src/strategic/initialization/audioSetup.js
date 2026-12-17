import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("audio", null);
  orbitContext.initializeBinding("musicEnabled", false);
  orbitContext.initializeBinding("musicTimer", null);
  orbitContext.initializeBinding("nextBeat", 0);
  orbitContext.initializeBinding("beatIndex", 0);
  orbitContext.initializeBinding("musicRecovering", false);

  orbitContext.initializeBinding("BPM", 128);
  orbitContext.initializeBinding("BEAT", 60 / orbitContext.audio.BPM / 2);
  orbitContext.initializeBinding("LOOKAHEAD", 0.18);

  orbitContext.initializeBinding("distortionWet", null);
  orbitContext.initializeBinding("distortionNode", null);
  orbitContext.initializeBinding("distortionDry", null);

  orbitContext.initializeBinding(
    "SOUND_DEFAULTS",
    Object.freeze({
      lead: 100,
      bass: 100,
      drums: 100,
      space: 100,
      drive: 100,
      variation: 25,
      motif: 0,
      mood: -1,
    }),
  );

  orbitContext.initializeBinding("soundSettings", {
    ...orbitContext.audio.SOUND_DEFAULTS,
  });
  orbitContext.initializeBinding("savedSoundVersions", []);

  orbitContext.initializeBinding("gameSoundSettings", {
    ...orbitContext.audio.SOUND_DEFAULTS,
  });

  orbitContext.initializeBinding("labTransportBeat", 0);

  orbitContext.initializeBinding("clipTypes", {
    kick: "Kick",
    bass: "Psy bass",
    arp: "Arp",
    lead: "Lead",
    wobble: "Wobble",
    drums: "Drums",
    pad: "Space",
    riser: "Riser",
  });

  orbitContext.initializeBinding("clips", Array(40).fill(null));
  orbitContext.initializeBinding("clipChoice", "kick");
  orbitContext.initializeBinding("clipMode", false);
  orbitContext.initializeBinding("labStageOverride", null);
  orbitContext.initializeBinding("labEditSlot", -1);
  orbitContext.initializeBinding("labSection", 0);

  orbitContext.initializeBinding(
    "clipKeys",
    Object.keys(orbitContext.audio.clipTypes),
  );

  orbitContext.initializeBinding("emptyTracks", () =>
    Object.fromEntries(
      orbitContext.audio.clipKeys.map((k) => [k, Array(40).fill(false)]),
    ),
  );

  orbitContext.initializeBinding(
    "soundTracks",
    orbitContext.audio.emptyTracks(),
  );

  orbitContext.initializeBinding("defaultSegments", () =>
    Array.from({ length: 40 }, () => ({ tempo: 128, distortion: 0 })),
  );

  orbitContext.initializeBinding(
    "soundSegments",
    orbitContext.audio.defaultSegments(),
  );

  orbitContext.initializeBinding("validClips", (a) =>
    Array.from({ length: 40 }, (_, i) =>
      a &&
      Object.prototype.hasOwnProperty.call(orbitContext.audio.clipTypes, a[i])
        ? a[i]
        : null,
    ),
  );

  orbitContext.initializeBinding("activeSoundSettings", () =>
    orbitContext.session.soundLabActive ||
    orbitContext.session.visualSoundPreview
      ? orbitContext.audio.soundSettings
      : orbitContext.audio.gameSoundSettings,
  );

  orbitContext.initializeBinding("soundGain", (part) =>
    Math.max(
      0,
      Math.min(
        1.8,
        Number(orbitContext.audio.activeSoundSettings()[part] ?? 100) / 100,
      ),
    ),
  );

  orbitContext.initializeBinding("roots", [45, 48, 41, 43]);
  orbitContext.initializeBinding("chords", [
    [57, 60, 64],
    [60, 64, 67],
    [53, 57, 60],
    [55, 59, 62],
  ]);

  orbitContext.initializeBinding("modes", [
    [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 5, 7, 9, 11],
    [0, 1, 3, 5, 7, 8, 10],
    [0, 2, 4, 6, 7, 9, 11],
  ]);

  orbitContext.initializeBinding("fract", (x) => x - Math.floor(x));
  orbitContext.initializeBinding("hash", (x) =>
    orbitContext.audio.fract(Math.sin(x * 127.1 + 78.233) * 43758.5453),
  );

  orbitContext.initializeBinding("themes", [
    [
      76,
      null,
      79,
      null,
      83,
      null,
      79,
      null,
      74,
      null,
      76,
      null,
      79,
      null,
      76,
      null,
    ],
    [76, 79, 83, 86, 83, 79, 76, 74, 72, 76, 79, 83, 81, 79, 76, 74],
    [88, 86, 83, 79, 81, 83, 86, 88, 91, 88, 86, 83, 81, 79, 83, 86],
    [83, 86, 88, 91, 93, 91, 88, 86, 83, 79, 83, 86, 88, 86, 83, 79],
  ]);

  orbitContext.initializeBinding(
    "arp",
    [0, 7, 12, 16, 12, 7, 4, 7, 0, 4, 7, 12, 16, 12, 7, 4],
  );

  orbitContext.initializeBinding("spaceBus", null);
  orbitContext.initializeBinding("spaceDelay", null);
  orbitContext.initializeBinding("spaceFeedback", null);
  orbitContext.initializeBinding("spaceWet", null);
  orbitContext.initializeBinding("stereoPhase", 0);

  orbitContext.initializeBinding("musicStage", 0);
  orbitContext.initializeBinding("master", null);
  orbitContext.initializeBinding("drumBuffers", {});
  orbitContext.initializeBinding("musicPeak", 0);
  orbitContext.initializeBinding("lastChordRoot", 45);
  orbitContext.initializeBinding("scoreEnergy", 0);
  orbitContext.initializeBinding("scoreImpact", -999);

  orbitContext.initializeBinding("musicalForms", [
    { motif: [0, 2, 4, null, 3, 2, 1, null], answer: [2, 3, 4, 5, 4, 2, 1, 0] },
    {
      motif: [0, null, 2, 3, 4, null, 2, 1],
      answer: [4, 3, 2, null, 1, 2, 0, null],
    },
    { motif: [0, 1, 3, 4, null, 3, 2, 1], answer: [3, 4, 5, null, 4, 2, 1, 0] },
    { motif: [0, 2, null, 4, 5, 4, 2, null], answer: [4, 5, 6, 5, 3, 2, 1, 0] },
  ]);

  orbitContext.initializeBinding("harmonicRoutes", [
    [0, 5, 3, 4, 0, 5, 4, 0], // home -> departure -> dominant -> arrival
    [0, 3, 5, 4, 0, 2, 4, 0],
    [0, 5, 2, 4, 3, 5, 4, 0],
    [0, 3, 4, 5, 2, 4, 5, 0],
  ]);

  orbitContext.initializeBinding("SONG_BARS", 80);
  orbitContext.initializeBinding("SECTION_BARS", 16);

  orbitContext.initializeBinding("GAME_SOURCE_SLOTS", {
    kick: [4, 5, 6, 7],
    bass: [1, 2, 3, 4, 5, 6, 7],
    arp: [2, 3, 4, 5, 6, 7],
    lead: [3, 4, 5, 6, 7],
    wobble: [7],
    drums: [5, 6, 7],
    pad: [0, 1, 2, 3, 4, 5, 6, 7],
    riser: [6],
  });

  orbitContext.initializeBinding("GAME_MUSIC_ROOTS", [45, 41, 48, 43, 45]);

  orbitContext.initializeBinding("earnedMusicPoints", 0);
  orbitContext.initializeBinding("activeMusicPoints", 0);
  orbitContext.initializeBinding("queuedMusicPoints", 0);
  orbitContext.initializeBinding("gameMusicBeat", 0);
  orbitContext.initializeBinding("gameMusicSection", 0);

  orbitContext.initializeBinding("scoreFiles", [
    "1.1-emergence",
    "2.1-awakening",
    "3.1-ascension",
    "4.1-convergence",
    "5.1-transcendence",
    "VI-reclaimation",
  ]);

  orbitContext.initializeBinding("scoreDecks", []);
  orbitContext.initializeBinding("scoreClock", 0);
  orbitContext.initializeBinding("scoreLast", 0);
  orbitContext.initializeBinding("scoreTarget", -1);
  orbitContext.initializeBinding("scoreFadeEnd", 0);

  orbitContext.initializeBinding("scoreOwners", new Map());
  orbitContext.initializeBinding("scoreMerit", 0);
}
