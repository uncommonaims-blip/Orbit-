import { ModuleLifecycle } from "./core/module-lifecycle.js";
import { createWorkshopHost } from "./strategic/workshop-host.js";
import "./core/module-protocol.js";
import { ResourceScope } from "./core/resource-scope.js";
import { AudioCoordinator } from "./core/audio-coordinator.js";
import { createCampaignCommands } from "./strategic/campaign-commands.js";
import { createContext } from "./core/context.js";
import { bindings } from "./core/bindings.js";
import { install as install0 } from "./strategic/orbital.js";
import { install as install1 } from "./strategic/render.js";
import { install as install2 } from "./strategic/interface.js";
import { install as install3 } from "./strategic/terrestrial.js";
import { install as install4 } from "./strategic/input.js";
import { install as install5 } from "./strategic/audio.js";
import { install as install6 } from "./strategic/simulation.js";
import { install as install7 } from "./strategic/scheduler.js";
import { install as install8 } from "./strategic/persistence.js";
import { initialize as initialize0 } from "./strategic/initialization/viewDefaults.js";
import { initialize as initialize1 } from "./strategic/initialization/orbitalCatalog.js";
import { initialize as initialize2 } from "./strategic/initialization/legacySurface.js";
import { initialize as initialize3 } from "./strategic/initialization/simulationSetup.js";
import { initialize as initialize4 } from "./strategic/initialization/renderSetup.js";
import { initialize as initialize5 } from "./strategic/initialization/clockAndControls.js";
import { initialize as initialize6 } from "./strategic/initialization/pointerInput.js";
import { initialize as initialize7 } from "./strategic/initialization/beaconsAndRadar.js";
import { initialize as initialize8 } from "./strategic/initialization/technologyInput.js";
import { initialize as initialize9 } from "./strategic/initialization/equipmentUi.js";
import { initialize as initialize10 } from "./strategic/initialization/workshopUi.js";
import { initialize as initialize11 } from "./strategic/initialization/audioSetup.js";
import { initialize as initialize12 } from "./strategic/initialization/soundLabUi.js";
import { initialize as initialize13 } from "./strategic/initialization/campaignRestore.js";
import { initialize as initialize14 } from "./strategic/initialization/startupUi.js";
const app = createContext(bindings);
app.buildRevision = globalThis.OrbitBuildRevision || "development";
window.OrbitApp = app;
app.services = { scope:new ResourceScope(), audio:new AudioCoordinator() };
app.commands = createCampaignCommands(app);
app.services.workshops = createWorkshopHost(app);
app.services.audio.claimSoundtrack("strategic", {context:() => app.audio.context, decks:() => app.audio.scoreDecks});
let legacyTheme;
Object.defineProperty(window,"orbitSurfaceMusic",{configurable:true,
  get:() => app.services.audio.theme,
  set:value => {legacyTheme?.release(); legacyTheme = value ? app.services.audio.requestTheme("legacy-surface",value) : null;}
});
app.dispose = () => app.lifecycle.dispose();
app.services.scope.listen(window,"pagehide",event => { if (!event.persisted) { app.persistence.saveOrbit?.(); app.dispose(); } });
app.installCompatibility(window);
app.lifecycle = new ModuleLifecycle({
  initialize() {
  install0(app);
  install1(app);
  install2(app);
  install3(app);
  install4(app);
  install5(app);
  install6(app);
  install7(app);
  install8(app);
  initialize0(app);
  initialize1(app);
  initialize2(app);
  initialize3(app);
  initialize4(app);
  initialize5(app);
  initialize6(app);
  initialize7(app);
  initialize8(app);
  initialize9(app);
  initialize10(app);
  initialize11(app);
  initialize12(app);
  initialize13(app);
  initialize14(app);
  app.finalize();
  import("../surface3d.js?v=0.58.99").then(module => {
    app.services.legacySurface = module.lifecycle;
    app.services.scope.own(() => module.lifecycle.dispose());
  }).catch((error) => {
    console.error("Legacy surface module unavailable", error);
  });
  },
  dispose() {
    app.services.scope.dispose();
    void app.services.audio.dispose();
    app.removeCompatibility(window);
  },
});
try {
  await app.lifecycle.initialize();
} catch (error) {
  app.failure = error;
  throw error;
}
