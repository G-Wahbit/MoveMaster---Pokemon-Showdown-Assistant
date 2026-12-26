const {db,lookup,analyze,id}=require('./core')
const {read,fallback}=require('./reader')
const {plan}=require('./policy')
const {remember}=require('./memory')
const {packet,select}=require('./link')
let serial=0
const host=document.createElement('div')
host.id='turnscout'
document.documentElement.append(host)
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>
:host{all:initial;position:fixed;top:164px;right:12px;z-index:9999;font:13px/1.42 system-ui;color:#edf5fa;width:min(344px,94vw);color-scheme:dark}
*{box-sizing:border-box}section{background:#101b25;border:1px solid #405564;border-radius:14px;box-shadow:0 12px 36px #0005;overflow:hidden}
header,.row,label{display:flex;align-items:center;justify-content:space-between;gap:6px}header{padding:10px 14px;background:#192b38;font-size:15px;font-weight:700;cursor:move;touch-action:none}
em{color:#6de2bf;font-style:normal}main{max-height:calc(100vh - 232px);min-height:130px;overflow:auto;padding:12px 14px}button,input{font:inherit;accent-color:#65dfbd;cursor:pointer}button{background:#233b4b;color:inherit;border:1px solid #446173;border-radius:7px;padding:4px 9px}button:hover{background:#325362}input[type=text]{width:100%;padding:7px;color:inherit;border-radius:6px;background:#0b141e;border:1px solid #446173;cursor:text}
small,summary{font-size:12px;color:#aec3cf}summary{cursor:pointer;padding:5px 0}strong{color:#76e8c4}b{font-weight:650}p{margin:5px 0;white-space:pre-line}hr{border:0;border-top:1px solid #2e4351;margin:10px 0}.pick{background:#183c38;padding:9px;border-radius:7px;margin:8px 0}.row{padding:2px 0}.warn{color:#f7c481}label{padding:5px 0}input[type=checkbox]{height:17px;width:17px}#stop{color:#ffa99c}#info{padding:6px 0;font-size:12px}#live{overflow-wrap:anywhere}details p{font-size:12px;color:#c8dce4}button:disabled{opacity:.5}#title{flex:1}:host([mini]){width:180px}:host([mini]) main{display:none}
</style><section><header><span id="title"><em>◈</em> TurnScout 2.1</span><small id="turn">Gen 9</small><button id="min" aria-label="Collapse">−</button></header><main>
<label>Gladion 1.1 · local CPU<input id="neural" type="checkbox" checked></label><label>Allow model Tera<input id="tera" type="checkbox" checked></label><small id="engine">Waiting for a turn</small><div id="modelPick" class="pick" hidden></div><div id="live"></div><hr><div class="row"><b>Bot controls</b><button id="stop">Stop</button></div>
<label>Automated mode<input type="checkbox" id="auto"></label>
<label>Game limit<input id="limit" type="text" inputmode="numeric" style="width:105px" placeholder="Unlimited"></label>
<label>Concurrent games<input id="width" type="number" min="1" step="1" value="1" style="width:105px;padding:5px"></label>
<small>Blank limit runs continuously. Counts active games too. The panel switches rooms to play.</small><p id="progress"></p>
<label>Allow calculator if offline<input type="checkbox" id="backup" checked></label>
 <details><summary>Turn history</summary><button id="export">Save decisions</button><p id="history"></p></details>
 <div id="info"  role="status"></div>
<details id="settings"><summary>Registered bot account</summary><p>Use a Showdown-registered bot only. Request registration with /ht → Something else → I want to register my bot.</p><input type="text" id="name" placeholder="Registered bot username" autocomplete="off"><label>I confirm this bot is registered<input type="checkbox" id="ok"></label></details>
<details><summary>Research · 509 forms</summary><input id="find" type="text" placeholder="Search Pokémon"><div id="results"></div></details>
<details><summary>Controls and assumptions</summary><p>Alt + 1–4 selects a move. Escape stops automation. Drag the header to move this panel. Estimates use neutral natures, 85 EVs, 31 IVs and plausible items. Values are % of maximum HP, before accuracy or critical hits. Speed ignores move priority. Set percentages are original role frequencies. The local model ranks legal actions. The calculator can take over after 2.2 seconds. Disable backup for manual takeover. Save decisions before the next session or page reload. Stop does not undo a submitted turn or cancel a pending search.</p></details></main></section>`
const $=s=>root.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const row=(k,v)=>'<div class="row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'
const details=(roles)=>roles.map(r=>'<details><summary>'+esc(r.role)+' · '+r.pct+'%</summary><p>'+esc(r.detail)+'</p></details>').join('')
const info=t=>{$('#info').textContent=t}
let records=[]
$('#export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='TurnScout-decisions.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function record(rid,x,pick){
 const row={game:rid.split('-').pop(),turn:x.turn,request:x.rq,forced:x.forced,me:status(x.me),foe:status(x.foe),reveals:x.foe.moves,entry:x.history?.entry,engine:$('#engine').textContent,choice:pick.label,reason:pick.why,original:pick.original,ranked:cache.ranked,submitted:false}
 cache.log=row;records.push(row);if(records.length>300)records.shift()
 showHistory()
}
function showHistory(){
 $('#history').textContent=records.slice(-15).reverse().map(r=>'#'+r.game+' T'+r.turn+' '+(r.submitted?'Played':'Suggested')+' '+r.choice+' / '+r.engine+(r.original?' (changed from '+r.original+')':'')).join('\n')
}
const {Session,roomFor,finished}=require('./session')
let last='',lastChoice='',lastSwitch=-20,bound='',cache=null,previousRoom='',session
function lock(v){$('#width').disabled=$('#limit').disabled=v}
function stop(t){
 $('#auto').checked=false;bound='';lock(false);previousRoom='';cache=null
 const old=session;session=null
 if(old){old.cancel();$('#progress').textContent=old.summary()}
 info(t)
}
$('#stop').onclick=()=>stop('Stopped. Already submitted choices remain in Showdown.')
$('#min').onclick=()=>{$('#min').textContent=host.toggleAttribute('mini')?'+':'−'}
$('#find').oninput=e=>{const q=id(e.target.value);$('#results').innerHTML=q?Object.keys(db).filter(n=>id(n).includes(q)).sort((a,b)=>(id(b)===q)-(id(a)===q)).slice(0,8).map(n=>'<p><b>'+esc(n)+' · Lv '+db[n].level+'</b></p>'+details(db[n].sets)).join(''):''}
$('header').onpointerdown=e=>{if(e.target.closest('button'))return;const h=$('header'),r=host.getBoundingClientRect();h.setPointerCapture(e.pointerId);h.onpointermove=v=>{host.style.top=Math.max(0,Math.min(innerHeight-55,r.top+v.clientY-e.clientY))+'px';host.style.right=Math.max(0,Math.min(innerWidth-r.width,innerWidth-r.right-v.clientX+e.clientX))+'px'};h.onlostpointercapture=()=>h.onpointermove=null}
const user=()=>id(window.app?.user?.get?.('userid')||window.app?.user?.get?.('name')||window.PS?.user?.userid||document.querySelector('#userbar .username,.userbar .username')?.textContent||'')
const allowed=()=>$('#ok').checked&&user()&&user()===id($('#name').value)
for(const el of [$('#name'),$('#ok')])el.oninput=()=>stop('Check the registered username before enabling.')
$('#auto').onchange=()=>{
 if(!$('#auto').checked)return stop('Stopped. Check Showdown for pending searches.')
 if(!allowed()){$('#settings').open=true;return stop('Confirm the registered bot username before enabling.')}
 const raw=$('#limit').value.trim(),width=Number($('#width').value)
 if(raw&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)||+raw<1)||!Number.isSafeInteger(width)||width<1)return stop('Enter positive whole numbers or leave Game limit blank.')
 bound=user();lock(true);session=new Session(raw?Number(raw):Infinity,width)
 cache=null;previousRoom='';records=[];showHistory()
 info('Automated mode on. Esc stops the session.')
 refresh()
}
const visible=e=>e&&e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
function choices(el){
 return [...el.querySelectorAll('button[name=chooseMove],button[name=chooseSwitch]')].filter(b=>visible(b)&&!b.disabled&&!b.classList.contains('disabled')&&b.getAttribute('aria-disabled')!=='true'&&b.value!=='').map(b=>{
 const move=b.name==='chooseMove'
 return {type:move?'move':'switch',pos:Number(b.value)-(move?1:0),b}
 }).filter(o=>Number.isInteger(o.pos)&&o.pos>=0&&o.pos<(o.type==='move'?4:6))
}
function current(){
 const candidates=[...document.querySelectorAll('[id^="room-battle-gen9randombattle-"]')].filter(visible)
 return candidates.find(el=>location.pathname==='/'+el.id.slice(5))||(candidates.length===1?candidates[0]:null)
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){stop('Stopped. Check Showdown for any pending search.');return}
 if(!e.isTrusted||!e.altKey||e.ctrlKey||e.metaKey||e.repeat||!['1','2','3','4'].includes(e.key)||e.target.closest?.('textarea,input,[contenteditable=true]')||root.activeElement?.tagName==='INPUT')return
 const el=current(),o=el&&choices(el).find(o=>o.type==='move'&&o.pos===Number(e.key)-1)
 if(o){e.preventDefault();stop('Manual control.');o.b.click()}
},true)
function render(html){if(last!==html){last=html;$('#live').innerHTML=html}}
const status=p=>[p.name,p.hp+'%',p.status,p.tera&&'Tera '+p.tera,...Object.entries(p.boosts||{}).map(([k,v])=>k+(v>0?'+':'')+v)].filter(Boolean).join(' ')
const hazards=c=>Object.entries(c).map(([k,v])=>k+(v>1?' ×'+v:'')).join(', ')||'—'
function tick(){
 const el=current(),auto=$('#auto'),rid=el?.id.slice(5)
 if(bound&&(!allowed()||user()!==bound))return stop('Account changed. Automation stopped.')
 if(session){
  const state=session.update(Date.now(),rid,[...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible))
  $('#progress').textContent=session.summary()+(session.notice?' · '+session.notice:'')
  if(state.stop)return stop(state.stop)
  if(state.changing||el&&!el.isConnected)return
 }
 if(!el){
  $('#turn').textContent='Gen 9'
  render('<b>Random Battle · Singles</b><p>Open a battle or enable automated mode.</p>')
  $('#modelPick').hidden=true;$('#engine').textContent='Waiting for a turn'
  previousRoom='';cache=null
  return
 }
 const room=roomFor(rid),st=session?.live.get(rid)
 if(previousRoom!==rid){previousRoom=rid;lastSwitch=st?.lastSwitch??-20;lastChoice=st?.lastChoice||'';cache=null}
 if(finished(room)){$('#turn').textContent='Finished';return}
 if(st&&room.battlePaused)return
 if(st&&room.battle?.atQueueEnd===false&&!room.battlePaused){room.battle.seekTurn?.(Infinity);return}
 const x=read(room,el)||fallback(el)
 if(x.ended||el.querySelector('button[name=instantReplay],button[name=saveReplay]')&&/won the battle!/.test(el.textContent)){

 $('#turn').textContent='Finished';return
 }

 $('#turn').textContent='Turn '+(x.turn||'—')
 const opts=choices(el)
 if(opts.length&&x.participant&&!x.wait&&x.foe.name&&x.me.name&&x.bench)x.history=remember(rid,x,el)
 const key=[$('#neural').checked,$('#tera').checked].join()+rid+'|'+JSON.stringify(x)+'|'+opts.map(o=>o.type+o.pos)
 if(cache?.key!==key){
 let a,pick,html=''
 if(x.foe.name)html+='<b>'+esc(status(x.foe))+'</b><p><small>Seen · '+esc(x.foe.moves.join(', ')||'No moves yet')+'</small></p>'
 if(x.me.name)html+='<em>'+esc(status(x.me))+'</em><br><small>'+esc([x.me.item,x.me.ability].filter(Boolean).join(' · '))+'</small>'
 if(x.foe.item||x.foe.ability)html+='<p><small>Foe · '+esc([x.foe.item,x.foe.ability].filter(Boolean).join(' · '))+'</small></p>'
 if(x.limited)html+='<p class="warn">Limited log view · automation paused</p>'
 if(x.foe.name&&x.me.name&&lookup(x.foe.name)){
 try{
 a=analyze(x)
 const trick=x.field.includes('trickroom')
 html+=row('Speed · you / foe',a.mine+' / '+a.speeds.join(' or '))+'<small>'+esc([x.weather,x.terrain,...x.field].filter(Boolean).join(' · '))+'</small>'
 if(!x.limited&&x.participant&&opts.length&&!x.wait)pick=plan(x,a,opts,x.turn-lastSwitch>2)
 if(x.history?.entry)html+='<p class="warn">'+esc(x.history.entry==='switch'?'Opponent switched voluntarily. Check coverage and immunities.':'Entry / '+x.history.entry)+'</p>'
 if(pick)html+='<small>Calculator fallback</small><div class="pick"><strong>'+esc(pick.label)+'</strong><br>'+esc(pick.why)+'</div>'
 if(!x.forced)html+=a.attacks.map(([m,d],i)=>row((i+1)+' · '+m,d)).join('')
 html+='<hr><b>Opponent options</b><p><small>'+esc(db[lookup(x.foe.name)].watch)+'</small></p>'
 if(!a.roles.length)html+='<p class="warn">Reveals conflict with the file. Estimates are uncertain.</p>'
 html+=details(a.roles)+a.incoming.map(([m,d])=>row((x.foe.moves.includes(m)?'✓ ':'')+m,d)).join('')
 }catch{html+='<p>Calculation unavailable for this form.</p>'}
 }
 if(!html)html='Waiting for active Pokémon…'
 html+='<hr>'+row('Your side',hazards(x.ours))+row('Their side',hazards(x.theirs))+row('Tera · you / foe',x.used.map(v=>v?'used':'unseen').join(' / '))+'<small>'+esc(x.seen.map(v=>v[0]+' '+v[1]+'%').join(' · '))+'</small>'
 if(x.forced&&!pick&&x.participant){const sw=opts.find(o=>o.type==='switch'&&x.side[o.pos]?.hp>0);if(sw)pick={...sw,label:x.side[sw.pos].name,why:'Required replacement'}}
 cache={key,pick,a,since:Date.now(),token:++serial}
 render(html)
 $('#modelPick').hidden=true
 const pkt=$('#neural').checked&&x.participant&&!x.wait&&opts.length&&packet(room)
 $('#engine').textContent=!$('#neural').checked?'Calculator mode':!opts.length?'Waiting for turn':!pkt?'No protocol data / fallback':'Evaluating locally…'
 if(pkt){
  cache.pending=true
  window.postMessage({kind:'turnscout.ask',token:serial,packet:pkt},location.origin)
 }
 }
 if(cache.pending&&Date.now()-cache.since<=2200)return
 if(cache.pending){cache.pending=false;$('#engine').textContent='Model timeout / fallback'}
 if(cache.result){
  const chk=el.querySelector('input[name=terastallize]')
  cache.ranked=cache.result.choices.map(c=>({action:c.type==='move'?x.me.moves[c.pos]:x.side[c.pos]?.name,type:c.type,tera:c.tera,score:c.score}))
  const neural=select(cache.result,opts,x.me,x.side,$('#tera').checked&&chk&&!chk.disabled,x,cache.a)
  if(neural){
   cache.neural=true;cache.pick=neural;$('#modelPick').hidden=false
   $('#modelPick').textContent=neural.label+' · '+neural.why
   $('#engine').textContent='Model online'
  }else $('#engine').textContent='No matching action / fallback'
  cache.result=null
 }
 const backup=$('#neural').checked&&!cache.neural
 $('#engine').className=backup&&opts.length?'warn':''
 if(!cache.log&&cache.pick&&opts.length&&x.participant&&!x.wait&&!room?.choice?.waiting&&(!st?.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq))record(rid,x,cache.pick)
 if(backup&&!$('#backup').checked&&auto.checked&&opts.length){info('Model unavailable. Play this turn manually or allow calculator.');return}
 if(auto.checked&&st&&!room.choice?.waiting&&x.participant&&!x.wait&&!x.limited&&cache.pick){
 const token=[rid,x.rq??x.turn,x.turn,x.me.name,x.forced].join('|')
 const pick=cache.pick,o=opts.find(o=>o.type===pick.type&&o.pos===pick.pos)
 if(o&&token!==lastChoice&&(!st.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq)&&Date.now()-cache.since>450&&allowed()&&![...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible)){
 const chk=el.querySelector('input[name=terastallize]')
 if(o.type==='move'&&chk&&chk.checked!==!!pick.tera)chk.click()
 if(!visible(o.b)||o.b.disabled||!!pick.tera&&(!chk||!chk.checked))return
 if(cache.log){cache.log.submitted=true;showHistory()}lastChoice=token;if(o.type==='switch')lastSwitch=x.turn
 Object.assign(st,{lastChoice,lastSwitch,sent:room.request||room.battle?.request,rqid:x.rq})
 info('Submitted · '+pick.label+' · Esc to stop');o.b.click()
 }
 }else if(auto.checked&&opts.length&&!cache.pick)info('No reliable selection. Choose manually this turn.')
}
info('Manual mode · local calculations')
let ticking=false;function refresh(){if(ticking)return;ticking=true;try{tick()}catch(err){console.warn('TurnScout',err);info('Reader paused. Use Showdown controls.')}finally{ticking=false}}
window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.kind!=='turnscout.result'||!cache?.pending||e.data.token!==cache.token||Date.now()-cache.since>2200)return
 cache.pending=false
 if(Array.isArray(e.data.result?.choices))cache.result=e.data.result
 else $('#engine').textContent=(e.data.result?.error||'Engine offline')+' / fallback'
 refresh()
})
setInterval(refresh,250);refresh()

