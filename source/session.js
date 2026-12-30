const roomFor=id=>window.app?.rooms?.[id]||window.PS?.rooms?.[id]
const finished=r=>!!(r?.battleEnded||r?.battle?.ended)
const playing=r=>!!(r?.request?.side?.pokemon?.length||r?.battle?.request?.side?.pokemon?.length||r?.side==='p1'||r?.side==='p2')
const toID=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')
const roomsFor=format=>[...document.querySelectorAll('[id^="room-battle-'+format+'-"]')].map(el=>el.id.slice(5))
// The team saved in Showdown's Teambuilder for this format, by name if one is given.
function teamFor(format,name){
 const teams=(window.Storage?.teams||[]).filter(t=>t&&t.format===format)
 return name&&teams.find(t=>t.name===name)||name&&teams.find(t=>toID(t.name)===toID(name))||teams[0]
}
class Session{
 constructor(limit,width,o={}){
  this.limit=limit;this.width=width;this.live=new Map();this.done=new Set()
  this.format=o.format||'gen9randombattle';this.label=o.label||(/random/.test(o.format||'random')?'Gen 9 Random Battle':o.format);this.mode=o.mode||'ladder';this.random=o.random??/random/.test(this.format)
  this.target=toID(o.target);this.allow=new Set(String(o.allow||'').split(/[,;\n]+/).map(toID).filter(Boolean));this.teamName=o.team||''
  this.next=0;this.pending=false;this.focus='';this.since=0;this.count=0;this.gone=0
  for(const id of this.rooms())if(finished(roomFor(id)))this.done.add(id)
 }
 rooms(){return roomsFor(this.format)}
 summary(){return this.count+' / '+(this.limit===Infinity?'∞':this.limit)+' completed · '+this.live.size+' active'+(this.pending?this.mode==='ladder'?' · searching':this.mode==='challenge'?' · challenge sent':' · accepting':'')}
 cancel(){
  if(this.pending){
   if(this.mode==='ladder'){document.querySelector('#room- button[name=cancelSearch]')?.click();window.app?.send?.('/cancelsearch')}
   if(this.mode==='challenge'&&this.target)window.app?.send?.('/cancelchallenge '+this.target)
  }
  this.pending=false
 }
 // Sends the right team first, as Showdown's own Accept and Challenge buttons do.
 send(command){
  const app=window.app
  if(!app?.send||!app.sendTeam)return 'Challenges need the classic Showdown client.'
  let team=null
  if(!this.random){team=teamFor(this.format,this.teamName);if(!team)return 'No '+this.label+' team in your Teambuilder. Build one there, then pick it in the Play tab.'}
  app.sendTeam(team,()=>app.send(command))
 }
 update(now,visibleId,blocked){
  const ids=this.rooms()
  for(const [id,st] of this.live){
   const r=roomFor(id)
   if(finished(r)){
    this.live.delete(id);this.done.add(id);try{this.onDone?.(id,r)}catch{};if(this.done.size>500)this.done.delete(this.done.values().next().value);this.count++;this.next=now+1500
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
   if(this.mode==='accept'){this.pending=false;this.next=now+1500}
   else{this.cancel();this.halted=true}
  }
  if(this.halted&&!this.live.size)return {stop:'Search timed out. Check Showdown before restarting.'}
  const home=document.getElementById('room-'),btn=home?.querySelector('button[name=search]')
  const format=home?.querySelector('button[name=format],select[name=format]')
  const other=Object.entries(window.app?.rooms||{}).some(([k,r])=>k.startsWith('battle-')&&!ids.includes(k)&&playing(r)&&!finished(r))
  const room=window.app?.rooms?.['']
  if(this.pending&&this.mode==='challenge'){
   // A challenge that disappears without a battle starting was declined or cancelled.
   const waiting=toID(room?.challengeTo?.to)===this.target
   if(waiting)this.gone=0
   else if(now-this.sentAt>4000){if(!this.gone)this.gone=now;else if(now-this.gone>2500)return {stop:'The challenge to '+this.target+' was declined or cancelled.'}}
  }
  const canStart=!blocked&&!other&&!this.pending&&!this.halted&&now>=this.next&&this.live.size<this.width&&this.count+this.live.size<this.limit
  if(canStart&&this.mode==='accept'){
   const from=Object.entries(room?.challengesFrom||{}).find(([uid,f])=>f===this.format&&(!this.allow.size||this.allow.has(toID(uid))))
   this.notice=from?'':'Waiting for a '+this.format+' challenge'+(this.allow.size?' from your list':'')+'.'
   if(from){
    const err=this.send('/accept '+toID(from[0]));if(err)return {stop:err}
    this.pending=true;this.deadline=now+60000;this.notice='Accepted '+from[0]+'.'
   }
  }else if(canStart&&this.mode==='challenge'){
   if(!this.target)return {stop:'Enter a username to challenge.'}
   const err=this.send('/challenge '+this.target+', '+this.format);if(err)return {stop:err}
   this.pending=true;this.sentAt=now;this.gone=0;this.deadline=now+300000;this.notice='Challenged '+this.target+'.'
  }else if(canStart&&window.app?.sendTeam){
   // Search directly, the way Showdown's own Battle! button does (team first, then /search),
   // so nothing has to be chosen on Home. Random Battle sends no team.
   if(!window.app?.user?.get?.('named'))return {stop:'Log in to Showdown first.'}
   const err=this.send('/search '+this.format);if(err)return {stop:err}
   this.pending=true;this.deadline=now+300000;this.notice='Searching for a '+this.label+' battle.'
  }else if(canStart){
   if(format?.value!==this.format)this.notice='Select '+this.label+' on Home.'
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
module.exports={Session,roomFor,finished,roomsFor,teamFor,toID}
