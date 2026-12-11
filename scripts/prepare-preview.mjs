import {execFileSync} from 'node:child_process';
import {prepareSite} from './site-packaging.mjs';
const destination=process.argv[2]||'_site';
const revision=process.env.ORBIT_SOURCE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
prepareSite({destination,revision,preview:true});
console.log('Prepared preview with isolated storage and revision-bound modules for source '+revision);
