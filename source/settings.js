// Persistent, validated settings. Everything the panel remembers lives here.
const KEY='turnscout.settings.v3'

const ACCENTS={
 mint:['#5ef2c4','#38b6ff'],
 aqua:['#4cc9ff','#7b6cff'],
 violet:['#a78bfa','#f472b6'],
 ember:['#ff8a4c','#ff4d6d'],
 gold:['#ffd166','#ff9f43'],
 rose:['#ff7eb6','#a78bfa'],
 lime:['#b8f35a','#2dd4bf']
}
const THEMES=['midnight','obsidian','aurora']
const DENSITY=['cozy','compact']

const defaults={
 // Engine
 neural:true,tera:true,backup:true,timeout:2200,minConfidence:0,showCalc:true,ranks:3,showEval:true,
 // Automation
 thinkMs:450,jitter:0,
 // Display
 theme:'midnight',accent:'mint',customAccent:'',width:372,scale:100,opacity:94,blur:true,density:'cozy',motion:true,sprites:true,
 sections:{moves:true,threats:true,sets:true,field:true,teams:true},
 // Controls
 hotkeys:true,toggleKey:true,
 // Remembered state
 botName:'',pos:null,collapsed:false,tab:'battle'
}

const ranges={timeout:[800,6000],minConfidence:[0,90],ranks:[1,6],thinkMs:[300,6000],jitter:[0,4000],width:[300,520],scale:[80,130],opacity:[60,100]}
const clamp=(v,[lo,hi])=>Math.min(hi,Math.max(lo,Math.round(v)))

function sanitize(raw){
 const out=JSON.parse(JSON.stringify(defaults))
 if(!raw||typeof raw!=='object')return out
 for(const k of Object.keys(defaults)){
  const d=defaults[k],v=raw[k]
  if(v===undefined)continue
  if(k==='sections'){
   if(v&&typeof v==='object')for(const s of Object.keys(d))if(typeof v[s]==='boolean')out.sections[s]=v[s]
  }else if(k==='pos'){
   if(v&&Number.isFinite(v.top)&&Number.isFinite(v.right))out.pos={top:Math.max(0,v.top),right:Math.max(0,v.right)}
  }else if(typeof d==='number'){
   if(Number.isFinite(+v))out[k]=ranges[k]?clamp(+v,ranges[k]):+v
  }else if(typeof d==='boolean'){
   if(typeof v==='boolean')out[k]=v
  }else if(typeof v==='string'){
   if(k==='theme'&&!THEMES.includes(v))continue
   if(k==='accent'&&!ACCENTS[v]&&v!=='custom')continue
   if(k==='density'&&!DENSITY.includes(v))continue
   if(k==='customAccent'&&v&&!/^#[0-9a-f]{6}$/i.test(v))continue
   if(k==='tab'&&!['battle','bot','dex','log','settings'].includes(v))continue
   out[k]=v.slice(0,64)
  }
 }
 return out
}

function store(){try{return window.localStorage}catch{return null}}
function load(){
 try{return sanitize(JSON.parse(store()?.getItem(KEY)||'null'))}catch{return sanitize(null)}
}

const listeners=new Set()
let current=load()
function get(){return current}
function set(patch){
 current=sanitize({...current,...patch,sections:{...current.sections,...(patch.sections||{})}})
 try{store()?.setItem(KEY,JSON.stringify(current))}catch{}
 for(const fn of listeners)try{fn(current)}catch(e){console.warn('TurnScout settings',e)}
 return current
}
function reset(keep=[]){
 const kept=Object.fromEntries(keep.map(k=>[k,current[k]]))
 current=sanitize(null);return set(kept)
}
function on(fn){listeners.add(fn);return()=>listeners.delete(fn)}
function accent(s=current){
 if(s.accent==='custom'&&s.customAccent)return [s.customAccent,s.customAccent]
 return ACCENTS[s.accent]||ACCENTS.mint
}
module.exports={get,set,reset,on,sanitize,defaults,accent,ACCENTS,THEMES,ranges,KEY}
