export async function initialize(roverContext) {
const requestAnimationFrame = callback => roverContext.services.scope.frame(callback);
const setTimeout = (callback,delay,...args) => roverContext.services.scope.timeout(() => callback(...args),delay);
const clearTimeout = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearTimeout(cancel); };
const setInterval = (callback,delay,...args) => roverContext.services.scope.interval(() => callback(...args),delay);
const clearInterval = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearInterval(cancel); };
const addEventListener = (...args) => roverContext.services.scope.listen(window,...args);

roverContext.initializeBinding("density", {value:.85});
document.querySelector('#haze').oninput=e=>roverContext.vehicle.density.value=+e.target.value;
roverContext.initializeBinding("skyUniform", {top:{value:new roverContext.dependencies.T.Color('#241941')},bottom:{value:new roverContext.dependencies.T.Color('#e5a68a')}});
roverContext.initializeBinding("sky", new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.SphereGeometry(3900,32,20),new roverContext.dependencies.T.ShaderMaterial({side:roverContext.dependencies.T.BackSide,depthWrite:false,uniforms:roverContext.vehicle.skyUniform,vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 dir; uniform vec3 top,bottom; void main(){float y=clamp(normalize(dir).y,0.,1.);gl_FragColor=vec4(mix(bottom,top,pow(y,.65)),1.); #include <colorspace_fragment>\n}'.replace('; #include',';\n#include')})));
roverContext.vehicle.sky.renderOrder=-100;
roverContext.render.scene.add(roverContext.vehicle.sky);
roverContext.initializeBinding("seed", 719);
roverContext.initializeBinding("rnd", ()=>{roverContext.environment.seed=(Math.imul(roverContext.environment.seed,1664525)+1013904223)>>>0;return roverContext.environment.seed/4294967296});
roverContext.initializeBinding("bootYield", ()=>new Promise(resolve=>setTimeout(resolve,0)));
roverContext.initializeBinding("celestial", []);
roverContext.initializeBinding("worldReady", roverContext.environment.world().catch(e=>{console.error(e);document.querySelector('#msg').textContent='Mapping the frontier warning: '+e.message}));
roverContext.initializeBinding("touches", new Map());
roverContext.initializeBinding("sticks", {drive:null,fire:null});
roverContext.initializeBinding("driveX", 0);
roverContext.initializeBinding("driveY", 0);
roverContext.initializeBinding("aimYaw", 0);
roverContext.initializeBinding("firing", false);
roverContext.initializeBinding("zoom", 1);
roverContext.initializeBinding("pinch", null);
roverContext.initializeBinding("swapped", false);
roverContext.initializeBinding("gear", 2);
roverContext.initializeBinding("gearSpeeds", [8/3.6,20/3.6,47/3.6,72/3.6,105/3.6,145/3.6]);
try{roverContext.input.swapped=localStorage.getItem('orbitSwap')==='true';let g=Number(localStorage.getItem('orbitGear'));if(localStorage.getItem('orbitGear')!==null&&Number.isInteger(g)&&g>=0&&g<roverContext.config.gearSpeeds.length)roverContext.input.gear=g}catch{}
document.querySelector('#swap').onclick=()=>{for(let id of [...roverContext.input.touches.keys()])roverContext.input.release(id);roverContext.input.swapped=!roverContext.input.swapped;roverContext.environment.controlsUI()};
for(let [id,delta] of [['gearDown',-1],['gearUp',1]]){let el=document.querySelector('#'+id);el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();roverContext.input.gear=roverContext.dependencies.T.MathUtils.clamp(roverContext.input.gear+delta,0,roverContext.config.gearSpeeds.length-1);roverContext.environment.controlsUI()};el.onclick=e=>{if(e.detail===0){roverContext.input.gear=roverContext.dependencies.T.MathUtils.clamp(roverContext.input.gear+delta,0,roverContext.config.gearSpeeds.length-1);roverContext.environment.controlsUI()}};}
roverContext.environment.controlsUI();
roverContext.initializeBinding("turretCandidates", []);
roverContext.vehicle.car.traverse(o=>{if(/turret|yaw.pivot/i.test(o.name))roverContext.input.turretCandidates.push(o)});
roverContext.initializeBinding("turret", roverContext.input.turretCandidates.find(o=>/turret.*yaw|yaw.*turret/i.test(o.name))||roverContext.input.turretCandidates.find(o=>/turret.*pivot|turret.*rotat/i.test(o.name))||roverContext.input.turretCandidates.find(o=>o.isGroup&&/turret/i.test(o.name)));
roverContext.initializeBinding("turretBase", roverContext.input.turret?.rotation.y||0);
roverContext.initializeBinding("muzzleLocal", null);
if(roverContext.input.turret){roverContext.vehicle.car.updateMatrixWorld(true);let best=-Infinity,tip=null;roverContext.input.turret.traverse(o=>{if(!o.isMesh||!o.geometry)return;let p=o.geometry.attributes.position;if(!p)return;for(let i=0;i<p.count;i++){let v=roverContext.input.turret.worldToLocal(o.localToWorld(new roverContext.dependencies.T.Vector3().fromBufferAttribute(p,i)));if(-v.z>best){best=-v.z;tip=v.clone()}}});if(tip){let sum=new roverContext.dependencies.T.Vector3(),count=0;roverContext.input.turret.traverse(o=>{if(!o.isMesh||!o.geometry)return;let p=o.geometry.attributes.position;if(!p)return;for(let i=0;i<p.count;i++){let v=roverContext.input.turret.worldToLocal(o.localToWorld(new roverContext.dependencies.T.Vector3().fromBufferAttribute(p,i)));if(-v.z>best-.09){sum.add(v);count++}}});roverContext.input.muzzleLocal=count?sum.divideScalar(count):tip;}}
console.log('Turret candidates',roverContext.input.turretCandidates.map(o=>o.name),'selected',roverContext.input.turret?.name);
roverContext.initializeBinding("ui", {drive:roverContext.input.stickUI(),fire:roverContext.input.stickUI()});
roverContext.initializeBinding("selectedTarget", null);
roverContext.initializeBinding("targetTapTimer", null);
roverContext.initializeBinding("targetRay", new roverContext.dependencies.T.Raycaster());
roverContext.initializeBinding("targetMark", document.createElement("div"));
roverContext.input.targetMark.style.cssText="position:fixed;width:38px;height:38px;border:2px solid #ff3535;border-radius:50%;color:#ff3535;display:none;pointer-events:none;z-index:8;transform:translate(-50%,-50%);text-align:center;line-height:34px;font-size:24px;text-shadow:0 0 5px red";
roverContext.input.targetMark.textContent="+";
document.body.append(roverContext.input.targetMark);
roverContext.initializeBinding("brakePointer", null);
roverContext.initializeBinding("brakeUntil", 0);
roverContext.initializeBinding("lastFireTap", null);
roverContext.initializeBinding("lastDriveTap", null);
roverContext.initializeBinding("handbrake", false);
roverContext.initializeBinding("brakeLabel", document.createElement("div"));
roverContext.input.brakeLabel.style.cssText="position:fixed;left:50%;bottom:25%;transform:translateX(-50%);color:#ffb46a;font:bold 15px system-ui;pointer-events:none;z-index:5;display:none";
roverContext.input.brakeLabel.textContent="E-BRAKE";
document.body.append(roverContext.input.brakeLabel);
roverContext.initializeBinding("attitudeMode", false);
roverContext.initializeBinding("attX", 0);
roverContext.initializeBinding("attY", 0);
}
