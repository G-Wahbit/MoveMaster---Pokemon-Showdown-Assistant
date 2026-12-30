// MoveMaster's built-in search for OU, UU and RU.
// Turns Showdown's battle into poke-engine's state format, samples the sets the foe is likely running
// from Smogon's set data, and turns poke-engine's search results back into Showdown choices.
// poke-engine (pmariglia, MIT) runs as WebAssembly inside the extension, so nothing is installed.
const {Pokemon,Generations,toID:id}=require('@smogon/calc')
const {find}=require('./core')
const gen=Generations.get(9)

const UP=s=>(s==null?'':id(s)).toUpperCase()||'NONE'
const STATUS={brn:'BURN',par:'PARALYZE',slp:'SLEEP',frz:'FREEZE',psn:'POISON',tox:'TOXIC'}
const WEATHER={sunnyday:'SUN',raindance:'RAIN',sandstorm:'SAND',hail:'HAIL',snow:'SNOW',snowscape:'SNOW',desolateland:'HARSHSUN',primordialsea:'HEAVYRAIN',deltastream:'DELTASTREAM'}
const TERRAIN={electricterrain:'ELECTRICTERRAIN',psychicterrain:'PSYCHICTERRAIN',mistyterrain:'MISTYTERRAIN',grassyterrain:'GRASSYTERRAIN'}
const VOLATILES=new Set('AQUARING ATTRACT AUTOTOMIZE BANEFULBUNKER BIDE BOUNCE BURNINGBULWARK CHARGE CONFUSION CURSE DEFENSECURL DESTINYBOND DIG DISABLE DIVE ELECTRIFY ELECTROSHOT EMBARGO ENCORE ENDURE FLASHFIRE FLINCH FLY FOCUSENERGY FOLLOWME FORESIGHT FREEZESHOCK GASTROACID GEOMANCY GLAIVERUSH GRUDGE HEALBLOCK HELPINGHAND ICEBURN IMPRISON INGRAIN KINGSSHIELD LASERFOCUS LEECHSEED LIGHTSCREEN LOCKEDMOVE MAGICCOAT MAGNETRISE MAXGUARD METEORBEAM MINIMIZE MIRACLEEYE MUSTRECHARGE NIGHTMARE NORETREAT OCTOLOCK PARTIALLYTRAPPED PERISH4 PERISH3 PERISH2 PERISH1 PHANTOMFORCE POWDER POWERSHIFT POWERTRICK PROTECT PROTOSYNTHESISATK PROTOSYNTHESISDEF PROTOSYNTHESISSPA PROTOSYNTHESISSPD PROTOSYNTHESISSPE QUARKDRIVEATK QUARKDRIVEDEF QUARKDRIVESPA QUARKDRIVESPD QUARKDRIVESPE RAGE RAGEPOWDER RAZORWIND REFLECT ROOST SALTCURE SHADOWFORCE SKULLBASH SKYATTACK SKYDROP SILKTRAP SLOWSTART SMACKDOWN SNATCH SOLARBEAM SOLARBLADE SPARKLINGARIA SPIKYSHIELD SPOTLIGHT STOCKPILE SUBSTITUTE SYRUPBOMB TARSHOT TAUNT TELEKINESIS THROATCHOP TRUANT TORMENT TYPECHANGE UNBURDEN UPROAR YAWN TRAPPED'.split(' '))
const TIMED={reflect:5,lightscreen:5,auroraveil:5,tailwind:4,safeguard:5,mist:5}
const CONDITIONS=['auroraveil','craftyshield','healingwish','lightscreen','luckychant','lunardance','matblock','mist','protect','quickguard','reflect','safeguard','spikes','stealthrock','stickyweb','tailwind','toxiccount','toxicspikes','wideguard']

