// One search worker: poke-engine (pmariglia, MIT) compiled to WebAssembly.
import init,{search} from './movemaster_engine.js'
const ready=init()
self.onmessage=async e=>{
 await ready
 try{self.postMessage(JSON.parse(search(e.data.state,e.data.ms,0)))}
 // A state the engine can't read stops this worker's WebAssembly, so the host starts a fresh one
 catch(err){self.postMessage({error:String(err?.message||err),dead:true})}
}
