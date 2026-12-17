import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("cameraZoom", 1);
  orbitContext.initializeBinding("cameraX", 0);
  orbitContext.initializeBinding("cameraY", 0);
  orbitContext.initializeBinding("pinch", null);
  orbitContext.initializeBinding("galaxyFlight", null);

  orbitContext.initializeBinding("fingers", new Map());
  orbitContext.initializeBinding("deferredTaps", new Map());

  orbitContext.initializeBinding("pinchBlocked", false);
  orbitContext.initializeBinding("blankPan", null);
}
