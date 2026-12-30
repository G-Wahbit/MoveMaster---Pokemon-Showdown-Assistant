const {Pokemon,Move,Field,calculate,Generations,toID:id}=require('@smogon/calc')
const {getFinalSpeed}=require('@smogon/calc/dist/mechanics/util')
const db=require('./sets.json'), gen=Generations.get(9)
const index=new Map(Object.keys(db).map(n=>[id(n),n]))
const indexes=new WeakMap()
// A "book" is a set list: Random Battle sets by default, or Smogon sets for OU, UU and RU.
function find(book,n){
 if(!book||book===db)return lookup(n)
 let ix=indexes.get(book)
 if(!ix){ix=new Map(Object.keys(book).map(k=>[id(k),k]));indexes.set(book,ix)}
 return ix.get(id(n))||ix.get(id(norm('species',n)))||ix.get(id(String(n).split('-')[0]))
}
const lookup=n=>index.get(id(n))||index.get(({sinistchamasterpiece:'sinistcha',keldeo:'keldeoresolute',mimikyubusted:'mimikyu',eiscuenoice:'eiscue',palafinhero:'palafin',wishiwashischool:'wishiwashi',terapagosterastal:'terapagos',terapagosstellar:'terapagos',zoroarkhisui:'zoroarkhisui'})[id(n)])
const norm=(type,x)=>gen[type].get(id(x))?.name||x||''
const fmt=m=>norm('moves',m)
const has=(a,x)=>a.some(v=>id(v)===id(x))
function filter(p,book=db){
 const d=book[find(book,p.name)]
 if(!d)return []
 return d.sets.filter(r=>p.moves.every(m=>has(r.moves,m))&&(!p.initialItem||has(r.items,p.initialItem))&&(!p.ability||has(r.abilities,p.ability))&&(!p.tera||has(r.tera,p.tera)))
}
function build(p,item,ability,spread,book=db){
 const name=norm('species',p.name), level=p.level||book[find(book,p.name)]?.level||100
 const evs={hp:85,atk:85,def:85,spa:85,spd:85,spe:85}
 if(spread?.evs){for(const k of Object.keys(evs))evs[k]=Math.max(0,Math.min(252,Number(spread.evs[k])||0))}
 const opts={level,nature:spread?.nature||'Serious',evs,boosts:p.boosts||{},status:p.status||'',item:item||undefined,ability:ability||'No Ability',teraType:p.tera||undefined}
 if(p.stats)for(const k of ['atk','def','spa','spd','spe']){
  const b=gen.species.get(id(name))?.baseStats[k]
  if(!p.stats[k]||!b)continue
  for(let v=0;v<=94;v++)if(Math.floor((2*b+v)*level/100)+5===p.stats[k]){opts.ivs={...opts.ivs,[k]:Math.min(31,v)};opts.evs[k]=Math.max(0,v-31)*4;break}
 }
 const pk=new Pokemon(gen,name,opts)
 pk.originalCurHP=Math.min(pk.maxHP(),Math.max(1,Math.round(pk.maxHP()*p.hp/100)))
 return pk
}
function side(c){return {isReflect:!!c.reflect,isLightScreen:!!c.lightscreen,isAuroraVeil:!!c.auroraveil,isTailwind:!!c.tailwind}}
function analyze(x){
 const book=x.book||db
 const {me,foe}=x,roles=filter(foe,book), scenarios=[]
 const field=new Field({weather:x.weather,terrain:x.terrain,attackerSide:side(x.ours),defenderSide:side(x.theirs)})
 const a=build(me,me.item,me.ability)
 for(const r of roles.length?roles:[{items:[''],abilities:['']}])
 for(const i of foe.itemGone?['']:foe.item?[foe.item]:r.items)
 for(const b of foe.ability?[foe.ability]:r.abilities){
  const item=i==='—'?'':i,spread=r.evs?{evs:r.evs,nature:r.nature}:null
  if(!scenarios.some(p=>p.item===item&&p.ability===b&&p._spread===spread)){const pk=build(foe,item,b,spread,book);pk._spread=spread;scenarios.push(pk)}
 }
 const speed=(p,s)=>getFinalSpeed(gen,p,field,s)
 const speeds=[...new Set(scenarios.map(p=>speed(p,field.defenderSide)))].sort((a,b)=>a-b)
 const mine=speed(a,field.attackerSide)
 function damage(name,reverse){
  try{
   const move=new Move(gen,name)
   if(move.category==='Status')return 'Status'
   if(!move.bp&&!['Seismic Toss','Night Shade'].includes(name))return 'Variable'
   let lo=Infinity,hi=0
   for(const b of scenarios){
    const [att,def]=reverse?[b,a]:[a,b]
    const range=calculate(gen,att,def,move,reverse?field.clone().swap():field).range()
    lo=Math.min(lo,100*range[0]/def.maxHP());hi=Math.max(hi,100*range[1]/def.maxHP())
   }
   return Number.isFinite(lo)?Math.floor(lo)+'–'+Math.ceil(hi)+'%':'—'
  }catch{return '—'}
 }
 const inc=[...new Set([...foe.moves,...roles.flatMap(r=>r.moves)])]
 return {roles,mine,speeds,attacks:me.moves.map(m=>[m,damage(m,false)]),incoming:inc.map(m=>[m,damage(m,true)])}
}
module.exports={db,lookup,find,analyze,filter,fmt,norm,id}


