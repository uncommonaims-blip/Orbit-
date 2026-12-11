const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined});
 try{
  const context=await browser.newContext();
  const html=fs.readFileSync('_site/index.html','utf8');
  const match=html.match(/<script data-orbit-preview-storage>([\s\S]*?)<\/script>/);
  assert.ok(match,'prepared Preview storage bootstrap is marked');
  const shim='<script>'+match[1]+'</script>';
  assert.ok(shim.includes('installPreviewStorage'));
  await context.route('https://orbit.test/**',r=>r.fulfill({contentType:'text/html',body:r.request().url().includes('/preview/')?'<html><head>'+shim+'</head><body></body></html>':'<html><body>production storage probe</body></html>'}));
  const page=await context.newPage();await page.goto('https://orbit.test/production/');
  await page.evaluate(()=>{for(const s of [localStorage,sessionStorage]){s.setItem('orbit.campaign.v1','production');s.propertyKey='production';}});
  await page.goto('https://orbit.test/preview/');
  for(const name of ['localStorage','sessionStorage']){
   const result=await page.evaluate(name=>{
    const s=window[name];const empty=s.getItem('orbit.campaign.v1')===null&&s.length===0&&s.key(0)===null&&!('propertyKey' in s);
    s.setItem('orbit.campaign.v1','preview');s.propertyKey='preview';
    const read=s.getItem('orbit.campaign.v1')==='preview'&&s.propertyKey==='preview';
    const keys=Object.keys(s).sort(),length=s.length;
    delete s.propertyKey;s.removeItem('orbit.campaign.v1');s.setItem('temp','v');s.clear();
    return {empty,read,keys,length,cleared:s.length===0};
   },name);
   assert.deepEqual(result,{empty:true,read:true,keys:['orbit.campaign.v1','propertyKey'],length:2,cleared:true});
  }
  await page.evaluate(()=>{const frame=document.createElement('iframe');frame.id='workshop';frame.srcdoc='<html><body><script>localStorage.setItem("workshop","preview");sessionStorage.setItem("workshop","preview");<'+ '/script></body></html>';document.body.append(frame);});
  await page.waitForFunction(()=>document.querySelector('#workshop').contentWindow.localStorage.getItem('workshop')==='preview');
  await page.reload();assert.equal(await page.evaluate(()=>localStorage.getItem('workshop')),'preview');
  await page.goto('https://orbit.test/production/');
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('orbit.campaign.v1'),localStorage.propertyKey,sessionStorage.getItem('orbit.campaign.v1'),sessionStorage.propertyKey,localStorage.getItem('workshop'),sessionStorage.getItem('workshop')]),['production','production','production','production',null,null]);
  console.log('PASS preview local/session storage, property access, enumeration, clear, reload, and embedded workshop isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
