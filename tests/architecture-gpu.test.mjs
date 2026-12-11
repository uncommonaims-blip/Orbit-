import test from "node:test";
import assert from "node:assert/strict";
import { disposeThreeResources } from "../src/core/three-resources.js";
test("shared geometry, shader textures and cached textures are disposed once; failures do not skip the renderer",()=>{
 const counts=new Map();const resource=(name,extra={})=>({dispose(){counts.set(name,(counts.get(name)||0)+1);if(name==="broken")throw Error(name);},...extra});
 const texture=resource("texture",{isTexture:true}),cached=resource("cached",{isTexture:true}),geometry=resource("geometry"),broken=resource("broken");
 const material=resource("material",{map:texture,uniforms:{surface:{value:texture}}});
 const scene={traverse(fn){fn({geometry,material});fn({geometry,material:[material,broken]});}};
 const renderer={setAnimationLoop(fn){assert.equal(fn,null);counts.set("stopped",1);},dispose(){counts.set("renderer",1);}};
 assert.equal(disposeThreeResources(scene,renderer,[texture,cached]).length,1);
 for(const name of ["texture","cached","geometry","material","broken","stopped","renderer"])assert.equal(counts.get(name),1,name);
});
