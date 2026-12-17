import { ResourceScope } from "./resource-scope.js";

/** Bounded initialization and generation guards prevent stale asynchronous activation. */
export class ModuleLifecycle {
  #state = "new";
  #generation = 0;
  #pending = null;
  #controller = null;
  #scope = null;
  #hooks;
  #timeout;
  #cancelWait = null;
  constructor(hooks = {}, { timeout = 90000 } = {}) {
    this.#hooks = hooks; this.#timeout = timeout; this.failure = null;
  }
  get state() { return this.#state; }
  get scope() { return this.#scope; }
  get generation() { return this.#generation; }
  initialize() {
    if (this.#state === "disposed") return Promise.reject(new Error("Module disposed"));
    if (this.#pending) return this.#pending;
    if (["ready", "active", "suspended"].includes(this.#state)) return Promise.resolve(this);
    this.#scope?.dispose();
    const scope = this.#scope = new ResourceScope();
    const controller = this.#controller = new AbortController();
    const generation = ++this.#generation;
    this.failure = null; this.#state = "initializing";
    let rejectWait;
    const stopped = new Promise((_, reject) => { rejectWait = reject; });
    const cancelTimeout = scope.timeout(() => rejectWait(new Error("Module initialization timeout")), this.#timeout);
    this.#cancelWait = rejectWait;
    const operation = Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new Error("Module initialization cancelled");
      return this.#hooks.initialize?.({ scope, signal: controller.signal, generation });
    });
    const pending = Promise.race([operation, stopped]).then(() => {
      if (generation !== this.#generation || controller.signal.aborted) throw new Error("Stale module initialization");
      cancelTimeout(); this.#state = "ready"; return this;
    }).catch(error => {
      if (generation === this.#generation && this.#state !== "disposed") {
        this.failure = error; this.#state = "failed"; controller.abort(); scope.dispose();
        this.#hooks.failure?.(error);
      }
      throw error;
    }).finally(() => {
      if (this.#pending === pending) { this.#pending = null; this.#cancelWait = null; }
    });
    this.#pending = pending;
    return pending;
  }
  activate() {
    if (this.#state === "active") return false;
    if (!["ready", "suspended"].includes(this.#state)) throw new Error("Module not ready");
    this.#hooks.activate?.(); this.#state = "active"; return true;
  }
  suspend() {
    if (this.#state !== "active") return false;
    this.#hooks.suspend?.(); this.#state = "suspended"; return true;
  }
  fail(error) {
    if (["disposed", "failed"].includes(this.#state)) return false;
    this.failure = error; this.#state = "failed"; ++this.#generation;
    this.#controller?.abort(); this.#cancelWait?.(error); this.#scope?.dispose();
    this.#hooks.failure?.(error); return true;
  }
  dispose() {
    if (this.#state === "disposed") return false;
    const active = this.#state === "active";
    this.#state = "disposed"; ++this.#generation;
    this.#controller?.abort(); this.#cancelWait?.(new Error("Module disposed"));
    try { if (active) this.#hooks.suspend?.(); }
    finally { try { this.#hooks.dispose?.(); } finally { this.#scope?.dispose(); } }
    return true;
  }
}
