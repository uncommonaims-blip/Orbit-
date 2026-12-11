export async function initialize(roverContext) {
const requestAnimationFrame = callback => roverContext.services.scope.frame(callback);
const setTimeout = (callback,delay,...args) => roverContext.services.scope.timeout(() => callback(...args),delay);
const clearTimeout = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearTimeout(cancel); };
const setInterval = (callback,delay,...args) => roverContext.services.scope.interval(() => callback(...args),delay);
const clearInterval = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearInterval(cancel); };
const addEventListener = (...args) => roverContext.services.scope.listen(window,...args);

roverContext.initializeBinding("attitudeButton", document.createElement('button'));
roverContext.input.attitudeButton.id='attitudeToggle';
roverContext.input.attitudeButton.textContent='ATTITUDE';
document.body.append(roverContext.input.attitudeButton);
roverContext.input.attitudeButton.onpointerdown=e=>{e.preventDefault();e.stopPropagation();roverContext.input.attitudeMode=!roverContext.input.attitudeMode;roverContext.input.attX=roverContext.input.attY=0;roverContext.input.firing=false;roverContext.input.attitudeButton.classList.toggle('engaged',roverContext.input.attitudeMode)};
roverContext.render.r.domElement.style.touchAction='none';
roverContext.services.scope.listen(roverContext.render.r.domElement,'pointerdown',e=>{let zone=(roverContext.flight.ascentPhase==='return'||roverContext.flight.ascentPhase==='couple')&&e.clientX>innerWidth*.35&&e.clientX<innerWidth*.65?'camera':e.clientY<innerHeight*2/3?'camera':(e.clientX<innerWidth/2)!==roverContext.input.swapped?'drive':'fire';if(zone!=='camera'&&roverContext.input.sticks[zone])return;let p={id:e.pointerId,zone,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,active:false,downAt:performance.now()};roverContext.input.touches.set(p.id,p);roverContext.render.r.domElement.setPointerCapture(p.id);if(zone!=='camera'){roverContext.input.sticks[zone]=p;if(zone==='fire'&&roverContext.input.lastFireTap&&performance.now()-roverContext.input.lastFireTap.t<300&&Math.hypot(p.x-roverContext.input.lastFireTap.x,p.y-roverContext.input.lastFireTap.y)<65){roverContext.input.lastFireTap=null;clearTimeout(roverContext.input.targetTapTimer);p.brake=true;roverContext.input.brakePointer=p.id;roverContext.input.brakeUntil=performance.now()+350;roverContext.input.firing=false;}else{p.started=performance.now();p.timer=setTimeout(()=>roverContext.input.activate(p),160)}}else{let c=roverContext.input.cameraTouches();if(c.length===2){c.forEach(t=>t.multi=true);}if(c.length===2)roverContext.input.pinch={d:Math.max(1,Math.hypot(c[0].x-c[1].x,c[0].y-c[1].y)),zoom:roverContext.input.zoom}}});
roverContext.services.scope.listen(roverContext.render.r.domElement,'pointermove',e=>{let p=roverContext.input.touches.get(e.pointerId);if(!p)return;let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(p.zone==='camera'&&(roverContext.flight.ascentPhase==='return'||roverContext.flight.ascentPhase==='couple')&&p.x0>innerWidth*.35&&p.x0<innerWidth*.65&&Math.abs(p.y-p.y0)>Math.abs(p.x-p.x0)){roverContext.flight.descentRate=roverContext.dependencies.T.MathUtils.clamp(roverContext.flight.descentRate+dy*.12,0,22);p.multi=true;return}if(p.zone!=='camera'){roverContext.input.moveStick(p);return}if(roverContext.input.mode===2){roverContext.cockpit.cpGlance=roverContext.dependencies.T.MathUtils.clamp(roverContext.cockpit.cpGlance-dx*.009,-Math.PI,Math.PI);roverContext.cockpit.cpGlancePitch=roverContext.dependencies.T.MathUtils.clamp(roverContext.cockpit.cpGlancePitch-dy*.006,-.65,.65);return}let c=roverContext.input.cameraTouches();if(c.length>=2){let d=Math.max(1,Math.hypot(c[0].x-c[1].x,c[0].y-c[1].y));if(!roverContext.input.pinch)roverContext.input.pinch={d,zoom:roverContext.input.zoom};roverContext.input.zoom=roverContext.dependencies.T.MathUtils.clamp(roverContext.input.pinch.zoom*roverContext.input.pinch.d/d,.45,8)}else{roverContext.input.lookYaw-=dx*.006;roverContext.input.lookPitch=roverContext.dependencies.T.MathUtils.clamp(roverContext.input.lookPitch-dy*.08,-6,24)}});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])roverContext.services.scope.listen(roverContext.render.r.domElement,ev,e=>roverContext.input.release(e.pointerId,ev==="pointerup"));
addEventListener('blur',()=>{for(let id of [...roverContext.input.touches.keys()])roverContext.input.release(id);roverContext.input.brakePointer=null;roverContext.input.brakeUntil=0;roverContext.input.lastFireTap=null});
roverContext.services.scope.listen(roverContext.render.r.domElement,'wheel',e=>{e.preventDefault();if(roverContext.input.mode===2)return;roverContext.input.zoom=roverContext.dependencies.T.MathUtils.clamp(roverContext.input.zoom*Math.exp(e.deltaY*.001),.45,8)},{passive:false});
roverContext.initializeBinding("shots", []);
roverContext.initializeBinding("shotGeo", new roverContext.dependencies.T.CylinderGeometry(.055,.055,2.4,6));
roverContext.initializeBinding("shotMat", new roverContext.dependencies.T.MeshBasicMaterial({color:0xffffe9}));
roverContext.initializeBinding("haloGeo", new roverContext.dependencies.T.CylinderGeometry(.14,.14,3.2,8));
roverContext.initializeBinding("haloMat", new roverContext.dependencies.T.MeshBasicMaterial({color:0xffa52d,transparent:true,opacity:.55,depthWrite:false,blending:roverContext.dependencies.T.AdditiveBlending}));
for(let i=0;i<40;i++){let m=new roverContext.dependencies.T.Group();m.add(new roverContext.dependencies.T.Mesh(roverContext.combat.shotGeo,roverContext.combat.shotMat),new roverContext.dependencies.T.Mesh(roverContext.combat.haloGeo,roverContext.combat.haloMat));m.visible=false;roverContext.render.scene.add(m);roverContext.combat.shots.push({m,life:0,v:new roverContext.dependencies.T.Vector3()})}
roverContext.initializeBinding("flash", new roverContext.dependencies.T.Group());
roverContext.initializeBinding("starGeo", roverContext.combat.starGeometry());
for(let i=0;i<2;i++){let m=new roverContext.dependencies.T.Mesh(roverContext.combat.starGeo,new roverContext.dependencies.T.MeshBasicMaterial({color:i?0xffffef:0xff9b26,side:roverContext.dependencies.T.DoubleSide,transparent:true,opacity:i?1:.8,depthWrite:false,blending:roverContext.dependencies.T.AdditiveBlending}));m.scale.setScalar(i?.48:1);m.position.z=i*.015;roverContext.combat.flash.add(m)}
roverContext.combat.flash.visible=false;
roverContext.render.scene.add(roverContext.combat.flash);
roverContext.initializeBinding("flashLife", 0);
roverContext.initializeBinding("fireClock", 0);
roverContext.initializeBinding("recoil", 0);
roverContext.initializeBinding("barrelPivot", roverContext.input.turretCandidates.find(o=>o!==roverContext.input.turret&&/elevation|pitch/i.test(o.name)&&!o.isMesh));
roverContext.initializeBinding("barrelBase", roverContext.combat.barrelPivot?.position.clone());
roverContext.initializeBinding("barrelRot", roverContext.combat.barrelPivot?.rotation.clone());
roverContext.initializeBinding("barrelMuzzle", null);
if(roverContext.combat.barrelPivot&&roverContext.input.turret&&roverContext.input.muzzleLocal){roverContext.vehicle.car.updateMatrixWorld(true);roverContext.combat.barrelMuzzle=roverContext.combat.barrelPivot.worldToLocal(roverContext.input.turret.localToWorld(roverContext.input.muzzleLocal.clone()))}
roverContext.initializeBinding("turretPos", roverContext.input.turret?.position.clone());
roverContext.initializeBinding("dustCanvas", document.createElement('canvas'));
roverContext.render.dustCanvas.width=roverContext.render.dustCanvas.height=64;
roverContext.initializeBinding("dc", roverContext.render.dustCanvas.getContext('2d'));
roverContext.initializeBinding("dg", roverContext.render.dc.createRadialGradient(32,32,0,32,32,32));
roverContext.render.dg.addColorStop(0,'rgba(214,157,105,.65)');
roverContext.render.dg.addColorStop(.45,'rgba(190,133,85,.3)');
roverContext.render.dg.addColorStop(1,'rgba(190,133,85,0)');
roverContext.render.dc.fillStyle=roverContext.render.dg;
roverContext.render.dc.fillRect(0,0,64,64);
roverContext.initializeBinding("dustTex", new roverContext.dependencies.T.CanvasTexture(roverContext.render.dustCanvas));
roverContext.initializeBinding("dust", []);
for(let i=0;i<48;i++){let o=new roverContext.dependencies.T.Sprite(new roverContext.dependencies.T.SpriteMaterial({map:roverContext.render.dustTex,transparent:true,depthWrite:false,opacity:0}));o.visible=false;roverContext.render.scene.add(o);roverContext.render.dust.push({o,life:0,v:new roverContext.dependencies.T.Vector3()})}
roverContext.initializeBinding("emit", 0);
roverContext.initializeBinding("prevSpeed", 0);
roverContext.initializeBinding("bodyY", null);
roverContext.initializeBinding("bodyPitch", 0);
roverContext.initializeBinding("bodyRoll", 0);
}
