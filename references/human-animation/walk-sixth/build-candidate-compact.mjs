import {readFileSync,writeFileSync} from 'node:fs';
import {packCandidateMetadata} from './candidate-bundle.mjs';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
const output=JSON.stringify(packCandidateMetadata(read('art-pass6.json'),read('expression-pass6.json')))+'\n';
const path=new URL('candidate-compact.json',import.meta.url);
if(process.argv.includes('--write'))writeFileSync(path,output);else if(readFileSync(path,'utf8')!==output)throw Error('Compact metadata differs');
