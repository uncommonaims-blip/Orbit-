/** Shared classic/ES module protocol. No module may trust an unvalidated message. */
(() => {
  const modes = new Set(["exploration", "invasion", "liberation", "allied-liberation"]);
  const text = (value, max = 4096) => typeof value === "string" && value.length > 0 && value.length <= max;
  const finite = value => typeof value === "number" && Number.isFinite(value);
  const schemas = {
    "orbit-active": { active: value => typeof value === "boolean" },
    "orbit-destination": { name: value => text(value, 500), infection: value => finite(value) && value >= 0,
      mode: value => modes.has(value), id: value => text(value, 500) },
    "orbit-ready": {},
    "orbit-rover-fault": { reason: value => text(value) },
    "orbit-boot-progress": { progress: value => finite(value) && value >= 0 && value <= 100, label: value => text(value, 500) },
    "orbit-mission-ack": { mode: value => modes.has(value) },
    "orbit-mission-applied": { id: value => text(value, 500), mode: value => modes.has(value), colonies: value => Number.isInteger(value) && value >= 0 },
    "orbit-liberated": { id: value => text(value, 500) },
    "orbit-dispose": {}, "orbit-disposed": {}, "orbit-workshop-close": {},
  };
  const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
  function validPayload(type, payload) {
    const schema = Object.hasOwn(schemas, type) && schemas[type];
    return !!schema && exact(payload, Object.keys(schema)) && Object.entries(schema).every(([key, check]) => check(payload[key]));
  }
  function validEnvelope(data, session, revision) {
    return exact(data, ["channel", "version", "session", "revision", "type", "payload"]) &&
      data.channel === "orbit-module" && data.version === 1 && data.session === session &&
      data.revision === revision && validPayload(data.type, data.payload);
  }
  function createChannel({ local = globalThis, peer, origin, session, revision, receive, onMessage, legacy = false }) {
    if (!peer || !text(origin) || origin === "*" || !text(session, 200) || !text(revision, 100) ||
        typeof onMessage !== "function") throw new TypeError("Explicit peer, origin, session, revision and receiver required");
    let closed = false, accepted = 0;
    const allowed = receive ? new Set(receive) : null;
    const listener = event => {
      if (closed || event.source !== peer || event.origin !== origin) return;
      let packet;
      if (legacy) {
        if (!record(event.data) || !Object.hasOwn(event.data, "type")) return;
        const {type, ...payload} = event.data;
        if (!validPayload(type, payload)) return;
        packet = {type, ...payload};
      } else {
        if (!validEnvelope(event.data, session, revision)) return;
        packet = {type: event.data.type, ...event.data.payload};
      }
      if (allowed && !allowed.has(packet.type)) return;
      accepted++; onMessage(packet);
    };
    local.addEventListener("message", listener);
    return Object.freeze({
      send(type, payload = {}) {
        if (closed) return false;
        if (!validPayload(type, payload)) throw new TypeError("Invalid module message: " + type);
        peer.postMessage(legacy ? {type, ...payload} : {channel:"orbit-module", version:1, session, revision, type, payload}, origin);
        return true;
      },
      close() { if (closed) return; closed = true; local.removeEventListener("message", listener); },
      get closed() {return closed;}, get accepted() {return accepted;},
    });
  }
  const api = Object.freeze({ version:1, validPayload, validEnvelope, createChannel });
  Object.defineProperty(globalThis, "OrbitProtocol", { value: api, configurable: true });
})();
