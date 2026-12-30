# MoveMaster
A Pokémon Showdown assistant with a quiet in-game overlay and an automatic play mode. In OU, UU and RU a search engine built into the extension plays each turn, with nothing to install. In Random Battle it uses [Gladion](https://huggingface.co/Panure/gladion-v1.1-22m), a neural network that comes with the release download. A damage calculator with Smogon sets backs both up.


## Install

1. Download the zip from the [latest release](https://github.com/G-Wahbit/MoveMaster---Pokemon-Showdown-Assistant/releases/latest) and extract it somewhere permanent. It includes Gladion. **Code > Download ZIP** doesn't.
2. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension` folder.
4. Reload https://play.pokemonshowdown.com and start a battle.

That's all for OU, UU and RU. Random Battle works straight away with the calculator, and plays better once you start Gladion (below).

## The search (OU, UU, RU)

The search is [poke-engine](https://github.com/pmariglia/poke-engine), pmariglia's Rust battle simulator and the engine behind [Foul Play](https://github.com/pmariglia/foul-play), compiled to WebAssembly and shipped inside the extension. It runs in your browser on up to four CPU cores and never leaves your computer.

Each turn MoveMaster:

1. reads the battle from Showdown: both teams, HP, status, boosts, hazards, screens, weather, terrain and Trick Room
2. builds several versions of the battle, each with its own guess at the foe's hidden moves, item, ability, EV spread and Tera type
3. runs Monte Carlo tree search on every version at once, simulating hundreds of thousands of turns
4. ranks your moves and switches by how often the search chose them across all the versions

### How foe sets are guessed

Guesses follow Smogon's monthly usage stats for the tier, counted from every rated ladder game and downloaded weekly from data.pkmn.cc. A move, item, spread or Tera type that 70% of players run turns up in about 70% of the guesses. Then the guesses narrow to what the foe has shown:

- revealed moves, items, abilities and Tera types are always kept
- a foe that used a status move can't be holding a Choice item or Assault Vest
- a revealed Choice item or Assault Vest fills the other slots with attacks only

If a Pokémon has no usage stats, MoveMaster falls back to Smogon's published sets for it.

### Settings

- **Use the search:** on or off. Off uses the calculator.
- **Tiers:** on or off for each of OU, UU and RU, in the Play tab or Settings.
- **Search time:** 300 ms to 8 s per turn, 2 s by default. Longer searches play better.

## Start Gladion (Random Battle)

Gladion comes with the release download. Until you start it, Random Battle uses the calculator. You need 64-bit [Python 3.10](https://www.python.org/downloads/), with "Add Python to PATH" ticked during setup.

1. Run `Start Gladion.cmd`. The first run needs the internet to install a few Python packages.
2. Wait for `Ready`, and leave the window open while you play.

### If you're using the source code instead

The model is too big to keep in this repo. Download these 10 files and put them all straight into the `engine` folder, next to `server.py`. Keep the file names the same.

| File | Get it from |
|---|---|
| `gladion.onnx` | [Hugging Face](https://huggingface.co/Panure/gladion-v1.1-22m/blob/2958c718436db473f7afa8c33ea0a42bb7ab288e/gladion.onnx) |
| `encoder_spec.json` | [Hugging Face](https://huggingface.co/Panure/gladion-v1.1-22m/blob/2958c718436db473f7afa8c33ea0a42bb7ab288e/encoder_spec.json) |
| `set_priors.json` | [Hugging Face](https://huggingface.co/Panure/gladion-v1.1-22m/blob/2958c718436db473f7afa8c33ea0a42bb7ab288e/set_priors.json) |
| `damage.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/damage.py) |
| `effects.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/effects.py) |
| `encoder.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/encoder.py) |
| `encoder_v2.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/encoder_v2.py) |
| `history.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/history.py) |
| `setpriors.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/setpriors.py) |
| `battles.py` | [GitHub](https://github.com/SlimSeb/Elsa-Mina/blob/adb45d5f38228ea8ae39e670c84d8195d8ac29fe/tools/gladion/tests/battles.py) |

If a file is missing, `Start Gladion.cmd` tells you which one.

Use the exact versions linked above. MoveMaster only accepts the Gladion v1.1 model and stops with `Incorrect model hash` for any other.

Gladion is by [Panure](https://huggingface.co/Panure/gladion-v1.1-22m) and [SlimSeb](https://github.com/SlimSeb/Elsa-Mina/tree/main/tools/gladion).

## The panel

MoveMaster sits beside the Showdown window as one panel with five tabs. It opens in the **Cosmic** theme: deep black with orange nebula light and slow drifting embers.

- **Battle** shows the recommended play: the search's or Gladion's pick with its confidence, the top ranked actions, a position eval and whether the calculator agrees. Below it: both active Pokémon, a speed comparison, damage bars with KO and roll markers, the opponent's threats and likely sets, field conditions and both teams. At Team Preview it shows the lead the search chose, or the calculator's best lead.
- **Play** picks the format (Random Battle, OU, UU or RU), your team for each tier, which tiers the search plays, and how automated games start: ladder search, accepting challenges, or challenging a player by username.
- **Dex** searches the set list for the current format.
- **Log** lists each turn's decision and saves the log as JSON.
- **Settings** is described below.

The header shows the current engine's status and response time, toggles the battle overlay and collapses the panel. Drag the header to move it, drag its inner edge to resize it, or snap it to either side.

## Battle overlay

The overlay puts small marks on Showdown's own buttons and stays out of the way. It sits in a click-through layer, so it never blocks or changes Showdown's buttons, and by default it only shows while you're choosing.

On by default:
- a small damage pill in the corner of each move button, green for a KO and amber for a possible KO
- a thin line under the recommended move or switch

Off by default, each with its own toggle:
- the engine's top three ranks, as small dots
- the damage each switch-in would take
- a one-line pill with the foe's likely item and ability
- a speed check and the foe's top threat

Opacity and size are adjustable, and Alt+O hides it all.

## Formats

| Format | Engine | Sets |
|---|---|---|
| Random Battle | Gladion 1.1, with the calculator as backup | Random Battle sets (bundled) |
| OU, UU, RU | The built-in search, with the calculator as backup | Smogon usage stats and sets from data.pkmn.cc, downloaded once a week |

OU, UU and RU need a team for that format in Showdown's Teambuilder. Pick it in the Play tab, which lists your Teambuilder teams for the tier with their Pokémon. Until you pick one, MoveMaster uses the first. At Team Preview it leads with the search's pick (or the calculator's best matchup), or your first slot if you prefer.

## Ready check and record

The Play tab has a ready check that lists everything automated play needs: being logged in, the classic client, the confirmed bot account, a team for the tier and the engine. Anything missing shows in red with what to do about it, and automated play won't start until it's fixed.

It also keeps a won and lost record for each tier from the games the bot plays, kept in your browser.

## Safety nets

- **Watch the turn timer:** when Showdown's timer is on, each search uses at most 40% of the time left.
- **Never stall a turn:** if nothing has been sent 15 seconds into a turn, MoveMaster plays the calculator's pick, or the first legal choice.

## Starting games

All three ways need the registered-bot confirmation in the Play tab.

- **Ladder search** sends your team and searches the format chosen in the Play tab. Nothing needs choosing on Showdown's Home screen.
- **Accept challenges** accepts challenges in your chosen format, optionally only from the usernames you list. It sends your team first, as Showdown's own Accept button does.
- **Challenge a player** challenges one username in your chosen format, one game at a time up to your game limit. If they decline, the session stops. Stop cancels a pending challenge.

## Settings

Everything is saved in the browser. You can search the settings, reset one section, or export, import and reset them all.

| Group | Settings |
|---|---|
| Engines | Use the search, search tiers (OU, UU, RU), search time, use Gladion, allow Tera plays, calculator fallback when offline, response timeout, minimum confidence, ranked actions shown, compare with calculator, position eval, connection test |
| Battle overlay | On or off, only while choosing, each of the seven parts above, opacity, size |
| Theme | Cosmic, Midnight, Aurora, Sakura, Abyss and Obsidian, eight accent colours or your own, accent follows theme |
| Particles | On or off, style (embers, stardust, wisps, petals, bubbles, sparks or fireflies), amount, speed, twinkling stars, shooting stars, soft glow |
| Panel | Density, snap side, width, scale, opacity, frosted glass, animations, Pokémon icons, collapse outside battles |
| Battle view | Show or hide your moves, threats, likely sets, field and teams |
| Automation | Think time, random extra delay, watch the turn timer, never stall a turn |
| Controls | Alt+1–4 moves, Alt+T collapse, Alt+O overlay. Escape always stops automated play. |

Particles pause when the panel is collapsed, when the tab is hidden, or when animations are off.

## Other models

poke-engine is the strongest option that runs in a browser. Foul Play, built on it, reports 80% GXE and a 1879 peak in Gen 9 OU. [Metamon](https://arxiv.org/abs/2504.04395) (transformer policies, needs a CUDA GPU) and [PokéChamp](https://arxiv.org/abs/2503.04094) (language model plus minimax, too slow for the turn timer) were also looked at.

## Building

In `source`: `npm ci`, then
`npx esbuild ui.js --bundle --target=chrome115 --outfile=../extension/scout.js`.
Tests: `node test.cjs`, `node multi.cjs`, `node tactical.cjs`, `node gladion.cjs`, `node settings.cjs`, `node migrate.cjs`, `node modes.cjs`, `node ou.cjs` and `node search.cjs`. The last two run real searches on the WebAssembly engine.

The search engine is built from `engine-wasm`, a small Rust crate around poke-engine. With Rust and `wasm-bindgen-cli` 0.2.127 installed:

```
cd engine-wasm
cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target web --no-typescript --out-dir ../extension/search target/wasm32-unknown-unknown/release/movemaster_engine.wasm
```

See [README.txt](README.txt) for controls, auto-play rules and how it works.
