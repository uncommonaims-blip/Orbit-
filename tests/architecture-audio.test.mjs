import test from "node:test";
import assert from "node:assert/strict";
import { AudioCoordinator } from "../src/core/audio-coordinator.js";
test("one soundtrack owner; embedded engines cannot start independent music", () => {
  const audio=new AudioCoordinator(); const release=audio.claimSoundtrack("strategic",{});
  assert.equal(audio.soundtrackOwner,"strategic"); assert.throws(()=>audio.claimSoundtrack("rover",{}),/already owned/);
  release(); assert.equal(audio.soundtrackOwner,null);
  assert.throws(()=>new AudioCoordinator({embedded:true}).claimSoundtrack("rover",{}),/unavailable/);
});
test("stale releases cannot clear a newer module theme; repeated release is safe", () => {
  const audio=new AudioCoordinator(), old=audio.requestTheme("rover-1","surface"), next=audio.requestTheme("rover-2","liberation");
  assert.equal(audio.theme,"liberation"); old.release(); old.release(); assert.equal(audio.theme,"liberation");
  next.release(); assert.equal(audio.theme,null);
});
test("suspension affects only owned FX/media; disposal closes every owned context", async () => {
  const audio=new AudioCoordinator(); let suspended=0, closed=0, paused=0;
  const context={state:"running",async suspend(){suspended++;this.state="suspended";},async close(){closed++;this.state="closed";}};
  const other={state:"running",async suspend(){throw Error("wrong owner");},async close(){}};
  audio.claimSoundtrack("strategic",{context:()=>other}); audio.track("rover",context); audio.track("rover",{pause(){paused++;}},"media");
  audio.track("other",other); await audio.suspend("rover");
  assert.equal(suspended,1); assert.equal(paused,1); assert.equal(other.state,"running");
  await audio.disposeOwner("rover"); assert.equal(closed,1); assert.equal(audio.resourceCount,1);
  await audio.dispose(); assert.equal(audio.resourceCount,0); assert.equal(audio.soundtrackOwner,null);
});
