import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ResourceScope } from "../src/core/resource-scope.js";
import { createScheduling } from "../src/core/scheduling.js";
import { bindings } from "../src/core/bindings.js";
test("strategic simulation and scheduler have no DOM access or text writes", () => {
 for(const path of ["src/strategic/simulation.js","src/strategic/scheduler.js"]){
  const source=fs.readFileSync(path,"utf8");assert.doesNotMatch(source,/\bdocument\b|\.(?:textContent|innerHTML|classList)\b/,path);
 }
});
test("R77 scheduler dispatches input, simulation and camera phases without implementing them",()=>{
 const source=fs.readFileSync("src/rover/scheduler.js","utf8");
 assert.ok(source.length<4000);assert.doesNotMatch(source,/\bdocument\b|new roverContext\.dependencies\.T/);
 for(const phase of ["drivingDemand(dt)","driveFrame(dt,demand)","syncVehicle(dt)","updateGroundCamera(dt)","updateStatistics()"])assert.ok(source.includes(phase),phase);
});
test("visual capture waves and horizon transitions have their authoritative responsibility",()=>{
 assert.equal(bindings.find(b=>b.name==="captureWaves").owner,"render");
 assert.equal(bindings.find(b=>b.name==="horizonFrame").owner,"orbital");
});
test("shared scheduling ports preserve arguments and exhaust owned callbacks",()=>{
 const calls=[],timers=new Map();let serial=0;
 const clock={setTimeout(fn){timers.set(++serial,fn);return serial;},clearTimeout(id){timers.delete(id);},
 setInterval(fn){timers.set(++serial,fn);return serial;},clearInterval(id){timers.delete(id);},
 requestAnimationFrame(fn){timers.set(++serial,fn);return serial;},cancelAnimationFrame(id){timers.delete(id);},
 addEventListener(){},removeEventListener(){}};
 const scope=new ResourceScope(),schedule=createScheduling(scope,clock);
 schedule.setTimeout((a,b)=>calls.push(a+b),10,2,3);timers.get(1)();assert.deepEqual(calls,[5]);
 const stop=schedule.setInterval(()=>calls.push(9),10);schedule.clearInterval(stop);
 schedule.requestAnimationFrame(()=>calls.push(10));scope.dispose();assert.equal(scope.size,0);
 // Completed one-shot callbacks are not retained by the scope, and stale delivery is guarded.
 timers.get(1)?.();assert.deepEqual(calls,[5]);
});
