import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
const appDir=fileURLToPath(new URL('../',import.meta.url));
test('local HTTP server, optimistic saves and restart persistence',async()=>{
 const testRoot=join(appDir,'data');mkdirSync(testRoot,{recursive:true});
 const data=mkdtempSync(join(testRoot,'test-'));const port=31599;let child;
 const start=async()=>{child=spawn(process.execPath,[resolve(appDir,'server.js')],{cwd:appDir,env:{...process.env,PORT:String(port),MYKITCHEN_DATA:data},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server did not start')),6000);child.stdout.on('data',b=>{if(String(b).includes('running:')){clearTimeout(timer);resolve();}});child.on('error',reject);child.on('exit',code=>{clearTimeout(timer);reject(Error('Server exited: '+code));});});};
 const stop=async()=>{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}};
 const base='http://127.0.0.1:'+port;
 try{await start();let r=await fetch(base+'/');assert.equal(r.status,200);assert.match(await r.text(),/Eldum/);r=await fetch(base+'/api/state');let initial=await r.json();assert.equal(initial.state.recipes.length,3);
 const next=structuredClone(initial.state);next.pantry.push({id:'test-stock',name:'Butter',qty:100,unit:'g',category:'Dairy & eggs',staple:false});const save=()=>fetch(base+'/api/state',{method:'PUT',headers:{'Content-Type':'application/json','X-Kitchen-Request':'1'},body:JSON.stringify({version:initial.version,state:next})});r=await save();assert.equal(r.status,200);assert.equal((await r.json()).version,1);r=await save();assert.equal(r.status,409);
 r=await fetch(base+'/api/state',{headers:{origin:'https://example.com'}});assert.equal(r.status,403);
 await stop();await start();r=await fetch(base+'/api/state');assert.equal((await r.json()).state.pantry[0].name,'Butter');
 }finally{await stop();rmSync(data,{recursive:true,force:true});}
});
