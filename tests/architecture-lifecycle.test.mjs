import test from "node:test";
import assert from "node:assert/strict";
import { ResourceScope } from "../src/core/resource-scope.js";
import { ModuleLifecycle } from "../src/core/module-lifecycle.js";

test("scope removes listeners, timers and frames; disposal is idempotent and exhaustive", () => {
  const jobs = new Map(); let serial = 0, calls = 0;
  const clock = {
    setTimeout(fn) { jobs.set(++serial, fn); return serial; }, clearTimeout(id) { jobs.delete(id); },
    setInterval(fn) { jobs.set(++serial, fn); return serial; }, clearInterval(id) { jobs.delete(id); },
    requestAnimationFrame(fn) { jobs.set(++serial, fn); return serial; }, cancelAnimationFrame(id) { jobs.delete(id); },
  };
  const target = new EventTarget(), scope = new ResourceScope();
  scope.listen(target, "tick", () => calls++);
  scope.timeout(() => calls++, 10, clock); scope.interval(() => calls++, 10, clock);
  scope.frame(() => calls++, clock);
  const late = [...jobs.values()];
  scope.own(() => { calls++; }); scope.own(() => { throw Error("cleanup failure"); });
  assert.equal(scope.size, 6); assert.equal(scope.dispose().length, 1);
  assert.equal(scope.size, 0); assert.equal(jobs.size, 0);
  target.dispatchEvent(new Event("tick")); late.forEach(fn => fn());
  assert.equal(calls, 1); assert.deepEqual(scope.dispose(), []);
  scope.own(() => calls++); assert.equal(calls, 2);
});
test("completed timeout and frame cease retaining resources", () => {
  const jobs = []; const clock = {setTimeout(fn) {jobs.push(fn);}, clearTimeout() {}, requestAnimationFrame(fn) {jobs.push(fn);}, cancelAnimationFrame() {}};
  const scope = new ResourceScope(); scope.timeout(() => {}, 1, clock); scope.frame(() => {}, clock);
  jobs.forEach(fn => fn()); assert.equal(scope.size, 0); scope.dispose();
});
test("one initialization, idempotent activation and suspension, final disposal", async () => {
  let init = 0, active = 0, suspended = 0, cleaned = 0;
  const module = new ModuleLifecycle({initialize({scope}) { init++; scope.own(() => cleaned++); }, activate() {active++;}, suspend() {suspended++;}});
  const p = module.initialize(); assert.equal(module.initialize(), p); await p;
  assert.equal(init, 1); assert.equal(module.state, "ready");
  assert.equal(module.activate(), true); assert.equal(module.activate(), false);
  assert.equal(module.suspend(), true); assert.equal(module.suspend(), false);
  await module.initialize(); module.activate(); module.dispose(); module.dispose();
  assert.equal(active, 2); assert.equal(suspended, 2); assert.equal(cleaned, 1);
  await assert.rejects(module.initialize(), /disposed/);
});
test("failed initialization can retry with a fresh scope and generation", async () => {
  let attempts = 0, cleaned = 0;
  const module = new ModuleLifecycle({initialize({scope}) { scope.own(() => cleaned++); if (++attempts === 1) throw Error("physics"); }});
  await assert.rejects(module.initialize(), /physics/); const old = module.scope;
  assert.equal(module.state, "failed"); assert.equal(old.disposed, true);
  await module.initialize(); assert.notEqual(module.scope, old); assert.equal(module.state, "ready");
  module.dispose(); assert.equal(cleaned, 2);
});
test("deadline and disposal reject pending initialization; late completion cannot revive a module", async () => {
  let resolve;
  const module = new ModuleLifecycle({initialize() {return new Promise(r => {resolve = r;});}}, {timeout: 5});
  await assert.rejects(module.initialize(), /timeout/); resolve(); await Promise.resolve();
  assert.equal(module.state, "failed"); module.dispose();
  let late; const disposed = new ModuleLifecycle({initialize() {return new Promise(r => {late = r;});}});
  const pending = disposed.initialize(); await Promise.resolve(); disposed.dispose();
  await assert.rejects(pending, /disposed/); late(); await Promise.resolve();
  assert.equal(disposed.state, "disposed"); assert.equal(disposed.scope.size, 0);
});
