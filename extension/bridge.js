// Isolated extension context. Only known showdown battle events reach the local engine.
let busy=false,next
window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.kind!=='turnscout.ask')return
 const {token,packet}=e.data
 if(!Number.isSafeInteger(token)||!Array.isArray(packet?.lines)||packet.lines.length>4000)return
 if(busy){next={token,packet};return}
 busy=true
 await run({token,packet})
})
async function run({token,packet}){
 try{
  const result=await chrome.runtime.sendMessage({packet})
  window.postMessage({kind:'turnscout.result',token,result},location.origin)
 }catch{window.postMessage({kind:'turnscout.result',token,result:{error:'Bridge offline'}},location.origin)}
 if(next){const job=next;next=null;return run(job)}
 busy=false
}
