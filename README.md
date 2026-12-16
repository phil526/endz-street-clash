# ENDZ — Street Clash

A single-player 3D anime fighter on a fictionalised Brixton high street. Fight a CPU opponent on three difficulty levels or practise against a stationary rival in Training. The first fighter to win two 60-second rounds takes the match.

## Play

[Play ENDZ on Trocadero Arcade](https://www.trocaderoarcade.com/endz-street-clash/). The default matchup is D Double E against Big Narstie. Choose **Training** and press **O** or tap **Sonic** as soon as the fight starts to try D Double E's Sonic Shout.

Download [the standalone game](dist/index.html) using GitHub’s **Download raw file** button, then open it in a recent browser with WebGL 2 and hardware acceleration enabled. The game, gallery, soundtrack, sound effects and demo work offline. In the hosted version, Art Gallery also offers downloads of the complete game, source and original posters. Sound starts on the first interaction. The game includes flashing effects and rapid camera changes.

Select **Watch Demo** or press **V** at the title screen to see your fighter's aerial combo and your rival's powered ground combo. The demo uses the most recent fighter selections. It ends with a Sonic Shout Super K.O. above Brixton when you play as D Double E and a Crossfire Super K.O. with any other fighter. Pause to replay or return to the menu.

On Fighter Select, choose a portrait for the highlighted side. Select the large left or right panel to change that side again. Use left and right to cycle fighters, up and down to change sides and Enter to start. On phones, landscape gives the fight and touch controls more room.

| Control | Action |
| --- | --- |
| WASD or arrows | Move relative to the camera |
| Shift | Dash in a chosen direction, or release movement and tap Shift to chase a distant rival |
| Space | Jump or pursue a launched rival |
| J | Punch |
| K | Kick |
| Hold L | Guard, including during a special wind-up |
| C | Open the combo list in Fighter Select or while paused. Cycle drills in Training |
| U | Rail Rush. A lightning dash and flurry followed by six seconds of extra reach and damage |
| I | Skyfall. An unguarded meteor impact carries both fighters above the rooftops |
| O | D Double E uses Sonic Shout. The other fighters use Crossfire |
| Esc or P | Pause or resume |
| M or F | Toggle sound or fullscreen |

Each special spends a full blue bar. Every round starts fully charged. Land hits or take damage to recover energy. Training restores the bar quickly. The Rail Charge gauge counts down during regular combat. On touchscreens, use the matching on-screen controls.

**Sonic Shout** sends two waves towards the opponent on “Ooooh, ooooh” and launches them on the last syllable of “dirt-t-t-y!” The final blast deals 31 damage, reduced to 6 on guard. The move works on the ground and in the air. The captions follow the same timing with sound on or off. The line uses an original synthetic performance made with an ElevenLabs stock voice. D Double E did not record the audio.

The match-winning hit triggers slow motion for either fighter. Regular strikes get a 1.1-second close-up before the K.O. Super finishes stretch the impact to 1.8 seconds with a camera move, shockwaves and a musical sting unique to each special. Earlier round wins, timeouts and Training keep their usual timing.

## Fighter combos

Open **Combos** in Fighter Select or **Controls & combos** while paused. Tap a fighter's name or use the left and right arrows to browse. In **Training**, the strip lights up on each landed hit and turns green when you complete the drill. Tap the strip or press **C** to switch between the two aerial finishes and the ground knockback.

Dash into range and tap the next button as each hit lands. A block, miss or long pause breaks the string. To take a combo into the air, land the launcher, press **Space** to chase and tap either air string. On touchscreens, use **Punch** for J, **Kick** for K and **Jump** for Space.

| Fighter | Launch | Ground knockback | Air slam | Air knockback |
| --- | --- | --- | --- | --- |
| D Double E | JKJK | JKJJ | KJJK | KJJJ |
| Giggs | JJK | JJJ | JJK | JJJ |
| Big Narstie | KJ | KK | KK | KJ |
| Blade Brown | KKJ | KKK | KKK | KKJ |
| Dizzee Rascal | JJJK | JJJJ | JKJK | JKJJ |
| Jay | JKK | JKJ | KJJ | KJK |
| Ren | KJK | KJJ | JKK | JKJ |

**Giggs's ad-libs** play on the last hit of a clean combo for either the player or the CPU. In Training, dash into range and land **J J J** for Peckham Pressure. For the six-hit High Rise combo, land **J J K**, press **Space** to chase, then land **J J K** in the air. The launcher saves the line for the air finisher unless it knocks the opponent out. Blocked hits, misses and multi-hit specials stay silent on the vocal track.

Ground and air finishes each alternate between **“Mmm”** and **“Uh!”** with separate takes for each pair. The ad-libs use an original synthetic ElevenLabs stock voice. No song samples were used.

## Arena and rendering

- The camera tracks fighters down the road, arcs around a close exchange and rises with aerial pursuit. It protects both fighters' screen space during normal play. Cinematics frame the caster, incoming attack and impact separately.
- The arena spans 36 metres along the main road and 9.6 metres across it. Side roads and rooftops are scenery. Aerial fights take place above the street.
- Blasts and hard impacts crack tarmac, shatter windows, buckle shutters and topple street furniture. Damage resets each round. The buildings remain standing.
- Clothing and accessories use damped secondary motion, so fabric can intersect a limb in extreme poses. Wet road reflections use a baked shop atlas. The game adjusts rendering resolution on slower devices. Software-only WebGL can run slowly.

## Develop

Install Node.js 20 or later. In the project directory run the following commands.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html`. The build embeds all runtime resources. No game server is required.

- Combat, CPU behaviour and attack timing live in `src/battle.js` and `src/beats.js`. Edit the strings, attack variants, damage and timings in `src/combos.js`. The move list in `src/guide.js`, Training prompts in `src/practice.js` and demonstration in `src/demo.js` all use the same strings.
- Character geometry lives in `src/fighters.js`, `src/fighter_crew.js`, `src/fighter_detail.js` and `src/double_e.js`. Poses, shading and secondary motion are in `src/motion.js` and `src/fighter_ink.js`.
- `src/arena.js` connects the scene to the camera, lighting and post-processing in `src/camera.js`, `src/shadow.js` and `src/film.js`.
- The street modules contain London architecture, moving spectators, transport and wet road materials. `src/damage.js` handles breakable scenery.
- `src/specials.js`, `src/sonic.js` and `src/ink.js` draw world and screen effects. `src/knockout.js` handles the final camera shots and K.O. lettering.
- `src/portraits.js`, `src/index.html`, `src/game.css` and `src/main.js` control fighter selection, the gallery, menus and input.
- `src/audio.js` generates the score and sound effects and mixes in D Double E's shout from `src/dirty.mp3` and Giggs's four one-second ad-lib clips from `src/giggs.mp3`.

The hosted download links expect ENDZ-Source.zip and ENDZ-Posters.zip alongside index.html. They are hidden when opening a local file. The source includes all eight WebP posters.

## Credits

Three.js, Anton, Barlow Condensed and Permanent Marker are distributed under their respective licences in the licenses folder. This independent prototype uses stylised artist likenesses and implies no affiliation or endorsement. Jay and Ren are fictional.
