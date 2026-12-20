import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';
import {sampleRecipes,weekStart,addDays} from './public/core.js';
import {importURL,discover,SOURCES} from './importer.js';
const root=dirname(fileURLToPath(import.meta.url));const data=process.env.MYKITCHEN_DATA||join(root,'data');mkdirSync(data,{recursive:true});
const db=new DatabaseSync(join(data,'kitchen.sqlite'));db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL, content TEXT NOT NULL)');
const week=weekStart();const initial={recipes:sampleRecipes,plan:{[week]:{type:"cook",recipeId:"demo-01"},[addDays(week,1)]:{type:"leftover",label:"Leftovers",demo:true},[addDays(week,2)]:{type:"cook",recipeId:"demo-02"}},pantry:[],checked:{},catalog:[],refreshed:{},extra:{}};
db.prepare('INSERT OR IGNORE INTO app_state VALUES(1, 0, ?)').run(JSON.stringify(initial));
const select=db.prepare('SELECT version,content FROM app_state WHERE id=1');
const update=db.prepare('UPDATE app_state SET version=version+1, content=? WHERE id=1 AND version=?');
function state(){const row=select.get();return {version:row.version,state:JSON.parse(row.content)};}
function json(res,code,value){res.writeHead(code,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(value));}
async function body(req){let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>5*1024*1024)throw Object.assign(Error("Request too large"),{status:413});chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw Object.assign(Error("Invalid request"),{status:400});}}
const port=Number(process.env.PORT||3000);const lan=process.argv.includes('--lan');
let addresses=[];if(lan){try{addresses=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal).map(a=>a.address);}catch{console.error('Could not identify network interfaces. Use localhost or check your network settings.');}}
const validHosts=new Set(['localhost:'+port,'127.0.0.1:'+port,...(lan?addresses.map(a=>a+':'+port):[])]);
const staticFiles = {
    "/": "index.html",
    "/app.js": "app.js",
    "/core.js": "core.js",
    "/style.css": "style.css",
    "/eldum-icon.png": "eldum-icon.png"
};
let remoteBusy=false;
const server=http.createServer(async(req,res)=>{
 res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","no-referrer");res.setHeader("X-Frame-Options","DENY");res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 try{
 const host=req.headers.host;if(!validHosts.has(host))return json(res,403,{error:"Unrecognised local host."});
 const route=new URL(req.url,'http://'+host).pathname;
if (req.method === 'GET' && Object.hasOwn(staticFiles, route)) {
    const file = staticFiles[route];

    const contentType = file.endsWith('.js')
        ? 'text/javascript; charset=utf-8'
        : file.endsWith('.css')
        ? 'text/css; charset=utf-8'
        : file.endsWith('.png')
        ? 'image/png'
        : 'text/html; charset=utf-8';

    const content = readFileSync(join(root, 'public', file));

    res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-cache"
    });

    return res.end(content);
}
 if(!route.startsWith('/api/'))return json(res,404,{error:"Not found"});
 if(req.headers.origin&&req.headers.origin!==('http://'+host))return json(res,403,{error:"Cross-site requests are blocked."});
 if(req.method==='GET'&&route==='/api/state')return json(res,200,state());
 if(req.method==='GET'&&route==='/api/sources')return json(res,200,SOURCES);
 if(req.method!=='GET'&&(req.headers['x-kitchen-request']!=='1'||!String(req.headers['content-type']).startsWith('application/json')))return json(res,403,{error:"Invalid local app request."});
 if(req.method==='PUT'&&route==='/api/state'){const b=await body(req),s=b.state;if(!Number.isInteger(b.version)||!s||!Array.isArray(s.recipes)||!Array.isArray(s.pantry)||!Array.isArray(s.catalog)||!s.plan||!s.checked||!s.extra||!s.refreshed)return json(res,400,{error:"Invalid app data."});if(!update.run(JSON.stringify(s),b.version).changes)return json(res,409,{error:"Data changed in another tab or device. Reload before trying again."});return json(res,200,state());}
 if(req.method==='POST'&&['/api/import','/api/discover'].includes(route)){if(remoteBusy)return json(res,429,{error:"Another website request is already running."});const b=await body(req);remoteBusy=true;try{const result=route==='/api/import'?await importURL(b.url):await discover(b.source);return json(res,200,result);}finally{remoteBusy=false;}}
 return json(res,404,{error:"Not found"});
 }catch(e){return json(res,e.status||400,{error:e.message||"Something went wrong"});}
});
server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{console.log('\nEldum is running: http://localhost:'+port);if(lan){console.log('TRUSTED HOME WIFI ONLY — no account protection. Phone addresses:');for(const a of addresses)console.log('  http://'+a+':'+port);}console.log('Keep this window open. Press Ctrl+C to stop.\n');});
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is already in use. Close the other app or change PORT.':e.message);process.exitCode=1;});
