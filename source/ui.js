const {db,lookup,find,analyze,id}=require('./core')
const {read,fallback}=require('./reader')
const {plan}=require('./policy')
const {remember}=require('./memory')
const {packet,select}=require('./link')
const {Session,roomFor,finished}=require('./session')
const {rankLeads}=require('./leads')
const {convert}=require('./smogon')
const native=require('./native')
const settings=require('./settings')
const particles=require('./particles')
const overlay=require('./overlay')
const V=require('./view')
const css=require('./style')
const {esc}=V
const S=()=>settings.get()
const VERSION='5.1'
const NAME='MoveMaster'
const FORMATS=settings.FORMATS
const isRandom=(f=S().format)=>!!FORMATS[f]?.random
const fmtLabel=(f=S().format)=>'Gen 9 '+(FORMATS[f]?.label||f)
// Which engine plays this format: Gladion in Random Battle, the built-in search in OU, UU and RU.
const engineFor=(s=S())=>isRandom(s.format)?(s.neural?'gladion':null):(s.search&&s.searchFormats[s.format]?'search':null)
const ENGINE={gladion:{name:'Gladion 1.1',short:'Gladion',start:'Start Gladion.cmd'},search:{name:'MoveMaster search',short:'Search',start:'Reload the extension'}}
const waitFor=(e,s=S())=>e==='search'?s.searchMs+2500:s.timeout
const SAMPLES=Math.max(2,Math.min(4,(navigator.hardwareConcurrency||2)-1))
// Sampled battles for the search, with foe sets guessed from usage stats
function searchPacket(room,s,preview=false){
 const st=native.states(room,{book:bookFor(s.format),usage:usageFor(s.format),n:SAMPLES,preview})
 if(!st?.length)return null
 // With the turn timer running, keep each search to a share of the time left
 const left=room?.battle?.kickingInactive
 const ms=s.timerAware&&typeof left==='number'&&left>0?Math.max(300,Math.min(s.searchMs,(left-6)*400)):s.searchMs
 return {states:st,ms}
}

// ─── Shell ────────────────────────────────────────────────────────────────
let serial=0
const host=document.createElement('div')
host.id='movemaster'
document.documentElement.append(host)
const root=host.attachShadow({mode:'open'})

const svg={
 logo:'<svg viewBox="0 0 24 24" fill="none" stroke="#140800" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8l2.3 5.6 6 .5-4.6 3.9 1.4 5.9L12 15.6l-5.1 3.1 1.4-5.9-4.6-3.9 6-.5z"/><circle cx="12" cy="11.6" r="2.1" fill="#140800" stroke="none"/></svg>',
 min:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h12"/></svg>',
 max:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h12M12 6v12"/></svg>',
 gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 bolt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
 ball:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".7"><path d="M24 5l5 12.4 13.3 1-10.2 8.6 3.2 13L24 33.1 12.7 40l3.2-13L5.7 18.4l13.3-1z"/></svg>'
}

const toggle=(k,label,desc,idAttr)=>'<div class="field"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><label class="sw"><input type="checkbox" data-k="'+k+'"'+(idAttr?' id="'+idAttr+'"':'')+'><i></i></label></div>'
const slider=(k,label,desc,[min,max,step],unit)=>'<div class="field col"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><div class="slider"><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" data-unit="'+unit+'"><output data-for="'+k+'"></output></div></div>'
const seg=(k,label,desc,options)=>'<div class="field col"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><div class="seg" data-seg="'+k+'">'+options.map(([v,t])=>'<button type="button" data-v="'+v+'">'+t+'</button>').join('')+'</div></div>'
const dropdown=(k,label,desc,options)=>'<div class="field"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><select class="short" data-sel="'+k+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></div>'
const text=(k,label,desc,ph)=>'<div class="field col"><div><span>'+label+'</span>'+(desc?'<small>'+desc+'</small>':'')+'</div><input type="text" data-txt="'+k+'" placeholder="'+ph+'" spellcheck="false" autocomplete="off"></div>'
const card=(title,body,reset)=>'<div class="card" data-card>'+'<h3>'+title+(reset?'<button class="btn ghost" data-reset="'+reset+'" title="Put this section back to defaults">Reset</button>':'')+'</h3>'+body+'</div>'
const checks=(group,items)=>'<div class="checks">'+items.map(([k,t])=>'<label><input type="checkbox" data-k="'+group+'.'+k+'">'+t+'</label>').join('')+'</div>'

const accents=Object.entries(settings.ACCENTS).map(([k,[a,b]])=>'<button type="button" class="swatch" data-accent="'+k+'" title="'+k[0].toUpperCase()+k.slice(1)+'" style="--s1:'+a+';--s2:'+b+'"></button>').join('')
 +'<label class="swatch custom" data-accent="custom" title="Custom colour"><input type="color" id="customAccent"></label>'
const themeTiles=Object.entries(settings.THEMES).map(([k,t])=>'<button type="button" class="theme-tile" data-theme="'+k+'"><i class="th-'+k+'"></i><span>'+t.label+'</span></button>').join('')
const PSTYLES=[['auto','Theme default'],['embers','Embers'],['motes','Stardust'],['wisps','Wisps'],['petals','Petals'],['bubbles','Bubbles'],['sparks','Sparks'],['fireflies','Fireflies']]

