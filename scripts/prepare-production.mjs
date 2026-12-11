import {execFileSync} from 'node:child_process';
import {prepareSite} from './site-packaging.mjs';
const destination=process.argv[2]||'_site';
const revision=process.env.ORBIT_SOURCE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
prepareSite({destination,revision});
console.log('Prepared production site with revision-bound modules for source '+revision);
