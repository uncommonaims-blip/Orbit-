import { createPersistenceNotice } from "./persistence-notice.js";
import { createCampaignRepository } from "../core/campaign-persistence.js";

/** Explicit projection/rehydration of the legacy wire format onto the campaign owner. */
export function install(app) {
  let lastWarning = "";
  const notice = createPersistenceNotice(app);
  app.persistence.presentStatus = notice.present;
  const defaults = () => ({
    chronoCharges: app.campaign.chronoCharges ?? 5,
    crystalState: app.campaign.crystalState,
  });
  app.persistence.repository = createCampaignRepository({
    storage: () => window.localStorage,
    onStatus(status) {
      app.persistence.status = status;
      notice.update(status);
      if (
        [
          "unrecoverable",
          "unavailable",
          "write-failed",
          "archive-failed",
          "invalid-snapshot",
        ].includes(status.state) &&
        status.state !== lastWarning
      ) {
        lastWarning = status.state;
        console.warn("Campaign persistence", status.state, status.reason || "");
      }
      if (
        status.state === "saved" ||
        status.state === "loaded" ||
        status.state === "recovered"
      )
        lastWarning = "";
    },
  });
  app.persistence.saveOrbit = function saveOrbit() {
    if (
      app.terrestrial.surfacePlanet ||
      app.orbital.warpRun ||
      app.campaign.chronoRun ||
      app.orbital.horizonFlight ||
      app.campaign.gameOver
    )
      return;
    return app.persistence.repository.save(
      {
        quantumCharges: app.campaign.quantumCharges,
        systemNumber: app.campaign.systemNumber,
        inverseUniverse: app.campaign.inverseUniverse,
        planets: app.campaign.planets,
        elapsed: app.campaign.elapsed,
        sunAbsorbed: app.campaign.sunAbsorbed,
        crystalState: app.campaign.crystalState,
        chronoCharges: app.campaign.chronoCharges,
        conquestCount: app.campaign.conquestCount,
        systemsConquered: app.campaign.systemsConquered,
        beacons: [...app.campaign.beaconRecords],
        beaconSerial: app.campaign.beaconSerial,
        cameraZoom: app.render.cameraZoom,
        cameraX: app.render.cameraX,
        cameraY: app.render.cameraY,
      },
      defaults(),
    );
  };
  app.persistence.restoreOrbit = function restoreOrbit() {
    const restored = app.persistence.repository.load(defaults());
    if (!restored.ok) return restored;
    const q = restored.value;
    app.campaign.systemNumber = q.systemNumber;
    app.campaign.inverseUniverse = q.inverseUniverse;
    app.simulation.init();
    app.campaignStore.replace({
      planets: q.planets,
      quantumCharges: q.quantumCharges,
      elapsed: q.elapsed,
      sunAbsorbed: q.sunAbsorbed,
      crystalState: q.crystalState,
      chronoCharges: q.chronoCharges,
      conquestCount: q.conquestCount,
      systemsConquered: q.systemsConquered,
      beaconSerial: q.beaconSerial,
    });
    app.campaign.beaconRecords.clear();
    for (const [key, value] of q.beacons)
      app.campaign.beaconRecords.set(key, value);
    app.render.cameraZoom = 1;
    app.render.cameraX = 0;
    app.render.cameraY = 0;
    app.session.selectedPlanet = app.campaign.planets.find(
      (p) => p.owner === "player",
    );
    app.audio.scoreOwners = new Map(
      app.campaign.planets.map((p) => [p.id, p.owner]),
    );
    app.orbital.position();
    app.interface.updateHUD();
    app.interface.showEquipment();
    return restored;
  };
}