root.innerHTML='<style>'+css+'</style>'
+'<div class="panel"><canvas class="fx" id="fx" aria-hidden="true"></canvas><div class="grip" id="grip" title="Drag to resize"></div>'
+'<header id="drag"><div class="logo">'+svg.logo+'</div><div class="brand"><b>Move<span>Master</span></b><small id="turn">'+fmtLabel()+'</small></div>'
+'<div class="gl" id="gl" data-s="checking" title="Gladion engine status. Click to check again."><i></i><span id="glText">Gladion</span></div>'
+'<button class="icon-btn" id="ovBtn" aria-label="Battle overlay" title="Battle overlay (Alt+O)">'+svg.eye+'</button>'
+'<button class="icon-btn" id="gear" aria-label="Settings" title="Settings">'+svg.gear+'</button>'
+'<button class="icon-btn" id="min" aria-label="Collapse" title="Collapse (Alt+T)">'+svg.min+'</button></header>'
+'<nav role="tablist">'+[['battle','Battle'],['bot','Play'],['dex','Dex'],['log','Log'],['settings','Settings']].map(([k,t])=>'<button role="tab" data-tab="'+k+'">'+t+(k==='log'?'<span class="count" id="logCount">0</span>':'')+'</button>').join('')+'</nav>'
+'<main>'
// Battle
+'<section class="tab" data-tab="battle"><div id="rec"></div><div id="live" class="stack"></div></section>'
// Play
+'<section class="tab" data-tab="bot">'
+'<div class="card"><h3>Format</h3><div class="seg" data-seg="format">'+Object.entries(FORMATS).map(([k,f])=>'<button type="button" data-v="'+k+'">'+(f.random?'Randoms':f.label)+'</button>').join('')+'</div>'
+'<small id="formatNote" class="note"></small>'
+'<div id="teamRow"><div class="field col"><div><span>Search plays in</span><small>Formats left off use the calculator.</small></div>'+checks('searchFormats',[['gen9ou','OU'],['gen9uu','UU'],['gen9ru','RU']])+'</div>'+'<div class="field col"><div><span>Team</span><small id="teamNote">Your Teambuilder teams for this tier. Tap one to use it.</small></div><div id="teams" class="teams" role="listbox" aria-label="Team"></div></div>'
+seg('lead','Lead at Team Preview','',[['auto','Best matchup'],['first','First slot']])+'</div></div>'
+'<div class="card"><h3>Ready check</h3><div id="ready" class="ready" aria-live="polite"></div></div>'
+'<div class="card"><h3><span><span class="live-dot" id="botDot" hidden></span>Automated play</span><button class="btn danger" id="stop">Stop</button></h3>'
+'<div class="stat-grid"><div class="stat"><b id="stDone">0</b><small>Completed</small></div><div class="stat"><b id="stLive">0</b><small>Active</small></div><div class="stat"><b id="stLimit">∞</b><small>Limit</small></div></div>'
+'<div class="stat-grid rec-grid"><div class="stat"><b id="stWon">0</b><small>Won</small></div><div class="stat"><b id="stLost">0</b><small>Lost</small></div><div class="stat"><b id="stRate">–</b><small id="stRateLabel">Win rate</small></div></div>'
+'<p id="progress"></p><button class="btn ghost tiny" id="resetRecord">Reset record</button>'
+'<div class="field col"><div><span>How games start</span></div><div class="seg" data-seg="mode"><button type="button" data-v="ladder">Ladder search</button><button type="button" data-v="accept">Accept challenges</button><button type="button" data-v="challenge">Challenge a player</button></div></div>'
+'<div data-mode="challenge">'+text('challengeName','Player to challenge','Sends one challenge per game, in the format above. Stops if they decline.','Showdown username')+'</div>'
+'<div data-mode="accept">'+text('acceptFrom','Only accept from','Optional. Usernames separated by commas. Blank accepts anyone challenging in the format above.','Anyone')+'</div>'
+'<div class="field"><div><span>Automated mode</span><small>Plays the visible battle and starts more games. Esc stops it.</small></div><label class="sw"><input type="checkbox" id="auto"><i></i></label></div>'
+'<div class="field"><div><span>Game limit</span><small>Blank runs until you stop it. Counts active games.</small></div><input id="limit" class="short" type="text" inputmode="numeric" placeholder="Unlimited"></div>'
+'<div class="field"><div><span>Concurrent games</span><small>The panel switches rooms to play each one.</small></div><input id="width" class="short" type="number" min="1" step="1" value="1"></div>'
+'</div>'
+'<div class="card"><details id="account"><summary>Registered bot account</summary>'
+'<p>Use a Showdown-registered bot account only. Request one with /ht → Something else → I want to register my bot.</p>'
+'<div class="field col"><div><span>Bot username</span><small>Must match the account you are logged in as.</small></div><input type="text" id="name" placeholder="Registered bot username" autocomplete="off" spellcheck="false"></div>'
+'<div class="field"><div><span>I confirm this bot is registered</span><small>Checked against your local username, not the server registry.</small></div><label class="sw"><input type="checkbox" id="ok"><i></i></label></div>'
+'</details></div>'
+'<div class="callout info">Stop does not undo a submitted turn, an accepted challenge or a pending search. Cancel those in Showdown itself.</div>'
+'</section>'
// Dex
+'<section class="tab" data-tab="dex"><div class="card"><h3><span id="dexTitle">Random Battle sets</span><span class="pctpill" id="dexCount"></span></h3><input id="find" type="text" placeholder="Search Pokémon…" spellcheck="false" autocomplete="off"><div id="results" class="res"></div></div></section>'
// Log
+'<section class="tab" data-tab="log"><div class="card"><h3>Decision log<span class="btns"><button class="btn" id="clearLog">Clear</button><button class="btn primary" id="export" title="Download the log as JSON">Save</button></span></h3><div id="history" class="log"></div></div>'
+'<div class="callout info">Up to 300 turns are kept until the page reloads. Save them before you close Showdown.</div></section>'
// Settings
+'<section class="tab" data-tab="settings">'
+'<input type="text" id="setFind" class="search" placeholder="Search settings…" spellcheck="false" autocomplete="off">'
+card('Engines<button class="btn ghost" id="ping">Test</button>','<small id="pingInfo" class="note">Both engines run only on this computer. The search is built in. Gladion needs Start Gladion.cmd.</small>'
 +'<div class="sub">Search · OU, UU, RU</div>'
 +toggle('search','Use the search','Built in, nothing to install. Simulates thousands of turns with pmariglia\'s poke-engine, guessing foe sets from Smogon usage stats. Off uses the calculator.')
 +'<div class="field col"><div><span>Formats</span><small>Each tier uses its own usage stats.</small></div>'+checks('searchFormats',[['gen9ou','OU'],['gen9uu','UU'],['gen9ru','RU']])+'</div>'
 +slider('searchMs','Search time','Longer searches play better. It runs on up to '+SAMPLES+' CPU cores at once. Showdown gives about 10 seconds a turn on top of your bank.',[300,8000,100],'ms')
 +'<div class="sub">Gladion · Random Battle</div>'
 +toggle('neural','Use Gladion 1.1','Neural policy ranks every legal action in Random Battle. Off uses the calculator only.','neural')
 +toggle('tera','Allow model Tera','Lets Gladion pick Terastallize plays.','tera')
 +toggle('backup','Calculator if offline','In automated mode, plays the calculator pick when the engine is unavailable.','backup')
 +slider('timeout','Response timeout','How long to wait for Gladion before falling back.',[800,6000,100],'ms')
 +slider('minConfidence','Minimum confidence','For both engines. Below this, the calculator pick is used instead. Off always trusts the engine.',[0,90,5],'%')
 +slider('ranks','Ranked actions shown','',[1,6,1],'')
 +toggle('showCalc','Compare with calculator','Shows whether the calculator agrees with the engine.')
 +toggle('showEval','Show position eval','Gladion\'s value head: expected outcome, not a win chance.'),
 'search,searchFormats,searchMs,neural,tera,backup,timeout,minConfidence,ranks,showCalc,showEval')
+card('Battle overlay',toggle('overlay','Show on the battle','Small marks on Showdown\'s own buttons. Alt+O toggles them.')
 +toggle('overlayTurnOnly','Only while you choose','Hides the marks while the turn plays out.')
 +checks('hud',[['damage','Damage on moves'],['pick','Line under the pick'],['ranks','Engine ranks'],['switches','Switch-in damage'],['foe','Foe set'],['speed','Speed check'],['threat','Top threat']])
 +slider('overlayOpacity','Overlay opacity','',[30,100,1],'%')+slider('overlayScale','Overlay size','',[70,130,5],'%'),
 'overlay,overlayTurnOnly,hud,overlayOpacity,overlayScale')
+card('Theme','<div class="themes" id="themes">'+themeTiles+'</div>'
 +'<div class="field col"><div><span>Accent</span></div><div class="swatches" id="swatches">'+accents+'</div></div>'
 +toggle('linkAccent','Accent follows theme','Picking a theme also picks its matching accent.'),
 'theme,accent,customAccent,linkAccent')
+card('Particles',toggle('particles','Ambient particles','Slow, calm motion behind the panel. Pauses when the panel is collapsed or hidden.')
 +dropdown('particleStyle','Style','',PSTYLES)
 +slider('particleDensity','Amount','',[5,100,5],'%')+slider('particleSpeed','Speed','',[5,100,5],'%')
 +toggle('stars','Twinkling stars','')+toggle('shooting','Shooting stars','A rare streak every few seconds.')+toggle('glow','Soft glow','Particles add light instead of paint.'),
 'particles,particleStyle,particleDensity,particleSpeed,stars,shooting,glow')
+card('Panel',seg('density','Density','',[['cozy','Cozy'],['compact','Compact']])
 +seg('dock','Snap to side','',[['right','Right'],['left','Left']])
 +slider('width','Panel width','You can also drag the panel\'s inner edge.',[300,560,4],'px')
 +slider('scale','Scale','',[80,130,5],'%')+slider('opacity','Opacity','',[60,100,1],'%')
 +toggle('blur','Frosted glass','Blurs the battle behind the panel.')+toggle('motion','Animations','Bars, cards and particles move.')
 +toggle('sprites','Pokémon icons','Uses Showdown\'s own icon sheet.')+toggle('autoHide','Collapse outside battles','Opens again when a battle starts.'),
 'density,dock,width,scale,opacity,blur,motion,sprites,autoHide')
