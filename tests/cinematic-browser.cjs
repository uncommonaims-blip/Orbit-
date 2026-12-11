const assert=require("node:assert/strict");
module.exports=async function({browser,base,mobile}){
 const context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{
  await page.goto(new URL("assets/R77_rapier_lab.html",base).href,{waitUntil:"domcontentloaded",timeout:90000});
  await page.waitForFunction(()=>window.OrbitRover?.ready,{},{timeout:120000});
  await page.locator("#demoStart").click({timeout:60000});
  await page.waitForFunction(()=>OrbitRover.cinematic.demoActive&&OrbitRover.cinematic.demoTime>1);
  await page.waitForFunction(()=>!OrbitRover.cinematic.demoActive&&OrbitRover.cinematic.demoTime>=32,{},{timeout:120000});
  assert.equal(await page.evaluate(()=>OrbitRover.lifecycle.state),"active");
  assert.equal(await page.evaluate(()=>OrbitRover.services.audio.soundtrackOwner),"standalone-rover");
  assert.deepEqual(errors,[],"existing standalone trailer completes without undeclared state/helper errors");
 }finally{await context.close();}
};
