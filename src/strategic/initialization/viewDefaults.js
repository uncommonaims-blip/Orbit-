import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("canvas", document.getElementById("game"));
  orbitContext.initializeBinding(
    "ctx",
    orbitContext.render.canvas.getContext("2d"),
  );
  orbitContext.initializeBinding("stats", document.getElementById("stats"));
  orbitContext.initializeBinding("banner", document.getElementById("banner"));

  orbitContext.initializeBinding("TAU", Math.PI * 2);
  orbitContext.initializeBinding("colors", {
    player: "#5bd9ff",
    enemy: "#ff6e8b",
    neutral: "#aeb8d0",
  });

  orbitContext.initializeBinding("W", 0);
  orbitContext.initializeBinding("H", 0);
  orbitContext.initializeBinding("dpr", 1);
  orbitContext.initializeBinding("scale", 1);
  orbitContext.initializeBinding("center", { x: 0, y: 0 });
  orbitContext.initializeBinding("planets", []);
  orbitContext.initializeBinding("ships", []);
  orbitContext.initializeBinding("stars", []);
  orbitContext.initializeBinding("drag", null);
  orbitContext.initializeBinding("gameOver", false);
  orbitContext.initializeBinding("last", 0);
  orbitContext.initializeBinding("acc", 0);
  orbitContext.initializeBinding("elapsed", 0);
  orbitContext.initializeBinding("seed", 0);
  orbitContext.initializeBinding("pointer", null);

  orbitContext.initializeBinding("HOLD_MS", 380);
  orbitContext.initializeBinding("SUN_RADIUS", 29);
  orbitContext.initializeBinding("SUN_MU", 240000);
  orbitContext.initializeBinding("PLANET_MU", 36000);
  orbitContext.initializeBinding("FIRE_INTERVAL", 0.11);
  orbitContext.initializeBinding("MAX_POWER", 165);
  orbitContext.initializeBinding("POWER_PER_PIXEL", 0.72);
  orbitContext.initializeBinding("MIN_PULL", 12);

  orbitContext.initializeBinding("resources", []);
  orbitContext.initializeBinding("resourceClock", 0);
  orbitContext.initializeBinding("resourceId", 0);
  orbitContext.initializeBinding("portals", []);
  orbitContext.initializeBinding("storm", null);
  orbitContext.initializeBinding("transition", 0);
  orbitContext.initializeBinding("visualClock", 0);
  orbitContext.initializeBinding("captureChime", 0);
  orbitContext.initializeBinding("conquestCount", 0);
  orbitContext.initializeBinding("captureWaves", []);
  orbitContext.initializeBinding("dramatic", { at: -100, level: 0 });

  orbitContext.initializeBinding("touches", new Map());
  orbitContext.initializeBinding("selectedPlanet", null);
  orbitContext.initializeBinding("pendingResource", null);
  orbitContext.initializeBinding("photonTarget", null);
  orbitContext.initializeBinding("laserBeams", []);
  orbitContext.initializeBinding("weaponMode", "rocket");
  orbitContext.initializeBinding("consoleDrag", null);
  orbitContext.initializeBinding("consoleHold", null);
  orbitContext.initializeBinding("conquestMilestones", 0);
  orbitContext.initializeBinding("sunAbsorbed", 0);
  orbitContext.initializeBinding("laserImpacts", []);
  orbitContext.initializeBinding("atomicProbes", []);
  orbitContext.initializeBinding("novaAt", -1);
  orbitContext.initializeBinding("novaParticles", []);
  orbitContext.initializeBinding("novaTriggered", false);
  orbitContext.initializeBinding("novaAtWall", 0);

  orbitContext.initializeBinding("soundLabActive", false);
  orbitContext.initializeBinding("soundLabSaved", null);
  orbitContext.initializeBinding("soundLabStage", 20);

  orbitContext.initializeBinding("ideationActive", false);
  orbitContext.initializeBinding("ideationLevel", 1);
  orbitContext.initializeBinding("ideationStage", 0);
  orbitContext.initializeBinding("ideationAuto", false);
  orbitContext.initializeBinding("ideationClock", 0);
  orbitContext.initializeBinding("ideationSaved", null);

  orbitContext.initializeBinding("fireClock", 0);
  orbitContext.initializeBinding("systemNumber", 1);
  orbitContext.initializeBinding("systemsConquered", 0);
  orbitContext.initializeBinding("enemyClock", 0);
  orbitContext.initializeBinding("campaignWon", false);

  orbitContext.initializeBinding("visualStageBase", null);
  orbitContext.initializeBinding("visualSeedOverride", null);
  orbitContext.initializeBinding("visualTimeOffset", 0);

  orbitContext.initializeBinding("warpRun", null);
  orbitContext.initializeBinding("warpDestination", null);
  orbitContext.initializeBinding("warpArmed", null);
}