+card('Battle view sections',checks('sections',[['moves','Your moves'],['threats','Opponent threats'],['sets','Likely sets'],['field','Field and hazards'],['teams','Team overview']]),'sections')
+card('Automation',slider('thinkMs','Think time','Minimum wait before submitting a choice.',[300,6000,50],'ms')
 +slider('jitter','Random extra delay','Adds up to this much on top, so turns feel less mechanical.',[0,4000,50],'ms')
 +toggle('timerAware','Watch the turn timer','When Showdown\'s timer is on, each search uses at most 40% of the time left.')
 +toggle('stallGuard','Never stall a turn','If nothing is sent 15 seconds into a turn, plays the calculator\'s pick, or the first legal choice.'),'thinkMs,jitter,timerAware,stallGuard')
+card('Controls',toggle('hotkeys','Alt + 1–4 picks a move','Works outside chat and text boxes.')
 +toggle('toggleKey','Alt + T collapses the panel','')+toggle('overlayKey','Alt + O toggles the overlay','')
 +'<small>Escape always stops automated play.</small>','hotkeys,toggleKey,overlayKey')
+'<div class="card"><h3>Your settings</h3><div class="btns grid2"><button class="btn" id="exportSettings">Export</button><button class="btn" id="importSettings">Import</button><button class="btn" id="resetPos">Reset position</button><button class="btn danger" id="resetAll">Reset all</button></div><input type="file" id="importFile" accept="application/json,.json" hidden></div>'
+'<small class="credits">'+NAME+' '+VERSION+' · Gladion v1.1 by Panure and SlimSeb · poke-engine by pmariglia · Calculations by @smogon/calc · OU, UU and RU sets from Smogon via data.pkmn.cc</small>'
+'</section>'
+'</main>'
+'<footer>'+svg.bolt+'<span id="info" role="status"></span><span id="engine">Waiting for a turn</span></footer></div>'

const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)]
const info=t=>{$('#info').textContent=t;$('#info').title=t}
const fx=particles.create($('#fx'))
const ov=overlay.create()

// ─── Settings binding ────────────────────────────────────────────────────
const getPath=(s,k)=>k.includes('.')?s[k.split('.')[0]][k.split('.')[1]]:s[k]
const patchFor=(k,v)=>k.includes('.')?{[k.split('.')[0]]:{[k.split('.')[1]]:v}}:{[k]:v}
function fmtVal(k,v,unit){
 if((k==='minConfidence'||k==='jitter')&&!v)return 'Off'
 if(unit==='ms'&&v>=1000)return (v/1000).toFixed(2).replace(/\.?0+$/,'')+' s'
 return v+(unit==='%'?'%':unit?' '+unit:'')
}
// ─── Team picker ─────────────────────────────────────────────────────────
// Lists the Teambuilder teams saved for the chosen tier, with each team's Pokémon.
function teamSpecies(t){
 const raw=String(t?.team||'')
 if(!raw.includes('|'))return raw.split(',').map(x=>x.trim()).filter(Boolean).slice(0,6)
 return raw.split(']').map(m=>{const f=m.split('|');return f[1]||f[0]}).filter(Boolean).slice(0,6)
}
let teamsKey=''
function paintTeams(s=S(),force){
 const box=$('#teams');if(!box||isRandom(s.format))return
 const all=(window.Storage?.teams||[]).filter(t=>t&&t.format===s.format)
 const want=s.teams?.[s.format]||'',pick=all.find(t=>t.name===want)?want:all[0]?.name||''
 const key=s.format+'|'+pick+'|'+all.map(t=>t.name+':'+t.team?.length).join()+'|'+!!session
 if(key===teamsKey&&!force)return
 teamsKey=key
 $('#teamNote').textContent=all.length?'Your Teambuilder teams for '+FORMATS[s.format].label+'. Tap one to use it.':'No '+FORMATS[s.format].label+' teams in your Teambuilder yet. Build one there and it shows up here.'
 box.innerHTML=all.map((t,i)=>'<button class="teamcard'+(t.name===pick?' on':'')+'" role="option" aria-selected="'+(t.name===pick)+'" data-team="'+i+'"'+(session?' disabled':'')+'><span class="tn">'+esc(t.name||'Untitled')+'</span><span class="tm">'+teamSpecies(t).map(n=>S().sprites?V.icon(n):'<i>'+esc(n.slice(0,3))+'</i>').join('')+'</span></button>').join('')
 box.onclick=e=>{const b=e.target.closest('[data-team]');if(!b||session)return;const t=all[+b.dataset.team];if(t){settings.set({teams:{[s.format]:t.name}});info(FORMATS[s.format].label+' team: '+(t.name||'Untitled'))}}
}

