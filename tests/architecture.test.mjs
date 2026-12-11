import test from 'node:test';
import assert from 'node:assert/strict';
import { createContext } from '../src/core/context.mjs';
import { bindings } from '../src/core/bindings.mjs';

const make = () => createContext([
  {name:'planets',owner:'campaign',key:'planets',kind:'let'},
  {name:'elapsed',owner:'campaign',key:'elapsed',kind:'let'},
  {name:'cameraZoom',owner:'render',key:'cameraZoom',kind:'let'},
  {name:'livingSystems',owner:'campaign',key:'livingSystems',kind:'const'},
  {name:'step',owner:'simulation',key:'step',kind:'function'},
]);

test('campaign authority survives replacements and every compatibility path reads the same entities', () => {
  const app=make(),legacy={};app.initializeBinding('planets',[{id:1,units:20}]);app.initializeBinding('elapsed',3);
  app.installCompatibility(legacy);
  assert.equal(app.campaignStore.state,app.campaign);
  assert.equal(legacy.planets,app.campaign.planets);
  const root=app.campaign;
  app.campaignStore.replace({planets:[{id:9,units:44}]});
  assert.equal(app.campaign,root);assert.equal(legacy.planets[0].id,9);
  legacy.planets[0].units=45;assert.equal(app.campaign.planets[0].units,45);
  legacy.planets=[{id:12}];assert.equal(app.campaign.planets[0].id,12);
  assert.throws(()=>{app.campaign={};},TypeError);
  assert.throws(()=>app.campaignStore.replace({unknown:1}),/Unknown campaign field/);
});

test('campaign snapshots are explicit detached projections; view data has a separate owner', () => {
  const app=make();app.initializeBinding('planets',[{id:1,custom:{x:2}}]);app.initializeBinding('elapsed',7);app.initializeBinding('cameraZoom',.4);
  const saved=app.campaignStore.capture(['planets','elapsed']);saved.planets[0].custom.x=99;
  assert.equal(app.campaign.planets[0].custom.x,2);assert.equal(app.render.cameraZoom,.4);
  assert.equal('cameraZoom' in app.campaign,false);
  assert.throws(()=>app.campaignStore.capture(),/explicit fields/);
});

test('compatibility is idempotent, preserves const references and restores prior host properties', () => {
  const app=make(),legacy={elapsed:'prior'};app.initializeBinding('elapsed',2);app.initializeBinding('livingSystems',new Map());
  app.installCompatibility(legacy);app.installCompatibility(legacy);legacy.elapsed=8;
  assert.equal(app.campaign.elapsed,8);assert.throws(()=>{legacy.livingSystems=new Map();},TypeError);
  legacy.livingSystems.set('system',{owned:true});assert.equal(app.campaign.livingSystems.size,1);
  app.removeCompatibility(legacy);assert.equal(legacy.elapsed,'prior');assert.equal('planets' in legacy,false);
  assert.throws(()=>app.initializeBinding('elapsed',4),/Already initialized/);
});

test('every extracted binding has exactly one declared owner and one property', () => {
  const names=new Set(),owners=new Set();
  for(const v of bindings){assert.ok(!names.has(v.name),v.name);names.add(v.name);const key=v.owner+'.'+v.key;assert.ok(!owners.has(key),key);owners.add(key);}
  assert.equal(bindings.find(v=>v.name==='planets').owner,'campaign');
  assert.equal(bindings.find(v=>v.name==='frame').owner,'scheduler');
  assert.equal(bindings.find(v=>v.name==='draw').owner,'render');
  assert.equal(bindings.find(v=>v.name==='gamePress').owner,'input');
});

test('campaign replacement preflights read-only fields before any mutable field changes',()=>{
 const app=make();app.initializeBinding('planets',[{id:1}]);app.initializeBinding('elapsed',3);app.initializeBinding('livingSystems',new Map());
 assert.throws(()=>app.campaignStore.replace({elapsed:100,livingSystems:new Map()}),/Read-only campaign field/);
 assert.equal(app.campaign.elapsed,3);assert.equal(app.campaign.planets[0].id,1);
});
test('finalized ownership forbids undeclared campaign fields while preserving normal updates',()=>{
 const app=make();app.initializeBinding('planets',[]);app.initializeBinding('elapsed',0);app.initializeBinding('cameraZoom',1);app.initializeBinding('livingSystems',new Map());app.simulation.step=()=>{};app.finalize();
 assert.equal(app.ready,true);assert.equal(Object.isSealed(app.campaign),true);assert.throws(()=>{app.campaign.shadowProgress=1;},TypeError);app.campaign.elapsed=1;assert.equal(app.campaign.elapsed,1);
});
