// Isolated extension context. Only known Showdown battle events reach the engines.
let busy=false,next
const post=(kind,token,result)=>window.postMessage({kind,token,result},location.origin)
const FORMATS=['gen9ou','gen9uu','gen9ru'],ENGINES=['gladion','search']
const engineOf=v=>ENGINES.includes(v)?v:'gladion'
window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==location.origin)return
 const d=e.data
 if(d?.kind==='movemaster.health'){
  if(!Number.isSafeInteger(d.token))return
  try{post('movemaster.healthResult',d.token,await chrome.runtime.sendMessage({health:true,engine:engineOf(d.engine)}))}
  catch{post('movemaster.healthResult',d.token,{ok:false})}
  return
 }
 if(d?.kind==='movemaster.sets'){
  if(!Number.isSafeInteger(d.token)||!FORMATS.includes(d.format))return
  try{post('movemaster.setsResult',d.token,await chrome.runtime.sendMessage({sets:d.format}))}
  catch{post('movemaster.setsResult',d.token,{error:'Bridge offline'})}
  return
 }
 if(d?.kind!=='movemaster.ask')return
 const {token,packet}=d,engine=engineOf(d.engine),timeout=Math.min(15000,Math.max(500,Number(d.timeout)||1800))
 if(!Number.isSafeInteger(token))return
 if(engine==='search'?!Array.isArray(packet?.states)||packet.states.length>8:!Array.isArray(packet?.lines)||packet.lines.length>4000)return
 if(busy){next={token,packet,timeout,engine};return}
 busy=true
 await run({token,packet,timeout,engine})
})
async function run({token,packet,timeout,engine}){
 try{post('movemaster.result',token,await chrome.runtime.sendMessage({packet,timeout,engine}))}
 catch{post('movemaster.result',token,{error:'Bridge offline'})}
 if(next){const job=next;next=null;return run(job)}
 busy=false
}
