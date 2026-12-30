// MoveMaster panel stylesheet. Lives in its own shadow root so Showdown's CSS never leaks in.
module.exports=`
:host{all:initial;position:fixed;top:120px;right:16px;z-index:9999;color-scheme:dark;
 --a1:#ff7a1a;--a2:#ffc15e;--w:376px;--scale:1;--alpha:.94;
 --bg:rgba(11,16,27,var(--alpha));--bg2:rgba(22,31,48,.72);--bg3:rgba(34,46,68,.6);
 --line:rgba(150,180,220,.13);--line2:rgba(150,180,220,.22);
 --fg:#eef4fb;--fg2:#b4c3d4;--fg3:#7d8ea3;
 --good:#4be3a0;--mid:#ffc857;--bad:#ff6b7a;
 --hp-hi:linear-gradient(90deg,#3ddc97,#7cf5b6);--hp-mid:linear-gradient(90deg,#f5b83d,#ffd76a);--hp-lo:linear-gradient(90deg,#ff4d5e,#ff8a7a);
 --r:16px;--pad:14px;--gap:10px;
 font:13px/1.45 Inter,"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif;color:var(--fg);
 font-feature-settings:"tnum" 1,"ss01" 1;-webkit-font-smoothing:antialiased}
:host([theme=cosmic]){--bg:rgba(7,5,9,var(--alpha));--bg2:rgba(26,18,22,.62);--bg3:rgba(44,30,30,.6);--line:rgba(255,170,110,.12);--line2:rgba(255,170,110,.22);--fg2:#c9bdb4;--fg3:#8f8178}
:host([theme=sakura]){--bg:rgba(24,10,22,var(--alpha));--bg2:rgba(52,24,44,.55);--bg3:rgba(74,36,62,.55);--line:rgba(255,170,215,.14);--line2:rgba(255,170,215,.24);--fg2:#d6bfcc;--fg3:#9c8494}
:host([theme=abyss]){--bg:rgba(4,16,22,var(--alpha));--bg2:rgba(12,38,48,.6);--bg3:rgba(18,56,68,.55);--line:rgba(120,230,220,.13);--line2:rgba(120,230,220,.23);--fg2:#b5cfd0;--fg3:#7d9799}
:host([theme=obsidian]){--bg:rgba(4,5,8,var(--alpha));--bg2:rgba(18,20,26,.85);--bg3:rgba(30,33,42,.8);--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.15)}
:host([theme=aurora]){--bg:rgba(13,12,30,var(--alpha));--bg2:rgba(30,26,58,.6);--bg3:rgba(46,40,84,.55);--line:rgba(190,170,255,.14);--line2:rgba(190,170,255,.24)}
:host([density=compact]){--pad:10px;--gap:7px;font-size:12px}
:host([nomotion]) *{animation:none!important;transition:none!important}
*{box-sizing:border-box}
.panel{position:relative;width:min(var(--w),94vw);zoom:var(--scale);border-radius:var(--r);overflow:hidden;
 background:radial-gradient(120% 60% at 100% 0%,color-mix(in srgb,var(--a2) 16%,transparent),transparent 60%),radial-gradient(90% 50% at 0% 100%,color-mix(in srgb,var(--a1) 12%,transparent),transparent 60%),var(--bg);
 border:1px solid var(--line2);box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 24px 60px -12px rgba(0,0,0,.6),0 8px 24px -8px rgba(0,0,0,.5);
 animation:rise .35s cubic-bezier(.2,.8,.2,1)}
:host([blur]) .panel{backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4)}
/* Particles sit behind everything else in the panel */
.fx{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.95}
.panel>header,.panel>nav,.panel>main,.panel>footer{position:relative;z-index:1}
:host([theme=cosmic]) .panel::before{content:"";position:absolute;inset:-20%;z-index:0;pointer-events:none;
 background:radial-gradient(40% 28% at 85% 8%,rgba(255,110,30,.22),transparent 70%),radial-gradient(35% 30% at 10% 70%,rgba(255,170,80,.10),transparent 70%),radial-gradient(30% 22% at 60% 95%,rgba(150,60,255,.08),transparent 70%);
 animation:nebula 40s ease-in-out infinite alternate}
@keyframes nebula{to{transform:translate(4%,-3%) rotate(4deg)}}
@keyframes rise{from{opacity:0;transform:translateY(8px) scale(.985)}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes pulse{50%{opacity:.45}}
@keyframes sheen{to{background-position:200% 0}}

header{display:flex;align-items:center;gap:10px;padding:11px var(--pad);cursor:grab;touch-action:none;user-select:none;
 background:linear-gradient(180deg,rgba(255,255,255,.05),transparent);border-bottom:1px solid var(--line)}
header:active{cursor:grabbing}
.logo{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;flex:none;
 background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 4px 14px -2px color-mix(in srgb,var(--a1) 55%,transparent)}
.logo svg{width:16px;height:16px}
.brand{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
.brand b{font-size:14.5px;font-weight:700;letter-spacing:.2px}
.brand b span{background:linear-gradient(90deg,var(--a1),var(--a2));-webkit-background-clip:text;background-clip:text;color:transparent}
.brand small{color:var(--fg3);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gl{display:flex;align-items:center;gap:6px;padding:3px 9px 3px 7px;border-radius:99px;background:var(--bg2);border:1px solid var(--line);font-size:11px;color:var(--fg2);white-space:nowrap;cursor:pointer}
.gl i{width:7px;height:7px;border-radius:50%;background:var(--fg3);box-shadow:0 0 0 3px rgba(125,142,163,.15)}
.gl[data-s=online] i{background:var(--good);box-shadow:0 0 0 3px color-mix(in srgb,var(--good) 22%,transparent),0 0 10px var(--good)}
.gl[data-s=checking] i,.gl[data-s=thinking] i{background:var(--mid);animation:pulse 1s infinite}
.gl[data-s=offline] i{background:var(--bad);box-shadow:0 0 0 3px color-mix(in srgb,var(--bad) 22%,transparent)}
.icon-btn{appearance:none;border:1px solid var(--line);background:var(--bg2);color:var(--fg2);width:28px;height:28px;border-radius:9px;display:grid;place-items:center;cursor:pointer;flex:none;transition:.15s}
.icon-btn:hover{color:var(--fg);border-color:var(--line2);background:var(--bg3)}
.icon-btn svg{width:15px;height:15px}
.icon-btn.on{color:var(--a1);border-color:color-mix(in srgb,var(--a1) 50%,transparent);background:color-mix(in srgb,var(--a1) 14%,var(--bg2))}

nav{display:flex;gap:2px;padding:6px var(--pad) 0;border-bottom:1px solid var(--line)}
nav button{appearance:none;flex:1;background:none;border:0;color:var(--fg3);font:inherit;font-size:12px;font-weight:600;padding:8px 4px 9px;cursor:pointer;position:relative;transition:color .15s;border-radius:8px 8px 0 0}
nav button:hover{color:var(--fg2)}
nav button[aria-selected=true]{color:var(--fg)}
nav button[aria-selected=true]::after{content:"";position:absolute;left:18%;right:18%;bottom:-1px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--a1),var(--a2));box-shadow:0 0 12px var(--a1)}
nav .count{display:inline-block;min-width:16px;padding:0 4px;margin-left:4px;border-radius:99px;background:var(--bg3);color:var(--fg2);font-size:10px;line-height:15px}

main{max-height:var(--maxh,calc(100vh - 230px));min-height:140px;overflow:auto;padding:var(--pad);scrollbar-width:thin;scrollbar-color:var(--line2) transparent}
main::-webkit-scrollbar{width:8px}main::-webkit-scrollbar-thumb{background:var(--line2);border-radius:8px;border:2px solid transparent;background-clip:padding-box}
.tab{display:none;flex-direction:column;gap:var(--gap)}.tab.on{display:flex}
.stack{display:flex;flex-direction:column;gap:var(--gap)}#rec:empty{display:none}
:host([mini]) nav,:host([mini]) main,:host([mini]) footer{display:none}
:host([mini]) .panel{width:330px}:host([mini]) #gear,:host([mini]) #ovBtn,:host([mini]) .grip{display:none}:host([mini]) header{border-bottom:0}

.card{background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:11px 12px}
.card>h3,.sec-h{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--fg3);display:flex;align-items:center;justify-content:space-between;gap:8px}
.muted,small{color:var(--fg3);font-size:11.5px}
p{margin:4px 0;white-space:pre-line}
b{font-weight:650}
.warn{color:var(--mid)}
.empty-state{display:grid;place-items:center;text-align:center;padding:26px 8px;gap:8px;color:var(--fg2)}
.empty-state svg{width:44px;height:44px;opacity:.85}

.vs{display:grid;grid-template-columns:1fr 1fr;gap:8px;position:relative}
.vs::after{content:"VS";position:absolute;left:50%;top:22px;transform:translateX(-50%);font-size:9.5px;font-weight:800;letter-spacing:1px;color:var(--fg3);background:var(--bg);border:1px solid var(--line);padding:2px 6px;border-radius:99px}
.fighter{background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px;min-width:0;display:flex;flex-direction:column;gap:6px;position:relative;overflow:hidden}
.fighter::before{content:"";position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,var(--a1),var(--a2));opacity:.9}
.fighter.foe::before{background:linear-gradient(90deg,#ff6b7a,#ffb36b)}
.fighter.empty{justify-content:center;min-height:110px;color:var(--fg3)}
.who{display:flex;align-items:center;gap:6px;min-width:0}
.nm{min-width:0;display:flex;flex-direction:column;line-height:1.2}
.nm b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nm small{font-size:10.5px}
.types,.chips{display:flex;flex-wrap:wrap;gap:4px}.chips:empty{display:none}
.meta{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.icon{display:inline-block;width:40px;height:30px;flex:none;image-rendering:auto}
.icon.lg{transform:scale(1.15);transform-origin:left center;margin-right:4px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45))}
.icon.blank{width:0}
.type{display:inline-flex;align-items:center;height:19px;padding:0 8px;border-radius:6px;font-size:10.5px;font-weight:700;letter-spacing:.3px;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.35);
 background:linear-gradient(180deg,color-mix(in srgb,var(--t) 92%,#fff),color-mix(in srgb,var(--t) 78%,#000));box-shadow:0 0 0 1px color-mix(in srgb,var(--t) 60%,#000) inset}
.type.sm{height:16px;padding:0 6px;font-size:9.5px;border-radius:5px}
.chip{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:6px;font-size:10px;font-weight:700;color:var(--c,var(--fg2));background:color-mix(in srgb,var(--c,#7d8ea3) 16%,transparent);border:1px solid color-mix(in srgb,var(--c,#7d8ea3) 30%,transparent);white-space:nowrap}
.chip.up{--c:var(--good)}.chip.down{--c:var(--bad)}.chip.warn{--c:var(--mid)}.chip.tera{--c:#7fd3ff}
.hprow{display:flex;align-items:center;gap:7px}
.hp{flex:1;height:7px;border-radius:7px;background:rgba(0,0,0,.35);box-shadow:0 0 0 1px var(--line) inset;overflow:hidden}
.hp.thin{height:3px;flex:none;width:100%}
.hp i{display:block;height:100%;border-radius:inherit;transform-origin:left;animation:grow .6s cubic-bezier(.2,.8,.2,1)}
.num{font-variant-numeric:tabular-nums;font-weight:650;font-size:12px;color:var(--fg)}

.tag{display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius:99px;font-size:10px;font-weight:800;letter-spacing:.4px;text-transform:uppercase}
.tag.good{color:#062b1c;background:var(--good)}.tag.mid{color:#2b1d00;background:var(--mid)}.tag.bad{color:#2b0006;background:var(--bad)}.tag.info{color:var(--fg);background:var(--bg3)}

.speed .sp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:7px}
.sp-track{position:relative;height:8px;border-radius:8px;background:rgba(0,0,0,.3);box-shadow:0 0 0 1px var(--line) inset}
.sp-track i{position:absolute;top:-2px;height:12px;border-radius:6px}
.sp-track i.me{width:4px;margin-left:-2px;background:var(--a1);box-shadow:0 0 10px var(--a1)}
.sp-track i.foe{background:linear-gradient(90deg,#ff6b7a,#ffb36b);opacity:.85}
.sp-legend{display:flex;justify-content:space-between;margin-top:7px;font-size:11.5px;color:var(--fg2)}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;vertical-align:1px}.dot.me{background:var(--a1)}.dot.foe{background:#ff8a72}

.rec{position:relative;border-radius:14px;padding:12px;overflow:hidden;
 background:linear-gradient(135deg,color-mix(in srgb,var(--a1) 20%,transparent),color-mix(in srgb,var(--a2) 14%,transparent)),var(--bg2);
 border:1px solid color-mix(in srgb,var(--a1) 40%,transparent);box-shadow:0 10px 30px -12px color-mix(in srgb,var(--a1) 45%,transparent)}
.rec::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.07) 50%,transparent 70%);background-size:200% 100%;animation:sheen 3.5s linear infinite;pointer-events:none}
.rec.calc{background:var(--bg2);border-color:var(--line2);box-shadow:none}.rec.calc::after{display:none}
.rec.wait{background:var(--bg2);border-style:dashed;border-color:var(--line2);box-shadow:none}.rec.wait::after{display:none}
.rec-top{display:flex;align-items:center;gap:10px}
.rec-main{flex:1;min-width:0}
.rec-main small{display:block;text-transform:uppercase;letter-spacing:.7px;font-size:10px;font-weight:700;color:var(--fg2)}
.rec-main strong{display:block;font-size:17px;font-weight:750;letter-spacing:.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rec-why{margin-top:6px;font-size:11.5px;color:var(--fg2)}
.ring{width:44px;height:44px;flex:none}
.ring circle{fill:none;stroke-width:4}.ring .bg{stroke:rgba(255,255,255,.1)}
.ring .fg{stroke:var(--a1);stroke-linecap:round;transform:rotate(-90deg);transform-origin:center;filter:drop-shadow(0 0 4px var(--a1))}
.ring text{fill:var(--fg);font-size:11px;font-weight:750}
.agree{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:11.5px;color:var(--fg2)}
.ranks{display:flex;flex-direction:column;gap:5px;margin-top:9px}
.rk{display:grid;grid-template-columns:16px 1fr 42px;align-items:center;gap:7px;font-size:12px}
.rk span:first-child{color:var(--fg3);font-weight:700;font-size:11px}
.rk .bar{position:relative;height:20px;border-radius:6px;background:rgba(0,0,0,.25);overflow:hidden}
.rk .bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,color-mix(in srgb,var(--a1) 55%,transparent),color-mix(in srgb,var(--a2) 40%,transparent));transform-origin:left;animation:grow .6s cubic-bezier(.2,.8,.2,1)}
.rk .bar em{position:relative;font-style:normal;padding:0 8px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.rk.off{opacity:.45}
.rk b{text-align:right;font-size:11.5px}
.eval{margin-top:10px}
.eval .track{position:relative;height:8px;border-radius:8px;background:linear-gradient(90deg,color-mix(in srgb,var(--bad) 55%,transparent),rgba(255,255,255,.08) 50%,color-mix(in srgb,var(--good) 55%,transparent))}
.eval .track b{position:absolute;top:-3px;width:4px;height:14px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff}
.eval .lbl{display:flex;justify-content:space-between;font-size:10.5px;color:var(--fg3);margin-top:4px}

.mvs{display:flex;flex-direction:column;gap:7px}
.mv{display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:9px;border:1px solid transparent;transition:.15s}
.mv:hover{background:rgba(255,255,255,.03);border-color:var(--line)}
.mv.hot{background:color-mix(in srgb,var(--a1) 10%,transparent);border-color:color-mix(in srgb,var(--a1) 35%,transparent)}
.mv-top{display:flex;align-items:center;gap:6px;min-width:0}
.mv-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.mv .num{font-size:11.5px;min-width:52px;text-align:right}
.pip{flex:none;width:9px;height:9px;border-radius:3px;background:var(--t);box-shadow:0 0 0 1px color-mix(in srgb,var(--t) 50%,#000),0 0 8px -1px var(--t)}
.cat{font-size:9px;font-weight:800;letter-spacing:.5px;color:var(--fg3)}
.seen{color:var(--mid);font-size:9px}
kbd{font:inherit;font-size:10px;font-weight:700;min-width:18px;height:18px;padding:0 4px;display:inline-grid;place-items:center;border-radius:5px;background:var(--bg3);border:1px solid var(--line2);border-bottom-width:2px;color:var(--fg2)}
.dmg{position:relative;height:6px;border-radius:6px;background:rgba(0,0,0,.3);box-shadow:0 0 0 1px var(--line) inset}
.dmg i{position:absolute;top:0;bottom:0;border-radius:6px;transform-origin:left;animation:grow .55s cubic-bezier(.2,.8,.2,1)}
.dmg i.lo{left:0;background:linear-gradient(90deg,color-mix(in srgb,var(--a2) 70%,transparent),var(--a1))}
.dmg i.hi{background:color-mix(in srgb,var(--a1) 35%,transparent)}
.dmg.maybe i.lo{background:linear-gradient(90deg,#d9932b,var(--mid))}.dmg.maybe i.hi{background:color-mix(in srgb,var(--mid) 35%,transparent)}
.dmg.ko i.lo{background:linear-gradient(90deg,#1fb87a,var(--good))}.dmg.ko i.hi{background:color-mix(in srgb,var(--good) 35%,transparent)}
.threat .dmg i.lo{background:linear-gradient(90deg,#c9405a,var(--bad))}.threat .dmg i.hi{background:color-mix(in srgb,var(--bad) 35%,transparent)}
.dmg .mark{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:#fff;opacity:.75;border-radius:2px}

.kv{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0;font-size:12px}
.kv>span:first-child{color:var(--fg2)}
.kv .chips{justify-content:flex-end}
.team{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.mon{display:flex;flex-direction:column;align-items:center;gap:3px;padding:3px 2px 4px;border-radius:8px;background:rgba(0,0,0,.18);border:1px solid transparent;min-width:0}
.mon.on{border-color:color-mix(in srgb,var(--a1) 45%,transparent);background:color-mix(in srgb,var(--a1) 10%,transparent)}
.mon.down{opacity:.38;filter:grayscale(1)}
.mon .icon{width:40px;height:30px}
.mon .ab{font-size:10px;font-weight:700;height:30px;display:grid;place-items:center;color:var(--fg2)}
.callout{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:10px;font-size:12px;background:color-mix(in srgb,var(--mid) 12%,transparent);border:1px solid color-mix(in srgb,var(--mid) 30%,transparent);color:#ffe2a8}
.callout.info{background:color-mix(in srgb,var(--a2) 10%,transparent);border-color:color-mix(in srgb,var(--a2) 28%,transparent);color:var(--fg2)}

details{border-radius:10px}
details>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 2px;font-size:12px;font-weight:600;color:var(--fg2)}
details>summary::-webkit-details-marker{display:none}
details>summary::after{content:"";width:7px;height:7px;border-right:2px solid var(--fg3);border-bottom:2px solid var(--fg3);transform:rotate(45deg) translateY(-2px);transition:transform .2s}
details[open]>summary::after{transform:rotate(225deg) translateY(-2px)}
details p{font-size:11.5px;color:var(--fg2)}
.role summary b{color:var(--fg);flex:1}
.pctpill{font-size:10.5px;color:var(--fg3);font-weight:700}

button.btn{appearance:none;font:inherit;font-size:12px;font-weight:650;color:var(--fg);background:var(--bg3);border:1px solid var(--line2);border-radius:9px;padding:7px 12px;cursor:pointer;transition:.15s;display:inline-flex;align-items:center;justify-content:center;gap:6px}
button.btn:hover{border-color:color-mix(in srgb,var(--a1) 55%,transparent);background:color-mix(in srgb,var(--a1) 12%,var(--bg3))}
button.btn.primary{color:#04121a;border-color:transparent;background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 6px 18px -6px color-mix(in srgb,var(--a1) 60%,transparent)}
button.btn.danger{color:#ffd9dd;background:color-mix(in srgb,var(--bad) 16%,transparent);border-color:color-mix(in srgb,var(--bad) 40%,transparent)}
button.btn.danger:hover{background:color-mix(in srgb,var(--bad) 28%,transparent)}
button.btn:disabled{opacity:.45;cursor:not-allowed}
button.btn.ghost{background:transparent;border-color:var(--line);color:var(--fg3);padding:3px 9px;font-size:11px;text-transform:none;letter-spacing:0}
button.btn.ghost:hover{color:var(--fg);border-color:var(--line2)}
.seg button:disabled{opacity:.45;cursor:not-allowed}
.search{margin-bottom:2px}
.teams{display:grid;grid-template-columns:1fr;gap:6px;margin-top:6px}
.teamcard{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;width:100%;text-align:left;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);color:var(--fg);cursor:pointer;transition:border-color .15s,background .15s}
.teamcard:hover:not(:disabled){border-color:var(--a2)}
.teamcard.on{border-color:var(--a1);background:color-mix(in srgb,var(--a1) 14%,var(--bg2));box-shadow:0 0 0 1px var(--a1) inset}
.teamcard:disabled{opacity:.55;cursor:default}
.teamcard .tn{font-weight:700;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.teamcard .tm{display:flex;flex-wrap:wrap;gap:0;max-width:100%}
.teamcard .tm>*{flex:none}
.teamcard .tm i{font-style:normal;font-size:10px;opacity:.7;width:22px;text-align:center}
.ready{display:grid;gap:2px}
.rd{display:grid;grid-template-columns:14px 1fr;column-gap:8px;align-items:baseline;padding:5px 0}
.rd i{width:8px;height:8px;border-radius:50%;background:var(--fg3);align-self:center;grid-row:span 2}
.rd.ok i{background:var(--good)}.rd.bad i{background:var(--bad);box-shadow:0 0 8px var(--bad)}.rd.warn i{background:var(--mid)}.rd.wait i{background:var(--a2);animation:pulse 1.2s ease-in-out infinite}
.rd span{font-size:12.5px;font-weight:600}.rd small{grid-column:2;font-size:11px;color:var(--fg2)}.rd small:empty{display:none}
.rd.bad span{color:var(--bad)}
.rec-grid{margin-top:8px}
.btn.tiny{font-size:11px;padding:3px 8px;margin-top:2px}
.sub{margin:12px 0 2px;font-size:10.5px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--a2)}
.note{display:block;margin-top:6px;line-height:1.4}
.credits{text-align:center;display:block;line-height:1.5}
.themes{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:6px}
.theme-tile{appearance:none;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:5px;align-items:stretch;padding:5px;border-radius:11px;background:rgba(0,0,0,.2);border:1px solid var(--line);color:var(--fg2);font-size:11px;font-weight:650;transition:.15s}
.theme-tile:hover{border-color:var(--line2);color:var(--fg)}
.theme-tile[aria-pressed=true]{border-color:var(--a1);color:var(--fg);box-shadow:0 0 0 2px color-mix(in srgb,var(--a1) 30%,transparent)}
.theme-tile i{display:block;height:34px;border-radius:7px;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset}
.th-cosmic{background:radial-gradient(circle at 75% 25%,#ff7a1a 0 2px,transparent 3px),radial-gradient(circle at 30% 60%,#ffc15e 0 1px,transparent 2px),radial-gradient(70% 90% at 80% 10%,rgba(255,110,30,.55),transparent 70%),#07050a}
.th-midnight{background:radial-gradient(circle at 70% 40%,#4cc9ff 0 1.5px,transparent 2.5px),radial-gradient(80% 90% at 90% 0%,rgba(76,201,255,.4),transparent 70%),#0b101b}
.th-aurora{background:linear-gradient(160deg,transparent 30%,rgba(167,139,250,.55) 50%,rgba(244,114,182,.35) 65%,transparent 80%),#0d0c1e}
.th-sakura{background:radial-gradient(ellipse 4px 2px at 30% 35%,#ff9ccc,transparent),radial-gradient(ellipse 4px 2px at 70% 65%,#ffc2df,transparent),radial-gradient(80% 90% at 10% 100%,rgba(255,126,182,.4),transparent 70%),#180a16}
.th-abyss{background:radial-gradient(circle at 35% 70%,transparent 3px,rgba(94,242,196,.8) 3.5px,transparent 4.5px),radial-gradient(90% 90% at 50% 110%,rgba(56,182,255,.35),transparent 70%),#04101a}
.th-obsidian{background:radial-gradient(circle at 60% 40%,#ffd166 0 1px,transparent 2px),linear-gradient(135deg,#050506,#14151a)}
.btns{display:flex;gap:6px;flex-wrap:wrap}.btns.grid2{display:grid;grid-template-columns:1fr 1fr}.btns .btn{flex:1}
.card>h3 .btns .btn,.card>h3>.btn{flex:none;padding:5px 10px;font-size:11.5px;text-transform:none;letter-spacing:0}

.field{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0}
.field+.field{border-top:1px solid var(--line)}
.field>div{min-width:0}
.field>div>span{display:block;font-weight:600;font-size:12.5px}
.field>div>small{display:block;line-height:1.35;margin-top:1px}
.field.col{flex-direction:column;align-items:stretch}
input[type=text],input[type=number],select,textarea{font:inherit;font-size:12.5px;color:var(--fg);background:rgba(0,0,0,.28);border:1px solid var(--line2);border-radius:9px;padding:7px 10px;outline:none;transition:.15s;width:100%}
input[type=text]:focus,input[type=number]:focus,select:focus{border-color:var(--a1);box-shadow:0 0 0 3px color-mix(in srgb,var(--a1) 20%,transparent)}
input.short,select.short{width:138px;flex:none}
select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--fg3) 50%),linear-gradient(135deg,var(--fg3) 50%,transparent 50%);background-position:calc(100% - 14px) 52%,calc(100% - 9px) 52%;background-size:5px 5px;background-repeat:no-repeat;padding-right:24px;cursor:pointer}
select option{background:#141b28;color:var(--fg)}
input:disabled{opacity:.5}
.sw{position:relative;flex:none;width:38px;height:22px}
.sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}
.sw i{position:absolute;inset:0;border-radius:99px;background:rgba(255,255,255,.12);box-shadow:0 0 0 1px var(--line2) inset;transition:.2s}
.sw i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#dfe7f1;box-shadow:0 2px 5px rgba(0,0,0,.4);transition:.2s cubic-bezier(.3,1.4,.5,1)}
.sw input:checked+i{background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 0 12px -2px var(--a1)}
.sw input:checked+i::after{left:19px;background:#fff}
.sw input:focus-visible+i{outline:2px solid var(--a1);outline-offset:2px}
.sw input:disabled+i{opacity:.45}
.slider{display:flex;align-items:center;gap:10px;width:100%}
.slider output{min-width:54px;text-align:right;font-weight:650;font-size:12px;color:var(--fg)}
input[type=range]{flex:1;appearance:none;height:5px;border-radius:5px;outline:none;cursor:pointer;
 background:linear-gradient(90deg,var(--a1) 0 var(--p,50%),rgba(255,255,255,.12) var(--p,50%) 100%)}
input[type=range]::-webkit-slider-thumb{appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px color-mix(in srgb,var(--a1) 35%,transparent),0 2px 6px rgba(0,0,0,.5)}
.swatches{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
.swatch{appearance:none;width:26px;height:26px;border-radius:50%;cursor:pointer;border:2px solid transparent;background:linear-gradient(135deg,var(--s1),var(--s2));box-shadow:0 0 0 1px var(--line2);transition:.15s}
.swatch[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 3px color-mix(in srgb,var(--s1) 45%,transparent),0 0 14px -2px var(--s1)}
.swatch.custom{position:relative;overflow:hidden;background:conic-gradient(#ff5c8a,#ffd166,#5ef2c4,#38b6ff,#a78bfa,#ff5c8a)}
.swatch.custom input{position:absolute;inset:-6px;opacity:0;cursor:pointer}
.seg{display:flex;padding:3px;gap:3px;border-radius:10px;background:rgba(0,0,0,.28);border:1px solid var(--line)}
.seg button{appearance:none;flex:1;font:inherit;font-size:11.5px;font-weight:650;color:var(--fg3);background:none;border:0;border-radius:7px;padding:5px 8px;cursor:pointer}
.seg button[aria-pressed=true]{color:var(--fg);background:var(--bg3);box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 2px 8px rgba(0,0,0,.3)}
.checks{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.checks label{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--fg2);cursor:pointer;padding:5px 8px;border-radius:8px;background:rgba(0,0,0,.18);border:1px solid var(--line)}
.checks input{accent-color:var(--a1);width:14px;height:14px;margin:0}

.stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}
#progress:empty{display:none}
.stat{padding:8px;border-radius:10px;background:rgba(0,0,0,.2);border:1px solid var(--line);text-align:center}
.stat b{display:block;font-size:16px}.stat small{font-size:10px;text-transform:uppercase;letter-spacing:.5px}
.live-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--good);box-shadow:0 0 8px var(--good);animation:pulse 1.4s infinite;margin-right:6px}
#progress{font-size:12px;color:var(--fg2);margin:0}
.log{display:flex;flex-direction:column;gap:4px;font-size:11.5px}
.log .ln{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.18);border:1px solid var(--line)}
.log .ln b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.log .ln small{white-space:nowrap}
.res{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.dexmon{padding:9px 10px;border-radius:10px;background:var(--bg2);border:1px solid var(--line)}
.dexmon .who{margin-bottom:4px}

footer{display:flex;align-items:center;gap:8px;padding:8px var(--pad);border-top:1px solid var(--line);background:rgba(0,0,0,.18);font-size:11.5px;color:var(--fg2);min-height:34px}
footer svg{width:14px;height:14px;flex:none;color:var(--a1)}
#info{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#engine{white-space:nowrap;color:var(--fg3)}
#engine.warn{color:var(--mid)}
.grip{position:absolute;left:0;top:0;bottom:0;width:6px;cursor:ew-resize;z-index:2}
.grip:hover{background:linear-gradient(90deg,color-mix(in srgb,var(--a1) 30%,transparent),transparent)}
[hidden]{display:none!important}
`
