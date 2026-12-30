// TurnScout settings carry over to MoveMaster, but the new cosmic look wins.
const assert=require('node:assert/strict')
global.window={localStorage:{data:{'turnscout.settings.v3':JSON.stringify({theme:'aurora',accent:'violet',timeout:3000,botName:'oldbot',sections:{sets:false}})},getItem(k){return this.data[k]??null},setItem(k,v){this.data[k]=v}}}
const s=require('./settings')
assert.equal(s.get().timeout,3000);assert.equal(s.get().botName,'oldbot');assert.equal(s.get().sections.sets,false)
assert.equal(s.get().theme,'cosmic');assert.equal(s.get().accent,'cosmic')
// Saved overlay sizes from before the quieter overlay give way to the new defaults
delete require.cache[require.resolve('./settings')]
window.localStorage.data={'movemaster.settings.v1':JSON.stringify({overlayOpacity:96,overlayScale:100,theme:'sakura'})}
const s2=require('./settings')
assert.equal(s2.get().overlayOpacity,80);assert.equal(s2.get().overlayScale,90);assert.equal(s2.get().theme,'sakura');assert.equal(s2.get().v,2)
console.log('Migration tests passed')
