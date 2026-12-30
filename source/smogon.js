// Smogon's published sets for OU, UU and RU, turned into the same shape as the Random Battle set list.
// The extension's service worker downloads them from data.pkmn.cc and keeps a copy for a week.
const list=v=>v==null?[]:(Array.isArray(v)?v:[v]).flat(3).filter(x=>typeof x==='string'&&x.length<40)
const first=v=>Array.isArray(v)?first(v[0]):v
const STAT={hp:'HP',atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe'}

function spread(evs){
 const e=first(evs)
 if(!e||typeof e!=='object')return undefined
 const out={}
 for(const k of Object.keys(STAT))if(Number.isFinite(+e[k]))out[k]=Math.max(0,Math.min(252,+e[k]))
 return Object.keys(out).length?out:undefined
}

function convert(json){
 const out={}
 if(!json||typeof json!=='object')return out
 for(const [species,sets] of Object.entries(json)){
  if(!sets||typeof sets!=='object'||species.length>40)continue
  const entries=Object.entries(sets).filter(([,s])=>s&&typeof s==='object').slice(0,12)
  if(!entries.length)continue
  const pct=Math.round(1000/entries.length)/10
  out[species]={level:100,watch:'',sets:entries.map(([name,s])=>{
   const moves=list(s.moves),items=list(s.item),abilities=list(s.ability),tera=list(s.teratypes??s.teraType??s.teratype)
   const evs=spread(s.evs),nature=typeof first(s.nature)==='string'?first(s.nature):undefined
   const ev=evs?Object.entries(evs).filter(([,v])=>v).map(([k,v])=>v+' '+STAT[k]).join(' / '):''
   const detail=[moves.join(', '),[items.length&&'Item: '+items.join(' / '),abilities.length&&'Ability: '+abilities.join(' / '),nature&&'Nature: '+nature,ev&&'EVs: '+ev,tera.length&&'Tera: '+tera.join(' / ')].filter(Boolean).join(' · ')].filter(Boolean).join('\n')
   return {role:String(name).slice(0,48),pct,moves,items:items.length?items:[''],abilities:abilities.length?abilities:[''],tera,evs,nature,detail}
  })}
 }
 return out
}
module.exports={convert}
