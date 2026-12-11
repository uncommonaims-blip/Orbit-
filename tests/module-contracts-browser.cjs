const assert=require("node:assert/strict");
module.exports=async function({context,base}){
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{
  await page.goto(base,{waitUntil:"domcontentloaded"});await page.locator("#orbitStart").click();
  await page.waitForFunction(()=>document.querySelector("#integratedMission iframe")?.contentWindow?.OrbitRover?.ready&&OrbitApp.services.rover.lifecycle.state==="ready",{},{timeout:120000});
  const frame=page.frames().find(f=>f.url().includes("R77_rapier_lab.html"));assert.ok(frame);
  const policy=await page.evaluate(()=>({music:OrbitApp.services.audio.soundtrackOwner,lifecycle:OrbitApp.services.rover.lifecycle.state}));
  assert.equal(policy.music,"strategic");assert.equal(policy.lifecycle,"ready");
  assert.equal(await frame.evaluate(()=>OrbitRover.services.audio.soundtrackOwner),null);
  await page.evaluate(()=>{rivalAggression=0;});await page.locator("#pausePlay").click();
  const ids=await page.evaluate(()=>planets.map(p=>({id:p.id,owner:p.owner,allied:p.allied||false,infection:p.cubeInfection||0})));
  const before=await page.evaluate(()=>OrbitApp.services.rover.channel.accepted);
  await frame.evaluate(()=>{
   const query=new URLSearchParams(location.search),session=query.get("session"),revision=OrbitRover.buildRevision;
   const envelope={channel:"orbit-module",version:1,session,revision,type:"orbit-liberated",payload:{id:"1:0"}};
   for(const delta of [{session:"stale"},{revision:"stale"},{version:2},{payload:{id:"1:0",extra:true}}])
    parent.postMessage({...envelope,...delta},location.origin);
   parent.postMessage({type:"orbit-liberated",id:"1:0"},location.origin);
  });
  const childBefore=await frame.evaluate(()=>OrbitModule.accepted);
  await page.evaluate(()=>{
   const host=OrbitApp.services.rover, envelope={channel:"orbit-module",version:1,session:host.session,revision:OrbitApp.buildRevision,type:"orbit-active",payload:{active:true}};
   host.frame.contentWindow.postMessage({...envelope,session:"stale"},location.origin);
   host.frame.contentWindow.postMessage({...envelope,version:2},location.origin);
   host.frame.contentWindow.postMessage({type:"orbit-active",active:true},location.origin);
   window.postMessage({...envelope,type:"orbit-liberated",payload:{id:"1:0"}},location.origin);
  });
  await page.waitForTimeout(250); // Allow actual cross-window message tasks to drain.
  assert.equal(await page.evaluate(()=>OrbitApp.services.rover.channel.accepted),before);
  assert.equal(await frame.evaluate(()=>OrbitModule.accepted),childBefore);
  assert.equal(await frame.evaluate(()=>window.orbitModuleActive),false);
  assert.deepEqual(await page.evaluate(()=>planets.map(p=>({id:p.id,owner:p.owner,allied:p.allied||false,infection:p.cubeInfection||0}))),ids);
  await page.evaluate(()=>OrbitApp.services.rover.channel.send("orbit-dispose"));
  await frame.waitForFunction(()=>OrbitRover.lifecycle.state==="disposed"&&OrbitRover.services.audio.resourceCount===0);
  const disposed=await frame.evaluate(()=>({state:OrbitRover.lifecycle.state,callbacks:OrbitRover.services.scope.size,closed:OrbitModule.disposed,active:window.orbitModuleActive}));
  assert.deepEqual(disposed,{state:"disposed",callbacks:0,closed:true,active:false});
  await page.evaluate(()=>{const host=OrbitApp.services.rover;host.dispose();host.dispose();});
  assert.equal(await page.locator("#integratedMission").count(),0);

  // Workshop uses its own strict session, never the former wildcard/string close command.
  await page.evaluate(()=>openWorkshop());
  await page.locator("#workshopFrame").waitFor({state:"attached"});
  const workshop=page.frames().find(f=>f.parentFrame()===page.mainFrame()&&f.url()==="about:srcdoc");
  assert.ok(workshop);await workshop.waitForFunction(()=>typeof window.orbitWorkshopClose==="function");
  await page.evaluate(()=>window.postMessage("orbit-workshop-close",location.origin));
  await page.waitForTimeout(100);assert.equal(await page.locator("#workshopFrame").count(),1);
  await workshop.getByText("Return to Orbit",{exact:true}).click();
  await page.locator("#workshopFrame").waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>OrbitApp.services.workshops.size),0);
  await page.waitForFunction(()=>OrbitApp.services.legacySurface?.state==="ready");
  await page.evaluate(()=>{OrbitApp.services.legacySurface.dispose();OrbitApp.services.legacySurface.dispose();});
  assert.equal(await page.evaluate(()=>OrbitApp.services.legacySurface.state),"disposed");
  await page.evaluate(()=>{OrbitApp.dispose();OrbitApp.dispose();});
  await page.waitForFunction(()=>OrbitApp.services.audio.resourceCount===0);
  assert.equal(await page.evaluate(()=>OrbitApp.lifecycle.state),"disposed");
  assert.equal(await page.evaluate(()=>OrbitApp.services.scope.size),0);
  assert.deepEqual(errors,[]);
 } finally {await page.close();}
};
