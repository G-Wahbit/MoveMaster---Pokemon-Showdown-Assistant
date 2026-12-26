const assert=require('node:assert/strict')
const {analyze}=require('./core'),{select}=require('./link')
const poke=(name,moves=[],hp=100)=>({name,moves,hp,boosts:{}})
const base={me:{...poke('Garchomp'),item:'Choice Scarf'},foe:{...poke('Heatran',[],10),item:'Assault Vest'},side:[],ours:{},theirs:{},field:[],remaining:4,bench:[]}
function run(names,mods={},actions=names.map((n,pos)=>({type:'move',pos,score:2-pos}))){
 const x={...base,...mods};x.me={...x.me,moves:names}
 const a=analyze(x)
 const result=select({choices:actions,ms:5},actions,x.me,x.side,true,x,a)
 assert(!result.why.includes('unavailable'))
 return result.label
}
assert.equal(run(['Stealth Rock','Earthquake'],{theirs:{stealthrock:1}}),'Earthquake')
assert.equal(run(['Spikes','Earthquake'],{theirs:{spikes:2}}),'Spikes')
assert.equal(run(['Sleep Talk','Earthquake']),'Earthquake')
assert.equal(run(['Rest','Earthquake']),'Earthquake')
assert.equal(run(['Swords Dance','Earthquake'],{me:{...base.me,boosts:{atk:6}}}),'Earthquake')
assert.equal(run(['Swords Dance','Earthquake'],{remaining:1}),'Earthquake')
assert.equal(run(['Swords Dance','Earthquake'],{remaining:1,field:['trickroom']}),'Swords Dance')
assert.equal(run(['Earthquake','Dragon Claw'],{foe:poke('Zapdos')}),'Dragon Claw')
const bench=[poke('Zapdos')],history={pairs:{'garchomp/zapdos':1}}
assert.equal(run(['Earthquake','Dragon Claw'],{bench,history}),'Dragon Claw')
assert.equal(run(['Earthquake','Dragon Claw'],{bench}),'Earthquake')
const forced={forced:true,ours:{stealthrock:1},side:[poke('Charizard',[],23),poke('Blissey')]}
const sw=[0,1].map(pos=>({pos,type:'switch',score:2-pos}))
assert.equal(run([],forced,sw),'Blissey')
forced.side[0].item='Heavy-Duty Boots'
assert.equal(run([],forced,sw),'Charizard')
assert.equal(run(['Sleep Talk']),'Sleep Talk')
console.log('13 tactical tests passed')
