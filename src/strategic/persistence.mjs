// Extracted from verified baseline 3a60170. One owner per binding; gameplay bodies are preserved.
export function install(orbitContext) {
  orbitContext.persistence.saveOrbit = function saveOrbit() {
    if (
      orbitContext.terrestrial.surfacePlanet ||
      orbitContext.orbital.warpRun ||
      orbitContext.campaign.chronoRun ||
      orbitContext.orbital.horizonFlight ||
      orbitContext.campaign.gameOver
    )
      return;
    try {
      localStorage.setItem(
        "orbit.campaign.v1",
        JSON.stringify({
          quantumCharges: orbitContext.campaign.quantumCharges,
          systemNumber: orbitContext.campaign.systemNumber,
          inverseUniverse: orbitContext.campaign.inverseUniverse,
          planets: orbitContext.campaign.planets,
          elapsed: orbitContext.campaign.elapsed,
          sunAbsorbed: orbitContext.campaign.sunAbsorbed,
          crystalState: orbitContext.campaign.crystalState,
          chronoCharges: orbitContext.campaign.chronoCharges,
          conquestCount: orbitContext.campaign.conquestCount,
          systemsConquered: orbitContext.campaign.systemsConquered,
          beacons: [...orbitContext.campaign.beaconRecords],
          beaconSerial: orbitContext.campaign.beaconSerial,
          cameraZoom: orbitContext.render.cameraZoom,
          cameraX: orbitContext.render.cameraX,
          cameraY: orbitContext.render.cameraY,
        }),
      );
    } catch (e) {
      console.warn("Save unavailable", e);
    }
  };

  orbitContext.persistence.restoreOrbit = function restoreOrbit() {
    try {
      const q = JSON.parse(localStorage.getItem("orbit.campaign.v1") || "null");
      if (!q || !Array.isArray(q.planets) || !q.planets.length) return;
      orbitContext.campaign.systemNumber = q.systemNumber;
      orbitContext.campaign.inverseUniverse = !!q.inverseUniverse;
      orbitContext.simulation.init();
      orbitContext.campaign.planets = q.planets;
      orbitContext.campaign.quantumCharges = q.quantumCharges ?? 5;
      orbitContext.campaign.elapsed = q.elapsed;
      orbitContext.campaign.sunAbsorbed = q.sunAbsorbed;
      orbitContext.campaign.crystalState = q.crystalState;
      orbitContext.campaign.chronoCharges = q.chronoCharges;
      orbitContext.campaign.conquestCount = q.conquestCount;
      orbitContext.campaign.systemsConquered = q.systemsConquered;
      orbitContext.campaign.beaconRecords.clear();
      for (const [k, v] of q.beacons || [])
        orbitContext.campaign.beaconRecords.set(k, v);
      orbitContext.campaign.beaconSerial = q.beaconSerial || 0;
      orbitContext.render.cameraZoom = 1;
      orbitContext.render.cameraX = 0;
      orbitContext.render.cameraY = 0;
      orbitContext.session.selectedPlanet = orbitContext.campaign.planets.find(
        (p) => p.owner === "player",
      );
      orbitContext.audio.scoreOwners = new Map(
        orbitContext.campaign.planets.map((p) => [p.id, p.owner]),
      );
      orbitContext.orbital.position();
      orbitContext.interface.updateHUD();
      orbitContext.interface.showEquipment();
    } catch (e) {
      console.warn("Save restore unavailable", e);
    }
  };
}
