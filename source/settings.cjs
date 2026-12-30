// Settings validation: bad or hostile stored values never reach the panel.
const assert=require('node:assert/strict')
global.window={localStorage:{data:{},getItem(k){return this.data[k]??null},setItem(k,v){this.data[k]=v}}}
const s=require('./settings')
assert.equal(s.get().timeout,2200)
assert.equal(s.get().thinkMs,450)
const bad=s.sanitize({timeout:99999,thinkMs:-5,theme:'<script>',accent:'nope',customAccent:'red;}',width:'abc',sections:{moves:'yes',sets:false},pos:{top:-40,right:12},tab:'x',neural:'false',botName:'a'.repeat(200)})
assert.equal(bad.timeout,6000);assert.equal(bad.thinkMs,300);assert.equal(bad.theme,'cosmic');assert.equal(bad.accent,'cosmic')
assert.equal(bad.customAccent,'');assert.equal(bad.width,376);assert.equal(bad.sections.moves,true);assert.equal(bad.sections.sets,false)
assert.deepEqual(bad.pos,{top:0,right:12});assert.equal(bad.tab,'battle');assert.equal(bad.neural,true);assert.equal(bad.botName.length,64)
let seen=0;s.on(()=>seen++)
s.set({accent:'violet',sections:{teams:false}})
assert.equal(seen,1);assert.equal(s.get().sections.moves,true);assert.equal(s.get().sections.teams,false)
assert.deepEqual(s.accent(),s.ACCENTS.violet)
assert.equal(JSON.parse(window.localStorage.data[s.KEY]).accent,'violet')
s.set({accent:'custom',customAccent:'#123abc'});assert.deepEqual(s.accent(),['#123abc','#123abc'])
s.set({botName:'mybot'});s.reset(['botName']);assert.equal(s.get().botName,'mybot');assert.equal(s.get().accent,'cosmic')
// Cosmic orange and black is the default look, with its own particles
assert.equal(s.get().theme,'cosmic');assert.equal(s.particleStyle(),'embers');assert.deepEqual(s.accent(),s.ACCENTS.cosmic)
s.set({theme:'sakura'});assert.equal(s.particleStyle(),'petals');s.set({particleStyle:'fireflies'});assert.equal(s.particleStyle(),'fireflies')
// Overlay items and sections reset on their own
s.set({hud:{damage:false},overlayScale:999,format:'gen9ou',mode:'challenge',challengeName:'Some<b>One'})
assert.equal(s.get().hud.damage,false);assert.equal(s.get().hud.pick,true);assert.equal(s.get().overlayScale,130);assert.equal(s.get().challengeName,'SomebOne')
s.resetKeys(['hud','overlayScale']);assert.equal(s.get().hud.damage,true);assert.equal(s.get().overlayScale,90);assert.equal(s.get().format,'gen9ou')
assert.equal(s.sanitize({format:'gen9ubers',mode:'spam'}).format,'gen9randombattle');assert.equal(s.sanitize({mode:'spam'}).mode,'ladder')
// The quieter overlay: only damage and the pick line are on by default, smaller and fainter
s.reset();assert.deepEqual(Object.entries(s.get().hud).filter(([,v])=>v).map(([k])=>k),['damage','pick']);assert.equal(s.get().overlayOpacity,80);assert.equal(s.get().overlayTurnOnly,true)
// The search is on for all three tiers by default, and each tier can be turned off
assert.deepEqual(s.get().searchFormats,{gen9ou:true,gen9uu:true,gen9ru:true});s.set({searchFormats:{gen9uu:false}});assert.deepEqual(s.get().searchFormats,{gen9ou:true,gen9uu:false,gen9ru:true})
assert.equal(s.sanitize({searchMs:99999}).searchMs,8000)
console.log('Settings tests passed')
