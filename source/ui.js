const {db,lookup,analyze,id}=require('./core')
const {read,fallback}=require('./reader')
const {plan}=require('./policy')
const {remember}=require('./memory')
const {packet,select}=require('./link')
const {Session,roomFor,finished}=require('./session')
const settings=require('./settings')
const V=require('./view')
const css=require('./style')
const {esc}=V
const S=()=>settings.get()
const VERSION='3.0'

// ─── Shell ────────────────────────────────────────────────────────────────
let serial=0
const host=document.createElement('div')
host.id='turnscout'
document.documentElement.append(host)
const root=host.attachShadow({mode:'open'})

const svg={
 logo:'<svg viewBox="0 0 24 24" fill="none" stroke="#04121a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5.2M15.3 12h5.2"/><circle cx="12" cy="12" r="3"/></svg>',
 min:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h12"/></svg>',
 max:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h12M12 6v12"/></svg>',
 gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
 bolt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
 ball:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".7"><circle cx="24" cy="24" r="19"/><path d="M5 24h13M30 24h13"/><circle cx="24" cy="24" r="6"/></svg>'
}

const toggle=(k,label,desc,idAttr)=>'<div class="field"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><label class="sw"><input type="checkbox" data-k="'+k+'"'+(idAttr?' id="'+idAttr+'"':'')+'><i></i></label></div>'
const slider=(k,label,desc,[min,max,step],unit)=>'<div class="field col"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><div class="slider"><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" data-unit="'+unit+'"><output data-for="'+k+'"></output></div></div>'
const seg=(k,label,desc,options)=>'<div class="field col"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><div class="seg" data-seg="'+k+'">'+options.map(([v,t])=>'<button type="button" data-v="'+v+'">'+t+'</button>').join('')+'</div></div>'

const accents=Object.entries(settings.ACCENTS).map(([k,[a,b]])=>'<button type="button" class="swatch" data-accent="'+k+'" title="'+k[0].toUpperCase()+k.slice(1)+'" style="--s1:'+a+';--s2:'+b+'"></button>').join('')
 +'<label class="swatch custom" data-accent="custom" title="Custom colour"><input type="color" id="customAccent"></label>'

