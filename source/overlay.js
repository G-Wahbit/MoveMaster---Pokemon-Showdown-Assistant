// Draws MoveMaster's read of the turn straight onto Showdown's battle screen.
// It never touches Showdown's own elements: everything sits in a separate,
// click-through layer that follows the buttons and status bars it describes.
const V=require('./view')
const {esc}=V

const css=`
:host{all:initial;position:fixed;inset:0;z-index:9998;pointer-events:none;color-scheme:dark;
 --a1:#ff7a1a;--a2:#ffc15e;--good:#4be3a0;--mid:#ffc857;--bad:#ff6b7a;--op:.96;--sc:1;
 font:12px/1.3 Inter,"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;font-feature-settings:"tnum" 1}
.it{position:fixed;opacity:var(--op);transform-origin:top left;transform:scale(var(--sc));transition:opacity .2s}
:host([nomotion]) .it{transition:none}
.pill{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:99px;font-weight:750;font-size:11px;white-space:nowrap;
 color:#fff;background:rgba(10,10,16,.88);border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 14px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.pill.ko{background:linear-gradient(135deg,#17b877,#3ee6a2);color:#04140d;border-color:transparent}
.pill.roll{background:linear-gradient(135deg,#e7a21b,#ffd15e);color:#1f1300;border-color:transparent}
.pill.bad{background:linear-gradient(135deg,#d93a55,#ff7a85);border-color:transparent}
.rank{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:7px;font-weight:800;font-size:11px;color:#140800;
 background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 0 12px -2px var(--a1)}
.rank.r2,.rank.r3{background:rgba(10,10,16,.9);color:#fff;border:1px solid color-mix(in srgb,var(--a1) 60%,transparent);box-shadow:none}
.glow{border-radius:8px;border:2px solid var(--a1);box-shadow:0 0 0 3px color-mix(in srgb,var(--a1) 35%,transparent),0 0 22px 2px var(--a1);animation:breathe 2.4s ease-in-out infinite}
@keyframes breathe{50%{box-shadow:0 0 0 2px color-mix(in srgb,var(--a1) 25%,transparent),0 0 12px 0 var(--a1)}}
:host([nomotion]) .glow{animation:none}
.card{min-width:150px;max-width:230px;padding:7px 9px;border-radius:10px;color:#f2f2f7;background:rgba(9,8,14,.88);
 border:1px solid color-mix(in srgb,var(--a1) 40%,transparent);box-shadow:0 8px 24px rgba(0,0,0,.5);backdrop-filter:blur(8px)}
.card b{color:#fff}.card small{display:block;color:#b9b4c6;font-size:10.5px;margin-top:2px}
.card .t{font-size:9.5px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--a2)}
`

