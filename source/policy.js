const {plan:base}=require('./baseline')
const {analyze,id,lookup}=require('./core'),moves=require('./moves.json')
const gen=require('@smogon/calc').Generations.get(9)
function effective(type,p){
 const types=p.tera&&p.tera!=='Stellar'?[p.tera]:gen.species.get(id(p.name))?.types||[]
 return types.reduce((v,t)=>v*(gen.types.get(id(type))?.effectiveness[t]??1),1)
}
const mid=d=>{const v=d?.match(/\d+/g);return v?(+v[0]+Number(v[1]||v[0]))/2:0}
function plan(x,a,opts,allow){
 const h=x.history||{},me=x.me,f=x.foe
 let best=base(x,a,opts,allow)
 if(!best||x.forced)return best
 const first=h.entry==='switch'&&h.target===id(me.name)
 const threat=a.incoming.map(([n,d])=>{
  const [type,priority]=moves[id(n)]||[]
  const se=effective(type,me)>1
  const known=f.moves.includes(n)
  const likelihood=known?1:se&&first?.95:.7
  return {n,se,priority,hit:mid(d)*likelihood}
 }).sort((a,b)=>b.hit-a.hit)[0]
 const faster=x.field.includes('trickroom')?a.mine<Math.min(...a.speeds):a.mine>Math.max(...a.speeds)
 const urgent=threat&&(threat.hit>=me.hp*.9||first&&threat.se&&threat.hit>=me.hp*.55)
 const ko=best.type==='move'&&mid(a.attacks[best.pos]?.[1])>=f.hp&&(faster||moves[id(best.label)]?.[1]>0)
 if(urgent&&!ko&&(allow||first)){
  let top=-Infinity,answer
  for(const o of opts.filter(o=>o.type==='switch')){
   const p=x.side[o.pos]
   if(!p?.hp||p.name===me.name)continue
   try{
    const chip=p.item==='Heavy-Duty Boots'||p.ability==='Magic Guard'?0:(x.ours.stealthrock?12.5*effective('Rock',p):0)+(x.ours.spikes&&effective('Ground',p)&&p.ability!=='Levitate'?[0,12.5,16.7,25][x.ours.spikes]:0)
    const q=analyze({...x,me:p}),hit=mid(q.incoming.find(v=>v[0]===threat.n)?.[1])
    const other=Math.max(0,...q.incoming.map(v=>mid(v[1])))
    const reply=Math.max(0,...q.attacks.map(v=>mid(v[1])))
    const score=Math.min(reply,f.hp)+.25*p.hp-hit-.35*other-chip
    if(score>top&&hit+chip<Math.min(p.hp*.5,threat.hit*.65)&&reply>=20){
     top=score;answer={...o,label:p.name,why:'Cover '+threat.n+' (~'+Math.round(hit)+'% on entry)'}
    }
   }catch{}
  }
  if(answer)return answer
 }
 if(best.type!=='move'||!faster||!ko||first)return best
 const targets=[]
 for(const p of x.bench||[]){
  if(!p.hp||p.status==='fnt'||!lookup(p.name)||p.name===f.name)continue
  const count=h.pairs?.[id(me.name)+'/'+id(p.name)]||0
  if(!count)continue
  try{targets.push({p,count,q:analyze({...x,foe:{...p,boosts:{}}})})}catch{}
 }
 if(!targets.length)return best
 const t=targets.sort((a,b)=>b.count-a.count)[0]
 const score=i=>Math.min(f.hp,mid(a.attacks[i][1]))*.6+Math.min(t.p.hp,mid(t.q.attacks[i][1]))*.4
 for(const o of opts.filter(o=>o.type==='move')){
  if(mid(a.attacks[o.pos]?.[1])>=f.hp*.9&&score(o.pos)>score(best.pos)+6)
    best={...o,label:me.moves[o.pos],why:'Also covers a repeat switch to '+t.p.name}
 }
 return best
}
module.exports={plan,effective}

