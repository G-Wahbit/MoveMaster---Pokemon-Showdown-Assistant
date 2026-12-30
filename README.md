# MoveMaster
A Pokémon Showdown assistant with an in-game overlay and an automatic play mode, powered by [Gladion](https://huggingface.co/Panure/gladion-v1.1-22m) in Random Battle and a damage calculator with Smogon sets in OU, UU and RU.

MoveMaster was called TurnScout. Your TurnScout settings carry over the first time it loads.

**Gladion is not included.** It is a separate project, so you add your own copy. Without it, MoveMaster still works using its built-in calculator.

## Install

1. Download this repo (**Code > Download ZIP**) and extract it somewhere permanent.
2. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension` folder.
4. Reload https://play.pokemonshowdown.com and start a Gen 9 Random Battle.

## Add Gladion

You need 64-bit [Python 3.10](https://www.python.org/downloads/), with "Add Python to PATH" ticked during setup.

1. Download these 10 files and put them all straight into the `engine` folder, next to `server.py`. Keep the file names the same.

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

2. Run `Start Gladion.cmd`. The first run installs what it needs. If a file is missing, it tells you which one.
3. Wait for `Ready`, and leave the window open while you play.

Use the exact versions linked above. MoveMaster only accepts the Gladion v1.1 model and stops with `Incorrect model hash` for any other.

Gladion is by [Panure](https://huggingface.co/Panure/gladion-v1.1-22m) and [SlimSeb](https://github.com/SlimSeb/Elsa-Mina/tree/main/tools/gladion).

## The panel

MoveMaster sits beside the Showdown window as one panel with five tabs. It opens in the **Cosmic** theme: deep black with orange nebula light and slow drifting embers.

- **Battle** shows the recommended play. In Random Battle that's Gladion's pick with its confidence, the top ranked actions, a position eval and whether the calculator agrees. Below it: both active Pokémon, a speed comparison, damage bars with KO and roll markers, the opponent's threats and likely sets, field conditions and both teams. At Team Preview it ranks your leads.
- **Play** picks the format (Random Battle, OU, UU or RU) and how automated games start: ladder search, accepting challenges, or challenging a player by username.
- **Dex** searches the set list for the current format.
- **Log** lists each turn's decision and saves the log as JSON.
- **Settings** is described below.

The header shows Gladion's status, toggles the battle overlay and collapses the panel. Drag the header to move it, drag its inner edge to resize it, or snap it to either side.

## Battle overlay

The overlay draws MoveMaster's read onto Showdown's own battle screen. It sits in a separate click-through layer, so it never blocks or changes Showdown's buttons. Each part can be turned off on its own:

- damage ranges on your move buttons, green for a KO and amber for a possible KO
- a glow around the recommended move or switch
- Gladion's top three ranks on the buttons
- the damage each switch-in would take from the foe's strongest hit
- a card under the foe with its likely set, item and ability
- a speed check and the foe's top threat under your Pokémon

Alt+O turns the whole overlay on or off.

## Formats

| Format | Engine | Sets |
|---|---|---|
| Random Battle | Gladion 1.1, with the calculator as backup | Random Battle sets (bundled) |
| OU, UU, RU | Calculator and the built-in policy | Smogon sets from data.pkmn.cc, downloaded once a week |

OU, UU and RU need a team for that format in Showdown's Teambuilder. MoveMaster uses the first one, or the one you name in the Play tab. At Team Preview it leads with the best average matchup into their six, or your first slot if you prefer.

## Starting games

All three ways need the registered-bot confirmation in the Play tab.

- **Ladder search** presses Battle! on Home, as before. Pick the same format there.
- **Accept challenges** accepts challenges in your chosen format, optionally only from the usernames you list. It sends your team first, as Showdown's own Accept button does.
- **Challenge a player** challenges one username in your chosen format, one game at a time up to your game limit. If they decline, the session stops. Stop cancels a pending challenge.

## Settings

Everything is saved in the browser. You can search the settings, reset one section, or export, import and reset them all.

| Group | Settings |
|---|---|
| Gladion engine | Use Gladion, allow Tera plays, calculator fallback when offline, response timeout, minimum confidence, ranked actions shown, compare with calculator, position eval, connection test |
| Battle overlay | On or off, each of the seven parts above, opacity, size |
| Theme | Cosmic, Midnight, Aurora, Sakura, Abyss and Obsidian, eight accent colours or your own, accent follows theme |
| Particles | On or off, style (embers, stardust, wisps, petals, bubbles, sparks or fireflies), amount, speed, twinkling stars, shooting stars, soft glow |
| Panel | Density, snap side, width, scale, opacity, frosted glass, animations, Pokémon icons, collapse outside battles |
| Battle view | Show or hide your moves, threats, likely sets, field and teams |
| Automation | Think time and random extra delay |
| Controls | Alt+1–4 moves, Alt+T collapse, Alt+O overlay. Escape always stops automated play. |

Particles pause when the panel is collapsed, when the tab is hidden, or when animations are off.

## Other models for OU, UU and RU

Gladion is trained on Random Battle only, so MoveMaster doesn't use it in OU, UU or RU. These are the projects that could fill that gap, as of December 2026:

- **[Foul Play](https://pmariglia.github.io/posts/foul-play)** is the strongest fit for OU. It's a search bot (Monte Carlo tree search over a Rust battle engine) that runs on a CPU and predicts sets from Smogon usage data. Its author reports 80% GXE and a 1879 peak in Gen 9 OU, and 88% GXE in Gen 9 Random Battle. UU and RU aren't listed. It's a whole bot that plays on its own account, so using it here would mean running its engine locally and asking it for a move each turn, the way Gladion's server works now.
- **[Metamon](https://arxiv.org/abs/2504.04395)** (UT Austin) trains transformer policies from human replays. Its paper covers Gens 1–4 OU, UU, NU and Ubers, with its best agents in roughly the top 10% of players. The authors say Gen 9 OU was added later. Its models are Apache-2.0. A Gen 9 OU harness for its Kakuna checkpoint needs a CUDA GPU with FlashAttention-2. An RTX 3080 meets that, but nobody has published Gen 9 OU results for it yet.
- **[PokéChamp](https://arxiv.org/abs/2503.04094)** pairs a language model with minimax search in Gen 9 OU. It reached roughly 1300–1500 Elo, but lost about a third of its ladder games to the turn timer, and it needs GPT-4o or a local Llama model. It's too slow for a live assistant.

None of the three has a ready Gen 9 UU or RU model. For those tiers, the calculator with Smogon sets is the practical option for now.

## Building

In `source`: `npm ci`, then
`npx esbuild ui.js --bundle --target=chrome115 --outfile=../extension/scout.js`.
Tests: `node test.cjs`, `node multi.cjs`, `node tactical.cjs`, `node gladion.cjs`, `node settings.cjs`, `node migrate.cjs` and `node modes.cjs`.

See [README.txt](README.txt) for controls, auto-play rules and how it works.
