const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.ORBIT_BASE_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#orbitStart').click({timeout:60000});
  await page.locator('#orbitSplash').waitFor({state:'detached'});
  await page.locator('#minimalDock').waitFor({state:'visible'});
  const pause=page.locator('#pausePlay');
  const initial=await pause.getAttribute('aria-pressed');
  await pause.click();
  assert.notEqual(await pause.getAttribute('aria-pressed'),initial,'pause toggles');
  await pause.click();
  assert.equal(await pause.getAttribute('aria-pressed'),initial,'resume restores');
  await page.locator('#minimalDock button[title="Weapons"]').click();
  await page.locator('#minimalPanel').waitFor({state:'visible'});
  const laser=page.locator('#minimalPanel [data-weapon="laser"]');
  await laser.waitFor({state:'visible'});await laser.click();assert.equal(await laser.evaluate(e=>e.classList.contains('active')),true,'laser selected');
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('orbit.campaign.v1')||'null');return Array.isArray(s?.planets)&&s.planets.length>0;},{},{timeout:20000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('orbit.campaign.v1')));
  assert.ok(saved.planets.some(p=>p.owner==='player'),'owned planet persisted');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#orbitStart').click({timeout:60000});
  await page.locator('#minimalDock').waitFor({state:'visible'});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('orbit.campaign.v1')||'null')?.systemNumber!==undefined);
  const restored=await page.evaluate(()=>({systemNumber,ids:planets.map(p=>p.id)}));
  assert.equal(restored.systemNumber,saved.systemNumber,'system restored');
  assert.deepEqual(restored.ids,saved.planets.map(p=>p.id),'planet identities restored');
  await page.locator('#integratedMission iframe').waitFor({state:'attached',timeout:20000});
  assert.equal(await page.locator('#integratedMission').evaluate(e=>e.hidden),true,'rover preload stays hidden');
  await page.waitForTimeout(1500);
  assert.deepEqual(errors,[],'uncaught browser errors');
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

