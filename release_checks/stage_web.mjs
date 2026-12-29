// Preserve WebView/JSON contracts and the named module imports used in production.
import {parse} from 'acorn';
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
const sources=new Map(), imports=new Map(files.map(name=>[name,new Set()]));
const ast=code=>parse(code,{ecmaVersion:'latest',sourceType:'module'}).body;
for(const name of files){
  const code=await readFile(join(base,'web',name),'utf8');
  sources.set(name,code);
  for(const node of ast(code)){
    if(node.type!=='ImportDeclaration')continue;
    const needed=imports.get(node.source.value.replace(/^\.\//,''));
    if(!needed)throw Error('Unexpected dependency: '+node.source.value);
    for(const spec of node.specifiers){
      if(!spec.imported)throw Error('Review namespace imports before packaging');
      needed.add(spec.imported.name);
    }
  }
}
// This entry point is loaded only for GLB presets through dynamic import.
imports.get('model3d.js').add('loadModel3D');
// Keep the original line offsets in the private source maps. Once test-only
// exports are local, Terser can remove unused code and shorten helper names.
function productionModule(code,needed){
  const out=code.split('');
  for(const node of ast(code)){
    if(node.type!=='ExportNamedDeclaration'||node.source)continue;
    const d=node.declaration;
    const names=d?.id?[d.id.name]:d?d.declarations.map(v=>v.id.name):node.specifiers.map(v=>v.exported.name);
    if(names.some(n=>!n||needed.has(n)))continue;
    for(let i=node.start;i<(d?d.start:node.end);i++)if(out[i]!=='\n')out[i]=' ';
  }
  return out.join('');
}
for(const [name,code] of sources){
  const source=productionModule(code,imports.get(name));
  const result=await minify({[name]:source},{
    module:name!=='audio-worker.js',
    compress:{passes:2,unsafe:false,drop_console:false},
    mangle:{toplevel:true,properties:false},
    format:{comments:/@license|@preserve|^!/i},sourceMap:{filename:name,includeSources:false}
  });
  const exports=new Set();
  for(const node of ast(result.code)){
    if(node.type!=='ExportNamedDeclaration')continue;
    const d=node.declaration;
    for(const key of d?.id?[d.id.name]:d?d.declarations.map(v=>v.id.name):node.specifiers.map(v=>v.exported.name))
      exports.add(key);
  }
  for(const key of imports.get(name))if(!exports.has(key))throw Error('Missing '+name+' export '+key);
  console.log(name, exports.size, 'published names');
  const dest=join(root,'runtime','web',name);
  if(!result.code || !result.map || result.code.includes('sourceMappingURL='))
    throw Error('Missing or exposed private source map: '+name);
  await writeFile(join(maps,name+'.map'),result.map,{flag:'wx'});
  await writeFile(dest,result.code,{flag:'wx'});
  execFileSync(process.execPath,['--check',dest]);
}
console.log('Protected '+files.length+' web modules. Maps retained outside the payload.');
