MoveMaster 5 | Built-in search + Gladion v1.1 | Gen 9 singles: Random Battle, OU, UU, RU

1. Extract this whole folder to a permanent location. OU, UU and RU need
   nothing else: the search engine is built into the extension.
2. For Random Battle, Gladion is optional and not included. Add your own copy
   to the engine folder (file list and links in README.md, under Add Gladion),
   then run Start Gladion.cmd and wait for Ready. Tested with 64-bit Python 3.10.
3. Remove the old TurnScout in edge://extensions or chrome://extensions.
   Enable Developer mode > Load unpacked > select the extension subfolder.
4. Reload play.pokemonshowdown.com and use the classic desktop client. Start a
   Gen 9 Random Battle from the beginning for the most accurate team history.
   The header dot turns green when the engine is connected, and its pick card
   appears at the top of the Battle tab. The search's tiers can be switched on or
   off one by one in the Play tab.
5. Manual is the default. Alt+1 to Alt+4 selects a regular move outside chat.
   Alt+T collapses the panel and Alt+O toggles the battle overlay. Settings > Allow model Tera includes Tera actions.
   Turn off Use the search or Use Gladion for the fallback calculator only. Drag the header to
   reposition and the left edge to resize. All settings are saved in the browser.
6. For automated play, use a Showdown-registered bot. Request approval via /ht,
   Something else > I want to register my bot. Confirm the registered username
   in the Play tab only after approval. Confirmation checks the local username,
   not the server registry. Pick the tier and, for OU, UU or RU, your team in
   the Play tab, then enable Auto-play. It searches the ladder itself, or pick
   Accept challenges or Challenge a player there. Stay on the game.
   Escape or Stop both stops future actions. Cancel submitted choices or a pending
   search in Showdown itself. Closing the server alone leaves fallback play active.
   https://www.smogon.com/forums/threads/bot-rules-and-resources.3790254/

How it works
In OU, UU and RU MoveMaster turns the battle into several versions, each with
its own guess at the foe's hidden moves, item, ability, spread and Tera type,
drawn from Smogon usage stats and narrowed by what the foe has shown. poke-engine,
compiled to WebAssembly, runs Monte Carlo tree search on each version in its own
Web Worker for the time set in Settings (2 seconds by default). Your moves and
switches are ranked by their share of the search. Nothing leaves your browser.

In Random Battle the extension sends a filtered battle log and the player's team and request data
to http://127.0.0.1:18741/choose through its service worker. It excludes chat and
login data. The server reconstructs the battle with poke-env 0.16.1 and uses the
released ONNX weights and Python encoder. It returns ranked legal actions. No live
model training, cloud API, text reasoning or deep tree search. The model has its
own set priors. User-supplied PKMNExperience data informs the separate calculator
and fallback, including known opponent switch-ins and likely coverage. These are
estimates. A switch may be defensive, forced, or a bluff.

The server binds only to the loopback address. Ctrl+C stops it. If the model is
unavailable, parsing fails or the response takes longer than the timeout in
Settings (2.2 seconds by default), check the fallback indicator. The panel also
asks GET /health every 30 seconds for the header status. Be prepared to take over for unusual situations, animation
delays or client revisions. Automated play is not guaranteed to win.
No live ladder test. Offline replay decisions check legality, not playing strength.

Sources
https://huggingface.co/Panure/gladion-v1.1-22m revision 2958c718436db473f7afa8c33ea0a42bb7ab288e
https://github.com/SlimSeb/Elsa-Mina/tree/main/tools/gladion commit adb45d5f38228ea8ae39e670c84d8195d8ac29fe
Their licenses are on those pages. Model SHA-256 checked at startup.
See NOTICE.txt for calculator credits. In source: npm ci, then
npx esbuild ui.js --bundle --target=chrome115 --outfile=../extension/scout.js
Run node test.cjs, multi.cjs, tactical.cjs, gladion.cjs, settings.cjs, migrate.cjs, modes.cjs and ou.cjs there. Run python engine/server.py
