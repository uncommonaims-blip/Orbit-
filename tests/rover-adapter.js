// Injected by the browser tests into the real ES module. Never included in a build.
// Fixtures arrange a deterministic scene; production movement, weapons, raycasts,
// damage, mission completion and postMessage handlers remain unchanged.
window.__roverTest = {
  state: () => ({started:missionStarted, active:window.orbitModuleActive,
    position:[car.position.x,car.position.y,car.position.z], hp:playerHP,
    rivalHP, missionKey, liberation, exploration, missionComplete,
    colonies:colonies.map(c=>c.hp), soundtrackPlaying:playlist.filter(a=>!a.paused).length,
    audioState:ac?.state, wheels:wheels.length, drive:[driveX,driveY], firing, shots:shots.filter(q=>q.life>0).length}),
  fight: () => {
    const wasActive=window.orbitModuleActive;
    window.orbitModuleActive=false;
    // A clear elevated firing corridor isolates weapon/raycast behavior from
    // terrain occlusion. Driving is tested independently in the real world.
    car.position.set(0,h(0,0)+50,0);car.quaternion.identity();yaw=0;
    let hits=0;
    const before=liberation?colonies.reduce((n,c)=>n+c.hp,0):rivalHP;
    const targets=liberation?colonies.map(c=>c.parts[0]):[rivalModel];
    for(const target of targets){
      // Place the target in a clear firing corridor. Do not assign its HP.
      if(!liberation){rival.position.copy(car.position).add(new T.Vector3(0,0,-18));rival.quaternion.identity();}
      else target.position.copy(car.position).add(new T.Vector3(0,2,-18));
      scene.updateMatrixWorld(true);
      selectedTarget={point:new T.Box3().setFromObject(target).getCenter(new T.Vector3())};
      firing=true;
      for(let i=0;i<1500;i++){
        scene.updateMatrixWorld(true);
        weapon(1/60);
        hits++;
        const c=liberation?colonies.find(c=>c.parts.includes(target)):null;
        if(liberation?c.hp<=0:rivalHP<=0)break;
      }
    }
    firing=false;selectedTarget=null;
    if(liberation)gooStep(0);
    window.orbitModuleActive=wasActive;
    return {before,after:liberation?colonies.reduce((n,c)=>n+c.hp,0):rivalHP,steps:hits};
  },
  fault: () => {const gl=r.getContext(),loss=gl.getExtension('WEBGL_lose_context');if(!loss)throw Error('Real WebGL context-loss injection unavailable');loss.loseContext();return gl.isContextLost();}
};
