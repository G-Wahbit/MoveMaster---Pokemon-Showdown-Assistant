const roomFor=id=>window.app?.rooms?.[id]||window.PS?.rooms?.[id]
const finished=r=>!!(r?.battleEnded||r?.battle?.ended)
const playing=r=>!!(r?.request?.side?.pokemon?.length||r?.battle?.request?.side?.pokemon?.length||r?.side==='p1'||r?.side==='p2')
const rooms=()=>[...document.querySelectorAll('[id^="room-battle-gen9randombattle-"]')].map(el=>el.id.slice(5))
class Session{
 constructor(limit,width){
  this.limit=limit;this.width=width;this.live=new Map();this.done=new Set()
  this.next=0;this.pending=false;this.focus='';this.since=0;this.count=0
  for(const id of rooms())if(finished(roomFor(id)))this.done.add(id)
 }
 summary(){return this.count+' / '+(this.limit===Infinity?'∞':this.limit)+' completed · '+this.live.size+' active'+(this.pending?' · searching':'')}
 cancel(){
  if(this.pending)document.querySelector('#room- button[name=cancelSearch]')?.click()
  this.pending=false
 }
 update(now,visibleId,blocked){
  const ids=rooms()
  for(const [id,st] of this.live){
   const r=roomFor(id)
   if(finished(r)){
    this.live.delete(id);this.done.add(id);if(this.done.size>500)this.done.delete(this.done.values().next().value);this.count++;this.next=now+1500
    if(this.count<this.limit&&st.queued&&window.app?.leaveRoom){
     if(!r.battle?.ended&&r.battleEnded)r.battle?.seekTurn?.(Infinity)
     if(r.battle?.ended)window.app.leaveRoom(id)
    }
   }else if(!r||!ids.includes(id))return {stop:'Battle closed before a result. Session stopped.'}
  }
  if(this.count>=this.limit)return {stop:'Limit reached. '+this.count+' games completed.'}
  const active=ids.filter(id=>!this.done.has(id)&&!finished(roomFor(id))&&playing(roomFor(id)))
  if(active.length>Math.min(this.width,this.limit-this.count))return {stop:'More active games than configured. Adjust the limits.'}
  for(const id of active)if(!this.live.has(id)){
   this.live.set(id,{queued:this.pending,lastSwitch:-20,lastChoice:'',served:-1})
   this.pending=false;this.next=now+1500
  }
  if(this.pending&&now>=this.deadline){
   this.cancel();this.halted=true
  }
  if(this.halted&&!this.live.size)return {stop:'Search timed out. Check Showdown before restarting.'}
  const home=document.getElementById('room-'),btn=home?.querySelector('button[name=search]')
  const format=home?.querySelector('button[name=format],select[name=format]')
  const other=Object.entries(window.app?.rooms||{}).some(([k,r])=>k.startsWith('battle-')&&!ids.includes(k)&&playing(r)&&!finished(r))
  if(!blocked&&!other&&!this.pending&&!this.halted&&now>=this.next&&this.live.size<this.width&&this.count+this.live.size<this.limit){
   if(format?.value!=='gen9randombattle')this.notice='Select Gen 9 Random Battle on Home.'
   else if(btn&&!btn.disabled&&!btn.classList.contains('disabled')&&/Battle!/.test(btn.textContent)&&!home.querySelector('[name=cancelSearch]')){
    this.notice='';this.pending=true;this.deadline=now+300000;btn.click()
   }
  }
  if(this.halted)this.notice='Search timed out. Finishing active battles.'
  if(other)this.notice='Waiting for other formats to finish.'
  const wants=([id,s])=>{
   const r=roomFor(id),q=r?.request||r?.battle?.request
   if(!q||q.wait||r.choice?.waiting||r.battlePaused)return false
   return !s.sent||s.sent!==q||s.rqid!==q.rqid
  }
  const ready=[...this.live].filter(wants).sort((a,b)=>a[1].served-b[1].served)
  let target=ready[0]?.[0]
  if(target&&ready.some(([id])=>id===visibleId)&&(this.focus!==visibleId||now-this.since<3400))target=visibleId
  if(!target)this.focus=''
  if(target&&this.focus!==target){this.focus=target;this.since=now}
  if(target)this.live.get(target).served=now
  if(target&&target!==visibleId&&!blocked){
   if(!window.app?.focusRoom)return {stop:'Room switching unavailable. Use the classic desktop client.'}
   window.app.focusRoom(target)
   return {changing:true}
  }
  return {}
 }
}
module.exports={Session,roomFor,finished}
