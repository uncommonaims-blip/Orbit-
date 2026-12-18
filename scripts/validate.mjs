import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const required=['index.html','surface3d.js','assets/R77_rapier_lab.html','assets/music/1.1-emergence.mp3','assets/R77_geometry_v25_meshopt.glb'];
for(const f of required) if(!fs.statSync(f).size) throw Error('Empty '+f);
for(const f of ['index.html','assets/R77_rapier_lab.html','assets/Spacetime_lab.html']){
 const html=fs.readFileSync(f,'utf8');
 for(const [i,m] of [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].entries()){
  if(/\bsrc\s*=/.test(m[1])||/type\s*=\s*["'](?:importmap|application\/json)["']/.test(m[1]))continue;
  const result=spawnSync(process.execPath,['--input-type='+(/type\s*=\s*["']module["']/.test(m[1])?'module':'commonjs'),'--check'],{input:m[2],encoding:'utf8'});
  if(result.status!==0)throw Error(f+' script '+i+' '+result.stderr);
 }
}
console.log('Required assets and inline JavaScript syntax passed');

const foundation=spawnSync(process.execPath,['--test','tests/universe-foundation.test.mjs'],{stdio:'inherit'});
if(foundation.status!==0)throw Error('Universe foundation contracts failed');
