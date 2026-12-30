// OU in the panel: Smogon sets arrive, Team Preview picks a lead, the calculator plays the turn.
const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom')
const wait=()=>new Promise(r=>setTimeout(r,60))
;(async()=>{
 const sim=new JSDOM('<div></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true})
 const w=sim.window,doc=w.document
 let tick,t=0,clicked=[],asks=[],setAsks=[]
 w.setInterval=fn=>tick=fn;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=()=>[1]
 w.HTMLCanvasElement.prototype.getContext=()=>null
 w.localStorage.setItem('movemaster.settings.v1',JSON.stringify({format:'gen9ou',lead:'auto'}))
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
 const room=w.app.rooms[rid]={request:{teamPreview:true,side:{id:'p1',pokemon:team},rqid:1},battle:{turn:0,farSide:{pokemon:[{speciesForme:'Great Tusk'},{speciesForme:'Gholdengo'}],active:[]},nearSide:{active:[]}}}
 $('#name').value='testbot';$('#ok').click();$('#auto').click()
 tick();t+=1000;tick()
 console.log($('#rec').textContent,clicked)
 assert.match($('#live').textContent,/Team Preview/)
 assert.equal(clicked.length,1,'one lead chosen')
 // Turn 1: the calculator plays, Gladion is not asked
 el.innerHTML='<button name="chooseMove" value="1">Kowtow Cleave</button><button name="chooseMove" value="2">Sucker Punch</button><button name="chooseMove" value="3">Iron Head</button><button name="chooseMove" value="4">Swords Dance</button>'
 team[1].active=true;team[0].active=false;[team[0],team[1]]=[team[1],team[0]]
 room.request={side:{id:'p1',pokemon:team},rqid:2,active:[{moves:[{move:'Kowtow Cleave',id:'kowtowcleave'},{move:'Sucker Punch',id:'suckerpunch'},{move:'Iron Head',id:'ironhead'},{move:'Swords Dance',id:'swordsdance'}]}]}
 room.battle={turn:1,stepQueue:['|switch|p1a: Kingambit|Kingambit, M|341/341','|switch|p2a: Gholdengo|Gholdengo|100/100','|turn|1'],nearSide:{active:[{speciesForme:'Kingambit',level:100,hp:341,maxhp:341}]},farSide:{active:[{speciesForme:'Gholdengo',level:100,hp:100,maxhp:100,moveTrack:[]}],pokemon:[{speciesForme:'Great Tusk'},{speciesForme:'Gholdengo',hp:100,maxhp:100}]}}
 tick();t+=1000;tick();tick()
 console.log($('#rec').textContent,'|',$('#engine').textContent,clicked)
 assert.equal(asks.length,0,'Gladion is not used in OU')
 assert.match($('#rec').textContent,/Calculator pick · OU/)
 assert.equal(clicked.length,2,'a move was played')
 assert.match($('#live').textContent,/Gholdengo/)
 console.log('OU panel tests passed')
 w.close()
})().catch(e=>{console.error(e);process.exit(1)})
