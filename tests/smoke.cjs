const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:90000});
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
  if(await laser.count()){await laser.click();assert.equal(await laser.evaluate(e=>e.classList.contains('active')),true,'laser selected');}
  await page.waitForTimeout(1500);
  assert.deepEqual(errors,[],'uncaught browser errors');
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
