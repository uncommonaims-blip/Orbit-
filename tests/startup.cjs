// Constrained mobile startup, hidden-timer throttling and real loading timeout.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=(process.env.ORBIT_BASE_URL||'http://127.0.0.1:8765/').replace(/\/?$/,'/');
const out=process.env.ORBIT_RESULTS||'test-results';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'});
 await context.tracing.start({screenshots:true,snapshots:true,sources:true});
 const page=await context.newPage(),errors=[],failedRequests=[];let startup;
 const report={status:'running',phase:'constrained startup',cpuThrottle:4,deviceScaleFactor:2,hiddenPollingMs:60000,initialViewport:'portrait',errors};
 fs.mkdirSync(out,{recursive:true});
 try{
 page.on('pageerror',e=>errors.push({message:e.message,stack:e.stack,at:Date.now()}));
 page.on('requestfailed',request=>failedRequests.push({url:request.url(),error:request.failure()?.errorText,at:Date.now()}));
 await context.addInitScript(()=>{
  if(!location.pathname.endsWith('R77_rapier_lab.html')){
   window.startupMessages=[];window.startupGaps=[];let last=performance.now();
   window.startupHeartbeat=setInterval(()=>{const now=performance.now();startupGaps.push(now-last);last=now;},100);
   addEventListener('message',e=>{
    const host=window.OrbitApp?.services?.rover;
    if(host&&e.origin===location.origin&&e.source===host.frame?.contentWindow&&
      window.OrbitProtocol.validEnvelope(e.data,host.session,window.OrbitApp.buildRevision)&&
      e.data.type==='orbit-boot-progress')startupMessages.push({type:e.data.type,...e.data.payload});
   });
   return;
  }
  // Model background timer throttling. Real module work and assets remain intact.
  const interval=window.setInterval;
  window.setInterval=(fn,ms,...args)=>interval(fn,ms===150?60000:ms,...args);
 });
 const cdp=await context.newCDPSession(page);
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.locator('#orbitStart').click();
 const geometry=await page.locator('#integratedMission').evaluate(e=>{const r=e.getBoundingClientRect();return {hidden:e.hidden,right:r.right,opacity:getComputedStyle(e).opacity};});
 assert.equal(geometry.hidden,true);assert.ok(geometry.right<=0,'preload layer entirely outside the tactical viewport');assert.equal(geometry.opacity,'0');
 await page.waitForFunction(()=>document.querySelector('#integratedMission p')?.textContent==='R-77 ready',{},{timeout:120000});
 startup=await page.evaluate(()=>({progress:startupMessages,gaps:startupGaps}));
 assert.ok(startup.progress.some(p=>p.progress===100),'real module reports complete startup');
 assert.ok(Math.max(...startup.gaps)<5000,'parent remains responsive during constrained startup');
 await page.evaluate(()=>{selectedPlanet=planets.find(p=>p.owner==='player');rivalAggression=0;});
 await page.locator('#minimalDock button[title="Command menu"]').click();await page.locator('#osvLink').click();
 await page.waitForFunction(()=>!document.querySelector('#integratedMission').hidden);
 const frame=page.frames().find(f=>f.url().includes('R77_rapier_lab.html'));
 await frame.waitForFunction(()=>window.orbitModuleActive&&window.orbitMission);
 assert.equal(await frame.evaluate(()=>innerHeight>innerWidth),true,'rover activates in portrait');
 await page.setViewportSize({width:915,height:412});
 await frame.waitForFunction(()=>innerWidth>innerHeight&&document.querySelector('canvas').width===Math.floor(innerWidth*Math.min(devicePixelRatio,1)));
 await page.locator('#integratedMission button').click();
 assert.equal(await page.evaluate(()=>gamePaused),false);
 assert.deepEqual(errors,[]);
 console.log('PASS constrained mobile readiness without polling, isolated preload and portrait/landscape resize; max heartbeat gap',Math.round(Math.max(...startup.gaps))+'ms');
 report.phase='stalled model watchdog';
 // A stalled real model request must stop queuing and preserve strategic controls.
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 // Hold the request instead of rejecting it, so only the real parent watchdog can recover.
 await page.route('**/R77_geometry_v25_meshopt.glb',()=>{});
 const watchdogStart=Date.now();
 const canceledModel=page.waitForEvent('requestfailed',{predicate:r=>r.url().endsWith('/R77_geometry_v25_meshopt.glb'),timeout:110000});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#orbitStart').click();
 await page.evaluate(()=>{selectedPlanet=planets.find(p=>p.owner==='player');rivalAggression=0;});
 await page.locator('#minimalDock button[title="Command menu"]').click();await page.locator('#osvLink').click();
 await page.waitForFunction(()=>document.querySelector('#landingNotice')?.textContent.includes('deployment queued'));
 await page.locator('#pausePlay').click();assert.equal(await page.evaluate(()=>gamePaused),true);
 await page.locator('#pausePlay').click();assert.equal(await page.evaluate(()=>gamePaused),false);
 await page.locator('#pausePlay').click();assert.equal(await page.evaluate(()=>gamePaused),true);
 await page.waitForFunction(()=>document.querySelector('#integratedMission iframe')?.getAttribute('src')==='about:blank',{},{timeout:100000});
 const watchdogMs=Date.now()-watchdogStart;assert.ok(watchdogMs>=89000,'recovery came from the real 90-second watchdog');
 const aborted=await canceledModel;assert.match(aborted.failure().errorText,/ERR_ABORTED/,'watchdog unload cancels the held model request');
 report.watchdogMs=watchdogMs;
 assert.equal(await page.locator('#integratedMission').evaluate(e=>e.hidden),true);
 assert.match(await page.locator('#landingNotice').textContent(),/R-77 unavailable.*strategic session preserved/);
 assert.equal(await page.locator('#integratedMission iframe').getAttribute('src'),'about:blank');
 assert.equal(await page.evaluate(()=>gamePaused),true,'watchdog preserves the current strategic pause');
 const t=await page.evaluate(()=>elapsed);await page.locator('#pausePlay').click();
 await page.waitForFunction(t=>elapsed>t,t);
 await page.waitForTimeout(250);
 // Unloading a frame may surface the deliberately cancelled fetch as a page error.
 // Attribute it to this exact aborted request, module and watchdog time window.
 const injected=errors.filter(e=>e.message==='Failed to fetch'&&e.stack?.includes('R77_rapier_lab.html')&&e.at>=watchdogStart+89000);
 assert.ok(injected.length<=1,'at most the deliberately aborted model fetch is expected');
 assert.deepEqual(errors.filter(e=>!injected.includes(e)),[],'no unrelated runtime errors');
 report.expectedInjectedErrors=injected;report.failedRequests=failedRequests;

 console.log('PASS real 90-second startup watchdog clears queued deployment and preserves playable strategy');
 report.status='passed';
 }catch(e){
  report.status='failed';report.error=e.stack;console.error('Startup runtime evidence',JSON.stringify({errors,failedRequests}));
  await page.screenshot({path:out+'/mobile-startup-failure.png'}).catch(()=>{});
  fs.writeFileSync(out+'/mobile-startup-failure.html',await page.content().catch(()=>''));
  throw e;
 }finally{
  if(startup){report.maxHeartbeatGap=Math.max(...startup.gaps);report.progress=startup.progress;}
  report.final=await page.evaluate(()=>({notice:document.querySelector('#landingNotice')?.textContent,progress:window.startupMessages})).catch(()=>null);
  fs.writeFileSync(out+'/mobile-startup.json',JSON.stringify(report,null,2));
  await context.tracing.stop({path:out+'/mobile-startup-trace.zip'}).catch(()=>{});await browser.close();
 }
})().catch(e=>{console.error(e);process.exit(1);});
