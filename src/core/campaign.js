/** Authoritative campaign storage. Persistence selects its own explicit projection. */
export function createCampaign(fields) {
  const allowed = new Set(fields);
  const state = Object.create(null);
  return Object.freeze({
    state,
    replace(values) {
      for (const key of Object.keys(values)) {
        if (!allowed.has(key))
          throw new TypeError("Unknown campaign field: " + key);
      }
      for (const [key, value] of Object.entries(values)) {
        const descriptor = Object.getOwnPropertyDescriptor(state, key);
        if (
          descriptor?.writable === false &&
          !descriptor.set &&
          !Object.is(state[key], value)
        )
          throw new TypeError("Read-only campaign field: " + key);
      }
      // Preflight all fields before mutating; retain the authoritative root identity.
      for (const [key, value] of Object.entries(values))
        if (!Object.is(state[key], value)) state[key] = value;
      return state;
    },
    capture(keys) {
      if (!Array.isArray(keys))
        throw new TypeError("A snapshot requires explicit fields");
      for (const key of keys)
        if (!allowed.has(key))
          throw new TypeError("Unknown campaign field: " + key);
      return structuredClone(
        Object.fromEntries(keys.map((key) => [key, state[key]])),
      );
    },
  });
}
