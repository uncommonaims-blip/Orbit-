import fs from 'node:fs';
import path from 'node:path';
import {stampModules} from './module-packaging.mjs';
export function prepareSite({destination,revision,preview=false,root=process.cwd()}){
 const output=path.resolve(destination);
 if(!output.startsWith(path.resolve(root)+path.sep))throw Error('Site destination must be inside this checkout');
 fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
 for(const name of ['index.html','surface3d.js','assets','src'])fs.cpSync(path.join(root,name),path.join(output,name),{recursive:true});
 if(fs.existsSync(path.join(root,'README.md')))fs.copyFileSync(path.join(root,'README.md'),path.join(output,'README.md'));
 if(preview){
  const shim='<script data-orbit-preview-storage>'+fs.readFileSync(path.join(root,'scripts/preview-storage.js'),'utf8')+'</script>';
  function visit(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())visit(file);else if(file.endsWith('.html')){const html=fs.readFileSync(file,'utf8');fs.writeFileSync(file,/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,h=>h+shim):html.replace(/^(<!doctype[^>]*>)?/i,d=>d+shim));}}}visit(output);
 }
 const manifest=stampModules(output,revision);fs.writeFileSync(path.join(output,'build-sha.txt'),revision+'\n');fs.writeFileSync(path.join(output,'.nojekyll'),'');
 return manifest;
}
