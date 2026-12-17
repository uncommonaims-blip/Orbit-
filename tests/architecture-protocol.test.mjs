import test from "node:test";
import assert from "node:assert/strict";
import "../src/core/module-protocol.js";
const P = globalThis.OrbitProtocol;
function fixture(options = {}) {
  const local = new EventTarget(), outgoing = [], received = [];
  const peer = {postMessage(data, origin) {outgoing.push({data, origin});}};
  const channel = P.createChannel({local, peer, origin:"https://orbit.example", session:"session-1", revision:"build-1", receive:["orbit-ready", "orbit-destination"], onMessage:p=>received.push(p), ...options});
  const dispatch = (data, extra = {}) => {
    const event = new Event("message"); Object.assign(event,{data, source:peer, origin:"https://orbit.example", ...extra}); local.dispatchEvent(event);
  };
  const ready = {channel:"orbit-module", version:1, session:"session-1", revision:"build-1", type:"orbit-ready", payload:{}};
  return {channel, dispatch, ready, outgoing, received, peer};
}
test("valid same-session messages pass and sends use a fixed origin and schema", () => {
  const f = fixture(); f.dispatch(f.ready); assert.deepEqual(f.received,[{type:"orbit-ready"}]);
  f.channel.send("orbit-active",{active:false}); assert.equal(f.outgoing[0].origin,"https://orbit.example");
  assert.equal(f.outgoing[0].data.session,"session-1"); assert.equal(f.outgoing[0].data.payload.active,false);
  f.channel.close();
});
test("foreign origin/source, stale session/revision, wrong version and malformed data are ignored", () => {
  const f=fixture();
  f.dispatch(f.ready,{origin:"https://foreign.example"}); f.dispatch(f.ready,{source:{}});
  for(const delta of [{session:"old"},{revision:"old"},{version:2},{payload:{extra:true}},{channel:"wrong"},{unexpected:1}])f.dispatch({...f.ready,...delta});
  for(const value of [null,[],{}, "orbit-ready", {type:"orbit-ready"}, {...f.ready,type:"orbit-active",payload:{active:true}}])f.dispatch(value);
  assert.deepEqual(f.received,[]); assert.equal(f.channel.accepted,0); f.channel.close();
});
test("schemas reject ambiguous missions, nonfinite values, prototype-like types and reserved payload keys", () => {
  const f=fixture();
  for(const [type,payload]of [["__proto__",{}],["orbit-active",{active:1}],["orbit-ready",{type:"orbit-liberated"}],
    ["orbit-destination",{name:"X",infection:NaN,mode:"liberation",id:"1:0"}],
    ["orbit-destination",{name:"X",infection:0,mode:"unknown",id:"1:0"}],
    ["orbit-mission-applied",{id:"1:0",mode:"liberation",colonies:-1}]])assert.throws(()=>f.channel.send(type,payload),TypeError);
  f.channel.close();
});
test("closing removes receiver and prevents further sends", () => {
  const f=fixture(); f.channel.close(); f.channel.close(); f.dispatch(f.ready);
  assert.equal(f.channel.send("orbit-ready"),false); assert.deepEqual(f.received,[]); assert.deepEqual(f.outgoing,[]);
});
test("explicit legacy mode supports old cached parents without weakening session channels", () => {
  const f=fixture({legacy:true}); f.dispatch({type:"orbit-ready"}); assert.equal(f.received.length,1);
  f.dispatch(f.ready); assert.equal(f.received.length,1); f.channel.send("orbit-active",{active:true});
  assert.deepEqual(f.outgoing[0].data,{type:"orbit-active",active:true}); f.channel.close();
  assert.throws(()=>fixture({origin:"*"}),TypeError);
});
