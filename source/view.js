// Pure HTML builders for the panel. Every value from the page is escaped here.
const {Generations,toID:id}=require('@smogon/calc')
const moves=require('./moves.json')
const gen=Generations.get(9)

const TYPES={Normal:'#a8a77a',Fire:'#ff7a3d',Water:'#4f8fff',Electric:'#f7d02c',Grass:'#5fc25a',Ice:'#74e0f2',Fighting:'#e0485f',Poison:'#b35fd9',Ground:'#e2b25c',Flying:'#93a9ff',Psychic:'#ff5c8a',Bug:'#a6c62b',Rock:'#c9b37a',Ghost:'#7a6bd1',Dragon:'#6a5cff',Dark:'#8a7366',Steel:'#7fb0c8',Fairy:'#ff9de5',Stellar:'#7fd3ff','???':'#8b98a5'}
const STATUS={brn:['BRN','#ff7a3d'],par:['PAR','#f7d02c'],psn:['PSN','#b35fd9'],tox:['TOX','#c04fe0'],slp:['SLP','#93a9ff'],frz:['FRZ','#74e0f2'],fnt:['FNT','#6b7785']}
const STAT={atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe',accuracy:'Acc',evasion:'Eva'}
const HAZARD={stealthrock:'Stealth Rock',spikes:'Spikes',toxicspikes:'Toxic Spikes',stickyweb:'Sticky Web',reflect:'Reflect',lightscreen:'Light Screen',auroraveil:'Aurora Veil',tailwind:'Tailwind',safeguard:'Safeguard',mist:'Mist'}

const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const pct=v=>Math.max(0,Math.min(100,Number(v)||0))
const range=s=>{const m=String(s||'').match(/^(\d+)\D+(\d+)%/);return m?[+m[1],+m[2]]:null}
const hpColor=v=>v>50?'var(--hp-hi)':v>20?'var(--hp-mid)':'var(--hp-lo)'

function typesOf(p){
 if(p?.tera&&p.tera!=='Stellar')return [p.tera]
 return gen.species.get(id(p?.name||''))?.types||[]
}
const badge=(t,small)=>'<span class="type'+(small?' sm':'')+'" style="--t:'+(TYPES[t]||TYPES['???'])+'">'+esc(t)+'</span>'
function moveInfo(name){
 const m=moves[id(name)]
 return m?{type:m[0],priority:m[1],acc:m[2],cat:m[3]}:{type:'???',priority:0,acc:true,cat:'Status'}
}
const CAT={Physical:'PHY',Special:'SPC',Status:'STA'}

function icon(name,extra=''){
 try{
  const style=window.Dex?.getPokemonIcon?.(name)
  if(typeof style==='string'&&style.length<400)return '<span class="icon '+extra+'" style="'+esc(style)+'"></span>'
 }catch{}
 return '<span class="icon blank '+extra+'"></span>'
}
function hpbar(v,thin){
 const h=pct(v)
 return '<div class="hp'+(thin?' thin':'')+'"><i style="width:'+h+'%;background:'+hpColor(h)+'"></i></div>'
}
function statusChip(s){
 const st=STATUS[s]
 return st?'<span class="chip" style="--c:'+st[1]+'">'+st[0]+'</span>':''
}
function boosts(b){
 return Object.entries(b||{}).filter(([,v])=>v).map(([k,v])=>'<span class="chip boost '+(v>0?'up':'down')+'">'+esc(STAT[k]||k)+' '+(v>0?'+':'')+v+'</span>').join('')
}

function fighter(p,side,opts){
 if(!p?.name)return '<div class="fighter empty '+side+'"><small>'+(side==='me'?'Your active':'Opponent')+'</small><p>Waiting…</p></div>'
 const types=typesOf(p),hp=pct(p.hp)
 const extra=[p.item,p.ability].filter(Boolean).map(esc).join(' · ')
 return '<div class="fighter '+side+'">'
  +'<div class="who">'+(opts.sprites?icon(p.name,'lg'):'')+'<div class="nm"><small>'+(side==='me'?'You':'Foe')+(p.level?' · Lv '+esc(p.level):'')+'</small><b title="'+esc(p.name)+'">'+esc(p.name)+'</b></div></div>'
  +'<div class="types">'+types.map(t=>badge(t,true)).join('')+(p.tera?'<span class="chip tera" title="Terastallized">Tera '+esc(p.tera)+'</span>':'')+'</div>'
  +'<div class="hprow">'+hpbar(hp)+'<span class="num">'+hp+'%</span></div>'
  +'<div class="chips">'+statusChip(p.status)+boosts(p.boosts)+(p.sub?'<span class="chip">Sub</span>':'')+'</div>'
  +(extra?'<small class="meta">'+extra+'</small>':'')
  +'</div>'
}

function speedStrip(a,x){
 if(!a)return ''
 const tr=x.field?.includes('trickroom'),lo=Math.min(...a.speeds),hi=Math.max(...a.speeds)
 const faster=tr?a.mine<lo:a.mine>hi,slower=tr?a.mine>hi:a.mine<lo
 const verdict=faster?['Outspeeds','good']:slower?['Outsped','bad']:['Speed tie / range','mid']
 const foe=lo===hi?lo:lo+'–'+hi
 const max=Math.max(a.mine,hi,1)*1.08
 return '<div class="speed"><div class="sp-head"><small>Speed'+(tr?' · Trick Room':'')+'</small><span class="tag '+verdict[1]+'">'+verdict[0]+'</span></div>'
  +'<div class="sp-track"><i class="me" style="left:'+(100*a.mine/max).toFixed(1)+'%"></i><i class="foe" style="left:'+(100*lo/max).toFixed(1)+'%;width:'+Math.max(.8,100*(hi-lo)/max).toFixed(1)+'%"></i></div>'
  +'<div class="sp-legend"><span><i class="dot me"></i>You '+a.mine+'</span><span><i class="dot foe"></i>Foe '+esc(foe)+'</span></div></div>'
}

function dmgRow(label,d,target,opts={}){
 const r=range(d),info=moveInfo(label)
 let bar='',cls=''
 if(r){
  const lo=pct(r[0]),hi=pct(r[1])
  cls=r[0]>=target&&target>0?'ko':r[1]>=target&&target>0?'maybe':''
  bar='<div class="dmg '+cls+'"><i class="lo" style="width:'+lo+'%"></i><i class="hi" style="left:'+lo+'%;width:'+Math.max(0,hi-lo)+'%"></i>'+(target>0&&target<100?'<b class="mark" style="left:'+pct(target)+'%"></b>':'')+'</div>'
 }
 const tag=cls==='ko'?'<span class="tag good">KO</span>':cls==='maybe'?'<span class="tag mid">Roll</span>':''
 return '<div class="mv'+(opts.hot?' hot':'')+'"'+(opts.pos!=null?' data-pos="'+opts.pos+'"':'')+'>'
  +'<div class="mv-top">'+(opts.key?'<kbd>'+opts.key+'</kbd>':'')+(opts.seen?'<span class="seen" title="Revealed">●</span>':'')
  +'<span class="pip" style="--t:'+(TYPES[info.type]||TYPES['???'])+'" title="'+esc(info.type)+'"></span><span class="mv-name" title="'+esc(label+' · '+info.type+' · '+(info.cat||''))+'">'+esc(label)+'</span><span class="cat" title="'+esc(info.cat||'')+'">'+(CAT[info.cat]||'')+'</span>'
  +(info.priority?'<span class="chip">'+(info.priority>0?'+':'')+info.priority+'</span>':'')
  +tag+'<span class="num">'+esc(d)+'</span></div>'+bar+'</div>'
}

function hazards(c){
 const e=Object.entries(c||{})
 if(!e.length)return '<span class="muted">Clear</span>'
 return e.map(([k,v])=>'<span class="chip">'+esc(HAZARD[k]||k)+(v>1?' ×'+v:'')+'</span>').join('')
}

function team(list,opts,activeName){
 if(!list?.length)return ''
 return '<div class="team">'+list.map(([n,h,s])=>{
  const down=h===0||s==='fnt'
  return '<div class="mon'+(down?' down':'')+(n===activeName?' on':'')+'" title="'+esc(n+' · '+h+'%'+(s?' · '+s:''))+'">'+(opts.sprites?icon(n):'<span class="ab">'+esc(String(n).slice(0,3))+'</span>')+hpbar(h,true)+'</div>'
 }).join('')+'</div>'
}

const ring=(v,label)=>{
 const p=pct(v),c=2*Math.PI*16
 return '<svg class="ring" viewBox="0 0 40 40" aria-label="'+esc(label)+'"><circle cx="20" cy="20" r="16" class="bg"/><circle cx="20" cy="20" r="16" class="fg" stroke-dasharray="'+(c*p/100).toFixed(2)+' '+c.toFixed(2)+'"/><text x="20" y="23.5" text-anchor="middle">'+Math.round(p)+'</text></svg>'
}

module.exports={esc,pct,range,typesOf,badge,icon,hpbar,statusChip,boosts,fighter,speedStrip,dmgRow,hazards,team,ring,moveInfo,TYPES}
