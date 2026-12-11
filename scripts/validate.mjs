import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const required=['index.html','src/bootstrap.mjs','surface3d.js','assets/R77_rapier_lab.html','assets/music/1.1-emergence.mp3','assets/R77_geometry_v25_meshopt.glb'];
for(const f of required) if(!fs.statSync(f).size) throw Error('Empty '+f);
for(const f of ['index.html','assets/R77_rapier_lab.html']){
 const html=fs.readFileSync(f,'utf8');
 for(const [i,m] of [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].entries()){
  if(/\bsrc\s*=/.test(m[1])||/type\s*=\s*["'](?:importmap|application\/json)["']/.test(m[1]))continue;
  const result=spawnSync(process.execPath,['--input-type='+(/type\s*=\s*["']module["']/.test(m[1])?'module':'commonjs'),'--check'],{input:m[2],encoding:'utf8'});
  if(result.status!==0)throw Error(f+' script '+i+' '+result.stderr);
 }
}
console.log('Required assets and inline JavaScript syntax passed');

function sourceFiles(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?sourceFiles(dir+'/'+e.name):[dir+'/'+e.name]);}
for(const file of sourceFiles('src').filter(p=>/\.(mjs|js)$/.test(p))){
 const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
 if(result.status!==0)throw Error(file+' '+result.stderr);
}
const architecture=spawnSync(process.execPath,['--test',...fs.readdirSync('tests').filter(f=>f.startsWith('architecture')&&f.endsWith('.test.mjs')).sort().map(f=>'tests/'+f)],{encoding:'utf8'});
process.stdout.write(architecture.stdout||'');if(architecture.status!==0)throw Error(architecture.stderr||'Architectural contract tests failed');
console.log('Source module syntax and architectural contracts passed');
