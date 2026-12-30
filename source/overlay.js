// Draws MoveMaster's read of the turn straight onto Showdown's battle screen.
// It never touches Showdown's own elements: everything sits in a separate,
// click-through layer that follows the buttons and status bars it describes.
const V=require('./view')
const {esc}=V

const css=`
:host{all:initial;position:fixed;inset:0;z-index:9998;pointer-events:none;color-scheme:dark;
 --a1:#ff7a1a;--a2:#ffc15e;--op:.8;--sc:.9;
 font:600 10.5px/1 Inter,"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;font-feature-settings:"tnum" 1}
.it{position:fixed;opacity:var(--op);transform-origin:top left;transform:scale(var(--sc));transition:opacity .2s}
:host([nomotion]) .it{transition:none}
.pill{display:inline-flex;align-items:center;gap:3px;padding:2px 5px;border-radius:4px;white-space:nowrap;color:#e9e6ef;background:rgba(14,12,18,.66)}
.pill.ko{color:#6cf0b0}.pill.roll{color:#ffd27a}.pill.bad{color:#ff9a9a}
.pill i{font-style:normal;opacity:.6;font-weight:700}
.pills{display:flex;gap:4px}
.rank{display:inline-grid;place-items:center;width:14px;height:14px;border-radius:50%;font-size:9px;font-weight:800;color:#140800;background:var(--a1)}
.rank.r2,.rank.r3{color:#e9e6ef;background:rgba(14,12,18,.66)}
.mark{width:100%;height:100%;border-radius:2px;background:var(--a1);box-shadow:0 0 6px var(--a1)}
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
 // Small marks sit just inside a button's top corners, where Showdown leaves space.
 const topRight=(r,el)=>[r.right-(el.offsetWidth||40)*(+host.style.getPropertyValue('--sc')||.9)-3,r.top+3]
 const topLeft=r=>[r.left+3,r.top+3]
 const below=r=>[r.left,r.bottom+3]
 const underline=r=>[r.left+8,r.bottom-4,Math.max(8,r.width-16),2]

 function update(st){
  for(const el of items.values())el.dataset.seen=''
  const s=st?.settings
  if(s&&s.overlay&&st.el?.isConnected&&(!s.overlayTurnOnly||st.opts?.length)){
   host.style.setProperty('--op',String(s.overlayOpacity/100));host.style.setProperty('--sc',String(s.overlayScale/100))
   host.style.setProperty('--a1',st.accent[0]);host.style.setProperty('--a2',st.accent[1])
   host.toggleAttribute('nomotion',!s.motion)
   const {x,a,opts=[],pick,ranked,switchInfo}=st,ov=s.hud
   for(const o of opts){
    const r=o.b?.getBoundingClientRect?.()
    if(!r)continue
    const k=o.type+o.pos
    if(o.type==='move'&&ov.damage&&a&&!x.forced){
     const d=a.attacks[o.pos]?.[1],rr=V.range(d)
     if(d&&d!=='Status'){
      const cls=rr&&rr[0]>=x.foe.hp&&x.foe.hp>0?'ko':rr&&rr[1]>=x.foe.hp&&x.foe.hp>0?'roll':''
      place('dmg'+k,'<span class="pill '+cls+'">'+(cls==='ko'?'<i>KO</i>':'')+esc(d)+'</span>',r,topRight)
     }
    }
    if(o.type==='switch'&&ov.switches&&switchInfo?.[o.pos]){
     const w=switchInfo[o.pos]
     place('sw'+k,'<span class="pill '+(w.hit>=w.hp?'bad':w.hit>=w.hp*.5?'roll':'')+'" title="Estimated damage from their strongest hit">'+Math.round(w.hit)+'%<i>in</i></span>',r,topRight)
    }
    if(ov.ranks&&ranked?.length){
     const i=ranked.findIndex(c=>!c.blocked&&!c.tera&&c.type===o.type&&c.pos===o.pos)
     if(i>=0&&i<3)place('rk'+k,'<span class="rank r'+(i+1)+'" title="Gladion rank">'+(i+1)+'</span>',r,topLeft)
    }
    if(ov.pick&&pick&&pick.type===o.type&&pick.pos===o.pos)place('pick','<div class="mark"></div>',r,underline)
   }
   const foeBar=st.el.querySelector('.statbar.lstatbar'),myBar=st.el.querySelector('.statbar.rstatbar')
   if(ov.foe&&a&&foeBar){
    const role=a.roles[0]
    const bits=[x.foe.item,x.foe.ability].filter(Boolean).join(' · ')
    place('foe','<span class="pill" title="'+esc(bits)+'">'+esc(role?role.role+' '+role.pct+'%':'Set unknown')+'</span>',foeBar.getBoundingClientRect(),below)
   }
   if(myBar&&a&&(ov.speed||ov.threat)){
    let h=''
    if(ov.speed){
     const tr=x.field?.includes('trickroom'),lo=Math.min(...a.speeds),hi=Math.max(...a.speeds)
     const v=(tr?a.mine<lo:a.mine>hi)?['Faster','ko']:(tr?a.mine>hi:a.mine<lo)?['Slower','bad']:['Speed tie','roll']
     h+='<span class="pill '+v[1]+'" title="'+a.mine+' vs '+(lo===hi?lo:lo+'–'+hi)+'">'+v[0]+'</span>'
    }
    if(ov.threat){
     const t=[...a.incoming].filter(([,d])=>V.range(d)).sort((p,q)=>V.range(q[1])[1]-V.range(p[1])[1])[0]
     if(t)h+='<span class="pill '+(V.range(t[1])[0]>=x.me.hp?'bad':V.range(t[1])[1]>=x.me.hp?'roll':'')+'">'+esc(t[0])+' <i>'+esc(t[1])+'</i></span>'
    }
    if(h)place('mine','<div class="pills">'+h+'</div>',myBar.getBoundingClientRect(),below)
   }
  }
  for(const [k,el] of items)if(!el.dataset.seen){el.remove();items.delete(k)}
 }
 return {update,clear:()=>update(null),host}
}
module.exports={create}
