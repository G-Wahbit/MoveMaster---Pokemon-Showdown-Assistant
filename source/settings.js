// Persistent, validated settings. Everything the panel remembers lives here.
const KEY='movemaster.settings.v1'
const LEGACY=['turnscout.settings.v3']

const ACCENTS={
 cosmic:['#ff7a1a','#ffc15e'],
 mint:['#5ef2c4','#38b6ff'],
 aqua:['#4cc9ff','#7b6cff'],
 violet:['#a78bfa','#f472b6'],
 ember:['#ff5f45','#ff2d6f'],
 gold:['#ffd166','#ff9f43'],
 rose:['#ff7eb6','#a78bfa'],
 lime:['#b8f35a','#2dd4bf']
}
// Each theme has its own backdrop and its own particle style.
const THEMES={
 cosmic:{label:'Cosmic',particles:'embers',accent:'cosmic'},
 midnight:{label:'Midnight',particles:'motes',accent:'aqua'},
 aurora:{label:'Aurora',particles:'wisps',accent:'violet'},
 sakura:{label:'Sakura',particles:'petals',accent:'rose'},
 abyss:{label:'Abyss',particles:'bubbles',accent:'mint'},
 obsidian:{label:'Obsidian',particles:'sparks',accent:'gold'}
}
const PARTICLES=['auto','embers','motes','wisps','petals','bubbles','sparks','fireflies']
const FORMATS={
 gen9randombattle:{label:'Random Battle',random:true},
 gen9ou:{label:'OU',random:false},
 gen9uu:{label:'UU',random:false},
 gen9ru:{label:'RU',random:false}
}
const MODES=['ladder','accept','challenge']
const ENUMS={theme:Object.keys(THEMES),density:['cozy','compact'],particleStyle:PARTICLES,format:Object.keys(FORMATS),mode:MODES,dock:['right','left'],
 tab:['battle','bot','dex','log','settings'],accent:[...Object.keys(ACCENTS),'custom'],lead:['auto','first']}

const defaults={
 // Engine
 neural:true,tera:true,backup:true,timeout:2200,minConfidence:0,showCalc:true,ranks:3,showEval:true,
 // The built-in search for OU, UU and RU
 search:true,searchFormats:{gen9ou:true,gen9uu:true,gen9ru:true},searchMs:2000,
 // Play
 format:'gen9randombattle',mode:'ladder',challengeName:'',acceptFrom:'',teamName:'',teams:{gen9ou:'',gen9uu:'',gen9ru:''},lead:'auto',
 // Automation
 thinkMs:450,jitter:0,
 // Safety nets: shorter searches when the turn timer runs low, and the calculator's pick if a turn stalls
 timerAware:true,stallGuard:true,
 // Display
 theme:'cosmic',accent:'cosmic',customAccent:'',linkAccent:true,width:376,scale:100,opacity:94,blur:true,density:'cozy',motion:true,sprites:true,
 dock:'right',autoHide:false,
 sections:{moves:true,threats:true,sets:true,field:true,teams:true},
 // Particles
 particles:true,particleStyle:'auto',particleDensity:60,particleSpeed:50,stars:true,shooting:true,glow:true,
 // Overlay on the battle itself
 overlay:true,overlayOpacity:80,overlayScale:90,overlayTurnOnly:true,
 hud:{damage:true,pick:true,ranks:false,foe:false,speed:false,threat:false,switches:false},
 // Controls
 hotkeys:true,toggleKey:true,overlayKey:true,
 // Remembered state
 v:2,botName:'',pos:null,collapsed:false,tab:'battle'
}

const ranges={timeout:[800,6000],minConfidence:[0,90],ranks:[1,6],thinkMs:[300,6000],jitter:[0,4000],width:[300,560],scale:[80,130],opacity:[60,100],
 particleDensity:[5,100],particleSpeed:[5,100],overlayOpacity:[30,100],overlayScale:[70,130],searchMs:[300,8000]}
