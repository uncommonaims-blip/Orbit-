// Shared identity and fixed-step time contracts. No second campaign store.
// The Stage 2 campaign owner will supply the entities and retain their state.
export function entityId(system,kind,local) {
  const part=v=>{
    if(typeof v==='number'&&!Number.isSafeInteger(v))throw new TypeError('Numeric ID must be a safe integer');
    if(!['string','number'].includes(typeof v)||String(v).length===0)throw new TypeError('Missing entity ID part');
    return [typeof v,String(v)];
  };
  if(typeof kind!=='string'||!kind)throw new TypeError('Missing entity kind');
  return JSON.stringify([part(system),kind,part(local)]);
}
// Ephemeral reference index, not a copy/store. Rebuild when the owning
// collection changes. Duplicate IDs cannot quietly overwrite an entity.
export function indexEntities(entities) {
  const index=new Map();
  for(const entity of entities){
    if(typeof entity.id!=='string'||!entity.id)throw new TypeError('Missing stable ID');
    if(index.has(entity.id))throw new TypeError('Duplicate entity ID: '+entity.id);
    index.set(entity.id,entity);
  }
  return index;
}
export function createSimulationClock({time=0}={}) {
  const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
  if(!valid(time))throw new RangeError('Invalid universe time');
  let elapsed=time,backlog=0,dropped=0;
  const snapshot=()=>Object.freeze({time:elapsed,backlog,dropped});
  return Object.freeze({
    get time(){return elapsed;},
    snapshot,
    clearBacklog(){backlog=0;},
    restore(state){
      if(!state||![state.time,state.backlog,state.dropped].every(valid))throw new TypeError('Invalid clock snapshot');
      elapsed=state.time;backlog=state.backlog;dropped=state.dropped;
    },
    reset(t=0){
      if(!valid(t))throw new RangeError('Invalid universe time');
      elapsed=t;backlog=0;dropped=0;
    },
    advance(realSeconds,{rate=1,paused=false,stepSeconds=1/240,maxSubsteps=64}={},onStep){
      if(!valid(realSeconds)||!valid(rate)||!valid(stepSeconds)||stepSeconds===0||
        !Number.isSafeInteger(maxSubsteps)||maxSubsteps<1||typeof onStep!=='function')throw new RangeError('Invalid clock advance');
      if(paused||rate===0)return {...snapshot(),steps:0};
      const demand=realSeconds*rate;
      if(!valid(demand)||!valid(backlog+demand))throw new RangeError('Invalid time demand');
      backlog+=demand;let steps=0;
      while(backlog+stepSeconds*1e-9>=stepSeconds&&steps<maxSubsteps){
        onStep(stepSeconds,elapsed+stepSeconds);
        elapsed+=stepSeconds;backlog=Math.max(0,backlog-stepSeconds);steps++;
      }
      // A bounded debt avoids a spiral of death; discarded *requested* time
      // is reported and never committed to universe time.
      const cap=stepSeconds*maxSubsteps;
      if(backlog>cap){dropped+=backlog-cap;backlog=cap;}
      return {...snapshot(),steps};
    }
  });
}
