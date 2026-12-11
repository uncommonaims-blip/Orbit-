const fs=require("node:fs"),cp=require("node:child_process"),crypto=require("node:crypto"),acorn=require("acorn"),walk=require("acorn-walk"),assert=require("node:assert/strict");
const sha="56bf5ae1f6b75390fca0fd5ca23a712169fd3729";
cp.execFileSync("git",["fetch","--depth=1","origin",sha],{stdio:"inherit"});
const read=path=>cp.execFileSync("git",["show",sha+":"+path],{encoding:"utf8",maxBuffer:8*1024*1024});
const parse=s=>acorn.parse(s,{ecmaVersion:2024,sourceType:"module"});
const baselineHtml=fs.readFileSync("assets/R77_rapier_lab.html","utf8");
const old=[...baselineHtml.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('type="module"'))[2];
const oldAst=parse(old);
const manifest=JSON.parse(read("src/rover/bindings.js").replace("export const bindings = ","").replace(/;\s*$/,""));
const qualified=new Map(manifest.map(b=>[b.owner+"."+b.key,b.name]));
function norm(n){
 if(Array.isArray(n))return n.map(norm);
 if(!n||typeof n!=="object")return n;
 if(n.type==="MemberExpression"&&!n.computed&&n.object.type==="MemberExpression"&&!n.object.computed&&n.object.object.name==="roverContext"){
  const key=n.object.property.name+"."+n.property.name;
  if(qualified.has(key))return {type:"Identifier",name:qualified.get(key)};
 }
 const o={};for(const[k,v]of Object.entries(n)){
  if(["start","end","loc","range","shorthand"].includes(k))continue;
  o[k]=k==="type"&&["FunctionDeclaration","FunctionExpression"].includes(v)?"Function":norm(v);
 }return o;
}
const originals=oldAst.body.filter(n=>n.type==="FunctionDeclaration"),actual=new Map();
for(const role of new Set(manifest.filter(b=>b.kind==="function").map(b=>b.owner))){
 const ast=parse(read("src/rover/"+role+".js"));
 walk.full(ast,n=>{if(n.type==="AssignmentExpression"&&n.left.type==="MemberExpression"&&n.left.object?.object?.name==="roverContext"&&n.right.type==="FunctionExpression")actual.set(n.left.property.name,n.right);});
}
for(const fn of originals)assert.deepEqual(norm(actual.get(fn.id.name)),norm(fn),fn.id.name+" body differs");
const before=[];
for(const st of oldAst.body){
 if(["ImportDeclaration","FunctionDeclaration"].includes(st.type))continue;
 if(st.type==="VariableDeclaration")for(const d of st.declarations)before.push({binding:d.id.name,value:d.init?norm(d.init):null});
 else before.push(norm(st));
}
const after=[];
for(let i=0;;i++){
 let text;try{text=read("src/rover/initialization/phase"+i+".js");}catch{break;}
 const ast=parse(text),body=ast.body[0].declaration.body.body;
 for(const st of body){
  const c=st.expression;
  if(st.type==="ExpressionStatement"&&c.type==="CallExpression"&&c.callee?.object?.name==="roverContext"&&c.callee.property?.name==="initializeBinding"){
   after.push({binding:c.arguments[0].value,value:c.arguments[1].type==="Identifier"&&c.arguments[1].name==="undefined"?null:norm(c.arguments[1])});
  }else after.push(norm(st));
 }
}
assert.deepEqual(after,before,"ordered initialization differs");
const shell=html=>html.replace(/<script type="module">[\s\S]*?<\/script>/,'<script type="module"></script>');
assert.equal(shell(read("assets/R77_rapier_lab.html")),shell(baselineHtml),"R77 shell changed");
const adapterOld=parse(fs.readFileSync("tests/rover-adapter.js","utf8")),adapterNew=parse(read("tests/rover-adapter.js"));
assert.deepEqual(norm(adapterNew),norm(adapterOld),"test adapter behavior changed");
console.log("ORBIT_PROOF "+JSON.stringify({revision:sha,baseline:"3a60170dfea0a670117faabc8d42d269452b399d",functions:originals.length,initializationOperations:before.length,adapterEquivalent:true,htmlShellSha256:crypto.createHash("sha256").update(shell(baselineHtml)).digest("hex"),result:"passed"}));
