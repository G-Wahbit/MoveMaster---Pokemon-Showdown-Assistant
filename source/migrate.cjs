// TurnScout settings carry over to MoveMaster, but the new cosmic look wins.
const assert=require('node:assert/strict')
global.window={localStorage:{data:{'turnscout.settings.v3':JSON.stringify({theme:'aurora',accent:'violet',timeout:3000,botName:'oldbot',sections:{sets:false}})},getItem(k){return this.data[k]??null},setItem(k,v){this.data[k]=v}}}
const s=require('./settings')
assert.equal(s.get().timeout,3000);assert.equal(s.get().botName,'oldbot');assert.equal(s.get().sections.sets,false)
assert.equal(s.get().theme,'cosmic');assert.equal(s.get().accent,'cosmic')
console.log('Migration tests passed')
