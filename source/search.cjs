// The built-in search: Showdown state -> poke-engine (WebAssembly) -> Showdown choices.
const assert=require('assert'),fs=require('fs'),path=require('path')
const N=require('./native'),vm=require('vm')
const self={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../extension/usage.js'),'utf8'),{self});N.trimUsage=self.trimUsage
const {convert}=require('./smogon')
const book=convert({
 'Great Tusk':{'Rapid Spin':{moves:['Headlong Rush','Ice Spinner','Rapid Spin',['Knock Off','Close Combat']],item:['Booster Energy','Leftovers'],ability:'Protosynthesis',nature:'Jolly',evs:{atk:252,spd:4,spe:252},teratypes:['Steel']}},
 'Gholdengo':{'Nasty Plot':{moves:['Nasty Plot','Make It Rain','Shadow Ball','Recover'],item:'Air Balloon',ability:'Good as Gold',nature:'Timid',evs:{hp:4,spa:252,spe:252},teratypes:['Fairy']}},
 'Dragapult':{'Choice':{moves:['Dragon Darts','U-turn','Shadow Ball','Draco Meteor'],item:'Choice Band',ability:'Infiltrator',nature:'Jolly',evs:{atk:252,spd:4,spe:252}}}
})
const team=[
 {ident:'p1: Kingambit',details:'Kingambit, M',condition:'341/341',active:true,stats:{atk:405,def:276,spa:156,spd:251,spe:122},moves:['kowtowcleave','suckerpunch','ironhead','swordsdance'],baseAbility:'supremeoverlord',item:'leftovers',teraType:'Dark'},
 {ident:'p1: Blissey',details:'Blissey, F',condition:'714/714',active:false,stats:{atk:50,def:62,spa:186,spd:369,spe:146},moves:['seismictoss','softboiled','calmmind','stealthrock'],baseAbility:'naturalcure',item:'heavydutyboots',teraType:'Ghost'},
 {ident:'p1: Corviknight',details:'Corviknight, F',condition:'0 fnt',active:false,stats:{atk:250,def:309,spa:131,spd:206,spe:170},moves:['bravebird','uturn','roost','defog'],baseAbility:'pressure',item:'leftovers',teraType:'Dragon'}]
const request={rqid:5,side:{id:'p1',pokemon:team},active:[{moves:[{move:'Kowtow Cleave',id:'kowtowcleave',pp:16,maxpp:16},{move:'Sucker Punch',id:'suckerpunch',pp:8,maxpp:8},{move:'Iron Head',id:'ironhead',pp:24,maxpp:24},{move:'Swords Dance',id:'swordsdance',pp:32,maxpp:32,disabled:false}],canTerastallize:'Dark'}]}
const gholdengo={speciesForme:'Gholdengo',level:100,hp:30,maxhp:100,status:'',boosts:{spa:2},volatiles:{},moveTrack:[['Nasty Plot',1]],item:'Air Balloon'}
const far={pokemon:[{speciesForme:'Great Tusk',hp:100,maxhp:100,moveTrack:[['Rapid Spin',1]]},gholdengo,{speciesForme:'Dragapult',hp:0,maxhp:100,fainted:true,status:'fnt'}],active:[gholdengo],sideConditions:{stealthrock:['Stealth Rock',1,0,0]}}
const near={pokemon:[{speciesForme:'Kingambit'}],active:[{speciesForme:'Kingambit',boosts:{},volatiles:{substitute:['Substitute']},status:''}],sideConditions:{spikes:['Spikes',2,0,0],reflect:['Reflect',1,3,5]}}
const room={request,battle:{turn:7,weather:'sandstorm',weatherTimeLeft:3,pseudoWeather:[['Trick Room',0,2]],nearSide:near,farSide:far}}
;(async()=>{
 const E=await import(require('url').pathToFileURL(path.join(__dirname,'../extension/search/movemaster_engine.js')).href)
 E.initSync({module:fs.readFileSync(path.join(__dirname,'../extension/search/movemaster_engine_bg.wasm'))})
 const st=N.states(room,{book,n:3,seed:7})
 assert.equal(st.length,3)
 // The engine reads back exactly what MoveMaster wrote: nothing fell back to a default
 // poke-engine writes volatiles back with a leading NONE, which means the same thing
 const canon=x=>x.split('/').map(sd=>sd.split('=').map((f,i)=>i===8?f.split(':').filter(v=>v&&v!=='NONE').join(':'):f).join('=')).join('/')
 const same=(x,msg)=>{const n=E.normalize(x);assert.equal(canon(n),canon(x),msg);assert(!/UNDEFINED|UNKNOWNITEM/.test(n),'no unknown names')}
 for(const s of st)same(s,'state round-trips through poke-engine')
 const s=st[0],[s1,s2,w,t,tr,pv]=s.split('/')
 assert.match(s1,/^KINGAMBIT,100,DARK,STEEL,DARK,STEEL,341,341,SUPREMEOVERLORD,SUPREMEOVERLORD,LEFTOVERS,SERIOUS,85;85;85;85;85;85,405,276,156,251,122,NONE/)
 assert.match(s1,/KOWTOWCLEAVE;false;16,SUCKERPUNCH;false;8,IRONHEAD;false;24,SWORDSDANCE;false;32,false,false,DARK/)
 assert.match(s1,/=CORVIKNIGHT,100,FLYING,STEEL,FLYING,STEEL,0,3\d\d,/,'fainted stays at 0 HP')
 const f1=s1.split('=');assert.equal(f1[6],'0');assert.equal(f1[7].split(';')[12],'2','spikes');assert.equal(f1[7].split(';')[10],'3','reflect turns');assert.equal(f1[8],'SUBSTITUTE:');assert.equal(f1[10],'85','substitute HP')
 const f2=s2.split('=');assert.equal(f2[6],'1','Gholdengo is active');assert.equal(f2[7].split(';')[13],'1','stealth rock');assert.equal(f2[13],'2','+2 SpA')
 assert.match(f2[1],/^GHOLDENGO,100,STEEL,GHOST,STEEL,GHOST,\d+,\d+,GOODASGOLD,GOODASGOLD,AIRBALLOON,TIMID,4;0;0;252;0;252/)
 const gh=f2[1].split(',');assert(Math.abs(gh[6]/gh[7]-0.3)<0.01,'foe HP from its percentage')
 assert.match(f2[1],/NASTYPLOT;false/,'revealed move kept');assert.match(f2[0],/RAPIDSPIN/);assert.match(f2[0],/HEADLONGRUSH/)
 assert.equal(w,'SAND;3');assert.equal(t,'NONE;0');assert.equal(tr,'true;2');assert.equal(pv,'false')
 // Search every sample and merge
 const t0=Date.now(),raw=st.map(x=>JSON.parse(E.search(x,300,0)))
 console.log('searched 3 samples in',Date.now()-t0,'ms,',raw.reduce((a,r)=>a+r.iterations,0),'iterations')
 const out=N.choices(raw,request)
 console.log(out.choices.slice(0,5))
 assert(out.iterations>1000);assert.equal(out.samples,3)
 assert(Math.abs(out.choices.reduce((a,c)=>a+c.score,0)-1)<1e-9)
 for(const c of out.choices){if(c.type==='move')assert(c.pos>=0&&c.pos<4);else assert.equal(c.pos,1,'Blissey is the only switch')}
 assert(out.choices.some(c=>c.tera),'Tera is offered while it is available')
 assert(!N.choices(raw,{...request,active:[{...request.active[0],canTerastallize:false}]}).choices.some(c=>c.tera),'and dropped when it is not')
 // Team Preview
 const pst=N.states(room,{book,n:2,seed:3,preview:true})
 for(const x of pst)same(x)
 assert.equal(pst[0].split('/')[5],'true')
 const pres=N.choices(pst.map(x=>JSON.parse(E.search(x,150,0))),request,{preview:true})
 console.log('preview',pres.choices)
 assert(pres.choices.every(c=>c.type==='switch'&&c.pos!==2),'leads are your living Pokémon')
 // A forced switch only offers switches
 const fst=N.states({...room,request:{...request,active:undefined,forceSwitch:[true]}},{book,n:1})
 const fres=N.choices([JSON.parse(E.search(fst[0],100,0))],{...request,forceSwitch:[true]})
 assert.deepEqual(fres.choices.map(c=>c.type+c.pos),['switch1'])
 // Unknown sets still produce a valid state
 assert.equal(E.normalize(N.states(room,{book:{},n:1})[0]).length>100,true)
 // Usage-weighted guessing (data.pkmn.cc's stats, trimmed the way the extension stores them)
 const usage=N.trimUsage({battles:1,pokemon:{'Great Tusk':{moves:{'Headlong Rush':0.95,'Rapid Spin':0.9,'Ice Spinner':0.7,'Knock Off':0.6,'Close Combat':0.4,'Bulk Up':0.2,'Nothing':0.01},items:{'Booster Energy':0.6,'Choice Scarf':0.25,'Leftovers':0.15},abilities:{Protosynthesis:1},spreads:{'Jolly:0/252/0/0/4/252':0.7,'Impish:252/0/216/0/0/40':0.3},teraTypes:{Steel:0.5,Water:0.3,Ice:0.2},teammates:{Gholdengo:1},counters:{}}}})
 assert.deepEqual(Object.keys(usage['Great Tusk']),['moves','items','abilities','spreads','teraTypes'],'only what the search reads is kept')
 const U=usage["Great Tusk"],r=N.rng(12345)
 const tally={},items={},spreads={}
 for(let i=0;i<4000;i++){const g=N.fromUsage(U,[],null,'',r);for(const m of g.moves)tally[m]=(tally[m]||0)+1;items[g.item]=(items[g.item]||0)+1;spreads[g.nature]=(spreads[g.nature]||0)+1;assert.equal(new Set(g.moves).size,4);assert(!g.moves.includes('nothing'))
  if(g.item==='choicescarf')assert(!g.moves.includes('bulkup'),'no status moves on a choice item')}
 console.log('draws',tally,items,spreads)
 assert(tally.headlongrush>tally.closecombat&&tally.closecombat>tally.bulkup,'common moves come up more often')
 assert(Math.abs(items.boosterenergy/4000-0.6)<0.04&&Math.abs(spreads.Jolly/4000-0.7)<0.04,'items and spreads follow usage')
 for(let i=0;i<300;i++){const g=N.fromUsage(U,['bulkup'],null,'',r);assert.notEqual(g.item,'choicescarf','a status move rules out a choice item');assert.equal(g.moves[0],'bulkup')}
 for(let i=0;i<300;i++){const g=N.fromUsage(U,['knockoff'],'leftovers','protosynthesis',r);assert.equal(g.item,'leftovers');assert(g.moves.includes('knockoff'))}
 const ust=N.states(room,{book,usage,n:2,seed:9})
 for(const x of ust)same(x)
 assert.match(ust[0].split('/')[1].split('=')[0],/^GREATTUSK,100,GROUND,FIGHTING,GROUND,FIGHTING,\d+,\d+,PROTOSYNTHESIS/)
 assert.match(ust[0].split('/')[1].split('=')[0],/RAPIDSPIN;false/,'revealed Rapid Spin kept with usage stats')
 console.log('Search tests passed')
})().catch(e=>{console.error(e);process.exit(1)})