const NESTED=['sections','hud','searchFormats','teams']
const clamp=(v,[lo,hi])=>Math.min(hi,Math.max(lo,Math.round(v)))
const clean=(v,n=64)=>String(v).replace(/[\u0000-\u001f<>]/g,'').slice(0,n)

function sanitize(raw){
 const out=JSON.parse(JSON.stringify(defaults))
 if(!raw||typeof raw!=='object')return out
 for(const k of Object.keys(defaults)){
  const d=defaults[k],v=raw[k]
  if(v===undefined)continue
  if(NESTED.includes(k)){
   if(v&&typeof v==='object')for(const s of Object.keys(d))if(typeof v[s]==='boolean'&&typeof d[s]==='boolean'||typeof v[s]==='string'&&typeof d[s]==='string')out[k][s]=typeof v[s]==='string'?clean(v[s],64):v[s]
  }else if(k==='pos'){
   if(v&&Number.isFinite(v.top)&&Number.isFinite(v.right))out.pos={top:Math.max(0,v.top),right:Math.max(0,v.right)}
  }else if(typeof d==='number'){
   if(v!==null&&v!==''&&Number.isFinite(+v))out[k]=ranges[k]?clamp(+v,ranges[k]):+v
  }else if(typeof d==='boolean'){
   if(typeof v==='boolean')out[k]=v
  }else if(typeof v==='string'){
   if(ENUMS[k]&&!ENUMS[k].includes(v))continue
   if(k==='customAccent'&&v&&!/^#[0-9a-f]{6}$/i.test(v))continue
   out[k]=k==='acceptFrom'?clean(v,400):clean(v,64)
  }
 }
 return out
}

function store(){try{return window.localStorage}catch{return null}}
function load(){
 const ls=store()
 try{
  const raw=ls?.getItem(KEY)
  if(raw){
   const o=JSON.parse(raw)
   // Version 2 made the battle overlay quieter, so older overlay sizes give way to the new defaults.
   if(o&&(o.v||1)<2){delete o.overlayOpacity;delete o.overlayScale;o.v=2}
   // One team per tier: a team picked before that applies to the tier it was picked in.
   if(o&&o.teamName&&!o.teams&&/^gen9(ou|uu|ru)$/.test(o.format))o.teams={[o.format]:o.teamName}
   return sanitize(o)
  }
  // Carry settings over from TurnScout, but start on the new MoveMaster look.
  for(const k of LEGACY){
   const old=ls?.getItem(k)
   if(old){const o=JSON.parse(old);delete o.theme;delete o.accent;delete o.width;return sanitize(o)}
  }
 }catch{}
 return sanitize(null)
}

const listeners=new Set()
let current=load()
function get(){return current}
function set(patch){
 const next={...current,...patch}
 for(const n of NESTED)next[n]={...current[n],...(patch[n]||{})}
 current=sanitize(next)
 try{store()?.setItem(KEY,JSON.stringify(current))}catch{}
 for(const fn of listeners)try{fn(current)}catch(e){console.warn('MoveMaster settings',e)}
 return current
}
function reset(keep=[]){
 const kept=Object.fromEntries(keep.map(k=>[k,current[k]]))
 current=sanitize(null);return set(kept)
}
// Puts a group of keys back to their defaults.
function resetKeys(keys){
 const patch={}
 for(const k of keys){
  const [a,b]=k.split('.')
  if(b)patch[a]={...(patch[a]||{}),[b]:defaults[a][b]}
  else patch[a]=JSON.parse(JSON.stringify(defaults[a]))
 }
 return set(patch)
}
function on(fn){listeners.add(fn);return()=>listeners.delete(fn)}
function accent(s=current){
 if(s.accent==='custom'&&s.customAccent)return [s.customAccent,s.customAccent]
 return ACCENTS[s.accent]||ACCENTS.cosmic
}
function particleStyle(s=current){return s.particleStyle==='auto'?THEMES[s.theme]?.particles||'embers':s.particleStyle}
module.exports={get,set,reset,resetKeys,on,sanitize,defaults,accent,particleStyle,ACCENTS,THEMES,FORMATS,MODES,PARTICLES,ranges,KEY,LEGACY}
