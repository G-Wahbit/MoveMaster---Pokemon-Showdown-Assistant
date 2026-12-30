// Team Preview must not stall when Smogon's data can't be downloaded, or when Illusion makes Showdown ask for the full order.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom')
const wait=()=>new Promise(r=>setTimeout(r,20))
async function run({illusion}){
 const w=new JSDOM('<div></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only',pretendToBeVisual:true}).window,doc=w.document
 let tick,t=1e6,clicked=[],asks=0,sets=0
 w.setInterval=fn=>tick=fn;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=()=>[1];w.HTMLCanvasElement.prototype.getContext=()=>null
 w.localStorage.setItem('movemaster.settings.v1',JSON.stringify({format:'gen9ou'}))
 w.app={user:{get:()=>'testbot'},rooms:{},send(){},sendTeam(_,cb){cb()}}
 w.Storage={teams:[{name:'A',format:'gen9ou',team:'x'}]}
 const reply=(kind,token,result)=>w.dispatchEvent(new w.MessageEvent('message',{data:{kind,token,result},origin:'https://play.pokemonshowdown.com',source:w}))
 w.addEventListener('message',e=>{
  if(e.data?.kind==='movemaster.sets'){sets++;reply('movemaster.setsResult',e.data.token,{error:'Set data unavailable'})}
  if(e.data?.kind==='movemaster.ask'){asks++}
 })
 w.eval(fs.readFileSync(path.join(__dirname,'../extension/scout.js'),'utf8'));await wait()
 const $=q=>doc.getElementById('movemaster').shadowRoot.querySelector(q)
 const rid='battle-gen9ou-7',el=doc.createElement('div');el.id='room-'+rid;doc.body.append(el)
 const mon=(n,a)=>({ident:'p1: '+n,details:n,condition:'300/300',moves:['uturn'],item:'',ability:a,baseAbility:a,stats:{atk:200,def:200,spa:200,spd:200,spe:200}})
 const pokemon=[mon('Great Tusk','protosynthesis'),mon('Kingambit','defiant'),mon(illusion?'Zoroark-Hisui':'Blissey',illusion?'illusion':'naturalcure')]
 const request={teamPreview:true,rqid:1,side:{id:'p1',pokemon}},unseen=n=>({speciesForme:n,hp:0,maxhp:1000,fainted:false,status:'',moveTrack:[],volatiles:{}})
 const room=w.app.rooms[rid]={request,choice:null,battle:{turn:0,stepQueue:[],farSide:{pokemon:[unseen('Ting-Lu'),unseen('Gliscor')],active:[null]},nearSide:{active:[]}}}
 // The buttons as the real client draws them: one click per slot it still needs
 const draw=()=>{const done=room.choice?.done||0;el.innerHTML=room.choice?.waiting?'':pokemon.map((p,i)=>i<done?'<button disabled>x</button>':'<button name="chooseTeamPreview" value="'+i+'">'+p.details+'</button>').join('')}
 el.onclick=e=>{clicked.push(e.target.value);room.choice??={done:0,count:illusion?3:1};if(++room.choice.done>=room.choice.count)room.choice.waiting=true;draw()}
 draw()
 $('#name').value='testbot';$('#ok').click();$('#auto').click()
 for(let i=0;i<120&&!room.choice?.waiting;i++){t+=250;tick();await wait()}
 const took=t-1e6
 assert(room.choice?.waiting,'the team order was sent');assert.equal(clicked.length,illusion?3:1)
 assert(sets<=1,'a failed download is not retried every tick ('+sets+')');assert(asks<=4,'the search is not restarted every tick ('+asks+')')
 assert(took<12000,'chosen in good time ('+took+' ms)')
 // It does try again later
 t+=61000;tick();await wait();assert.equal(sets,2,'the download is retried after a minute')
 w.close();console.log(illusion?'illusion':'plain','ok',took+' ms',{asks,sets})
}
;(async()=>{await run({});await run({illusion:true});console.log('Stall tests passed')})().catch(e=>{console.error(e);process.exit(1)})