root.innerHTML='<style>'+css+'</style>'
+'<div class="panel"><div class="grip" id="grip" title="Drag to resize"></div>'
+'<header id="drag"><div class="logo">'+svg.logo+'</div><div class="brand"><b>Turn<span>Scout</span></b><small id="turn">Gen 9 Random Battle</small></div>'
+'<div class="gl" id="gl" data-s="checking" title="Gladion engine status. Click to check again."><i></i><span id="glText">Gladion</span></div>'
+'<button class="icon-btn" id="gear" aria-label="Settings" title="Settings">'+svg.gear+'</button>'
+'<button class="icon-btn" id="min" aria-label="Collapse" title="Collapse (Alt+T)">'+svg.min+'</button></header>'
+'<nav role="tablist">'+[['battle','Battle'],['bot','Bot'],['dex','Dex'],['log','Log'],['settings','Settings']].map(([k,t])=>'<button role="tab" data-tab="'+k+'">'+t+(k==='log'?'<span class="count" id="logCount">0</span>':'')+'</button>').join('')+'</nav>'
+'<main>'
// Battle
+'<section class="tab" data-tab="battle"><div id="rec"></div><div id="live" class="stack"></div></section>'
// Bot
+'<section class="tab" data-tab="bot">'
+'<div class="card"><h3><span><span class="live-dot" id="botDot" hidden></span>Automated play</span><button class="btn danger" id="stop">Stop</button></h3>'
+'<div class="stat-grid"><div class="stat"><b id="stDone">0</b><small>Completed</small></div><div class="stat"><b id="stLive">0</b><small>Active</small></div><div class="stat"><b id="stLimit">∞</b><small>Limit</small></div></div>'
+'<p id="progress"></p>'
+'<div class="field"><div><span>Automated mode</span><small>Plays the visible battle and queues more. Esc stops it.</small></div><label class="sw"><input type="checkbox" id="auto"><i></i></label></div>'
+'<div class="field"><div><span>Game limit</span><small>Blank runs until you stop it. Counts active games.</small></div><input id="limit" class="short" type="text" inputmode="numeric" placeholder="Unlimited"></div>'
+'<div class="field"><div><span>Concurrent games</span><small>The panel switches rooms to play each one.</small></div><input id="width" class="short" type="number" min="1" step="1" value="1"></div>'
+'</div>'
+'<div class="card"><details id="account"><summary>Registered bot account</summary>'
+'<p>Use a Showdown-registered bot account only. Request one with /ht → Something else → I want to register my bot.</p>'
+'<div class="field col"><div><span>Bot username</span><small>Must match the account you are logged in as.</small></div><input type="text" id="name" placeholder="Registered bot username" autocomplete="off" spellcheck="false"></div>'
+'<div class="field"><div><span>I confirm this bot is registered</span><small>Checked against your local username, not the server registry.</small></div><label class="sw"><input type="checkbox" id="ok"><i></i></label></div>'
+'</details></div>'
+'<div class="callout info">Stop does not undo a submitted turn or cancel a pending search. Cancel those in Showdown itself.</div>'
+'</section>'
// Dex
+'<section class="tab" data-tab="dex"><div class="card"><h3>Random Battle sets<span class="pctpill">'+Object.keys(db).length+' forms</span></h3><input id="find" type="text" placeholder="Search Pokémon…" spellcheck="false" autocomplete="off"><div id="results" class="res"></div></div></section>'
// Log
+'<section class="tab" data-tab="log"><div class="card"><h3>Decision log<span class="btns"><button class="btn" id="clearLog">Clear</button><button class="btn primary" id="export" title="Download the log as JSON">Save</button></span></h3><div id="history" class="log"></div></div>'
+'<div class="callout info">Up to 300 turns are kept until the page reloads. Save them before you close Showdown.</div></section>'
// Settings
+'<section class="tab" data-tab="settings">'
+'<div class="card"><h3>Gladion engine<button class="btn" id="ping">Test connection</button></h3><small id="pingInfo">Gladion runs on this computer at 127.0.0.1:18741.</small>'
+toggle('neural','Use Gladion 1.1','Neural policy ranks every legal action. Off uses the calculator only.','neural')
+toggle('tera','Allow model Tera','Lets Gladion pick Terastallize plays.','tera')
+toggle('backup','Calculator if offline','In automated mode, plays the calculator pick when Gladion is unavailable.','backup')
+slider('timeout','Response timeout','How long to wait for Gladion before falling back.',[800,6000,100],'ms')
+slider('minConfidence','Minimum confidence','Below this, the calculator pick is used instead. Off always trusts Gladion.',[0,90,5],'%')
+slider('ranks','Ranked actions shown','',[1,6,1],'')
+toggle('showCalc','Compare with calculator','Shows whether the calculator agrees with Gladion.')
+toggle('showEval','Show position eval','Gladion\'s value head: expected outcome, not a win chance.')
+'</div>'
+'<div class="card"><h3>Automation</h3>'
+slider('thinkMs','Think time','Minimum wait before submitting a choice.',[300,6000,50],'ms')
+slider('jitter','Random extra delay','Adds up to this much on top, so turns feel less mechanical.',[0,4000,50],'ms')
+'</div>'
+'<div class="card"><h3>Appearance</h3>'
+'<div class="field col"><div><span>Accent</span></div><div class="swatches" id="swatches">'+accents+'</div></div>'
+seg('theme','Theme','',[['midnight','Midnight'],['obsidian','Obsidian'],['aurora','Aurora']])
+seg('density','Density','',[['cozy','Cozy'],['compact','Compact']])
+slider('width','Panel width','You can also drag the panel\'s left edge.',[300,520,4],'px')
+slider('scale','Scale','',[80,130,5],'%')
+slider('opacity','Opacity','',[60,100,1],'%')
+toggle('blur','Frosted glass','Blurs the battle behind the panel.')
+toggle('motion','Animations','Bars and cards animate in.')
+toggle('sprites','Pokémon icons','Uses Showdown\'s own icon sheet.')
+'</div>'
+'<div class="card"><h3>Battle view sections</h3><div class="checks">'
+[['moves','Your moves'],['threats','Opponent threats'],['sets','Likely sets'],['field','Field and hazards'],['teams','Team overview']].map(([k,t])=>'<label><input type="checkbox" data-k="sections.'+k+'">'+t+'</label>').join('')
+'</div></div>'
+'<div class="card"><h3>Controls</h3>'
+toggle('hotkeys','Alt + 1–4 picks a move','Works outside chat and text boxes.')
+toggle('toggleKey','Alt + T collapses the panel','')
+'<small>Escape always stops automated play.</small></div>'
+'<div class="card"><h3>Your settings</h3><div class="btns grid2"><button class="btn" id="exportSettings">Export</button><button class="btn" id="importSettings">Import</button><button class="btn" id="resetPos">Reset position</button><button class="btn danger" id="resetAll">Reset all</button></div><input type="file" id="importFile" accept="application/json,.json" hidden></div>'
+'<small style="text-align:center;display:block">TurnScout '+VERSION+' · Gladion v1.1 by Panure and SlimSeb · Calculations by @smogon/calc</small>'
+'</section>'
+'</main>'
+'<footer>'+svg.bolt+'<span id="info" role="status"></span><span id="engine">Waiting for a turn</span></footer></div>'

const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)]
const info=t=>{$('#info').textContent=t;$('#info').title=t}

