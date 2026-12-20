// Imports public recipe metadata only, on explicit user action. No login or paywall handling.
import {parseIngredient} from './public/core.js';
export const SOURCES=[
 {id:"gott",name:"Gott í matinn",domain:"gottimatinn.is",directory:"https://www.gottimatinn.is/uppskriftir",sitemap:"https://www.gottimatinn.is/sitemap.xml",lang:"Icelandic"},
 {id:"lucy",name:"Lord Lucy",domain:"lordlucy.com",directory:"https://www.lordlucy.com/recipes",sitemap:"https://www.lordlucy.com/blog-posts-sitemap.xml",lang:"English"},
 {id:"burnt",name:"The Burnt Butter Table",domain:"theburntbuttertable.com",directory:"https://www.theburntbuttertable.com/recipes/",sitemap:"https://www.theburntbuttertable.com/post-sitemap.xml",lang:"English"}
];
export function sourceFor(input){let u;try{u=new URL(input)}catch{throw Error("Enter a complete https:// recipe URL.");}const src=SOURCES.find(s=>[s.domain,"www."+s.domain].includes(u.hostname));if(!src||u.protocol!=="https:"||u.port||u.username||u.password)throw Error("Please use an HTTPS URL from one of your three recipe websites.");return src;}
export function cleanURL(input){sourceFor(input);const u=new URL(input);u.hash="";u.search="";return u.href;}
export function decode(s){return String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|ndash|mdash|frac12|frac14|frac34);/gi,(_,v)=>{const n={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",ndash:"–",mdash:"—",frac12:"½",frac14:"¼",frac34:"¾"};if(v[0]==="#"){const x=v[1]==="x"?parseInt(v.slice(2),16):Number(v.slice(1));return Number.isInteger(x)&&x>=0&&x<=0x10ffff?String.fromCodePoint(x):"�";}return n[v.toLowerCase()]||_;});}
function plain(s){return decode(String(s??"").replace(/<br\s*\/?\s*>/gi," ").replace(/<[^>]*>/g,"")).replace(/\s+/g," ").trim();}
function jsonLD(html){const found=[];for(const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){try{const root=JSON.parse(match[1].trim());function walk(obj,depth=0){if(depth>40||!obj||typeof obj!=="object")return;if(!Array.isArray(obj))found.push(obj);for(const v of Object.values(obj))if(typeof v==="object")walk(v,depth+1);}walk(root);}catch{}}return found;}
function hasType(o,type){return [o["@type"]].flat().some(t=>typeof t==="string"&&(t===type||t.endsWith("/"+type)));}
// Gott í matinn's Recipe JSON-LD can contain truncated quantities. Use the
// public ingredient table and exactly the default multiplier used by the page
// to render its original recipe. Never derive a multiplier from a mismatch.
function tagAttributes(tag){
 const attrs={};for(const match of tag.matchAll(/([^\s=<>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g))attrs[match[1].toLowerCase()]=decode(match[2]??match[3]??match[4]??"");
 return attrs;
}
function hasClass(attrs,name){return String(attrs.class??"").split(/\s+/).includes(name);}
function displayedGottIngredients(html){
 let multiplier=null,servings="";
 for(const match of html.matchAll(/<(?:span|div)\b([^>]*)>/gi)){
  const a=tagAttributes(match[1]);if(!hasClass(a,"recipe__multiplier"))continue;
  const n=Number(a["data-amount"]);if(Number.isSafeInteger(n)&&n>0){multiplier=n;servings=[String(n),n===1?(a["data-unit-singular"]||a["data-unit"]):a["data-unit"]].filter(Boolean).join(" ");}
  break;
 }
 const raw=[];
 for(const match of html.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table\s*>/gi)){
  if(!hasClass(tagAttributes(match[1]),"recipe__ingredient-list"))continue;
  for(const row of match[2].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)){
   const cells=[...row[1].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td\s*>/gi)];
   if(cells.length!==2)continue;
   const a=tagAttributes(cells[0][1]),name=plain(cells[1][2]);if(!name)continue;
   // The amount cell may be empty or contain a bullet for "as needed".
   if(hasClass(a,"recipe__amount")){
    const per=String(a["data-amount"]??"").trim().replace(",",".");
    const amount=Number(per);
    if(multiplier===null||!per||!Number.isFinite(amount)||amount<0||!Number.isFinite(amount*multiplier))throw Error("Could not verify the original quantities from Gott í matinn. Please open the recipe and enter the ingredients manually.");
    const total=Math.round(amount*multiplier*100000000)/100000000;
    raw.push([String(total),a["data-unit"]?.trim(),name].filter(Boolean).join(" "));
   }else{
    const visible=plain(cells[0][2]).replace(/^[•*\-]\s*$/,"");
    raw.push([visible,name].filter(Boolean).join(" "));
   }
  }
 }
 if(!raw.length)throw Error("Could not find the public ingredient table on Gott í matinn. Please enter the ingredients manually rather than rely on the site's potentially incorrect hidden recipe data.");
 return {raw,servings};
}
export function extractRecipe(html,url){
 const src=sourceFor(url), ld=jsonLD(html),r=ld.find(o=>hasType(o,"Recipe")&&Array.isArray(o.recipeIngredient)&&o.recipeIngredient.length);
 let title,servings,raw;
 if(r){title=plain(r.name);servings=plain(Array.isArray(r.recipeYield)?r.recipeYield.join(" / "):r.recipeYield);raw=r.recipeIngredient.filter(x=>typeof x==="string").map(plain);}
 if(src.id==="gott"){
  const gott=displayedGottIngredients(html);raw=gott.raw;servings=gott.servings||servings;title=title||plain(ld.find(o=>hasType(o,"Recipe"))?.name)||plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
 }else if(!r&&src.id==="lucy"){
 const post=ld.find(o=>hasType(o,"BlogPosting"));
 title=plain(post?.headline);
 // Only use visible blog paragraphs (not embedded paywalled member data).
 const paragraphs=[...html.matchAll(/<p\b[^>]*data-ricos-paragraph[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>plain(m[1])).filter(Boolean);
 const start=paragraphs.findIndex(p=>/^ingredients:?$/i.test(p));const end=paragraphs.findIndex((p,i)=>i>start&&/^(?:method|instructions|directions|steps|to make|how to make)(?:\s|:|$)/i.test(p));
 if(start>=0&&end>start){servings=paragraphs.slice(0,start).find(p=>/^serv(?:es|ings)\s*:?/i.test(p))?.replace(/^serv(?:es|ings)\s*:?\s*/i,"")||"";raw=paragraphs.slice(start+1,end).filter(p=>! /^(?:dressing|sauce|toppings?|garnish|seasoning|homemade seasoning|marinade|for the .{1,40}):?$/i.test(p));}
 }
 if(!title||!raw?.length)throw Error("No complete public ingredient section found. The page may use a different format or require membership. Open the original and enter the ingredients manually.");
 const ingredients=raw.slice(0,200).filter(Boolean).map(line=>parseIngredient(line));
 return {title:title.slice(0,240),servings:servings?.slice(0,100)||"",source:src.name,url:cleanURL(url),ingredients,description:"",favorite:false,demo:false};
}
export function parseRobots(text,agent="MyKitchenLocal"){
 const groups=[];let group=null;let began=false;
 for(const line of text.replace(/^\uFEFF/,"").split(/\r?\n/)){const m=line.replace(/#.*$/,"").trim().match(/^([\w-]+)\s*:\s*(.*)$/);if(!m)continue;const k=m[1].toLowerCase(),v=m[2].trim();
 if(k==="user-agent"){if(!group||began){group={agents:[],rules:[],delay:0};groups.push(group);began=false;}group.agents.push(v.toLowerCase());}
 else if(group&&["allow","disallow","crawl-delay"].includes(k)){began=true;if(k==="crawl-delay")group.delay=Math.max(group.delay,Number(v)||0);else if(v)group.rules.push({allow:k==="allow",path:v});}}
 const specific=groups.filter(g=>g.agents.some(a=>a!=="*"&&agent.toLowerCase().includes(a)));const active=specific.length?specific:groups.filter(g=>g.agents.includes("*"));
 return {delay:Math.max(3,...active.map(g=>g.delay)),allows(path){let best=null;for(const rule of active.flatMap(g=>g.rules)){const re=new RegExp("^"+rule.path.split("*").map(s=>s.replace(/[.+?^{}()|[\]\\]/g,"\\$&")).join(".*").replace(/\\\$$/,"$"));if(re.test(path)&&(!best||rule.path.length>best.path.length||(rule.path.length===best.path.length&&rule.allow)))best=rule;}return best?.allow??true;}};
}
const robotsCache=new Map(),nextFetch=new Map();
async function limitedFetch(url,delay=3,check=null){
 const src=sourceFor(url);let current=new URL(url);
 for(let i=0;i<5;i++){
 if(sourceFor(current.href).id!==src.id)throw Error("Redirect outside your selected website was blocked.");
 if(check&&!check.allows(current.pathname+current.search))throw Error("The website's robots.txt disallows this page.");
 const now=Date.now(),when=Math.max(now,nextFetch.get(src.id)||0);nextFetch.set(src.id,when+delay*1000);if(when>now)await new Promise(r=>setTimeout(r,when-now));
 let response;try{response=await fetch(current,{redirect:"manual",headers:{"User-Agent":"MyKitchenLocal/0.1 (personal recipe organizer)","Accept":"text/html,application/xml,text/xml,text/plain"},signal:AbortSignal.timeout(18000)});}catch{throw Error("Could not connect to the recipe website. Check the internet connection, or enter the recipe manually.");}
 if(response.status>=300&&response.status<400){const location=response.headers.get("location");await response.body?.cancel();if(!location)throw Error("Invalid website redirect.");current=new URL(location,current);continue;}
 if(!response.ok){await response.body?.cancel();return {status:response.status,text:"",url:current.href};}
 const reader=response.body.getReader();let total=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>8*1024*1024){await reader.cancel();throw Error("Recipe page is too large for local import.");}chunks.push(value);}return {status:response.status,text:Buffer.concat(chunks).toString("utf8"),url:current.href};
 }throw Error("Too many website redirects.");
}
async function policy(src){const hit=robotsCache.get(src.id);if(hit&&Date.now()-hit.at<60*60*1000)return hit.rules;const res=await limitedFetch("https://www."+src.domain+"/robots.txt");if(res.status!==200&&res.status!==404)throw Error("Could not verify website crawler rules; use manual entry.");const rules=parseRobots(res.status===404?"":res.text);if(rules.delay>20)throw Error("Website requests a long crawl delay; use manual entry.");robotsCache.set(src.id,{at:Date.now(),rules});return rules;}
export async function importURL(input){const url=cleanURL(input),src=sourceFor(url),rules=await policy(src);const page=await limitedFetch(url,rules.delay,rules);if(page.status!==200)throw Error("Website returned HTTP "+page.status+". Try manual entry; restricted pages are not bypassed.");return extractRecipe(page.text,page.url);}
export function catalogFromSitemap(xml,src){
 if(!/<urlset\b/i.test(xml))throw Error("No usable recipe sitemap returned.");
 const result=[];for(const match of xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)){const url=decode(match[1]).trim();let u;try{u=new URL(cleanURL(url));}catch{continue;}if(sourceFor(u.href).id!==src.id)continue;
 const parts=u.pathname.split("/").filter(Boolean);if(src.id==="gott"&&!(parts[0]==="uppskriftir"&&parts.length===2))continue;if(src.id==="lucy"&&!(parts[0]==="post"&&parts.length===2))continue;if(src.id==="burnt"&&(parts.length!==1||/^(?:about|contact|privacy|terms|recipes|shop|category|subscription)/i.test(parts[0])))continue;
 const slug=decodeURIComponent(parts.at(-1));const title=slug.replace(/-+/g," ").replace(/^./,c=>c.toUpperCase());if(title.length<3)continue;
 result.push({title,url:u.href,source:src.name,verified:false});
 }return [...new Map(result.map(r=>[r.url,r])).values()].slice(0,5000);
}
export async function discover(id){const src=SOURCES.find(s=>s.id===id);if(!src)throw Error("Choose a supported recipe source.");const rules=await policy(src),page=await limitedFetch(src.sitemap,rules.delay,rules);if(page.status!==200)throw Error("Recipe sitemap returned HTTP "+page.status+".");return catalogFromSitemap(page.text,src);}
