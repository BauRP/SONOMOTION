import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const dir=new URL('../references/technical-library/project-examples/',import.meta.url);
const allowed=new Set(['native-reference-acceptance.mjs','shader-laboratory.mjs','reference-composition-worker.mjs','reference-composition-kit.mjs','optimization-laboratory.mjs']);
const server=createServer(async (req,res)=>{const path=req.url;if(req.method!=='GET'){res.writeHead(405).end();return;}if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end('<!doctype html><meta charset=utf-8><title>Reference acceptance</title>');return;}const name=path?.slice(1);if(!allowed.has(name)){res.writeHead(404).end();return;}try{const data=await readFile(new URL(name,dir));res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','X-Content-Type-Options':'nosniff'}).end(data);}catch{res.writeHead(500).end();}});
let browser;
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const results=await page.evaluate(async()=>{const m=await import('/native-reference-acceptance.mjs');const results=[];for(const [name,fn] of [['WebGL',m.shaderAcceptance],['Worker',m.workerAcceptance]]){try{results.push({name,assertions:await fn(),status:'PASS'})}catch(e){results.push({name,status:'FAIL',error:String(e)})}}return results;});
 for(const result of results)console.log(JSON.stringify(result));if(results.some(q=>q.status!=='PASS'))throw Error('Native reference acceptance failed');
}finally{try{await browser?.close()}finally{if(server.listening)await new Promise(resolve=>server.close(resolve));}}