// ─── Settings binding ────────────────────────────────────────────────────
const getPath=(s,k)=>k.includes('.')?s[k.split('.')[0]][k.split('.')[1]]:s[k]
const patchFor=(k,v)=>k.includes('.')?{[k.split('.')[0]]:{[k.split('.')[1]]:v}}:{[k]:v}
function fmtVal(k,v,unit){
 if((k==='minConfidence'||k==='jitter')&&!v)return 'Off'
 if(unit==='ms'&&v>=1000)return (v/1000).toFixed(2).replace(/\.?0+$/,'')+' s'
 return v+(unit==='%'?'%':unit?' '+unit:'')
}
function syncControls(s=S()){
 for(const el of $$('[data-k]')){
  const v=getPath(s,el.dataset.k)
  if(el.type==='checkbox')el.checked=!!v
  else if(el.type==='range'){el.value=v;el.style.setProperty('--p',(100*(v-el.min)/(el.max-el.min))+'%');const o=root.querySelector('output[data-for="'+el.dataset.k+'"]');if(o)o.textContent=fmtVal(el.dataset.k,v,el.dataset.unit)}
 }
 for(const g of $$('[data-seg]'))for(const b of g.querySelectorAll('button'))b.setAttribute('aria-pressed',String(s[g.dataset.seg]===b.dataset.v))
 for(const b of $$('[data-accent]'))b.setAttribute('aria-pressed',String(s.accent===b.dataset.accent))
 $('#customAccent').value=s.customAccent||settings.accent(s)[0]
}
function applyLook(s=S()){
 const [a1,a2]=settings.accent(s)
 host.style.setProperty('--a1',a1);host.style.setProperty('--a2',a2)
 host.style.setProperty('--w',s.width+'px');host.style.setProperty('--scale',String(s.scale/100));host.style.setProperty('--alpha',String(s.opacity/100))
 host.setAttribute('theme',s.theme);host.setAttribute('density',s.density)
 host.toggleAttribute('blur',s.blur);host.toggleAttribute('nomotion',!s.motion)
}
for(const el of $$('[data-k]')){
 el.addEventListener(el.type==='range'?'input':'change',()=>{
  const v=el.type==='checkbox'?el.checked:Number(el.value)
  settings.set(patchFor(el.dataset.k,v))
 })
}
for(const g of $$('[data-seg]'))g.onclick=e=>{const b=e.target.closest('button');if(b)settings.set({[g.dataset.seg]:b.dataset.v})}
$('#swatches').onclick=e=>{const b=e.target.closest('button[data-accent]');if(b)settings.set({accent:b.dataset.accent})}
$('#customAccent').oninput=e=>settings.set({accent:'custom',customAccent:e.target.value})
const lookKey=s=>JSON.stringify([s.sprites,s.sections,s.hotkeys,s.ranks,s.showCalc,s.showEval,s.minConfidence])
let lastLook=''
settings.on(s=>{
 applyLook(s);syncControls(s);fit()
 if(lookKey(s)!==lastLook){lastLook=lookKey(s);redraw()}
 glPaint()
})

// ─── Tabs, collapse, drag, resize ────────────────────────────────────────
function tab(name){
 for(const b of $$('nav [data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===name))
 for(const t of $$('main>.tab'))t.classList.toggle('on',t.dataset.tab===name)
 if(S().tab!==name)settings.set({tab:name})
}
$('nav').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)}
$('#gear').onclick=()=>tab(S().tab==='settings'?'battle':'settings')
function collapse(v){
 host.toggleAttribute('mini',v);$('#min').innerHTML=v?svg.max:svg.min
 $('#min').setAttribute('aria-label',v?'Expand':'Collapse')
 if(S().collapsed!==v)settings.set({collapsed:v})
}
$('#min').onclick=()=>collapse(!host.hasAttribute('mini'))
function place(pos){
 if(!pos){host.style.top='';host.style.right=''}
 else{
  host.style.top=Math.max(0,Math.min(innerHeight-56,pos.top))+'px'
  host.style.right=Math.max(0,Math.min(Math.max(0,innerWidth-120),pos.right))+'px'
 }
 fit()
}
// Keep the panel inside the window: the scrolling body gets whatever height is left below the header.
function fit(){
 const top=host.getBoundingClientRect().top,scale=S().scale/100
 host.style.setProperty('--maxh',Math.max(160,(innerHeight-top-16)/scale-150)+'px')
}
$('header').onpointerdown=e=>{
 if(e.button!==0||e.target.closest('button,.gl'))return
 const h=$('header'),r=host.getBoundingClientRect()
 h.setPointerCapture?.(e.pointerId)
 h.onpointermove=v=>{
  host.style.top=Math.max(0,Math.min(innerHeight-55,r.top+v.clientY-e.clientY))+'px'
  host.style.right=Math.max(0,Math.min(innerWidth-r.width,innerWidth-r.right-v.clientX+e.clientX))+'px'
  fit()
 }
 h.onlostpointercapture=()=>{h.onpointermove=null;settings.set({pos:{top:parseFloat(host.style.top)||0,right:parseFloat(host.style.right)||0}})}
}
$('#grip').onpointerdown=e=>{
 if(e.button!==0)return
 const g=$('#grip'),start=S().width,scale=S().scale/100
 g.setPointerCapture?.(e.pointerId)
 g.onpointermove=v=>{host.style.setProperty('--w',Math.max(300,Math.min(520,start+(e.clientX-v.clientX)/scale))+'px')}
 g.onlostpointercapture=()=>{g.onpointermove=null;settings.set({width:parseFloat(host.style.getPropertyValue('--w'))||start})}
}
addEventListener('resize',()=>place(S().pos))

