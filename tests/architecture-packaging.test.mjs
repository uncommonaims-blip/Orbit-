import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {stampModules} from '../scripts/module-packaging.mjs';
const revision='a'.repeat(40),other='b'.repeat(40);
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'orbit-modules-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));fs.mkdirSync(path.join(root,'src/core'),{recursive:true});fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,'index.html'),'<html><head></head><body><script type="module" src="./src/bootstrap.js"></script></body></html>');fs.writeFileSync(path.join(root,'assets/rover.html'),'<head></head><script type="module">import {value} from "../src/core/value.js";</script>');fs.writeFileSync(path.join(root,'src/bootstrap.js'),'import {value} from "./core/value.js"; import("../surface3d.js?mode=legacy#view");');fs.writeFileSync(path.join(root,'src/core/value.js'),'export const value=42;');fs.writeFileSync(path.join(root,'surface3d.js'),'import * as T from "https://cdn.example/three@0.170.0.js";');return root;}
test('prepared root, nested HTML and static/dynamic local imports share the exact build revision',t=>{
 const root=fixture(t),manifest=stampModules(root,revision);
 assert.equal(manifest.modules.length,3);assert.equal(manifest.html.length,2);
 assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),new RegExp('bootstrap\\.'+revision+'\\.js'));
 assert.match(fs.readFileSync(path.join(root,'assets/rover.html'),'utf8'),new RegExp('value\\.'+revision+'\\.js'));
 const boot=fs.readFileSync(path.join(root,'src/bootstrap.'+revision+'.js'),'utf8');assert.ok(boot.includes('./core/value.'+revision+'.js'));assert.ok(boot.includes('../surface3d.'+revision+'.js?mode=legacy#view'));
 assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/data-orbit-build/);
 assert.equal(fs.readFileSync(path.join(root,'src/core/value.js'),'utf8'),'export const value=42;','compatibility source remains available');
});
test('external pinned dependencies are unchanged by local module packaging',t=>{
 const root=fixture(t);stampModules(root,revision);assert.equal(fs.readFileSync(path.join(root,'surface3d.'+revision+'.js'),'utf8'),'import * as T from "https://cdn.example/three@0.170.0.js";');
});
test('same-revision packaging is idempotent and does not create doubly stamped filenames',t=>{
 const root=fixture(t),first=stampModules(root,revision),second=stampModules(root,revision);assert.deepEqual(second,first);assert.equal(fs.readdirSync(path.join(root,'src/core')).length,2);
});
test('a changed source or compiled module cannot silently reuse a prepared build',t=>{
 const root=fixture(t);stampModules(root,revision);fs.appendFileSync(path.join(root,'src/core/value.js'),'\n// changed');assert.throws(()=>stampModules(root,revision),/Source changed/);
 const second=fixture(t);stampModules(second,revision);fs.appendFileSync(path.join(second,'src/core/value.'+revision+'.js'),'\n// changed');assert.throws(()=>stampModules(second,revision),/Prepared file changed/);
});
test('changing revision requires a fresh site, and invalid revisions are rejected',t=>{
 const root=fixture(t);stampModules(root,revision);assert.throws(()=>stampModules(root,other),/fresh site/);assert.throws(()=>stampModules(root,'main'),/immutable source SHA/);
});
test('missing local module dependencies block packaging rather than producing a broken artifact',t=>{
 const root=fixture(t);fs.writeFileSync(path.join(root,'src/bootstrap.js'),'import "./missing.js";');assert.throws(()=>stampModules(root,revision),/Unpackaged local module dependency/);
});

test('a child-realm protocol URL is revision-bound and missing local URLs fail closed',t=>{
 const root=fixture(t);fs.writeFileSync(path.join(root,'src/bootstrap.js'),'const bridge=new URL("./core/value.js?child=1#protocol",import.meta.url);');
 stampModules(root,revision);
 assert.ok(fs.readFileSync(path.join(root,'src/bootstrap.'+revision+'.js'),'utf8').includes('./core/value.'+revision+'.js?child=1#protocol'));
 const missing=fixture(t);fs.writeFileSync(path.join(missing,'src/bootstrap.js'),'const bridge=new URL("./core/missing.js",import.meta.url);');
 assert.throws(()=>stampModules(missing,revision),/Unpackaged local module URL/);
});
