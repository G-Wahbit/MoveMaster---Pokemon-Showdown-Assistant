// Accepting challenges, challenging a player, Smogon sets and Team Preview leads.
const assert=require('node:assert/strict'),{JSDOM}=require('jsdom')
const dom=new JSDOM('<div id="room-"></div>',{url:'https://play.pokemonshowdown.com/'})
global.window=dom.window;global.document=dom.window.document
const {Session}=require('./session')
let sent=[],teams=[]
const app=window.app={rooms:{'':{challengesFrom:{},challengeTo:null}},send:c=>sent.push(c),sendTeam:(t,cb)=>{teams.push(t);cb()},focusRoom(){}}
window.Storage={teams:[{name:'Rain',format:'gen9ou'},{name:'Sun',format:'gen9ou'},{name:'Old',format:'gen8ou'}]}
const addBattle=id=>{const el=document.createElement('div');el.id='room-'+id;document.body.append(el);app.rooms[id]={request:{rqid:1,side:{pokemon:[{details:'Kyogre'}]}},battle:{turn:1}}}

// Accept: only the listed player, only the chosen format, with the named team
let s=new Session(2,1,{format:'gen9ou',mode:'accept',allow:'Friend One, pal',team:'sun'})
assert.deepEqual(s.update(0,undefined,false),{});assert.match(s.notice,/Waiting for a gen9ou challenge from your list/)
app.rooms[''].challengesFrom={stranger:'gen9ou',friendone:'gen9randombattle'}
s.update(2000,undefined,false);assert.equal(sent.length,0)
app.rooms[''].challengesFrom={friendone:'gen9ou'}
s.update(4000,undefined,false);assert.deepEqual(sent,['/accept friendone']);assert.equal(teams[0].name,'Sun');assert(s.pending)
s.update(4500,undefined,false);assert.equal(sent.length,1,'accepts once')
app.rooms[''].challengesFrom={};addBattle('battle-gen9ou-1')
s.update(5000,undefined,false);assert.equal(s.live.size,1);assert(!s.pending)
console.log('accept ok')

// Accept with no team for the format stops with a clear message
sent=[];teams=[];app.rooms['battle-gen9ou-1'].battle.ended=true
s=new Session(1,1,{format:'gen9ru',mode:'accept'})
app.rooms[''].challengesFrom={someone:'gen9ru'}
assert.match(s.update(0,undefined,false).stop,/No gen9ru team in your Teambuilder/);assert.equal(sent.length,0)
app.rooms[''].challengesFrom={}

// Ladder in a tier that needs a team: the picked team is sent and the search starts directly,
// with nothing chosen on Home (Showdown's own Battle! button would stop at "Please select a team")
sent=[];teams=[];app.user={get:k=>k==='named'}
s=new Session(1,1,{format:'gen9ou',label:'Gen 9 OU',mode:'ladder',team:'Sun'})
assert.deepEqual(s.update(0,undefined,false),{});assert.deepEqual(sent,['/search gen9ou']);assert.equal(teams[0].name,'Sun');assert(s.pending)
s.update(2000,undefined,false);assert.equal(sent.length,1,'searches once');assert.match(s.summary(),/searching/)
s.cancel();assert.deepEqual(sent,['/search gen9ou','/cancelsearch'])
// A team that was renamed or deleted falls back to the first team for the tier
sent=[];teams=[];s=new Session(1,1,{format:'gen9ou',mode:'ladder',team:'Gone'});s.update(0,undefined,false);assert.equal(teams[0].name,'Rain')
// Not logged in
app.user={get:()=>false};assert.match(new Session(1,1,{format:'gen9ou',mode:'ladder'}).update(0,undefined,false).stop,/Log in/)
delete app.user;sent=[];teams=[]
console.log('ladder ok')

