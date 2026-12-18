// Renderer-independent, scaled Newtonian gravity. p/v are writable {x,y,z}
// records (plain objects or compatible vectors); meshes are never consulted.
export const vec = (x=0,y=0,z=0) => ({x,y,z});
const finite = Number.isFinite;
const validVector = v => v && finite(v.x) && finite(v.y) && finite(v.z);
const length2 = v => v.x*v.x+v.y*v.y+v.z*v.z;
const snapshot = b => ({mass:b.mass,p:vec(b.p.x,b.p.y,b.p.z)});
function requireBodies(bodies) {
  if (!Array.isArray(bodies) || !bodies.length) throw new TypeError('Major bodies required');
  for (const b of bodies) {
    if (!finite(b.mass)||b.mass<=0||!validVector(b.p)||!validVector(b.v))
      throw new TypeError('Invalid major body');
  }
}
function kick(v,a,h) {v.x+=a.x*h;v.y+=a.y*h;v.z+=a.z*h;}
function drift(p,v,h) {p.x+=v.x*h;p.y+=v.y*h;p.z+=v.z*h;}

// Earliest entry of a relative straight-line swept segment into a sphere.
// Infinity means no intersection. Radius is physical, not the drawn size.
export function sweptSphereTime(a,b,r) {
  if (!(r>0)) return Infinity;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const c=length2(a)-r*r;
  if(c<=0)return 0;
  const A=dx*dx+dy*dy+dz*dz, B=a.x*dx+a.y*dy+a.z*dz;
  if(A===0||B>=0)return Infinity;
  const discriminant=B*B-A*c;
  if(discriminant<0)return Infinity;
  const t=c/(-B+Math.sqrt(discriminant));
  return t>=0&&t<=1?t:Infinity;
}

export function barycenter(bodies) {
  requireBodies(bodies);
  const p=vec(),v=vec();let mass=0;
  for(const b of bodies){mass+=b.mass;kick(p,b.p,b.mass);kick(v,b.v,b.mass);}
  for(const axis of ['x','y','z']){p[axis]/=mass;v[axis]/=mass;}
  return {mass,p,v};
}
export function centerBarycentric(bodies) {
  const center=barycenter(bodies);
  for(const b of bodies){kick(b.p,center.p,-1);kick(b.v,center.v,-1);}
  return center;
}

