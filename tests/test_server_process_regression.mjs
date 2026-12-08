import assert from 'node:assert/strict';
import {startChildServer} from './test_server_process.mjs';
const run=(script,options={})=>startChildServer(process.execPath,['-e',script],{startupTimeout:2000,stopTimeout:1000,killTimeout:1000,...options});
const cases=[
 ['fragmented address',"process.stdin.resume();process.stdout.write('http://127.0.');setTimeout(()=>process.stdout.write('0.1:34567/\\n'),20);",'http://127.0.0.1:34567'],
 ['early exit',"process.exit(7)",/exited before startup/],
 ['wrong host',"console.log('http://example.com:80/');process.stdin.resume()",/Invalid engine startup address/],
 ['invalid port',"console.log('http://127.0.0.1:99999/');process.stdin.resume()",/Invalid engine startup address/],
 ['no output',"process.stdin.resume()",/startup timed out/],
 ['overlong terminated address',"console.log(' '.repeat(4097)+'http://127.0.0.1:34567/');process.stdin.resume()",/startup line too long/],
 ['valid address with trailing diagnostics',"process.stdout.write('http://127.0.0.1:34567/\\n'+'x'.repeat(8192));process.stdin.resume()",'http://127.0.0.1:34567'],
 ['overlong line',"process.stdout.write('x'.repeat(4097));process.stdin.resume()",/startup line too long/],
];
for(const [name,script,expected] of cases){
 const server=run(script,name==='no output'?{startupTimeout:300}:{});
 try{if(typeof expected==='string')assert.equal(await server.ready,expected);else await assert.rejects(server.ready,expected);}
 finally{const stopped=server.stop();assert.equal(server.stop(),stopped);await stopped;}
 console.log(name+': PASS');
}
const missing=startChildServer('sonomotion-nonexistent-executable-for-regression',[],{startupTimeout:2000,stopTimeout:1000});
try{await assert.rejects(missing.ready,/Engine process failed/);}finally{await missing.stop();}
const hung=run("console.log('http://127.0.0.1:34567/');setInterval(()=>{},1000);",{stopTimeout:100});
assert.equal(await hung.ready,'http://127.0.0.1:34567');await assert.rejects(hung.stop(),/did not stop/);
console.log('Missing executable and forced shutdown are bounded: PASS');
