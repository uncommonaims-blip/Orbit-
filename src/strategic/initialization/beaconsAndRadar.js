import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("beaconArmed", false);
  orbitContext.initializeBinding("beaconSerial", 0);
  orbitContext.initializeBinding("beaconFocus", null);

  orbitContext.initializeBinding("beaconRecords", new Map());
  orbitContext.initializeBinding("beaconProbes", []);
  orbitContext.initializeBinding("beaconPulses", []);

  orbitContext.initializeBinding("beaconTickAt", 0);

  orbitContext.initializeBinding(
    "radar",
    document.getElementById("beaconRadar"),
  );
  orbitContext.initializeBinding(
    "radarMap",
    document.getElementById("radarMap"),
  );

  orbitContext.initializeBinding("radarHits", []);

  orbitContext.interface.radarMap.onclick = (e) => {
    const b = orbitContext.interface.radarMap.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 300) / b.width,
      y = ((e.clientY - b.top) * 220) / b.height;
    const o = orbitContext.session.radarHits
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(a.rx - x, a.ry - y) - Math.hypot(b.rx - x, b.ry - y),
      )[0];
    if (o && Math.hypot(o.rx - x, o.ry - y) < 18)
      orbitContext.orbital.beaconNavigate(o.key);
  };

  document.getElementById("beaconArm").onclick = () => {
    orbitContext.orbital.beaconArmed = !orbitContext.orbital.beaconArmed;
    if (orbitContext.orbital.beaconArmed)
      orbitContext.interface.setRadar(false);
    document.getElementById("beaconArm").textContent = orbitContext.orbital
      .beaconArmed
      ? "⌖ Tap target"
      : "⌖ Beacon ∞";
  };

  orbitContext.initializeBinding(
    "radarTab",
    document.getElementById("radarOpen"),
  );

  orbitContext.interface.radarTab.onclick = () =>
    orbitContext.interface.setRadar(
      orbitContext.interface.radarTab.getAttribute("aria-expanded") !== "true",
    );

  document.getElementById("radarClose").onclick = () =>
    orbitContext.interface.setRadar(false);

  orbitContext.initializeBinding("tabStart", 0);

  orbitContext.interface.radarTab.addEventListener(
    "touchstart",
    (e) => {
      orbitContext.session.tabStart = e.touches[0].clientX;
    },
    { passive: true },
  );

  orbitContext.interface.radarTab.addEventListener(
    "touchend",
    (e) => {
      if (orbitContext.session.tabStart - e.changedTouches[0].clientX > 25) {
        e.preventDefault();
        orbitContext.interface.setRadar(true);
      }
    },
    { passive: false },
  );

  orbitContext.initializeBinding("radarSwipe", null);

  orbitContext.render.canvas.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      orbitContext.session.radarSwipe =
        e.touches.length === 1 && t.clientX > innerWidth - 32
          ? t.clientX
          : null;
    },
    { passive: true },
  );

  orbitContext.render.canvas.addEventListener(
    "touchend",
    (e) => {
      if (
        orbitContext.session.radarSwipe !== null &&
        orbitContext.session.radarSwipe - e.changedTouches[0].clientX > 65
      ) {
        orbitContext.interface.setRadar(true);
      }
      orbitContext.session.radarSwipe = null;
    },
    { passive: true },
  );

  orbitContext.initializeBinding("lastBeaconRadar", 0);
}
