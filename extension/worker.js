// Service worker. The only code that talks to Gladion or downloads set data and usage stats.
// Gladion (Random Battle) listens on 127.0.0.1:18741. The built-in search (OU, UU, RU) runs in an
// offscreen page inside the extension, on poke-engine compiled to WebAssembly.
importScripts('usage.js')
const GLADION='http://127.0.0.1:18741'
// X-TurnScout keeps servers from before the rename working.
const HEADERS={'X-MoveMaster':'2','X-TurnScout':'2'}
const FORMATS=['gen9ou','gen9uu','gen9ru']
// data.pkmn.cc redirects to pkmn.github.io, so downloads must follow redirects. Both are in host_permissions.
const DATA='https://data.pkmn.cc/'
const WEEK=7*24*3600*1000
async function usage(format){
 const key='usage.'+format
 const saved=(await chrome.storage.local.get(key))[key]
 if(saved&&Date.now()-saved.at<WEEK)return saved.data
 try{
  // Smogon's monthly ladder statistics, processed by pkmn.cc
  const r=await fetch(DATA+'stats/'+format+'.json',{credentials:'omit',redirect:'follow',signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw new Error('HTTP '+r.status)
  const text=await r.text()
  if(text.length>40000000)throw new Error('Too large')
  const data=self.trimUsage(JSON.parse(text))
  await chrome.storage.local.set({[key]:{at:Date.now(),data}})
  return data
 }catch{return saved?.data}
}
async function withUsage(format,out){return {...out,usage:await usage(format)}}
// The offscreen page that runs the search, created the first time it's needed
let host
async function searchHost(){
 if(await chrome.offscreen.hasDocument?.())return
 host??=chrome.offscreen.createDocument({url:'search/host.html',reasons:['WORKERS'],justification:'Runs the battle search on Web Workers'})
  .catch(e=>{if(!/single offscreen/i.test(String(e?.message)))throw e}).finally(()=>{host=null})
 await host
}
const served={n:0,total:0}
async function search(packet,timeout){
 await searchHost()
 const states=packet.states.filter(s=>typeof s==='string'&&s.length<40000).slice(0,8)
 const ms=Math.min(8000,Math.max(100,Number(packet.ms)||1500))
 // The page can take a moment to start listening after it is created, so ask again briefly if nobody answers
 const ask=async()=>{for(let i=0;;i++){try{return await chrome.runtime.sendMessage({target:'movemaster.search',states,ms})}catch(e){if(i>=15||!/Receiving end/i.test(String(e?.message)))throw e;await new Promise(r=>setTimeout(r,150))}}}
 const r=await Promise.race([ask(),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),timeout))])
 if(r?.results){served.n++;served.total+=r.ms}
 return r
}
async function sets(format){
 const key='sets.'+format
 const saved=(await chrome.storage.local.get(key))[key]
 if(saved&&Date.now()-saved.at<WEEK)return {sets:saved.data,cached:true}
 try{
  const r=await fetch(DATA+'sets/'+format+'.json',{credentials:'omit',redirect:'follow',signal:AbortSignal.timeout(8000)})
  if(!r.ok)throw new Error('HTTP '+r.status)
  const text=await r.text()
  if(text.length>4000000)throw new Error('Too large')
  const data=JSON.parse(text)
  await chrome.storage.local.set({[key]:{at:Date.now(),data}})
  return {sets:data}
 }catch{
  return saved?{sets:saved.data,cached:true,stale:true}:{error:'Set data unavailable'}
 }
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||sender.origin!=='https://play.pokemonshowdown.com')return
 if(typeof msg?.sets==='string'){
  if(!FORMATS.includes(msg.sets))return
  sets(msg.sets).then(r=>withUsage(msg.sets,r)).then(reply)
  return true
 }
 if(msg?.engine==='search'){
  if(msg.health===true){searchHost().then(()=>reply({ok:true,model:'poke-engine',served:served.n,avg_ms:served.n?Math.round(served.total/served.n):undefined})).catch(()=>reply({ok:false}));return true}
  if(!Array.isArray(msg.packet?.states))return
  search(msg.packet,Math.min(15000,Math.max(500,Number(msg.timeout)||3000))).then(r=>reply(r?.results?r:{error:'Search unavailable'})).catch(()=>reply({error:'Search unavailable'}))
  return true
 }
 const ENGINE=GLADION
 if(msg?.health===true){
  fetch(ENGINE+'/health',{headers:HEADERS,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(1500)})
  .then(async r=>{
   if(!r.ok)return reply({ok:true,legacy:true})
   const d=await r.json().catch(()=>({}))
   reply({ok:true,model:typeof d.model==='string'?d.model:undefined,served:Number.isFinite(d.served)?d.served:undefined,avg_ms:Number.isFinite(d.avg_ms)?d.avg_ms:undefined})
  }).catch(()=>reply({ok:false}))
  return true
 }
 if(!msg?.packet)return
 const body=JSON.stringify(msg.packet)
 if(body.length>600000)return
 const timeout=Math.min(15000,Math.max(500,Number(msg.timeout)||1800))
 fetch(ENGINE+'/choose',{method:'POST',body,headers:{...HEADERS,'Content-Type':'application/json'},credentials:'omit',redirect:'error',signal:AbortSignal.timeout(timeout)})
 .then(r=>r.ok?r.json():{error:'State unavailable'}).then(reply).catch(()=>reply({error:'Local engine offline'}))
 return true
})
