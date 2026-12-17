import test from 'node:test';
import assert from 'node:assert/strict';
import {createGravityKernel,centerBarycentric,barycenter,vec,sweptSphereTime} from '../assets/universe/physics.mjs';
import {entityId,indexEntities,createSimulationClock} from '../assets/universe/contracts.mjs';
const body=(mass,p,v,r=.1)=>({mass,p:vec(...p),v:vec(...v),physicalRadius:r});
const mag=v=>Math.hypot(v.x,v.y,v.z);
const separation=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y,a.p.z-b.p.z);
const duration=(kernel,bodies,t,dt)=>{
  const n=Math.ceil(t/dt),h=t/n;
  for(let i=0;i<n;i++)kernel.step(bodies,h);
};
const G=65;
test('equal-mass inclined binary: barycentric momentum, stable separation, energy',()=>{
  const k=createGravityKernel({G}),r=10,speed=Math.sqrt(G*2/r)/2,inc=.7;
  const bs=[body(1,[-r/2,0,0],[0,-speed*Math.sin(inc),-speed*Math.cos(inc)]),body(1,[r/2,0,0],[0,speed*Math.sin(inc),speed*Math.cos(inc)])];
  const period=2*Math.PI*Math.sqrt(r**3/(G*2)),initial=k.energy(bs);
  duration(k,bs,period*4,1/480);
  assert.ok(Math.abs(separation(...bs)-r)<.0001);
  assert.ok(Math.abs((k.energy(bs)-initial)/initial)<1e-7);
  assert.ok(mag(barycenter(bs).p)<1e-11);
  assert.ok(mag(barycenter(bs).v)<1e-11);
});
test('eccentric inclined orbit and convergence as substep shrinks',()=>{
  const k=createGravityKernel({G}),ecc=.52,a=15,r=a*(1-ecc),m=1.001,inc=.6;
  const v=Math.sqrt(G*m*(2/r-1/a)),period=2*Math.PI*Math.sqrt(a**3/(G*m));
  const make=()=>{const b=[body(1,[0,0,0],[0,0,0]),body(.001,[r,0,0],[0,v*Math.sin(inc),v*Math.cos(inc)])];centerBarycentric(b);return b;};
  const initial=make(),ref=make(),coarse=make(),fine=make();
  duration(k,ref,period,1/1400);duration(k,coarse,period,1/30);duration(k,fine,period,1/120);
  const error=(b)=>Math.hypot(b[1].p.x-ref[1].p.x,b[1].p.y-ref[1].p.y,b[1].p.z-ref[1].p.z);
  assert.ok(error(fine)<error(coarse)/8);
  assert.ok(Math.abs(separation(...ref)-r)<.0001);
  const mid=make();duration(k,mid,period/4,1/240);assert.ok(Math.abs(mid[1].p.y)>1);
  assert.ok(separation(...mid)>r*1.5);
  assert.ok(Math.abs((k.energy(fine)-k.energy(initial))/k.energy(initial))<.0001);
});
test('three mutually attracting stars preserve barycenter and momentum',()=>{
  const k=createGravityKernel({G}),R=12,mass=1,speed=Math.sqrt(G*mass/(Math.sqrt(3)*R));
  const bs=Array.from({length:3},(_,i)=>{const t=i*2*Math.PI/3;return body(mass,[R*Math.cos(t),0,R*Math.sin(t)],[-speed*Math.sin(t),0,speed*Math.cos(t)]);});
  centerBarycentric(bs);const e=k.energy(bs);
  duration(k,bs,10,1/240);
  assert.ok(Math.abs((k.energy(bs)-e)/e)<1e-7);
  assert.ok(mag(barycenter(bs).p)<1e-10);
  assert.ok(mag(barycenter(bs).v)<1e-11);
});
test('debris trajectory is 3-dimensional, visual size irrelevant',()=>{
  const k=createGravityKernel({G}),bs=[body(1,[0,0,0],[0,0,0],.01)];
  bs[0].size=5000;bs[0].mesh={position:vec(1000,1000,1000)};
  const particle={...body(0,[10,2,0],[0,0,2.4]),alive:true};
  for(let i=0;i<200;i++)k.step(bs,1/240,[particle]);
  assert.equal(particle.alive,true);
  assert.ok(particle.p.y<2&&particle.p.z>1);
  assert.deepEqual(bs[0].mesh.position,vec(1000,1000,1000));
  assert.equal(bs[0].mass,1);
});
test('swept collisions choose earliest physical body, conserve capture mass/momentum',()=>{
  const k=createGravityKernel({G:0}),far=body(4,[6,0,0],[0,0,0],.5),near=body(4,[2,0,0],[0,0,0],.5);
  const p={...body(1,[0,0,0],[10,0,0]),alive:true};
  const result=k.step([far,near],1,[p]);
  assert.equal(result.captured,1);assert.equal(p.alive,false);
  assert.equal(far.mass,4);assert.equal(near.mass,5);assert.equal(near.v.x,2);
  assert.ok(Math.abs(near.physicalRadius-.5*Math.cbrt(5/4))<1e-12);
  assert.equal(k.step([far,near],.1,[p]).captured,0,'captured debris cannot accrete twice');
  assert.equal(sweptSphereTime(vec(-2,0,0),vec(2,0,0),1),.25);
  assert.equal(sweptSphereTime(vec(-2,2,0),vec(2,2,0),1),Infinity);
});
test('capture toggle and massless debris',()=>{
  const k=createGravityKernel({G:0}),b=body(1,[0,0,0],[0,0,0],1),p={...body(0,[-2,0,0],[4,0,0]),alive:true};
  assert.equal(k.step([b],1,[p],{accrete:false}).captured,0);
  p.p=vec(-2,0,0);assert.equal(k.step([b],1,[p]).captured,1);
  assert.equal(b.mass,1);assert.equal(b.physicalRadius,1);
});
test('coincident softened bodies stay finite; invalid configuration rejected',()=>{
  const k=createGravityKernel({G,softening:.01}),bs=[body(1,[0,0,0],[0,0,0]),body(1,[0,0,0],[0,0,0])];
  k.step(bs,.01);assert.ok(Number.isFinite(k.energy(bs)));
  assert.throws(()=>k.step(bs,0),RangeError);
  assert.throws(()=>createGravityKernel({G:-1}),RangeError);
});
test('IDs separate systems, categories, types and ambiguous delimiter strings',()=>{
  const id=entityId(7,'planet',2);
  for(const other of [entityId(8,'planet',2),entityId(7,'station',2),entityId(7,'planet','2'),entityId('7','planet',2)])assert.notEqual(id,other);
  assert.notEqual(entityId('a:b','c','d'),entityId('a','b:c','d'));
  const original={id,p:vec()};const index=indexEntities([original]);
  assert.equal(index.get(id),original);original.p.x=17;assert.equal(index.get(id).p.x,17);
  assert.throws(()=>indexEntities([original,{...original}]),/Duplicate/);
  assert.throws(()=>entityId(7,'',1));assert.throws(()=>entityId(7,'planet',NaN));
});
test('clock deterministic independent of frame grouping; pauses and pace changes',()=>{
  const a=createSimulationClock(),b=createSimulationClock();let ticks=0;
  const options={stepSeconds:.01,maxSubsteps:100};
  for(let i=0;i<100;i++)a.advance(.01,options,()=>ticks++);
  b.advance(1,options,()=>{});
  assert.ok(Math.abs(a.time-b.time)<1e-12);assert.equal(ticks,100);
  a.advance(10,{...options,paused:true},()=>assert.fail('paused'));
  assert.ok(Math.abs(a.time-1)<1e-12);
  a.advance(.1,{...options,rate:2},()=>ticks++);
  assert.ok(Math.abs(a.time-1.2)<1e-12);
  const history=a.snapshot();a.advance(.2,options,()=>{});a.restore(history);
  assert.deepEqual(a.snapshot(),history);assert.throws(()=>a.restore({time:-1}),TypeError);
});
test('clock bounds step debt and reports unexecuted time; does not fake progress',()=>{
  const clock=createSimulationClock();let n=0;const r=clock.advance(10,{stepSeconds:.1,maxSubsteps:5},()=>n++);
  assert.equal(n,5);assert.equal(r.time,.5);assert.equal(r.backlog,.5);
  assert.ok(Math.abs(r.dropped-9)<1e-12);
  const before=clock.snapshot();
  assert.throws(()=>clock.advance(.1,{stepSeconds:.1},()=>{throw Error('step failed')}));
  assert.equal(clock.time,before.time);
});
