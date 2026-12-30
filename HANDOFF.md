# MoveMaster: handoff notes

This file gets a new developer or agent up to speed on MoveMaster without needing earlier conversations. It's written as of version 5.1.0 (main, Dec 30 2026).

**The most important thing to know: nothing here has been confirmed working in a live Showdown battle.** All testing so far ran in Node, jsdom and headless Chrome against mocked Showdown objects. The owner's live test of 5.0 showed the bot queuing and joining a rated OU game on its own, then stalling at Team Preview. 5.1.0 fixes the cause of that stall (see "Known issues"), but hasn't been run live since.

## What it is

MoveMaster (formerly TurnScout) is a Manifest V3 Chrome/Edge extension for Pokémon Showdown's classic client (`play.pokemonshowdown.com`). It does three things:

- A side panel that reads the battle and recommends a play.
- A quiet overlay on Showdown's own move and switch buttons.
- An optional automated mode for registered bot accounts. It queues for games, accepts challenges or challenges a player, picks a lead at Team Preview, and plays each turn.

Formats: Gen 9 Random Battle, OU, UU and RU, singles only.

Engines:
- **OU, UU, RU:** a built-in search. This is [poke-engine](https://github.com/pmariglia/poke-engine) (pmariglia's Rust battle simulator, MIT, the engine behind Foul Play), compiled to WebAssembly and run inside the extension.
- **Random Battle:** [Gladion v1.1](https://huggingface.co/Panure/gladion-v1.1-22m), an ONNX policy network served by a local Python server the user installs separately.
- **Both, as a fallback:** a damage calculator built on `@smogon/calc`.

## Layout

```
extension/            what the browser loads (Load unpacked → this folder)
  manifest.json       MV3, permissions: storage, offscreen; hosts: 127.0.0.1 (Gladion), data.pkmn.cc
  scout.js            BUILT bundle of source/ui.js, runs in the page's MAIN world (reads window.app)
  bridge.js           isolated-world content script, relays window.postMessage <-> chrome.runtime
  worker.js           service worker: Gladion HTTP calls, data.pkmn.cc downloads, the offscreen search host
  usage.js            trims data.pkmn.cc usage stats before storage (importScripts'd by worker.js)
  search/
    host.html/.js     offscreen document; runs up to 4 module Web Workers
    engine.js         one worker: loads the WebAssembly and calls search()
    movemaster_engine.js, movemaster_engine_bg.wasm   BUILT by wasm-bindgen from engine-wasm/
source/               panel source, bundled by esbuild into extension/scout.js
  ui.js               the panel: tabs, settings UI, turn loop (tick), Team Preview, ready check, record
  native.js           Showdown battle → poke-engine state strings; usage-based set sampling; merges results
  session.js          automated play: ladder search, accept, challenge, multi-room focus
  reader.js           reads room.battle / room.request into a simple shape for the calculator
  core.js, policy.js, tactics.js, leads.js   calculator, calculator policy, lead ranking
  link.js             Gladion packet builder and result → choices
  smogon.js           converts data.pkmn.cc published sets
  settings.js         settings store (localStorage key movemaster.settings.v1), sanitize, migrations
  overlay.js          the overlay on Showdown's buttons
  style.js, view.js, particles.js   look, themes, particle effects
  *.cjs               tests (see "Build and test")
engine/server.py      Gladion's local HTTP server (127.0.0.1:18741), user supplies the model files
engine-wasm/          small Rust crate wrapping poke-engine for WebAssembly
Start Gladion.cmd     Windows launcher for the Gladion server
```

## How the main pieces work

### Message flow

1. `scout.js` (page) posts `movemaster.ask` with `engine: 'search' | 'gladion'`.
2. `bridge.js` checks it and forwards it with `chrome.runtime.sendMessage`.
3. `worker.js` handles it:
   - For `search`, it creates the offscreen page (`search/host.html`) if needed, then sends `{target:'movemaster.search', states, ms}`. If the page isn't listening yet, it retries for up to about 2 s.
   - For `gladion`, it POSTs to `127.0.0.1:18741/choose`.
4. The result comes back as `movemaster.result`.

Set and usage data follow the same path with `movemaster.sets`. The worker downloads `data.pkmn.cc/sets/<format>.json` and `data.pkmn.cc/stats/<format>.json` and caches both in `chrome.storage.local` for a week.

### The built-in search (OU, UU, RU)

- **State building:** `native.states(room, {book, usage, n, preview})` builds `n` sampled battles as poke-engine's serialized state strings. The format is documented in poke-engine `src/state.rs` (`State::serialize`). Your side comes straight from the request: exact stats, moves, PP, items, Tera type. The foe side comes from the client's `farSide.pokemon` plus sampled hidden info. Field state (weather, terrain, Trick Room, hazards, screens, boosts, volatiles) comes from `room.battle`.
- **Set guessing:** `native.fromUsage` draws foe moves, item, ability, EV spread and Tera type in proportion to Smogon ladder usage. Revealed info is always kept. A status move rules out Choice items and Assault Vest, and a revealed Choice item or Vest fills only attacks. If a Pokémon has no usage data, it falls back to Smogon's published sets.
- **Search:** each state goes to its own Web Worker, which runs `search(state, ms, 0)`, poke-engine's `perform_mcts`. The panel merges visit shares across samples with `native.choices` and maps them back to Showdown choices (`switch <species>` and `move` / `move-tera`).
- **Team Preview** uses the same path with `team_preview=true`. Root options there are switches to each Pokémon.
- **Timer:** with Showdown's timer on (`room.battle.kickingInactive`), a search uses at most 40% of the seconds left (setting `timerAware`).
- **Checking the format:** `search.cjs` round-trips every state through poke-engine's own deserialize/serialize to prove the string is read exactly as written.

### Automated play (`session.js`)

- **Ladder:** sends the picked team with `app.sendTeam(team, cb)`, then `/search <format>`, the same thing Showdown's own Battle! button does. This avoids depending on the Home screen's format and team pickers. In team tiers, Showdown's button shows "Please select a team" unless a team is chosen there, which is why games never started before 5.0's fix.
- **Accept / challenge:** `/accept <user>` or `/challenge <user>, <format>`, both after `sendTeam`.
- **Room tracking:** battles are found as `#room-battle-<format>-*` elements. The bot only plays rooms its session picked up.
- **Starting:** the ready check (Play tab) must have no red rows: logged in, classic client, bot account confirmed (local username match only), a team for the tier.

### Turn loop (`ui.js` → `tick`, about 4 times a second)

1. Reads the room.
2. Runs the calculator.
3. Asks the engine.
4. Waits up to search time + 2.5 s.
5. Clicks the choice through Showdown's own buttons (`button[name=chooseMove|chooseSwitch|chooseTeamPreview]`).

If the engine fails, the calculator's pick plays (setting `backup`). If nothing is sent 15 s into a turn, the calculator pick or the first legal choice is played (setting `stallGuard`).

### Gladion (Random Battle)

`engine/server.py` rebuilds the battle with poke-env 0.16.1 and runs the ONNX model, checking its SHA-256. The model and helper files aren't in the repo, so the user downloads 10 files (listed in README.md) and runs `Start Gladion.cmd`.

## Build and test

```
cd source && npm ci
npx esbuild ui.js --bundle --target=chrome115 --outfile=../extension/scout.js
for t in test multi tactical gladion settings migrate modes ou search; do node $t.cjs; done
```

- `ou.cjs` and `search.cjs` run real searches on the WebAssembly engine in Node.
- `ou.cjs` drives the whole panel in jsdom: team picker, ready check, timer cap, Team Preview, a turn, and the win/loss record. It uses the client's real Team Preview shape: `hp: 0, maxhp: 1000, fainted: false`.

Rebuilding the engine (Rust and `wasm-bindgen-cli` 0.2.127, pinned to match `Cargo.toml`):

```
cd engine-wasm
cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target web --no-typescript --out-dir ../extension/search target/wasm32-unknown-unknown/release/movemaster_engine.wasm
```

poke-engine is pinned in `engine-wasm/Cargo.toml` to rev `61a305ae0e143d1a10c070386166737f305f7ae1`, with features `gen9` and `terastallization`.

**Loading it:** `chrome://extensions` or `edge://extensions` → Developer mode → Load unpacked → `extension/`. After pulling changes, press Reload there and refresh Showdown.

## What's tested and what isn't

| Area | Status |
|---|---|
| poke-engine state format | Round-trip tested in Node for normal turns, forced switches, Team Preview, fainted Pokémon, unknown sets |
| WebAssembly in a module Web Worker | Ran in headless Chromium (about 250,000 simulations in 0.8 s) |
| Offscreen page and service worker path | Not tested in a loaded extension. The owner's Edge showed `search/host.html` running and a 2.2 s search time, so it does run there |
| Ladder search with the picked team | Owner confirmed live in 5.0: it queued and joined a rated OU game |
| Team Preview lead and turn play in OU, UU, RU | Only tested with mocks. Live 5.0 stalled at Team Preview (fixed in 5.1.0, not re-tested live) |
| Random Battle with Gladion | Only tested against a stub server, never with the real model live |
| Usage-weighted guessing | Distribution tested against synthetic stats. data.pkmn.cc couldn't be reached from the dev sandbox, so the real JSON shape is assumed from `@pkmn/smogon`'s types (`LegacyDisplayUsageStatistics`: moves, items, abilities, spreads, teraTypes) |
| Accept and challenge modes | Unit tested only |

The best next step is a live end-to-end run: a registered bot account, OU, Automated mode on, watching the panel and the service worker console (`Inspect views → service worker` and `search/host.html`). A local Showdown server and client would also work, but installing their dependencies wasn't approved in the previous session.

## Known issues and risks

- **Fixed in 5.1.0:** Showdown's client stores foe Pokémon it hasn't seen in battle (all six at Team Preview, and the bench later) at `hp: 0` without `fainted`. Earlier versions read them as fainted, so poke-engine crashed (WebAssembly `unreachable`) at Team Preview, and in battle the search ignored the foe's bench. Now only `fainted` or a `fnt` status counts as out, in both `native.js` and `reader.js`. The engine returns an empty result instead of crashing when a side has no options.
- **Engine crashes are fatal for that worker:** WebAssembly builds use `panic = "abort"`, so a panic kills the worker. `host.js` drops the worker and starts a new one, and the panel falls back to the calculator. Any malformed state string will do this, which is why the round-trip tests matter.
- **Doubles, other generations and the new Preact client** (`play.pokemonshowdown.com/newclient`, or the `preactalpha` cookie) are not supported. The code relies on `window.app`, `app.sendTeam` and `#room-…` elements from the classic client.
- **Approximations in the state:** volatile durations (confusion, taunt, encore), screen and weather turns, and substitute HP are approximated from what the client shows. Last-used move and damage-dealt tracking aren't passed to poke-engine. The engine can't model a foe's choice lock.
- **When a new request arrives**, the panel re-reads and re-asks. Turning on automated mode or confirming the account also starts a fresh read, so a search can run twice at the start of a game.
- **The bot account check only compares the local username.** It doesn't verify Showdown's bot registration. Automated play needs a Showdown-registered bot account under Showdown's rules.
- **Storage:** usage stats are trimmed (top moves, items and spreads per Pokémon) to stay well under `chrome.storage.local`'s quota.

## Open ideas

- **Gladion in the browser:** onnxruntime-web plus a JavaScript port of its Python encoder (`encoder.py`, `encoder_v2.py`, `history.py`, `setpriors.py`), so Random Battle needs no download either. The owner deferred this ("not yet").
- **Metamon:** transformer policies trained on replays, possibly Gen 9 OU. They need a CUDA GPU and Python, so they'd be an optional local server like Gladion. No Gen 9 OU results had been published as of Dec 2026.
- **Better inference:** speed-range checks (who moved first), damage-roll inference of EVs and items, choice-lock detection, and teammate likelihoods from the usage stats.
- **Stronger search:** more samples on many-core machines, poke-engine's threaded MCTS (needs WebAssembly threads and cross-origin isolation), and carrying the search tree between turns.

## Licences

- MoveMaster's own code is MIT (`LICENSE`).
- poke-engine is MIT (bundled as WebAssembly, credited in `NOTICE.txt`).
- `@smogon/calc` is MIT.
- Gladion's model and code are under their own licences and are not distributed here.
- Foul Play (GPL-3.0) is not used or copied. Only its approach, sampling sets from usage and running poke-engine MCTS, was followed.