// ─── Settings data ───────────────────────────────────────────────────────
function download(name,data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('#exportSettings').onclick=()=>download('TurnScout-settings.json',{turnscout:VERSION,settings:S()})
$('#importSettings').onclick=()=>$('#importFile').click()
$('#importFile').onchange=async e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f||f.size>50000)return info('That file is not a TurnScout settings export.')
 try{
  const raw=JSON.parse(await f.text())
  const s=settings.set(settings.sanitize(raw.settings||raw))
  $('#name').value=s.botName;place(s.pos);collapse(s.collapsed);tab('settings')
  info('Settings imported.')
 }catch{info('That file is not a TurnScout settings export.')}
}
$('#resetPos').onclick=()=>{settings.set({pos:null});place(null);info('Panel position reset.')}
let resetArmed=0
$('#resetAll').onclick=()=>{
 if(Date.now()-resetArmed>3000){resetArmed=Date.now();$('#resetAll').textContent='Click again to reset';setTimeout(()=>{$('#resetAll').textContent='Reset all'},3000);return}
 resetArmed=0;$('#resetAll').textContent='Reset all'
 settings.reset(['botName']);place(null);collapse(false);tab('settings');info('Settings reset to defaults.')
}

// ─── Gladion status ──────────────────────────────────────────────────────
const gl={state:'checking',ms:null,detail:'',checked:-Infinity}
function glPaint(){
 const el=$('#gl'),s=S()
 const state=!s.neural?'off':cache?.pending?'thinking':gl.state
 el.dataset.s=state
 $('#glText').textContent=state==='off'?'Calculator':state==='thinking'?'Thinking…':state==='online'?'Gladion'+(gl.ms!=null?' · '+Math.round(gl.ms)+' ms':''):state==='offline'?'Gladion offline':'Checking…'
 el.title=state==='off'?'Gladion is off. Turn it on in Settings.':gl.detail||'Gladion engine status. Click to check again.'
}
function glSet(state,detail,ms){gl.state=state;if(detail!==undefined)gl.detail=detail;if(ms!==undefined)gl.ms=ms;glPaint()}
let healthToken=0
function health(){
 gl.checked=Date.now()
 if(gl.state!=='online')glSet('checking')
 window.postMessage({kind:'turnscout.health',token:++healthToken},location.origin)
}
$('#gl').onclick=()=>{health();if(S().neural)tab('settings')}
$('#ping').onclick=()=>{$('#pingInfo').textContent='Checking…';health()}
function healthResult(r){
 if(r?.ok){
  const bits=['Connected']
  if(r.model)bits.push(String(r.model).slice(0,40))
  if(Number.isFinite(r.served))bits.push(r.served+' turns served')
  if(Number.isFinite(r.avg_ms))bits.push('avg '+r.avg_ms+' ms')
  if(r.legacy)bits.push('older server.py, update it for live stats')
  $('#pingInfo').textContent=bits.join(' · ')
  glSet('online',bits.join(' · '),Number.isFinite(r.avg_ms)?r.avg_ms:gl.ms)
 }else{
  $('#pingInfo').textContent='Not reachable. Run Start Gladion.cmd and wait for Ready.'
  glSet('offline','Gladion is not running. Start it with Start Gladion.cmd.')
 }
}

// ─── Decision log ────────────────────────────────────────────────────────
let records=[]
$('#export').onclick=()=>download('TurnScout-decisions.json',records)
$('#clearLog').onclick=()=>{records=[];showHistory()}
function record(rid,x,pick){
 const row={game:rid.split('-').pop(),turn:x.turn,request:x.rq,forced:x.forced,me:status(x.me),foe:status(x.foe),reveals:x.foe.moves,entry:x.history?.entry,engine:$('#engine').textContent,choice:pick.label,reason:pick.why,original:pick.original,confidence:pick.prob,ranked:cache.ranked,submitted:false}
 cache.log=row;records.push(row);if(records.length>300)records.shift()
 showHistory()
}
function showHistory(){
 $('#logCount').textContent=records.length
 $('#history').innerHTML=records.length?records.slice(-40).reverse().map(r=>'<div class="ln"><span class="tag '+(r.submitted?'good':'info')+'">'+(r.submitted?'Played':'Hint')+'</span><b title="'+esc(r.reason||'')+'">'+esc(r.choice)+(r.original?' <small>was '+esc(r.original)+'</small>':'')+'</b><small>#'+esc(r.game)+' · T'+esc(r.turn)+'</small></div>').join(''):'<div class="empty-state">'+svg.ball+'<small>Decisions appear here as you play.</small></div>'
}

