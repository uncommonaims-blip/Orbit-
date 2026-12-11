export async function initialize(roverContext) {
const requestAnimationFrame = callback => roverContext.services.scope.frame(callback);
const setTimeout = (callback,delay,...args) => roverContext.services.scope.timeout(() => callback(...args),delay);
const clearTimeout = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearTimeout(cancel); };
const setInterval = (callback,delay,...args) => roverContext.services.scope.interval(() => callback(...args),delay);
const clearInterval = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearInterval(cancel); };
const addEventListener = (...args) => roverContext.services.scope.listen(window,...args);

roverContext.initializeBinding("gooMat", new roverContext.dependencies.T.MeshStandardMaterial({color:0x050609,metalness:.65,roughness:.19,emissive:0x160003}));
roverContext.initializeBinding("gooGeo", new roverContext.dependencies.T.SphereGeometry(1,12,8));
roverContext.initializeBinding("assimilator", new roverContext.dependencies.T.Mesh(roverContext.mission.gooGeo,roverContext.mission.gooMat));
roverContext.mission.assimilator.visible=false;
roverContext.combat.rival.add(roverContext.mission.assimilator);
roverContext.initializeBinding("infestation", new roverContext.dependencies.T.Group());
roverContext.render.scene.add(roverContext.mission.infestation);
roverContext.initializeBinding("colonies", []);
roverContext.initializeBinding("gooClock", 0);
roverContext.initializeBinding("missionKey", '');
roverContext.initializeBinding("liberation", false);
roverContext.initializeBinding("exploration", new URLSearchParams(location.search).get('mission')==='preload');
roverContext.initializeBinding("cubesLeft", 0);
roverContext.initializeBinding("missionComplete", false);
roverContext.initializeBinding("rematch", document.createElement('button'));
roverContext.mission.rematch.textContent='PLAY AGAIN';
roverContext.mission.rematch.style.cssText='position:absolute;left:50%;top:42%;transform:translateX(-50%);z-index:20;display:none';
document.body.append(roverContext.mission.rematch);
roverContext.mission.rematch.onclick=()=>{document.querySelector('#reset').click();if(roverContext.mission.liberation){roverContext.mission.missionComplete=false;roverContext.mission.cubesLeft=Math.max(2,Math.ceil(window.orbitMission.infection/20));roverContext.mission.seedGoo();}};
roverContext.initializeBinding("resetCombat", document.querySelector('#reset').onclick);
document.querySelector('#reset').onclick=()=>{roverContext.mission.resetCombat();roverContext.input.selectedTarget=null;roverContext.combat.playerMissiles=roverContext.combat.rivalMissiles=5;roverContext.combat.missileCooldown=0;roverContext.combat.enemyMissileCooldown=4;for(let q of roverContext.combat.missiles)q.m.removeFromParent();roverContext.combat.missiles.length=0;for(let p of roverContext.combat.ammoPacks)p.m.visible=true;for(let m of roverContext.combat.damageMarks)m.removeFromParent();roverContext.combat.damageMarks.length=0;roverContext.mission.rematch.style.display='none';roverContext.combat.playerHP=roverContext.combat.rivalHP=100;roverContext.combat.rivalStuck=roverContext.combat.rivalReverse=roverContext.combat.rivalEvade=roverContext.combat.rivalPlan=roverContext.combat.rivalRocket=0;roverContext.combat.rivalLastHP=100;roverContext.combat.rivalRide=roverContext.combat.rivalBend=roverContext.combat.rivalSteerVisual=0;roverContext.combat.rivalTreadLast.fill(null);roverContext.combat.rivalBody.setTranslation({x:35,y:roverContext.terrain.h(35,-40)+3,z:-40},true);roverContext.combat.rivalBody.setRotation({x:0,y:0,z:0,w:1},true);roverContext.combat.rivalBody.setLinvel({x:0,y:0,z:0},true);roverContext.combat.rivalBody.setAngvel({x:0,y:0,z:0},true);for(let q of roverContext.combat.shots){q.life=0;q.m.visible=false}};
roverContext.initializeBinding("rockToggle", document.createElement('button'));
roverContext.interface.rockToggle.textContent='ROCKS OFF';
roverContext.interface.rockToggle.style.cssText='padding:6px;font-size:12px';
document.querySelector('#panel').append(roverContext.interface.rockToggle);
roverContext.interface.rockToggle.onclick=()=>{roverContext.terrain.rocksEnabled=!roverContext.terrain.rocksEnabled;roverContext.interface.rockToggle.textContent=roverContext.terrain.rocksEnabled?'ROCKS ON':'ROCKS OFF';for(let c of roverContext.terrain.chunks.values())for(let b of c.blocks){b.m.visible=roverContext.terrain.rocksEnabled&&!b.destroyed;if(b.rb)b.rb.setEnabled(roverContext.terrain.rocksEnabled&&!b.destroyed)}};
roverContext.initializeBinding("ghosted", new Map());
roverContext.initializeBinding("playerMissiles", 5);
roverContext.initializeBinding("rivalMissiles", 5);
roverContext.initializeBinding("missileCooldown", 0);
roverContext.initializeBinding("enemyMissileCooldown", 4);
roverContext.initializeBinding("missiles", []);
roverContext.initializeBinding("ammoPacks", []);
roverContext.initializeBinding("missileButton", document.createElement('button'));
roverContext.combat.missileButton.style.cssText='position:absolute;right:12px;top:184px;z-index:5;padding:9px;font-size:13px';
document.body.append(roverContext.combat.missileButton);
roverContext.initializeBinding("missileGeo", new roverContext.dependencies.T.ConeGeometry(.23,1.6,8));
roverContext.initializeBinding("missileMat", new roverContext.dependencies.T.MeshBasicMaterial({color:0xffae46}));
roverContext.combat.missileButton.onpointerdown=e=>{e.preventDefault();e.stopPropagation();roverContext.combat.launchMissile(false)};
for(let i=0;i<12;i++){let angle=i*2.39996,rad=22+i*8,x=Math.sin(angle)*rad,z=Math.cos(angle)*rad,m=new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.BoxGeometry(1.3,.8,1.3),new roverContext.dependencies.T.MeshStandardMaterial({color:0x248aff,emissive:0x1255bb,emissiveIntensity:1.2}));m.position.set(x,roverContext.terrain.h(x,z)+.7,z);roverContext.render.scene.add(m);roverContext.combat.ammoPacks.push({m})}
}
