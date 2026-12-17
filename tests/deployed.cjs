const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const base=process.env.ORBIT_BASE_URL;
assert.ok(base&&new URL(base).pathname.startsWith('/Orbit-Preview/'),'hosted check is restricted to Orbit Preview');
const expected=process.env.ORBIT_SOURCE_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({viewport:{width:915,height:412},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const shaResponse=await context.request.get(new URL('build-sha.txt',base).href);
  assert.equal(shaResponse.status(),200);assert.equal((await shaResponse.text()).trim(),expected,'hosted build matches tested source');
  const manifestResponse=await context.request.get(new URL('module-manifest.json',base).href);
  assert.equal(manifestResponse.status(),200);
  const manifest=await manifestResponse.json();assert.equal(manifest.revision,expected);
  assert.ok(manifest.modules.some(m=>m.source==='src/bootstrap.js'));
  assert.ok(manifest.modules.some(m=>m.source==='src/rover/bootstrap.js'));
  for(const item of [...manifest.modules,...manifest.html]){
   const response=await context.request.get(new URL(item.file,base).href);
   assert.equal(response.status(),200,item.file);
   assert.equal(createHash('sha256').update(await response.body()).digest('hex'),item.sha256,item.file+' content identity');
   if(item.source)assert.match(response.headers()['content-type']||'',/javascript|ecmascript/,item.file+' JavaScript MIME');
  }
  // A test-only route represents another path on the same Pages origin. This
  // fresh browser context never opens the production game or any user saves.
  const probe=new URL('/__orbit-production-storage-probe__',base).href;
  await context.route(probe,r=>r.fulfill({contentType:'text/html',body:'<html><body>Storage probe</body></html>'}));
  await page.goto(probe);await page.evaluate(()=>{localStorage.setItem('orbit.campaign.v1','production-sentinel');sessionStorage.setItem('orbitGear','production-sentinel');});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('orbit.campaign.v1')),null,'production save invisible in preview');
  await page.locator('#orbitStart').click();
  await page.waitForFunction(()=>document.querySelector('#integratedMission iframe')?.contentWindow?.orbitModuleActive===false&&document.querySelector('#integratedMission iframe')?.contentDocument?.querySelector('#splash')===null,{},{timeout:120000});
  assert.equal(await page.evaluate(()=>OrbitApp.buildRevision),expected);
  assert.equal(await page.evaluate(()=>document.querySelector('#integratedMission iframe').contentWindow.OrbitRover.buildRevision),expected);
  await page.evaluate(()=>window.deployAdvancedRover(planets.find(p=>p.owner==='player')));
  await page.waitForFunction(()=>!document.querySelector('#integratedMission').hidden&&document.querySelector('.missionTransit p').textContent.includes('exploration'),{},{timeout:120000});
  await page.waitForFunction(()=>audio?.state==='running'&&scoreDecks.some(d=>!d.el.paused&&d.el.currentTime>0),{},{timeout:30000});
  await page.locator('.missionTransit button').click();
  await page.waitForFunction(()=>!gamePaused&&document.querySelector('#integratedMission').hidden);
  await page.evaluate(()=>{localStorage.setItem('orbit.campaign.v1','preview-sentinel');sessionStorage.setItem('orbitGear','preview-sentinel');localStorage.clear();sessionStorage.clear();});
  await page.goto(probe);assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('orbit.campaign.v1'),sessionStorage.getItem('orbitGear')]),['production-sentinel','production-sentinel']);
  assert.deepEqual(errors,[]);console.log('PASS hosted source SHA, all module/HTML hashes, JavaScript MIME, startup, rover deployment/return, audio, and same-origin production-save isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