// Challenge: one challenge, random format sends no team, a decline stops the session
s=new Session(1,1,{format:'gen9randombattle',mode:'challenge',target:'Rival Name'})
s.update(0,undefined,false);assert.deepEqual(sent,['/challenge rivalname, gen9randombattle']);assert.equal(teams[0],null)
app.rooms[''].challengeTo={to:'Rival Name',format:'gen9randombattle'}
s.update(3000,undefined,false);s.update(6000,undefined,false);assert.equal(sent.length,1)
app.rooms[''].challengeTo=null
assert.deepEqual(s.update(7000,undefined,false),{})
assert.match(s.update(10000,undefined,false).stop,/declined or cancelled/)
s.cancel()
console.log('challenge ok')

// Stopping a pending challenge cancels it on the server
sent=[]
s=new Session(1,1,{format:'gen9randombattle',mode:'challenge',target:'Rival'})
s.update(0,undefined,false);s.cancel();assert.deepEqual(sent,['/challenge rival, gen9randombattle','/cancelchallenge rival'])

// Smogon sets become roles, with spreads used by the calculator
const {convert}=require('./smogon'),{analyze,filter}=require('./core')
const book=convert({'Great Tusk':{'Bulky Spinner':{moves:['Rapid Spin',['Headlong Rush','Earthquake'],'Ice Spinner','Knock Off'],ability:'Protosynthesis',item:['Booster Energy','Leftovers'],nature:'Jolly',evs:{hp:252,atk:4,spe:252},teratypes:['Steel']},'Bulk Up':{moves:['Bulk Up','Headlong Rush','Ice Spinner','Rapid Spin'],ability:'Protosynthesis',item:'Leftovers',nature:'Impish',evs:[{hp:252,def:252,spd:4}],teratypes:'Steel'}},Kingambit:{'Swords Dance':{moves:['Swords Dance','Kowtow Cleave','Sucker Punch','Iron Head'],ability:'Supreme Overlord',item:'Black Glasses',nature:'Adamant',evs:{hp:200,atk:252,spe:56}}}})
assert.equal(book['Great Tusk'].sets.length,2);assert.equal(book['Great Tusk'].level,100)
assert.deepEqual(book['Great Tusk'].sets[0].items,['Booster Energy','Leftovers']);assert.equal(book['Great Tusk'].sets[1].evs.def,252)
assert.equal(filter({name:'Great Tusk',moves:['Bulk Up']},book).length,1)
assert.equal(filter({name:'Great Tusk',moves:['Earthquake']},book)[0].role,'Bulky Spinner')
const x={book,me:{name:'Kingambit',level:100,hp:100,moves:['Kowtow Cleave','Sucker Punch','Iron Head','Swords Dance'],item:'Black Glasses',ability:'Supreme Overlord',boosts:{}},foe:{name:'Great Tusk',level:100,hp:100,moves:[],boosts:{}},ours:{},theirs:{},field:[]}
const a=analyze(x)
assert.equal(a.roles.length,2);assert(a.speeds.length>=1);assert(a.attacks.every(([,d])=>d!=='—'),'damage for every move')
console.log('Smogon sets ok',a.attacks.map(v=>v.join(' ')).join(' | '),'speed',a.mine,'vs',a.speeds.join('/'))

// Team Preview: the lead with the best matchup comes first
const {rankLeads}=require('./leads')
const side=[{name:'Blissey',level:100,hp:100,moves:['Seismic Toss','Soft-Boiled'],boosts:{}},{name:'Kingambit',level:100,hp:100,moves:['Kowtow Cleave','Sucker Punch','Iron Head'],item:'Black Glasses',ability:'Supreme Overlord',boosts:{}}]
const leads=rankLeads({book,side,ours:{},theirs:{},field:[]},['Great Tusk','Kingambit'])
assert.equal(leads.length,2);assert(leads.every(l=>Number.isFinite(l.score)))
console.log('Leads',leads.map(l=>l.name+' '+l.score.toFixed(1)).join(', '))
console.log('Mode tests passed')
