const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const profile=process.env.ORBIT_PROFILE||'desktop';
const duration=Number(process.env.ORBIT_SOAK_SECONDS||1800);
assert.ok(duration>=1800,'release soak requires at least 30 wall-clock minutes');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],samples=[],rounds=[];const began=Date.now();
 try{
  const mobile=profile==='mobile';
  const context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'}:{})});
  const page=await context.newPage();page.setDefaultTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(process.env.ORBIT_BASE_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.locator('#orbitStart').click();
  await page.evaluate(()=>{rivalAggression=0;});
  await page.waitForFunction(()=>document.querySelector('#integratedMission iframe')?.contentDocument?.querySelector('#splash')===null&&document.querySelector('#integratedMission iframe')?.contentDocument?.querySelector('canvas'),{},{timeout:120000});
  let cycle=0;
  const start=Date.now();
  async function recoverRound(){
   // A normal loss/supernova is gameplay, not a crashed module. Require the
   // actual retry control to restore a playable round without reloading the app.
   if(await page.evaluate(()=>gameOver)){
    const ended=await page.evaluate(()=>({systemNumber,campaignWon,novaTriggered,banner:banner.textContent,visible:banner.classList.contains('visible')}));
    assert.equal(ended.visible,true,'normal round end is presented');
    assert.deepEqual(errors,[],'round ended without runtime failure');
    rounds.push({seconds:(Date.now()-start)/1000,...ended});
    if(await page.locator('#integratedMission').evaluate(e=>!e.hidden))await page.locator('.missionTransit button').click();
    if(await page.locator('#conquestReport').evaluate(e=>e.open)){
     await page.locator('#conquestReport button').filter({hasText:'Next system'}).click();
    }else{
     await page.locator('#minimalDock button[title="Command menu"]').click();
     await page.locator('#restart').click();
     await page.locator('#minimalTabs button').filter({hasText:'✕'}).click();
    }
    await page.waitForFunction(()=>!gameOver&&planets.some(p=>p.owner==='player')&&!gamePaused);
    await page.waitForFunction(()=>scoreDecks.some(d=>!d.el.paused&&d.el.currentTime>0));
   }
  }
  const snapshot=()=>page.evaluate(()=>({elapsed,paused:gamePaused,mission:!document.querySelector('#integratedMission').hidden,planets:planets.length,ships:ships.length,resources:resources.length,fps:perfLabel.textContent,audio:audio?.state,playing:scoreDecks.filter(d=>!d.el.paused).length,gameOver}));
  while(Date.now()-start<duration*1000){
   await recoverRound();
   // Alternate a real strategic session and repeated real module deployments.
   if(cycle%6===0){
    await page.evaluate(()=>{document.querySelector('#homeControl').click();window.deployAdvancedRover(planets.find(p=>p.owner==='player'));});
    await page.waitForFunction(()=>!document.querySelector('#integratedMission').hidden);
   }else if(cycle%6===3){
    await page.locator('.missionTransit button').click();
    await page.waitForFunction(()=>!gamePaused);
   }
   let sample=await snapshot();
   if(sample.gameOver){await recoverRound();sample=await snapshot();}
   samples.push({seconds:(Date.now()-start)/1000,...sample});
   assert.ok(sample.planets>0,'strategic world retained');assert.equal(sample.gameOver,false,'session remains playable');
   assert.equal(sample.audio,'running','soundtrack context continuous');assert.ok(sample.playing>=1&&sample.playing<=2,'single score with at most crossfade overlap');
   assert.deepEqual(errors,[],'no runtime failures during soak');
   if(cycle%6===0)console.log(profile,'soak',Math.round((Date.now()-start)/1000)+'s',sample.fps);
   cycle++;
   await page.waitForTimeout(10000);
  }
  if(await page.locator('#integratedMission').evaluate(e=>!e.hidden))await page.locator('.missionTransit button').click();
  await recoverRound();
  const t=await page.evaluate(()=>elapsed);await page.waitForFunction(t=>elapsed>t,t);
  assert.deepEqual(errors,[]);console.log('PASS',profile,'30-minute soak with repeated surface transitions');
 }finally{
  fs.mkdirSync('test-results/soak',{recursive:true});
  fs.writeFileSync('test-results/soak/'+profile+'.json',JSON.stringify({profile,requestedSeconds:duration,rounds,wallSeconds:(Date.now()-began)/1000,errors,samples},null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