export function createGravityKernel({G=65,softening=0}={}) {
  if(!finite(G)||G<0||!finite(softening)||softening<0)throw new RangeError('Invalid gravity configuration');
  const eps2=softening*softening, epsilon=1e-12;
  let work=new Float64Array(0);
  const scratch=vec(),a=vec(),b=vec();
  function coeff(r2) {
    // Exact overlap without softening has no defined direction; skip rather than produce NaN.
    if(r2<=epsilon && eps2===0)return 0;
    const d=r2+eps2;
    return G/(d*Math.sqrt(d));
  }
  function accelerationAt(p,source,out=vec()) {
    let x=0,y=0,z=0;
    for(const q of source){
      const dx=q.p.x-p.x,dy=q.p.y-p.y,dz=q.p.z-p.z;
      const k=coeff(dx*dx+dy*dy+dz*dz)*q.mass;
      x+=dx*k;y+=dy*k;z+=dz*k;
    }
    out.x=x;out.y=y;out.z=z;return out;
  }
  function accelerationPairs(bodies) {
    const n=bodies.length;
    if(work.length!==n*3)work=new Float64Array(n*3);
    else work.fill(0);
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const u=bodies[i],v=bodies[j],i3=i*3,j3=j*3;
      const dx=v.p.x-u.p.x,dy=v.p.y-u.p.y,dz=v.p.z-u.p.z,k=coeff(dx*dx+dy*dy+dz*dz);
      const f=k*v.mass,g=k*u.mass;
      work[i3]+=dx*f;work[i3+1]+=dy*f;work[i3+2]+=dz*f;
      work[j3]-=dx*g;work[j3+1]-=dy*g;work[j3+2]-=dz*g;
    }
  }
  function majorStep(bodies,dt) {
    accelerationPairs(bodies);
    const h=dt/2;
    for(let i=0;i<bodies.length;i++){
      const b=bodies[i],j=i*3;
      b.v.x+=work[j]*h;b.v.y+=work[j+1]*h;b.v.z+=work[j+2]*h;
      drift(b.p,b.v,dt);
    }
    accelerationPairs(bodies);
    for(let i=0;i<bodies.length;i++){
      const b=bodies[i],j=i*3;
      b.v.x+=work[j]*h;b.v.y+=work[j+1]*h;b.v.z+=work[j+2]*h;
    }
  }
  function step(bodies,dt,particles=[],{accrete=true}={}) {
    requireBodies(bodies);
    if(!finite(dt)||dt<=0)throw new RangeError('Positive finite step required');
    // Mutual major-body dynamics. Debris is a test particle until collision.
    const active=particles.length>0,old=active?bodies.map(snapshot):null;
    majorStep(bodies,dt);
    if(!active)return {captured:0};
    // Freeze sources for each debris trajectory, then batch accretion to avoid
    // a particle's array order changing the force on all subsequent particles.
    const next=bodies.map(snapshot),captures=bodies.map(()=>null);
    let captured=0;
    for(const q of particles){
      if(q.alive===false)continue;
      if(!finite(q.mass)||q.mass<0||!validVector(q.p)||!validVector(q.v))throw new TypeError('Invalid debris particle');
      const x=q.p.x,y=q.p.y,z=q.p.z;
      kick(q.v,accelerationAt(q.p,old,scratch),dt/2);
      drift(q.p,q.v,dt);
      kick(q.v,accelerationAt(q.p,next,scratch),dt/2);
      if(!accrete)continue;
      let target=-1,first=Infinity;
      for(let i=0;i<bodies.length;i++){
        const radius=bodies[i].physicalRadius;
        a.x=x-old[i].p.x;a.y=y-old[i].p.y;a.z=z-old[i].p.z;
        b.x=q.p.x-next[i].p.x;b.y=q.p.y-next[i].p.y;b.z=q.p.z-next[i].p.z;
        const hit=sweptSphereTime(a,b,radius);
        if(hit<first){first=hit;target=i;}
      }
      if(target<0)continue;
      q.alive=false;captured++;
      const c=captures[target]??(captures[target]={mass:0,p:vec(),v:vec()});
      c.mass+=q.mass;kick(c.p,q.p,q.mass);kick(c.v,q.v,q.mass);
    }
    for(let i=0;i<bodies.length;i++){
      const hit=bodies[i],c=captures[i];
      if(!c||c.mass===0)continue;
      const original=hit.mass,m=original+c.mass;
      for(const axis of ['x','y','z']){
        hit.p[axis]=(hit.p[axis]*original+c.p[axis])/m;
        hit.v[axis]=(hit.v[axis]*original+c.v[axis])/m;
      }
      hit.mass=m;
      if(finite(hit.physicalRadius)&&hit.physicalRadius>0)hit.physicalRadius*=Math.cbrt(m/original);
    }
    return {captured};
  }
  function energy(bodies) {
    requireBodies(bodies);let e=0;
    for(let i=0;i<bodies.length;i++){
      const u=bodies[i];e+=.5*u.mass*length2(u.v);
      for(let j=0;j<i;j++){
        const v=bodies[j],dx=u.p.x-v.p.x,dy=u.p.y-v.p.y,dz=u.p.z-v.p.z;
        const r2=dx*dx+dy*dy+dz*dz+eps2;
        if(r2<=epsilon && eps2===0)continue;
        e-=G*u.mass*v.mass/Math.sqrt(r2);
      }
    }
    return e;
  }
  return Object.freeze({G,softening,step,energy,accelerationAt});
}
