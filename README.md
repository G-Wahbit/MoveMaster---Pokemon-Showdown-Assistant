# TurnScout - PKMN Showdown
Pokemon Showdown Assistance Extension, with an automatic play mode powered by [Gladion](https://huggingface.co/Panure/gladion-v1.1-22m)

**Gladion is not included.** It is a separate project, so you add your own copy. Without it, TurnScout still works using its built-in calculator.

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

Use the exact versions linked above. TurnScout only accepts the Gladion v1.1 model and stops with `Incorrect model hash` for any other.

Gladion is by [Panure](https://huggingface.co/Panure/gladion-v1.1-22m) and [SlimSeb](https://github.com/SlimSeb/Elsa-Mina/tree/main/tools/gladion).

See [README.txt](README.txt) for controls, auto-play rules and how it works.
