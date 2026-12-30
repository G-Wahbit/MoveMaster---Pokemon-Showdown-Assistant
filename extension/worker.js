// Service worker. The only code that talks to the local engines or downloads set data.
// Gladion (Random Battle) listens on 18741 and Foul Play (OU, UU, RU) on 18742, both only on this computer.
const ENGINES={gladion:'http://127.0.0.1:18741',foulplay:'http://127.0.0.1:18742'}
// X-TurnScout keeps servers from before the rename working.
const HEADERS={'X-MoveMaster':'2','X-TurnScout':'2'}
const FORMATS=['gen9ou','gen9uu','gen9ru']
const WEEK=7*24*3600*1000
async function sets(format){
 const key='sets.'+format
 const saved=(await chrome.storage.local.get(key))[key]
 if(saved&&Date.now()-saved.at<WEEK)return {sets:saved.data,cached:true}
 try{
  const r=await fetch('https://data.pkmn.cc/sets/'+format+'.json',{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)})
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
  sets(msg.sets).then(reply)
  return true
 }
 const ENGINE=ENGINES[msg?.engine]||ENGINES.gladion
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
