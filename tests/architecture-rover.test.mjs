import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createContext } from "../src/core/context.js";
import { bindings } from "../src/rover/bindings.js";
test("R77 has explicit owners and no second campaign authority", () => {
  assert.equal(bindings.length, 486); assert.equal(new Set(bindings.map(b=>b.name)).size,486);
  const app=createContext(bindings,{campaignAuthority:false});
  assert.equal(app.campaignStore,null); assert.equal(Object.hasOwn(app,"campaign"),false);
  const b=bindings.find(b=>b.name==="physics"); assert.equal(b.owner,"physics");
  for(const field of ["T","GLTFLoader","MeshoptDecoder"])assert.equal(bindings.find(b=>b.name===field).owner,"dependencies");
});
test("R77 HTML preserves document-relative assets and boots the extracted module", () => {
  const html=fs.readFileSync("assets/R77_rapier_lab.html","utf8");
  assert.ok(html.includes('from "../src/rover/bootstrap.js"'));
  assert.ok(html.includes("const roverContext = await bootRover();"));
  assert.ok(!html.includes("function winchStep("));
  assert.ok(html.includes("./R77_geometry_v25_meshopt.glb"));
});
