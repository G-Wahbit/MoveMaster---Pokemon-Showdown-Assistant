// Isolated extension context. Only known Showdown battle events reach the local engine.
let busy=false,next
const post=(kind,token,result)=>window.postMessage({kind,token,result},location.origin)
window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==location.origin)return
 const d=e.data
 if(d?.kind==='turnscout.health'){
  if(!Number.isSafeInteger(d.token))return
  try{post('turnscout.healthResult',d.token,await chrome.runtime.sendMessage({health:true}))}
  catch{post('turnscout.healthResult',d.token,{ok:false})}
  return
 }
 if(d?.kind!=='turnscout.ask')return
 const {token,packet}=d,timeout=Math.min(10000,Math.max(500,Number(d.timeout)||1800))
 if(!Number.isSafeInteger(token)||!Array.isArray(packet?.lines)||packet.lines.length>4000)return
 if(busy){next={token,packet,timeout};return}
 busy=true
 await run({token,packet,timeout})
})
async function run({token,packet,timeout}){
 try{post('turnscout.result',token,await chrome.runtime.sendMessage({packet,timeout}))}
 catch{post('turnscout.result',token,{error:'Bridge offline'})}
 if(next){const job=next;next=null;return run(job)}
 busy=false
}
