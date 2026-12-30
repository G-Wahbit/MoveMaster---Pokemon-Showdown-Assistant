// Loaded by the service worker with importScripts.
// The parts of data.pkmn.cc's usage stats that the search reads, cut down to keep storage small.
self.trimUsage=function trimUsage(json){
 const out={},top=(o,n)=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>typeof k==='string'&&k.length<40&&Number.isFinite(+v)&&+v>0).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,+(+v).toPrecision(4)]))
 for(const [name,p] of Object.entries(json?.pokemon||{}).slice(0,800)){
  if(!p||typeof p!=='object'||name.length>40)continue
  out[name]={moves:top(p.moves,24),items:top(p.items,12),abilities:top(p.abilities,4),spreads:top(p.spreads||p.stats,16),teraTypes:top(p.teraTypes,8)}
 }
 return out
}
