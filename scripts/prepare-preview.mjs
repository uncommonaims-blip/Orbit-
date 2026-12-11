import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const destination=process.argv[2]||'_site';
if(!path.resolve(destination).startsWith(process.cwd()+path.sep))throw Error('Preview destination must be inside this checkout');
fs.rmSync(destination,{recursive:true,force:true});
fs.mkdirSync(destination,{recursive:true});
for(const name of ['index.html','surface3d.js','assets','src'])fs.cpSync(name,path.join(destination,name),{recursive:true});
const shim='<script>'+fs.readFileSync('scripts/preview-storage.js','utf8')+'</script>';
function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,entry.name);
 if(entry.isDirectory())visit(file);
 else if(file.endsWith('.html')){
  const html=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,head=>head+shim):html.replace(/^(<!doctype[^>]*>)?/i,doctype=>doctype+shim));
 }
}}
visit(destination);
const sha=process.env.ORBIT_SOURCE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
fs.writeFileSync(path.join(destination,'build-sha.txt'),sha+'\n');
fs.writeFileSync(path.join(destination,'.nojekyll'),'');
console.log('Prepared preview with isolated storage for source '+sha);
