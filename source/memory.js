const {id}=require('./core')
const rooms=new Map()
function remember(rid,x,el){
 let r=rooms.get(rid)
 if(!r||x.turn<r.turn){r={pairs:{},switches:0,chances:0};rooms.set(rid,r)}
 if(rooms.size>20)rooms.delete(rooms.keys().next().value)
 const foe=id(x.foe.name),me=id(x.me.name)
 const stamp=[x.turn,me,foe,x.forced].join('/')
 if(r.stamp!==stamp){
  const lines=[...el.querySelectorAll('.battle-history,.battle-log h2')].slice(-32).map(n=>n.textContent.trim())
  const last=lines.findLastIndex(l=>/^Turn \d+$/i.test(l)&&Number(l.split(' ')[1])<x.turn)
  const recent=lines.slice(last<0?-10:last).join('\n')
  const swapped=r.foe&&foe!==r.foe
  const previous=x.bench.find(p=>id(p.name)===r.foe)
  const prevDead=previous?.hp===0||previous?.status==='fnt'||/The opposing .+ fainted!/i.test(recent)
  const pivot=/The opposing .+ used (U-turn|Volt Switch|Flip Turn|Parting Shot|Chilly Reception|Baton Pass|Shed Tail|Teleport)!/i.test(recent)
  const dragged=/was dragged out|Red Card|Eject Button|Eject Pack/i.test(recent)
  const hard=swapped&&!prevDead&&!dragged&&!pivot&&(/ withdrew .+!/i.test(recent)||previous?.hp>0)
  if(r.turn!==x.turn&&r.foe&&!prevDead&&!dragged&&!r.forced)r.chances++
  if(hard&&r.me){
   r.switches++
   const key=r.me+'/'+foe
   r.pairs[key]=(r.pairs[key]||0)+1
  }
  if(swapped){r.lastMove='';r.streak=0}
  if(r.turn!==x.turn&&!swapped){
   const move=[...recent.matchAll(/The opposing .+? used ([^!\n]+)!/g)].at(-1)?.[1]
   if(move&&x.foe.moves.some(m=>id(m)===id(move))){
    r.streak=r.lastMove===move?r.streak+1:1;r.lastMove=move
   }
  }
  r.entry=swapped?(prevDead?'replacement':dragged?'forced':pivot?'pivot':hard?'switch':'unknown'):''
  r.target=swapped?r.me:''
  r.fresh=!r.me||me!==r.me
  Object.assign(r,{stamp,me,foe,turn:x.turn,forced:x.forced})
 }
 return {entry:r.entry,target:r.target,pairs:{...r.pairs},switches:r.switches,chances:r.chances,lastMove:r.lastMove,streak:r.streak,fresh:r.fresh}
}
module.exports={remember}

