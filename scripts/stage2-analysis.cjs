const cp=require("node:child_process"),acorn=require("acorn"),scope=require("eslint-scope"),assert=require("node:assert/strict");
const sha="40212ce21f91484750a5f22ee13101301b71c3f2";
cp.execFileSync("git",["fetch","--depth=1","origin",sha],{stdio:"inherit"});
const read=path=>cp.execFileSync("git",["show",sha+":"+path],{encoding:"utf8",maxBuffer:8*1024*1024});
const paths=cp.execFileSync("git",["ls-tree","-r","--name-only",sha,"src"],{encoding:"utf8"}).trim().split("\n").filter(p=>p.endsWith(".js"));
const allowed=new Set(["window","document","globalThis","location","parent","localStorage","sessionStorage","navigator","console","performance","crypto","innerWidth","innerHeight","devicePixelRatio","requestAnimationFrame","cancelAnimationFrame","setTimeout","clearTimeout","setInterval","clearInterval","addEventListener","Blob","Option","Image","Audio","AudioContext","URL","URLSearchParams","Event","CustomEvent","EventTarget","AbortController","DOMException","Uint8Array","Float32Array","Uint16Array","Uint32Array","ArrayBuffer","DataView","Math","Number","String","Boolean","Object","Array","Map","Set","WeakMap","WeakSet","Promise","JSON","Date","Error","TypeError","Infinity","NaN","undefined","isFinite","isNaN","parseInt","parseFloat","fetch","alert","confirm","prompt","structuredClone","encodeURIComponent","decodeURIComponent","btoa","atob","getComputedStyle","bootUpdate","bootMark","roverDownload","sceneryDownloads"]);
const unknown=[];
for(const path of paths){
 const ast=acorn.parse(read(path),{ecmaVersion:2024,sourceType:"module",ranges:true,locations:true});
 const manager=scope.analyze(ast,{ecmaVersion:2024,sourceType:"module",optimistic:true,ignoreEval:true});
 const names=[...new Set(manager.globalScope.through.map(r=>r.identifier.name))].filter(n=>!allowed.has(n));
 if(names.length)unknown.push({path,names});
}
console.log("ORBIT_FREE_BINDINGS "+JSON.stringify({revision:sha,modules:paths.length,unknown}));
assert.deepEqual(unknown,[],"Relocated phase contains undeclared bindings");
