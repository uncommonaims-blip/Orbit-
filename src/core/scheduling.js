/** Browser-shaped scheduling ports backed by disposable ownership. Handles are cancellation functions. */
export function createScheduling(scope, windowObject = globalThis) {
  const cancel = (handle, fallback) => {if (typeof handle === "function") handle(); else fallback.call(windowObject,handle);};
  return Object.freeze({
    requestAnimationFrame: callback => scope.frame(callback,windowObject),
    setTimeout: (callback,delay,...args) => scope.timeout(()=>callback(...args),delay,windowObject),
    clearTimeout: handle => cancel(handle,windowObject.clearTimeout),
    setInterval: (callback,delay,...args) => scope.interval(()=>callback(...args),delay,windowObject),
    clearInterval: handle => cancel(handle,windowObject.clearInterval),
    addEventListener: (...args) => scope.listen(windowObject,...args),
  });
}
