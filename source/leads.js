// Picks a lead at Team Preview (OU, UU, RU) by how each of your Pokémon matches up with their six.
const {analyze}=require('./core')
const mid=d=>{const v=String(d||'').match(/\d+/g);return v?(+v[0]+Number(v[1]||v[0]))/2:0}

function rankLeads(x,foes){
 const out=[]
 for(const [i,p] of (x.side||[]).entries()){
  if(!p?.name||!p.hp)continue
  let total=0,n=0,faster=0
  for(const f of foes){
   try{
    const a=analyze({...x,me:{...p,boosts:{}},foe:{name:f,hp:100,moves:[],boosts:{}},ours:{},theirs:{},field:[]})
    const hit=Math.max(0,...a.attacks.map(([,d])=>mid(d)))
    const take=Math.max(0,...a.incoming.map(([,d])=>mid(d)))
    if(a.mine>Math.max(...a.speeds))faster++
    total+=Math.min(100,hit)-Math.min(100,take)*.8;n++
   }catch{}
  }
  if(n)out.push({pos:i,name:p.name,score:total/n+faster*4/n,why:'Best average matchup into their team ('+Math.round(total/n)+')'})
 }
 return out.sort((a,b)=>b.score-a.score)
}
module.exports={rankLeads}
