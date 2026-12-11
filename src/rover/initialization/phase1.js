export async function initialize(roverContext) {
const requestAnimationFrame = callback => roverContext.services.scope.frame(callback);
const setTimeout = (callback,delay,...args) => roverContext.services.scope.timeout(() => callback(...args),delay);
const clearTimeout = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearTimeout(cancel); };
const setInterval = (callback,delay,...args) => roverContext.services.scope.interval(() => callback(...args),delay);
const clearInterval = cancel => { if (typeof cancel === "function") cancel(); else globalThis.clearInterval(cancel); };
const addEventListener = (...args) => roverContext.services.scope.listen(window,...args);

roverContext.initializeBinding("surfaceRay", new roverContext.dependencies.T.Raycaster());
roverContext.initializeBinding("down", new roverContext.dependencies.T.Vector3(0,-1,0));
roverContext.initializeBinding("impactRoll", 0);
roverContext.initializeBinding("chips", []);
for(let i=0;i<64;i++){let m=new roverContext.dependencies.T.Mesh(roverContext.terrain.rg,roverContext.terrain.rm);m.visible=false;roverContext.render.scene.add(m);roverContext.terrain.chips.push({m,life:0,v:new roverContext.dependencies.T.Vector3()})}
roverContext.initializeBinding("rockRay", new roverContext.dependencies.T.Raycaster());
document.querySelector('#toggle').onclick=()=>{let p=document.querySelector('#panel');p.hidden=!p.hidden};
roverContext.initializeBinding("keys", {});
addEventListener('keydown',e=>{roverContext.input.keys[e.key]=true;if(e.key.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>roverContext.input.keys[e.key]=false);
addEventListener('blur',()=>Object.keys(roverContext.input.keys).forEach(k=>roverContext.input.keys[k]=false));
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);roverContext.input.keys[b.dataset.k]=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>roverContext.input.keys[b.dataset.k]=false});
roverContext.initializeBinding("car", new roverContext.dependencies.T.Group());
roverContext.render.scene.add(roverContext.vehicle.car);
roverContext.initializeBinding("speed", 0);
roverContext.initializeBinding("yaw", 0);
roverContext.initializeBinding("steer", 0);
roverContext.initializeBinding("bend", 0);
roverContext.initializeBinding("mode", roverContext.config.mobileSafe?0:2);
roverContext.initializeBinding("lookYaw", 0);
roverContext.initializeBinding("lookPitch", 0);
roverContext.initializeBinding("wheels", []);
roverContext.initializeBinding("rear", undefined);
document.querySelector('#cam').onclick=()=>roverContext.input.mode=(roverContext.input.mode+1)%4;
document.querySelector('#reset').onclick=()=>{roverContext.vehicle.car.position.set(0,0,0);roverContext.vehicle.speed=roverContext.vehicle.yaw=roverContext.vehicle.steer=roverContext.vehicle.bend=roverContext.input.lookYaw=roverContext.input.lookPitch=0;roverContext.render.bodyY=null;roverContext.render.bodyPitch=0;roverContext.render.prevSpeed=0;roverContext.vehicle.airborne=false;roverContext.vehicle.verticalSpeed=0;roverContext.vehicle.landingShock=0};
try{const response=await window.roverDownload;if(!response.ok)throw Error('HTTP '+response.status);let modelBytes=response.bytes;const total=0;if(!modelBytes&&response.body&&total>0&&!response.headers.get('content-encoding')){let reader=response.body.getReader(),parts=[],loaded=0;while(true){let {done,value}=await reader.read();if(done)break;parts.push(value);loaded+=value.length;bootUpdate(15+Math.min(1,loaded/total)*30,'Receiving R-77 telemetry')}let bytes=new Uint8Array(loaded),offset=0;for(let part of parts){bytes.set(part,offset);offset+=part.length}modelBytes=bytes.buffer}else if(!modelBytes){modelBytes=await response.arrayBuffer()}bootUpdate(45,'Assembling the R-77');const gltf=await new roverContext.dependencies.GLTFLoader().setMeshoptDecoder(roverContext.dependencies.MeshoptDecoder).parseAsync(modelBytes,'');bootUpdate(55,'Rover standing by');roverContext.vehicle.car.add(gltf.scene);roverContext.vehicle.rear=roverContext.vehicle.car.getObjectByName('Rear_Articulation');if(!roverContext.vehicle.rear)throw Error('Rear articulation missing');for(const s of [-1,1])for(const z of [-2.45,0,2.45]){const name='wheel_'+s+'_'+z;const w=roverContext.vehicle.car.getObjectByName(name)||roverContext.vehicle.car.getObjectByName(name.replace(/\./g,''));if(!w){console.warn('Wheel missing:',name);continue;}const p=w.parent;const pivot=new roverContext.dependencies.T.Group();pivot.position.copy(w.position);p.add(pivot);w.position.set(0,0,0);pivot.add(w);roverContext.vehicle.wheels.push({w,pivot,z,side:s,base:pivot.position.clone()})}document.querySelector('#msg').textContent=roverContext.vehicle.wheels.length===6?'':'Wheel mapping: '+roverContext.vehicle.wheels.length+'/6 (driving enabled)'}catch(e){document.querySelector('#msg').textContent='Model load failed: '+e.message;throw e}
}
