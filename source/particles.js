// Calm ambient particles drawn behind the panel. One canvas, one animation loop, paused when unseen.
const TAU=Math.PI*2
const rand=(a,b)=>a+Math.random()*(b-a)

function hexRgb(h){
 const m=/^#?([0-9a-f]{6})$/i.exec(h||'')
 if(!m)return [255,140,60]
 const n=parseInt(m[1],16);return [n>>16&255,n>>8&255,n&255]
}
const rgba=(c,a)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+Math.max(0,Math.min(1,a)).toFixed(3)+')'

// How each style spawns and moves. Speeds are in CSS pixels per second at 50% speed.
const STYLES={
 embers:{count:46,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(.6,2.1),vx:rand(-4,4),vy:rand(-14,-5),life:rand(5,11),sway:rand(0,TAU)}),glow:3.2,flicker:true,wrapY:'up'},
 motes:{count:54,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(.5,1.5),vx:rand(-5,5),vy:rand(-4,4),life:rand(7,14),sway:rand(0,TAU)}),glow:2,wrapY:'any'},
 wisps:{count:12,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(18,44),vx:rand(3,9)*(Math.random()<.5?-1:1),vy:rand(-2,2),life:rand(10,18),sway:rand(0,TAU)}),soft:true,wrapY:'any'},
 petals:{count:20,spawn:(w,h)=>({x:rand(-20,w),y:rand(-h,h),r:rand(2.4,4.4),vx:rand(5,12),vy:rand(8,16),life:rand(9,16),sway:rand(0,TAU),rot:rand(0,TAU),spin:rand(-1.2,1.2)}),petal:true,wrapY:'down'},
 bubbles:{count:22,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(1.5,5),vx:0,vy:rand(-16,-6),life:rand(8,14),sway:rand(0,TAU)}),ring:true,wrapY:'up'},
 sparks:{count:30,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(.5,1.2),vx:rand(-10,10),vy:rand(-10,10),life:rand(2,5),sway:rand(0,TAU)}),glow:4,trail:true,wrapY:'any'},
 fireflies:{count:18,spawn:(w,h)=>({x:rand(0,w),y:rand(0,h),r:rand(1,2),vx:rand(-6,6),vy:rand(-6,6),life:rand(6,12),sway:rand(0,TAU)}),glow:6,wander:true,pulse:true,wrapY:'any'}
}

