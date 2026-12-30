// OU in the panel: Smogon sets arrive, Team Preview picks a lead, the calculator plays the turn.
const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom')
const wait=()=>new Promise(r=>setTimeout(r,60))
async function run(fp){
 const sim=new JSDOM('<div></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true})
 const w=sim.window,doc=w.document
 let tick,t=0,clicked=[],asks=[],setAsks=[]
 w.setInterval=fn=>tick=fn;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=()=>[1]
 w.HTMLCanvasElement.prototype.getContext=()=>null
 w.localStorage.setItem('movemaster.settings.v1',JSON.stringify({format:'gen9ou',lead:'auto',foulplay:fp,fpThink:1000}))
 w.app={user:{get:()=>'testbot'},rooms:{}}
 w.addEventListener('message',e=>{if(e.data?.kind==='movemaster.ask')asks.push(e.data);if(e.data?.kind==='movemaster.sets')setAsks.push(e.data)})
 w.eval(fs.readFileSync('../extension/scout.js','utf8'))
 const $=q=>doc.getElementById('movemaster').shadowRoot.querySelector(q)
 await wait()
 assert.equal(setAsks.length,1);assert.equal(setAsks[0].format,'gen9ou')
 const sets={'Great Tusk':{'Spinner':{moves:['Rapid Spin','Headlong Rush','Ice Spinner','Knock Off'],ability:'Protosynthesis',item:'Booster Energy',nature:'Jolly',evs:{hp:252,atk:4,spe:252}}},Gholdengo:{'Nasty Plot':{moves:['Nasty Plot','Make It Rain','Shadow Ball','Recover'],ability:'Good as Gold',item:'Leftovers',nature:'Timid',evs:{hp:252,spa:4,spe:252}}}}
 w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'movemaster.setsResult',token:setAsks[0].token,result:{sets}},origin:'https://play.pokemonshowdown.com',source:w}))
 await wait()
 assert.match($('#dexCount').textContent,/2 forms/)
 const rid='battle-gen9ou-5',el=doc.createElement('div');el.id='room-'+rid
 el.innerHTML='<button name="chooseTeamPreview" value="0">Blissey</button><button name="chooseTeamPreview" value="1">Kingambit</button>'
 el.onclick=e=>clicked.push(e.target.textContent);doc.body.append(el)
 const team=[{ident:'p1: Blissey',details:'Blissey, F',condition:'714/714',hp:714,maxhp:714,moves:['seismictoss','softboiled'],item:'heavydutyboots',ability:'naturalcure',stats:{atk:50,def:30,spa:186,spd:405,spe:146}},
  {ident:'p1: Kingambit',details:'Kingambit, M',condition:'341/341',hp:341,maxhp:341,moves:['kowtowcleave','suckerpunch','ironhead','swordsdance'],item:'blackglasses',ability:'supremeoverlord',stats:{atk:405,def:276,spa:156,spd:206,spe:136}}]
 const previewLog=['|player|p1|testbot|1|','|player|p2|rival|2|','|gen|9','|tier|[Gen 9] OU','|clearpoke','|poke|p1|Blissey, F|','|poke|p1|Kingambit, M|','|poke|p2|Great Tusk|','|poke|p2|Gholdengo|','|teampreview','|c|rival|hi there']
 const room=w.app.rooms[rid]={request:{teamPreview:true,side:{id:'p1',pokemon:team},rqid:1},battle:{turn:0,stepQueue:previewLog,farSide:{pokemon:[{speciesForme:'Great Tusk'},{speciesForme:'Gholdengo'}],active:[]},nearSide:{active:[]}}}
 $('#name').value='testbot';$('#ok').click();$('#auto').click()
 tick();await wait()
 if(fp){
  assert.equal(asks.length,1,'Team Preview goes to Foul Play');const a=asks[0]
  assert.equal(a.engine,'foulplay');assert.equal(a.packet.format,'gen9ou');assert.equal(a.packet.budget_ms,1000);assert(a.packet.request.teamPreview)
  assert(a.packet.lines.includes('|poke|p2|Gholdengo|'));assert(!a.packet.lines.some(l=>l.startsWith('|c|')),'chat stays out')
  t+=1000;tick();assert.equal(clicked.length,0,'waits for Foul Play')
  w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'movemaster.result',token:a.token,result:{policy:'visits',preview:true,ms:900,choices:[{type:'switch',pos:1,tera:false,score:.7},{type:'switch',pos:0,tera:false,score:.3}]}},origin:'https://play.pokemonshowdown.com',source:w}))
  await wait();tick()
  assert.match($('#rec').textContent,/Foul Play lead.*Kingambit/);assert.deepEqual(clicked,['Kingambit'])
 }else{
  t+=1000;tick()
  assert.equal(asks.length,0)
  assert.equal(clicked.length,1,'one lead chosen')
 }
 console.log($('#rec').textContent,clicked)
 assert.match($('#live').textContent,/Team Preview/)
 // Turn 1: the calculator plays, Gladion is not asked
 el.innerHTML='<button name="chooseMove" value="1">Kowtow Cleave</button><button name="chooseMove" value="2">Sucker Punch</button><button name="chooseMove" value="3">Iron Head</button><button name="chooseMove" value="4">Swords Dance</button>'
 team[1].active=true;team[0].active=false;[team[0],team[1]]=[team[1],team[0]]
 room.request={side:{id:'p1',pokemon:team},rqid:2,active:[{moves:[{move:'Kowtow Cleave',id:'kowtowcleave'},{move:'Sucker Punch',id:'suckerpunch'},{move:'Iron Head',id:'ironhead'},{move:'Swords Dance',id:'swordsdance'}]}]}
 room.battle={turn:1,stepQueue:['|switch|p1a: Kingambit|Kingambit, M|341/341','|switch|p2a: Gholdengo|Gholdengo|100/100','|turn|1'],nearSide:{active:[{speciesForme:'Kingambit',level:100,hp:341,maxhp:341}]},farSide:{active:[{speciesForme:'Gholdengo',level:100,hp:100,maxhp:100,moveTrack:[]}],pokemon:[{speciesForme:'Great Tusk'},{speciesForme:'Gholdengo',hp:100,maxhp:100}]}}
 tick();await wait()
 if(fp){
  assert.equal(asks.length,2);const a=asks[1];assert.equal(a.engine,'foulplay');assert.equal(a.packet.room,rid)
  w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'movemaster.result',token:a.token,result:{policy:'visits',ms:1400,iterations:52000,choices:[{type:'move',pos:2,tera:false,score:.6},{type:'move',pos:0,tera:false,score:.3},{type:'move',pos:0,tera:true,score:.1}]}},origin:'https://play.pokemonshowdown.com',source:w}))
  await wait();t+=1000;tick();tick()
  console.log($('#rec').textContent,'|',$('#engine').textContent,clicked)
  assert.match($('#rec').textContent,/Foul Play pick.*Iron Head/);assert.match($('#rec').textContent,/60\.0%/);assert.match($('#rec').textContent,/52,000 simulations/)
  assert.match($('#gl').textContent,/1\.4 s/)
  assert.deepEqual(clicked.slice(-1),['Iron Head'])
 }else{
  t+=1000;tick();tick()
  console.log($('#rec').textContent,'|',$('#engine').textContent,clicked)
  assert.equal(asks.length,0,'no engine in OU when Foul Play is off')
  assert.match($('#rec').textContent,/Calculator pick · OU/)
  assert.equal(clicked.length,2,'a move was played')
 }
 assert.match($('#live').textContent,/Gholdengo/)
 w.close()
}
;(async()=>{await run(false);await run(true);console.log('OU panel tests passed')})().catch(e=>{console.error(e);process.exit(1)})
