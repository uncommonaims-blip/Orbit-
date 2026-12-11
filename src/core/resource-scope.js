/** Every module owns its callbacks and resources through one disposable scope. */
export class ResourceScope {
  #closed = false;
  #cleanups = new Set();
  get disposed() { return this.#closed; }
  get size() { return this.#cleanups.size; }
  own(cleanup) {
    if (typeof cleanup !== "function") throw new TypeError("Cleanup must be a function");
    if (this.#closed) { cleanup(); return () => {}; }
    this.#cleanups.add(cleanup);
    return () => this.#cleanups.delete(cleanup);
  }
  guard(callback) {
    return (...args) => { if (!this.#closed) return callback(...args); };
  }
  listen(target, type, callback, options) {
    const guarded = this.guard(callback);
    target.addEventListener(type, guarded, options);
    const cleanup = () => target.removeEventListener(type, guarded, options);
    const forget = this.own(cleanup);
    return () => { cleanup(); forget(); };
  }
  timeout(callback, delay, clock = globalThis) {
    let forget = () => {};
    const id = clock.setTimeout(() => { forget(); if (!this.#closed) callback(); }, delay);
    const cleanup = () => clock.clearTimeout(id);
    forget = this.own(cleanup);
    return () => { cleanup(); forget(); };
  }
  interval(callback, delay, clock = globalThis) {
    const id = clock.setInterval(this.guard(callback), delay);
    const cleanup = () => clock.clearInterval(id);
    const forget = this.own(cleanup);
    return () => { cleanup(); forget(); };
  }
  frame(callback, clock = globalThis) {
    let forget = () => {};
    const id = clock.requestAnimationFrame(time => { forget(); if (!this.#closed) callback(time); });
    const cleanup = () => clock.cancelAnimationFrame(id);
    forget = this.own(cleanup);
    return () => { cleanup(); forget(); };
  }
  dispose() {
    if (this.#closed) return [];
    this.#closed = true;
    const errors = [];
    for (const cleanup of [...this.#cleanups].reverse()) {
      try { cleanup(); } catch (error) { errors.push(error); }
    }
    this.#cleanups.clear();
    return errors;
  }
}
