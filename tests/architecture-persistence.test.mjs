import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CAMPAIGN_KEY as K,BACKUP_KEY as B,DAMAGED_KEY as D,decodeCampaignV1,encodeCampaignV1,createCampaignRepository} from '../src/core/campaign-persistence.mjs';
const raw=fs.readFileSync(new URL('./fixtures/campaign-v1.json',import.meta.url),'utf8'),fixture=JSON.parse(raw);
function memory(seed={}) {const data=new Map(Object.entries(seed));return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};}

test('legacy v1 round trip preserves zero charges, every planet field and opaque extensions',()=>{
 const parsed=decodeCampaignV1(raw);assert.equal(parsed.ok,true);assert.deepEqual(parsed.value,fixture);
 const encoded=encodeCampaignV1(parsed.value,parsed.extensions);assert.equal(encoded.ok,true);assert.deepEqual(JSON.parse(encoded.raw),fixture);
 assert.equal(parsed.value.quantumCharges,0);assert.equal(parsed.value.chronoCharges,0);assert.equal(parsed.value.inverseUniverse,false);
});
test('missing historical optional fields receive compatible defaults without discarding planets',()=>{
 const parsed=decodeCampaignV1(JSON.stringify({planets:fixture.planets}));assert.equal(parsed.ok,true);assert.equal(parsed.value.quantumCharges,5);assert.equal(parsed.value.chronoCharges,5);assert.equal(parsed.value.systemNumber,1);assert.deepEqual(parsed.value.beacons,[]);
});
test('invalid camera data homes the view without discarding valid campaign progress',()=>{
 const parsed=decodeCampaignV1(JSON.stringify({...fixture,cameraX:'bad',cameraZoom:null}));assert.equal(parsed.ok,true);assert.equal(parsed.value.cameraX,0);assert.equal(parsed.value.cameraZoom,1);assert.deepEqual(parsed.value.planets,fixture.planets);
});
for(const [label,value]of [['malformed','{bad'],['empty planets',JSON.stringify({...fixture,planets:[]})],['invalid population',JSON.stringify({...fixture,planets:[{id:1,owner:'player',units:null}]})],['duplicate IDs',JSON.stringify({...fixture,planets:[fixture.planets[0],fixture.planets[0]]})],['invalid clock',JSON.stringify({...fixture,elapsed:'bad'})]])test('rejects '+label,()=>assert.equal(decodeCampaignV1(value).ok,false));
test('valid primary wins without reading an inaccessible backup',()=>{
 const storage=memory({[K]:raw});const get=storage.getItem;storage.getItem=k=>{if(k===B)throw Error('backup inaccessible');return get(k);};const repo=createCampaignRepository({storage});assert.equal(repo.load().source,'primary');
});
test('corrupt primary recovers the valid backup, retains it and repairs primary only on a valid save',()=>{
 const storage=memory({[K]:'{bad',[B]:raw}),repo=createCampaignRepository({storage});const loaded=repo.load();assert.equal(loaded.source,'backup');assert.equal(storage.getItem(K),'{bad');assert.deepEqual(loaded.value.planets,fixture.planets);
 assert.equal(repo.save({...loaded.value,elapsed:50}).ok,true);assert.equal(JSON.parse(storage.getItem(K)).elapsed,50);assert.equal(storage.getItem(B),raw);assert.deepEqual(JSON.parse(storage.getItem(K)).legacyCampaignNote,fixture.legacyCampaignNote);
});
test('missing primary recovers a backup without clearing unrelated storage',()=>{
 const storage=memory({[B]:raw,'other':'preserve'}),repo=createCampaignRepository({storage});assert.equal(repo.load().source,'backup');assert.equal(repo.save(fixture).ok,true);assert.equal(storage.getItem('other'),'preserve');
});
test('failed primary write leaves the previous valid save intact',()=>{
 const storage=memory({[K]:raw}),repo=createCampaignRepository({storage});repo.load();const set=storage.setItem;storage.setItem=(k,v)=>{if(k===K)throw Error('quota');set(k,v);};assert.equal(repo.save({...fixture,elapsed:99}).ok,false);assert.equal(storage.getItem(K),raw);assert.equal(storage.getItem(B),raw);
});
test('backup quota failure does not prevent an atomic valid primary write',()=>{
 const storage=memory({[K]:raw}),repo=createCampaignRepository({storage});repo.load();const set=storage.setItem;storage.setItem=(k,v)=>{if(k===B)throw Error('quota');set(k,v);};assert.equal(repo.save({...fixture,elapsed:99}).ok,true);assert.equal(JSON.parse(storage.getItem(K)).elapsed,99);
});
test('storage denial is reported without throwing through startup or save',()=>{
 const repo=createCampaignRepository({storage:()=>{throw Error('SecurityError');}});assert.equal(repo.load().reason,'storage-unavailable');assert.equal(repo.save(fixture).ok,false);
});
test('serialization failure never touches primary or backup',()=>{
 const storage=memory({[K]:raw,[B]:'prior backup'}),repo=createCampaignRepository({storage});repo.load();const broken={...fixture};broken.circular=broken;assert.equal(repo.save(broken).ok,false);assert.equal(storage.getItem(K),raw);assert.equal(storage.getItem(B),'prior backup');
});
test('unrecoverable saves survive autosave until explicit new-campaign authorization and archive',()=>{
 const storage=memory({[K]:'{bad',[B]:'also bad'}),repo=createCampaignRepository({storage});assert.equal(repo.load().reason,'unrecoverable');assert.equal(repo.save(fixture).ok,false);assert.equal(storage.getItem(K),'{bad');assert.equal(storage.getItem(B),'also bad');assert.equal(repo.allowNewCampaign(),true);assert.equal(storage.getItem(D),'{bad');assert.equal(repo.save(fixture).ok,true);
});
test('failed archive keeps an unrecoverable primary protected',()=>{
 const storage=memory({[K]:'{bad'}),repo=createCampaignRepository({storage});repo.load();storage.setItem=()=>{throw Error('quota');};assert.equal(repo.allowNewCampaign(),false);assert.equal(repo.save(fixture).ok,false);assert.equal(storage.getItem(K),'{bad');
});
test('opaque prototype-like metadata remains data without changing object prototypes',()=>{
 const source=raw.trim().slice(0,-1)+',"__proto__":{"polluted":true}}';const decoded=decodeCampaignV1(source);assert.equal(decoded.ok,true);const encoded=encodeCampaignV1(decoded.value,decoded.extensions);assert.equal(encoded.ok,true);assert.equal({}.polluted,undefined);assert.deepEqual(JSON.parse(encoded.raw).__proto__,{polluted:true});
});