const species=n=>gen.species.get(id(n))
const pick=(a,r)=>a[Math.floor(r()*a.length)]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
// Showdown's client keeps a foe it hasn't seen in battle yet (all six at Team Preview) at 0 HP, not fainted.
// Only a Pokémon marked fainted is out; one with no HP reading yet is at full health.
const hpShare=p=>p?.fainted||p?.status==='fnt'?0:p?.hp>0&&p?.maxhp>0?Math.min(1,p.hp/p.maxhp):1
const nameOf=p=>p?.speciesForme||p?.species?.name||String(p?.details||p?.name||'').split(',')[0]

// One Pokémon in poke-engine's comma format.
function mon(o){
 const types=(o.types||['Normal']).map(UP).concat('TYPELESS').slice(0,2)
 const base=(o.baseTypes||o.types||['Normal']).map(UP).concat('TYPELESS').slice(0,2)
 const moves=[...o.moves.slice(0,4).map(m=>UP(m.id)+';'+!!m.disabled+';'+clamp(Math.round(m.pp??16),0,64))]
 while(moves.length<4)moves.push('NONE;true;0')
 const s=o.stats
 return [UP(o.species),o.level||100,types[0],types[1],base[0],base[1],Math.max(0,Math.round(o.hp)),Math.max(1,Math.round(o.maxhp)),UP(o.ability),UP(o.baseAbility||o.ability),UP(o.item),UP(o.nature||'serious'),
  (o.evs||[85,85,85,85,85,85]).join(';'),s.atk,s.def,s.spa,s.spd,s.spe,STATUS[o.status]||'NONE',o.restTurns||0,o.sleepTurns||0,o.weight||1,...moves,false,!!o.terastallized,UP(o.teraType||o.types?.[0]||'normal')].join(',')
}
const EMPTY=mon({species:'none',hp:0,maxhp:1,stats:{atk:1,def:1,spa:1,spd:1,spe:1},moves:[]})

function side(o){
 const mons=o.mons.slice(0,6).map(mon)
 while(mons.length<6)mons.push(EMPTY)
 const c=o.conditions||{},b=o.boosts||{},d=o.durations||{}
 return [...mons,clamp(o.active|0,0,5),CONDITIONS.map(k=>c[k]|0).join(';'),(o.volatiles||[]).map(v=>v+':').join(''),
  [d.confusion|0,d.encore|0,d.lockedmove|0,d.slowstart|0,d.taunt|0,d.yawn|0].join(';'),o.sub|0,
  b.atk|0,b.def|0,b.spa|0,b.spd|0,b.spe|0,b.accuracy|0,b.evasion|0,0,0,0,0,!!o.forceSwitch,'NONE',false,false,!!o.forceTrapped,'move:none',false].join('=')
}

// Weather, terrain and Trick Room from Showdown's battle object.
function field(b){
 const w=WEATHER[id(b?.weather)]
 const pw=(b?.pseudoWeather||[]).map(v=>[id(v[0]),Number(v[2])||Number(v[1])||0])
 const t=pw.find(([k])=>TERRAIN[k]),tr=pw.find(([k])=>k==='trickroom')
 return [(w||'NONE')+';'+(w?(Number(b.weatherTimeLeft)||Number(b.weatherMinTimeLeft)||5):-1),(t?TERRAIN[t[0]]:'NONE')+';'+(t?t[1]||5:0),(tr?'true;'+(tr[1]||5):'false;0')]
}

function sideConditions(s,active){
 const out={}
 for(const [k,v] of Object.entries(s?.sideConditions||{})){
  const key=id(k)
  if(['spikes','toxicspikes'].includes(key))out[key]=Number(v?.[1])||1
  else if(['stealthrock','stickyweb'].includes(key))out[key]=1
  else if(TIMED[key])out[key]=Number(v?.[2])||Number(v?.[3])||TIMED[key]
 }
 if(active?.status==='tox')out.toxiccount=Math.max(1,Number(active.statusData?.toxicTurns)||1)
 return out
}

