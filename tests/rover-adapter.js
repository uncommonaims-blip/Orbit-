// Injected by the browser tests into the real ES module. Never included in a build.
// Fixtures arrange a deterministic scene; production movement, weapons, raycasts,
// damage, mission completion and postMessage handlers remain unchanged.
window.__roverTest = {
  state: () => ({started:roverContext.cockpit.missionStarted, active:window.orbitModuleActive,
    position:[roverContext.vehicle.car.position.x,roverContext.vehicle.car.position.y,roverContext.vehicle.car.position.z], hp:roverContext.combat.playerHP,
    rivalHP:roverContext.combat.rivalHP, missionKey:roverContext.mission.missionKey, liberation:roverContext.mission.liberation, exploration:roverContext.mission.exploration, missionComplete:roverContext.mission.missionComplete,
    colonies:roverContext.mission.colonies.map(c=>c.hp), soundtrackPlaying:roverContext.audio.playlist.filter(a=>!a.paused).length,
    audioState:roverContext.audio.ac?.state, wheels:roverContext.vehicle.wheels.length, drive:[roverContext.input.driveX,roverContext.input.driveY], firing:roverContext.input.firing, shots:roverContext.combat.shots.filter(q=>q.life>0).length}),
  fight: () => {
    const wasActive=window.orbitModuleActive;
    window.orbitModuleActive=false;
    // A clear elevated firing corridor isolates weapon/raycast behavior from
    // terrain occlusion. Driving is tested independently in the real world.
    roverContext.vehicle.car.position.set(0,roverContext.terrain.h(0,0)+50,0);roverContext.vehicle.car.quaternion.identity();roverContext.vehicle.yaw=0;
    let hits=0;
    const before=roverContext.mission.liberation?roverContext.mission.colonies.reduce((n,c)=>n+c.hp,0):roverContext.combat.rivalHP;
    const targets=roverContext.mission.liberation?roverContext.mission.colonies.map(c=>c.parts[0]):[roverContext.combat.rivalModel];
    for(const target of targets){
      // Place the target in a clear firing corridor. Do not assign its HP.
      if(!roverContext.mission.liberation){roverContext.combat.rival.position.copy(roverContext.vehicle.car.position).add(new roverContext.dependencies.T.Vector3(0,0,-18));roverContext.combat.rival.quaternion.identity();}
      else target.position.copy(roverContext.vehicle.car.position).add(new roverContext.dependencies.T.Vector3(0,2,-18));
      roverContext.render.scene.updateMatrixWorld(true);
      roverContext.input.selectedTarget={point:new roverContext.dependencies.T.Box3().setFromObject(target).getCenter(new roverContext.dependencies.T.Vector3())};
      roverContext.input.firing=true;
      for(let i=0;i<1500;i++){
        roverContext.render.scene.updateMatrixWorld(true);
        roverContext.combat.weapon(1/60);
        hits++;
        const c=roverContext.mission.liberation?roverContext.mission.colonies.find(c=>c.parts.includes(target)):null;
        if(roverContext.mission.liberation?c.hp<=0:roverContext.combat.rivalHP<=0)break;
      }
    }
    roverContext.input.firing=false;roverContext.input.selectedTarget=null;
    if(roverContext.mission.liberation)roverContext.mission.gooStep(0);
    window.orbitModuleActive=wasActive;
    return {before,after:roverContext.mission.liberation?roverContext.mission.colonies.reduce((n,c)=>n+c.hp,0):roverContext.combat.rivalHP,steps:hits};
  },
  fault: () => {const gl=roverContext.render.r.getContext(),loss=gl.getExtension('WEBGL_lose_context');if(!loss)throw Error('Real WebGL context-loss injection unavailable');loss.loseContext();return gl.isContextLost();}
};
