import { createScheduling } from "../../core/scheduling.js";
export async function initialize(roverContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(roverContext.services.scope);


roverContext.initializeBinding("RAPIER", undefined);
try{roverContext.dependencies.RAPIER=(await import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.17.3/+esm')).default;await roverContext.dependencies.RAPIER.init();bootUpdate(15,"Flight systems online")}catch(e){document.querySelector('#msg').textContent='Physics initialization failed: '+e.message;throw e}
roverContext.initializeBinding("physics", new roverContext.dependencies.RAPIER.World({x:0,y:-14,z:0}));
roverContext.physics.physics.timestep=1/60;
roverContext.initializeBinding("fullButton", document.querySelector('#fullscreen'));
roverContext.interface.fullButton.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error('Fullscreen unavailable in this browser')}catch(e){document.querySelector('#msg').textContent=e.message}};
roverContext.services.scope.listen(document,'fullscreenchange',()=>{roverContext.interface.fullButton.textContent=document.fullscreenElement?'↙':'⛶';roverContext.interface.fullButton.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen')});
roverContext.initializeBinding("scene", new roverContext.dependencies.T.Scene());
roverContext.render.scene.background=new roverContext.dependencies.T.Color(0x91b8d1);
roverContext.render.scene.fog=new roverContext.dependencies.T.FogExp2(0xa6a3a0,.002);
roverContext.initializeBinding("mobileSafe", /Android|iPhone|iPad/i.test(navigator.userAgent)||new URLSearchParams(location.search).has("safe"));
roverContext.initializeBinding("r", new roverContext.dependencies.T.WebGLRenderer({antialias:!roverContext.config.mobileSafe,powerPreference:roverContext.config.mobileSafe?"low-power":"default"}));
roverContext.render.r.setPixelRatio(Math.min(devicePixelRatio,roverContext.config.mobileSafe?1:1.5));
roverContext.initializeBinding("gpuLost", false);
roverContext.services.scope.listen(roverContext.render.r.domElement,"webglcontextlost",e=>{e.preventDefault();roverContext.render.gpuLost=true;if(new URLSearchParams(location.search).has('mission'))window.OrbitModule.send("orbit-rover-fault", {reason:'Graphics context lost'});document.querySelector("#msg").textContent="Graphics interrupted. Waiting for recovery…";});
roverContext.services.scope.listen(roverContext.render.r.domElement,"webglcontextrestored",()=>{roverContext.render.gpuLost=false;roverContext.render.scene.traverse(o=>{if(o.material){for(let m of (Array.isArray(o.material)?o.material:[o.material])){m.needsUpdate=true;for(let v of Object.values(m))if(v?.isTexture)v.needsUpdate=true;for(let u of Object.values(m.uniforms||{}))if(u.value?.isTexture)u.value.needsUpdate=true;}}});roverContext.terrain.lastChunk="";document.querySelector("#msg").textContent="";});
roverContext.render.r.setSize(innerWidth,innerHeight);
document.body.prepend(roverContext.render.r.domElement);
roverContext.initializeBinding("camera", new roverContext.dependencies.T.PerspectiveCamera(62,innerWidth/innerHeight,.1,5000));
roverContext.render.scene.add(new roverContext.dependencies.T.HemisphereLight(0xe1f4ff,0x77604b,2.5));
roverContext.initializeBinding("sun", new roverContext.dependencies.T.DirectionalLight(0xffe5c4,3));
roverContext.render.sun.position.set(-30,45,15);
roverContext.render.scene.add(roverContext.render.sun);
roverContext.initializeBinding("smooth", t=>{t=roverContext.dependencies.T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)});
roverContext.initializeBinding("mountain", (x,z)=>{let dx=x-180,dz=z+35,r=Math.hypot(dx,dz),a=Math.atan2(dz,dx),edge=125+12*Math.sin(a*5)+8*Math.cos(a*9),peak=94*roverContext.terrain.smooth((edge-r)/(edge-24));let turns=2.25,theta=((a+Math.PI*2)%(Math.PI*2)),best=1e9,road=0;for(let k=0;k<3;k++){let t=(theta+k*Math.PI*2)/(turns*Math.PI*2);if(t>1)continue;let rr=135-111*t,dist=Math.abs(r-rr);if(dist<best){best=dist;road=94*t}}let cliff=peak+Math.sin(a*13+r*.14)*3*roverContext.terrain.smooth((edge-r)/25);let blend=1-roverContext.terrain.smooth((best-5)/6);return {height:Math.max(0,cliff*(1-blend)+road*blend),road:best<7&&r<145}});
roverContext.initializeBinding("rawHeight", (x,z)=>{let base=(roverContext.terrain.noise(x*.08,z*.08)-.5)*1.5+(roverContext.terrain.noise(x*.025,z*.025)-.5)*4+Math.pow(Math.max(0,roverContext.terrain.noise(x*.009,z*.009)-.48)*2,2)*22*Math.min(1,Math.hypot(x,z)/65);let lane=Math.exp(-Math.pow(x/18,4)),d=-z;let ramp=8*roverContext.terrain.smooth((d-42)/35)*(1-roverContext.terrain.smooth((d-77)/4)),canyon=-15*roverContext.terrain.smooth((d-81)/5)*(1-roverContext.terrain.smooth((d-103)/5)),landing=6*roverContext.terrain.smooth((d-104)/5)*(1-roverContext.terrain.smooth((d-125)/30));let natural=-9*Math.pow(Math.max(0,1-Math.abs(roverContext.terrain.noise(x*.006,z*.006)-.5)*15),2)*roverContext.terrain.smooth((Math.hypot(x,z)-150)/80);let m=roverContext.terrain.mountain(x,z);return base*(m.road?.12:1)+lane*(ramp+canyon+landing)+natural*(1-roverContext.terrain.smooth(m.height/8))+m.height});
roverContext.initializeBinding("chunks", new Map());
roverContext.initializeBinding("S", 100);
roverContext.initializeBinding("soil", new Map());
roverContext.initializeBinding("dirtySoil", new Set());
roverContext.initializeBinding("stepSize", 1.25);
roverContext.initializeBinding("floraAssets", []);
roverContext.initializeBinding("lastChunk", '');
roverContext.initializeBinding("crushed", new Map());
roverContext.initializeBinding("rockStates", new Map());
roverContext.initializeBinding("deposits", new Map());
roverContext.initializeBinding("crystalCount", 0);
roverContext.initializeBinding("crystalGeo", new roverContext.dependencies.T.CylinderGeometry(0,.32,1.1,5));
roverContext.initializeBinding("crystalMat", new roverContext.dependencies.T.MeshStandardMaterial({color:0x54e5ff,emissive:0x1684a8,emissiveIntensity:.65,roughness:.28,metalness:.2}));
bootMark('Terrain texture generation begins');
roverContext.initializeBinding("cv", document.createElement('canvas'));
roverContext.terrain.cv.width=roverContext.terrain.cv.height=1024;
roverContext.initializeBinding("ctx", roverContext.terrain.cv.getContext('2d'));
roverContext.initializeBinding("im", roverContext.terrain.ctx.createImageData(1024,1024));
roverContext.initializeBinding("bc", document.createElement('canvas'));
roverContext.terrain.bc.width=roverContext.terrain.bc.height=1024;
roverContext.initializeBinding("bx", roverContext.terrain.bc.getContext('2d'));
roverContext.initializeBinding("bi", roverContext.terrain.bx.createImageData(1024,1024));
roverContext.initializeBinding("st", 719);
for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){roverContext.terrain.st=(Math.imul(roverContext.terrain.st,1664525)+1013904223)>>>0;let grain=roverContext.terrain.st/4294967296,patch=roverContext.terrain.noise(x/1024*8,y/1024*8,8),grit=roverContext.terrain.noise(x/1024*64,y/1024*64,64),fine=roverContext.terrain.noise(x/1024*256,y/1024*256,256),ripple=grit*.25,n=grain*24+patch*42+grit*26+fine*18,idx=(y*1024+x)*4;roverContext.terrain.im.data.set([135+n,86+n*.82,53+n*.65,255],idx);let height=70+grit*55+fine*65+grain*25;roverContext.terrain.bi.data.set([height,height,height,255],idx)}
roverContext.terrain.ctx.putImageData(roverContext.terrain.im,0,0);
roverContext.terrain.bx.putImageData(roverContext.terrain.bi,0,0);
bootMark('Terrain texture generation complete');
roverContext.initializeBinding("tex", new roverContext.dependencies.T.CanvasTexture(roverContext.terrain.cv));
roverContext.terrain.tex.colorSpace=roverContext.dependencies.T.SRGBColorSpace;
roverContext.terrain.tex.wrapS=roverContext.terrain.tex.wrapT=roverContext.dependencies.T.RepeatWrapping;
roverContext.terrain.tex.repeat.set(12,12);
roverContext.terrain.tex.anisotropy=Math.min(8,roverContext.render.r.capabilities.getMaxAnisotropy());
roverContext.initializeBinding("bump", new roverContext.dependencies.T.CanvasTexture(roverContext.terrain.bc));
roverContext.terrain.bump.wrapS=roverContext.terrain.bump.wrapT=roverContext.dependencies.T.RepeatWrapping;
roverContext.terrain.bump.repeat.copy(roverContext.terrain.tex.repeat);
roverContext.initializeBinding("gm", new roverContext.dependencies.T.MeshStandardMaterial({map:roverContext.terrain.tex,bumpMap:roverContext.terrain.bump,bumpScale:.065,roughness:1}));
roverContext.initializeBinding("rt", roverContext.terrain.tex.clone());
roverContext.terrain.rt.repeat.set(2,2);
roverContext.terrain.rt.needsUpdate=true;
roverContext.initializeBinding("rm", new roverContext.dependencies.T.MeshStandardMaterial({map:roverContext.terrain.rt,bumpMap:roverContext.terrain.rt,bumpScale:.2,roughness:1}));
roverContext.initializeBinding("rg", new roverContext.dependencies.T.IcosahedronGeometry(1,2));
roverContext.initializeBinding("rp", roverContext.terrain.rg.attributes.position);
for(let i=0;i<roverContext.terrain.rp.count;i++){let x=roverContext.terrain.rp.getX(i),y=roverContext.terrain.rp.getY(i),z=roverContext.terrain.rp.getZ(i),k=1+.14*Math.sin(x*17+y*11+z*9);roverContext.terrain.rp.setXYZ(i,x*k,y*k,z*k)}
roverContext.terrain.rg.computeVertexNormals();
roverContext.initializeBinding("rocksEnabled", false);
}