// ─── Bot session ─────────────────────────────────────────────────────────
let last='',lastChoice='',lastSwitch=-20,bound='',cache=null,previousRoom='',session
function lock(v){$('#width').disabled=$('#limit').disabled=v}
function botStats(){
 const s=session
 $('#botDot').hidden=!s
 if(!s)return
 $('#stDone').textContent=s.count;$('#stLive').textContent=s.live.size;$('#stLimit').textContent=s.limit===Infinity?'∞':s.limit
}
function stop(t){
 $('#auto').checked=false;bound='';lock(false);previousRoom='';cache=null
 const old=session;session=null
 if(old){old.cancel();$('#progress').textContent=old.summary();$('#stDone').textContent=old.count;$('#stLive').textContent=0}
 botStats();info(t)
}
$('#stop').onclick=()=>stop('Stopped. Already submitted choices remain in Showdown.')
const roleList=roles=>roles.map(r=>'<details class="role"><summary><b>'+esc(r.role)+'</b><span class="pctpill">'+esc(r.pct)+'%</span></summary><p>'+esc(r.detail)+'</p></details>').join('')
$('#find').oninput=e=>{
 const q=id(e.target.value)
 $('#results').innerHTML=q?Object.keys(db).filter(n=>id(n).includes(q)).sort((a,b)=>(id(b)===q)-(id(a)===q)).slice(0,8).map(n=>'<div class="dexmon"><div class="who">'+(S().sprites?V.icon(n):'')+'<div class="nm"><b>'+esc(n)+'</b><small>Level '+esc(db[n].level)+'</small></div><span style="flex:1"></span>'+V.typesOf({name:n}).map(t=>V.badge(t,true)).join('')+'</div>'+roleList(db[n].sets)+(db[n].watch?'<small>'+esc(db[n].watch)+'</small>':'')+'</div>').join('')||'<p class="muted">No matching forms.</p>':''
}
const user=()=>id(window.app?.user?.get?.('userid')||window.app?.user?.get?.('name')||window.PS?.user?.userid||document.querySelector('#userbar .username,.userbar .username')?.textContent||'')
const allowed=()=>$('#ok').checked&&user()&&user()===id($('#name').value)
for(const el of [$('#name'),$('#ok')])el.oninput=()=>stop('Check the registered username before enabling.')
$('#name').onchange=()=>settings.set({botName:$('#name').value.trim()})
$('#auto').onchange=()=>{
 if(!$('#auto').checked)return stop('Stopped. Check Showdown for pending searches.')
 if(!allowed()){tab('bot');$('#account').open=true;return stop('Confirm the registered bot username before enabling.')}
 const raw=$('#limit').value.trim(),width=Number($('#width').value)
 if(raw&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)||+raw<1)||!Number.isSafeInteger(width)||width<1)return stop('Enter positive whole numbers or leave Game limit blank.')
 bound=user();lock(true);session=new Session(raw?Number(raw):Infinity,width)
 cache=null;previousRoom='';records=[];showHistory();botStats()
 info('Automated mode on. Esc stops the session.')
 refresh()
}

// ─── Page reading ────────────────────────────────────────────────────────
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
 if(!e.isTrusted||!e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest?.('textarea,input,select,[contenteditable=true]')||['INPUT','SELECT','TEXTAREA'].includes(root.activeElement?.tagName))return
 if(S().toggleKey&&(e.key==='t'||e.key==='T')){e.preventDefault();collapse(!host.hasAttribute('mini'));return}
 if(!S().hotkeys||!['1','2','3','4'].includes(e.key))return
 const el=current(),o=el&&choices(el).find(o=>o.type==='move'&&o.pos===Number(e.key)-1)
 if(o){e.preventDefault();stop('Manual control.');o.b.click()}
},true)
const status=p=>[p.name,p.hp+'%',p.status,p.tera&&'Tera '+p.tera,...Object.entries(p.boosts||{}).map(([k,v])=>k+(v>0?'+':'')+v)].filter(Boolean).join(' ')

