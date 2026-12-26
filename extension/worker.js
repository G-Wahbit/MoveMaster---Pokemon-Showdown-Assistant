chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||sender.origin!=='https://play.pokemonshowdown.com'||!msg.packet)return
 const body=JSON.stringify(msg.packet)
 if(body.length>600000)return
 fetch('http://127.0.0.1:18741/choose',{method:'POST',body,headers:{'Content-Type':'application/json','X-TurnScout':'2'},credentials:'omit',redirect:'error',signal:AbortSignal.timeout(1800)})
 .then(r=>r.ok?r.json():{error:'State unavailable'}).then(reply).catch(()=>reply({error:'Local engine offline'}))
 return true
})
