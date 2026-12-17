/** Cross-engine results mutate only the authoritative campaign, through bounded commands. */
export function createCampaignCommands(app) {
  const destination = target => {
    if (!app.campaign.planets.includes(target)) return null;
    return {
      name: target.name,
      infection: target.cubeInfection || 0,
      mode: target.cubeInfection > 0
        ? target.owner === "enemy" && !target.allied ? "allied-liberation" : "liberation"
        : target.owner === "enemy" && !target.allied ? "invasion" : "exploration",
      id: String(app.campaign.systemNumber) + ":" + target.id,
    };
  };
  return Object.freeze({
    destination,
    completeMission(target, id) {
      const mission = destination(target);
      if (!mission || mission.id !== id) return false;
      if (target.owner === "enemy") {
        target.allied = true;
        app.campaign.ships = app.campaign.ships.filter(ship => !(ship.owner === "enemy" && ship.source === target.id));
      }
      target.cubeInfection = 0; target.cubeResistant = true;
      for (const cube of app.interface.crystalSystem().cubes) if (cube.localTarget === target.id) cube.localTarget = null;
      return true;
    },
  });
}