// ─── Battle view ─────────────────────────────────────────────────────────
function render(html){if(last!==html){last=html;$('#live').innerHTML=html;markHot()}}
const idle=(title,text)=>'<div class="empty-state">'+svg.ball+'<b>'+esc(title)+'</b><small>'+esc(text)+'</small></div>'
function buildLive(c){
 const {x,a,error}=c,s=S(),o={sprites:s.sprites},sec=s.sections
 if(!x.me.name&&!x.foe.name)return idle('Waiting for active Pokémon','The panel fills in once both sides are on the field.')
 let h=''
 if(x.limited)h+='<div class="callout">Limited log view. Automation is paused for this battle.</div>'
 h+='<div class="vs">'+V.fighter(x.me,'me',o)+V.fighter(x.foe,'foe',o)+'</div>'
 if(a){
  h+='<div class="card">'+V.speedStrip(a,x)+'</div>'
  if(x.history?.entry)h+='<div class="callout">'+esc(x.history.entry==='switch'?'Opponent switched in by choice. Check coverage and immunities.':'Entry: '+x.history.entry)+'</div>'
  if(sec.moves&&!x.forced&&a.attacks.length)h+='<div class="card"><h3>Your moves<small>vs '+esc(x.foe.name)+' at '+V.pct(x.foe.hp)+'%</small></h3><div class="mvs">'+a.attacks.map(([m,d],i)=>V.dmgRow(m,d,x.foe.hp,{key:s.hotkeys?i+1:null,pos:i})).join('')+'</div></div>'
  if(sec.threats){
   const watch=db[lookup(x.foe.name)]?.watch
   h+='<div class="card threat"><h3>Opponent threats<small>vs you at '+V.pct(x.me.hp)+'%</small></h3>'
   if(watch)h+='<p class="muted" style="margin:-2px 0 8px">'+esc(watch)+'</p>'
   if(!a.roles.length)h+='<div class="callout" style="margin-bottom:8px">Revealed moves don\'t match any known set. Estimates are uncertain.</div>'
   const hi=d=>V.range(d)?.[1]||0
   const inc=[...a.incoming].sort((p,q)=>(x.foe.moves.includes(q[0])-x.foe.moves.includes(p[0]))||(hi(q[1])-hi(p[1])))
   h+='<div class="mvs">'+inc.map(([m,d])=>V.dmgRow(m,d,x.me.hp,{seen:x.foe.moves.includes(m)})).join('')+'</div></div>'
  }
  if(sec.sets&&a.roles.length)h+='<div class="card"><h3>Likely sets<span class="pctpill">'+a.roles.length+(a.roles.length>1?' matches':' match')+'</span></h3>'+roleList(a.roles)+'</div>'
 }else if(error)h+='<div class="callout info">Calculations aren\'t available for this form.</div>'
 if(sec.field){
  const env=[x.weather,x.terrain&&x.terrain+' Terrain',...(x.field||[])].filter(Boolean)
  h+='<div class="card"><h3>Field</h3>'
   +'<div class="kv"><span>Your side</span><span class="chips">'+V.hazards(x.ours)+'</span></div>'
   +'<div class="kv"><span>Their side</span><span class="chips">'+V.hazards(x.theirs)+'</span></div>'
   +(env.length?'<div class="kv"><span>Conditions</span><span class="chips">'+env.map(v=>'<span class="chip">'+esc(v)+'</span>').join('')+'</span></div>':'')
   +'<div class="kv"><span>Tera</span><span class="chips">'+(x.used?.length?x.used.map((v,i)=>'<span class="chip'+(v?'':i?' warn':' up')+'">'+(i?'Foe ':'You ')+(v?'used':'ready')+'</span>').join(''):'<span class="muted">Unknown</span>')+'</span></div></div>'
 }
 if(sec.teams&&(x.seen?.length||x.side?.length)){
  h+='<div class="card"><h3>Teams'+(Number.isFinite(x.remaining)?'<small>'+x.remaining+' foe left</small>':'')+'</h3>'
  if(x.seen?.length)h+='<small>Opponent</small>'+V.team(x.seen,o,x.foe.name)
  if(x.side?.length)h+='<small style="display:block;margin-top:6px">You</small>'+V.team(x.side.map(p=>[p.name,p.hp,p.status]),o,x.me.name)
  h+='</div>'
 }
 return h
}
function redraw(){
 if(cache?.x)render(buildLive(cache))
 renderRec()
}
function probs(result){
 const sc=result.choices.map(c=>Number(c.score)||0),max=Math.max(...sc),ex=sc.map(v=>Math.exp(v-max)),sum=ex.reduce((a,b)=>a+b,0)||1
 return ex.map(v=>v/sum)
}
function renderRec(){
 const el=$('#rec'),c=cache,s=S()
 if(!c?.x||!c.opts?.length||!c.x.participant){el.innerHTML='';return markHot()}
 let h=''
 const n=c.neuralPick,calc=c.calc
 if(n&&c.neural){
  const conf=n.prob!=null?n.prob*100:null
  h+='<div class="rec"><div class="rec-top">'+(conf!=null?V.ring(conf,'Confidence'):'')+'<div class="rec-main"><small>Gladion pick'+(c.ms!=null?' · '+esc(c.ms)+' ms':'')+'</small><strong>'+esc(n.label)+'</strong></div></div>'
  h+='<div class="rec-why">'+esc(n.why)+'</div>'
  if(s.showCalc&&calc){
   const same=calc.type===n.type&&calc.pos===n.pos
   h+='<div class="agree">'+(same?'<span class="tag good">Agree</span>Calculator picks the same.':'<span class="tag info">Differs</span>Calculator prefers <b>'+esc(calc.label)+'</b>')+'</div>'
  }
  if(c.ranked?.length&&s.ranks>1){
   h+='<div class="ranks">'+c.ranked.slice(0,s.ranks).map((r,i)=>'<div class="rk'+(r.blocked?' off':'')+'" title="'+esc(r.blocked||'')+'"><span>'+(i+1)+'</span><div class="bar"><i style="width:'+(100*r.prob).toFixed(1)+'%"></i><em>'+esc((r.tera?'Tera + ':'')+(r.action||'?'))+(r.type==='switch'?' ⇄':'')+'</em></div><b>'+(100*r.prob).toFixed(1)+'%</b></div>').join('')+'</div>'
  }
  if(s.showEval&&Number.isFinite(c.value)){
   const v=Math.max(-1,Math.min(1,c.value))
   h+='<div class="eval"><div class="track"><b style="left:'+(50+50*v).toFixed(1)+'%"></b></div><div class="lbl"><span>Behind</span><span>Eval '+(c.value>0?'+':'')+c.value.toFixed(2)+'</span><span>Ahead</span></div></div>'
  }
  h+='</div>'
 }else if(c.pending){
  h+='<div class="rec wait"><div class="rec-main"><small>Gladion</small><strong>Thinking…</strong></div>'+(calc?'<div class="rec-why">Calculator leans <b>'+esc(calc.label)+'</b></div>':'')+'</div>'
 }else if(c.pick){
  h+='<div class="rec calc"><div class="rec-main"><small>'+(c.lowConf?'Calculator pick · Gladion under '+s.minConfidence+'% sure':'Calculator pick')+'</small><strong>'+esc(c.pick.label)+'</strong></div><div class="rec-why">'+esc(c.pick.why)+'</div></div>'
 }
 el.innerHTML=h
 markHot()
}
function markHot(){
 const p=cache?.pick
 for(const m of root.querySelectorAll('#live .mv[data-pos]'))m.classList.toggle('hot',!!p&&p.type==='move'&&String(p.pos)===m.dataset.pos)
}

