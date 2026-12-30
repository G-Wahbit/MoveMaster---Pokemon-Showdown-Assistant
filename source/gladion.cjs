// Gladion integration in the panel: ranked picks, confidence, eval, low-confidence fallback and status.
const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom')
const wait=()=>new Promise(r=>setTimeout(r,60))
async function run(minConfidence,scores){
 const sim=new JSDOM('<div></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true})
 const w=sim.window,doc=w.document
 let tick,t=0,clicked=[],asks=[],healths=0
 w.setInterval=fn=>tick=fn;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=()=>[1]
 w.localStorage.setItem('turnscout.settings.v3',JSON.stringify({minConfidence}))
 w.app={user:{get:()=>'testbot'},rooms:{}}
 w.addEventListener('message',e=>{if(e.data?.kind==='turnscout.ask')asks.push(e.data);if(e.data?.kind==='turnscout.health')healths++})
 w.eval(fs.readFileSync('../extension/scout.js','utf8'))
 const $=q=>doc.getElementById('turnscout').shadowRoot.querySelector(q)
 const rid='battle-gen9randombattle-9'
 const el=doc.createElement('div');el.id='room-'+rid
 el.innerHTML='<button name="chooseMove" value="1">Water Spout</button><button name="chooseMove" value="2">Thunder</button><button name="chooseSwitch" value="2">Venusaur</button>'
 el.onclick=e=>clicked.push(e.target.textContent);doc.body.append(el)
 const team=[{ident:'p1: Kyogre',details:'Kyogre, L71',condition:'259/259',active:true,hp:259,maxhp:259,item:'choicescarf',ability:'drizzle',moves:['waterspout','thunder']},{ident:'p1: Venusaur',details:'Venusaur, L84',condition:'272/272',hp:272,maxhp:272,moves:['energyball'],ability:'overgrow',item:'leftovers'}]
 w.app.rooms[rid]={request:{side:{id:'p1',pokemon:team},rqid:1,active:[{moves:[{move:'Water Spout',id:'waterspout'},{move:'Thunder',id:'thunder'}]}]},battle:{turn:3,weather:'raindance',stepQueue:['|switch|p1a: Kyogre|Kyogre, L71|259/259','|switch|p2a: Rampardos|Rampardos, L90|90/100','|turn|3'],nearSide:{active:[{speciesForme:'Kyogre',level:71,hp:259,maxhp:259}]},farSide:{active:[{speciesForme:'Rampardos',level:90,hp:90,maxhp:100,moveTrack:[]}]}}}
 $('#name').value='testbot';$('#ok').click();$('#auto').click()
 tick();await wait()
 assert.equal(asks.length,1,'one packet goes to Gladion');assert(asks[0].timeout>=600)
 assert.match($('#gl').textContent,/Thinking/)
 assert.match($('#rec').textContent,/Thinking/)
 const choices=[{type:'move',pos:1,tera:false,score:scores[0]},{type:'move',pos:0,tera:false,score:scores[1]},{type:'switch',pos:1,tera:false,score:scores[2]}]
 w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'turnscout.result',token:asks[0].token,result:{choices,ms:31.5,value:0.3}},origin:'https://play.pokemonshowdown.com',source:w}))
 t+=1000;tick();tick()
 const out={rec:$('#rec').textContent,engine:$('#engine').textContent,gl:$('#gl').textContent,clicked,healths}
 w.close();return out
}
(async()=>{
const a=await run(0,[3,1,0])
console.log(a)
assert.match(a.rec,/Gladion pick/);assert.match(a.rec,/Thunder/);assert.match(a.rec,/Eval \+0\.30/);assert.match(a.rec,/84\.4%/)
assert.match(a.rec,/Calculator prefers/);assert.equal(a.engine,'Model online');assert.match(a.gl,/Gladion · 32 ms/)
assert.deepEqual(a.clicked,['Thunder'])
const b=await run(60,[1,0.9,0.8])
console.log(b)
assert.match(b.rec,/Calculator pick · Gladion under 60% sure/);assert.equal(b.engine,'Low confidence · calculator')
assert.deepEqual(b.clicked,['Water Spout'])
assert(a.healths>=1,'health check runs')
console.log('Gladion panel tests passed')
})().catch(e=>{console.error(e);process.exit(1)})
