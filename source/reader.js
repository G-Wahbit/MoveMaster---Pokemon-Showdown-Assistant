const {db,lookup,norm,fmt,id}=require('./core')
// A foe that hasn't been sent out yet sits at 0 HP in Showdown's client without being fainted: it's at full health.
const percent=p=>p?.fainted||p?.status==='fnt'||/^0(?: |$)/.test(p?.condition||'')?0:p?.maxhp&&p.hp>0?Math.ceil(100*p.hp/p.maxhp):100
const name=p=>p?.speciesForme||p?.species?.name||p?.details?.split(',')[0]||p?.name||''
let defaultLevel=n=>db[lookup(n)]?.level
function roster(p,s){
 const n=name(p)||name(s), tera=p?.terastallized||s?.terastallized
 const item=norm('items',s?s.item:p?.item),ability=norm('abilities',s?.ability||s?.baseAbility||p?.ability||p?.baseAbility)
 const hpData=s?.condition?.match(/^(\d+)\/(\d+)/)
 const curhp=Number(hpData?.[1]??p?.hp),maxhp=Number(hpData?.[2]??p?.maxhp)
 return {name:n,curhp,maxhp,full:maxhp?curhp===maxhp:undefined,sub:!!p?.volatiles?.substitute,level:p?.level||Number(s?.details?.match(/, L(\d+)/)?.[1])||defaultLevel(n),hp:maxhp?Math.ceil(100*curhp/maxhp):percent(p||s),status:p?.status||s?.status||'',boosts:{...p?.boosts},tera:typeof tera==='string'?tera:'',item,initialItem:p?.prevItem||item,itemGone:!!p?.prevItem&&!item,ability,stats:s?.stats,moves:s?(s.moves||[]).map(fmt):[...new Set((p?.moveTrack||[]).map(x=>x[0]).filter(m=>m&&!m.startsWith('*')).map(fmt))]}
}
const conditions=side=>Object.fromEntries(Object.entries(side?.sideConditions||{}).map(([k,v])=>[k,v?.[1]||1]))
// Random Battle levels come from the set list; in OU, UU and RU every Pokémon is level 100 unless stated.
function read(room,el,random=true){
 defaultLevel=random?n=>db[lookup(n)]?.level:()=>100
 const b=room?.battle, req=room?.request||room?.battle?.request
 if(!b)return null
 const near=b.nearSide||b.mySide,far=b.farSide||b.yourSide
 const us=near?.active?.[0],them=far?.active?.[0],team=req?.side?.pokemon||b.myPokemon||room.myPokemon||[]
 const active=team.find(p=>p.active)||team[0]
 const me=roster(us,active),foe=roster(them)
 if(req?.active?.[0]?.moves?.length)me.moves=req.active[0].moves.map(m=>fmt(m.move||m.id))
 const terrain=(b.pseudoWeather||[]).map(v=>id(v[0])).find(x=>x.endsWith('terrain'))
 const flags=side=>(side?.pokemon||[]).some(p=>p.terastallized)||!!side?.teraUsed
 const weather={sunnyday:'Sun',raindance:'Rain',snow:'Snow',sandstorm:'Sand',hail:'Hail'}[id(b.weather)]
 const field=(b.pseudoWeather||[]).map(v=>v[0])
 return {me,foe,remaining:(far?.totalPokemon||6)-(far?.pokemon||[]).filter(p=>percent(p)===0).length,bench:(far?.pokemon||[]).filter(p=>p!==them).map(p=>roster(p)),ours:conditions(near),theirs:conditions(far),weather,weatherTurns:b.weatherTimeLeft,terrain:({psychicterrain:'Psychic',grassyterrain:'Grassy',electricterrain:'Electric',mistyterrain:'Misty'})[terrain],field,turn:b.turn,used:[flags(near),flags(far)],side:team.map(p=>roster(p,p)),seen:(far?.pokemon||[]).map(p=>[name(p),percent(p),p.status]),ended:!!b.ended,wait:!!req?.wait,participant:!!team.length,forced:!!req?.forceSwitch?.[0],rq:req?.rqid}
}
function fallback(el){
 const bars=[...el.querySelectorAll('.statbar')],info=bar=>{
  const label=bar?.querySelector('strong')?.textContent||''
  const n=label.split(/\s+L\d+|[♂♀]/)[0].trim()
  return {name:n,level:+label.match(/L(\d+)/)?.[1]||db[lookup(n)]?.level,hp:parseFloat(bar?.querySelector('.hptext')?.textContent)||100,moves:[],boosts:{}}
 }
 const foe=info(bars.find(b=>b.classList.contains('lstatbar'))),me=info(bars.find(b=>b.classList.contains('rstatbar')))
 const hist=[...el.querySelectorAll('.battle-history')].map(x=>x.textContent.trim())
 for(const line of hist){
  const m=line.match(/^The opposing (.+?) used (.+?)!/)
  if(m&&id(m[1])===id(foe.name)&&!foe.moves.includes(m[2]))foe.moves.push(m[2])
 }
 me.moves=[...el.querySelectorAll('button[name=chooseMove]')].map(b=>b.getAttribute('data-move')||b.firstChild?.textContent?.trim()).filter(Boolean)
 return {me,foe,turn:el.querySelector('.turn')?.textContent.replace(/\D/g,''),ours:{},theirs:{},used:[],field:[],seen:[],side:[],limited:true}
}
module.exports={read,fallback}