// ─── Turn loop ───────────────────────────────────────────────────────────
function tick(){
 const el=current(),auto=$('#auto'),rid=el?.id.slice(5),s=S()
 if(bound&&(!allowed()||user()!==bound))return stop('Account changed. Automation stopped.')
 if(session){
  const state=session.update(Date.now(),rid,[...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible))
  $('#progress').textContent=session.summary()+(session.notice?' · '+session.notice:'')
  botStats()
  if(state.stop)return stop(state.stop)
  if(state.changing||el&&!el.isConnected)return
 }
 if(s.neural&&Date.now()-gl.checked>(gl.state==='online'?30000:8000))health()
 if(!el){
  $('#turn').textContent='Gen 9 Random Battle'
  render(idle('No battle open','Open a Gen 9 Random Battle, or turn on automated mode in the Bot tab.'))
  $('#rec').innerHTML='';$('#engine').textContent='Waiting for a turn';$('#engine').className=''
  previousRoom='';cache=null;glPaint()
  return
 }
 const room=roomFor(rid),st=session?.live.get(rid)
 if(previousRoom!==rid){previousRoom=rid;lastSwitch=st?.lastSwitch??-20;lastChoice=st?.lastChoice||'';cache=null}
 if(finished(room)){$('#turn').textContent='Battle finished';return}
 if(st&&room.battlePaused)return
 if(st&&room.battle?.atQueueEnd===false&&!room.battlePaused){room.battle.seekTurn?.(Infinity);return}
 const x=read(room,el)||fallback(el)
 if(x.ended||el.querySelector('button[name=instantReplay],button[name=saveReplay]')&&/won the battle!/.test(el.textContent)){
  $('#turn').textContent='Battle finished';return
 }
 $('#turn').textContent='Turn '+(x.turn||'—')+(x.forced?' · Switch in':'')
 const opts=choices(el)
 if(opts.length&&x.participant&&!x.wait&&x.foe.name&&x.me.name&&x.bench)x.history=remember(rid,x,el)
 const key=[s.neural,s.tera].join()+rid+'|'+JSON.stringify(x)+'|'+opts.map(o=>o.type+o.pos)
 if(cache?.key!==key){
  let a,pick,error=false
  if(x.foe.name&&x.me.name&&lookup(x.foe.name)){
   try{
    a=analyze(x)
    if(!x.limited&&x.participant&&opts.length&&!x.wait)pick=plan(x,a,opts,x.turn-lastSwitch>2)
   }catch{a=undefined;pick=undefined;error=true}
  }else if(x.foe.name&&x.me.name)error=true
  if(x.forced&&!pick&&x.participant){const sw=opts.find(o=>o.type==='switch'&&x.side[o.pos]?.hp>0);if(sw)pick={...sw,label:x.side[sw.pos].name,why:'Required replacement'}}
  cache={key,pick,calc:pick,a,x,opts,error,since:Date.now(),delay:s.thinkMs+Math.random()*s.jitter,token:++serial}
  render(buildLive(cache))
  const pkt=s.neural&&x.participant&&!x.wait&&opts.length&&packet(room)
  $('#engine').textContent=!s.neural?'Calculator mode':!opts.length?'Waiting for turn':!pkt?'No protocol data · calculator':'Evaluating locally…'
  if(pkt){
   cache.pending=true
   window.postMessage({kind:'turnscout.ask',token:serial,packet:pkt,timeout:Math.max(600,s.timeout-150)},location.origin)
  }
  renderRec();glPaint()
 }
 if(cache.pending&&Date.now()-cache.since<=s.timeout)return
 if(cache.pending){cache.pending=false;$('#engine').textContent='Model timeout · calculator';renderRec();glPaint()}
 if(cache.result){
  const chk=el.querySelector('input[name=terastallize]'),canTera=s.tera&&chk&&!chk.disabled
  const pr=probs(cache.result)
  cache.ranked=cache.result.choices.map((c,i)=>({action:c.type==='move'?x.me.moves[c.pos]:x.side[c.pos]?.name,type:c.type,tera:c.tera,score:c.score,prob:pr[i],blocked:c.tera&&!canTera?'Tera not allowed':!opts.some(o=>o.type===c.type&&o.pos===c.pos)?'Not available':''}))
  cache.ms=cache.result.ms;cache.value=Number(cache.result.value)
  const neural=select(cache.result,opts,x.me,x.side,canTera,x,cache.a)
  if(neural){
   const at=cache.result.choices.findIndex(c=>c.type===neural.type&&c.pos===neural.pos&&!!c.tera===!!neural.tera)
   neural.prob=at>=0?pr[at]:null
   cache.neuralPick=neural
   if(s.minConfidence&&neural.prob!=null&&neural.prob*100<s.minConfidence&&cache.calc){
    cache.lowConf=true;$('#engine').textContent='Low confidence · calculator'
   }else{
    cache.neural=true;cache.pick=neural
    $('#engine').textContent='Model online'
   }
  }else $('#engine').textContent='No matching action · calculator'
  cache.result=null
  renderRec()
 }
 const backup=s.neural&&!cache.neural&&!cache.lowConf
 $('#engine').className=backup&&opts.length?'warn':''
 if(!cache.log&&cache.pick&&opts.length&&x.participant&&!x.wait&&!room?.choice?.waiting&&(!st?.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq))record(rid,x,cache.pick)
 if(backup&&!s.backup&&auto.checked&&opts.length){info('Gladion unavailable. Play this turn yourself, or allow the calculator in Settings.');return}
 if(auto.checked&&st&&!room.choice?.waiting&&x.participant&&!x.wait&&!x.limited&&cache.pick){
  const token=[rid,x.rq??x.turn,x.turn,x.me.name,x.forced].join('|')
  const pick=cache.pick,o=opts.find(o=>o.type===pick.type&&o.pos===pick.pos)
  if(o&&token!==lastChoice&&(!st.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq)&&Date.now()-cache.since>cache.delay&&allowed()&&![...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible)){
   const chk=el.querySelector('input[name=terastallize]')
   if(o.type==='move'&&chk&&chk.checked!==!!pick.tera)chk.click()
   if(!visible(o.b)||o.b.disabled||!!pick.tera&&(!chk||!chk.checked))return
   if(cache.log){cache.log.submitted=true;showHistory()}lastChoice=token;if(o.type==='switch')lastSwitch=x.turn
   Object.assign(st,{lastChoice,lastSwitch,sent:room.request||room.battle?.request,rqid:x.rq})
   info('Submitted · '+pick.label+' · Esc to stop');o.b.click()
  }
 }else if(auto.checked&&opts.length&&!cache.pick)info('No reliable selection. Choose manually this turn.')
}

