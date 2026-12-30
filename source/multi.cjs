const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom')
function simulate(limit,width,count){
 const sim=new JSDOM('<div id="room-"><button name="format" value="gen9randombattle"></button><button name="search">Battle!</button></div>',{url:'https://play.pokemonshowdown.com/',runScripts:'outside-only'})
 const w=sim.window,doc=w.document
 let tick,t=0,queued=0,clicked=[],focus='',peak=0
 w.setInterval=f=>tick=f;w.Date.now=()=>t
 w.HTMLElement.prototype.getClientRects=function(){const id=this.closest('[id^=room-battle]')?.id.slice(5);return !id||id===focus?[1]:[]}
 const rooms={}
 w.app={user:{get:()=> 'testbot'},rooms,focusRoom:id=>{focus=id},leaveRoom:id=>{assert(rooms[id].battle.ended);doc.getElementById('room-'+id).remove();delete rooms[id]}}
 doc.querySelector('[name=search]').onclick=()=>queued++
 w.eval(fs.readFileSync('../extension/scout.js','utf8'))
 const $=q=>doc.getElementById('movemaster').shadowRoot.querySelector(q)
 $('#name').value='testbot';$('#ok').click()
 $('#limit').value='-1';$('#auto').click();assert.equal(queued,0)
 $('#limit').value=limit;$('#width').value=width;$('#auto').click()
 let created=0,cycles=0
 while($('#auto').checked&&cycles++<180){
  if(queued>created&&created<count){
   const rid='battle-gen9randombattle-'+(++created)
   const el=doc.createElement('div');el.id='room-'+rid
   el.innerHTML='<button name="chooseMove" value="1">Water Spout</button>'
   el.onclick=()=>{assert.equal(rid,focus);clicked.push(rid+'-'+rooms[rid].request.rqid);rooms[rid].choice={waiting:true};rooms[rid].at=t}
   doc.body.append(el)
   rooms[rid]={request:{rqid:1,side:{pokemon:[{details:'Kyogre, L71',active:true,hp:259,maxhp:259,item:'choicescarf',ability:'drizzle',moves:['waterspout']}]}},battle:{turn:1,nearSide:{active:[{speciesForme:'Kyogre',level:71,hp:259,maxhp:259}]},farSide:{active:[{speciesForme:'Rampardos',level:90,hp:90,maxhp:100,moveTrack:[]}]}}}
  }
  peak=Math.max(peak,Object.values(rooms).filter(r=>!r.battle.ended).length)
  for(const r of Object.values(rooms))if(r.choice?.waiting&&t-r.at>=2500){
   if(r.request.rqid===2)r.battle.ended=true
   else{r.request={...r.request,rqid:2};r.battle.turn++;r.choice=null}
  }
  t+=250;tick()
  if(!limit&&clicked.length===2*count){w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));const n=queued;for(let i=0;i<10;i++){t+=2000;tick()}assert.equal(queued,n)}
 }
 console.log({limit,width,peak,queued,played:clicked.length,info:$('#info').textContent})
 assert(!$('#auto').checked);assert.equal(peak,Math.min(+width,count));assert.equal(new Set(clicked).size,count*2);assert.equal(clicked.length,count*2)
 if(limit)assert.equal(queued,count)
 w.close()
}
simulate('5','2',5)
simulate('2','4',2)
simulate('','1',4)
simulate('6','3',6)
