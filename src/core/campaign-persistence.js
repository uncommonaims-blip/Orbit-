/** The existing v1 wire contract. Unknown data is retained rather than migrated away. */
export const CAMPAIGN_KEY = "orbit.campaign.v1";
export const BACKUP_KEY = CAMPAIGN_KEY + ".backup";
export const DAMAGED_KEY = CAMPAIGN_KEY + ".damaged";
export const CAMPAIGN_FIELDS = Object.freeze([
  "quantumCharges",
  "systemNumber",
  "inverseUniverse",
  "planets",
  "elapsed",
  "sunAbsorbed",
  "crystalState",
  "chronoCharges",
  "conquestCount",
  "systemsConquered",
  "beacons",
  "beaconSerial",
  "cameraZoom",
  "cameraX",
  "cameraY",
]);
const fieldSet = new Set(CAMPAIGN_FIELDS);
const numberDefaults = Object.freeze({
  quantumCharges: 5,
  systemNumber: 1,
  elapsed: 0,
  sunAbsorbed: 0,
  chronoCharges: 5,
  conquestCount: 0,
  systemsConquered: 0,
  beaconSerial: 0,
});
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const finite = (v) => typeof v === "number" && Number.isFinite(v);

export function decodeCampaignV1(raw, defaults = {}) {
  try {
    if (typeof raw !== "string") return { ok: false, reason: "missing" };
    const value = JSON.parse(raw);
    if (
      !record(value) ||
      !Array.isArray(value.planets) ||
      !value.planets.length
    )
      return { ok: false, reason: "invalid-planets" };
    const ids = new Set();
    for (const planet of value.planets) {
      if (
        !record(planet) ||
        !["number", "string"].includes(typeof planet.id) ||
        !finite(planet.units) ||
        typeof planet.owner !== "string"
      )
        return { ok: false, reason: "invalid-planet" };
      const id = typeof planet.id + ":" + planet.id;
      if (ids.has(id)) return { ok: false, reason: "duplicate-planet" };
      ids.add(id);
    }
    const normalized = { ...value };
    for (const [key, fallback] of Object.entries(numberDefaults)) {
      const n =
        value[key] === undefined ? (defaults[key] ?? fallback) : value[key];
      if (!finite(n)) return { ok: false, reason: "invalid-" + key };
      normalized[key] = n;
    }
    if (
      !Number.isInteger(normalized.systemNumber) ||
      normalized.systemNumber < 1
    )
      return { ok: false, reason: "invalid-systemNumber" };
    if (
      value.inverseUniverse !== undefined &&
      typeof value.inverseUniverse !== "boolean"
    )
      return { ok: false, reason: "invalid-inverseUniverse" };
    normalized.inverseUniverse = value.inverseUniverse ?? false;
    const crystal =
      value.crystalState === undefined
        ? (defaults.crystalState ?? {})
        : value.crystalState;
    if (!record(crystal)) return { ok: false, reason: "invalid-crystalState" };
    normalized.crystalState = {
      stock: 0,
      energy: 0,
      sites: {},
      systems: {},
      surplus: 0,
      ...crystal,
    };
    if (
      !finite(normalized.crystalState.stock) ||
      !finite(normalized.crystalState.energy)
    )
      return { ok: false, reason: "invalid-crystal-balance" };
    normalized.beacons = value.beacons ?? [];
    if (
      !Array.isArray(normalized.beacons) ||
      normalized.beacons.some((v) => !Array.isArray(v) || v.length !== 2)
    )
      return { ok: false, reason: "invalid-beacons" };
    // Restore has always homed the camera; a broken view must not discard valid campaign progress.
    for (const [key, fallback] of Object.entries({
      cameraZoom: 1,
      cameraX: 0,
      cameraY: 0,
    }))
      normalized[key] = finite(value[key]) ? value[key] : fallback;
    return {
      ok: true,
      value: normalized,
      extensions: Object.fromEntries(
        Object.entries(value).filter(([key]) => !fieldSet.has(key)),
      ),
    };
  } catch (error) {
    return { ok: false, reason: "malformed-json", error };
  }
}

export function encodeCampaignV1(snapshot, extensions = {}, defaults = {}) {
  try {
    const parsed = decodeCampaignV1(
      JSON.stringify({ ...extensions, ...snapshot }),
      defaults,
    );
    if (!parsed.ok) return parsed;
    return { ok: true, raw: JSON.stringify(parsed.value) };
  } catch (error) {
    return { ok: false, reason: "serialization-failed", error };
  }
}

/** A single-key atomic primary write with a last-known-valid recovery copy. */
export function createCampaignRepository({ storage, onStatus = () => {} }) {
  let extensions = {},
    blocked = false,
    status = { state: "idle" };
  const resolve = () => (typeof storage === "function" ? storage() : storage);
  const emit = (next) => {
    status = Object.freeze(next);
    try {
      onStatus(status);
    } catch {}
    return status;
  };
  return Object.freeze({
    get status() {
      return status;
    },
    load(defaults = {}) {
      try {
        const target = resolve(),
          primary = target.getItem(CAMPAIGN_KEY);
        const parsed = decodeCampaignV1(primary, defaults);
        if (parsed.ok) {
          extensions = parsed.extensions;
          blocked = false;
          emit({ state: "loaded", source: "primary" });
          return { ...parsed, source: "primary" };
        }
        const backup = target.getItem(BACKUP_KEY),
          recovered = decodeCampaignV1(backup, defaults);
        if (recovered.ok) {
          extensions = recovered.extensions;
          blocked = false;
          emit({
            state: "recovered",
            source: "backup",
            primaryReason: parsed.reason,
          });
          return { ...recovered, source: "backup" };
        }
        blocked = primary !== null || backup !== null;
        emit({
          state: blocked ? "unrecoverable" : "empty",
          primaryReason: parsed.reason,
          backupReason: recovered.reason,
        });
        return { ok: false, reason: status.state };
      } catch (error) {
        emit({ state: "unavailable", error });
        return { ok: false, reason: "storage-unavailable", error };
      }
    },
    save(snapshot, defaults = {}) {
      if (blocked) {
        emit({ state: "protected", reason: "unrecoverable-save-preserved" });
        return { ok: false, reason: "unrecoverable-save-preserved" };
      }
      const encoded = encodeCampaignV1(snapshot, extensions, defaults);
      if (!encoded.ok) {
        emit({ state: "invalid-snapshot", reason: encoded.reason });
        return encoded;
      }
      try {
        const target = resolve(),
          previous = target.getItem(CAMPAIGN_KEY);
        let backupAvailable = false;
        if (decodeCampaignV1(previous, defaults).ok) {
          try {
            target.setItem(BACKUP_KEY, previous);
            backupAvailable = true;
          } catch {}
        }
        target.setItem(CAMPAIGN_KEY, encoded.raw);
        emit({ state: "saved", backupAvailable });
        return { ok: true, backupAvailable };
      } catch (error) {
        emit({ state: "write-failed", error });
        return { ok: false, reason: "storage-write-failed", error };
      }
    },
    allowNewCampaign() {
      if (!blocked) return true;
      try {
        const target = resolve(),
          raw = target.getItem(CAMPAIGN_KEY) ?? target.getItem(BACKUP_KEY);
        if (raw !== null) target.setItem(DAMAGED_KEY, raw);
        blocked = false;
        extensions = {};
        emit({ state: "new-campaign-authorized" });
        return true;
      } catch (error) {
        emit({ state: "archive-failed", error });
        return false;
      }
    },
  });
}
