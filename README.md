# MoveMaster
A Pokémon Showdown assistant with a quiet in-game overlay and an automatic play mode. Two local engines do the thinking: [Foul Play](https://github.com/pmariglia/foul-play) in OU, UU and RU, and [Gladion](https://huggingface.co/Panure/gladion-v1.1-22m) in Random Battle. A damage calculator with Smogon sets backs both up.

MoveMaster was called TurnScout. Your TurnScout settings carry over the first time it loads.

## Install (Windows, extract and play)

1. Download **[MoveMaster-windows.zip](https://github.com/G-Wahbit/MoveMaster---Pokemon-Showdown-Assistant/releases/latest)** and extract it somewhere permanent.
2. Open `edge://extensions` or `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension` folder.
3. Double-click `Start Engines.cmd` and wait for `Ready`. Leave the window open while you play.
4. Reload https://play.pokemonshowdown.com and start a battle.

That zip carries Foul Play, its compiled poke-engine and a private copy of Python, so there's nothing to install. It's rebuilt and tested on Windows every time `main` changes. Gladion isn't in it (see below).

Downloaded the source instead (**Code > Download ZIP**)? The extension works the same, and `Start Foul Play.cmd` points you to the zip.

## Foul Play (OU, UU, RU)

Foul Play is pmariglia's search bot. Each turn it samples the sets the foe is likely running from Smogon usage data, then runs Monte Carlo tree search over [poke-engine](https://github.com/pmariglia/poke-engine), a Rust battle simulator, and ranks every legal move and switch by how often the search chose it. Its author reports 80% GXE and a 1879 peak in Gen 9 OU.

MoveMaster runs it as a small local server (`engine/foulplay_server.py`, port 18742) instead of as its own bot. The server feeds Showdown's battle log into Foul Play's own parser, keeps one battle per room so each turn only reads the new lines, and answers in the same shape as Gladion. It plays Team Preview too.

- **Toggles:** turn Foul Play on or off as a whole, and for each of OU, UU and RU, in the Play tab or Settings. A tier that's off uses the calculator.
- **Search time:** 300 ms to 8 s per turn (2 s by default). Longer searches play better.
- **Fallback:** if the server isn't running, the calculator plays, unless you turn that off.

Foul Play is GPL-3.0 and comes inside the Windows zip with its licence. It's pinned to a tested commit, so an update upstream can't break your copy.

## Add Gladion (Random Battle)

Gladion is a separate project, so you add your own copy. Without it, Random Battle uses the calculator. You need 64-bit [Python 3.10](https://www.python.org/downloads/), with "Add Python to PATH" ticked during setup.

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

2. Run `Start Gladion.cmd` (or `Start Engines.cmd`, which starts both). The first run installs what it needs. If a file is missing, it tells you which one.
3. Wait for `Ready`, and leave the window open while you play.

Use the exact versions linked above. MoveMaster only accepts the Gladion v1.1 model and stops with `Incorrect model hash` for any other.

Gladion is by [Panure](https://huggingface.co/Panure/gladion-v1.1-22m) and [SlimSeb](https://github.com/SlimSeb/Elsa-Mina/tree/main/tools/gladion).

## The panel

MoveMaster sits beside the Showdown window as one panel with five tabs. It opens in the **Cosmic** theme: deep black with orange nebula light and slow drifting embers.

- **Battle** shows the recommended play: Foul Play's or Gladion's pick with its confidence, the top ranked actions, a position eval and whether the calculator agrees. Below it: both active Pokémon, a speed comparison, damage bars with KO and roll markers, the opponent's threats and likely sets, field conditions and both teams. At Team Preview it shows the lead Foul Play chose, or the calculator's best lead.
- **Play** picks the format (Random Battle, OU, UU or RU), which tiers Foul Play plays, and how automated games start: ladder search, accepting challenges, or challenging a player by username.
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
| OU, UU, RU | Foul Play, with the calculator as backup | Foul Play's own usage data, plus Smogon sets from data.pkmn.cc for the panel |

OU, UU and RU need a team for that format in Showdown's Teambuilder. MoveMaster uses the first one, or the one you name in the Play tab. At Team Preview it leads with Foul Play's pick (or the calculator's best matchup), or your first slot if you prefer.

## Starting games

All three ways need the registered-bot confirmation in the Play tab.

- **Ladder search** presses Battle! on Home, as before. Pick the same format there.
- **Accept challenges** accepts challenges in your chosen format, optionally only from the usernames you list. It sends your team first, as Showdown's own Accept button does.
- **Challenge a player** challenges one username in your chosen format, one game at a time up to your game limit. If they decline, the session stops. Stop cancels a pending challenge.

## Settings

Everything is saved in the browser. You can search the settings, reset one section, or export, import and reset them all.

| Group | Settings |
|---|---|
| Engines | Use Foul Play, Foul Play tiers (OU, UU, RU), Foul Play search time, use Gladion, allow Tera plays, calculator fallback when offline, response timeout, minimum confidence, ranked actions shown, compare with calculator, position eval, connection test |
| Battle overlay | On or off, only while choosing, each of the seven parts above, opacity, size |
| Theme | Cosmic, Midnight, Aurora, Sakura, Abyss and Obsidian, eight accent colours or your own, accent follows theme |
| Particles | On or off, style (embers, stardust, wisps, petals, bubbles, sparks or fireflies), amount, speed, twinkling stars, shooting stars, soft glow |
| Panel | Density, snap side, width, scale, opacity, frosted glass, animations, Pokémon icons, collapse outside battles |
| Battle view | Show or hide your moves, threats, likely sets, field and teams |
| Automation | Think time and random extra delay |
| Controls | Alt+1–4 moves, Alt+T collapse, Alt+O overlay. Escape always stops automated play. |

Particles pause when the panel is collapsed, when the tab is hidden, or when animations are off.

## Other models

Foul Play is the strongest option that runs on a normal PC. [Metamon](https://arxiv.org/abs/2504.04395) (transformer policies, needs a CUDA GPU) and [PokéChamp](https://arxiv.org/abs/2503.04094) (language model plus minimax, too slow for the turn timer) were also looked at. Neither has published Gen 9 UU or RU results.

## Building

In `source`: `npm ci`, then
`npx esbuild ui.js --bundle --target=chrome115 --outfile=../extension/scout.js`.
Tests: `node test.cjs`, `node multi.cjs`, `node tactical.cjs`, `node gladion.cjs`, `node settings.cjs`, `node migrate.cjs`, `node modes.cjs` and `node ou.cjs`. The Foul Play server has its own end-to-end test, `engine/test_foulplay.py`, which the Windows build runs.

The Windows zip is built by `.github/workflows/windows-download.yml`: it clones Foul Play at the pinned commit, compiles poke-engine for Windows, installs everything into an embedded Python, tests it, and publishes the zip as the `latest` release.

See [README.txt](README.txt) for controls, auto-play rules and how it works.
