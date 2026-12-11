export async function initialize(roverContext) {
const requestAnimationFrame = callback => roverContext.services.scope.frame(callback);
const setTimeout = (callback,delay,...args) => roverContext.services.scope.timeout(() => callback(...args),delay);
const clearTimeout = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearTimeout(cancel); };
const setInterval = (callback,delay,...args) => roverContext.services.scope.interval(() => callback(...args),delay);
const clearInterval = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearInterval(cancel); };
const addEventListener = (...args) => roverContext.services.scope.listen(window,...args);

roverContext.cinematic.su('exit').onclick=()=>{roverContext.cinematic.production.sequence=false;roverContext.cinematic.production.directing=false;roverContext.input.firing=false;roverContext.cinematic.oldExit();};
roverContext.cinematic.su('stunt').onclick=()=>roverContext.cinematic.su('director').hidden=!roverContext.cinematic.su('director').hidden;
roverContext.cinematic.su('cue').onclick=()=>{roverContext.cinematic.production.cues.push({t:Math.max(0,Math.min(59,+roverContext.cinematic.su('at').value||0)),action:roverContext.cinematic.su('action').value,throttle:+roverContext.cinematic.su('throttle').value,steer:+roverContext.cinematic.su('steer').value});roverContext.cinematic.production.cues.sort((a,b)=>a.t-b.t);roverContext.cinematic.su('cues').textContent=roverContext.cinematic.production.cues.map(c=>c.t+'s '+c.action).join(' · ');};
roverContext.cinematic.su('resetcue').onclick=()=>{roverContext.cinematic.production.cues=[];roverContext.cinematic.su('cues').textContent='';};
roverContext.cinematic.su('run').onclick=()=>{roverContext.cinematic.su('record').onclick();roverContext.cinematic.production.directing=true;roverContext.cinematic.production.elapsed=0;roverContext.cinematic.production.next=0;roverContext.cinematic.production.throttle=roverContext.cinematic.production.steer=roverContext.cinematic.production.gunUntil=0;};
roverContext.initializeBinding("studioButton", document.createElement('button'));
roverContext.cinematic.studioButton.textContent='CINEMATIC STUDIO';
document.querySelector('#panel').append(roverContext.cinematic.studioButton);
roverContext.cinematic.studioButton.onclick=()=>{roverContext.cinematic.studioUI.style.display='block';};
roverContext.initializeBinding("studioStart", document.createElement('button'));
roverContext.cinematic.studioStart.id='studioStart';
roverContext.cinematic.studioStart.textContent='CINEMATIC STUDIO';
roverContext.startup.splash.append(roverContext.cinematic.studioStart);
roverContext.cinematic.studioStart.onclick=()=>{roverContext.startup.start.click();roverContext.cinematic.studioUI.style.display='block';};
roverContext.initializeBinding("demoStart", document.createElement('button'));
roverContext.cinematic.demoStart.id='demoStart';
roverContext.cinematic.demoStart.textContent='WATCH TRAILER';
roverContext.startup.splash.append(roverContext.cinematic.demoStart);
roverContext.cinematic.demoStart.onclick=()=>{roverContext.cinematic.demoOldGear=roverContext.input.gear;roverContext.cinematic.demoOldRocks=roverContext.terrain.rocksEnabled;roverContext.cinematic.trailerSites=roverContext.cinematic.trailerScout();roverContext.cinematic.trailerGroup=-1;roverContext.cinematic.demoActive=true;roverContext.cinematic.demoTime=0;roverContext.cinematic.demoScene=-1;document.body.classList.add('demo');roverContext.cinematic.demoUI.style.display='block';roverContext.startup.start.click();};
if (!roverContext.audio.integratedAudio) roverContext.services.audio.claimSoundtrack('standalone-rover',{playlist:roverContext.audio.playlist});
bootUpdate(100,'Mission ready');
clearInterval(window.bootTimer);
document.getElementById('bootClock').textContent=((performance.now()-window.bootStarted)/1000).toFixed(2)+'s';
roverContext.startup.splash.classList.add('gameReady');
roverContext.startup.start.disabled=false;
window.dispatchEvent(new Event('orbit-module-ready'));
roverContext.vehicle.last=performance.now();
requestAnimationFrame(roverContext.scheduler.loop);
addEventListener('resize',()=>{roverContext.render.r.setSize(innerWidth,innerHeight);roverContext.render.camera.aspect=innerWidth/innerHeight;roverContext.render.camera.updateProjectionMatrix()});
}
