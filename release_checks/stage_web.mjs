// Only local identifiers change. WebView messages, JSON fields and ESM exports
// are public interfaces and must retain their original spelling.
import {minify} from 'terser';
import {readFile, writeFile, mkdir, readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const base=fileURLToPath(new URL('../',import.meta.url));
const root=join(base,'build','protected');
const maps=join(root,'private','maps');
await mkdir(maps);
const files=(await readdir(join(base,'web'))).filter(f=>f.endsWith('.js')).sort();
for(const name of files){
  const source=await readFile(join(base,'web',name),'utf8');
  const result=await minify({[name]:source},{
    module:name!=='audio-worker.js',
    compress:false, mangle:{toplevel:true,properties:false},
    format:{comments:'some'},sourceMap:{filename:name,includeSources:false}
  });
  const dest=join(root,'runtime','web',name);
  if(!result.code || !result.map || result.code.includes('sourceMappingURL='))
    throw Error('Missing or exposed private source map: '+name);
  await writeFile(join(maps,name+'.map'),result.map,{flag:'wx'});
  await writeFile(dest,result.code,{flag:'wx'});
  execFileSync(process.execPath,['--check',dest]);
}
console.log('Protected '+files.length+' web modules. Maps retained outside the payload.');
