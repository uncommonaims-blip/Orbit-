import { ModuleLifecycle } from "../core/module-lifecycle.js";

/** Each workshop owns a source-bound close channel and an unloadable renderer document. */
export function createWorkshopHost(app) {
  const sessions = new Map();
  return Object.freeze({
    get size() {return sessions.size;},
    mount(frame) {
      const session = [...crypto.getRandomValues(new Uint32Array(4))].map(n=>n.toString(16).padStart(8,"0")).join("");
      let channel, forget;
      const protocolUrl = new URL("../core/module-protocol.js",import.meta.url).href;
      const close = () => lifecycle.dispose();
      const lifecycle = new ModuleLifecycle({
        initialize({scope}) {
          const boot = '<script src='+JSON.stringify(protocolUrl)+'><\/script><script>(()=>{const channel=OrbitProtocol.createChannel({local:window,peer:parent,origin:'+JSON.stringify(location.origin)+',session:'+
            JSON.stringify(session)+',revision:'+JSON.stringify(app.buildRevision)+',receive:[],onMessage(){}});'+
            'window.orbitWorkshopClose=()=>channel.send("orbit-workshop-close");addEventListener("pagehide",()=>channel.close());})();<\/script>';
          frame.srcdoc = frame.srcdoc.replace("<head>","<head>"+boot);
          document.body.append(frame);
          channel = globalThis.OrbitProtocol.createChannel({
            peer:frame.contentWindow,origin:location.origin,session,revision:app.buildRevision,
            receive:["orbit-workshop-close"],onMessage:close,
          });
          scope.own(()=>channel.close());
        },
        dispose() {channel?.close();frame.remove();sessions.delete(frame);forget?.();},
      });
      sessions.set(frame,lifecycle);
      forget = app.services.scope.own(close);
      lifecycle.initialize().then(()=>lifecycle.activate()).catch(error=>{close();console.warn("Workshop unavailable",error);});
      return lifecycle;
    },
    dispose() {for (const lifecycle of [...sessions.values()]) lifecycle.dispose();},
  });
}