// What the client knows about the active Pokémon beyond the request: boosts, volatiles, typing changes.
function activeState(p,maxhp){
 const vol=Object.keys(p?.volatiles||{}).map(id)
 const out={boosts:{...p?.boosts},volatiles:[],durations:{},sub:0}
 for(const v of vol){
  const u=v.toUpperCase()
  if(VOLATILES.has(u))out.volatiles.push(u)
  if(['protosynthesis','quarkdrive'].includes(v)){const st=id(p.volatiles[v]?.[1]||'').slice(0,3)||'atk';if(VOLATILES.has(u+st.toUpperCase()))out.volatiles.push(u+st.toUpperCase())}
 }
 if(out.volatiles.includes('SUBSTITUTE'))out.sub=Math.floor(maxhp/4)
 if(out.volatiles.includes('CONFUSION'))out.durations.confusion=2
 if(out.volatiles.includes('TAUNT'))out.durations.taunt=3
 if(out.volatiles.includes('ENCORE'))out.durations.encore=3
 if(out.volatiles.includes('YAWN'))out.durations.yawn=1
 const tc=p?.volatiles?.typechange?.[1]
 if(typeof tc==='string'&&!out.volatiles.includes('TYPECHANGE')){out.volatiles.push('TYPECHANGE')}
 if(typeof tc==='string')out.types=tc.split('/').filter(Boolean)
 return out
}

const statsOf=(name,level,nature,evs)=>{
 try{const pk=new Pokemon(gen,name,{level,nature:nature||'Serious',evs:evs||{hp:85,atk:85,def:85,spa:85,spd:85,spe:85}});return {maxhp:pk.maxHP(),stats:pk.rawStats}}
 catch{return {maxhp:300,stats:{atk:200,def:200,spa:200,spd:200,spe:200}}}
}
const evList=e=>e?['hp','atk','def','spa','spd','spe'].map(k=>clamp(Number(e[k])||0,0,252)):undefined

// Your side, straight from Showdown's request: exact stats, moves, items and HP.
function mine(req,near){
 const team=req?.side?.pokemon||[]
 const activeIdx=Math.max(0,team.findIndex(p=>p.active))
 const mons=team.map((p,i)=>{
  const name=nameOf(p),sp=species(name),cond=String(p.condition||'')
  const m=cond.match(/^(\d+)\/(\d+)/),fainted=/fnt/.test(cond)
  const status=cond.split(' ')[1]&&!fainted?cond.split(' ')[1]:''
  const activeMoves=i===activeIdx?req.active?.[0]?.moves||null:null
  const moves=(p.moves||[]).map((mv,k)=>{const am=activeMoves?.find(x=>id(x.id||x.move)===id(mv))||activeMoves?.[k];return {id:mv,pp:am?.pp??gen.moves.get(id(mv))?.pp??16,disabled:!!am?.disabled}})
  const tera=typeof p.terastallized==='string'&&p.terastallized
  const client=(near?.pokemon||[]).find(c=>id(nameOf(c))===id(name))
  return {species:name,level:Number(String(p.details).match(/, L(\d+)/)?.[1])||100,types:sp?.types||['Normal'],hp:fainted?0:Number(m?.[1])||0,maxhp:Number(m?.[2])||statsOf(sp?.name||name,100).maxhp,
   ability:p.ability||p.baseAbility,baseAbility:p.baseAbility||p.ability,item:p.item,stats:p.stats||statsOf(name,100).stats,status,sleepTurns:Number(client?.statusData?.sleepTurns)||0,
   weight:sp?.weightkg||1,moves,terastallized:!!tera,teraType:tera||p.teraType}
 })
 return {mons,active:activeIdx}
}

// Weighted draws from usage frequencies.
function wpick(obj,r,skip=()=>false){
 const e=Object.entries(obj||{}).filter(([k,w])=>w>0&&!skip(id(k)))
 const t=e.reduce((a,[,w])=>a+w,0)
 if(!t)return undefined
 let x=r()*t
 for(const [k,w] of e)if((x-=w)<=0)return k
 return e[e.length-1][0]
}
const LOCKED=i=>/^choice/.test(i)||i==='assaultvest'
const isStatus=m=>gen.moves.get(id(m))?.category==='Status'
const ukey=(usage,name)=>{
 if(!usage)return null
 if(!usage.__ix)Object.defineProperty(usage,'__ix',{value:new Map(Object.keys(usage).map(k=>[id(k),k]))})
 const n=id(name);return usage[usage.__ix.get(n)||usage.__ix.get(n.replace(/tera$/,''))]||null
}
function spreadOf(key){
 const m=String(key||'').match(/^(\w+):(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)$/)
 return m?{nature:m[1],evs:{hp:+m[2],atk:+m[3],def:+m[4],spa:+m[5],spd:+m[6],spe:+m[7]}}:null
}