function create(canvas){
 const ctx=canvas.getContext?.('2d')
 let opts={style:'embers',density:60,speed:50,c1:'#ff7a1a',c2:'#ffc15e',stars:true,shooting:true,glow:true,running:false}
 let w=0,h=0,dpr=1,parts=[],stars=[],shoot=null,nextShoot=0,raf=0,last=0,c1=hexRgb(opts.c1),c2=hexRgb(opts.c2)

 function size(){
  const cw=canvas.clientWidth,ch=canvas.clientHeight
  if(!cw||!ch)return false
  if(cw===w&&ch===h)return true
  w=cw;h=ch;dpr=Math.min(2,window.devicePixelRatio||1)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  seed()
  return true
 }
 function seed(){
  const st=STYLES[opts.style]||STYLES.embers
  const n=Math.round(st.count*opts.density/60*Math.max(.5,w*h/(380*640)))
  parts=Array.from({length:Math.min(140,n)},()=>({...st.spawn(w,h),age:rand(0,6),hue:Math.random()}))
  stars=opts.stars?Array.from({length:Math.min(120,Math.round(w*h/2600))},()=>({x:rand(0,w),y:rand(0,h),r:rand(.3,1.1),p:rand(0,TAU),s:rand(.4,1.4)})):[]
 }
 function frame(t){
  raf=0
  if(!opts.running||!ctx)return
  if(document.hidden){last=0;raf=requestAnimationFrame(frame);return}
  if(!size()){raf=requestAnimationFrame(frame);return}
  const dt=last?Math.min(.05,(t-last)/1000):0;last=t
  const sp=opts.speed/50,st=STYLES[opts.style]||STYLES.embers
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  // Twinkling star field
  for(const s of stars){
   s.p+=dt*s.s*sp
   ctx.fillStyle=rgba([255,244,230],.18+.32*(.5+.5*Math.sin(s.p)))
   ctx.fillRect(s.x,s.y,s.r,s.r)
  }
  // Occasional shooting star
  if(opts.shooting){
   if(!shoot&&t>nextShoot){
    if(nextShoot)shoot={x:rand(w*.2,w),y:rand(0,h*.4),vx:-rand(260,380),vy:rand(90,150),life:0}
    nextShoot=t+rand(7000,15000)
   }
   if(shoot){
    shoot.life+=dt;shoot.x+=shoot.vx*dt;shoot.y+=shoot.vy*dt
    const a=Math.max(0,1-shoot.life/.9),g=ctx.createLinearGradient(shoot.x,shoot.y,shoot.x-shoot.vx*.16,shoot.y-shoot.vy*.16)
    g.addColorStop(0,rgba(c2,.85*a));g.addColorStop(1,rgba(c2,0))
    ctx.strokeStyle=g;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(shoot.x,shoot.y);ctx.lineTo(shoot.x-shoot.vx*.16,shoot.y-shoot.vy*.16);ctx.stroke()
    if(a<=0||shoot.x<-40||shoot.y>h+40)shoot=null
   }
  }
  // The theme's own particles
  ctx.globalCompositeOperation=opts.glow?'lighter':'source-over'
  for(const p of parts){
   p.age+=dt
   if(p.age>p.life){Object.assign(p,st.spawn(w,h),{age:0});if(st.wrapY==='up')p.y=h+8;if(st.wrapY==='down')p.y=-8}
   p.sway+=dt*(st.wander?1.6:.8)
   const drift=Math.sin(p.sway)*(st.wander?10:5)
   p.x+=(p.vx+drift*.3)*dt*sp;p.y+=p.vy*dt*sp
   if(p.x<-50)p.x=w+40;if(p.x>w+50)p.x=-40
   if(p.y<-50)p.y=h+40;if(p.y>h+50)p.y=-40
   const fade=Math.min(1,p.age/1.2,(p.life-p.age)/1.5)
   let a=fade*(st.flicker?.55+.45*Math.sin(p.sway*3.1):st.pulse?.25+.75*Math.max(0,Math.sin(p.sway*1.7)):.8)
   const col=p.hue<.6?c1:c2
   if(st.soft){
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r)
    g.addColorStop(0,rgba(col,.11*fade));g.addColorStop(1,rgba(col,0))
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();continue
   }
   if(st.petal){
    p.rot+=p.spin*dt*sp
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot)
    ctx.fillStyle=rgba(col,.55*fade);ctx.beginPath();ctx.ellipse(0,0,p.r*1.6,p.r*.8,0,0,TAU);ctx.fill();ctx.restore();continue
   }
   if(st.ring){
    ctx.strokeStyle=rgba(col,.4*fade);ctx.lineWidth=.8;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.stroke()
    ctx.fillStyle=rgba([255,255,255],.35*fade);ctx.fillRect(p.x-p.r*.4,p.y-p.r*.5,.9,.9);continue
   }
   if(st.trail){
    ctx.strokeStyle=rgba(col,.35*a);ctx.lineWidth=p.r;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.25,p.y-p.vy*.25);ctx.stroke()
   }
   if(opts.glow&&st.glow){
    const R=p.r*st.glow,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,R)
    g.addColorStop(0,rgba(col,.5*a));g.addColorStop(1,rgba(col,0))
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,R,0,TAU);ctx.fill()
   }
   ctx.fillStyle=rgba(col,a);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()
  }
  ctx.globalCompositeOperation='source-over'
  raf=requestAnimationFrame(frame)
 }
 return {
  configure(next){
   const before=opts.style+'|'+opts.density+'|'+opts.stars
   opts={...opts,...next};c1=hexRgb(opts.c1);c2=hexRgb(opts.c2)
   if(before!==opts.style+'|'+opts.density+'|'+opts.stars&&w)seed()
   if(!opts.running&&ctx){ctx.clearRect(0,0,canvas.width,canvas.height)}
   if(opts.running&&!raf&&typeof requestAnimationFrame==='function'){last=0;raf=requestAnimationFrame(frame)}
  },
  get running(){return !!raf}
 }
}
module.exports={create,STYLES}
