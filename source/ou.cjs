// OU in the panel: Smogon sets and usage stats arrive, Team Preview picks a lead, and a turn is played,
// once by the calculator and once by the built-in search running the real poke-engine WebAssembly.
const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom')
const wait=()=>new Promise(r=>setTimeout(r,60)),path=require('path')
let E
const answer=(w,a)=>w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'movemaster.result',token:a.token,result:{results:a.packet.states.map(x=>JSON.parse(E.search(x,a.packet.ms,0))),ms:a.packet.ms}},origin:'https://play.pokemonshowdown.com',source:w}))
async function run(fp){
 const sim=new JSDOM('<div></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true})
 const w=sim.window,doc=w.document
 let tick,t=0,clicked=[],asks=[],setAsks=[]
 w.setInterval=fn=>tick=fn;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=()=>[1]
 w.HTMLCanvasElement.prototype.getContext=()=>null
 w.localStorage.setItem('movemaster.settings.v1',JSON.stringify({format:'gen9ou',lead:'auto',search:fp,searchMs:fp?1000:300}))
 w.app={user:{get:()=>'testbot'},rooms:{},sent:[],send(c){this.sent.push(c)},sendTeam(t,cb){this.team=t;cb()}}
 w.Storage={teams:[{name:'Stall',format:'gen9ou',team:'Blissey||heavydutyboots|naturalcure|seismictoss,softboiled|||||||]Kingambit||blackglasses|supremeoverlord|kowtowcleave|||||||'},{name:'Offense',format:'gen9ou',team:'Great Tusk,Kingambit,Gholdengo'},{name:'UU team',format:'gen9uu',team:'Blissey'}]}
 w.addEventListener('message',e=>{if(e.data?.kind==='movemaster.ask')asks.push(e.data);if(e.data?.kind==='movemaster.sets')setAsks.push(e.data)})
 w.eval(fs.readFileSync('../extension/scout.js','utf8'))
 const $=q=>doc.getElementById('movemaster').shadowRoot.querySelector(q)
 await wait()
 assert.equal(setAsks.length,1);assert.equal(setAsks[0].format,'gen9ou')
 const sets={'Great Tusk':{'Spinner':{moves:['Rapid Spin','Headlong Rush','Ice Spinner','Knock Off'],ability:'Protosynthesis',item:'Booster Energy',nature:'Jolly',evs:{hp:252,atk:4,spe:252}}},Gholdengo:{'Nasty Plot':{moves:['Nasty Plot','Make It Rain','Shadow Ball','Recover'],ability:'Good as Gold',item:'Leftovers',nature:'Timid',evs:{hp:252,spa:4,spe:252}}}}
 w.dispatchEvent(new w.MessageEvent('message',{data:{kind:'movemaster.setsResult',token:setAsks[0].token,result:{sets,usage:{'Great Tusk':{moves:{'Headlong Rush':.9,'Rapid Spin':.9,'Ice Spinner':.6,'Knock Off':.6},items:{'Booster Energy':.7,Leftovers:.3},abilities:{Protosynthesis:1},spreads:{'Jolly:0/252/0/0/4/252':1},teraTypes:{Steel:1}},Gholdengo:{moves:{'Make It Rain':.9,'Shadow Ball':.9,'Nasty Plot':.7,Recover:.6,Trick:.3},items:{'Choice Scarf':.4,'Air Balloon':.6},abilities:{'Good as Gold':1},spreads:{'Timid:0/0/0/252/4/252':1},teraTypes:{Fairy:1}}}}},origin:'https://play.pokemonshowdown.com',source:w}))
 await wait()
 assert.match($('#dexCount').textContent,/2 forms/)
 // The team picker lists this tier's Teambuilder teams with their Pokémon, and a tap picks one
 $('nav [data-tab=bot]').click()
 const cards=[...$('#teams').querySelectorAll('.teamcard')]
 assert.deepEqual(cards.map(c=>c.querySelector('.tn').textContent),['Stall','Offense'],'only OU teams')
 assert(cards[0].classList.contains('on'),'first team is used until one is picked')
 assert.equal(cards[1].querySelectorAll('.tm > *').length,3,'each team shows its Pokémon')
 cards[1].click();await wait()
 assert.equal(JSON.parse(w.localStorage.getItem('movemaster.settings.v1')).teams.gen9ou,'Offense')
 assert($('#teams').querySelector('[data-team="1"]').classList.contains('on'))
 cards[0].ownerDocument;$('#teams').querySelector('[data-team="0"]').click();await wait()
 $('nav [data-tab=battle]').click()
 // The ready check names what is missing, and automated play won't start until it's fixed
 $('nav [data-tab=bot]').click();tick()
 const rows=()=>[...$('#ready').querySelectorAll('.rd')].map(r=>r.className.split(' ')[1]+':'+r.querySelector('span').textContent)
 assert(rows().includes('bad:Bot account confirmed'));assert(rows().includes('ok:OU team'));assert(rows().includes('ok:Logged in to Showdown'))
 const rid='battle-gen9ou-5',el=doc.createElement('div');el.id='room-'+rid
 el.innerHTML='<button name="chooseTeamPreview" value="0">Blissey</button><button name="chooseTeamPreview" value="1">Kingambit</button>'
 el.onclick=e=>clicked.push(e.target.textContent);doc.body.append(el)
 const team=[{ident:'p1: Blissey',details:'Blissey, F',condition:'714/714',hp:714,maxhp:714,moves:['seismictoss','softboiled'],item:'heavydutyboots',ability:'naturalcure',stats:{atk:50,def:30,spa:186,spd:405,spe:146}},
  {ident:'p1: Kingambit',details:'Kingambit, M',condition:'341/341',hp:341,maxhp:341,moves:['kowtowcleave','suckerpunch','ironhead','swordsdance'],item:'blackglasses',ability:'supremeoverlord',stats:{atk:405,def:276,spa:156,spd:206,spe:136}}]
 const previewLog=['|player|p1|testbot|1|','|player|p2|rival|2|','|gen|9','|tier|[Gen 9] OU','|clearpoke','|poke|p1|Blissey, F|','|poke|p1|Kingambit, M|','|poke|p2|Great Tusk|','|poke|p2|Gholdengo|','|teampreview','|c|rival|hi there']
 const room=w.app.rooms[rid]={request:{teamPreview:true,side:{id:'p1',pokemon:team},rqid:1},battle:{turn:0,stepQueue:previewLog,farSide:{pokemon:[{speciesForme:'Great Tusk',hp:0,maxhp:1000,fainted:false,status:'',moveTrack:[],volatiles:{}},{speciesForme:'Gholdengo',hp:0,maxhp:1000,fainted:false,status:'',moveTrack:[],volatiles:{}}],active:[null]},nearSide:{active:[]}}}
 $('#auto').click();assert.equal($('#auto').checked,false);assert.match($('#info').textContent,/Confirm the registered bot/)
 $('#name').value='testbot';$('#ok').click();tick()
 assert(rows().includes('ok:Bot account confirmed'))
 $('nav [data-tab=battle]').click()
 $('#auto').click()
 tick();await wait()
 if(fp){
  asks.splice(0,asks.length-1) // confirming the account and starting automation each start a fresh read
  assert.equal(asks.length,1,'Team Preview goes to the search');const a=asks[0]
  assert.equal(a.engine,'search');assert.equal(a.packet.ms,1000);assert(a.packet.states.length>=2)
  assert(a.packet.states.every(x=>x.endsWith('/true')&&/GHOLDENGO,100,STEEL,GHOST/.test(x)&&/GOODASGOLD/.test(x)),'preview state with usage-based foe sets')
  t+=1000;tick();assert.equal(clicked.length,0,'waits for the search')
  answer(w,a);await wait();tick()
  console.log('preview',$('#rec').textContent,clicked)
  assert.match($('#rec').textContent,/Search lead/);assert.equal(clicked.length,1)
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
 if(fp)room.battle.kickingInactive=8 // 8 seconds left on the turn timer
 tick();await wait()
 if(fp){
  assert.equal(asks.length,2);assert.equal(asks[1].packet.ms,800,'search time capped by the timer');const a=asks[1];assert.equal(a.engine,'search')
  assert(a.packet.states.every(x=>/^KINGAMBIT,100,DARK,STEEL/.test(x)&&x.endsWith('/false')),'turn state with Kingambit active')
  answer(w,a);await wait();t+=1000;tick();tick()
  console.log($('#rec').textContent,'|',$('#engine').textContent,clicked)
  assert.match($('#rec').textContent,/Search pick/);assert.match($('#rec').textContent,/Top choice of the search \([\d,]+ simulations\)/)
  assert.equal(clicked.length,2,'the search picked a move and it was played')
  assert(['Kowtow Cleave','Sucker Punch','Iron Head','Swords Dance'].includes(clicked[1]))
 }else{
  t+=1000;tick();tick()
  console.log($('#rec').textContent,'|',$('#engine').textContent,clicked)
  assert.equal(asks.length,0,'no engine in OU when the search is off')
  assert.match($('#rec').textContent,/Calculator pick · OU/)
  assert.equal(clicked.length,2,'a move was played')
 }
 assert.match($('#live').textContent,/Gholdengo/)
 // The game ends in a win: the record for OU counts it
 room.battle.stepQueue.push('|win|testbot');room.battle.ended=true;t+=5000;tick()
 $('nav [data-tab=bot]').click()
 assert.equal($('#stWon').textContent,'1');assert.equal($('#stLost').textContent,'0');assert.equal($('#stRate').textContent,'100%')
 assert.match($('#stRateLabel').textContent,/OU/)
 w.close()
}
;(async()=>{E=await import(require('url').pathToFileURL(path.join(__dirname,'../extension/search/movemaster_engine.js')).href);E.initSync({module:fs.readFileSync(path.join(__dirname,'../extension/search/movemaster_engine_bg.wasm'))});await run(false);await run(true);console.log('OU panel tests passed')})().catch(e=>{console.error(e);process.exit(1)})
