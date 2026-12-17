import { createScheduling } from "../../core/scheduling.js";
export async function initialize(roverContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(roverContext.services.scope);


await roverContext.environment.worldReady;
roverContext.terrain.stream(0,0);
bootUpdate(90,"Surveying landing zone");
roverContext.initializeBinding("chassis", roverContext.physics.physics.createRigidBody(roverContext.dependencies.RAPIER.RigidBodyDesc.dynamic().setTranslation(0,roverContext.terrain.h(0,0)+2.4,0).setLinearDamping(.12).setAngularDamping(1.15).setCcdEnabled(true)));
roverContext.physics.physics.createCollider(roverContext.dependencies.RAPIER.ColliderDesc.roundCuboid(1.3,.60,2.65,.25).setDensity(0).setFriction(.65),roverContext.physics.chassis);
for(let x of [-1.9,1.9])for(let z of [-2.45,0,2.45])roverContext.physics.physics.createCollider(roverContext.dependencies.RAPIER.ColliderDesc.ball(.76).setTranslation(x,-.65,z).setDensity(0).setFriction(.12),roverContext.physics.chassis);
roverContext.physics.physics.createCollider(roverContext.dependencies.RAPIER.ColliderDesc.cuboid(1.25,.35,2.1).setTranslation(0,1.05,0).setDensity(0),roverContext.physics.chassis);
roverContext.physics.physics.createCollider(roverContext.dependencies.RAPIER.ColliderDesc.cuboid(1.2,.22,2.4).setTranslation(0,-.35,-.15).setSensor(true).setDensity(650),roverContext.physics.chassis);
roverContext.initializeBinding("controller", roverContext.physics.physics.createVehicleController(roverContext.physics.chassis));
roverContext.physics.controller.indexUpAxis=1;
roverContext.physics.controller.setIndexForwardAxis=2;
for(let z of [-2.45,0,2.45])for(let x of [-1.9,1.9]){roverContext.physics.controller.addWheel({x,y:-.65,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.78,1.02);let i=roverContext.physics.controller.numWheels()-1;roverContext.physics.controller.setWheelSuspensionStiffness(i,35);roverContext.physics.controller.setWheelSuspensionCompression(i,4.8);roverContext.physics.controller.setWheelSuspensionRelaxation(i,5.5);roverContext.physics.controller.setWheelMaxSuspensionForce(i,45000);roverContext.physics.controller.setWheelFrictionSlip(i,3.5);roverContext.physics.controller.setWheelSideFrictionStiffness(i,.85)}
roverContext.initializeBinding("accumulator", 0);
roverContext.initializeBinding("rideCorrection", 0);
roverContext.initializeBinding("boostButton", document.querySelector('#boost'));
roverContext.initializeBinding("flightControl", new roverContext.dependencies.T.Vector3());
roverContext.initializeBinding("thrustVector", new roverContext.dependencies.T.Vector3(0,1,0));
roverContext.initializeBinding("driveDemand", 0);
roverContext.initializeBinding("driveForce", 0);
roverContext.initializeBinding("steeringDemand", 0);
roverContext.initializeBinding("assistTorque", 0);
roverContext.initializeBinding("boostPitch", 0);
roverContext.initializeBinding("pitchPointer", null);
roverContext.initializeBinding("pitchLimit", Math.PI/3);
roverContext.initializeBinding("pitchBar", document.createElement("div"));
roverContext.vehicle.pitchBar.style.cssText="position:fixed;right:8px;top:43%;transform:translateY(-50%);width:36px;height:clamp(100px,30vh,180px);border:1px solid #ffffff65;border-radius:20px;background:#18273555;touch-action:none;z-index:9;display:none;user-select:none";
roverContext.vehicle.pitchBar.innerHTML='<span style="position:absolute;top:4px;left:12px;color:#ffffff99">⌃</span><span style="position:absolute;bottom:4px;left:12px;color:#ffffff99">⌄</span><span style="position:absolute;left:50%;top:50%;width:30px;height:24px;border-radius:12px;background:#c8d9e0aa;transform:translate(-50%,-50%);text-align:center;color:#182735;font:10px/24px system-ui">0°</span>';
document.body.append(roverContext.vehicle.pitchBar);
roverContext.initializeBinding("pitchKnob", roverContext.vehicle.pitchBar.lastElementChild);
roverContext.vehicle.pitchBar.onpointerdown=e=>{if((roverContext.vehicle.boostTime<=0&&roverContext.flight.ascentPhase==="ground")||roverContext.vehicle.pitchPointer!==null)return;e.preventDefault();e.stopPropagation();roverContext.vehicle.pitchPointer=e.pointerId;roverContext.vehicle.pitchBar.setPointerCapture(e.pointerId);roverContext.vehicle.movePitch(e)};
roverContext.vehicle.pitchBar.onpointermove=e=>{if(e.pointerId===roverContext.vehicle.pitchPointer){e.preventDefault();roverContext.vehicle.movePitch(e)}};
for(let ev of ["pointerup","pointercancel","lostpointercapture"])roverContext.services.scope.listen(roverContext.vehicle.pitchBar,ev,e=>{if(e.pointerId===roverContext.vehicle.pitchPointer)roverContext.vehicle.pitchPointer=null});
addEventListener("blur",()=>roverContext.vehicle.pitchPointer=null);
roverContext.initializeBinding("boostYawInput", 0);
roverContext.initializeBinding("boostYawPointer", null);
roverContext.initializeBinding("boostYawStart", 0);
roverContext.initializeBinding("boostYawBar", document.createElement("div"));
roverContext.vehicle.boostYawBar.id="orbitYawScrubber";
roverContext.vehicle.boostYawBar.style.cssText="position:fixed;top:59%;left:25%;transform:translate(-50%,-50%);width:clamp(100px,23vw,170px);height:36px;border:1px solid #ffffff65;border-radius:20px;background:#18273555;touch-action:none;z-index:9;display:none;user-select:none";
roverContext.vehicle.boostYawBar.innerHTML='<span style="position:absolute;left:10px;top:7px;color:#ffffff99">‹</span><span style="position:absolute;right:10px;top:7px;color:#ffffff99">›</span><span style="position:absolute;left:50%;top:50%;width:28px;height:24px;border-radius:12px;background:#c8d9e0aa;transform:translate(-50%,-50%);text-align:center;color:#182735;font:18px system-ui">↻</span>';
document.body.append(roverContext.vehicle.boostYawBar);
roverContext.initializeBinding("boostYawKnob", roverContext.vehicle.boostYawBar.lastElementChild);
roverContext.vehicle.boostYawBar.onpointerdown=e=>{if((roverContext.vehicle.boostTime<=0&&roverContext.flight.ascentPhase==="ground")||roverContext.vehicle.boostYawPointer!==null)return;e.preventDefault();e.stopPropagation();roverContext.vehicle.boostYawPointer=e.pointerId;roverContext.vehicle.boostYawStart=roverContext.vehicle.boostYawBar.getBoundingClientRect().left+roverContext.vehicle.boostYawBar.clientWidth/2;roverContext.vehicle.boostYawBar.setPointerCapture(e.pointerId);roverContext.vehicle.boostYawInput=roverContext.dependencies.T.MathUtils.clamp((e.clientX-roverContext.vehicle.boostYawStart)/(roverContext.vehicle.boostYawBar.clientWidth*.34),-1,1);roverContext.vehicle.boostYawKnob.style.left=(50+roverContext.vehicle.boostYawInput*34)+"%"};
roverContext.vehicle.boostYawBar.onpointermove=e=>{if(e.pointerId!==roverContext.vehicle.boostYawPointer)return;e.preventDefault();roverContext.vehicle.boostYawInput=roverContext.dependencies.T.MathUtils.clamp((e.clientX-roverContext.vehicle.boostYawStart)/(roverContext.vehicle.boostYawBar.clientWidth*.34),-1,1);roverContext.vehicle.boostYawKnob.style.left=(50+roverContext.vehicle.boostYawInput*34)+"%"};
for(let ev of ["pointerup","pointercancel","lostpointercapture"])roverContext.services.scope.listen(roverContext.vehicle.boostYawBar,ev,e=>{if(e.pointerId===roverContext.vehicle.boostYawPointer)roverContext.vehicle.clearBoostYaw()});
addEventListener("blur",roverContext.vehicle.clearBoostYaw);
roverContext.initializeBinding("boostLevel", 1);
roverContext.initializeBinding("boostTime", 0);
roverContext.initializeBinding("boostCooldown", 0);
roverContext.initializeBinding("recoveryBoost", false);
roverContext.initializeBinding("boostHeading", 0);
roverContext.initializeBinding("nozzles", []);
for(let x of [-1.65,1.65])for(let z of [-2.4,2.4]){let mount=new roverContext.dependencies.T.Group();roverContext.render.scene.add(mount);let flame=new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.ConeGeometry(.32,2.4,12),new roverContext.dependencies.T.MeshBasicMaterial({color:0xff9b37,transparent:true,opacity:.8,depthWrite:false}));flame.rotation.z=Math.PI;flame.position.y=-1.2;mount.add(flame);let core=new roverContext.dependencies.T.Mesh(new roverContext.dependencies.T.ConeGeometry(.16,1.5,10),new roverContext.dependencies.T.MeshBasicMaterial({color:0xc7f5ff,transparent:true,opacity:.95,depthWrite:false}));core.rotation.z=Math.PI;core.position.y=-.75;mount.add(core);mount.visible=false;roverContext.vehicle.nozzles.push({mount,local:new roverContext.dependencies.T.Vector3(Math.sign(x)*(z>0?.85:1.05),-.55,z)})}
roverContext.vehicle.boostButton.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(roverContext.flight.ascentPhase!=="ground"){roverContext.flight.ascentThrust=!roverContext.flight.ascentThrust;return}if(roverContext.vehicle.boostTime>0){roverContext.vehicle.boostLevel=Math.min(3,roverContext.vehicle.boostLevel+1);roverContext.audio.sound("rocket");return}if(roverContext.vehicle.boostCooldown>0)return;let q=new roverContext.dependencies.T.Quaternion().copy(roverContext.physics.chassis.rotation()),up=new roverContext.dependencies.T.Vector3(0,1,0).applyQuaternion(q);roverContext.vehicle.recoveryBoost=up.y<.55;roverContext.vehicle.boostHeading=roverContext.vehicle.yaw;roverContext.vehicle.setBoostPitch(0);roverContext.vehicle.clearBoostYaw();roverContext.vehicle.boostLevel=1;roverContext.vehicle.boostTime=6.5;roverContext.audio.sound('rocket')};
roverContext.initializeBinding("soilClock", 0);
}
