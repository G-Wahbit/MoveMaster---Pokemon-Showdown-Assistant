MoveMaster 5 | Foul Play + Gladion v1.1 | Gen 9 singles: Random Battle, 1. Download MoveMaster-windows.zip from
   https://github.com/G-Wahbit/MoveMaster---Pokemon-Showdown-Assistant/releases/latest
   and extract the whole folder to a permanent location. It includes Foul Play
   and its own Python, so nothing else needs installing for OU, UU and RU.
2. Double-click Start Engines.cmd and wait for Ready. Leave the window open.
   Foul Play listens on 127.0.0.1:18742. Gladion (Random Battle) is not
   included: add your own copy to the engine folder (file list and links in
   README.md, under Add Gladion) and Start Engines.cmd starts it too.
ude needed.
3. Remove the old TurnScout in edge://extensions or chrome://extensions.
   Enable Developer mode > Load unpacked > select the extension subfolder.
4. Reload play.pokemonshowdown.com and use the classic desktop client. Start a
   Gen 9 Random Battle from the beginning for the most accurate team history.
   The header dot turns green when the engine is connected, and its pick card
   appears at the top of the Battle tab. Foul Play's tiers can be switched on or
   off one by one in the Play tab.
5. Manual is the default. Alt+1 to Alt+4 selects a regular move outside chat.
   Alt+T collapses the panel and Alt+O toggles the battle overlay. Settings > Allow model Tera includes Tera actions.
   Turn off Use Foul Play or Use Gladion for the fallback calculator only. Drag the header to
   reposition and the left edge to resize. All settings are saved in the browser.
6. For automated play, use a Showdown-registered bot. Request approval via /ht,
   Something else > I want to register my bot. Confirm the registered username
   in the Play tab only after approval. Confirmation checks the local username,
   not the server registry. Enable Auto-play for one game, then optionally
   Auto-queue one game on Home with the same format selected, or pick Accept
   challenges or Challenge a player in the Play tab. Stay on the game.
   Escape or Stop both stops future actions. Cancel submitted choices or a pending
   search in Showdown itself. Closing the server alone leaves fallback play active.
   https://www.smogon.com/forums/threads/bot-rules-and-resources.3790254/

How it works
In OU, UU and RU the extension sends the filtered battle log and request to
http://127.0.0.1:18742/choose. The Foul Play server parses it with Foul Play's
own code, samples likely foe sets from usage data, and runs poke-engine's tree
search for the time set in Settings (2 seconds by default). It returns every
legal action with its share of the search.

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