function create(){
 const host=document.createElement('div')
 host.id='movemaster-overlay'
 document.documentElement.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+'</style>'
 const items=new Map()

 function place(key,html,rect,anchor){
  if(!rect||!rect.width&&!rect.height)return
  let el=items.get(key)
  if(!el){el=document.createElement('div');el.className='it';root.append(el);items.set(key,el)}
  el.dataset.seen='1'
  if(el._html!==html){el._html=html;el.innerHTML=html}
  const s=anchor(rect,el)
  if(key==='pick')el.style.transform='none'
  el.style.left=Math.round(s[0])+'px';el.style.top=Math.round(s[1])+'px'
  if(s[2])el.style.width=Math.round(s[2])+'px';if(s[3])el.style.height=Math.round(s[3])+'px'
 }
 const topRight=(r,el)=>[r.right-(el.offsetWidth||50)+6,r.top-10]
 const bottomLeft=r=>[r.left-6,r.bottom-12]
 const below=r=>[r.left,r.bottom+6]
 const around=r=>[r.left-3,r.top-3,r.width+6,r.height+6]

 function update(st){
  for(const el of items.values())el.dataset.seen=''
  const s=st?.settings
  if(s&&s.overlay&&st.el?.isConnected){
   host.style.setProperty('--op',String(s.overlayOpacity/100));host.style.setProperty('--sc',String(s.overlayScale/100))
   host.style.setProperty('--a1',st.accent[0]);host.style.setProperty('--a2',st.accent[1])
   host.toggleAttribute('nomotion',!s.motion)
   const {x,a,opts=[],pick,ranked,switchInfo}=st,ov=s.ov
   for(const o of opts){
    const r=o.b?.getBoundingClientRect?.()
    if(!r)continue
    const k=o.type+o.pos
    if(o.type==='move'&&ov.damage&&a&&!x.forced){
     const d=a.attacks[o.pos]?.[1],rr=V.range(d)
     if(d&&d!=='Status'){
      const cls=rr&&rr[0]>=x.foe.hp&&x.foe.hp>0?'ko':rr&&rr[1]>=x.foe.hp&&x.foe.hp>0?'roll':''
      place('dmg'+k,'<span class="pill '+cls+'">'+(cls==='ko'?'KO ':'')+esc(d)+'</span>',r,topRight)
     }
    }
    if(o.type==='switch'&&ov.switches&&switchInfo?.[o.pos]){
     const w=switchInfo[o.pos]
     place('sw'+k,'<span class="pill '+(w.hit>=w.hp?'bad':w.hit>=w.hp*.5?'roll':'')+'" title="Estimated damage on entry">'+(w.hit>=w.hp?'Falls to ':'Takes ~')+Math.round(w.hit)+'%</span>',r,topRight)
    }
    if(ov.ranks&&ranked?.length){
     const i=ranked.findIndex(c=>!c.blocked&&!c.tera&&c.type===o.type&&c.pos===o.pos)
     if(i>=0&&i<3)place('rk'+k,'<span class="rank r'+(i+1)+'" title="Gladion rank">'+(i+1)+(i===0?' · '+Math.round(100*ranked[i].prob)+'%':'')+'</span>',r,bottomLeft)
    }
    if(ov.pick&&pick&&pick.type===o.type&&pick.pos===o.pos)place('pick','<div class="glow" style="width:100%;height:100%"></div>',r,around)
   }
   const foeBar=st.el.querySelector('.statbar.lstatbar'),myBar=st.el.querySelector('.statbar.rstatbar')
   if(ov.foe&&a&&foeBar){
    const role=a.roles[0]
    const bits=[x.foe.item,x.foe.ability].filter(Boolean).join(' · ')
    place('foe','<div class="card"><div class="t">Foe read</div><b>'+esc(role?role.role+' · '+role.pct+'%':'Unknown set')+'</b>'+(bits?'<small>'+esc(bits)+'</small>':'')+'<small>'+esc(x.foe.moves.length?x.foe.moves.length+' moves seen':'No moves seen yet')+'</small></div>',foeBar.getBoundingClientRect(),below)
   }
   if(myBar&&a&&(ov.speed||ov.threat)){
    let h=''
    if(ov.speed){
     const tr=x.field?.includes('trickroom'),lo=Math.min(...a.speeds),hi=Math.max(...a.speeds)
     const v=(tr?a.mine<lo:a.mine>hi)?['Faster','ko']:(tr?a.mine>hi:a.mine<lo)?['Slower','bad']:['Speed tie range','roll']
     h+='<span class="pill '+v[1]+'">'+v[0]+' · '+a.mine+' vs '+(lo===hi?lo:lo+'–'+hi)+'</span> '
    }
    if(ov.threat){
     const t=[...a.incoming].filter(([,d])=>V.range(d)).sort((p,q)=>V.range(q[1])[1]-V.range(p[1])[1])[0]
     if(t)h+='<span class="pill '+(V.range(t[1])[0]>=x.me.hp?'bad':V.range(t[1])[1]>=x.me.hp?'roll':'')+'">'+(x.foe.moves.includes(t[0])?'● ':'')+esc(t[0])+' '+esc(t[1])+'</span>'
    }
    if(h)place('mine',h,myBar.getBoundingClientRect(),below)
   }
  }
  for(const [k,el] of items)if(!el.dataset.seen){el.remove();items.delete(k)}
 }
 return {update,clear:()=>update(null),host}
}
module.exports={create}
