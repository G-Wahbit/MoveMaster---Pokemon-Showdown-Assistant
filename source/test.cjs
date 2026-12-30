const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom'),{db,analyze,filter}=require('./core')
assert.equal(Object.keys(db).length,509)
assert.equal(filter({name:'Hitmonlee',moves:['Swords Dance']})[0].role,'Setup Sweeper')
assert.equal(filter({name:'Hitmonlee',moves:['High Jump Kick']}).length,1)
assert.equal(filter({name:'Hitmonlee',moves:['Knock Off']}).length,2)
assert.equal(filter({name:'Hitmonlee',moves:['Earth Power']}).length,0)
const me={name:'Kyogre',level:71,hp:100,moves:['Water Spout','Thunder','Origin Pulse','Ice Beam'],item:'Choice Scarf',ability:'Drizzle',tera:'Water'}
const start=performance.now()
let n=0,fail=[]
for(const [name,d] of Object.entries(db)){
 const x=analyze({me,foe:{name,hp:100,moves:[]},ours:{},theirs:{},weather:'Rain'})
 n+=x.roles.length
 if(!x.speeds.length||x.attacks.some(([m,v])=>v==='—'))fail.push(name)
}
console.log(n,fail,'ms',performance.now()-start)
assert.equal(n,874)
const sim=new JSDOM('<div id="room-"><button name="format" value="gen9randombattle">Random Battle</button><button name="search">Battle!</button></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true})
const w=sim.window, doc=w.document
let tick,t=0,queued=0,clicked=[]
w.setInterval=fn=>tick=fn
w.Date.now=()=>t
w.HTMLElement.prototype.getClientRects=()=>[1]
w.app={user:{get:()=> 'testbot'},rooms:{}}
doc.querySelector('[name=search]').onclick=()=>queued++
w.eval(fs.readFileSync('../extension/scout.js','utf8'))
const $=q=>doc.getElementById('movemaster').shadowRoot.querySelector(q)
$('#auto').click();assert(!$('#auto').checked)
$('#ok').click();$('#name').value='wrong';$('#auto').click();assert.equal(queued,0)
$('#name').value='testbot';$('#limit').value='1';$('#auto').click();tick();tick();assert.equal(queued,1)
const el=doc.createElement('div'),rid='battle-gen9randombattle-123'
el.id='room-'+rid
el.innerHTML='<button name="chooseMove" value="1">Water Spout</button><button name="chooseMove" value="2">Thunder</button><button name="chooseSwitch" value="1">Venusaur</button>'
el.onclick=e=>clicked.push(e.target.textContent)
doc.body.append(el)
const team=[{details:'Kyogre, L71',active:true,hp:259,maxhp:259,item:'choicescarf',ability:'drizzle',moves:['waterspout','thunder']},{details:'Venusaur, L84',hp:272,maxhp:272,moves:['energyball'],ability:'overgrow',item:'leftovers'}]
const room=w.app.rooms[rid]={request:{side:{pokemon:team},rqid:1},battle:{turn:3,weather:'raindance',nearSide:{active:[{speciesForme:'Kyogre',level:71,hp:259,maxhp:259,terastallized:'Water'}]},farSide:{active:[{speciesForme:'Rampardos',level:90,hp:90,maxhp:100,moveTrack:[['Earthquake',1]]}]}}}
tick();t+=1100;tick();tick();console.log($('#live').textContent.slice(0,250),$('#info').textContent,clicked)
assert.deepEqual(clicked,['Water Spout'])
room.request.rqid++;room.battle.turn++;room.request.forceSwitch=[true];el.querySelectorAll('button[name=chooseMove]').forEach(b=>b.remove());room.battle.nearSide.active=[null];team[0].hp=0;tick();t+=1300;tick();tick()
assert.deepEqual(clicked,['Water Spout','Venusaur'])
room.battle.ended=true;tick();assert(!$('#auto').checked)
$('#find').value='hitmonlee';$('#find').dispatchEvent(new w.Event('input'));assert($('#results').textContent.includes('White Herb'))
console.log('PASS')
w.close()

