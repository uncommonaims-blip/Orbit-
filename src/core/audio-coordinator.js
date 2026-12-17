/** Soundtrack policy and module FX ownership; synthesis and mixing remain in audio adapters. */
export class AudioCoordinator {
  #soundtrack = null;
  #themes = new Map();
  #resources = new Map();
  #serial = 0;
  #disposed = false;
  constructor({ embedded = false } = {}) { this.embedded = embedded; }
  get theme() { return [...this.#themes.values()].at(-1)?.theme ?? null; }
  get soundtrackOwner() { return this.#soundtrack?.owner ?? null; }
  get resourceCount() { return this.#resources.size; }
  claimSoundtrack(owner, adapter) {
    if (this.#disposed || this.embedded || !owner || !adapter) throw new Error("Soundtrack ownership unavailable");
    if (this.#soundtrack && this.#soundtrack.owner !== owner) throw new Error("Soundtrack already owned");
    const token = {owner, adapter}; this.#soundtrack = token;
    return () => { if (this.#soundtrack === token) this.#soundtrack = null; };
  }
  requestTheme(owner, theme) {
    if (this.#disposed || !owner || !["surface","liberation"].includes(theme)) throw new TypeError("Invalid soundtrack request");
    const token = ++this.#serial; this.#themes.set(token,{owner,theme});
    let released = false;
    return Object.freeze({release: () => { if (!released) {released = true; this.#themes.delete(token);} }});
  }
  track(owner, resource, kind = "fx") {
    if (!owner || !resource || !["fx","media"].includes(kind)) throw new TypeError("Invalid audio resource");
    const entry = {owner,resource,kind}; this.#resources.set(resource,entry);
    if (this.#disposed) { this.#close(entry); this.#resources.delete(resource); }
    return () => { if (this.#resources.get(resource) === entry) this.#resources.delete(resource); };
  }
  async suspend(owner) {
    const failures = [];
    for (const entry of this.#resources.values()) {
      if (entry.owner !== owner) continue;
      try { if (entry.kind === "media") entry.resource.pause(); else if (entry.resource.state !== "closed") await entry.resource.suspend(); }
      catch (error) { failures.push(error); }
    }
    return failures;
  }
  async #close(entry) {
    try {
      if (entry.kind === "media") { entry.resource.pause(); entry.resource.removeAttribute?.("src"); entry.resource.load?.(); }
      else if (entry.resource.state !== "closed") await entry.resource.close();
    } catch {}
  }
  async disposeOwner(owner) {
    for (const [key,entry] of [...this.#resources]) if (entry.owner === owner) {
      this.#resources.delete(key); await this.#close(entry);
    }
    for (const [key,value] of this.#themes) if (value.owner === owner) this.#themes.delete(key);
  }
  async dispose() {
    if (this.#disposed) return;
    this.#disposed = true;
    for (const owner of new Set([...this.#resources.values()].map(e=>e.owner))) await this.disposeOwner(owner);
    this.#themes.clear(); this.#soundtrack = null;
  }
}
