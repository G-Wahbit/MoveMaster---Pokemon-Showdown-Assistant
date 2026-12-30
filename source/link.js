const initial=new WeakMap()
function packet(room){
 const b=room?.battle,req=room?.request||b?.request
 if(!req?.side?.pokemon||req.wait||!Array.isArray(b?.stepQueue))return
 const lines=b.stepQueue.filter(l=>typeof l==='string'&&/^\|(?:switch|drag|move|turn|faint|replace|detailschange|swap|cant|start|upkeep|fieldactivate|gen|tier|gametype|teamsize|-[a-z0-9]+)(?:\||$)/.test(l))
 if(!lines.some(l=>l.startsWith('|switch|')))return
 const keep=(x,names)=>Object.fromEntries(names.split(' ').filter(k=>k in x).map(k=>[k,x[k]]))
 const side={name:'me',id:req.side.id,pokemon:req.side.pokemon.map(p=>keep(p,'ident details condition active stats moves baseAbility item pokeball ability teraType terastallized'))}
 const request={side,...keep(req,'rqid forceSwitch noCancel'),active:req.active?.map(a=>({...keep(a,'trapped maybeTrapped canTerastallize'),moves:a.moves.map(m=>keep(m,'move id pp maxpp target disabled'))}))}
 if(!initial.has(b)&&b.turn===1&&!req.forceSwitch&&lines.some(l=>l==='|turn|1'))initial.set(b,{at:lines.length,request:JSON.parse(JSON.stringify(request))})
 return {request,lines,first:initial.get(b)}
}
const {refine}=require('./tactics')
function select(result,opts,me,side,canTera,x,a,engine='Gladion 1.1'){
 const list=[]
 for(const c of result?.choices||[]){
  if(c.tera&&!canTera)continue
  const o=opts.find(v=>v.type===c.type&&v.pos===c.pos)
  if(!o)continue
  const label=c.type==='move'?me.moves[c.pos]:side[c.pos]?.name
  if(!label)continue
  list.push({...o,score:c.score,tera:!!c.tera,label:(c.tera?'Tera + ':'')+label,why:engine==='MoveMaster search'?'Top choice of the search'+(result.iterations?' ('+Number(result.iterations).toLocaleString('en')+' simulations)':''):'Top choice of the Gladion 1.1 policy network'})
 }
 if(!list.length||!x)return list[0]
 try{return refine(list,x,a)}catch{return {...list[0],why:list[0].why+' · safety checks unavailable'}}
}
module.exports={packet,select}
