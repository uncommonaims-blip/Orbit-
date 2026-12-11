const fs=require('node:fs'),cp=require('node:child_process'),acorn=require('acorn'),walk=require('acorn-walk'),scope=require('eslint-scope');
const html=fs.readFileSync('assets/R77_rapier_lab.html','utf8');
const match=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].find(m=>/type=["']module["']/.test(m[1])&&m[2].length>10000);
if(!match)throw Error('R77 module missing');
const source=match[2],ast=acorn.parse(source,{ecmaVersion:2024,sourceType:'module',ranges:true,locations:true});
const manager=scope.analyze(ast,{ecmaVersion:2024,sourceType:'module',optimistic:true,ignoreEval:true});
const root=manager.scopes.find(s=>s.type==='module'),shorthands=[],calls=[];
function scan(n){if(!n||typeof n!=='object')return;if(n.type==='Property'&&n.shorthand){const v=n.value.type==='AssignmentPattern'?n.value.left:n.value;if(v.type==='Identifier')shorthands.push({start:v.start,key:n.key.name});}if(n.type==='CallExpression'&&n.callee.type==='Identifier')calls.push(n.callee.start);for(const [k,v]of Object.entries(n)){if(['loc','range'].includes(k))continue;if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}}
scan(ast);
const variables=root.variables.map(v=>({name:v.name,kind:v.defs[0]?.kind||v.defs[0]?.type,definitionType:v.defs[0]?.type,identifiers:v.identifiers.map(n=>({start:n.start,end:n.end})),references:v.references.map(r=>({start:r.identifier.start,end:r.identifier.end})),definitionStart:v.defs[0]?.node?.start}));
const statements=ast.body.map(n=>({type:n.type,start:n.start,end:n.end,name:n.id?.name,async:n.async,directive:n.directive,declarations:n.declarations?.map(d=>({name:d.id.name,patternType:d.id.type,start:d.start,end:d.end,initStart:d.init?.start,initEnd:d.init?.end})),imports:n.type==='ImportDeclaration'?n.specifiers.map(s=>({local:s.local.name,imported:s.imported?.name,type:s.type})):undefined}));
const thisSites=[];walk.fullAncestor(ast,(n,_state,parents)=>{if(n.type==='ThisExpression')thisSites.push({line:n.loc.start.line,functions:parents.filter(p=>/Function/.test(p.type)).map(p=>p.id?.name||p.type)});});
const metadata={revision:cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),htmlBlob:cp.execFileSync('git',['hash-object','assets/R77_rapier_lab.html'],{encoding:'utf8'}).trim(),sourceLength:source.length,variables,statements,shorthands,directCalls:calls,thisSites};
const json=JSON.stringify(metadata);
for(let start=0;start<json.length;start+=10000)console.log('ORBIT_META '+JSON.stringify({start,total:json.length,chunk:json.slice(start,start+10000)}));
console.log('ORBIT_SUMMARY '+JSON.stringify({variables:variables.length,functions:statements.filter(s=>s.type==='FunctionDeclaration').map(n=>({name:n.name,size:n.end-n.start})),rootPatterns:statements.flatMap(s=>s.declarations||[]).filter(d=>d.patternType!=='Identifier'),thisSites,imports:statements.filter(s=>s.type==='ImportDeclaration')}));

const adapter=fs.readFileSync('tests/rover-adapter.js','utf8');
const aa=acorn.parse(adapter,{ecmaVersion:2024,sourceType:'module',ranges:true,locations:true});
const am=scope.analyze(aa,{ecmaVersion:2024,sourceType:'module',optimistic:true,ignoreEval:true});
const ash=[];function ascan(n){if(!n||typeof n!=='object')return;if(n.type==='Property'&&n.shorthand)ash.push({start:n.value.start,key:n.key.name});for(const [k,v]of Object.entries(n)){if(['loc','range'].includes(k))continue;if(Array.isArray(v))v.forEach(ascan);else if(v&&typeof v==='object')ascan(v);}}ascan(aa);
console.log('ORBIT_ADAPTER '+JSON.stringify({references:am.globalScope.through.map(r=>({name:r.identifier.name,start:r.identifier.start,end:r.identifier.end})),shorthands:ash}));
