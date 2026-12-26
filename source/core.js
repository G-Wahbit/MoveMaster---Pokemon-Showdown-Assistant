const {Pokemon,Move,Field,calculate,Generations,toID:id}=require('@smogon/calc')
const {getFinalSpeed}=require('@smogon/calc/dist/mechanics/util')
const db=require('./sets.json'), gen=Generations.get(9)
const index=new Map(Object.keys(db).map(n=>[id(n),n]))
const lookup=n=>index.get(id(n))||index.get(({sinistchamasterpiece:'sinistcha',keldeo:'keldeoresolute',mimikyubusted:'mimikyu',eiscuenoice:'eiscue',palafinhero:'palafin',wishiwashischool:'wishiwashi',terapagosterastal:'terapagos',terapagosstellar:'terapagos',zoroarkhisui:'zoroarkhisui'})[id(n)])
const norm=(type,x)=>gen[type].get(id(x))?.name||x||''
const fmt=m=>norm('moves',m)
const has=(a,x)=>a.some(v=>id(v)===id(x))
function filter(p){
 const d=db[lookup(p.name)]
 if(!d)return []
 return d.sets.filter(r=>p.moves.every(m=>has(r.moves,m))&&(!p.initialItem||has(r.items,p.initialItem))&&(!p.ability||has(r.abilities,p.ability))&&(!p.tera||has(r.tera,p.tera)))
}
function build(p,item,ability){
 const name=norm('species',p.name), level=p.level||db[lookup(p.name)]?.level
 const opts={level,nature:'Serious',evs:{hp:85,atk:85,def:85,spa:85,spd:85,spe:85},boosts:p.boosts||{},status:p.status||'',item:item||undefined,ability:ability||'No Ability',teraType:p.tera||undefined}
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
 const {me,foe}=x,roles=filter(foe), scenarios=[]
 const field=new Field({weather:x.weather,terrain:x.terrain,attackerSide:side(x.ours),defenderSide:side(x.theirs)})
 const a=build(me,me.item,me.ability)
 for(const r of roles.length?roles:[{items:[''],abilities:['']}])
 for(const i of foe.itemGone?['']:foe.item?[foe.item]:r.items)
 for(const b of foe.ability?[foe.ability]:r.abilities){
  const item=i==='—'?'':i
  if(!scenarios.some(p=>p.item===item&&p.ability===b))scenarios.push(build(foe,item,b))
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
module.exports={db,lookup,analyze,filter,fmt,norm,id}


