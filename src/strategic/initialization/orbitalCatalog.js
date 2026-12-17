import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("galaxyStars", [
    { id: 1, dx: 7.8, dy: 3.1, name: "Sol" },
  ]);

  orbitContext.initializeBinding("nearbyNames", [
    "Vega",
    "Sirius",
    "Altair",
    "Arcturus",
    "Deneb",
    "Rigel",
  ]);

  for (let i = 0; i < 96; i++) {
    const arm = i % 4,
      rad =
        2.2 + 16 * Math.pow(orbitContext.orbital.galaxyRandom(i + 12), 0.75),
      theta =
        (arm * Math.PI) / 2 +
        1.75 * Math.log(rad / 2.2) +
        (orbitContext.orbital.galaxyRandom(i + 300) - 0.5) * 0.35;
    orbitContext.orbital.galaxyStars.push({
      id: i + 2,
      dx: Math.cos(theta) * rad,
      dy: Math.sin(theta) * rad * 0.76,
      name:
        orbitContext.orbital.nearbyNames[i] ||
        "OR-" + String(i + 2).padStart(3, "0"),
    });
  }

  orbitContext.initializeBinding("galaxyBackdrop", null);

  orbitContext.initializeBinding("inverseUniverse", false);
  orbitContext.initializeBinding("horizonFlight", null);

  try {
    orbitContext.campaign.inverseUniverse =
      localStorage.getItem("orbit.inverse") === "1";
  } catch {}

  orbitContext.initializeBinding(
    "claimedStars",
    orbitContext.orbital.loadUniverseClaims(),
  );

  orbitContext.initializeBinding(
    "starNeighbors",
    orbitContext.orbital.galaxyStars.filter((s) => s.id !== 1),
  );

  orbitContext.initializeBinding("victoryScene", null);

  orbitContext.initializeBinding("livingSystems", new Map());

  orbitContext.initializeBinding("neighborClock", 0);

  orbitContext.initializeBinding("chronoHistory", []);
  orbitContext.initializeBinding("chronoCharges", 0);
  orbitContext.initializeBinding("chronoSpent", new Set());
  orbitContext.initializeBinding("chronoNext", 180);
  orbitContext.initializeBinding("chronoSample", 0);
  orbitContext.initializeBinding("chronoRun", null);

  orbitContext.initializeBinding("comets", []);
  orbitContext.initializeBinding("cometNext", 45);
  orbitContext.initializeBinding("cometBlasts", []);

  orbitContext.initializeBinding("chronoRecording", true);
}
