import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const unix = p => p.split(path.sep).join('/');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function insertHead(html,script){return /<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,h=>h+script):html.replace(/^(<!doctype[^>]*>)?/i,d=>d+script);}

/** Build-scoped filenames keep every local module import on the same revision. */
export function stampModules(destination,revision){
 if(!/^[a-f0-9]{40}$/.test(revision))throw Error('An immutable source SHA is required');
 const root=path.resolve(destination),manifestPath=path.join(root,'module-manifest.json');
 if(fs.existsSync(manifestPath)){
  const prior=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  if(prior.revision!==revision)throw Error('Prepare a fresh site before changing module revision');
  for(const item of [...prior.modules,...prior.html])if(hash(fs.readFileSync(path.join(root,item.file)))!==item.sha256)throw Error('Prepared file changed: '+item.file);
  for(const item of prior.modules)if(hash(fs.readFileSync(path.join(root,item.source)))!==item.sourceSha256)throw Error('Source changed after preparation: '+item.source);
  return prior;
 }
 const list=files(root),sources=list.filter(p=>/\.(?:mjs|js)$/.test(p));
 const mapping=new Map(sources.map(p=>{const rel=unix(path.relative(root,p));return [rel,rel.replace(/\.(mjs|js)$/,'.'+revision+'.$1')];}));
 function resolve(from,spec){
  const old=unix(path.relative(root,path.resolve(path.dirname(from),spec))),target=mapping.get(old);
  if(!target)return null;
  const rel=unix(path.relative(path.dirname(path.relative(root,from)),target));return rel.startsWith('.')?rel:'./'+rel;
 }
 function imports(code,from){
  const imported = code.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])(\.\.?\/[^"']+?\.(?:mjs|js))([?#][^"']*)?\2/g,(all,prefix,quote,spec,tail='')=>{
   const target=resolve(from,spec);
   if(!target)throw Error('Unpackaged local module dependency: '+spec+' from '+unix(path.relative(root,from)));
   return prefix+quote+target+tail+quote;
  });
  return imported.replace(/(\bnew\s+URL\s*\(\s*)(["'])(\.\.?\/[^"']+?\.(?:mjs|js))([?#][^"']*)?\2(\s*,\s*import\.meta\.url\s*\))/g,(all,prefix,quote,spec,tail='',suffix)=>{
   const target=resolve(from,spec);
   if(!target)throw Error('Unpackaged local module URL: '+spec+' from '+unix(path.relative(root,from)));
   return prefix+quote+target+tail+quote+suffix;
  });
 }
 const modules=[];
 for(const source of sources){
  const rel=unix(path.relative(root,source)),file=mapping.get(rel),original=fs.readFileSync(source),body=imports(original.toString('utf8'),source);
  fs.writeFileSync(path.join(root,file),body);modules.push({source:rel,file,sourceSha256:hash(original),sha256:hash(body)});
 }
 const html=[];
 for(const file of list.filter(p=>p.endsWith('.html'))){
  let body=fs.readFileSync(file,'utf8');
  body=body.replace(/(\b(?:src|href)\s*=\s*)(["'])([^"']+)\2/g,(all,prefix,quote,url)=>{
   if(/^(?:https?:|data:|blob:|\/\/)/.test(url))return all;
   const [spec,...tail]=url.split(/(?=[?#])/),target=resolve(file,spec);return target?prefix+quote+target+tail.join('')+quote:all;
  });
  body=imports(body,file);
  const identity='<script data-orbit-build>Object.defineProperty(globalThis,"OrbitBuildRevision",{value:'+JSON.stringify(revision)+',configurable:false});</script>';
  body=insertHead(body,identity);fs.writeFileSync(file,body);html.push({file:unix(path.relative(root,file)),sha256:hash(body)});
 }
 const manifest={revision,modules:modules.sort((a,b)=>a.source.localeCompare(b.source)),html:html.sort((a,b)=>a.file.localeCompare(b.file))};
 fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');return manifest;
}
