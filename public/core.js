const fold = s => String(s).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/ð/g,"d").replace(/þ/g,"th").replace(/æ/g,"ae").trim();
const groups = [
 ["Produce", ["Onion|onions|laukur|laukar","Red onion|red onions|rauðlaukur","Garlic|garlic clove|garlic cloves|hvítlaukur|hvítlauksrif","Spring onion|spring onions|scallions|vorlaukur","Bell pepper|bell peppers|paprika","Tomato|tomatoes|tómatur|tómatar","Cherry tomatoes|kirsuberjatómatar","Lemon|lemons|sítróna|sítrónur","Lime|limes|lime","Carrot|carrots|gulrót|gulrætur","Potato|potatoes|kartafla|kartöflur","Mushrooms|mushroom|sveppir","Spinach|spínat","Basil|basil leaves|basilíka","Parsley|steinselja","Broccoli|brokkolí","Courgette|courgettes|zucchini|kúrbítur","Ginger|engifer","Avocado|avocados|avókadó"]],
 ["Meat & fish", ["Chicken breast|chicken breasts|kjúklingabringa|kjúklingabringur","Chicken thighs|kjúklingalæri","Chicken|kjúklingur","Beef mince|ground beef|nautahakk","Bacon|beikon","Prawns|shrimp|rækjur|risarækjur","Salmon|lax","Cod|þorskur"]],
 ["Dairy & eggs", ["Butter|smjör","Unsalted butter|ósaltað smjör","Milk|mjólk","Cream|rjómi","Double cream","Heavy cream","Sour cream|soured cream|sýrður rjómi","Cream cheese|rjómaostur","Parmesan|parmigiano reggiano|parmesan ostur","Mozzarella|mozzarella ostur","Cheddar|cheddar ostur","Egg|eggs|egg","Greek yoghurt|greek yogurt|grísk jógúrt","Skyr|skyr"]],
 ["Cupboard", ["Dried pasta|pasta|þurrt pasta","Spaghetti|spagettí","Penne","Rice|hrísgrjón","Flour|hveiti","Sugar|sykur","Olive oil|ólífuolía","Vegetable oil|matarolía","Salt|salt","Black pepper|svartur pipar|pipar","Paprika spice|paprika powder|paprikuduft","Chilli flakes|chili flakes|chiliflögur","Soy sauce|sojasósa","Coconut milk|kókosmjólk","Tinned tomatoes|canned tomatoes|hakkaðir tómatar","Tomato paste|tomato purée|tómatpúrra","Chicken stock|kjúklingasoð","Vegetable stock|grænmetissoð"]]
];
const dictionary=new Map(); for(const [category,items] of groups) for(const line of items){const [name,...aliases]=line.split("|");for(const alias of [name,...aliases])dictionary.set(fold(alias),{name,category});}
const units=[
 ["g",1,["g","gr","gram","grams","gramm","grömm"]],["g",1000,["kg","kilogram","kilograms","kíló"]],
 ["ml",1,["ml","millilitre","millilitres","milliliter","milliliters"]],["ml",100,["dl"]],["ml",10,["cl"]],["ml",1000,["l","ltr","litre","litres","liter","liters","lítri","lítrar"]],
 ["tbsp",1,["tbsp","tbs","tablespoon","tablespoons","msk","matskeið","matskeiðar"]],["tsp",1,["tsp","teaspoon","teaspoons","tsk","teskeið","teskeiðar"]],
 ["cup",1,["cup","cups","bolli","bollar"]],["clove",1,["clove","cloves","rif"]],["item",1,["stk","piece","pieces","item","items"]],["tin",1,["tin","tins","can","cans","dós","dósir"]],["oz",1,["oz","ounce","ounces"]],["lb",1,["lb","lbs","pound","pounds"]],["pinch",1,["pinch","pinches","klípa"]]
];
const fractions={"½":"1/2","¼":"1/4","¾":"3/4","⅓":"1/3","⅔":"2/3","⅛":"1/8","⅜":"3/8","⅝":"5/8","⅞":"7/8"};
const rounded=n=>Math.round(n*10000)/10000;
function num(s){return s.replace(/,/g,".").split(/\s+/).reduce((v,t)=>{let [a,b]=t.split("/").map(Number);return v+(b? a/b:a);},0)}
export function parseIngredient(raw){
 const original=String(raw).trim(); let s=original.replace(/^[•*\-]\s*/,"").replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g,(x,i,a)=>(i&&/\d/.test(a[i-1])?" ":"")+fractions[x]).trim();
 let qty=null,unit="",name=s,review=false;
 const match=s.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(?=\s|[a-zA-Záéíóúðþæö]|$)\s*(.*)$/i);
 if(match){qty=num(match[1]);name=match[2].trim(); if(!Number.isFinite(qty)||qty<0||!name||/^(?:[-–—]|to\b|til\b|x\s*\d)/i.test(name)){qty=null;name=s;review=true;}else{
 let found=false; for(const [u,f,aliases] of units){for(const a of aliases.sort((a,b)=>b.length-a.length)){const reg=new RegExp("^"+a+"\\.?(?:\\s+of\\b)?(?:\\s+|$)","i");if(reg.test(name)){unit=u;qty=rounded(qty*f);name=name.replace(reg,"").trim();found=true;break;}}if(found)break;}
 if(!found)unit="item";
 }}
 // Drop clearly separate preparation notes only; do not guess ingredient substitutions.
 const clean=name.split(/,|\s+\(/)[0].trim().replace(/^(?:large|small|medium)\s+/i,""); const known=dictionary.get(fold(clean)); let normalized=known?.name||clean||original;
 if(!known)review=true;
 if(qty===null){review=true;unit="";}
 if(!name)review=true;
 if(qty===0){qty=null;unit="";review=true;}
 if(normalized==="Garlic"&&unit==="item"&&/hvítlauksrif|garlic clove/i.test(name))unit="clove";
 return {raw:original,name:normalized,qty,unit,category:known?.category||"Other",review};
}
export const categories=["Produce","Meat & fish","Dairy & eggs","Cupboard","Other"];
export const aliases=Object.fromEntries([...dictionary].map(([k,v])=>[k,v.name]));
export function ingredientKey(item){return fold(item.name)+"|"+item.unit;}
export function dateKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");}
export function weekStart(date=new Date()){const d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12);d.setDate(d.getDate()-((d.getDay()+6)%7));return dateKey(d);}
export function addDays(key,count){const d=new Date(key+"T12:00:00");d.setDate(d.getDate()+count);return dateKey(d);}
export function buildList(state,week,subtract=true){
 const map=new Map(); const days=Object.entries(state.plan).filter(([day,p])=>day>=week&&day<=addDays(week,6)&&p.type==="cook");
 for(const [day,slot] of days){const r=state.recipes.find(r=>r.id===slot.recipeId);if(!r)continue;for(const ing of r.ingredients){
 if(!ing.name)continue;const key=ingredientKey(ing)+(ing.qty===null?"|"+fold(ing.raw):"");
 let x=map.get(key);if(!x){x={key,name:ing.name,unit:ing.unit,qty:ing.qty,category:ing.category||"Other",sources:[],raw:[],review:!!ing.review};map.set(key,x);}
 else if(x.qty!==null&&ing.qty!==null)x.qty=rounded(x.qty+ing.qty);
 x.sources.push(r.title);x.raw.push(ing.raw);x.review ||= !!ing.review;
 }}
 return [...map.values()].map(x=>{let stock=0;let staple=false;if(subtract){const matching=state.pantry.filter(p=>fold(p.name)===fold(x.name));staple=matching.some(p=>p.staple);stock=matching.filter(p=>!p.staple&&p.unit===x.unit).reduce((a,p)=>a+Number(p.qty||0),0);}
 const buy=x.qty===null?null:rounded(Math.max(0,x.qty-stock));return {...x,stock,staple,buy,covered:staple||(buy===0),checkKey:JSON.stringify([x.key,buy,staple])};
 }).sort((a,b)=>categories.indexOf(a.category)-categories.indexOf(b.category)||a.name.localeCompare(b.name));
}
export function formatQty(qty,unit){return qty===null?"As needed":String(rounded(qty))+(unit&&unit!=="item"?" "+unit:"");}
export const sampleRecipes=[
 {id:"demo-01",title:"Lemon garlic chicken",source:"Demo recipe",url:"",servings:"4",description:"A simple chicken dinner with lemon, garlic and potatoes.",ingredients:["600 g chicken breast","500 g potatoes","4 cloves garlic","1 lemon","2 tbsp olive oil","Salt"].map(parseIngredient),favorite:true,demo:true},
 {id:"demo-02",title:"Creamy mushroom pasta",source:"Demo recipe",url:"",servings:"2",description:"A quick, comforting pasta with mushrooms and parmesan.",ingredients:["250 g dried pasta","250 g mushrooms","2 cloves garlic","150 ml cream","50 g parmesan","30 g butter"].map(parseIngredient),favorite:false,demo:true},
 {id:"demo-03",title:"Tomato and basil pasta",source:"Demo recipe",url:"",servings:"4",description:"A bright tomato sauce with fresh basil.",ingredients:["400 g dried pasta","400 g tinned tomatoes","1 onion","3 cloves garlic","2 tbsp olive oil","1 bunch basil"].map(parseIngredient),favorite:false,demo:true}
];