function syncControls(s=S()){
 for(const el of $$('[data-k]')){
  const v=getPath(s,el.dataset.k)
  if(el.type==='checkbox')el.checked=!!v
  else if(el.type==='range'){el.value=v;el.style.setProperty('--p',(100*(v-el.min)/(el.max-el.min))+'%');const o=root.querySelector('output[data-for="'+el.dataset.k+'"]');if(o)o.textContent=fmtVal(el.dataset.k,v,el.dataset.unit)}
 }
 for(const el of $$('[data-sel]'))el.value=s[el.dataset.sel]
 for(const el of $$('[data-txt]'))if(root.activeElement!==el)el.value=s[el.dataset.txt]
 for(const g of $$('[data-seg]'))for(const b of g.querySelectorAll('button'))b.setAttribute('aria-pressed',String(s[g.dataset.seg]===b.dataset.v))
 for(const b of $$('[data-accent]'))b.setAttribute('aria-pressed',String(s.accent===b.dataset.accent))
 for(const b of $$('[data-theme]'))b.setAttribute('aria-pressed',String(s.theme===b.dataset.theme))
 for(const el of $$('[data-mode]'))el.hidden=el.dataset.mode!==s.mode
 $('#teamRow').hidden=isRandom(s.format)
 paintTeams(s)
 if($('#stWon'))paintRecord()
 $('#formatNote').textContent=isRandom(s.format)?(s.neural?'Gladion':'The calculator')+' with the Random Battle set list. Laddering uses the format picked on Home.':(engineFor(s)==='search'?'The built-in search plays each turn, guessing foe sets from '+FORMATS[s.format].label+' usage stats.':'Calculator with Smogon\'s '+FORMATS[s.format].label+' sets.')+' You need '+({OU:'an',UU:'a',RU:'an'}[FORMATS[s.format].label]||'a')+' '+FORMATS[s.format].label+' team in the Teambuilder.'
 $('#customAccent').value=s.customAccent||settings.accent(s)[0]
 $('#ovBtn').classList.toggle('on',s.overlay)
 const lock=!!session
 for(const el of $$('[data-seg=format] button,[data-seg=mode] button,[data-txt=challengeName],[data-txt=acceptFrom]'))el.disabled=lock
 paintTeams(s,true)
}
function applyLook(s=S()){
 const [a1,a2]=settings.accent(s)
 host.style.setProperty('--a1',a1);host.style.setProperty('--a2',a2)
 host.style.setProperty('--w',s.width+'px');host.style.setProperty('--scale',String(s.scale/100));host.style.setProperty('--alpha',String(s.opacity/100))
 host.setAttribute('theme',s.theme);host.setAttribute('density',s.density)
 host.toggleAttribute('blur',s.blur);host.toggleAttribute('nomotion',!s.motion)
 fxPaint(s)
}
function fxPaint(s=S()){
 const [c1,c2]=settings.accent(s)
 const on=s.particles&&s.motion&&!host.hasAttribute('mini')
 $('#fx').hidden=!s.particles
 fx.configure({style:settings.particleStyle(s),density:s.particleDensity,speed:s.particleSpeed,c1,c2,stars:s.stars,shooting:s.shooting,glow:s.glow,running:on})
}
for(const el of $$('[data-k]')){
 el.addEventListener(el.type==='range'?'input':'change',()=>{
  const v=el.type==='checkbox'?el.checked:Number(el.value)
  settings.set(patchFor(el.dataset.k,v))
 })
}
for(const el of $$('[data-sel]'))el.onchange=()=>settings.set({[el.dataset.sel]:el.value})
for(const el of $$('[data-txt]'))el.onchange=()=>settings.set({[el.dataset.txt]:el.value.trim()})
for(const g of $$('[data-seg]'))g.onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return
 const k=g.dataset.seg,v=b.dataset.v
 if(k==='dock')return dock(v)
 settings.set({[k]:v})
}
$('#swatches').onclick=e=>{const b=e.target.closest('button[data-accent]');if(b)settings.set({accent:b.dataset.accent})}
$('#themes').onclick=e=>{const b=e.target.closest('[data-theme]');if(!b)return;const t=b.dataset.theme;settings.set({theme:t,...(S().linkAccent?{accent:settings.THEMES[t].accent}:{})})}
$('#customAccent').oninput=e=>settings.set({accent:'custom',customAccent:e.target.value})
for(const b of $$('[data-reset]'))b.onclick=()=>{settings.resetKeys(b.dataset.reset.split(','));info('Section reset to defaults.')}
$('#setFind').oninput=e=>{
 const q=e.target.value.trim().toLowerCase()
 for(const c of $$('[data-tab=settings] .card')){
  let any=!q||c.querySelector('h3')?.textContent.toLowerCase().includes(q)
  for(const f of c.querySelectorAll('.field,.checks label,.themes,.swatches')){const hit=!q||any||f.textContent.toLowerCase().includes(q);f.hidden=!hit;any=any||hit&&!!q}
  c.hidden=!!q&&!any
 }
}
const lookKey=s=>JSON.stringify([s.sprites,s.sections,s.hotkeys,s.ranks,s.showCalc,s.showEval,s.minConfidence])
let lastLook='',lastFormat=S().format
settings.on(s=>{
 applyLook(s);syncControls(s);fit()
 if(lookKey(s)!==lastLook){lastLook=lookKey(s);redraw()}
 if(s.format!==lastFormat){lastFormat=s.format;cache=null;previousRoom='';$('#turn').textContent=fmtLabel();loadBook(s.format);dexInfo()}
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
$('#ovBtn').onclick=()=>{settings.set({overlay:!S().overlay});info(S().overlay?'Battle overlay on.':'Battle overlay off.')}
let autoMini=false
function paintMini(){
 const v=S().collapsed||autoMini
 host.toggleAttribute('mini',v);$('#min').innerHTML=v?svg.max:svg.min
 $('#min').setAttribute('aria-label',v?'Expand':'Collapse');fxPaint()
}
function collapse(v){
 if(!v)autoMini=false
 if(S().collapsed!==v)settings.set({collapsed:v})
 paintMini()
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
function dock(side){
 const w=host.getBoundingClientRect().width||S().width
 const pos={top:S().pos?.top??120,right:side==='left'?Math.max(0,innerWidth-w-16):16}
 settings.set({dock:side,pos});place(pos)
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
 const g=$('#grip'),start=S().width,scale=S().scale/100,left=S().dock!=='left'
 g.setPointerCapture?.(e.pointerId)
 g.onpointermove=v=>{host.style.setProperty('--w',Math.max(300,Math.min(560,start+(left?e.clientX-v.clientX:v.clientX-e.clientX)/scale))+'px')}
 g.onlostpointercapture=()=>{g.onpointermove=null;settings.set({width:parseFloat(host.style.getPropertyValue('--w'))||start})}
}
addEventListener('resize',()=>{const s=S();if(s.pos&&s.dock==='left')dock('left');else place(s.pos)})

// ─── Settings data ───────────────────────────────────────────────────────
function download(name,data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('#exportSettings').onclick=()=>download(NAME+'-settings.json',{movemaster:VERSION,settings:S()})
$('#importSettings').onclick=()=>$('#importFile').click()
$('#importFile').onchange=async e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f||f.size>50000)return info('That file is not a '+NAME+' settings export.')
 try{
  const raw=JSON.parse(await f.text())
  const s=settings.set(settings.sanitize(raw.settings||raw))
  $('#name').value=s.botName;place(s.pos);collapse(s.collapsed);tab('settings')
  info('Settings imported.')
 }catch{info('That file is not a '+NAME+' settings export.')}
}
$('#resetPos').onclick=()=>{settings.set({pos:null,dock:'right'});place(null);info('Panel position reset.')}
let resetArmed=0
$('#resetAll').onclick=()=>{
 if(Date.now()-resetArmed>3000){resetArmed=Date.now();$('#resetAll').textContent='Click again';setTimeout(()=>{$('#resetAll').textContent='Reset all'},3000);return}
 resetArmed=0;$('#resetAll').textContent='Reset all'
 settings.reset(['botName']);place(null);collapse(false);tab('settings');info('Settings reset to defaults.')
}

// ─── Engine status ───────────────────────────────────────────────────────
const gls={gladion:{state:'checking',ms:null,detail:'',checked:-Infinity},search:{state:'checking',ms:null,detail:'',checked:-Infinity}}
const G=(e=engineFor()||'gladion')=>gls[e]
const fmtMs=ms=>ms>=1000?(ms/1000).toFixed(1)+' s':Math.round(ms)+' ms'
function glPaint(){
 const el=$('#gl'),s=S(),e=engineFor(s),g=G()
 const state=!e?'off':cache?.pending?'thinking':g.state
 el.dataset.s=state
 const short=e?ENGINE[e].short:isRandom(s.format)?'Calc':FORMATS[s.format].label+' calc'
 $('#glText').textContent=state==='off'?short:state==='thinking'?(e==='search'?'Searching':'Thinking'):state==='online'?(g.ms!=null?fmtMs(g.ms):short):state==='offline'?short+' offline':'Checking'
 el.title=state==='off'?(isRandom(s.format)?'Gladion is off. Turn it on in Settings.':'The search is off for '+FORMATS[s.format].label+'. Turn it on in the Play tab or Settings.'):g.detail||ENGINE[e].name+' status. Click to check again.'
}
function glSet(state,detail,ms,e){const g=G(e);g.state=state;if(detail!==undefined)g.detail=detail;if(ms!==undefined)g.ms=ms;glPaint()}
let healthToken=0,healthEngine='gladion'
function health(){
 const e=engineFor()||'gladion'
 G(e).checked=Date.now();healthEngine=e
 if(G(e).state!=='online')glSet('checking',undefined,undefined,e)
 window.postMessage({kind:'movemaster.health',token:++healthToken,engine:e},location.origin)
}
$('#gl').onclick=()=>{health();tab('settings')}
$('#ping').onclick=()=>{$('#pingInfo').textContent='Checking '+ENGINE[engineFor()||'gladion'].name+'…';health()}
function healthResult(r,e){
 const E=ENGINE[e]
 if(r?.ok){
  const bits=[E.name+' connected']
  if(Number.isFinite(r.served))bits.push(r.served+' turns served')
  if(Number.isFinite(r.avg_ms))bits.push('avg '+fmtMs(r.avg_ms))
  if(r.legacy)bits.push('older server, update it for live stats')
  $('#pingInfo').textContent=bits.join(' · ')
  glSet('online',bits.join(' · '),Number.isFinite(r.avg_ms)?r.avg_ms:G(e).ms,e)
 }else{
  $('#pingInfo').textContent=E.name+' isn\'t reachable. Run '+E.start+' and wait for Ready.'
  glSet('offline',E.name+' is not running. Start it with '+E.start+'.',undefined,e)
 }
}

// ─── Smogon sets for OU, UU and RU ───────────────────────────────────────
const books={},bookState={},usage={},retryAt={}
const RETRY=60000
let setsToken=0
function loadBook(format){
 if(isRandom(format)||books[format]||bookState[format]==='loading'||Date.now()<(retryAt[format]||0))return
 // After a failed download, wait before trying again
 retryAt[format]=Date.now()+RETRY
 bookState[format]='loading';dexInfo()
 window.postMessage({kind:'movemaster.sets',token:++setsToken,format},location.origin)
 setTimeout(()=>{if(bookState[format]==='loading'){bookState[format]='failed';dexInfo()}},15000)
}
function setsResult(token,r){
 const format=S().format
 if(token!==setsToken||isRandom(format))return
 if(r?.usage&&typeof r.usage==='object')usage[format]=r.usage
 if(r?.sets){books[format]=convert(r.sets);bookState[format]=Object.keys(books[format]).length?'ready':'failed'}
 else bookState[format]='failed'
 // Only new data is worth a fresh read. Dropping the cache on a failure would throw away the running search.
 if(r?.sets||r?.usage)cache=null
 dexInfo()
}
const bookFor=f=>isRandom(f)?db:books[f]||null
const usageFor=f=>isRandom(f)?null:usage[f]||null
function dexInfo(){
 const f=S().format,b=bookFor(f)
 $('#dexTitle').textContent=isRandom(f)?'Random Battle sets':'Smogon '+FORMATS[f].label+' sets'
 $('#dexCount').textContent=b?Object.keys(b).length+' forms':bookState[f]==='loading'?'Loading…':'Unavailable'
 $('#find').dispatchEvent(new Event('input'))
}

// ─── Decision log ────────────────────────────────────────────────────────
let records=[]
$('#export').onclick=()=>download(NAME+'-decisions.json',records)
$('#clearLog').onclick=()=>{records=[];showHistory()}
function record(rid,x,pick){
 const row={game:rid.split('-').pop(),format:S().format,turn:x.turn,request:x.rq,forced:x.forced,me:status(x.me),foe:status(x.foe),reveals:x.foe.moves,entry:x.history?.entry,engine:$('#engine').textContent,choice:pick.label,reason:pick.why,original:pick.original,confidence:pick.prob,ranked:cache.ranked,submitted:false}
 cache.log=row;records.push(row);if(records.length>300)records.shift()
 showHistory()
}
function showHistory(){
 $('#logCount').textContent=records.length
 $('#history').innerHTML=records.length?records.slice(-40).reverse().map(r=>'<div class="ln"><span class="tag '+(r.submitted?'good':'info')+'">'+(r.submitted?'Played':'Hint')+'</span><b title="'+esc(r.reason||'')+'">'+esc(r.choice)+(r.original?' <small>was '+esc(r.original)+'</small>':'')+'</b><small>#'+esc(r.game)+' · T'+esc(r.turn)+'</small></div>').join(''):'<div class="empty-state">'+svg.ball+'<small>Decisions appear here as you play.</small></div>'
}

// ─── Bot session ─────────────────────────────────────────────────────────
let last='',lastChoice='',lastSwitch=-20,bound='',cache=null,previousRoom='',session,leadSent=''
function lock(v){$('#width').disabled=$('#limit').disabled=v;syncControls()}
// ─── Record ──────────────────────────────────────────────────────────────
// Wins and losses for each tier, from games the bot played. Kept in this browser only.
const RECORD='movemaster.record.v1'
const records_=()=>{try{return JSON.parse(localStorage.getItem(RECORD))||{}}catch{return {}}}
function resultOf(r){
 const lines=r?.battle?.stepQueue||[]
 const end=[...lines].reverse().find(l=>typeof l==='string'&&/^\|(win|tie)(\||$)/.test(l))
 if(!end)return null
 if(end.startsWith('|tie'))return 't'
 return id(end.slice(5))===user()?'w':'l'
}
function tally(format,r){
 const res=resultOf(r);if(!res)return
 const all=records_(),f=all[format]||{w:0,l:0,t:0};f[res]++;all[format]=f
 try{localStorage.setItem(RECORD,JSON.stringify(all))}catch{}
 paintRecord()
}
function paintRecord(){
 const s=S(),f=records_()[s.format]||{w:0,l:0,t:0},n=f.w+f.l
 $('#stWon').textContent=f.w;$('#stLost').textContent=f.l;$('#stRate').textContent=n?Math.round(100*f.w/n)+'%':'–'
 $('#stRateLabel').textContent='Win rate · '+(FORMATS[s.format].random?'Randoms':FORMATS[s.format].label)
}
$('#resetRecord').onclick=()=>{const all=records_();delete all[S().format];try{localStorage.setItem(RECORD,JSON.stringify(all))}catch{};paintRecord();info('Record reset for '+fmtLabel())}

// ─── Ready check ─────────────────────────────────────────────────────────
// Everything automated play needs, with what to do about anything missing.
function checks_(){
 const s=S(),random=isRandom(s.format),e=engineFor(s),out=[]
 const add=(state,label,detail)=>out.push({state,label,detail})
 add(user()?'ok':'bad','Logged in to Showdown',user()?'As '+user():'Log in on Showdown first.')
 add(window.app?.rooms?'ok':'bad','Classic Showdown client',window.app?.rooms?'':'Open play.pokemonshowdown.com in the classic client.')
 add(allowed()?'ok':'bad','Bot account confirmed',allowed()?'':'Confirm it under Registered bot account below.')
 if(!random){
  const all=(window.Storage?.teams||[]).filter(t=>t&&t.format===s.format),want=s.teams?.[s.format]
  const t=all.find(t=>t.name===want)||all[0]
  add(t&&window.app?.sendTeam?'ok':'bad',FORMATS[s.format].label+' team',!window.app?.sendTeam?'Needs the classic Showdown client to send a team.':t?(t.name||'Untitled'):'Build one in the Teambuilder, then pick it above.')
 }
 if(e){const g=G(e);add(g.state==='online'?'ok':g.state==='offline'?'warn':'wait',e==='search'?'Search engine':'Gladion',g.state==='online'?(g.ms!=null?'Last turn '+fmtMs(g.ms):'Ready'):g.state==='offline'?(e==='search'?'Not responding. Reload the extension. The calculator plays meanwhile.':'Not running. Start Gladion.cmd. The calculator plays meanwhile.'):'Checking')}
 else add('info','Engine',random?'Gladion is off, so the calculator plays.':'The search is off for '+FORMATS[s.format].label+', so the calculator plays.')
 if([...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible))add('warn','Showdown popup open','Close it so the bot can act.')
 return out
}
let readyKey=''
function paintReady(){
 const c=checks_(),k=JSON.stringify(c);if(k===readyKey)return;readyKey=k
 $('#ready').innerHTML=c.map(r=>'<div class="rd '+r.state+'"><i></i><span>'+esc(r.label)+'</span><small>'+esc(r.detail||'')+'</small></div>').join('')
}

function botStats(){
 const s=session
 $('#botDot').hidden=!s
 if(!s)return
 $('#stDone').textContent=s.count;$('#stLive').textContent=s.live.size;$('#stLimit').textContent=s.limit===Infinity?'∞':s.limit
}
function stop(t){
 $('#auto').checked=false;bound='';previousRoom='';cache=null
 const old=session;session=null;lock(false)
 if(old){old.cancel();$('#progress').textContent=old.summary();$('#stDone').textContent=old.count;$('#stLive').textContent=0}
 botStats();info(t)
}
$('#stop').onclick=()=>stop('Stopped. Already submitted choices remain in Showdown.')
const roleList=roles=>roles.map(r=>'<details class="role"><summary><b>'+esc(r.role)+'</b><span class="pctpill">'+esc(r.pct)+'%</span></summary><p>'+esc(r.detail)+'</p></details>').join('')
$('#find').oninput=e=>{
 const q=id(e.target.value),book=bookFor(S().format)
 if(!book){$('#results').innerHTML=q?'<p class="muted">'+(bookState[S().format]==='loading'?'Loading Smogon sets…':'Smogon sets could not be downloaded. Check your connection and reload Showdown.')+'</p>':'';return}
 $('#results').innerHTML=q?Object.keys(book).filter(n=>id(n).includes(q)).sort((a,b)=>(id(b)===q)-(id(a)===q)).slice(0,8).map(n=>'<div class="dexmon"><div class="who">'+(S().sprites?V.icon(n):'')+'<div class="nm"><b>'+esc(n)+'</b><small>Level '+esc(book[n].level)+'</small></div><span style="flex:1"></span>'+V.typesOf({name:n}).map(t=>V.badge(t,true)).join('')+'</div>'+roleList(book[n].sets)+(book[n].watch?'<small>'+esc(book[n].watch)+'</small>':'')+'</div>').join('')||'<p class="muted">No matching forms.</p>':''
}
const user=()=>id(window.app?.user?.get?.('userid')||window.app?.user?.get?.('name')||window.PS?.user?.userid||document.querySelector('#userbar .username,.userbar .username')?.textContent||'')
const allowed=()=>$('#ok').checked&&user()&&user()===id($('#name').value)
for(const el of [$('#name'),$('#ok')])el.oninput=()=>stop('Check the registered username before enabling.')
$('#name').onchange=()=>settings.set({botName:$('#name').value.trim()})
$('#auto').onchange=()=>{
 if(!$('#auto').checked)return stop('Stopped. Check Showdown for pending searches and challenges.')
 if(!allowed()){tab('bot');$('#account').open=true;return stop('Confirm the registered bot username before enabling.')}
 const s=S(),raw=$('#limit').value.trim(),width=Number($('#width').value)
 if(raw&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)||+raw<1)||!Number.isSafeInteger(width)||width<1)return stop('Enter positive whole numbers or leave Game limit blank.')
 const blocker=checks_().find(c=>c.state==='bad');if(blocker)return stop(blocker.label+': '+blocker.detail)
 if(s.mode==='challenge'&&!id(s.challengeName))return stop('Enter the username to challenge first.')
 if(s.mode==='challenge'&&id(s.challengeName)===user())return stop('You can\'t challenge your own account.')
 bound=user();session=new Session(raw?Number(raw):Infinity,width,{format:s.format,label:fmtLabel(s.format),random:isRandom(s.format),mode:s.mode,target:s.challengeName,allow:s.acceptFrom,team:s.teams?.[s.format]||''});lock(true)
 session.onDone=(id,r)=>tally(s.format,r)
 cache=null;previousRoom='';records=[];showHistory();botStats()
 info({ladder:'Automated mode on. Searching ',accept:'Automated mode on. Accepting challenges in ',challenge:'Automated mode on. Challenging '+s.challengeName+' in '}[s.mode]+fmtLabel(s.format)+'. Esc stops it.')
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
 const candidates=[...document.querySelectorAll('[id^="room-battle-'+S().format+'-"]')].filter(visible)
 return candidates.find(el=>location.pathname==='/'+el.id.slice(5))||(candidates.length===1?candidates[0]:null)
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){stop('Stopped. Check Showdown for any pending search or challenge.');return}
 if(!e.isTrusted||!e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest?.('textarea,input,select,[contenteditable=true]')||['INPUT','SELECT','TEXTAREA'].includes(root.activeElement?.tagName))return
 const k=e.key.toLowerCase()
 if(S().toggleKey&&k==='t'){e.preventDefault();collapse(!host.hasAttribute('mini'));return}
 if(S().overlayKey&&k==='o'){e.preventDefault();$('#ovBtn').click();return}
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
 if(c.preview)return buildPreview(c)
 if(!x.me.name&&!x.foe.name)return idle('Waiting for active Pokémon','The panel fills in once both sides are on the field.')
 let h=''
 if(x.limited)h+='<div class="callout">Limited log view. Automation is paused for this battle.</div>'
 if(!isRandom(s.format)&&!bookFor(s.format))h+='<div class="callout">'+(bookState[s.format]==='loading'?'Loading Smogon sets. Estimates use neutral spreads until then.':'Smogon sets are unavailable, so foe estimates use neutral spreads.')+'</div>'
 h+='<div class="vs">'+V.fighter(x.me,'me',o)+V.fighter(x.foe,'foe',o)+'</div>'
 if(a){
  h+='<div class="card">'+V.speedStrip(a,x)+'</div>'
  if(x.history?.entry)h+='<div class="callout">'+esc(x.history.entry==='switch'?'Opponent switched in by choice. Check coverage and immunities.':'Entry: '+x.history.entry)+'</div>'
  if(sec.moves&&!x.forced&&a.attacks.length)h+='<div class="card"><h3>Your moves<small>vs '+esc(x.foe.name)+' at '+V.pct(x.foe.hp)+'%</small></h3><div class="mvs">'+a.attacks.map(([m,d],i)=>V.dmgRow(m,d,x.foe.hp,{key:s.hotkeys?i+1:null,pos:i})).join('')+'</div></div>'
  if(sec.threats){
   const book=bookFor(s.format)||db,watch=book[find(book,x.foe.name)]?.watch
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
function buildPreview(c){
 const o={sprites:S().sprites}
 let h='<div class="card"><h3>Team Preview</h3><small>Their team</small>'+V.team(c.foes.map(n=>[n,100,'']),o,'')
 h+='<small style="display:block;margin-top:8px">Your leads, best first</small><div class="mvs">'
 h+=c.leads.slice(0,6).map((l,i)=>'<div class="mv'+(i===0?' hot':'')+'"><div class="mv-top">'+(o.sprites?V.icon(l.name):'')+'<span class="mv-name">'+esc(l.name)+'</span><span class="num">'+(l.score>0?'+':'')+Math.round(l.score)+'</span></div></div>').join('')
 return h+'</div></div>'
}
function redraw(){
 if(cache?.x)render(buildLive(cache))
 renderRec()
}
function probs(result){
 if(result.policy==='visits'){const t=result.choices.reduce((a,c)=>a+Math.max(0,Number(c.score)||0),0)||1;return result.choices.map(c=>Math.max(0,Number(c.score)||0)/t)}
 const sc=result.choices.map(c=>Number(c.score)||0),max=Math.max(...sc),ex=sc.map(v=>Math.exp(v-max)),sum=ex.reduce((a,b)=>a+b,0)||1
 return ex.map(v=>v/sum)
}
function renderRec(){
 const el=$('#rec'),c=cache,s=S()
 if(c?.preview){
  const e=c.engineLead,l=c.leads[0],first=s.lead==='first'
  el.innerHTML=e||l||c.pending?'<div class="rec'+(e?'':c.pending?' wait':' calc')+'"><div class="rec-top">'+(e&&e.prob!=null?V.ring(100*e.prob,'Confidence'):'')+'<div class="rec-main"><small>'+(e?'Search lead':c.pending?'Search':'Suggested lead')+'</small><strong>'+esc(e?e.name:c.pending?'Searching…':l.name)+'</strong></div></div><div class="rec-why">'+esc(first?'Automated play leads with your first slot (Play tab).':e?'Chosen by the search at Team Preview.':c.pending?'Calculator leans '+(l?.name||'your first slot')+'.':l.why)+'</div></div>':''
  return
 }
 if(!c?.x||!c.opts?.length||!c.x.participant){el.innerHTML='';return markHot()}
 let h=''
 const n=c.neuralPick,calc=c.calc
 if(n&&c.neural){
  const conf=n.prob!=null?n.prob*100:null
  h+='<div class="rec"><div class="rec-top">'+(conf!=null?V.ring(conf,'Confidence'):'')+'<div class="rec-main"><small>'+esc(ENGINE[c.engine]?.short||'Engine')+' pick'+(c.ms!=null?' · '+esc(fmtMs(c.ms)):'')+'</small><strong>'+esc(n.label)+'</strong></div></div>'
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
  h+='<div class="rec wait"><div class="rec-main"><small>'+esc(ENGINE[c.engine]?.short||'Engine')+'</small><strong>'+(c.engine==='search'?'Searching…':'Thinking…')+'</strong></div>'+(calc?'<div class="rec-why">Calculator leans <b>'+esc(calc.label)+'</b></div>':'')+'</div>'
 }else if(c.pick){
  const label=c.lowConf?'Calculator pick · '+(ENGINE[c.engine]?.short||'engine')+' under '+s.minConfidence+'% sure':!isRandom(s.format)?'Calculator pick · '+FORMATS[s.format].label:'Calculator pick'
  h+='<div class="rec calc"><div class="rec-main"><small>'+esc(label)+'</small><strong>'+esc(c.pick.label)+'</strong></div><div class="rec-why">'+esc(c.pick.why)+'</div></div>'
 }
 el.innerHTML=h
 markHot()
}
function markHot(){
 const p=cache?.pick
 for(const m of root.querySelectorAll('#live .mv[data-pos]'))m.classList.toggle('hot',!!p&&p.type==='move'&&String(p.pos)===m.dataset.pos)
}
// How hard the foe's best hit lands on each Pokémon you could switch to.
function switchInfo(x,a,opts){
 if(!a)return null
 const out={},mid=d=>{const r=V.range(d);return r?(r[0]+r[1])/2:0}
 for(const o of opts){
  if(o.type!=='switch')continue
  const p=x.side[o.pos]
  if(!p?.hp)continue
  try{const q=analyze({...x,me:{...p,boosts:{}}});out[o.pos]={hit:Math.max(0,...q.incoming.map(([,d])=>mid(d))),hp:p.hp}}catch{}
 }
 return out
}
function paintOverlay(el){
 const s=S()
 if(!el||!cache?.x||cache.preview||!s.overlay){ov.clear();return}
 ov.update({settings:s,accent:settings.accent(s),el,x:cache.x,a:cache.a,opts:cache.opts,pick:cache.pick,ranked:cache.neural?cache.ranked:null,switchInfo:cache.switchInfo})
}

// Whether this request has waited too long. Timed from the request, not the cache, so repeated fresh reads can't hold it off.
function stalled(st,room){
 if(!st)return false
 const req=room.request||room.battle?.request
 if(st.waitReq!==req){st.waitReq=req;st.waitSince=Date.now()}
 return S().stallGuard&&Date.now()-st.waitSince>Math.max(15000,(cache?.timeout||0)+8000)
}

// ─── Team Preview ────────────────────────────────────────────────────────
function preview(el,room,rid,st){
 const buttons=[...el.querySelectorAll('button[name=chooseTeamPreview]')].filter(b=>visible(b)&&!b.disabled)
 if(!buttons.length)return false
 // With Illusion on the team, Showdown asks for the whole order. The lead is chosen, so keep the rest as they are.
 if($('#auto').checked&&st&&allowed()&&room.choice?.done>0&&!room.choice.waiting&&st.sent===(room.request||room.battle?.request)){buttons[0].click();return true}
 const s=S(),engine=engineFor(s)
 const x=read(room,el,isRandom())
 const far=room?.battle?.farSide||room?.battle?.yourSide
 const foes=(far?.pokemon||[]).map(p=>p.speciesForme||p.species?.name||p.name).filter(Boolean)
 const key='preview|'+engine+'|'+rid+'|'+foes.join()+'|'+(x?.side||[]).map(p=>p.name).join()
 if(cache?.key!==key){
  const leads=x?rankLeads({...x,book:bookFor(s.format)},foes):[]
  cache={key,preview:true,req:room.request||room.battle?.request,leads,foes,x,engine,since:Date.now(),delay:s.thinkMs+Math.random()*s.jitter,token:++serial,timeout:waitFor(engine,s)}
  // The search also picks the lead at Team Preview.
  const pkt=engine==='search'&&searchPacket(room,s,true)
  if(pkt?.ms)cache.timeout=pkt.ms+2500
  if(pkt){cache.pending=true;window.postMessage({kind:'movemaster.ask',token:serial,packet:pkt,engine,timeout:Math.max(600,cache.timeout-150)},location.origin)}
  render(buildLive(cache));renderRec();ov.clear();glPaint()
  $('#turn').textContent='Team Preview · '+FORMATS[s.format].label
 }
 if(cache.result){
  const top=cache.result.choices.find(c=>c.type==='switch'&&x?.side?.[c.pos])
  if(top){const pr=probs(cache.result);cache.engineLead={pos:top.pos,name:x.side[top.pos].name,prob:pr[cache.result.choices.indexOf(top)]};glSet('online',undefined,Number(cache.result.ms)||G(engine).ms,engine)}
  cache.result=null;renderRec();render(buildLive(cache))
 }
 const late=stalled(st,room)
 if(cache.pending&&!late&&Date.now()-cache.since<=cache.timeout)return true
 if(cache.pending){cache.pending=false;renderRec();glPaint()}
 if($('#auto').checked&&st&&allowed()&&leadSent!==key&&(late||Date.now()-cache.since>cache.delay)){
  const pos=s.lead==='first'?0:cache.engineLead?cache.engineLead.pos:cache.leads.length?cache.leads[0].pos:0
  const b=buttons.find(b=>Number(b.value)===pos)||buttons[0]
  leadSent=key;Object.assign(st,{sent:room.request||room.battle?.request,rqid:room.request?.rqid})
  info('Leading with '+(x?.side?.[pos]?.name||'slot '+(pos+1))+' · Esc to stop');b.click()
 }
 return true
}

// ─── Turn loop ───────────────────────────────────────────────────────────
function tick(){
 const el=current(),auto=$('#auto'),rid=el?.id.slice(5),s=S(),random=isRandom(s.format)
 if(bound&&(!allowed()||user()!==bound))return stop('Account changed. Automation stopped.')
 if(session){
  const state=session.update(Date.now(),rid,[...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible))
  $('#progress').textContent=session.summary()+(session.notice?' · '+session.notice:'')
  botStats()
  if(state.stop)return stop(state.stop)
  if(state.changing||el&&!el.isConnected)return
 }
 if(engineFor(s)&&Date.now()-G().checked>(G().state==='online'?30000:8000))health()
 if(!random)loadBook(s.format)
 if(S().tab==='bot'){paintTeams(s);paintReady()}
 const wantMini=s.autoHide&&!el
 if(wantMini!==autoMini){autoMini=wantMini;paintMini()}
 if(!el){
  $('#turn').textContent=fmtLabel()
  render(idle('No battle open','Open a '+fmtLabel()+' battle, or start automated play in the Play tab.'))
  $('#rec').innerHTML='';$('#engine').textContent='Waiting for a turn';$('#engine').className=''
  previousRoom='';cache=null;glPaint();ov.clear()
  return
 }
 const room=roomFor(rid),st=session?.live.get(rid)
 if(previousRoom!==rid){previousRoom=rid;lastSwitch=st?.lastSwitch??-20;lastChoice=st?.lastChoice||'';cache=null;if(st)st.waitReq=null}
 if(finished(room)){$('#turn').textContent='Battle finished';ov.clear();return}
 if(st&&room.battlePaused)return
 if(st&&room.battle?.atQueueEnd===false&&!room.battlePaused){room.battle.seekTurn?.(Infinity);return}
 if(!random&&preview(el,room,rid,st))return
 const x=read(room,el,random)||fallback(el)
 if(x.ended||el.querySelector('button[name=instantReplay],button[name=saveReplay]')&&/won the battle!/.test(el.textContent)){
  $('#turn').textContent='Battle finished';ov.clear();return
 }
 const book=bookFor(s.format)
 if(!random)x.book=book||{}
 $('#turn').textContent='Turn '+(x.turn||'—')+(random?'':' · '+FORMATS[s.format].label)+(x.forced?' · Switch in':'')
 const opts=choices(el)
 if(opts.length&&x.participant&&!x.wait&&x.foe.name&&x.me.name&&x.bench)x.history=remember(rid,x,el)
 const engine=engineFor(s),neuralOn=!!engine
 const key=[engine,s.tera,!!book].join()+rid+'|'+JSON.stringify({...x,book:undefined})+'|'+opts.map(o=>o.type+o.pos)
 if(cache?.key!==key){
  let a,pick,error=false
  const known=x.foe.name&&x.me.name&&(random?lookup(x.foe.name):true)
  if(known){
   try{
    a=analyze(x)
    if(!x.limited&&x.participant&&opts.length&&!x.wait)pick=plan(x,a,opts,x.turn-lastSwitch>2)
   }catch{a=undefined;pick=undefined;error=true}
  }else if(x.foe.name&&x.me.name)error=true
  if(x.forced&&!pick&&x.participant){const sw=opts.find(o=>o.type==='switch'&&x.side[o.pos]?.hp>0);if(sw)pick={...sw,label:x.side[sw.pos].name,why:'Required replacement'}}
  cache={key,pick,calc:pick,a,x,opts,error,since:Date.now(),delay:s.thinkMs+Math.random()*s.jitter,token:++serial}
  if(s.overlay&&s.hud.switches)cache.switchInfo=switchInfo(x,a,opts)
  render(buildLive(cache))
  const pkt=neuralOn&&x.participant&&!x.wait&&opts.length&&(engine==='search'?searchPacket(room,s):packet(room))
  cache.engine=engine;cache.req=room.request||room.battle?.request;cache.timeout=pkt?.ms?pkt.ms+2500:waitFor(engine,s)
  $('#engine').textContent=!engine?'Calculator'+(random?'':' · '+FORMATS[s.format].label):!opts.length?'Waiting for turn':!pkt?'No protocol data · calculator':engine==='search'?'Searching…':'Evaluating locally…'
  if(pkt){
   cache.pending=true
   window.postMessage({kind:'movemaster.ask',token:serial,packet:pkt,engine,timeout:Math.max(600,cache.timeout-150)},location.origin)
  }
  renderRec();glPaint()
 }
 paintOverlay(el)
 const late=stalled(st,room)
 if(cache.pending&&!late&&Date.now()-cache.since<=cache.timeout)return
 if(cache.pending){cache.pending=false;$('#engine').textContent='Model timeout · calculator';renderRec();glPaint()}
 if(cache.result){
  const chk=el.querySelector('input[name=terastallize]'),canTera=s.tera&&chk&&!chk.disabled
  const pr=probs(cache.result)
  cache.ranked=cache.result.choices.map((c,i)=>({action:c.type==='move'?x.me.moves[c.pos]:x.side[c.pos]?.name,type:c.type,tera:c.tera,score:c.score,prob:pr[i],blocked:c.tera&&!canTera?'Tera not allowed':!opts.some(o=>o.type===c.type&&o.pos===c.pos)?'Not available':''}))
  cache.ms=cache.result.ms;cache.value=Number(cache.result.value)
  const neural=select(cache.result,opts,x.me,x.side,canTera,x,cache.a,ENGINE[cache.engine].name)
  if(neural){
   const at=cache.result.choices.findIndex(c=>c.type===neural.type&&c.pos===neural.pos&&!!c.tera===!!neural.tera)
   neural.prob=at>=0?pr[at]:null
   cache.neuralPick=neural
   if(s.minConfidence&&neural.prob!=null&&neural.prob*100<s.minConfidence&&cache.calc){
    cache.lowConf=true;$('#engine').textContent='Low confidence · calculator'
   }else{
    cache.neural=true;cache.pick=neural
    $('#engine').textContent=ENGINE[cache.engine].short+' online'
   }
  }else $('#engine').textContent='No matching action · calculator'
  cache.result=null
  renderRec();paintOverlay(el)
 }
 const backup=neuralOn&&!cache.neural&&!cache.lowConf
 $('#engine').className=backup&&opts.length?'warn':''
 if(!cache.log&&cache.pick&&opts.length&&x.participant&&!x.wait&&!room?.choice?.waiting&&(!st?.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq))record(rid,x,cache.pick)
 if(backup&&!s.backup&&auto.checked&&opts.length){info(ENGINE[engine].name+' unavailable. Play this turn yourself, or allow the calculator in Settings.');return}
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
 }else if(auto.checked&&opts.length&&!cache.pick&&!s.stallGuard)info('No reliable selection. Choose manually this turn.')
 // Backstop: if nothing has been sent long after the turn began, play the calculator's pick, or the first legal choice
 if(late&&auto.checked&&st&&opts.length&&x.participant&&!x.wait&&!room.choice?.waiting&&allowed()){
  const token=[rid,x.rq??x.turn,x.turn,x.me.name,x.forced].join('|')
  if(token!==lastChoice&&(!st.sent||st.sent!==(room.request||room.battle?.request)||st.rqid!==x.rq)&&![...document.querySelectorAll('.ps-overlay,.ps-popup')].some(visible)){
   const want=cache.calc||cache.pick,o=want&&opts.find(o=>o.type===want.type&&o.pos===want.pos&&visible(o.b)&&!o.b.disabled)||opts.find(o=>visible(o.b)&&!o.b.disabled)
   if(o){
    lastChoice=token;if(o.type==='switch')lastSwitch=x.turn
    Object.assign(st,{lastChoice,lastSwitch,sent:room.request||room.battle?.request,rqid:x.rq})
    info('Turn was stalling, so the '+(want&&o.type===want.type&&o.pos===want.pos?'calculator\'s pick':'first legal choice')+' was played · Esc to stop');o.b.click()
   }
  }
 }
}

// ─── Boot ────────────────────────────────────────────────────────────────
{
 const s=S()
 applyLook(s);syncControls(s);lastLook=lookKey(s)
 $('#name').value=s.botName
 place(s.pos);paintMini();tab(s.tab)
 showHistory();glPaint();loadBook(s.format);dexInfo()
}
info(NAME+' ready · '+fmtLabel())
let ticking=false;function refresh(){if(ticking)return;ticking=true;try{tick()}catch(err){console.warn(NAME,err);info('Reader paused. Use Showdown controls.')}finally{ticking=false}}
window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin)return
 const kind=e.data?.kind
 if(kind==='movemaster.healthResult'){if(e.data.token===healthToken)healthResult(e.data.result,healthEngine);return}
 if(kind==='movemaster.setsResult'){setsResult(e.data.token,e.data.result);return}
 if(kind!=='movemaster.result'||!cache?.pending||e.data.token!==cache.token||Date.now()-cache.since>(cache.timeout||S().timeout))return
 cache.pending=false
 // The search answers with each sample's raw visits; merge them into choices for this request
 if(cache.engine==='search'&&Array.isArray(e.data.result?.results))e.data.result={...native.choices(e.data.result.results,cache.req,{preview:!!cache.preview}),ms:e.data.result.ms}
 if(Array.isArray(e.data.result?.choices)&&e.data.result.choices.length){
  cache.result=e.data.result
  glSet('online',undefined,Number(e.data.result.ms)||G(cache.engine).ms,cache.engine)
 }else{
  const err=String(e.data.result?.error||'Engine offline').slice(0,60)
  $('#engine').textContent=err+' · calculator'
  if(/offline|unavailable/i.test(err)&&cache.engine)glSet('offline',ENGINE[cache.engine].name+' is not running. Start it with '+ENGINE[cache.engine].start+'.',undefined,cache.engine)
  renderRec()
 }
 glPaint()
 refresh()
})
addEventListener('scroll',()=>{if(cache?.x&&!cache.preview)paintOverlay(current())},true)
setInterval(refresh,250);refresh()