// Smogon's ladder usage for one Pokémon, narrowed by what it has shown: the way Foul Play guesses sets.
// Revealed moves, item, ability and Tera are kept. Everything else is drawn in proportion to how often
// players run it, with a few rules from how sets are built: choice items and Assault Vest carry no status
// moves, so a status move rules them out, and a revealed choice item or Vest fills only attacks.
function fromUsage(u,seen,item,ability,r){
 const usedStatus=seen.some(isStatus)
 const it=item??id(wpick(u.items,r,k=>k==='nothing'||(usedStatus&&LOCKED(k)))||'')
 const locked=LOCKED(it)
 const moves=[...seen],pool={...u.moves}
 while(moves.length<4){
  const m=wpick(pool,r,k=>k==='nothing'||moves.includes(k)||(locked&&isStatus(k)))
  if(!m)break
  moves.push(id(m));delete pool[m]
 }
 const sp=spreadOf(wpick(u.spreads,r))
 return {moves,item:it,ability:ability||id(wpick(u.abilities,r)||''),nature:sp?.nature,evs:sp?.evs,tera:wpick(u.teraTypes,r)}
}

// The foe's side, with every hidden detail drawn from usage stats, or from the published sets when a Pokémon has none.
function theirs(far,book,r,usage){
 const list=(far?.pokemon||[]).slice(0,6)
 const activeIdx=Math.max(0,list.indexOf(far?.active?.[0]))
 const mons=list.map(p=>{
  const name=nameOf(p),sp=species(name)
  const seen=[...new Set((p.moveTrack||[]).map(x=>x[0]).filter(m=>m&&!String(m).startsWith('*')).map(id))]
  const item=p.item?id(p.item):p.prevItem?'':null,ability=id(p.ability||p.baseAbility||'')
  const tera=typeof p.terastallized==='string'&&p.terastallized
  const u=ukey(usage,name)
  if(u){
   const g=fromUsage(u,seen,item,ability,r),level=p.level||100,{maxhp,stats}=statsOf(sp?.name||name,level,g.nature,g.evs)
   const pct=hpShare(p)
   return {species:name,level,types:sp?.types||['Normal'],hp:Math.round(maxhp*pct),maxhp,ability:g.ability||id(sp?.abilities?.[0]||''),item:g.item,nature:g.nature,evs:evList(g.evs),stats,
    status:p.status==='fnt'?'':p.status||'',sleepTurns:Number(p.statusData?.sleepTurns)||0,weight:sp?.weightkg||1,moves:g.moves.map(m=>({id:m,pp:gen.moves.get(m)?.pp||16})),terastallized:!!tera,teraType:tera||g.tera||sp?.types?.[0]||'Normal'}
  }
  const all=book?.[find(book,name)]?.sets||[]
  const fits=all.filter(s=>seen.every(m=>s.moves.some(x=>id(x)===m))&&(!item||s.items.some(i=>id(i)===item))&&(!ability||s.abilities.some(a=>id(a)===ability)))
  const set=fits.length?pick(fits,r):all.length?pick(all,r):null
  const pool=(set?.moves||[]).map(id).filter(m=>!seen.includes(m))
  const moves=[...seen]
  while(moves.length<4&&pool.length)moves.push(pool.splice(Math.floor(r()*pool.length),1)[0])
  const level=p.level||100,{maxhp,stats}=statsOf(sp?.name||name,level,set?.nature,set?.evs)
  const pct=hpShare(p)
  return {species:name,level,types:sp?.types||['Normal'],hp:Math.round(maxhp*pct),maxhp,
   ability:ability||id(pick(set?.abilities?.filter(Boolean)||[],r)||sp?.abilities?.[0]||''),item:item??id(pick(set?.items||[''],r)||''),
   nature:set?.nature,evs:evList(set?.evs),stats,status:p.status==='fnt'?'':p.status||'',sleepTurns:Number(p.statusData?.sleepTurns)||0,weight:sp?.weightkg||1,
   moves:moves.map(m=>({id:m,pp:gen.moves.get(m)?.pp||16})),terastallized:!!tera,teraType:tera||pick(set?.tera?.length?set.tera:sp?.types||['Normal'],r)}
 })
 return {mons,active:activeIdx}
}

