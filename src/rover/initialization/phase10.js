import { createScheduling } from "../../core/scheduling.js";
export async function initialize(roverContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(roverContext.services.scope);


roverContext.services.scope.listen(document,'pointerdown',roverContext.audio.audioStart,{passive:true});
roverContext.services.scope.listen(document,'keydown',roverContext.audio.audioStart);
roverContext.audio.audioButton.onclick=()=>{roverContext.audio.muted=!roverContext.audio.muted;roverContext.audio.audioButton.textContent=roverContext.audio.muted?'♪ AUDIO OFF':'♪ AUDIO ON';if(roverContext.audio.master)roverContext.audio.master.gain.setTargetAtTime(roverContext.audio.muted?0:.65,roverContext.audio.ac.currentTime,.05);if(roverContext.audio.muted)roverContext.audio.music.pause();else roverContext.audio.audioStart()};
roverContext.services.scope.listen(document,'visibilitychange',()=>{if(document.hidden){roverContext.audio.music.pause();if(roverContext.audio.ac)roverContext.audio.ac.suspend().catch(()=>{})}else if(!roverContext.audio.muted)roverContext.audio.audioStart()});
roverContext.initializeBinding("prefetchedSfx", new Map());
roverContext.initializeBinding("splash", document.querySelector('#splash'));
roverContext.initializeBinding("start", document.querySelector('#splashStart'));
bootUpdate(96,'Calibrating mission systems');
roverContext.startup.start.onclick=()=>{if(roverContext.cockpit.missionStarted)return;roverContext.cockpit.missionStarted=true;if(window.orbitModuleActive!==false)roverContext.audio.audioStart();if(new URLSearchParams(location.search).has('mission')){roverContext.vehicle.last=performance.now();roverContext.startup.splash.remove();return;}try{if(!roverContext.config.mobileSafe&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{})}catch(e){}roverContext.vehicle.last=performance.now();roverContext.startup.start.classList.add('launching');roverContext.startup.start.disabled=true;setTimeout(()=>{roverContext.startup.splash.style.opacity='0';setTimeout(()=>roverContext.startup.splash.remove(),650)},180)};
roverContext.initializeBinding("demoActive", false);
roverContext.initializeBinding("demoTime", 0);
roverContext.initializeBinding("demoScene", -1);
roverContext.initializeBinding("demoOldGear", roverContext.input.gear);
roverContext.initializeBinding("demoOldRocks", false);
roverContext.initializeBinding("demoShots", [[3,'R-77',''],[4,'',''],[6,'',''],[6,'',''],[4,'',''],[5,'',''],[3,'ORBIT','R-77 ROVER EXPERIENCE']]);
roverContext.initializeBinding("demoUI", document.createElement('div'));
roverContext.cinematic.demoUI.id='demoUI';
roverContext.cinematic.demoUI.innerHTML='<div id="demoTitle"></div><div id="demoSub"></div><button id="demoExit">TAKE CONTROL</button><div id="demoProgress"></div>';
document.body.append(roverContext.cinematic.demoUI);
document.querySelector('#demoExit').onclick=roverContext.cinematic.demoStop;
roverContext.initializeBinding("demoTarget", null);
roverContext.initializeBinding("demoPhase", 0);
roverContext.initializeBinding("demoThrottle", 0);
roverContext.initializeBinding("demoSteer", 0);
roverContext.initializeBinding("demoSite", null);
roverContext.initializeBinding("demoRock", null);
roverContext.initializeBinding("demoFired", false);
roverContext.initializeBinding("trailerSites", null);
roverContext.initializeBinding("trailerGroup", -1);
roverContext.initializeBinding("studio", {frames:[],keys:[],record:false,review:false,playing:false,time:0,clock:0,rate:1,objects:[],saved:null});
roverContext.initializeBinding("studioUI", document.createElement('div'));
roverContext.cinematic.studioUI.style.cssText='position:fixed;bottom:8px;left:8px;right:8px;z-index:90;background:#101923ed;color:white;padding:8px;border:1px solid #69b6ca;border-radius:9px;display:none;font:12px sans-serif;touch-action:manipulation';
}
