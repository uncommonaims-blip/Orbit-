const assert=require('node:assert/strict');
module.exports=async function checkArchitecture(page){
 const result=await page.evaluate(()=>{
  const app=window.OrbitApp,root=app.campaign,original=planets;
  const replacement=original.slice();app.campaign.planets=replacement;
  const reads=planets===replacement&&app.campaignStore.state===root;
  window.planets=original;
  const writes=app.campaign.planets===original;
  return {ready:app.ready,reads,writes,rootStable:root===app.campaign,
   sim:app.simulation.step===step,render:app.render.draw===draw,input:app.input.gamePress===gamePress,
   paused:app.session.paused===gamePaused,
   inline:[...document.scripts].filter(s=>!s.src&&s.textContent.length>2000).length,
   entry:!!document.querySelector('script[src="./src/bootstrap.mjs"]')};
 });
 for(const key of ['ready','reads','writes','rootStable','sim','render','input','paused','entry'])assert.equal(result[key],true,key);
 assert.equal(result.inline,0,'gameplay is loaded through responsibility modules');
};
