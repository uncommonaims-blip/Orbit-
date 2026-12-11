// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
  orbitContext.terrestrial.enterSurface = function enterSurface(p) {
    if (
      !p ||
      (!p.cubeInfection &&
        ((p.owner !== "player" && !p.allied && !p.beachhead) ||
          !orbitContext.interface.crystalAvailable()))
    )
      return;
    if (window.deployAdvancedRover) {
      window.deployAdvancedRover(p);
      return;
    }
    orbitContext.terrestrial.surfacePlanet = p;
    orbitContext.terrestrial.rover = {
      x: 0,
      y: 0,
      cargo: [],
      heading: 0,
      invasion: p.owner !== "player" || !!p.cubeInfection,
      infection: p.cubeInfection || 0,
      liberationMission: !!p.cubeInfection,
      contested: p.owner !== "player",
      infectionTargets: Math.max(2, Math.ceil((p.cubeInfection || 0) / 20)),
      cubeObjectives: 0,
      objectives: 0,
      ammo: 12 * (p.beachhead || 1),
    };
    orbitContext.terrestrial.roverLast = 0;
    orbitContext.terrestrial.surfaceArrival = performance.now();
    orbitContext.terrestrial.surfaceMining = 0;
    orbitContext.input.touches.clear();
    orbitContext.input.fingers.clear();
    orbitContext.input.deferredTaps.clear();
    orbitContext.input.pinch = null;
    orbitContext.input.pinchBlocked = false;
    orbitContext.terrestrial.surfaceFlight = {
      start: performance.now(),
      out: false,
      z: orbitContext.render.cameraZoom,
      x: orbitContext.render.cameraX,
      y: orbitContext.render.cameraY,
    };
    document.getElementById("invasionRadar").style.display = "none";
    orbitContext.terrestrial.surfaceView.hidden = false;
    orbitContext.terrestrial.surfaceView.style.opacity = "0";
    orbitContext.terrestrial.surfaceView.style.pointerEvents = "none";
    document.getElementById("surfaceName").textContent =
      p.name.toUpperCase() +
      (orbitContext.terrestrial.rover.infection
        ? orbitContext.terrestrial.rover.contested
          ? " · CONTESTED"
          : " · RECLAMATION"
        : orbitContext.terrestrial.rover.invasion
          ? " · INVASION"
          : " · SURFACE");
  };

  orbitContext.terrestrial.exitSurface = function exitSurface() {
    if (
      orbitContext.terrestrial.rover?.cargo.length &&
      !confirm("Return to orbit without unloading your rover cargo?")
    )
      return;
    orbitContext.input.stopSteer();
    orbitContext.input.stopGun();
    if (orbitContext.terrestrial.surfaceFlight?.out) return;
    orbitContext.terrestrial.surfaceFlight = {
      ...orbitContext.terrestrial.surfaceFlight,
      start: performance.now(),
      out: true,
      done: false,
    };
    orbitContext.terrestrial.surfaceView.style.pointerEvents = "none";
  };

  orbitContext.terrestrial.releaseSurface = function releaseSurface(e) {
    if (e.pointerId === orbitContext.input.stickId)
      orbitContext.input.stopSteer();
    if (e.pointerId === orbitContext.input.gunId) orbitContext.input.stopGun();
  };

  orbitContext.terrestrial.roverDeposits = function roverDeposits(p) {
    const key = orbitContext.interface.crystalKey(p);
    const old = orbitContext.campaign.crystalState.sites[key];
    if (!Array.isArray(old))
      orbitContext.campaign.crystalState.sites[key] = Array.from(
        { length: Math.min(6, Number(old) || 0) },
        (_, i) => i,
      );
    return orbitContext.campaign.crystalState.sites[key];
  };
}
