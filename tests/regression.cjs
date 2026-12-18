const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=(process.env.ORBIT_BASE_URL||'http://127.0.0.1:8765/').replace(/\/?$/,'/');
const profile=process.env.ORBIT_PROFILE||'desktop';
const mobile=profile==='mobile';
const out=path.resolve(process.env.ORBIT_RESULTS||'test-results',profile);
fs.mkdirSync(out,{recursive:true});
const results=[];
let page,context,browser;
async function check(name,fn){
 const started=Date.now();
 try{await fn();results.push({name,status:'passed',ms:Date.now()-started});console.log('PASS',profile,name);}
 catch(e){results.push({name,status:'failed',ms:Date.now()-started,error:e.stack});throw e;}
}
async function command(){await page.locator('#minimalDock button[title="Command menu"]').click();}
async function selectWeapon(name){
 await page.locator('#minimalDock button[title="Weapons"]').click();
 const b=page.locator('#minimalPanel [data-weapon="'+name+'"]');await b.click();
 assert.equal(await b.evaluate(e=>e.classList.contains('active')),true,name+' selected');
}
async function reset(){await page.evaluate(()=>{
 if(gamePaused)pauseButton.click();
 livingSystems.clear();systemNumber=1;inverseUniverse=false;crystalState={stock:25,energy:0,sites:{},systems:{},surplus:0};init();rivalAggression=0;
 transition=0;tacticalOrders.length=0;quantumCharges=5;crystalState.energy=0;
});}
async function settleRover(){
 await page.waitForFunction(()=>document.querySelector('#integratedMission iframe')?.contentWindow?.__roverTest?.state().started,{},{timeout:120000});
 const f=page.frames().find(f=>f.url().includes('R77_rapier_lab.html'));
 assert.ok(f,'real rover frame loaded');return f;
}
(async()=>{
 browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,
 ...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'}:{})});
 await context.tracing.start({screenshots:true,snapshots:true,sources:true});
 const errors=[],consoleErrors=[];
 page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
 // Expose an adapter in the loaded ES module, without shipping test globals.
 await context.route('**/R77_rapier_lab.html?*',async route=>{
  const response=await route.fetch();let html=await response.text();
  const end=html.lastIndexOf('</script>');assert.ok(end>0,'rover module present');
  html=html.slice(0,end)+'\n'+fs.readFileSync('tests/rover-adapter.js','utf8')+'\n'+html.slice(end);
  await route.fulfill({response,body:html});
 });
 await check('cold startup, pause/resume and hidden preload',async()=>{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#orbitStart').click();await page.locator('#orbitSplash').waitFor({state:'detached'});
  await page.locator('#minimalDock').waitFor({state:'visible'});
  await page.locator('#pausePlay').click();assert.equal(await page.evaluate(()=>gamePaused),true);
  await page.locator('#pausePlay').click();assert.equal(await page.evaluate(()=>gamePaused),false);
  await page.locator('#integratedMission iframe').waitFor({state:'attached'});
  assert.equal(await page.locator('#integratedMission').evaluate(e=>e.hidden),true);
 });
 await check('discoverable touch controls and contextual actions',async()=>{
  const oldViewport=page.viewportSize();
  const layouts=mobile?[{width:390,height:844},oldViewport]:[oldViewport];
  for(const viewport of layouts){
   await page.setViewportSize(viewport);
   const visible=['#homeControl','#pausePlay','#timeSpeedToggle','#chrono','#orbitViews','#orbitExplore','#orbitTools','#orbitResources','#orbitRadar','#orbitHelp'];
   for(const id of visible){
    const b=page.locator(id);await b.waitFor({state:'visible'});const box=await b.boundingBox();
    assert.ok(box.height>=43,id+' has a touch-sized target');
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,id+' stays inside viewport');
   }
   await page.locator('#orbitHelp').click();
   await page.getByRole('button',{name:'Interactive tutorial'}).waitFor({state:'visible'});
   await page.locator('#orbitViews').click();
   await page.locator('#commandView [data-view="1"]').waitFor({state:'visible'});
   await page.locator('#orbitResources').click();
   await page.locator('#orbitPageSystems .playability-caption').waitFor({state:'visible'});
   await page.locator('#orbitTools').click();
   await page.locator('#minimalPanel [data-weapon="rocket"]').click();
   assert.equal(await page.locator('#minimalPanel').evaluate(e=>e.hidden),true);
   assert.match(await page.locator('#orbitTools').innerText(),/Rocket/);
   await page.evaluate(()=>{selectedPlanet=planets.find(p=>p.owner==='player');showEquipment();});
   await page.waitForFunction(()=>document.querySelector('#orbitSelection').textContent.includes(selectedPlanet.name));
   assert.match(await page.locator('#orbitHint').innerText(),/Hold your blue planet/);
   assert.match(await page.locator('#orbitExplore').getAttribute('aria-label'),/Explore .+ with R-77/);
  }
  await page.setViewportSize(oldViewport);
 });
 await check('alternate perspectives always return to tactical without changing selection',async()=>{
  await page.locator('#pausePlay').click();
  const before=await page.evaluate(()=>{
   selectedPlanet=planets.find(p=>p.owner!=='player')||planets[0];
   return {system:systemNumber,target:selectedPlanet.id,elapsed,positions:planets.map(p=>[p.id,p.x,p.y]),zoom:cameraZoom};
  });
  const tap=async selector=>{const button=page.locator(selector);if(mobile)await button.tap();else await button.click();};
  const current=()=>page.evaluate(()=>({system:systemNumber,target:selectedPlanet?.id,elapsed,positions:planets.map(p=>[p.id,p.x,p.y]),zoom:cameraZoom}));
  const enter=async mode=>{
   await command();
   await tap('#commandView [data-view="'+mode+'"]');
   assert.equal(await page.locator('body').getAttribute('data-command-view'),String(mode));
   assert.equal(await page.locator('#minimalPanel').evaluate(e=>e.hidden),true);
   await page.locator('#commandReturn').waitFor({state:'visible'});
   assert.equal(await page.locator('#commandView [data-view="'+mode+'"]').getAttribute('aria-pressed'),'true');
  };
  const returned=async()=>{
   assert.equal(await page.locator('body').getAttribute('data-command-view'),'0');
   await page.locator('#commandReturn').waitFor({state:'hidden'});
   await page.locator('#commandWindow').waitFor({state:'hidden'});
   assert.equal(await page.locator('#commandView [data-view="0"]').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await current(),before);
  };
  await enter(1);await tap('#commandReturn');await returned();
  await enter(2);await tap('#homeControl');await returned();
  await enter(2);await tap('#commandReturn');await returned();
  if(!mobile){await enter(1);await page.keyboard.press('Escape');await returned();}
  await page.locator('#pausePlay').click();
 });
 await check('campaign autosave and warm restoration preserve progress',async()=>{
  await reset();await page.locator('#pausePlay').click();
  const expected=await page.evaluate(()=>{
   const p=planets.find(p=>p.owner==='player');p.units=123;p.lasers=7;p.shield=42;p.cubeResistant=true;
   quantumCharges=3;chronoCharges=4;crystalState.stock=9;conquestCount=2;
   return {planets:planets.map(p=>({id:p.id,owner:p.owner,units:p.units,lasers:p.lasers,shield:p.shield,cubeResistant:p.cubeResistant||false})),systemNumber,quantumCharges,chronoCharges,stock:crystalState.stock,conquestCount};
  });
  // Wait for the real five-second autosave; do not call saveOrbit or seed storage.
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('orbit.campaign.v1')||'null')?.planets?.some(p=>p.units===123),{},{timeout:15000});
  await page.reload({waitUntil:'domcontentloaded'});
  const restored=await page.evaluate(()=>({planets:planets.map(p=>({id:p.id,owner:p.owner,units:p.units,lasers:p.lasers,shield:p.shield,cubeResistant:p.cubeResistant||false})),systemNumber,quantumCharges,chronoCharges,stock:crystalState.stock,conquestCount}));
  assert.deepEqual(restored,expected);
  await page.locator('#orbitStart').click();
 });
 await check('weapon and technology selection, resource collection and activation',async()=>{
  await reset();await page.locator('#pausePlay').click();
  for(const w of ['rocket','laser','photon','drive','quantum','atomic','invasion'])await selectWeapon(w);
  const r=await page.evaluate(()=>{
   const p=planets[0],q=planets[1];selectedPlanet=p;
   for(const type of ['fleet','laser','photon','drive','shield','atomic','boost','gravity','quantum','chrono']){
    spawnResource(type);const r=resources.at(-1);r.x=p.x;r.y=p.y;r.target=null;
    if(!claimResource(r.x,r.y))throw Error('resource cannot be selected: '+type);
    updateResources(0);
    if(resources.includes(r))throw Error('resource was not collected: '+type);
   }
   const collected={units:p.units,lasers:p.lasers,photons:p.photons,driveFuel:p.driveFuel,shield:p.shield,atomic:p.atomic,boost:p.boostUntil,gravity:p.gravityUntil,quantumCharges,chronoCharges};
   // Deterministic clear line of sight, exercising the real laser damage path.
   p.x=100;p.y=160;q.x=260;q.y=160;q.units=100;q.shield=0;q.owner='enemy';
   for(const other of planets.slice(2)){other.x=600;other.y=350;}
   comets=[];crystalState.energy=0;fireLaser(p,160,0);
   const damage=100-q.units;
   gamePaused=false;launchPhoton(p,q);plantAtomicProbe(q);
   touches.set(999,{from:p,x:p.x+100,y:p.y,mode:'drive',drag:true});
   const fuel=p.driveFuel;step(1/60);touches.clear();
   return {collected,damage,laserRemaining:p.lasers,photons:p.photons,homing:ships.some(s=>s.homing&&s.target===q),atomic:p.atomic,probes:atomicProbes.length,drive:p.freeOrbit&&p.driveFuel<fuel};
  });
  assert.ok(r.collected.units>=50);assert.equal(r.collected.lasers,12);assert.equal(r.collected.photons,5);
  assert.equal(r.collected.driveFuel,12);assert.equal(r.collected.shield,96);assert.equal(r.collected.atomic,1);
  assert.ok(r.collected.boost>0&&r.collected.gravity>0);assert.equal(r.collected.quantumCharges,6);assert.equal(r.collected.chronoCharges,6);
  assert.equal(r.damage,15);assert.equal(r.laserRemaining,11);assert.equal(r.photons,4);assert.equal(r.homing,true);
  assert.equal(r.atomic,0);assert.equal(r.probes,1);assert.equal(r.drive,true);
 });
 await check('quantum exchange, gravity pulse and warp activation',async()=>{
  await reset();await selectWeapon('quantum');await page.locator('#pausePlay').click();
  const points=await page.evaluate(()=>{const a=planets[0],b=planets[2];b.owner='player';return{a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},orbits:[a.orbit,b.orbit]};});
  await page.mouse.move(points.a.x,points.a.y);await page.mouse.down();await page.mouse.move(points.b.x,points.b.y,{steps:5});await page.mouse.up();
  assert.equal(await page.evaluate(()=>quantumCharges),4);
  const swapped=await page.evaluate(()=>{elapsed+=.4;tickQuantum();const r=[planets[0].orbit,planets[2].orbit];elapsed+=.4;tickQuantum();return r;});
  assert.deepEqual(swapped,[points.orbits[1],points.orbits[0]]);
  await page.locator('#pausePlay').click();
  const pulse=await page.evaluate(()=>{crystalState.stock=1;launchPulse({x:center.x+100,y:center.y});return[crystalState.stock,pulseSatellites.length];});assert.deepEqual(pulse,[0,1]);
  const transit=await page.evaluate(()=>{selectedPlanet=planets[0];startWarp();const armed=warpArmed===selectedPlanet;const destination=starNeighbors[0];launchWarp(destination);const active=!!warpRun;for(let i=0;i<2000&&warpRun;i++)tickWarp(1/60);return{armed,active,arrived:systemNumber===destination.id,owned:planets.some(p=>p.owner==='player'),done:!warpRun};});
  assert.deepEqual(transit,{armed:true,active:true,arrived:true,owned:true,done:true});
 });
 await check('fleet drag launch and orders queued while paused',async()=>{
  await reset();await selectWeapon('rocket');await page.locator('#pausePlay').click();
  const p=await page.evaluate(()=>{const p=planets[0];p.units=100;return{x:p.x,y:p.y};});
  await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+70,p.y+25,{steps:4});await page.mouse.up();
  assert.equal(await page.evaluate(()=>ships.length),0);
  assert.equal(await page.evaluate(()=>tacticalOrders.length),1);
  // Observe the resume event atomically. A launched ship can legitimately hit a
  // body before Playwright's next round trip, so also require the fleet cost.
  const launch=await page.locator('#pausePlay').evaluate(button=>{
   const p=planets[0],before=p.units;button.click();
   return {launched:ships.some(s=>s.owner==='player'&&s.source===p.id),spent:before-p.units,queued:tacticalOrders.length,paused:gamePaused};
  });
  assert.deepEqual(launch,{launched:true,spent:1,queued:0,paused:false});
 });
 await check('camera galaxy navigation, pan/zoom and home reset',async()=>{
  await reset();await command();await page.locator('#galaxyControl').click();
  await page.waitForFunction(()=>cameraZoom<.12,{},{timeout:10000});
  await page.locator('#minimalTabs button').filter({hasText:'✕'}).click();
  await page.locator('#homeControl').click();assert.deepEqual(await page.evaluate(()=>[cameraZoom,cameraX,cameraY]),[1,0,0]);
  // CDP sends real multi-touch input so pointer capture is exercised correctly.
  const input=await context.newCDPSession(page);
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:40,y:150,id:41},{x:140,y:150,id:42}]});
  await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:40,y:150,id:41},{x:240,y:150,id:42}]});
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(await page.evaluate(()=>cameraZoom>1));
  await page.locator('#homeControl').click();
  await page.locator('#pausePlay').click();await page.evaluate(()=>{resources=[];});
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:20,y:180,id:43}]});
  await page.waitForTimeout(350); // Existing 300 ms hold threshold for blank-space pan.
  await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:80,y:220,id:43}]});
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(await page.evaluate(()=>Math.hypot(cameraX,cameraY)>20),'one-finger hold pans camera');
  await input.detach();
  await page.locator('#homeControl').click();
  assert.deepEqual(await page.evaluate(()=>[cameraZoom,cameraX,cameraY,beaconFocus,warpArmed]),[1,0,0,null,null]);
 });
 await check('Chrono consumes a charge and reverses simulation and supernova',async()=>{
  await reset();
  await page.evaluate(()=>{
   chronoHistory=[];chronoCharges=2;crystalState.energy=0;
   elapsed=10;planets[0].units=80;chronoRecord();
   elapsed=12;planets[0].units=20;chronoRecord();chronoUI();
  });
  await page.locator('#chrono').click();
  assert.equal(await page.evaluate(()=>!!chronoRun),true);
  // Advance the actual rewind in deterministic fixed steps, not five wall seconds.
  const r=await page.evaluate(()=>{while(chronoRun)chronoTick(1/60);return{elapsed,units:planets[0].units,charges:chronoCharges};});
  assert.equal(r.elapsed,10);assert.equal(r.units,80);assert.equal(r.charges,1);
  const nova=await page.evaluate(()=>{
   chronoHistory=[];novaTriggered=false;gameOver=false;chronoRecord();elapsed++;chronoRecord();
   novaTriggered=true;gameOver=true;novaAtWall=performance.now()-2000;novaParticles=[{x:100,y:100}];
   chronoStart();const active=!!chronoRun,nova=chronoRun?.nova;chronoTick(.2);const age=novaAge();
   while(chronoRun)chronoTick(1/60);return{active,nova,age,restored:!novaTriggered&&!gameOver,charges:chronoCharges};
  });
  assert.equal(nova.active,true);assert.equal(nova.nova,true);assert.ok(nova.age<2);assert.equal(nova.restored,true);assert.equal(nova.charges,0);
 });
 await check('surface deployment, rover movement, combat, liberation and return',async()=>{
  await reset();const f=await settleRover();
  assert.equal((await f.evaluate(()=>__roverTest.state())).wheels,6);
  // Use the public deployment UI with an actual selected world.
  await page.evaluate(()=>{selectedPlanet=planets[0];});await page.locator('#orbitExplore').click();
  await page.waitForFunction(()=>!document.querySelector('#integratedMission').hidden);
  await f.waitForFunction(()=>__roverTest.state().active&&__roverTest.state().exploration&&__roverTest.state().missionKey);
  assert.equal(await page.evaluate(()=>gamePaused),true);
  const before=(await f.evaluate(()=>__roverTest.state())).position;
  if(mobile){
   const input=await context.newCDPSession(page);
   const size=await f.evaluate(()=>({w:innerWidth,h:innerHeight}));
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:size.w*.22,y:size.h*.86,id:51}]});
   await f.waitForTimeout(200);
   await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:size.w*.22,y:size.h*.86-55,id:51}]});
   await f.waitForFunction(()=>__roverTest.state().drive[1]>.5);
   await f.waitForFunction(p=>Math.hypot(__roverTest.state().position[0]-p[0],__roverTest.state().position[2]-p[2])>1,before,{timeout:20000});
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.deepEqual(await f.evaluate(()=>__roverTest.state().drive),[0,0]);
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:size.w*.8,y:size.h*.86,id:52}]});
   await f.waitForFunction(()=>__roverTest.state().firing&&__roverTest.state().shots>0);
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await f.evaluate(()=>__roverTest.state().firing),false);
   await input.detach();
  }else{
   await f.locator('body').click({position:{x:30,y:200}});await page.keyboard.down('ArrowUp');
   await f.waitForFunction(p=>Math.hypot(__roverTest.state().position[0]-p[0],__roverTest.state().position[2]-p[2])>1,before,{timeout:20000});
   await page.keyboard.up('ArrowUp');
  }
  assert.equal((await f.evaluate(()=>__roverTest.state())).soundtrackPlaying,0,'parent owns soundtrack');
  await page.waitForFunction(()=>musicEnabled&&audio?.state==='running'&&scoreDecks.some(d=>!d.el.paused&&d.el.currentTime>0),{},{timeout:30000});
  const playingAt=await page.evaluate(()=>scoreDecks.map(d=>d.el.currentTime));
  await page.waitForFunction(times=>scoreDecks.some((d,i)=>!d.el.paused&&d.el.currentTime>times[i]),playingAt);
  assert.ok(await page.evaluate(()=>scoreDecks.filter(d=>!d.el.paused).length<=2),'only crossfade decks play');
  await page.locator('.missionTransit button').click();
  assert.equal(await page.evaluate(()=>gamePaused),false);
  await f.waitForFunction(()=>!__roverTest.state().active);
  await check('repeated transition preserves preexisting pause',async()=>{
   await page.locator('#pausePlay').click();await page.evaluate(()=>{selectedPlanet=planets[1];selectedPlanet.owner='enemy';});
   await command();await page.locator('#osvLink').click();await f.waitForFunction(()=>!__roverTest.state().exploration&&!__roverTest.state().liberation);
   const fight=await f.evaluate(()=>__roverTest.fight());assert.ok(fight.before>0);assert.equal(fight.after,0,'projectiles defeat rival');
   await page.locator('.missionTransit button').click();assert.equal(await page.evaluate(()=>gamePaused),true);
  });
  await page.evaluate(()=>{selectedPlanet=planets[1];selectedPlanet.cubeInfection=20;});await command();await page.locator('#osvLink').click();
  await f.waitForFunction(()=>__roverTest.state().liberation&&__roverTest.state().colonies.length>=2);
  const fight=await f.evaluate(()=>__roverTest.fight());assert.ok(fight.before>0);assert.equal(fight.after,0,'real weapons destroy infestation');
  await page.waitForFunction(()=>planets[1].cubeInfection===0&&planets[1].cubeResistant&&planets[1].allied);
  await page.locator('.missionTransit button').click();assert.equal(await page.evaluate(()=>gamePaused),true);
  assert.equal(await page.evaluate(()=>window.orbitSurfaceMusic),null);
  await f.waitForFunction(()=>!__roverTest.state().active&&__roverTest.state().audioState!=='running');
  await page.locator('#pausePlay').click();
  const elapsedBefore=await page.evaluate(()=>elapsed);await page.waitForFunction(t=>elapsed>t,elapsedBefore);
 });
 await check('module graphics failure returns safely and permits redeployment',async()=>{
  const f=await settleRover();await page.evaluate(()=>{selectedPlanet=planets[0];});await command();await page.locator('#osvLink').click();
  await f.waitForFunction(()=>__roverTest.state().active);
  const ids=await page.evaluate(()=>planets.map(p=>p.id));
  assert.equal(await f.evaluate(()=>__roverTest.fault()),true,'the real WebGL context was lost');
  await page.waitForFunction(()=>document.querySelector('#integratedMission').hidden);
  assert.equal(await page.evaluate(()=>gamePaused),false);assert.deepEqual(await page.evaluate(()=>planets.map(p=>p.id)),ids);
  await command();await page.locator('#osvLink').click();const recovered=await settleRover();
  await recovered.waitForFunction(()=>__roverTest.state().active);
  await page.locator('.missionTransit button').click();
 });
 await check('module startup exception preserves strategy and explicit retry succeeds',async()=>{
  const probe=await context.newPage();const injectedErrors=[];
  probe.on('pageerror',e=>injectedErrors.push(e.message));
  await probe.route('**/R77_rapier_lab.html?*',async route=>{
   const response=await route.fetch();const html=(await response.text()).replace('let RAPIER;',"throw new Error('Injected physics startup failure');let RAPIER;");
   await route.fulfill({response,body:html});
  },{times:1});
  await probe.goto(base,{waitUntil:'domcontentloaded'});await probe.locator('#orbitStart').click();
  await probe.waitForFunction(()=>document.querySelector('#landingNotice').textContent.includes('R-77 unavailable'),{},{timeout:120000});
  assert.equal(await probe.evaluate(()=>gamePaused),false);
  const t=await probe.evaluate(()=>elapsed);await probe.waitForFunction(t=>elapsed>t,t);
  assert.ok(injectedErrors.some(e=>e.includes('Injected physics startup failure')));
  assert.deepEqual(injectedErrors.filter(e=>!e.includes('Injected physics startup failure')),[]);
  await probe.evaluate(()=>window.deployAdvancedRover(planets.find(p=>p.owner==='player')));
  await probe.waitForFunction(()=>!document.querySelector('#integratedMission').hidden&&document.querySelector('#integratedMission iframe')?.contentWindow?.__roverTest?.state().active,{},{timeout:120000});
  await probe.locator('.missionTransit button').click();assert.equal(await probe.evaluate(()=>gamePaused),false);
  await probe.close();
 });
 await check('browser runtime has no unexpected uncaught errors',async()=>{assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors,[]);});
 await check('shared Spacetime gravity lab loads, validates and switches presets',async()=>{
  const lab=await context.newPage(),labErrors=[];
  lab.on('pageerror',error=>labErrors.push(error.message));
  try{
   await lab.goto(base+'assets/Spacetime_lab.html',{waitUntil:'domcontentloaded',timeout:90000});
   await lab.waitForFunction(()=>document.querySelector('#stats')?.textContent.includes('FPS'),{},{timeout:60000});
   assert.match(await lab.title(),/v0\.1\.4/);
   await lab.locator('#density').evaluate(e=>{e.value='250';e.dispatchEvent(new Event('change',{bubbles:true}));});
   await lab.locator('#res').selectOption('40');
   await lab.locator('#system').selectOption({label:'Binary stars'});
   await lab.locator('#validate').click();
   assert.match(await lab.locator('#validation').innerText(),/Two-body: energy drift/);
   await lab.locator('#system').selectOption({label:'Inclined orbits'});
   await lab.locator('#restart').click();
   await lab.waitForFunction(()=>Number(document.querySelector('#stats')?.textContent.match(/[|] t ([0-9.]+)/)?.[1])>0);
   await lab.locator('#pause').click();assert.equal(await lab.locator('#pause').innerText(),'Resume');
   await lab.locator('#pause').click();assert.equal(await lab.locator('#pause').innerText(),'Pause');
   assert.equal(await lab.getByRole('link',{name:'Return to Orbit'}).getAttribute('href'),'../');
   assert.deepEqual(labErrors,[]);
  }finally{await lab.close();}
 });

})().catch(async e=>{
 console.error(e);process.exitCode=1;
 if(page){await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
 fs.writeFileSync(path.join(out,'dom.html'),await page.content().catch(()=>''));}
}).finally(async()=>{
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({profile,base,results},null,2));
 if(context)await context.tracing.stop({path:path.join(out,'trace.zip')}).catch(()=>{});
 if(browser)await browser.close();
});
