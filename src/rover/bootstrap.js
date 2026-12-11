import { ResourceScope } from "../core/resource-scope.js";
import { ModuleLifecycle } from "../core/module-lifecycle.js";
import { AudioCoordinator } from "../core/audio-coordinator.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createContext } from "../core/context.js";
import { bindings } from "./bindings.js";
import { install as install0 } from "./terrain.js";
import { install as install1 } from "./vehicle.js";
import { install as install2 } from "./environment.js";
import { install as install3 } from "./input.js";
import { install as install4 } from "./combat.js";
import { install as install5 } from "./render.js";
import { install as install6 } from "./flight.js";
import { install as install7 } from "./scheduler.js";
import { install as install8 } from "./winch.js";
import { install as install9 } from "./interface.js";
import { install as install10 } from "./mission.js";
import { install as install11 } from "./cockpit.js";
import { install as install12 } from "./audio.js";
import { install as install13 } from "./cinematic.js";
import { initialize as initialize0 } from "./initialization/phase0.js";
import { initialize as initialize1 } from "./initialization/phase1.js";
import { initialize as initialize2 } from "./initialization/phase2.js";
import { initialize as initialize3 } from "./initialization/phase3.js";
import { initialize as initialize4 } from "./initialization/phase4.js";
import { initialize as initialize5 } from "./initialization/phase5.js";
import { initialize as initialize6 } from "./initialization/phase6.js";
import { initialize as initialize7 } from "./initialization/phase7.js";
import { initialize as initialize8 } from "./initialization/phase8.js";
import { initialize as initialize9 } from "./initialization/phase9.js";
import { initialize as initialize10 } from "./initialization/phase10.js";
import { initialize as initialize11 } from "./initialization/phase11.js";
import { initialize as initialize12 } from "./initialization/phase12.js";
export async function bootRover() {
  const app = createContext(bindings, { campaignAuthority: false });
  app.buildRevision = globalThis.OrbitBuildRevision || "development";
  window.OrbitRover = app;
  app.services = {scope:new ResourceScope(), audio:new AudioCoordinator({embedded:!!window.OrbitModule?.embedded})};
  app.services.audio.track = app.services.audio.track.bind(app.services.audio);
  app.lifecycle = new ModuleLifecycle({
    initialize: async ({signal}) => {
      if (signal.aborted || window.OrbitModule?.disposed) throw new Error("Module disposed during startup");
      await initializeAll();
    },
    activate: () => {window.orbitModuleActive = true;},
    suspend: () => {window.orbitModuleActive = false; void app.services.audio.suspend("rover");},
    dispose: () => {
      window.orbitModuleActive = false; app.services.scope.dispose();
      void app.services.audio.dispose();
      const disposed = new Set();
      app.render.scene?.traverse(object => {
        for (const resource of [object.geometry,...(Array.isArray(object.material)?object.material:[object.material])]) {
          if (!resource || disposed.has(resource)) continue;
          disposed.add(resource);
          if (resource.isMaterial) for (const value of Object.values(resource)) if (value?.isTexture && !disposed.has(value)) {disposed.add(value);value.dispose();}
          resource.dispose?.();
        }
      });
      app.render.r?.dispose(); app.physics.physics?.free();
    },
    failure: () => {app.services.scope.dispose(); void app.services.audio.dispose();},
  });
  app.services.scope.listen(window,"orbit-message",event => {
    if (event.detail.type !== "orbit-active") return;
    if (event.detail.active) {if (["ready","suspended"].includes(app.lifecycle.state)) app.lifecycle.activate();}
    else app.lifecycle.suspend();
  });
  app.initializeBinding("T", T);
  app.initializeBinding("GLTFLoader", GLTFLoader);
  app.initializeBinding("MeshoptDecoder", MeshoptDecoder);
  async function initializeAll() {
    install0(app);
    install1(app);
    install2(app);
    install3(app);
    install4(app);
    install5(app);
    install6(app);
    install7(app);
    install8(app);
    install9(app);
    install10(app);
    install11(app);
    install12(app);
    install13(app);
    await initialize0(app);
    await initialize1(app);
    await initialize2(app);
    await initialize3(app);
    await initialize4(app);
    await initialize5(app);
    await initialize6(app);
    await initialize7(app);
    await initialize8(app);
    await initialize9(app);
    await initialize10(app);
    await initialize11(app);
    await initialize12(app);
    app.finalize();
  }
  try {
    await app.lifecycle.initialize();
    if (window.orbitModuleActive !== false) app.lifecycle.activate();
    return app;
  } catch (error) {
    if (app.lifecycle.state === "disposed") return app;
    app.failure = error; throw error;
  }
}
