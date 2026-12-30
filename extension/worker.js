// Service worker. The only code that talks to the local Gladion server.
const ENGINE='http://127.0.0.1:18741'
const HEADERS={'X-TurnScout':'2'}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||sender.origin!=='https://play.pokemonshowdown.com')return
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
 const timeout=Math.min(10000,Math.max(500,Number(msg.timeout)||1800))
 fetch(ENGINE+'/choose',{method:'POST',body,headers:{...HEADERS,'Content-Type':'application/json'},credentials:'omit',redirect:'error',signal:AbortSignal.timeout(timeout)})
 .then(r=>r.ok?r.json():{error:'State unavailable'}).then(reply).catch(()=>reply({error:'Local engine offline'}))
 return true
})
