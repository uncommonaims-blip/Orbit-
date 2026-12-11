const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const raw=fs.readFileSync('tests/fixtures/campaign-v1.json','utf8'),fixture=JSON.parse(raw);
const K='orbit.campaign.v1',B=K+'.backup',D=K+'.damaged';
module.exports=async function persistenceBrowser({browser,base,mobile,out}){
 async function scenario(label,seed,check){
  const context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'}:{})});
  await context.tracing.start({screenshots:true,snapshots:true,sources:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const report={label,status:'running',errors};
  try{
   // Seed after the real Preview shim, before module initialization. Never touch a user's browser storage.
   await page.route(base,async route=>{
    const response=await route.fetch();let html=await response.text();
    const entry=/<script\b[^>]*src=["'][^"']*\/bootstrap(?:\.[a-f0-9]{40})?\.(?:mjs|js)[^"']*["'][^>]*>/;
    assert.match(html,entry,'bootstrap entry exists');
    const script='for(const [key,value]of '+JSON.stringify(Object.entries(seed)).replace(/</g,'\\u003c')+')localStorage.setItem(key,value);';
    html=html.replace(entry,tag=>'<script>'+script+'</script>'+tag);await route.fulfill({response,body:html});
   });
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.OrbitApp?.ready);
   await check(page);
   assert.deepEqual(errors,[],'persistence recovery has no uncaught runtime errors');report.status='passed';
  }catch(error){report.status='failed';report.error=error.stack;await page.screenshot({path:path.join(out,'persistence-'+label+'-failure.png')}).catch(()=>{});throw error;}
  finally{
   fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'persistence-'+label+'.json'),JSON.stringify(report,null,2));
   await context.tracing.stop({path:path.join(out,'persistence-'+label+'-trace.zip')}).catch(()=>{});await context.close();
  }
 }
 const restored=async page=>page.evaluate(()=>({systemNumber,quantumCharges,chronoCharges,elapsed,sunAbsorbed,stock:crystalState.stock,conquestCount,systemsConquered,beacons:[...beaconRecords],camera:[cameraZoom,cameraX,cameraY],p:((p)=>({id:p.id,units:p.units,owner:p.owner,lasers:p.lasers,photons:p.photons,shield:p.shield,driveFuel:p.driveFuel,atomic:p.atomic,cubeResistant:p.cubeResistant,legacyArtifact:p.legacyArtifact}))(planets.find(p=>p.id===0))}));
 const expected={systemNumber:1,quantumCharges:0,chronoCharges:0,elapsed:41.25,sunAbsorbed:2,stock:9,conquestCount:2,systemsConquered:1,beacons:fixture.beacons,camera:[1,0,0],p:{id:0,units:123,owner:'player',lasers:7,photons:3,shield:42,driveFuel:9,atomic:1,cubeResistant:true,legacyArtifact:fixture.planets[0].legacyArtifact}};
 await scenario('legacy',{[K]:raw},async page=>{
  assert.deepEqual(await restored(page),expected);
  assert.equal(await page.evaluate(()=>OrbitApp.persistence.status.source),'primary');
  await page.locator('#orbitStart').click();
  await page.waitForFunction(B=>!!localStorage.getItem(B),B,{timeout:15000});
  assert.equal(await page.evaluate(B=>localStorage.getItem(B),B),raw,'backup preserves the exact prior legacy save');
  const saved=await page.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);
  assert.deepEqual(saved.legacyCampaignNote,fixture.legacyCampaignNote);assert.deepEqual(saved.planets[0].legacyArtifact,fixture.planets[0].legacyArtifact);
  assert.equal(saved.quantumCharges,0);assert.equal(saved.chronoCharges,0);
 });
 await scenario('backup',{[K]:'{damaged',[B]:raw},async page=>{
  assert.deepEqual(await restored(page),expected);assert.equal(await page.evaluate(()=>OrbitApp.persistence.status.state),'recovered');
  assert.equal(await page.evaluate(K=>localStorage.getItem(K),K),'{damaged','recovery does not erase the primary during startup');
  await page.locator('#orbitStart').click();
  await page.waitForFunction(K=>{try{return JSON.parse(localStorage.getItem(K)).planets.length>0;}catch{return false;}},K,{timeout:15000});
  assert.equal(await page.evaluate(B=>localStorage.getItem(B),B),raw);
  assert.deepEqual(await page.evaluate(K=>JSON.parse(localStorage.getItem(K)).legacyCampaignNote,K),fixture.legacyCampaignNote);
 });
 await scenario('protected',{[K]:'{unrecoverable'},async page=>{
  assert.equal(await page.evaluate(()=>OrbitApp.persistence.status.state),'unrecoverable');
  await page.locator('#orbitStart').click();
  await page.waitForFunction(()=>OrbitApp.persistence.status.state==='protected',{},{timeout:15000});
  assert.equal(await page.evaluate(K=>localStorage.getItem(K),K),'{unrecoverable','real autosave preserves unrecoverable data');
  await page.locator('#minimalDock button[title="Command menu"]').click();await page.locator('#restart').click();
  await page.waitForFunction(K=>{try{return JSON.parse(localStorage.getItem(K)).planets.length>0;}catch{return false;}},K,{timeout:15000});
  assert.equal(await page.evaluate(D=>localStorage.getItem(D),D),'{unrecoverable','existing Restart command archives before permitting a new save');
  assert.equal(await page.evaluate(()=>OrbitApp.persistence.status.state),'saved');
 });
 await scenario('write-failure-visible',{[K]:raw},async page=>{
  await page.evaluate(()=>{
   const original=Storage.prototype.setItem;
   window.restoreWrites=()=>{Storage.prototype.setItem=original;};
   Storage.prototype.setItem=function(key,value){
    if(key==="orbit.campaign.v1")throw new DOMException("Injected storage quota","QuotaExceededError");
    return original.call(this,key,value);
   };
  });
  await page.locator('#orbitStart').click();
  await page.waitForFunction(()=>OrbitApp.persistence.status.state==='write-failed',{},{timeout:15000});
  assert.equal(await page.evaluate(K=>localStorage.getItem(K),K),raw);
  assert.match(await page.locator('#landingNotice').textContent(),/Campaign save failed.*previous save retained/);
  assert.equal(await page.locator('#landingNotice').evaluate(e=>e.style.display),'block');
  await page.evaluate(()=>window.restoreWrites());
  await page.waitForFunction(()=>OrbitApp.persistence.status.state==='saved',{},{timeout:15000});
  assert.equal(await page.locator('#landingNotice').evaluate(e=>e.style.display),'none');
 });

};
