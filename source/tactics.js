const {analyze,id,lookup}=require('./core')
const {effective}=require('./policy')
const moves=require('./moves.json')
const range=s=>s?.match(/^(\d+)[-\u2013](\d+)%/)?.slice(1).map(Number)
const layers={stealthrock:1,stickyweb:1,spikes:3,toxicspikes:2}
const healing=new Set('recover roost slackoff softboiled shoreup moonlight synthesis morningsun milkdrink healorder rest'.split(' '))
const setup={swordsdance:'atk',nastyplot:'spa',agility:'spe',rockpolish:'spe',irondefense:'def',amnesia:'spd',dragondance:'atk spe',calmmind:'spa spd',bulkup:'atk def',quiverdance:'spa spd spe'}
const conditional=new Set('suckerpunch thunderclap upperhand focuspunch lastresort firstimpression fakeout dreameater solarbeam solarblade fly dig dive phantomforce meteorbeam skyattack skullbash razorwind belch shelltrap poltergeist waterspout eruption dragonenergy flail reversal'.split(' '))
function entryLoss(p,x){
 if(p.ability==='Magic Guard'||p.item==='Heavy-Duty Boots'&&!x.field.includes('magicroom')&&p.ability!=='Klutz')return 0
 const grounded=x.field.includes('gravity')||p.item==='Iron Ball'||(effective('Ground',p)>0&&p.ability!=='Levitate'&&p.item!=='Air Balloon')
 const hp=p.maxhp||100
 const dmg=f=>p.maxhp?Math.max(1,Math.floor(hp*f)):Math.max(0,hp*f-1)
 return ((x.ours.stealthrock?dmg(effective('Rock',p)/8):0)+(grounded&&x.ours.spikes?dmg([0,1/8,1/6,1/4][x.ours.spikes]):0))*100/hp
}
function check(c,x,a){
 const m=x.me,f=x.foe
 if(c.type==='switch'){
  const p=x.side[c.pos]
  if(p&&entryLoss(p,x)>=(p.maxhp?p.curhp*100/p.maxhp:p.hp))return 'would faint on entry'
  return
 }
 const n=id(m.moves[c.pos])
 if(layers[n]&&x.theirs[n]>=layers[n])return 'hazard already at capacity'
 if(layers[n]&&x.remaining===1)return 'no remaining switch-ins'
 if(healing.has(n)&&m.hp===100&&m.full!==false&&(n==='rest'||a?.mine>Math.max(...a.speeds)&&!x.field.includes('trickroom')))return 'already at full HP'
 if(['sleeptalk','snore'].includes(n)&&m.status!=='slp'&&m.ability!=='Comatose')return 'awake'
 if(n==='substitute'&&(m.sub||m.hp<=25))return 'cannot make a substitute'
 if(setup[n]&&setup[n].split(' ').every(k=>(m.boosts?.[k]||0)>=(m.ability==='Contrary'?99:6)))return 'boosts capped'
 if((!c.tera||n!=='terablast')&&range(a?.attacks[c.pos]?.[1])?.[1]===0&&!['futuresight','doomdesire','struggle','terablast','rapidspin'].includes(n)&&!x.field.includes('gravity')&&!f.sub&&
   (x.remaining===1||!x.bench.some(p=>p.hp>0)))return 'no estimated damage'
}
function refine(list,x,a){
 const raw=list[0]
 const ok=list.filter(c=>!check(c,x,a))
 if(!ok.length)return raw
 let pick=ok[0],reason=pick!==raw?check(raw,x,a):''
 const finish=()=>reason?{...pick,why:pick.why+' · '+reason,original:raw.label}:pick
 if(!a||x.forced||!a.roles.length||!a.speeds.length||x.foe.sub||x.me.status==='slp'||x.me.status==='frz')return finish()
 const m=x.me,f=x.foe,h=x.history||{}
 const speed=x.field.includes('trickroom')?a.mine<Math.min(...a.speeds):a.mine>Math.max(...a.speeds)
 const incoming=a.incoming.filter(([n,d])=>range(d)&&range(d)[1]>0)
 const threat=incoming.some(([n,d])=>range(d)[0]>=m.hp&&(f.moves.includes(n)||h.entry==='switch'))
 const priority=Math.max(0,...incoming.map(([n])=>moves[id(n)]?.[1]||0))
 const risky=f.hp===100&&(!f.itemGone&&(!f.item&&a.roles.some(r=>r.items.includes('Focus Sash'))||f.item==='Focus Sash')||f.ability==='Sturdy'||a.roles.some(r=>r.abilities.includes('Sturdy')))||['mimikyu','eiscue'].includes(id(f.name))
 function reliable(c,q=a){
  if(c.type!=='move'||c.tera||risky)return false
  const n=id(m.moves[c.pos]),[,pr,acc]=moves[n]||[]
  if(conditional.has(n)||!(acc===true||acc===100)||m.boosts?.accuracy<0||f.boosts?.evasion>0)return false
  if(pr>0&&(x.terrain==='Psychic'||['Dazzling','Queenly Majesty','Armor Tail'].includes(f.ability)))return false
  return (pr>priority||pr===priority&&speed)&&range(q.attacks[c.pos]?.[1])?.[0]>=f.hp
 }
 const ko=ok.find(c=>reliable(c))
 if(ko&&!reliable(pick)&&!(pick.tera&&!x.used?.[1]&&x.remaining!==1)&&(x.remaining===1||threat&&pick.type==='move'&&!pick.tera&&pick.score-ko.score<2)){
  pick=ko;reason='favoured a faster KO on the lowest estimated roll'
 }
 // Only break close calls when the alternative still covers the active target.
 if(reliable(pick)&&x.remaining!==1){
  const prior=p=>h.pairs?.[id(m.name)+'/'+id(p.name)]||0
  const target=x.bench.filter(p=>p.hp&&prior(p)&&lookup(p.name)).sort((a,b)=>prior(b)-prior(a))[0]
  if(target){
   const q=analyze({...x,foe:{...target,boosts:{}}})
   const hit=c=>Math.min(target.hp,range(q.attacks[c.pos]?.[1])?.[0]||0)
   const choices=ok.filter(c=>reliable(c)&&pick.score-c.score<=1.5)
   const cover=choices.sort((a,b)=>hit(b)-hit(a))[0]
   if(cover&&hit(cover)>hit(pick)+15){pick=cover;reason='also covers a repeat switch to '+target.name}
  }
 }
 return finish()
}
module.exports={refine,check,entryLoss}
