/** Shared GPU teardown without importing or changing a Three version. */
export function disposeThreeResources(scene, renderer, extras = []) {
  const resources = new Set(), errors = [];
  const add = value => {if (value && typeof value.dispose === "function") resources.add(value);};
  scene?.traverse(object => {
    add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) add(value);
      for (const uniform of Object.values(material.uniforms || {})) if (uniform?.value?.isTexture) add(uniform.value);
      add(material);
    }
  });
  extras.forEach(add);
  for (const resource of resources) {try {resource.dispose();} catch (error) {errors.push(error);}}
  try {renderer?.setAnimationLoop?.(null);} catch (error) {errors.push(error);}
  try {renderer?.dispose();} catch (error) {errors.push(error);}
  return errors;
}