// ─── Boot ────────────────────────────────────────────────────────────────
{
 const s=S()
 applyLook(s);syncControls(s);lastLook=lookKey(s)
 $('#name').value=s.botName
 place(s.pos);collapse(s.collapsed);tab(s.tab)
 showHistory();glPaint()
}
info('Manual mode · local calculations')
let ticking=false;function refresh(){if(ticking)return;ticking=true;try{tick()}catch(err){console.warn('TurnScout',err);info('Reader paused. Use Showdown controls.')}finally{ticking=false}}
window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin)return
 if(e.data?.kind==='turnscout.healthResult'){if(e.data.token===healthToken)healthResult(e.data.result);return}
 if(e.data?.kind!=='turnscout.result'||!cache?.pending||e.data.token!==cache.token||Date.now()-cache.since>S().timeout)return
 cache.pending=false
 if(Array.isArray(e.data.result?.choices)&&e.data.result.choices.length){
  cache.result=e.data.result
  glSet('online',undefined,Number(e.data.result.ms)||gl.ms)
 }else{
  const err=String(e.data.result?.error||'Engine offline').slice(0,60)
  $('#engine').textContent=err+' · calculator'
  if(/offline/i.test(err))glSet('offline','Gladion is not running. Start it with Start Gladion.cmd.')
  renderRec()
 }
 glPaint()
 refresh()
})
setInterval(refresh,250);refresh()
