/** Validated bridge installed before boot progress/error handlers. */
(() => {
  const params = new URLSearchParams(location.search), embedded = parent !== window && params.has("mission");
  const session = params.get("session"), revision = globalThis.OrbitBuildRevision || "development";
  const legacy = embedded && !session; // Explicit rolling compatibility with a cached Stage 1 parent only.
  let disposed = false;
  const channel = embedded ? globalThis.OrbitProtocol.createChannel({
    peer:parent, origin:location.origin, session:session || "legacy-parent", revision, legacy,
    receive:["orbit-active","orbit-destination","orbit-dispose"],
    onMessage(packet) {
      if (disposed) return;
      if (packet.type === "orbit-dispose") {
        disposed = true; window.orbitModuleActive = false;
        window.OrbitRover?.lifecycle?.dispose();
        channel.send("orbit-disposed"); channel.close();
        window.dispatchEvent(new Event("orbit-module-dispose")); return;
      }
      if (session && params.get("build") !== revision) return;
      window.dispatchEvent(new CustomEvent("orbit-message",{detail:packet}));
    },
  }) : null;
  window.OrbitModule = Object.freeze({
    get embedded(){return embedded;}, get legacy(){return legacy;}, get disposed(){return disposed;},
    send(type, payload = {}) {
      if (!channel || disposed) return false;
      if (type === "orbit-rover-fault") payload = {reason:String(payload.reason).slice(0,4096)};
      return channel.send(type,payload);
    },
    close() {disposed = true; channel?.close();},
    get accepted() {return channel?.accepted || 0;},
  });
  addEventListener("pagehide",event=>{if (!event.persisted) {window.OrbitRover?.lifecycle?.dispose(); window.OrbitModule.close();}});
})();