// mulberry32: small, fast and evenly spread, so draws follow the usage numbers.
function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// n sampled states, one per worker.
function states(room,{book,usage,n=3,seed=Date.now(),preview=false}={}){
 const b=room?.battle,req=room?.request||b?.request
 if(!b||!req?.side?.pokemon?.length)return null
 const near=b.nearSide||b.mySide,far=b.farSide||b.yourSide
 if(!(far?.pokemon||[]).length)return null
 const r=rng(seed),me=mine(req,near),usActive=near?.active?.[0],themActive=far?.active?.[0]
 if(!me.mons.some(m=>m.hp>0))return null
 const out=[]
 for(let i=0;i<n;i++){
  const foe=theirs(far,book,r,usage)
  if(!foe.mons.some(m=>m.hp>0))return null
  const a1=preview?{}:activeState(usActive,me.mons[me.active]?.maxhp||1),a2=preview?{}:activeState(themActive,foe.mons[foe.active]?.maxhp||1)
  if(a1.types)me.mons[me.active].types=a1.types
  if(a2.types)foe.mons[foe.active].types=a2.types
  const s1=side({...me,...a1,active:preview?0:me.active,conditions:sideConditions(near,usActive),forceSwitch:!!req.forceSwitch?.[0],forceTrapped:!!req.active?.[0]?.trapped})
  const s2=side({...foe,...a2,active:preview?0:foe.active,conditions:sideConditions(far,themActive)})
  out.push([s1,s2,...field(preview?null:b),!!preview].join('/'))
 }
 return out
}

// poke-engine's visit counts from every sample, merged into Showdown choices for this request.
function choices(results,req,{preview=false}={}){
 const team=req?.side?.pokemon||[],moves=req?.active?.[0]?.moves||[],canTera=!!req?.active?.[0]?.canTerastallize
 const score=new Map(),ok=results.filter(x=>x?.s1?.length)
 let iterations=0
 for(const res of ok){
  iterations+=res.iterations|0
  const total=res.s1.reduce((a,o)=>a+(o.v|0),0)||1
  for(const o of res.s1){
   const c=String(o.c).toLowerCase(),sw=c.startsWith('switch ')
   let key=null
   if(sw||preview){
    const who=sw?c.slice(7):c
    const pos=team.findIndex(p=>id(nameOf(p))===id(who)&&!/fnt/.test(p.condition||''))
    if(pos>=0&&(preview||!team[pos].active))key='switch:'+pos
   }else{
    const tera=c.endsWith('-tera'),mid=tera?c.slice(0,-5):c
    const pos=moves.findIndex(m=>id(m.id||m.move)===id(mid)&&!m.disabled)
    if(pos>=0&&(!tera||canTera))key='move:'+pos+':'+tera
   }
   if(key)score.set(key,(score.get(key)||0)+(o.v|0)/total/ok.length)
  }
 }
 const sum=[...score.values()].reduce((a,v)=>a+v,0)||1
 const list=[...score.entries()].map(([k,v])=>{const [type,pos,tera]=k.split(':');return {type,pos:+pos,tera:tera==='true',score:v/sum}}).sort((a,b)=>b.score-a.score)
 return {choices:list,policy:'visits',engine:'Search',preview,iterations,samples:ok.length}
}

module.exports={states,choices,mon,side,field,fromUsage,rng}
