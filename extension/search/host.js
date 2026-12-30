// Offscreen page that runs MoveMaster's search. Each sampled battle goes to its own Web Worker,
// so the samples search in parallel on separate CPU cores. Nothing here touches the network.
const MAX=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1))
const pool=[]
function spawn(){
 const w=new Worker(new URL('engine.js',import.meta.url),{type:'module'})
 const slot={w,busy:null}
 w.onmessage=e=>{const job=slot.busy;slot.busy=null;if(e.data?.dead){pool.splice(pool.indexOf(slot),1);w.terminate()}job?.done(e.data);next()}
 w.onerror=e=>{const job=slot.busy;slot.busy=null;pool.splice(pool.indexOf(slot),1);w.terminate();job?.done({error:String(e.message||'Engine stopped')});next()}
 pool.push(slot);return slot
}
const queue=[]
function next(){
 while(queue.length){
  const slot=pool.find(s=>!s.busy)||(pool.length<MAX?spawn():null)
  if(!slot)return
  const job=queue.shift();slot.busy=job;slot.w.postMessage(job.msg)
 }
}
const run=(state,ms)=>new Promise(done=>{queue.push({msg:{state,ms},done});next()})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||msg?.target!=='movemaster.search')return
 const states=(Array.isArray(msg.states)?msg.states:[]).filter(s=>typeof s==='string'&&s.length<40000).slice(0,8)
 const ms=Math.min(8000,Math.max(100,Number(msg.ms)||1500))
 const t0=performance.now()
 Promise.all(states.map(s=>run(s,ms))).then(results=>reply({results,cores:MAX,ms:Math.round(performance.now()-t0)}))
 return true
})
