import { createCampaign } from "./campaign.js";

/** Explicit owner objects replace the former root lexical state. */
export function createContext(manifest, { campaignAuthority = true } = {}) {
  const bindings = new Map();
  const campaignStore = campaignAuthority ? createCampaign(
    manifest.filter((v) => v.owner === "campaign").map((v) => v.key),
  ) : null;
  const app = { ready: false, failure: null, campaignStore };
  if (campaignAuthority) Object.defineProperty(app, "campaign", {
    value: campaignStore.state,
    enumerable: true,
  });
  for (const value of manifest) {
    if (bindings.has(value.name))
      throw new TypeError("Duplicate binding: " + value.name);
    const binding = Object.freeze({ ...value });
    bindings.set(binding.name, binding);
    if (!app[binding.owner]) app[binding.owner] = Object.create(null);
  }
  const initialized = new Set();
  const compatibility = new Map();
  app.initializeBinding = (name, value) => {
    const binding = bindings.get(name);
    if (!binding || binding.kind === "function")
      throw new TypeError("Unknown value binding: " + name);
    if (initialized.has(name))
      throw new TypeError("Already initialized: " + name);
    Object.defineProperty(app[binding.owner], binding.key, {
      value,
      enumerable: true,
      writable: binding.kind !== "const",
      configurable: false,
    });
    initialized.add(name);
    return value;
  };
  app.installCompatibility = (target) => {
    if (compatibility.has(target)) return;
    const previous = new Map();
    for (const binding of bindings.values()) {
      previous.set(
        binding.name,
        Object.getOwnPropertyDescriptor(target, binding.name),
      );
      Object.defineProperty(target, binding.name, {
        configurable: true,
        get: () => app[binding.owner][binding.key],
        set:
          binding.kind === "const"
            ? undefined
            : (value) => {
                app[binding.owner][binding.key] = value;
              },
      });
    }
    compatibility.set(target, previous);
  };
  app.removeCompatibility = (target) => {
    const previous = compatibility.get(target);
    if (!previous) return;
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(target, name, descriptor);
      else delete target[name];
    }
    compatibility.delete(target);
  };
  app.finalize = () => {
    for (const binding of bindings.values()) {
      if (binding.kind !== "function" && !initialized.has(binding.name))
        throw new TypeError("Uninitialized binding: " + binding.name);
      if (
        binding.kind === "function" &&
        typeof app[binding.owner][binding.key] !== "function"
      )
        throw new TypeError("Missing module function: " + binding.name);
    }
    if (campaignAuthority) Object.seal(app.campaign);
    app.ready = true;
  };
  return app;
}
