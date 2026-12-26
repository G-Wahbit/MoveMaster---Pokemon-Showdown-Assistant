const {analyze,id}=require('./core')
const {Generations}=require('@smogon/calc')
const dex=Generations.get(9)
const range=s=>s?.match(/^(\d+)\D+(\d+)%/)?.slice(1).map(Number)||[0,0]
const mean=s=>range(s).reduce((a,b)=>a+b,0)/2
function plan(x,a,options,allowSwitch){
 const m=x.me,f=x.foe
 const reverse=x.field.includes('trickroom')
 const fast=reverse?a.mine<Math.min(...a.speeds):a.mine>Math.max(...a.speeds)
 const hits=a.incoming.map(([n,d])=>mean(d)*(f.moves.includes(n)?1:0.8)),risk=Math.max(0,...hits)
 const candidates=[]
 for(const o of options.filter(v=>v.type==='move')){
  const n=m.moves[o.pos],move=dex.moves.get(id(n)),d=a.attacks[o.pos]?.[1]
  if(!move||!d)continue
  const key=id(n),min=range(d)[0],avg=mean(d),first=move.priority>0||fast
  const acc=typeof move.accuracy==='number'?move.accuracy/100:1
  let score=Math.min(avg,f.hp)*acc,why=d+' estimated damage'
  if(min>=f.hp&&min>0){score=120*acc+(first?30:0);why='KO range if it hits'}
  else if(avg>=f.hp&&avg>0)score+=32*acc
  if(move.priority>0&&risk>=m.hp&&!fast&&avg>0)score+=18
  if(key==='fakeout'||key==='firstimpression'||key==='lastresort')score=-5
  if(move.type==='Electric'&&f.ability==='Volt Absorb')score=-5
  if(['recover','roost','slackoff','softboiled','shoreup','synthesis','moonlight','morningsun'].includes(key)&&m.hp<47&&risk<42&&(first||risk<m.hp)){score=53;why='Recover before the next hit'}
  if(['swordsdance','nastyplot','dragondance','quiverdance','calmmind','shellsmash','bulkup'].includes(key)&&Math.max(0,...Object.values(m.boosts))<2&&risk<m.hp*.42){score=48;why='Boost while estimated damage is low'}
  if(['stealthrock','stickyweb','spikes','toxicspikes'].includes(key)&&!x.theirs[key]&&x.turn<8&&risk<m.hp*.75){score=37;why='Set early hazards'}
  if(['rapidspin','defog'].includes(key)&&(x.ours.stealthrock||x.ours.stickyweb||x.ours.spikes)&&(!x.theirs.stealthrock||key==='rapidspin')){score+=34;why='Clear hazards'}
  if(['spore','sleeppowder','thunderwave','willowisp','toxic'].includes(key)&&!f.status){score=24*acc;why='Attempt status'}
  if(['uturn','voltswitch','flipturn'].includes(key)&&avg>0)score+=5
  if(score>0)candidates.push({...o,score,why,label:n})
 }
 const best=candidates.sort((a,b)=>b.score-a.score)[0]
 if(x.forced||!best||(allowSwitch&&(!fast&&risk>=m.hp||best.score<23)&&best.score<110)){
  for(const o of options.filter(v=>v.type==='switch')){
   const p=x.side[o.pos]
   if(!p||!p.hp||p.status==='fnt'||p.name===m.name)continue
   try{
    const q=analyze({...x,me:p})
    const danger=Math.max(0,...q.incoming.map(([n,d])=>mean(d)*(f.moves.includes(n)?1:0.75)))
    const power=Math.max(0,...q.attacks.map(t=>mean(t[1])))
    const faster=reverse?q.mine<Math.min(...q.speeds):q.mine>Math.max(...q.speeds)
    const score=Math.min(power,f.hp)+p.hp*.23+(faster?15:0)-danger*(x.forced?.45:1)
    if(x.forced||!best||danger<risk*.65&&danger<p.hp*.55&&score>best.score+12)
     candidates.push({...o,score,why:'Switch · '+Math.round(power)+'% best hit, ~'+Math.round(danger)+'% threat',label:p.name})
   }catch{}
  }
 }
 const bestOption=candidates.filter(o=>!x.forced||o.type==='switch').sort((a,b)=>b.score-a.score)[0]
 if(bestOption)return bestOption
 const fallback=options.find(v=>v.type==='move'&&m.moves[v.pos])
 if(!x.forced&&fallback)return {...fallback,label:m.moves[fallback.pos],why:'Fallback · no scored option'}
}
module.exports={plan}

