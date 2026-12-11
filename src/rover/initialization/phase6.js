import { createScheduling } from "../../core/scheduling.js";
export async function initialize(roverContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(roverContext.services.scope);


roverContext.initializeBinding("treadCapacity", 12000);
roverContext.initializeBinding("treadCanvas", document.createElement('canvas'));
roverContext.vehicle.treadCanvas.width=128;
roverContext.vehicle.treadCanvas.height=64;
roverContext.initializeBinding("tc", roverContext.vehicle.treadCanvas.getContext('2d'));
roverContext.vehicle.tc.fillStyle='#fff';
for(let side of [-1,1])for(let j=0;j<3;j++){roverContext.vehicle.tc.save();roverContext.vehicle.tc.translate(64+side*(18+j*14),32);roverContext.vehicle.tc.rotate(side*.55);roverContext.vehicle.tc.fillRect(-8,-22,16,44);roverContext.vehicle.tc.restore()}
roverContext.vehicle.tc.fillRect(59,8,10,48);
roverContext.initializeBinding("treadTexture", new roverContext.dependencies.T.CanvasTexture(roverContext.vehicle.treadCanvas));
roverContext.initializeBinding("treadMesh", new roverContext.dependencies.T.InstancedMesh(new roverContext.dependencies.T.PlaneGeometry(.98,.36),new roverContext.dependencies.T.MeshBasicMaterial({color:0x493527,map:roverContext.vehicle.treadTexture,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:roverContext.dependencies.T.DoubleSide}),roverContext.vehicle.treadCapacity));
roverContext.vehicle.treadMesh.count=0;
roverContext.vehicle.treadMesh.frustumCulled=false;
roverContext.render.scene.add(roverContext.vehicle.treadMesh);
roverContext.initializeBinding("treadCursor", 0);
roverContext.initializeBinding("treadTotal", 0);
roverContext.initializeBinding("treadLast", Array(6).fill(null));
roverContext.initializeBinding("treadDummy", new roverContext.dependencies.T.Object3D());
roverContext.initializeBinding("sprayClock", 0);
roverContext.initializeBinding("winchButton", document.querySelector('#winch'));
roverContext.initializeBinding("winchStatus", document.querySelector('#winchStatus'));
roverContext.initializeBinding("winchMode", 0);
roverContext.initializeBinding("winchAge", 0);
roverContext.initializeBinding("cableLength", 0);
roverContext.initializeBinding("anchorBody", null);
roverContext.initializeBinding("anchorLocal", null);
roverContext.initializeBinding("anchor", new roverContext.dependencies.T.Vector3());
roverContext.initializeBinding("rocketV", new roverContext.dependencies.T.Vector3());
roverContext.initializeBinding("launchPoint", new roverContext.dependencies.T.Vector3());
roverContext.initializeBinding("rocket", new roverContext.dependencies.T.Group());
roverContext.initializeBinding("rocketMat", new roverContext.dependencies.T.MeshStandardMaterial({color:0xffb444,metalness:.65,roughness:.3}));
roverContext.initializeBinding("shaft", new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.CylinderGeometry(.12,.18,.85,8),roverContext.winch.rocketMat));
roverContext.winch.shaft.rotation.x=Math.PI/2;
roverContext.winch.rocket.add(roverContext.winch.shaft);
roverContext.initializeBinding("tip", new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.ConeGeometry(.19,.4,8),roverContext.winch.rocketMat));
roverContext.winch.tip.rotation.x=-Math.PI/2;
roverContext.winch.tip.position.z=-.55;
roverContext.winch.rocket.add(roverContext.winch.tip);
roverContext.initializeBinding("hooks", []);
for(let i=0;i<4;i++){let hook=new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.BoxGeometry(.1,.65,.13),roverContext.winch.rocketMat);hook.position.z=.1;let pivot=new roverContext.dependencies.T.Group();pivot.rotation.z=i*Math.PI/2;pivot.add(hook);roverContext.winch.rocket.add(pivot);roverContext.winch.hooks.push(hook)}
roverContext.render.scene.add(roverContext.winch.rocket);
roverContext.winch.rocket.visible=false;
roverContext.initializeBinding("cable", new roverContext.dependencies.T.Group());
roverContext.render.scene.add(roverContext.winch.cable);
roverContext.winch.cable.visible=false;
roverContext.initializeBinding("strandGeo", new roverContext.dependencies.T.CylinderGeometry(.026,.026,1,6));
roverContext.initializeBinding("strandMats", [new roverContext.dependencies.T.MeshStandardMaterial({color:0x9ca9b3,metalness:.8,roughness:.34}),new roverContext.dependencies.T.MeshStandardMaterial({color:0x515e68,metalness:.75,roughness:.4})]);
roverContext.initializeBinding("strandCount", 6);
roverContext.initializeBinding("segmentCount", 384);
roverContext.initializeBinding("strands", Array.from({length:roverContext.winch.strandCount},(_,i)=>{let m=new roverContext.dependencies.T.InstancedMesh(roverContext.winch.strandGeo,roverContext.winch.strandMats[i%2],roverContext.winch.segmentCount);m.frustumCulled=false;roverContext.winch.cable.add(m);return m}));
roverContext.initializeBinding("strandDummy", new roverContext.dependencies.T.Object3D());
roverContext.initializeBinding("axisY", new roverContext.dependencies.T.Vector3(0,1,0));
roverContext.winch.winchButton.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(roverContext.winch.winchMode){roverContext.winch.winchClear('Released');return}roverContext.winch.launchPoint.copy(roverContext.winch.winchOrigin());roverContext.winch.anchor.copy(roverContext.winch.launchPoint);let dir=new roverContext.dependencies.T.Vector3(0,0,-1).applyQuaternion(new roverContext.dependencies.T.Quaternion().copy(roverContext.physics.chassis.rotation()));if(roverContext.vehicle.boostTime<=0){dir.y=0;if(dir.lengthSq()<.01)dir.set(-Math.sin(roverContext.vehicle.yaw),0,-Math.cos(roverContext.vehicle.yaw));dir.normalize();let ahead=roverContext.terrain.wheelGround(roverContext.winch.launchPoint.x+dir.x*12,roverContext.winch.launchPoint.z+dir.z*12)-roverContext.winch.launchPoint.y;dir.y=Math.max(.24,Math.min(1.8,(ahead+3)/12));}roverContext.cockpit.cpWinchRate=3;if(roverContext.cockpit.cpGrapple&&roverContext.combat.rivalHP>0){let d=new roverContext.dependencies.T.Vector3().copy(roverContext.combat.rivalBody.translation()).sub(roverContext.winch.launchPoint),t=d.length()/34;if(t<2.4){d.addScaledVector(new roverContext.dependencies.T.Vector3().copy(roverContext.combat.rivalBody.linvel()),t);d.y+=7*t*t;dir.copy(d.normalize())}}roverContext.winch.rocketV.copy(dir.normalize().multiplyScalar(34));roverContext.winch.winchMode=1;roverContext.winch.winchAge=0;roverContext.winch.rocket.visible=roverContext.winch.cable.visible=true;roverContext.winch.winchButton.textContent='✕ RELEASE';roverContext.winch.winchStatus.textContent='Launching anchor';for(let hook of roverContext.winch.hooks){hook.position.y=.08;hook.rotation.x=0}};
}
