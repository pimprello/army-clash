# Changelog

## 2026-12-12: Lava with depth (lava.js, from the Tower Clash chat)

- (Rellz, Tower Clash chat: "make the lava look more realistic") `lava.js` (the same file in both games) gives every flow of lava depth and movement: a second, bigger layer of crust plates drifting slower (the crust breaks at two scales and its tile never shows), hot upwellings glowing up through it and cooler dark rafts riding on it, all drifting with the flow (`body` option `box`: the area it covers; Army's sudden-death lava and shrinking arena pass theirs). Looks only.

## 2026-12-12: clear battles: titans throw, armies build towers, fewer troops

Rellz (a screenshot of LIVING FORTRESS vs Orcs): "You can't tell what's happening there's too much so fixes: make more ranged so titan rock guy should throw rock fire titan fireball and stuff like that also less people on screens make more focus ability and attacks instead of multiple people fighting i want it to look good make them able to build towers in random places that stay until damaged do research before updating and add your own ideas".

Read first: game-design notes on readability (big attacks telegraphed before they land with a wind-up and a mark on the ground for about 0.8 s; one colour and shape per kind of attack; the important action is the one thing the eye goes to; effects never cover the action for long). So:
- **Titans throw** (`rules.titanThrow`, ARMY_CLEAR in engine.js): every titan hurls its element at the thickest knot of enemies 140-470 px away, every 5 s: the rock titans boulders, fire titans fireballs, ice titans ice shards, the Storm Colossus a thunder orb (stuns), the Acid Leviathan and Spider Queen acid globs, the Bone Colossus skulls, the Worldroot tree trunks, the Star Eater a falling star. The titan glows and winds up for 0.8 s while a pulsing red-rimmed ring marks where it will land, then a big arc with a shadow and a trail, and an impact that leaves its element behind (lava, ice, acid). The first throw of each titan can bring the camera in (priority 72). No dice: the target is the densest knot in reach.
- **Armies build towers** (`rules.build`): from 6 s, every 11 s each army raises a stone tower (a new troop, STONE TOWER, class engineer/gadgeteer) at a spot of its own near its army (its own dice), in scaffolding for 1.6 s, then an archer on top shoots. Towers stay until knocked down (cracks show as they're hit); at most two standing per army; they don't count towards winning.
- **Fewer troops** (`combat.armySize` 0.5 → 0.3; `titans` 3-4 → 1-2 per army, giant characters 1-2 → 0-1): about 30 troops on the field instead of 50+, so each titan's throw and each ability reads.
- **Less text:** the followed troop's tag no longer shows its kills twice.
- Tested: four headless battles (36-53 s, no crashes, towers and throws in each), stills of every projectile and the tower. Already-posted videos don't change.

## 2026-12-08 (evening): lava that looks like the real thing

Rellz, of the sudden-death lava in a Tower Clash Short (a flat orange film over the top of the map with a zigzag yellow line, the troops and towers showing faintly through it): "can you fix this for all not just lava so that it more realistic". New shared file `lava.js` (the same in Army Clash and Tower Clash; `RVB.LAVA` from render.js, `rules.video.lava` false = the old look). Looks only: hashes and the battle clock, never the battle's dice.
- **What it draws:** molten rock that is opaque and lies on the ground, under whatever stands in it; a skin of dark crust broken into plates with glowing seams, with open pools of melt where it runs hot (brighter streaks drawn out along the flow), all drifting slowly with the flow; an incandescent front that bulges in slow lobes and creeps (several slow waves, never a quick sine), with lumps of dark clinker riding it and the ground ahead scorched and lit orange by the heat; bubbles that swell and pop; troops and towers standing in it get a ring of bright molten rock lapping at their feet; smoke rising off it and drifting with the wind, embers floating up and its warm glow on everything near the front (these three over the troops). The crust is a tileable Voronoi texture (512 units a tile, 2 px a unit, made once in under a second) laid as a pattern.
- **Tower Clash (td-draw.js):** the sudden-death flood from the top (`drawLava` on the ground, `drawLavaTop` over the troops); the lava river under the bridge now runs in a channel of dark basalt banks with loose rocks, flowing, with the bridge's planks drawn over it (the lava shows between them, their shadows fall on it) and rope rails along both sides; the lava vents are craters of broken rock lit from the upper left, with a crusted, bubbling pool that boils up when the vent flares and throws a fountain of molten spatter, and smoke over it.
- **Tower Clash's other ground patches (`paintPatch`), "for all":** ice is a frozen sheet with frost round its edge, branching cracks with depth, the sun's streaks on it and a glint sweeping across now and then; sand is a soft-edged drift with wind ripples (a dark trough and a lit crest) and pebbles; mud is wet and dark with a drier rim, puddles with the sky in them, a wet shine and the marks of feet along the path. All of them lie along the path instead of a tilted oval.
- **Army Clash (engine.js `drawLavaField`/`drawLavaOver`):** sudden death's lava from both sides, and the shrinking arena, which is now the lava closing in round the fight (a ring of real lava with its glow on the ground inside) instead of a red tint and two circles.
- Speed: about 10-20 ms a frame at 4K while lava is on screen.

## 2026-12-08 (afternoon): render time after the fix-up

The first posts with the fix-up (13:00) all went out, but Tower Clash's render took 71 minutes (about 40 before), Army Clash's 50 and Territory Clash's 42, against a 100-minute limit. Profiled at 4K (`node --cpu-prof`) and fixed; looks unchanged:
- **The cause: node-canvas stretches the whole destination of a scaled picture, even the part that falls off the canvas.** The living backdrop stretched a 96 px picture over a 2496-unit square every frame (~0.4 s a frame at 4K: half of Tower's frame time). It is now stretched once onto a canvas the size of the frame plus its drift and laid down 1:1 a whole pixel at a time (a 1 px step on a picture that soft can't be seen; its slow breathing in and out is gone, the drift stays): ~20 ms a frame (Army and Tower `engine.js` `drawBackdrop`).
- **`visImg` (engine.js, `api.visImg`; a copy in atmos.js):** draws only the part of a big layer that can land on the canvas (the canvas's corners mapped back through the camera), with a little spare round the cut so its filtering stays off-screen: the same pixels. Used for the map's obstacle layer laid back over the ground effects (Army ~0.45 s a frame when zoomed in), the light layer of atmos.js (all three, ~0.43 s in Army), and Tower's path wear (`td-draw.js`).
- **life.js (all three):** the wind's bright wave over the grass fills only the band it covers, cut to the field, instead of the whole field every frame.
- **faceoff.js (all three):** the glow round each champion's ring was a blurred canvas shadow (~0.13 s a frame at 4K); now a soft gradient halo that looks the same. The names' sizes are measured once instead of every frame.
- Measured on the same battles at 4K: Tower 690 s → ~340 s for its first 7 s, Army 695 s → 511 s.

## 2026-12-08: camera, walking, the builders, the opening duel, titans that talk, no intro bars, music, narration, backdrops, render speed

Rellz: "Fix/improve: camera movement, all animations especially walking and running, overlaying issues. Fix the builders animation in tower clash, in army clash we didn't get to see a cool 1v1 at the start because he died straight away, fix narration make it sound better with effects and create a sound profile for all titans make their voice appropriate to whatever titan they are so that when they send a speech bubble in tower clash we can hear them and in army clash or territory they can talk, remove black bars that come in the intro, improve music quality make it different range of different music that reflects the maps fix all visual issues. Make the backgrounds for all 3 game look visually better idea and maybe blur it a bit and make it move you have full creative control. Fix sound fix animation fix layering fix everything".
- **Posting time (found first):** the 4K renders had grown from about 30-37 minutes to 43-73 since 7 December (the 17:00 Army Clash post of 7 Dec ran out of its 100 minutes during the upload and was lost; ffmpeg's install also took 19 minutes that time). A profile showed why: a full-field "trampled ground" layer blitted every frame (a fifth of the drawing time), the sun glare filling the whole picture, blurred canvas shadows under Territory's troop counts (a quarter of its drawing time) and under floating numbers. All four now cost next to nothing: trampled ground is painted into the stains layer that is drawn anyway, the glare fills only its corner, and the shadows are offset copies instead of blurs.
- **Camera (all three, engine.js Director):** a cut to a new shot no longer hands the camera the new shot's full speed in one frame: every move starts gently and builds up (`softCam`, camera only). Measured over three battles: sudden jolts went from 25-56 to 2-5 per battle, the biggest from 10-16 to 3-5 screen pixels per frame², zoom jerks from 37-51 to 1-6.
- **Walking and running (Army and Tower, engine.js):** the stride follows the ground actually covered (no more legs pedalling at one speed while the body glides), legs ease in and out of a stride instead of snapping straight, the lifted foot comes off the ground, the free arm swings, and a runner leans in with a longer stride and more bounce. Mounts' gallops, mechs' stomps, riders' bobs and the walking sway use the same distance-based step (`gph`), on the battle clock, so they slow down in slow motion too.
- **Tower Clash's builders (td-draw.js):** whole little people in hard hats with hammers (no more portrait badges sliding over the map); they walk out of the base on a curve, run when the job is short, face the tower and swing (a slow lift, a quick blow, sparks), then stroll home. The floating hammer over a rebuild is gone.
- **Army Clash's opening duel (rules.combat.duelStart.minSecs 7):** a heavy hitter's blows are scaled down as well as a weak one's up, only the other champion can hurt a duelist while it lasts (no stray shot, airdrop or meteor), and a champion's health can't fall faster than evenly over 7 s. Eight recent battles: the duel used to end after 1.9-5.5 s; now 7.2-7.9 s.
- **Titans talk (titans.js and sfx/make_titans.py, the same in all three games; sfx/titans/, 228 lines):** every titan and boss has its own voice (Kokoro neural voices and an effects chain that fits it: a rumbling cave for stone, a crackling growl for the magma colossus, an icy shimmer for the glacier behemoth, a hollow whisper for the bone colossus, three heads at once for the hydra, a choir in a church for the walking cathedral, a hiss for the spider queen...), and Territory Clash's twelve champions theirs. The words in the speech bubble are the words you hear. Tower Clash: the boss's taunt as it walks in, a line at half health, its last words. Army Clash: the first titan to strike taunts, one that has crushed three boasts, one at half health shrugs it off, a falling one has its last words. Territory Clash: a champion's motto on its first capture, a cry when its capital calls a retreat, a run of captures, a duel won, despair when its capital falls. At most 3 lines a Short, one at a time; the narrator makes way (`rules.titanVoices`).
- **Narration (commentary.js, all three):** a clean voice chain instead of the narrow band that made it sound like a radio next door: rumble out, a soft top, a little presence, an even level, a wide stereo double, and a short pre-delay before the hall.
- **No black bars in the intro (coldopen.js, Army and Tower):** the cold open's letterbox bars, the dark tape-tracking bands, the torn bottom edge and the scanlines are gone (as Territory Clash did on 21 Nov).
- **Music (music.js, the same file in all three games again):** band-limited saws and squares (no more aliased fizz), and a finishing pass on the soundtrack (mono lows, a touch more width, glue, a soft top, warmth). Tower Clash now uses the map-matched, humanised themes too (graveyard organ and harpsichord, castle and temple brass and choir, beach shanty, moon and crystal bells, rainbow pop, sweets marimba, clouds flute and harp, swamp jungle drums), and Territory Clash, which asked for them, now has them.
- **Backdrops:** Army and Tower Clash: round the battlefield, the map's own ground blurred right down and drifting slowly behind the channel's colours, with soft lights floating up (`rules.video.backdrop`). Territory Clash: a tilt-shift, the far sea at the top and the bottom going softly out of focus so the island stands out like a model (`rules.video.tilt`).
- No test uploads; from the next scheduled posts. Posted videos don't change.

## 2026-12-07 (morning): new ideas after the 300 (16 more, in UPGRADES.md as A101-A106, T101-T106, R101-R104)

Rellz: "Continue". With the list done, new ideas go on the bottom of each channel's list and are built the same day.
- **Army and Tower Clash** (`engine.js`, looks and sound only): FIRST BLOOD! over the first fallen troop with a sting; OVERKILL! when one blow is worth four times the victim's health (one every 6 s); blood trails behind badly wounded troops. Army also gets tremor rings under walking titans and trampled ground that darkens where the armies walked (a layer of its own that never fades).
- **Tower Clash** (`td-draw.js`): chevrons flow along every path in the first seconds so the route reads at a glance; the keep's banner slides down its pole as the base loses health.
- **Territory Clash** (`tc-draw.js`; `tc-sim.js` only notes the previous owner, for the drawing): x3 ON A ROLL! when a kingdom takes three or more rivals' holds within 6 s; a hold taken from a rival smoulders for a few seconds; a fallen capital's old crown topples off as the new one takes its place.
- **Longs, all three** (`broadcast.js`, shared; render.js gives the numbers): FINAL STATS tiles pop in one after another under the result card, with the war's true totals (Army: troops fell, phases, the winner's troops left, best multi-kill; Tower: waves, defeated, towers built, destroyed, upgrades; Territory: holds held, land changed hands, capitals fell, kingdoms fell). The card is shorter when it has no lines.
- Checked: a test Short of each of Army and Tower (no crashes; FIRST BLOOD and the chevrons on screen), Territory stills, and the result card with its tiles. From the next posts; posted videos don't change.

## 2026-12-07: the upgrade queue, round 3 (the last 81; all 300 of 300 done)

Rellz: "I want you finish updating based on the rest of the list". Every line of UPGRADES.md is now ticked (a few turned out to be there already and say so).
- **Army Clash, the picture** (`engine.js`, looks only, Tower's copy too where it applies): footprints in snow, sand and on the beach and dust under runners; arrows that miss stay stuck in the ground; brass casings from gunners; a warm muzzle light on the ground; smoke trails behind shells, cannonballs and grenades and embers behind fireballs; long-lived smoke drifts with the wind; standing troops breathe; a panicked troop glances back over its shoulder before it runs; floating numbers on a soft shadow; banner icons by kind (skull, crown, bolt, potion); the titan's name on its health bar; CLOSE ONE! once after the halfway when the armies are within 3 troops.
- **Army Clash, the fighting** (`rules.logic`, off = old seeds unchanged; no dice): the wounded (under 20%) fall back to a friendly healer, troops step out of an enemy's fire, shooters switch to an enemy titan in range.
- **Tower Clash** (`td-draw.js`, `td-sim.js`): ONE HIT FROM FALLING under the base bar below 10%; quarter marks on the base bars; a +N gold pop as the coins land; a wave bar under NEXT; a gold star per 10 kills on each tower's portrait; card icons by kind; the clock pulses gold in the last 6 s before the cliffhanger; path wear where the attackers walk most; tremor rings under a moving boss. Smarter towers (`rules.tdLogic`, off = old seeds unchanged): a boss near the base comes first, splash aims at the thickest crowd, frost prefers the unslowed, leakers are never left for later, and the last two of a broken wave hurry for the base. Test batch: 40 battles, no crashes, no stalls.
- **Territory Clash** (`tc-draw.js`, `tc-sim.js`, `eggs.js`): UNDER SIEGE under a capital outnumbered two to one; a NECK AND NECK seal late on; a fallen kingdom's name struck through; the leader's share (%) on the land bar; +N / -N by a hold whose count swings by 8 or more; counts on a soft shadow; notice icons (crown, skull, dagger); capital banners waving in the kingdom's colours; capture ripples in the new owner's colour; marching dust behind the columns; a snowman on an iceberg at sea in December. Smarter kingdoms (`rules.logic`): guard the crown, finish off a rival down to two holds, take revenge on whoever took the capital. Balance: 100 battles a mode, every kingdom within x0.79 to x1.20 of a fair share.
- **Longs, all three** (`broadcast.js`, `long.js`, shared): the biggest moment of the first half plays again at half speed in a REPLAY window after the halfway; a line that names a side takes that side's colour everywhere; a recap card at each new chapter (what each army lost / what the base lost / who gained and lost the most land; true numbers) and a fuller halfway report; the title card's sides land with dust and a ground shake; the outro's tiles say NEWEST VIDEO and PICKED FOR YOU with WATCH THIS NEXT pointers (put YouTube's "Most recent upload" and "Best for viewer" end-screen elements on them in Studio).
- From the next posts (Shorts from 13:00, the long on 8 Dec at 14:00); posted videos don't change.

## 2026-12-07: the upgrade queue, round 2 (17 more; 219 of 300 done)

Rellz: "Continue with the updates". Ticked in UPGRADES.md:
- **End card question** (`cliffhanger.js` `pick`, shared): the sides by name over WHO WINS?! (Army: PURPLE OR WHITE?; Tower: THE TOWERS OR THE HORDE?; Territory: the top two kingdoms at the freeze, which the HUD already shows).
- **More hooks**: eleven cold-open captions instead of eight (`coldopen.js`).
- **Longs**: a drum roll that speeds up and swells into the result card, ending on a big hit (`ambience.js` drumroll); a low crowd murmur under the whole long (`ambience.js` murmur); Army's wave chapters say WAVE n OF 5 INCOMING (render.js `kick`, `broadcast.js`).
- **Army Clash**: a side's count shakes and flushes red when it loses 3+ troops in half a second; the strength bar's leading end glows, with a white knob where the two sides meet (`engine.js`).
- **Territory Clash**: towns light their windows as dusk falls; each capital's crown glints every few seconds (`tc-draw.js`).
- From the next posts; posted videos don't change.

## 2026-12-06: the 300 upgrades (202 done today, the rest queued in UPGRADES.md)

Rellz: "upgrade all 3 channels in terms of everything for shorts and longs ... i want at least 100 updates make a prompt with 100 bullet points worth of updates for each channel ... then execute it ... increase viewers retention and views". The full list of 300 (100 a channel: 60 for the Shorts, 40 for the longs), with what's done and what's next, is `UPGRADES.md`, the same in all three repos; the daily run works down the unticked ones (AUTOPILOT.md).

- **A living world** (`life.js`, new, the same in all three games; `rules.life`): birds crossing with their shadows, butterflies, fireflies, falling leaves, embers and ash, rain rings on the ground, blowing sand, shooting stars, the wind rolling over the grass, dandelion seeds, bats, magic motes, heat haze, ground mist, seagulls and dragonflies, each map its own; round Territory Clash's island, little sailing ships with wakes, leaping fish and whitecaps (under the land). The day's creatures give way to the night's as dusk falls. Drawn in the weather pass, worked out from the clock alone, its own dice: looks only.
- **The picture**: the sun in the lens (a soft warm glare and two lens ghosts from the top-left, `atmos.js` glare, screen space), halation on the bloom and a light unsharp mask in the encode (`post.js`: `rules.post.halation`, `rules.post.sharpen`).
- **Sound**: rain, distant thunder, owls, frogs, gulls' cries, gusts that swell and die back, more birdsong (`ambience.js` extras); a heartbeat under the music when it's neck and neck late on (`ambience.js` heartbeat/tension, `rules.tension`: Army the top two sides within a few troops, Tower the base under 25%, Territory the top two kingdoms within a land or two); a crowd roar under each of the long's big moments; glue compression before the limiter (`master.js`).
- **Easter eggs** (`eggs.js`): ducklings behind the golden duck, a fox in a bush, a mole, a snowman (snow maps and December), a campfire with a marshmallow, a picnic, a friendly ghost and a ghost ship (night battles only), GG in pebbles, a whale, a rubber ring, a tiny lighthouse, a shark fin.
- **Rewatch prompt**: late in each Short the fun lane asks HOW MANY EGGS DID YOU FIND? (render.js prompts; no number, since not every egg is always on screen).
- **Longs** (`long.js`, `broadcast.js`): a COMING UP open from the war's own big moments (never the last phase or the result), NEXT WAR (SIEGE) IN 3 DAYS in the outro, a mid-roll SUBSCRIBE pill, a FINAL PHASE band, a light sweep and a band shine at each chapter, icons in the lower thirds, LEAD CHANGE! flags and a momentum arrow on the glowing graph, a gold clock late on, a red pulse on a card when its side takes a big loss, a 3% push-in during big moments, four more titles each, a first line that asks the viewer to pick, emoji chapters, more hashtags and tags, a punchier thumbnail (more colour, glowing words, a red arrow), CRF 17.
- **Army and Tower Clash**: multi-kills (DOUBLE KILL, TRIPLE KILL, RAMPAGE, UNSTOPPABLE, with a sting; engine.js `onDeath`, looks and sound only) and the followed troop's kills on the hero tag.
- **Tower Clash**: PERFECT WAVE! when a wave is beaten without one of its attackers hurting the base (td-sim.js, looks only); boss lower thirds carry a horned icon.
- **Territory Clash**: rank arrows (▲ ▼) in the HUD, chimney smoke from lived-in towns, a lighthouse off the upper-right shore whose beam sweeps the sea at dusk.
- From the next posts (the Shorts from 13:00 on 7 Dec, the long on 8 Dec); posted videos don't change.

## 2026-12-02 (night): mastered sound, the sound of the place, a big-moment lower third, and a sweep for bugs

Rellz: "fix all visual bugs minor or major make the video more enjoyable and entertaining to watch and more realistic and better audio quality and more professional for both shorts and longs".

- **Mastered sound** (`master.js`, new, the same in all three games; `rules.master`): every Short and every long is mastered before it goes into the video: a high-pass at 28 Hz, a gain to -14 LUFS (the loudness YouTube plays at) and an oversampled true-peak limiter at -1.5 dBTP, then AAC at 384 kbps, 48 kHz (it was 160 kbps for Shorts and 192 kbps for longs). Measured before: the loudness drifted between -15.8 and -12.3 LUFS from video to video and peaks touched 0 dBFS, which clips once YouTube re-encodes.
- **The sound of the place** (`ambience.js`, new, the same in all three games; `rules.ambience`): a quiet bed under every video, about 13 dB under the music: waves round Territory Clash's island and on the beach maps, wind on snow, canyon and dunes, birdsong in forests and jungles, a crackling fire in bombed cities and furnaces, crickets in graveyards and swamps, a low hum in space. Its own dice; sound only.
- **Longs: the big-moment lower third** (`broadcast.js`, the same in all three games): when something big happens (a capital falls, a last stand, a boss, traitors, a slayer, a wipe-out, match point, the base below 25%), a broadcast-style band slides up at the foot of the battlefield: BIG MOMENT, the clock time and what happened, in that side's colour, with a soft whoosh. At most one every 12 s, never over a chapter change or a callout, only while the battle is live. Tower Clash marks its big cards (not the chapter ones), Territory Clash its notices of weight 9 and up.
- **Bugs fixed** (found in a frame-by-frame sweep of full test Shorts of all three games):
  - Tower Clash: the scoreboard read WAVE 6/7 under a WAVE 5 card during the fast-forward. A wave's card still on screen now fades out (0.4 s, after at least 0.6 s on screen) as soon as the next wave starts, so the card and the counter always agree (`td.js` `card`).
  - Army and Tower Clash: tactic tags (HOLD THE LINE!, FALL BACK...) could sit on top of the CHAMPION and hero names; the name tags now also make room for the tags shown in the last quarter-second (`engine.js`).
  - Army and Tower Clash: fog weather was drawn as flat grey ovals with hard edges; now soft fog banks that fade out at their edges (`engine.js` `fogBank`).
  - Army and Tower Clash: wild monsters' banners read MONSTERS ANCIENT TITAN · PHASE 2 and MONSTERS DRAGON SLAIN; now WILD ANCIENT TITAN · PHASE 2 and WILD DRAGON SLAIN (the neutral side's name, `TEAMS[MONSTERS].name`).
  - Army Clash: a drawn duel says THE DUEL IS A DRAW: CHARGE! (it said NO WINNER: CHARGE!).
  - Territory Clash: a notice about a town must still be true while it is on screen. A test showed EMBERHOLD RETAKES CINDERKEEP! 1.6 s late (it waited its turn behind LAST ORDERS), after Verdance had taken the town back and Emberhold had no land left (the scoreboard read 0). A town's notice is now dropped if the town changes hands again before the notice goes, and a kingdom's if the kingdom is already out (`pick.js` `beats`).
- From the next posts (the Shorts from 13:00 on 3 Dec, the long on 5 Dec); posted videos don't change.

## 2026-12-02 (evening): Easter eggs hidden in the map

Rellz: "duck should be placed in the map like easter egg not on the screen more easter eggs".

- **The golden duck lives in the map now** (`eggs.js`, a new file, the same in all three games; looks and one quack only, its own dice `seed ^ 0xE66E66`). It no longer pops over the screen for 1.5 s: it floats in a puddle (Army Clash's swamp), out at sea round the island (Territory Clash) or sits on the ground tucked beside a rock, a bush or a tree, all video long, drawn in the world pass with the map's own things, under the troops, in the map's light with its shadow falling down and to the right. Once the fight is on, the first time it is on screen it wakes up: a hop, a flap of its wing and a soft quack (a clue for anyone listening). One in ten is still a rare rainbow duck.
- **More Easter eggs**: two more in every Short and four more in every long battle (`rules.eggs`: `shorts` 3, `long` 5 with the duck), from what the map can hide: a sleeping cat (its tail flicks, a little z drifts up), a fairy ring of mushrooms with a glowing red one, buried treasure under a red X with a glint on its gold, a very slow snail that crosses a little of the map over the whole video and leaves a silver trail, a garden gnome who blinks, a message in a bottle (bobbing at sea or lying on the ground), a frog on a lily pad in a puddle (it blinks and puffs its throat), a sea monster's tentacle curling out of the water, a sea turtle swimming slowly past, a sunken ship's mast and torn sail, a rare crashed UFO with blinking lights and smoke, and a visitor from another Clash channel (Tower Clash's little stone tower with a violet pennant, Territory Clash's keep with an emerald one, Army Clash's toy soldier with a sky-blue banner; at sea on a rock or in a rowing boat). On a holiday its own egg joins in, on its days only: a Christmas present by a little tree, a jack-o'-lantern, a nest of painted eggs, a heart balloon, a four-leaf clover, a party hat, a sparkler, a whoopee cushion, a festive lantern, a dropped ice cream.
- **Where they hide**: each game hands over its free places. Army Clash (`render.js` `armyEggPlaces`): never in a rock, tree, wall, fire or crater, never under the armies' starting lines, tucked beside an obstacle when one is near, in the middle of the field the camera keeps in view. Tower Clash (`towerEggPlaces`): off the paths, the tower pads, the base, the lava and the ground patches, clear of the scenery (`td-draw.js` `propSpots`, the scenery's places worked out once and shared with its painting: the map is unchanged). Territory Clash (`tc-draw.js` `eggPlaces`): out on the open sea past the shallows and the foam, drawn with the sea under the land (`drawWorld` `o.eggs`). Always inside the part of the frame every phone shows. Engine hook: `engine.js` `eggsDraw` (Army Clash and Tower Clash), drawn with the map's obstacles, before the troops.
- **Only what was really seen**: the description lists the eggs that were on screen, in the phone-safe part of the frame, for a second or more ("🥚 3 Easter eggs are hidden on this map: a golden duck, a sleeping cat and buried treasure. Found them all? Comment the times you spotted them!"); a long battle's line goes into its description through `meta.eggLine` (long.js), and the old 7-battle format's card and description count eggs, not ducks. Tower Clash's "There's A Golden Duck Hiding In This Siege" title is only used when the duck was really on screen (and says rainbow when it is one); a Territory Clash war whose title promises a golden duck always hides a golden one.
- The fun layer's first prompt is now SPOT THE HIDDEN EASTER EGGS, with a painted egg in its pill instead of the duck (`fun.js` `drawEgg`); its old duck no longer draws or quacks (its dice still roll, so the captions after it are unchanged).
- From the next posts (the Shorts from 13:00 on 3 Dec, the long on 5 Dec); posted videos don't change.

## 2026-12-02: the long-form videos stand on their own

Rellz: "Fix the longs it shows a weird portrait and intro at the start with a blurred background. Longs have nothing to do with shorts".

- **No more portrait opening.** The long-form video opens on its own landscape title card and goes straight into the broadcast (`long.js`, the same file in all three games): the teaser (a vertical crop of the battlefield over a blurred copy of itself) is gone, and render.js no longer plays the Shorts' electric face-off in a window before the long battle (`LONG=1 LONG_ONE=1`), nor Army Clash's READY... CHARGE! stand-off or Territory Clash's READY... TO ARMS! wake. The first chapter starts at 0:00 with the first phase (the title card is part of it), so the chapters still pass YouTube's 10 s rule.
- **None of the Shorts' screen UI on the long's battlefield.** The scoreboard, banners, notices, roster strips, tribe stories, shop cards, the WHO WINS? poll, the combo counter, the Shorts' ending (FINAL BLOW, the tally, the MVP card, DID YOU CALL IT?), the end replay and the seamless-loop fade are off in the long battle; `broadcast.js` draws everything the viewer needs (the timeline, the cards, the graph, the event log, the chapter bands, the result card). The world's own words stay: health bars, status marks, names, floating numbers, the hero tag, the troop counts on Territory Clash's map, Tower Clash's base damage, the merchant's badges and the boss's taunt (`engine.js` `noUi` + `worldUi` and `worldLayer()` in Army Clash and Tower Clash, `td-draw.js` for Tower Clash's words; Territory Clash's render.js skips `drawHUD` and `drawGuess` in the long). Looks only: the battles play out the same.
- **No fun layer in the long** (`fun.js` `extrasOnly`, the same file in all three games): no captions, reaction faces, duck, prompts or guest star; it only carries the broadcast's chapter and result stings, and the duck line is gone from the long's description. The Shorts are unchanged.
- **The kingdoms' ranking** (`broadcast.js`, the same file in all three games; Territory Clash's long): two kingdoms swapping places no longer print across each other: the one going up is drawn on top, nudged right on a soft shadow, the one going down under it, and every row has a solid card under its colour.
- **The hero tag stays inside the battlefield** (`engine.js`, Army Clash and Tower Clash, Shorts and longs; looks only): the followed troop's kill count and its type line are kept inside what the camera shows, so a troop at the edge never has its words cut off by the frame (the marker stays on the troop). A test of the long battle had "...ARMOUR-PIERCING" and "...ILLS" at the left edge.
- Small things in `long.js`: when a war has too few phases for three chapters, the extra "The second half" chapter goes in its place in the order and only where it fits (a one-phase test listed it after "The result"); the title card says "1 PHASE", not "1 PHASES". Tower Clash's crickets on a fast-forward (a Shorts gag) are off in the long.
- The three longs posted today (2 Dec) keep the old opening; the change shows from the next long (5 Dec, 14:00).

## 2026-12-02: Army Clash's long battle lasts

A full-length check of the long battle found a dream match-up over far too soon: cowboys vs aliens ended at 92 s of a 360 s battle (the beaten side's waves were thrown in one after another as its troops fell).

- **The pacing holds a long battle back harder** (`engine.js` `paceTick`: `P.gain`, 1.5 as before for the Shorts; `rules.long.one.army.paceGain` 3 and `paceSlowest` 0.05 for the long battle), so the war follows its curve for minutes instead of burning out.
- **The long battle is sized to last** (`render.js`, long battle only): headless runs of the same battle with the bottom army bigger or smaller against the top (the bottom gets √m and the top 1/√m, so the armies don't grow overall), halving the gap, until it lasts most of its length (`longEnough` 0.78), never past `maxSize` (4) either way.
- **And a fair match-up is picked for it** (`long.js`, Army Clash only): a few dream match-ups from this video's place in the rotation are sized headless first (`render.js` `LONG_SEARCH_ONLY=1`, about a minute each, `rules.long.one.army.screen` 4), and the first whose battle lasts (`lastsFor` 0.72 of its length) is filmed at the size found; else the one that lasted longest. Cowboys vs aliens now lasts 358 s of 360 at x4. Tested to the end of a 60 s battle and with the full 360 s search.

## 2026-12-02: the rest of the realism and UI pass (Shorts and long-form)

Rellz: "make everything more realistic in every aspect ... ui beautifier" (1 Dec), then "finish all tasks" (2 Dec).

- **One sun** (`atmos.js`, the same file in all three games): the light now always comes from the upper left, where every shadow in the three games already falls from (trees, rocks, creatures: down and to the right), so the warm side, the cool side and the shadows agree. New in the same pass, all looks only and painted into its quarter-size layer: soft **shafts of light** slanting down across the field from the sun, each breathing slowly (`rules.atmos.shafts`, 4; 0 = none), and a pale **haze** over the far (top) edge of the field.
- **Little people's shadows** fall a touch down and to the right, from the same sun (`engine.js`, looks only; Tower Clash has the same line).
- **Health bars** (`engine.js`, the same change in Tower Clash): rounded, with a gloss on the fill and a **white trail that drains a moment after each hit**, so every loss reads at a glance (the drawing's own memory on the troop, `u._hp*`; the battle never reads it).
- **The scoreboard's big counts** (both the two-army and the three-army scoreboards) sit on a soft drop shadow. `check-layout.js` passes.

## 2026-12-02: a safety net for the long-form post

- `long.js` (the same file in all three games): if the one long battle can't be made (both tries crashed) within 90 minutes (`rules.long.fallbackMinutes`), the video of several battles is made instead, so the long-form post is never missed. Tested by making the battle fail on purpose: both tries, then the switch.

## 2026-12-01: one long battle for the long-form videos, and a finishing pass on every frame

Rellz: "majore ui updates across all 3 games longs and shorts and also add post processing to make it look better also make everything more realistic in every aspect ... this applies for long, shorts and all clash games and dont make it 7 battles 1 vid long make it 1 long battle with visible and understandable progression it should be a different style video to shorts"

- **Post-processing on every frame** (`post.js`, the same file in all three games, `rules.post`): the Shorts, the long-form videos, their title cards and outros, and every thumbnail go through one finishing chain in ffmpeg: a bloom (the brightest lights glow softly), a filmic curve (deeper shadows, rounder highlights), a light grade in the channel's own colours (Army sky blue, Tower violet, Territory emerald), then the existing saturation grade, a soft vignette and a fine film grain. It runs inside the encoder, so the drawing is untouched (`rules.post.on` false or `POST=0` = the old chain exactly). Tested on stills of all three games: deeper blacks, glowing spells and fire, colours kept.
- **The light of a real day over every battlefield** (`atmos.js`, the same file in all three games, `rules.atmos`; Shorts and longs): the shadows of a few high clouds drift slowly across the ground with the wind, warm sunlight falls from one side of the field and a cool shade sits on the other, and motes of dust drift through the sunlit side. The seed picks the sun's side, the wind and the clouds. It's drawn in the weather pass, over the troops, buildings, shots and effects and under the world's words (bars, names, troop counts), so the layering rule holds; it's softer at night, in an eclipse or in weather. Painted at a quarter size into its own layer and laid over in one go (about a tenth more time per frame at 4K). Looks only (`ATMOS=0` or `rules.atmos.on` false = off).
- **The long-form video is now ONE long battle** (`long.js`, the same file in all three games; `rules.long.format` "one", "many" = the old video of 7 battles): render.js plays one battle of several minutes (`LONG=1 LONG_ONE=1`, `rules.long.one`) to its real ending, and draws it as a 1920x1080 broadcast, a different style from the Shorts (`broadcast.js`, the same file in all three games):
  - the battlefield big in the middle, in a glass frame, cut straight from the battle (pixel for pixel);
  - across the top, the channel, a LIVE pill, the phase now and a timeline of the whole battle: one segment per phase, filling as it goes, with a glowing playhead and the clock (0:00 / 6:00);
  - each side's live card (two sides: one down each column; more: a ranked list whose rows glide when the order changes), with a rolling number, a bar with a white trail that drains after a loss, and four stats;
  - the strength graph: the whole battle's story as one line, drawn as it happens, the phases marked on it;
  - WHAT JUST HAPPENED: the battle's own news with its time, newest on top;
  - a chapter band at each new phase (PHASE 2 OF 5, its name and what it means), a stakes card, a HALFWAY REPORT, a LOCK IN YOUR PREDICTION card, and a results card at the end;
  - the face-off keeps the vertical frame, in a window between the stakes on each side.
  Before the battle: a few seconds of its busiest moment as a teaser (the battlefield alone, over a blurred copy of itself, LATER IN THIS BATTLE..., never the ending), then a 4.5 s title card (the stakes slam in, the sides slide in, the numbers pop, a riser into the battle). After it: the end-screen outro (DID YOU CALL IT?). One chapter per phase in the description (each starts a phase, YouTube's 10 s rule kept), titles and a description that are true and never give the result, and a landscape thumbnail built from the battle's best moment. A crashed render is tried again with another battle.
- **The broadcast is fast** (30 000 frames a video): everything that never moves (the background, the cards' glass and shadows, the titles) is drawn once into a layer; each frame only draws what changes, with no shadow blurs (soft shadows are a few stacked shapes) and text sizes worked out once per text: 16 ms a frame, down from 132.
- **Army Clash's long battle: THE FULL WAR** (`render.js` `LONG1`, `engine.js` `longWaves`/`longW`, `rules.long.one.army`): a dream match-up from `specials.js` in the classic mode, about six minutes, with about three times a Short's troops. Each army starts with a fifth of every kind of troop on the field and the rest come in five big waves of reinforcements at set points of the battle (12%, 26%, 40%, 54%, 68%), every kind of troop, heavies and titans included, shared out over the waves; titans that arrive later are as light as the first ones. The merchant's one-at-a-time purchases are off in the long battle (the waves replace them); the pacing, the final pushes, the events, the titans and the tribes work as always. The phases are the waves (THE VANGUARD, THE SECOND WAVE ... THE LAST WAVE, THE FINAL PUSH), each card shows the army's troops left (fighting + still to come), its next wave and when it arrives, troops on the field, still to come, fallen and titans left; the graph is the two armies' strength. With `longWaves` off (every Short), the armies are made exactly as before.

## 2026-11-30: layering by visual logic, a hook on the cold open

Rellz: "fix all layering issues based on visual logic for all 3 games, for example, the speech bubble should be layered on top of the totem because that visually makes sense. fix all layering and minor ui across all 3 games for the last time. update all 3 games to increase viewer retention, impression". The order everything is drawn in now follows what sits on what: the ground and what lies on it, then whatever stands (troops, towers, totems), then what flies or explodes, then the world's own words (health bars, names, speech bubbles, damage numbers, troop counts), then the screen's UI.

- **Shots and explosions fly over the troops** (`engine.js` `drawShots`, also in Tower Clash): bullets, arrows, lasers, shells, rockets, cannonballs and fireballs were drawn on the ground before the troops, so the troops, the blood pools, the bones and the trees all covered them. They are drawn right after the troops now.
- **Health bars and names go on last in the world** (`engine.js`, also in Tower Clash): after every shot, spell, aura, beam and effect (a test had a purple beam across LIVING FORTRESS and rings across ANCIENT TITAN), and before the hero tag. The night, the weather and the world events no longer dim them either.
- **The hero tag is never buried in names**: the followed troop's own name steps aside while its tag (which already names it) is up, and any other name that would print across the tag fades out for that moment (a test had HYDRA, ANCIENT TITAN · SMASHES WALLS, 6 KILLS and ANCIENT TITAN piled on one spot).
- **One big title at a time** (`render.js`): no comic caption starts while a world event's big title is up in the middle of the battle, or is about to be (a test had ON A ROLL printed across SUPERSIZE).
- **Words on the cold open** (`coldopen.js`, `rules.coldOpen.hook`, all three games): so a viewer swiping past knows at once that something is coming, WAIT FOR IT... (or DON'T BLINK..., WATCH THIS..., KEEP WATCHING...) pops in as the moment builds (the impact knocks it away), then HOW DID IT COME TO THIS? (or HOW DID WE GET HERE?, RUN IT BACK..., LET'S REWIND...) sits over the rewind, big, bold and tilted, in the family style (white, then gold), drawn over the finished frame and never into the rewind's copies. The pair is picked by the video's seed, so the channel doesn't open every Short with the same words. All are true of every cold open and none tells the result. `hook: false` turns them off; a list of two lines uses other words.
- **The cliffhanger's frozen frame is softer** (`cliffhanger.js`, all three games): the blur behind WHO WINS?! is stronger, so words that were on screen at the freeze (a boss's speech bubble, a card) can no longer be read through it.
- **Tactic calls step out from behind banners** (`engine.js`): while a banner is up across the top, a tactic call in its lane (HOLD THE LINE!, SURROUND!) glides down just below it instead of hiding behind it, and a troop's name under a banner or under a tactic call fades out for that moment (a test had HYDRA printed across SURROUND!). A gliding call also stays inside what the camera shows.
- **Pop-up words keep clear of the like button** (`engine.js`): kill streaks and callouts (TRIPLE KILL, SHIELD BROKEN!, MIMIC!) low on the screen stay left of x 860, out of the like/comment column.
- **The face-off question fits every phone** (`faceoff.js`, all three games): at most 600 px wide and a hair left of the middle, so even its pop overshoot stays left of x 860, clear of the like/comment column (WILL THE BASE SURVIVE? reached x 952).

## 2026-11-30: polish pass (overlays, grammar, the cliffhanger, the long outro)

Rellz: "improve logic, overlays, ui and everything make everything visually pleasing and fix all visual bugs". Full test renders of all three games were checked second by second at full size, and every bug found was fixed:

- **Grammar on the banners and the ticker** (`engine.js`): a team or a tribe is one side, so "TEAL BUYS +3 TROOPS!", "ASH WOLF CLAN BUYS THE GRAVEYARD SPELL!", "... PAYS 22 GOLD TO RAISE ...", "... FORGES STEEL BLADES", "... PUTS ON ...", "... TRADES 2 IRON ...", and on the upgrade cards "... EVOLVES / UPGRADES / ARMOURS UP" (they said BUY, PAY, FORGE ...).
- **Three cards stacked** (`render.js`): while the WHO WINS? COMMENT! poll is up, the fun layer's prompt lane above it waits (a test had LIKE IF YOU'RE ENJOYING THE BATTLE, the poll and the chapter pill in three rows on top of the battle).
- `node check-layout.js` passes (39 battles).

Shared with the other two games:

- **The cliffhanger** (`cliffhanger.js`): the storm of reaction faces now rises only in the lower part of the frame (y 1560 to 1030) and fades out below the words, so no face sits on WHO WINS?! or SUBSCRIBE TO SEE THE ENDING; and the frozen picture goes soft over half a second (a blur made once from the frozen frame), so the question stands out from whatever cards and bubbles were up at the freeze (a test had a boss's speech bubble peeking out from behind WHO WINS?!).
- **The fun layer** (`fun.js`): a `hold` option lets a game keep the prompt lane clear while a card of its own sits next to it (a prompt due then waits, one already up bows out early with its usual fade). Only Army Clash uses it, for its WHO WINS? poll; without it nothing changes.
- **Long-form videos** (`long.js`): the info card's lines are centred in the card with even gaps, the results rows are never taller than 92 px, and when the results card has room left a dashed YOUR SCORE box asks viewers to keep count. The outro now moves: it is drawn frame by frame (the rays turn slowly and the sparkles twinkle, HOW MANY DID YOU GET RIGHT? pops in, the score line fades up, the two video tiles slide in from the sides, SUBSCRIBE pops and then breathes with a ring, with a whoosh and a pop), everything is settled by 1.4 s and stays put so YouTube's end-screen elements sit on still placeholders, and the last half second fades to black. The old outro's push-in had zoomed to 1.43x by the end, cutting off the edges of the tiles and the headline. If drawing it fails, the still with a gentle push-in is used as before.

Already-posted videos don't change; the next scheduled posts show it.

## 2026-11-29: a steadier camera, cinematic moments only

Rellz: "dont move the camera that much, cinematic zoom in on important events, update all 3 ... make it better for viewer retention". With `rules.video.steadyCam` on (`engine.js` `Director`, camera and pace only, the battle is the same):

1. No filler moves: the "battle" drift (a random push-in on the busiest fighting every 6 s) and the punch-in on a supply crate being grabbed are gone.
2. Between the big moments the framing holds still: it only re-frames when the armies have clearly moved (more than 110 px, or the zoom by more than 0.1), and then slowly.
3. The cinematic moments stay and get room: first blood, the giants' kill-cams (now at least 8 s apart, so a battle full of titans isn't one close-up after another), the last troop of an army, FINAL PUSH / LAST STAND, the finale. Spot shots from the new troops and systems only for the bigger ones (priority 70+, at least 6 s apart, 14 s for the rest), a hero's killing spree at most twice (20 s apart), a blast punch-in at most every 12 s.
4. On a test battle the camera went from 24 shots in 87 s to 16, spaced out (Camera: line in the log).

## 2026-11-29: the battlefield's rim closes at the bottom (long-form)

Rellz, on the first Territory Clash long: "fix longs border should be here". The battlefield in the landscape layout ran to the bottom edge of the picture, so its white rim had no bottom. It now ends 22 px above the bottom (a little smaller: Army/Tower 940x934, Territory 860x932) and the rim goes all the way round (`long.js` `landPlan`, `landFrames`).

## 2026-11-29: each channel's own look, title cards and effects (all three channels)

Rellz: "fix all ui and bugs, also give some personality to each channel especially for longs they all have that black theme, make their themes resemble their pfp/banner ... add effects like booms shakes pops sfx like risers but not too much ... visually easy to understand yet complex and beautiful".

1. **The channel's own colours in the long-form videos** (`long.js` `THEME`, `burst`, `glass`, `tab`): everything sits on the ray burst from the channel's profile picture and banner (`brand.js`): sky blue for Army Clash, violet for Tower Clash, emerald for Territory Clash, with white rays and twinkling sparkles. It replaces the dark blurred backdrop behind the battle in both layouts, the outro card and the long-form thumbnail (Army's red/blue split, Tower's dark red and Territory's parchment are gone).
2. **Cards in the game's own style**: dark glass with a white rim, a soft shadow and a tab in the channel's colour (ARMY CLASH / TOWER CLASH / TERRITORY CLASH, RESULTS SO FAR). Every cut-out piece of the battle (score cards, clock, strength bar, tribes, towers) sits on a matching glass plate with a white rim, and the battlefield has a white rim with a glow in the channel's colour.
3. **A title card before every battle** (`titleCard`, `drawTitle`, 3 s): the rays turn; BATTLE 3 / 7 (FINAL BATTLE! in gold for the last one) slams in with a cinematic hit, a white flash, a shockwave ring and a camera shake that settles; a dot per battle shows how far through the video is (done, now, to come) under a line that counts ("7 BATTLES · CAN YOU GUESS EVERY WINNER?", "2 DOWN · 5 TO GO", "THE LAST ONE... MAKE IT COUNT"); the sides slide in from the edges with a whoosh each (three or four rise up in a row), VS pops with a ring; PAUSE & PICK A WINNER! pops, a 3-2-1 ticks down while a riser swells, and it fades through black into the battle. From the second battle on it also says how the last one ended (LAST BATTLE: RED PEASANT ARMY WINS), for anyone keeping score. Chapters start at each battle's title card.
4. **New sounds** (`sfx/make_fun.py long`, the same in all three games): `impact` (a deep hit with a slam and a metal ring), `riser`, `whoosh`, `tick`; synthesised from sine waves and noise, so original. The title card mixes them with the crowd bed, about 2 dB under the battle's own sound. The outro card lands with the impact and a short fanfare.
5. **Results so far shows the whole video**: every battle has a row: the ones shown with their result, this one highlighted NOW PLAYING..., the rest ???. The info card has the same dots under BATTLE n / N.
6. **Shorts: the channel's own colour round the battlefield** (Army Clash and Tower Clash; `rules.brand`, `engine.js` `background`): the frame behind the scoreboard and panels is the channel's colour deepening downwards (Army: sky blue to deep navy; Tower: violet to deep indigo) with faint rays and a few sparkles, like the profile picture and banner, instead of the same near-black for both. Looks only; `BRAND=0` or `rules.brand.on: false` brings back the navy. Territory Clash keeps its ocean, which is the island's own sea.
7. **Shorts: a riser into the cliffhanger** (`cliffhanger.js`, the same in all three games): the new riser swells for 1.6 s and ends as the freeze's boom lands. It is the only riser in a Short.
8. Army Clash: the merchant's wares card waits until the tribes' story card at the start has gone (a test render showed the two on top of each other).

## 2026-11-29: long-form videos laid out for landscape (all three channels)

Rellz: "the long versions shouldn't be exactly the same ui/layout as shorts, these are landscape so make the game visuals applied for landscape for longs for all 3 games. do a final update on all 3 games to make everything smooth and look nice for shorts and longs".

1. **Landscape layout** (`long.js` `landPlan`/`landPanel`/`landFrames`/`landGraph`, the same file in all three games): once a battle's face-off is over, the vertical frame is taken apart and laid out for 16:9. The battlefield fills the middle at full height (about 1.3x the size it had in the old vertical window; Territory: the island), the clock and the strength bar (Territory: the land bar) sit above it, and the scoreboard is cut into a card per side down the side columns (Army: each army's colour, count and name, three-way battles two cards left and one right; Tower: DEFENDERS left, ATTACKERS right; Territory: a card per kingdom, the first half left, the rest right). Each side's own panel sits at the foot of its column (Army: its tribes; Tower: the gold and towers left, the next wave right). The battle's info card (battle n/N, who fights, PAUSE & PICK A WINNER, the duck) and the results so far fill the space between, re-laid for the new columns.
2. The face-off before the battle and the result after it (winner card, replay) keep the vertical window, because they are drawn for the full frame; each switch is a quick dip through black (0.2 s out, 0.25 s in), like a cut to another camera. `render.js` writes the times into `meta.land` (`intro`, `outro`).
3. Each battle now dips in from black and out to black (sound too), so one battle flows into the next instead of cutting.
4. A long-form battle no longer fades back into its own first frame at the end (the Shorts' seamless loop): it read as a flash of the face-off between battles.
5. The blurred backgrounds are made at a quarter size and scaled up: the same look, about half the work, so the extra layout costs no time on the run.
6. If the landscape layout ever fails for a battle, that battle falls back to the vertical window (logged as a warning); `LONG_LAND=0` forces the old layout.
7. The first battle's results card says what's coming ("7 BATTLES · 7 REAL ENDINGS", "Write down your picks!") instead of standing empty.

## 2026-11-29: the bug sweep (all three channels)

Rellz: "make an update for all three shorts and longs make them all to the highest standard ... fix every bug major or minor". Fresh test renders of every game, stills every 1.5 s, read frame by frame.
1. The face-off and the thumbnail now show the same army sizes as the scoreboard at the start (they counted units the scoreboard doesn't, e.g. 32 vs 31 on screen); checked in a test render: ×32 vs ×36 on both.
2. The merchant's wares card waits until the roster strips have gone: with a supply drop it made five things on screen at once in a test render.
3. Notices keep a clear 18 px gap (`noteFit`): a slanted banner's corner still touched the upgrade card under it at 12 px (also in Tower Clash's and Territory Clash's copies of the engine).
4. The fun layer's prompts sit higher (lane at y 1090): at 1180 the like prompt covered the top of the WHO WINS? COMMENT! poll.
5. Long-form: each side's name on the battle panel is written in its own colour (`meta.colors`), so the names match the battle beside them (they used a fixed palette, so a blue army could be written in red).
6. Shared: the titan caption "GG BIG GUY" is now "BYE BIG GUY" ("GG" reads like the end of the battle).
7. Shared: `long.js` can be required to check its outro card and thumbnail as stills (it still runs as a script as before).
8. The hidden duck always shows: it was held back while captions were quiet (e.g. during the roster strips), and then the description would have promised a duck that never appeared.
9. A guest star only when the line fits before the video freezes: otherwise there's no voice, and now no title or description line claiming one either (`dropGuest`).
10. No comic captions while the roster strips are up: in a three-way battle they fill the top of the battlefield, and "CALCULATED" landed on them in a test render.
11. Specials never roll the boss fight: a "Robots vs Knights" special could turn the robot side into a single Cyclops boss with five robots, so the video didn't match its title (`render.js`, after the mode roll). Other modes and every non-special video are unchanged.

## 2026-11-28: ENTERTAINMENT MODE (updates 66-76, all three channels)

Rellz: "add a variety of crazy ideas turn this to a crazy sophisticated long prompt then execute make everything much more entertaining ... ENTERTAINMENT!!!". The brief (sent in chat): a cast not a narrator, foresight hooks, sound comedy, big readable reactions, running jokes, truthful clickbait, rhythm, never cluttered, prove it.
66. Guest stars: about one video in three, a narrator from another Clash channel crashes the battle with one line (Army Clash's royal announcer, Tower Clash's witch or Territory Clash's herald), announced by a spinning-star GUEST STAR prompt in a free gap of the lane; the line is always heard (other lines make way: `commentary.js` `guest`). Cross-promotion inside the videos.
67. Six guest recordings (`sfx/guest/`, the same folder in all three games; `sfx/make_kokoro.py` writes them): "The witch from Tower Clash here. I already know who wins.", "The herald of Territory Clash salutes you!", "The Army Clash announcer approves of this battle!" and more.
68. A guest gets a line in the description, and a true title option ("A Surprise GUEST Crashed The Battle 😳" on Army Clash, "A Surprise Guest Crashed This Siege 😳" on Tower Clash).
69. Comebacks (Army Clash): an army that was down to three quarters of the other's count or less and takes the lead by 3+ raises a comeback cue: "No way! They're coming back!" / "What a comeback!" / "Don't count them out yet!", a COMEBACK?! / THEY'RE BACK caption and an air horn.
70. New stings: an air horn (streaks, comebacks), a deep boom (giants falling), crickets (Tower Clash, as a quiet stretch fast-forwards, twice a video at most).
71. The cliffhanger ending (`cliffhanger.js`, all three games): a storm of sixteen reaction faces floats up behind WHO WINS?!, like a live chat losing it.
72. Territory Clash foresight: the war is played out in advance, so a few seconds before the first capital the camera goes in close for, the video says WAIT FOR IT... (and only if the lane is free in time).
73. Game-raised prompts (`trigger`) wait for a free slot and give up when they'd come too late (`maxWait`), so nothing ever overlaps or arrives after its moment.
74. `FUN_GUEST=1` forces a guest for test renders.
75. Fixed (found in a test render): Tower Clash's cartoon stings and quack were silent, because `commentary.js` looked for them in the narrator's own folder (`sfx/oracle`); stings now always come from `sfx/fun/`.

## 2026-11-28: the logic and polish pass (updates 54-65, all three channels)

Rellz: "make a sophisticated prompt to make everything logical and more realistic ... make things in the video make sense, don't let weird things happen and fix all bugs too ... more professional". The brief (sent in chat): context before comedy, truth everywhere, one voice per channel, one thing on screen at a time, physical sense, professional copy, retention by design, prove every change.
54. Captions fit the exact event, not just its kind (`WHAT` in `fun.js`; Territory Clash's cues now carry `what`): a mimic chest gets "IT WAS A MIMIC" / "NEVER TRUST A CHEST", rats "WHO LET THE RATS IN", a ghost "BOO!", the plague "ACHOO!", walls "KNOCK KNOCK", a split "TORN IN TWO", match point "MATCH POINT".
55. Lines that didn't fit their game are gone: the herald no longer says "Timber!" for a captured capital ("Down come the banners!"), and nobody asks "Who invited the wizard?" when there may be no wizard ("Magic? That's cheating!"); "HE HAD ONE JOB" and "WITCHCRAFT" left the general caption pool.
56. Captions are a size smaller (66 px) on a lighter burst, so the action still shows through them.
57. The like prompt reads like the channel's own voice: LIKE IF YOU'RE ENJOYING THE BATTLE.
58. Tower Clash: the last-chance prompt and the caption cut-off go by the real freeze point (a Short can freeze early, at `cliffhanger.at` of the finale), so the prompt always shows and the frozen frame is always clean (a caption was caught on it in testing).
59. Army Clash: no new captions in the last seconds before a calm-camera Short runs out of time either.
60. The rare rainbow duck is consistent everywhere: the prompt says RAINBOW, the narrator never says "golden duck" that time (`commentary.js` `avoid`), and a long-form panel and description say so too.
61. Tower Clash: two titles that hinted at the result are gone ("Bro Thought He Could Just Walk In", "The Towers Had ONE Job").
62. Army Clash: three special titles that hinted at the result were reworded ("Sirens Sang To A Pirate Crew...", "Arrows vs Rotor Blades: Who Wins?", "Zombies Want To Eat ROBOTS?!").
63. Every change checked: `node --check`, full test renders of all three games with stills every 2 s, the narrator, sting and caption logs read against what happened.
64. Army Clash: with the calm camera a Short can run out of time before the finale, so the last-chance prompt also comes 7 s before that freeze (in testing it never showed).
65. At most two captions of one kind a video (an army with four titans got three titan jokes in testing), and streak captions never comment on how close the battle is ("NOT EVEN CLOSE" and "TOO EASY" are out; "ON FIRE" and "RAMPAGE" in).

## 2026-11-28: the funny update (53 updates across the three channels)

Rellz: "make the videos funnier, add prompts with context ... incorporate clickbait and viewer retention, make at least 50 updates minor and major ... make some want to watch the same short and longs 100 times because of how funny and engaging". Based on what keeps Shorts watched in 2026 (viewers decide in the first 1-2 s; retention and rewatches are the strongest signals; a re-hook where people drop off; comments are heavily weighted; Shorts that lead viewers on to long videos get pushed) and on what makes battle-sim videos funny (comic timing, captions, absurd match-ups, recurring jokes). Most of it lives in `fun.js` (new, the same file in all three games: looks and sound only, its own dice `seed ^ 0xF00D`, never touches a battle; `rules.fun`: `on`, `maxCaps` 4, `capGap` 7).

All three channels:
1. Comic captions on big moments ("BONK", "TIMBER!", "PLOT TWIST", "SNAKE!", "KNOCK KNOCK", about 60 lines), at most 4 a video, 7 s apart, never two at once.
2. Caption style: tilted, popping in with an overshoot and a wobble, on a spiky comic burst coloured by the moment, thick outline, kept clear of the like/comment column.
3. Ten original cartoon stings (boing, bonk, slide whistle, ta-da, dun-dun-dun, record scratch, knock-knock, sparkle, pop, quack), synthesised by `sfx/make_fun.py` into `sfx/fun/`.
4. Each caption gets one of its moment's stings, mixed into the effects by `commentary.js` (`stings`), never on top of a spoken line.
5. Reaction faces (laughing, skull, shocked, fire) float up the left edge on each caption, like a live chat.
6. The hidden golden duck: every video hides one small golden rubber duck on the battlefield for 1.5 s, at a time and place picked by the seed (rewatch bait).
7. One video in ten hides a rare rainbow duck instead.
8. A soft quack as the duck appears, a clue for anyone listening.
9. Every description asks viewers to comment the time they spotted it (the rainbow one says so).
10. Prompt: FIND THE HIDDEN GOLDEN DUCK, with a duck icon, just after the fight starts.
11. Prompt: LIKE IF YOU'RE ENJOYING THE BATTLE, with a beating heart, about a third in.
12. Prompt: STILL SURE ABOUT YOUR PICK? about two thirds in (a re-hook where viewers drop off).
13. Prompt: LAST CHANCE TO LOCK IN YOUR PICK about 7 s before the end (LOCK IN YOUR PICK NOW! in long-form battles).
14. The prompts share one lane, one at a time, sliding in and out.
15. No new captions in the last seconds before the cliffhanger freezes, so the frozen frame stays clean.
16. Long-form battles, which play to their real end, can close on a "GG" / "CERTIFIED CLASSIC" caption with a ta-da.
17. Twelve new funny narrator lines per voice ("Somebody stop them, please!", "Timber!", "I can't watch! I'm watching!", "Knock knock! Who's there? Everyone!", "Who invited the wizard?", "Poof! Gone!"): 42 new Kokoro recordings through Tower Clash's effects.
18. Two new spoken hooks per voice: the duck hunt ("A golden duck hides in this battle. Find it!") and "Grab your snacks!".
19. `rules.fun` dials and this list in `RULES.md`.
20. Long-form: a duck-hunt title in each channel's rotation ("7 Army Battles, 7 Hidden Ducks... Find Them ALL").
21. Long-form: a snacks title in each channel's rotation.
22. Long-form: the description asks for each viewer's duck count.
23. Long-form: every battle's side panel shows a duck and "1 GOLDEN DUCK IS HIDDEN HERE".

Army Clash:
24. The armies react on the scoreboard: one that loses a big chunk in a moment pulls a shocked face by its count, and the other laughs.
25. An army down to its last three gets a shocked face too.
26. Funny special: a MARCHING BAND (drummers, banner bearers, pikes) vs an OGRE GANG.
27. Funny special: ARCHER CAMP vs a CHOPPER SQUAD with a helicopter.
28. Funny special: PIRATES vs NINJAS ("the oldest debate ever").
29. Funny special: ROBOTS vs ZOMBIES.
30. Funny special: SIREN REEF vs a PIRATE CREW ("they should have covered their ears").
31. Funny special: KNIGHTS vs a MAMMOTH stampede.
32. Three-way videos re-hook with STILL SURE WHO SURVIVES?
(33-53 are Tower Clash's and Territory Clash's own: see their CHANGELOGs.)

## 2026-11-28: more quips, only on big moments, and a spoken hook (all three games)

- Rellz: "add a variety of more narrator quips for all 3 channels but also dont make it say a quip every 5 seconds make it only when something important happens but make sure there is a variety so every video feels unique". Every moment now has three to seven lines in each voice (Army's royal announcer 51, Tower's witch 52, Territory's herald 52, all Kokoro through Tower Clash's effects; `sfx/make_kokoro.py --missing` adds new ones without touching old files), picked fresh each video with a stirred seed so videos one slot apart don't repeat. Only moments that matter are spoken (`rules.picks.minPrio` 3: a titan or capital, the last stand, a traitor, a split, a gate, magic, a streak or new leader, the finish; never the first hit or an ordinary big hit), still at most 3 lines a video, 15 s apart.
- The spoken hook (from what keeps Shorts watched in 2026: viewers decide in the first one or two seconds, and a question opens a loop they want closed): 0.6 s into every video the narrator asks the viewer something over the face-off ("Place your bets!", "Two armies enter. Only one leaves!", "Will it stand, or will it fall?", "Who rules? Tell me in the comments!"), seven per voice (`rules.picks.hookAt`; it counts as one of the 3 lines). Territory's herald now calls a captured capital a capital ("A capital falls!") instead of a titan.
- `commentary.js` (identical in all three): `plan`/`mix` take `min` and `hook`; both off by default, so a game without them sounds as before.

## 2026-11-28: the royal announcer

- The narrator is now a royal announcer (Rellz: "make army clash voice sound like royal announcer"): two deep British Kokoro voices blended (bm_george, bm_daniel), slow and grand, a touch lower, with lines turned into proclamations ("Let the battle begin!", "Behold! Their titan has fallen!", "Hear ye! Victory is declared!"); the same event keys, so `commentary.js` picks them as before. Every narrator now goes through Tower Clash's effects (air, ghostly double, soft squeeze, two soft echoes; `sfx/make_kokoro.py`, the same file in all three games).

## 2026-11-28: floating calls kept on screen

- Floating calls and damage numbers are kept inside the arena, so a "TRIPLE KILL" near the edge is never cut off (`drawFloats` in `engine.js`; found in Tower Clash, the same fix in all three games).

## 2026-11-28: "WHO WINS? COMMENT!" poll (from Tower Clash)

- Tower Clash's "WHAT'S YOUR GUESS?" card gets people commenting, so Army Clash now has its own: 12 s into the fight a card asks WHO WINS? COMMENT! (WHO SURVIVES? in a three-way) with each army as a coloured choice, for 3.8 s, in the notice lane so it never sits on a banner or card (`drawGuess` in engine.js; `opts.guess` false = off, `opts.guessAt` moves it). Looks only.

## 2026-11-28: Long-form videos every 3 days

- Rellz: "make longs that are posted once every 3 days with cool thumbnail". `long.js` (same file in all three games) + `.github/workflows/long-army-clash.yml` + `long-slot.js`: every 3 days from 29 Nov at 14:00 London (the clock wakes it), a 16:9 video of 7 brand-new battles played to their REAL endings (the Shorts stop on the cliffhanger, so the long is where the answers are): the battle sharp in the middle (cropped to the game, a third bigger than the full vertical frame), a blurred copy behind, a left panel (BATTLE n/7, who fights, PAUSE & PICK A WINNER) and a right panel (the results of the battles already shown, subscribe), a 12 s outro laid out for YouTube's end screen, chapters in the description (0:00 Battle 1 ...), ~8-9 minutes (long enough for mid-roll ads later). Thumbnail 1280x720 in the channel's own look with three of the battles' own thumbnails as cards, "7 BATTLES", the question and a FULL ENDINGS tag. Recorded in longs.jsonl.
- render.js: `LONG=1` (no cliffhanger: the battle plays to its end, with a minute more room in Army Clash), `SLOT=<n>` (Tower and Territory: which slot's map and line-ups), and `matchup`/`result` in meta.json.

## 2026-11-28: Clickbait videos

- **Clickbait specials** (`specials.js`, `rules.specials` every 3rd video, offset 0; `SPECIAL=<id>` forces one): 16 hand-made dream match-ups with their own titles that are always true to the video: zombies vs pirates, ninjas vs samurai, robots vs knights (with a mech), wizards vs snipers, orcs vs elves, vampires vs a castle guard, vikings vs skeletons, a dragon vs archers, cowboys vs space troopers, demons vs dwarves, werewolves vs vampires, knights vs a tank, trolls vs musketeers, witches vs plague doctors, giants vs tiny soldiers, fire vs ice (a phoenix). Balanced on the spot like any creative match-up; never on a three-way slot; the special is recorded in videos.jsonl. Rules for new ones are at the top of specials.js (original groups only: no real brands/games/characters, no real countries at war, nothing that reads as news).

## 2026-11-28: Human narrator voices, richer colour, no overlapping banners

- **New voice** (Rellz: "use a better voice not the robot voice ... like the one in circuit academy ... then add your own effects"): the war general is now made with Kokoro, the open neural voice family Circuit Academy uses (Piper before), from a blend of two Kokoro voices with this channel's own effects (`sfx/make_kokoro.py`, the same script in all three games: army = deep blended general with chest, grit and a field slap; tower = airy witch with a ghostly double and echo; territory = warm herald with stone-hall echoes). Same files, same mix rules (rare, blended, hall reverb).
- **More saturated** (Rellz: "make it more saturated"): a colour grade on the way out of every video (`rules.video.grade`, default saturation 1.4, contrast 1.06, gamma 0.97; ffmpeg `eq`), the same in all three games. Looks only.
- **No overlapping banners**: a new banner waits until the old one has lifted away (0.3 s) instead of popping in on top of it ("SUPPLY DROP!" over "PINK CHALLENGES ... TO THE DUEL!").
- The world-event title (SUPERSIZE, BLOOD MOON...) is drawn in the UI layer just before the banners, so sparks, numbers and flying things no longer cut through it.

## 2026-11-28: The clock (no more missed posts)

- From 27 Nov GitHub's own timer fired the posting workflows only twice in 28 hours (one of them five hours late), so the 17:00 slot on 27 Nov and today's 13:00 and 17:00 were missed on all three channels. New: a clock (`.github/workflows/clock.yml`, `clock.js`) that stays awake in a GitHub job and starts the posting workflow on the minute at 13:00, 17:00 and 21:00 London, then hands over to the next clock every ~5.5 hours. The posting run still checks its slot, so nothing can post twice; the old timer stays as a backup.

## 2026-11-26 (Rellz: "some characters are invisible fix this everyone should be visible"): the cut-off troops in the opening

- Found it: the cold open (the first 3 seconds) draws the battle 1.5x sharper than the video, but the troops' shine layer and the on-screen check were still sized for the video's scale. Only the top-left two-thirds of the troops made it onto the picture; the rest were cut off along a straight line, leaving just their rings and effects (this was also the "invisible square" of 24 Nov). Both now take their size from the canvas they draw onto, so every troop shows. The world event's big title no longer shows in the cold open either (it is battle only). Looks only.

## 2026-11-24 (Rellz: "the invisible square thing is still there ... it just cuts off things for no reason"): the hazy rectangle

- Found it: the troops' rim light is worked out in horizontal bands around the troops (to keep 4K fast). See-through things on the troop layer (auras, smoke, glows, spell circles) used to leave a faint white film in the rim, and where several of them overlapped the film became a hazy box with hard straight edges along the band's edges, which looked like a see-through square cutting things off. With `rules.ui.tidy` the rim is now cut with the layer itself twice more, so only solid troops get a rim and the film is gone (from about 5% white to under 0.5%). Looks only.
- Already-posted videos don't change.

## 2026-11-23 (Rellz: "the graphics are horrible it has weird invisible square thing and its so buggy ... all ui moves everywhere and its not clean fix it"): Clean-up

Looks only (`rules.ui.tidy`, `rules.ui.shine.screen` 0, `rules.video.calmCam.focus` false, `rules.world.list`):
- **The squares:** power-up crates were flat coloured squares that read as glitches; they are now wooden crates with a shadow and a round coloured badge. Fog no longer lays a milky see-through sheet and big pale blobs over the whole field.
- **Nothing jumping about:** the camera no longer drifts towards the busiest fighting (it moved the whole picture all the time); screen shake is 30% of what it was, so the frame, cards and names stay nearly still; the glitch, flip and mirror world events are gone (time stop, blood moon and supersize stay).
- **No washed-out screen:** the white flashes, colour split and screen tints from the shine layer are off (`shine.screen` 0); shockwave rings are thinner and fainter without their wide glow.
- Checked by re-rendering the 21:00 video before and after. Already-posted videos don't change.

## 2026-11-23: Manual runs no longer post extra videos

- (Rellz, Tower Clash chat: "tower clash accidentally uploads two, fix that, only upload one") manual runs (Run workflow) were posting a video every time they were started (three were started on 23 Nov, besides the scheduled ones). Now every run, manual or scheduled, posts only into an upload slot that is still empty, and checks again just before uploading; a manual run posts regardless only with the new "force" box ticked. Same in all three channels.

## 2026-11-23: 3 Shorts a day, same times on all three

- Rellz, 2026-11-23: "make all 3 channels post at the same time, it should be 3 times a day". Every channel posts at 13:00, 17:00 and 21:00 London time (`rules.schedule.hours`); the workflow wakes 12:00-14:59, 16:00-18:59 and 20:00-22:59 UTC (summer time covered). One extra post each was started by hand at 11:50 the same day, as he asked.

## 2026-11-23: Distinct, more clickable thumbnails; actions v5

- **Thumbnail: a war poster** (Army Clash's own look, 2026-11-23): the two colours strong on a hard split, speed lines bursting from the VS, a halftone print texture darker towards the edges; "WHO WINS?" big on top with ARMY CLASH as a small gold stencil plate above it (was the logo on top and the question at the bottom, where YouTube lays the video's title in the feed). Nothing that matters below y 1500.
- Three-way thumbnails: the VS bursts sit above the name plates (they overlapped them).
- GitHub Actions moved to v5 (`checkout`, `setup-node`, `upload-artifact`): the "Node.js 20 is deprecated" warning on every run is gone before GitHub turns Node 20 off.

## 2026-11-23 (Rellz: "cinematic zoom in should be slow mo ... stop speeding it up ... it doesn't strictly have to end when there's no troops left ... make the match focus on the most interesting parts"; "fix the invisible line thing ... it is an overlay issue"): Calm camera

- **Close-ups in slow motion** (`rules.video.calmCam`, `slow` 0.5): every zoomed-in shot (spots, kill cams, heroes, blasts, grabs) plays at half speed, eased in and out, and slow-motion moments are always allowed.
- **No fast-forward:** the director no longer speeds the battle up to win back slow-motion time. If the Short runs out first, it ends on the cliffhanger right there (WHO WINS?! / SUBSCRIBE TO SEE THE ENDING) after 60 s of battle; the battle is still played out off-screen so the title and records know who won.
- **Focus on the fighting:** between shots the camera leans towards where the fighting is thickest (live troops only) and sits a little closer (zoom at least 1.3).
- **The line at the edge fixed** (`rules.ui.inside`): in the finale the camera could go past the arena's edge, where a big troop standing on the edge was cut off in a hard vertical line next to a mirrored floor that didn't match. The view now always stays inside the arena.
- Camera and pace only: the battle plays out the same. Already-posted videos don't change.

## 2026-11-23: The yellow mode tag no longer covers the team names

- (Rellz: "the yellow text that says siege or whatever shouldn't cover the team names/colour", all three channels) in the face-off, the yellow tag (SIEGE, RARE GOLDEN BOSS...) sat at the top on top of the first side's name and colour line. With two sides it now sits in the empty corner of the top band, beside the top ring and above its count; with three it stays at the top where there was room. `faceoff.js`.
- (Rellz, the siege crate) in a siege, fighters outside the castle now go for the wall in their way: the gate first (big troops can't squeeze through the gaps beside it), else the nearest piece of wall, and anyone of the castle's army already outside; shooters still shoot over it (`siegeTarget` in `engine.js`). On test sieges the gate fell 8 to 19 s sooner and far less of the wall was left standing pointlessly.

## 2026-11-23 (Rellz: "small army vs small army and then they buy troops ... less troops and cleaner kills ... variety of armies ... keep the blood ... dont let too many ui text things happen at the same time"): Buy-in battles

- **Small armies that buy troops** (`rules.combat.buyIn`): each army starts with only its first 4 of every 20 troops (titans and characters still start); the rest arrive as squads of 3 bought through the fight (spread from 6% to 74% of the battle), and an army that falls behind (under 70% of the leader's strength) buys its next squad straight away, at most every 2.5 s. A comeback buy gets a banner (one every 6 s at most); the rest are a line in the feed and a coin chime. No dice: the order comes from the line-up.
- **Variety:** every third squad is a band of sellswords: troops from another army's ranks for the same price (`buyIn.mercs`), so line-ups mix more.
- **Fewer, squishier troops:** `combat.armySize` 0.64 → 0.5, `combat.hp` 0.85 → 0.7, so kills are quicker and cleaner and the screen is clearer.
- **Invisible thing fixed:** a troop swallowed by a black hole used to stretch into a flat team-coloured blob next to the dark hole (it looked like a broken, invisible troop). Now it vanishes in three white and team-coloured streaks spiralling into the hole, with a white flash.
- **Blood kept and stronger:** `ui.blood.drops` 1.5 → 1.8, `stay` 0.6 → 0.8; acid, frost and char marks stay on (with the see-through fix).
- **Calmer text** (`rules.ui.calm`): at most 2 floating labels a second, 3 on screen at once, and one troop callout a second.
- **Every battle opens with the champions' duel** (`rules.combat.duelStart`; Rellz: "always start a battle with the 1v1 fight before the other troops can move then they all attack no matter what gamemode it is"): in every mode (and in 3-way battles, between the first two armies) each army's best fighter steps into the middle and the armies hold their lines and watch; when one champion falls (or after 10 s) everyone attacks. The opening duel is quicker than the Champion Duel mode's (champions ×2 health, about 6 s). Champion Duel mode itself is unchanged.
- **No black bands in the intro:** with the film look, the scoreboard and cards no longer fade out during the stand-off, the charge and the director's big moments (that left empty black bands above and below the battle).
- Battles still end close to 60 s (checked). Already-posted videos don't change.

## 2026-11-23: 2 Shorts a day

- Rellz, 2026-11-23: "make all upload 2 a day". Every channel now posts at 12:00 and 18:00 London time (`rules.schedule.hours` [12, 18]); the workflow also wakes from 10:00 to 13:59 UTC for the new slot (summer time covered). One extra post each was started by hand the same night, as he asked.

## 2026-11-23: Posting never fails or doubles

- Why Tower Clash's 22 Nov 18:00 run failed: YouTube refused the upload for "invalid video keywords" (a bad tag). Tags were already cleaned at 18:40 (all three games); a manual re-run posted the video, but the 18:59 scheduled run, queued behind it, had checked out the older commit, did not see that post and put up a second video for the same slot.
- Fixed in all three: the workflow checks out the latest `main`; a scheduled run checks again just before uploading and skips if the slot is already filled (`slot.js`, `SLOT_WINDOW`); a render that crashes is retried once with another battle; `upload.js` retries once with no tags and a plain title and description if YouTube still refuses the words; the step that records the upload runs only after one and can't fail on a missing folder (Territory Clash's 21 Nov failures: `thumbs` missing).

## 2026-11-23 (Rellz: "Don't make everyone have circle underneath them"): no circles under troops

- `rules.ui.noRings`: troops no longer get circles on the ground or round them: buff, level, upgrade, slow, champion and hero rings, class auras (royal pulses, guardian hexes, time fields, frenzy), affinity glows, the spell shield bubble round each troop and the hunted target's circle (its crosshair ticks stay). Spell areas, explosions and tower ranges are unchanged. Looks only. Done in Army Clash and Tower Clash (same drawing code).

## 2026-11-23: One mix for all three channels; a rarer, softer narrator

- Measured the mix of one video from each game. Music as heard: Tower Clash -21.4 dB, Army Clash -22.6, Territory Clash -21.1. Narrator: Tower Clash -21.6 dB, Army Clash -13.4, Territory Clash -10.9 (it rode on the effects' level, so a quiet battle pushed it up), with 7 or 8 lines a video.
- Now all three: the music is set by how loud it is as heard (`music.levels.heard` -21.5, Tower Clash's level) and the narrator from the music (`levels.voice` -1, with a 3 dB dip in the music under it), so the balance is the same on every channel and in every video.
- The narrator is rare: at most 3 lines a video, at least 15 s apart (was 8, 6 s), keeping the biggest moments.
- Blended in: its own bus, faded in and out, rounded off (no rumble or hiss), sent into a hall reverb (wet 0.4) and landed on the beat (`rules.picks.blend`; Army Clash's general uses the same settings).
- `music.js` `mix()` and `commentary.js` are now the same code in all three games; with the new options off, the mix is unchanged (checked sample by sample).

## 2026-11-23 (Rellz: "They didn't render they're invisible"): troops no longer turn see-through

- A troop hit by several kinds of damage at once (acid, burns, frost, blood, lightning scorch, soaking) had every one of their marks painted over its body on the shine layer, so big troops especially (titans, golems) read as faint, see-through blobs inside their rings. Now only a troop's two strongest damage looks are painted, at half strength, and the damage washes (acid, frost, char, red-hot, wet, gore, smears) are lighter; the body always shows. Checked on a still frame against the same frame with no damage marks. Looks only: battles are unchanged.
- Tower Clash shares this drawing code and may show the same thing; the fix goes there from the Tower Clash or Clash Auto Pilot chat.

## 2026-11-23 (Rellz, Army Clash chat): no black bars, 20% fewer troops, everyone easier to kill

Rellz: "Remove black bars make cinematic effects like tower clash, also make there 20% less troops on screen I want the screen to be clearer so we can actually focus and appreciate matches fix the realistic update where everyone has lesss health that way if ur shot it's easy for u to die".
- **No black bars** (`rules.ui.cineLook`, `drawCine` in `engine.js`): the director's big moments (the charge, slow motion, the finale) now get Tower Clash's film look instead: a deeper vignette, a warm-top/cool-bottom colour grade, a soft light leak drifting across and a faint film grain. The UI still fades away during those moments (cineClean). The replay's bars are gone too.
- **20% fewer troops** (`rules.combat.armySize` 0.8 → 0.64): each army is built from a fifth smaller budget, so the screen is clearer (test battles: 33 to 93 troops a side) and still end close to 60 s.
- **Everyone has less health** (`rules.combat.hp` 1.3 → 0.85, about a third less): with the deadly bullets (`rules.realism`), two rifle shots drop a soldier, a blade or a blast kills quickly, and titans and giants fall sooner too.
- First on the 18:00 post on 23 November. Already-posted videos don't change.

## 2026-11-22: uploads can't be refused over a tag any more

- Tower Clash's 18:00 post on 22 November was refused by YouTube ("invalid video keywords"): the tags added up to more than YouTube's 500 characters once it counts the quotes it puts round every tag with a space. `upload.js` (the same fix in all three games) now cleans the tags before uploading: no < > " , # or emoji, at most 30 characters each, no empties or repeats, under 450 characters in all counting those quotes; the title and description lose < and > too.

## 2026-11-22: Fits on every phone

- Checked every piece of text each game draws, frame by frame, against what phones and YouTube cover (top notch, bottom title and channel line, the like/comment column, side crop on tall 20:9 phones). Fixed: the face-off question (WHO WINS? / WILL THE BASE SURVIVE? / WHO RULES THE MAP?) and the bottom side's name sat under YouTube's title; the face-off is lifted (rings smaller and higher, question at y 1480) for 2, 3 and 4 sides.

## 2026-11-22: No links in descriptions

- Removed the "Watch the last battle / Watch next" line and its YouTube link from every description (Rellz, 2026-11-22). Other videos are to be linked only through YouTube's related-video link (Shorts) and end screens (long-form, when they start); neither can be set through the upload API.

## 2026-11-22: Franchise consistency + invisible-overlay fix

- **Franchise subscribe CTA** (all 3 channels): every description now ends with "New battle every day on Army Clash · Tower Clash · Territory Clash — subscribe and hit the bell!" so viewers discover the other two channels.
- **Franchise tags**: added `clash game` and `clash universe` tags on every video and `#clashuniverse` to the hashtag line for cross-channel YouTube search.
- **Invisible-overlay fix** (`render.js`): added `ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'` after the main draw call in every game's render loop. Any `globalCompositeOperation` or `globalAlpha` leaked by an internal draw function is now reset before overlays paint — so roster cards, the cliffhanger pill and the subscribe CTA are always visible.

Newest first. Each entry says what changed in the videos and why.

## 2026-11-22: fixed the description's army names

- The description's opening line had a stray "(" after each army ("Denmark Chain Hooks ("), from the SEO rewrite; it reads "Denmark Chain Hooks (columns formation, 67 troops)" again, and the summary line shows just the names.

## 2026-11-22: Christmas content ready (switched on 24 to 26 December only)

- On Christmas posts (`holiday.js`, 24 to 26 December) every little person wears a Santa hat, every drop comes as a wrapped present (red or green paper, gold ribbon and bow) and the banner reads GIFT DROP! (`this.xmas` in `engine.js`, looks only, so battles are unchanged). Together with what was already there (snow falling, the snowy map, the festive soundtrack, the holiday title and tags) this is the Christmas special. Built in Army and Tower Clash's engines (the same code in both); Territory Clash already has its Christmas look (the Frostwild island in snow, festive music).

## 2026-11-22 (Rellz): nothing in the top 190 px (phone notch, YouTube's top bar)

- `rules.ui.notch: 190`: the ARMY CLASH logo and the hook line above the scoreboard are gone (the scoreboard itself already starts below the line), and the face-off no longer shows the logo at the top (its tag sits below the line). `check-layout.js` now treats 190 px as the top of the safe zone. Same as Tower and Territory Clash did on 21 November. The cliffhanger ending (another session's work, all three games) was merged in, so Army's fun-park maps, realism, general and human music go out with it.

## 2026-11-21 (Rellz, Army Clash chat): fun-park maps, real-life damage, the war general, map-matched human music

Rellz: "add new maps inspired by mario kart and mario world like rainbow sand air and other cool ideas kinda like tower clash but not the same, make the damage more accurate like that black hole void think should kill them instantly, 2 bullets should do more damage, make it like real life kind off. make the voice sound like a war general and have a fade and bled in with th music, also make the music match the theme of the map make it sound less robotic". Army Clash only.

- **Seven new maps** (original designs, no borrowed names; `ARMY_FUN` and `FUN_AT` in `engine.js`): Rainbow Skyway (a rainbow road in space, open to the stars on both sides, star blocks, boost pads that fire troops forward), Pyramid Sands (pyramids, obelisks, quicksand pits that drag troops in and swallow small ones, sandstorms that push the battle sideways), Cloud Kingdom (cloud islands with gaps to the open sky, bouncy springs, gusts of wind). My four: Candy Hills (gumdrops, candy canes, lollipops, chocolate pools that slow everyone), Snapjaw Jungle (snapping plants that bite whoever is nearest, either army), Storm Galleon (a flying ship's deck, a long drop over the rails, cannon broadsides with warning rings), Starfall Orbit (planets, low gravity so blows send troops flying, falling stars that give star power: can't be hurt, faster, flattens enemies). Every trick is mirrored or hits the nearest troop, so it treats both armies alike. `rules.mapsFresh` puts every second video on one of them until 6 December.
- **Real-life damage** (`rules.realism`, no dice; off = old seeds unchanged, checked): bullets ×2.6 (about two rifle bullets drop a soldier; machine guns a bit less per bullet because they spray), point-blank ×1.2 down to ×0.85 at full range, arrows ×1.3, the middle of a blast deadlier than its edge, badly hurt troops (under 35%) limp at 80% speed, and a black hole's core erases whatever it swallows (spaghettified into it, ERASED!); a titan is torn apart over a few seconds instead.
- **The war general** (`rules.picks.general`, `sfx/make_general.py`, `sfx/general/`): the commentator is now a deep British general barking orders (25 lines: "Hold the line! Hold!", "Their titan has fallen!", "Swallowed by the void!"...), pitched lower with chest and grit. He fades in and out, sits in a hall like the music's, lands on the beat, and the music dips smoothly under him instead of being chopped (`commentary.js` and `music.js` options, off for the other games).
- **Music matched to the map, less robotic** (`rules.music.human`, `music.js`): every Army map has a theme now (rainbow pop, airy sky with harp and flute, candy marimba with swing, jungle drums, sea-shanty accordion, cosmic shimmer, spooky organ and harpsichord, heroic brass and choir, clockwork music box, hijaz desert with an oud), each with its own mode and tempo; real plucked strings (Karplus-Strong) for lute, oud, harp, marimba and music box; every note a few milliseconds off the grid and a little louder or softer like a player, phrases that swell, notes that slide in. The other games' music is unchanged (checked) until they ask for `human`.
- First on the 18:00 post after this push. Already-posted videos don't change.

## 2026-11-17 (Rellz's request, all three games): Rellz's 26 picks (`rules.picks`)

Rellz picked 26 of my 30 ideas (1 to 23 and 25 to 27) and asked for them in Army Clash, Tower Clash and Territory Clash, with only game-specific details different. Everything sits behind `rules.picks` (one dial per idea, the same names in every game); with it off, old seeds play exactly as before (checked in all three). Battle logic runs on the battle clock with no dice or with its own dice; the looks have their own. Already-posted videos don't change. Tower and Territory have them from the 10:00 post on 17 November; Army's push was held up by a merge conflict and went out on 21 November, so Army has them from the 18:00 post on 22 November.

**Shared by all three** (identical files): `music.js` (map music themes), `commentary.js` and `sfx/call-*.wav`, `sfx/crowd-bed.wav`, `sfx/make_commentary.py` (the commentator and the crowd), `holiday.js`. Army's and Tower's `engine.js` are back in step (Tower's and Territory's are Army's plus the `api._` line, now also exporting `lumOf`, `PK_SET`, `PK_SPELLS`).

- **25 Commentator:** 21 short lines ("What a hit!", "Titan down!", "Traitor!", "The gate is down!", "What a finish!"...) in a Piper voice that is not the war cry's (en_GB-northern_english_male-medium), made punchy with a little stadium room. The battle raises cues (first kill, a streak, a titan down, a big hit, the last stand, a split, a traitor, a gate, a spell, the finish); `commentary.js` says at most 8 a video, at least 6 s apart, never during the face-off or the charge, picks the line with looks dice, and mixes it into the effects, so the music ducks under the voice. (Fixed while building: the first batch of lines came out 18 s long each; the script's piper call is fixed and they're 0.6 to 1.2 s.)
- **26 Crowd swell:** a murmuring crowd bed under the fight that swells +3 dB on a kill and +6 dB on a titan, a gate, a capital (attack 0.2 s, release 1.5 s). It's part of the effects, measured before the levels are matched, so the mix still lands on effects -14 dB, music -19 dB.
- **27 Map music themes:** the map picks the instruments (desert: hand drums and a plucked oud-like lead; snow: sleigh bells and glassy bells; forest: breathy flute and plucked strings; neon and city: synth lead and arpeggio; furnace and bombed: war drums), on top of the era's style. Tower's Pharaoh's Sands, Mushroom Grove and Blossom and Territory's six island themes have themes too. At Christmas the snow theme goes festive (more bells, a counter-melody). Loudness is unchanged (the levels set it).
- Test renders: Army -12.7 LUFS, Tower -13.9 LUFS, Territory -12.9 LUFS; all within about 1 LU of YouTube's -14.

**Four more ideas of my own for each pick** (rule 7; built ones marked ✓, the rest are in IDEAS.md for later):
1 Stone Golem: ✓ the halves keep half the health each and walk on; ✓ a heavy single hit also splits it; little golems that merge back if they meet; a golem that splits three ways when titan-sized.
2 Bard: ✓ every 9 s the song becomes a war cry (bigger, faster); ✓ notes drifting off; a bard duel when two meet; a lullaby that slows enemies.
3 Plague Doctor: ✓ the cloud is acid, so acid troops are fed by it; ✓ in Tower it chokes towers (fire a third slower); a cure that cleans a cloud; a plague that spreads hold to hold.
4 Mimic Chest: ✓ the lid snaps with teeth when it bites; ✓ in Tower and Army it fights on after the bite; a golden mimic that drops gold; a mimic that eats a spell.
5 Ghost Knight: ✓ translucent while it walks through; ✓ once a battle only; a ghost army event at midnight; ghosts that can't be hit by arrows while phasing.
6 Battering Ram: ✓ gathers speed on a long run (Army); ✓ breaks walls and gates and pounds the base harder; a ram crew that repairs it; a flaming ram for fire tribes.
7 Traitor: ✓ the colour fades from the old army's to the new one's; ✓ Territory: three defectors march off to the attacker; a double agent who switches back; a traitor who steals the enemy's gold.
8 Bomb Rats: ✓ a pack of eight from one nest; ✓ rats never take land (Territory); a rat king that leads them; cheese bait that pulls rats off course.
9 Lightning Chain: ✓ storm troops are fed by it; ✓ ties broken by troop number, no dice; chains that jump further in rain; a chain that jumps to a tower and back.
10 Frost Nova: ✓ never hurts ice troops; ✓ titans freeze for half as long; frozen troops shatter on a big hit; a frost trail behind the nova.
11 Healing Rain: ✓ it falls over the most hurt towers (Tower) and the weakest hold's area (Territory); ✓ rain drawn under the troops; a rainbow when it ends; rain that also douses fires.
12 Smoke Bomb: ✓ a shot counter decides the misses (no dice); ✓ Territory: enemies can't even see the holds inside it; smoke that hides a flank attack; fire turning smoke black.
13 Shield Wall: ✓ shields across the path in Tower stop shots at the towers; ✓ Territory: the hold blocks every other arriving troop; shields that crack and glow as they're hit; a shield wall that walks forward.
14 Vampire Bite: ✓ drain particles from the victim to the killer; ✓ Tower: the base drinks what the towers deal; a vampire bat swarm; a blood moon making it stronger.
15 King of the Hill: ✓ match point when the score is reached early (the battle still runs its length); ✓ a ring that fills as they hold it; a hill that moves halfway through; a crown for the holder.
16 Tug of War: ✓ the losing side pulls harder (Territory grows 15% faster); ✓ a knot riding the rope; a rope snap at the end; both armies' chants.
17 Siege: ✓ a gate in the middle of the wall; ✓ the gate falling is a big moment (banner, shake, commentator); ladders over the wall; boiling oil from the walls.
18 Boss Rush: ✓ the boss is picked by era (no dice); ✓ Territory: three kingdoms ally against a Titan Empire for 30 s; a boss rage phase at half health; a second boss in overtime.
19 Last Stand: ✓ the last troop heals a third and runs 20% faster; ✓ Tower: the base below a fifth enrages every tower; a last stand speech card; allies' ghosts fighting beside it.
20 Weather: ✓ snow always on snowy maps and at Christmas; ✓ no weather during a blackout; puddles after rain; lightning flashes in storms.
21 Dusk to night: ✓ torches, banners and fire troops glow as it gets dark; ✓ Territory's holds light lamps; stars coming out; a full moon rising.
22 Slow-motion replay: ✓ half speed with a slow push in, film bars and a pulsing REPLAY tag; ✓ no extra length (it plays over the start of the outro); replay from another angle; a freeze frame on the killing blow.
23 MVP card: ✓ Army: the troop itself in a ring of its colour; ✓ Tower: the best tower and its title; Territory: the hold that launched the most captures; an MVP streak across videos; the MVP's line in the description.
25 Commentator: ✓ never twice the same line in a video; ✓ reacts 0.15 s after the moment, like a person; a second commentator for banter; lines in Rellz's own voice later.
26 Crowd: ✓ a seamless loop; ✓ bigger swells for titans, gates and capitals; boos when a traitor turns; a hush in the last seconds.
27 Map music: ✓ festive at Christmas; ✓ Territory's island themes too; a theme per holiday; the map's theme in the outro fanfare.

**In Army Clash** (`engine.js` `ARMY_PICKS`, `render.js`, `creative.js`):
- Troops: Stone Golem splits into two little golems (a 40% hit or below half health), the Bard's war song speeds nearby allies, the Plague Doctor throws flasks that leave acid clouds (slow and poison), the Mimic bites hard when it springs, the Ghost Knight walks through troops for 2 s once, the Traitor switches sides at half health, Bomb Rats come eight to a nest and blow up on contact, the Battering Ram goes for walls, gates, machines and giants. All have classes (`CLASS_OF`) and the people have `HUMAN` lines (upright). They join invented match-ups (`creative.js`, picks on only).
- Spells: the merchant's book gains Lightning Chain, Frost Nova, Healing Rain, Smoke Bomb, Shield Wall, Vampire Bite.
- Modes (`rules.picks.modes`, added to `rules.modes` only with picks on): Tug of War, Siege (a wall and gate across the field), Boss Rush (one giant boss and a small guard against a crowd). King of the Hill now also has a score (`hillTarget` 25 s); a score reached early is MATCH POINT and the win comes in the last 9 s (`winFrom`), so battles still run their length (the first version ended a test battle at 37 s; fixed). Last Stand: an army's last troop heals a third, rages and runs 20% faster, with a slow-motion spot.
- Looks: weather (rain, fog, snow; looks dice `seed ^ 0x5EA7E2`), dusk to night, the slow-motion replay (render.js keeps the last 0.8 s at half size and plays it at half speed over the start of the outro, REPLAY in the top film bar), the MVP card in the outro (the winner's best troop, its kills and damage). Checked: picks off = the pushed engine on the same seed; with picks on, drawing on and off give the same battle in classic, siege, boss, tug and hill; the test video is 72.1 s with the battle ending at 56.7 s.
## 2026-11-21 (Rellz, for all three games, asked in the Tower Clash chat): the cliffhanger ending

Rellz: "instead of fully ending and saying game over just end at the cliff hanger and say subscribe instead of game over or the end or whatever it says currently" (all three channels; long-form videos come later, once their format is worked out).

- New `cliffhanger.js` (the same file in Army Clash, Tower Clash and Territory Clash; `rules.cliffhanger`). A Short no longer shows who wins: just before the end (half a second of battle time before the final blow when it ends on a kill, 1.5 s before the bell when it ends on time; the finale already knows when) the picture freezes with a flash and a jolt, drains of colour and darkens while it slowly pushes in; WHO WINS?! (WHO SURVIVES?! in a three-way) slams in, SUBSCRIBE / TO SEE THE ENDING comes up under it, a red SUBSCRIBE button pulses until a hand taps it and it turns into SUBSCRIBED with a ringing bell. 3.4 s, then the video ends; the sound fades out over the last 0.9 s.
- The battle is then played on to its end without drawing, so the titles, description and `videos.jsonl` still know what happened (kept for the long-form videos); titles that would give the result away ("... Still Won", "FIRST Ever Win ...", "REVENGE", "... FELL", "Held the Line") are left out of a cliffhanger Short (`titles.js`, `f.cliff`).

## 2026-11-16 (Rellz's request, all three games): the same sound levels everywhere

Rellz: "make the sfx and music all same levels in all 3 tower army and territory clash the music should be a bit louder but not louder than sfx, tower clash did it quite nice".

- **`rules.music.levels`** (`{ "effects": -14, "music": -19 }`, the same in every game): the mixer in `music.js` (identical in all the games) measures each video's effects and music the way ears judge loudness (`loud()`: 0.4 s blocks, near-silence ignored) and brings them to these levels before ducking and limiting. The music sits 5 dB under the effects, a little louder than Tower Clash's balance was, never over them.
- Before, on the same test: Army Clash's effects were at -9.8 dB with its music 17 dB under them (hardly heard), Tower Clash's at -17 dB with its music 7.6 dB under. After: both -14 / -19, and the finished videos measure -13.1 (Army) and -13.5 LUFS (Tower), next to YouTube's own -14.
- `AUDIO_STATS=1` prints the levels while rendering. Battles unchanged. Already-posted videos don't change; the next scheduled post has it.

## 2026-11-16 (Rellz's request): no UI under the film bars

Rellz: "when it does the black cinematic bars there should be no ui in order to enhance the cinematic effect".

- **`rules.ui.cineClean`:** while the director's black film bars are in (the charge, kill cams, slow motion, close-ups), all overlay UI fades out: the scoreboard, troop names, health bars and status icons, tactic tags, floating words, banners, the story and roster cards, the shop and upgrade cards. It fades back as the bars leave.
- **Details of my own:** it all fades together as one layer (`uiLayer()` in `engine.js`), so nothing pops out piece by piece; the hidden UI keeps running underneath, so banners and cards come back exactly where they would be, never jumping; the charge's stand-off now opens on a clean screen too; and the winner screen and final-blow text at the end still show.
- Looks only; battles unchanged. Army Clash only. Already-posted videos don't change; the next scheduled post has it.

## 2026-11-16 (Rellz's request, both games): no test uploads, holiday specials

Rellz: "for army clash and tower clash don't do test uploads save usage on update and upload on schedule try to make matches balanced but even if one is overpowered it will make for an interesting short (try to make your own cool updates whenever you can to maintain the video evolution process for both channels and also remember to do specific videos for holidays like Christmas Easter etc etc".

- **No more test uploads** after updates: changes go out with the next scheduled post (CLAUDE.md, AUTOPILOT.md).
- **Balance** stays a goal, not a gate; lopsided battles are fine (AUTOPILOT.md).
- **Own updates:** the autopilot keeps adding its own cool updates to keep the videos evolving (AUTOPILOT.md).
- **Holiday specials (`holiday.js`, the same file in both games):** on New Year's Eve and Day, Valentine's, St Patrick's, April Fools, Easter (Good Friday to Easter Monday, worked out each year), Eid (expected UK dates to 2030), midsummer, Halloween, Bonfire Night and Christmas (24 to 26 December), the post's title becomes "🎄 Christmas Special: ...", the description opens with a holiday line, holiday tags are added and a map that suits it is used (snow at Christmas, the graveyard at Halloween...). `HOLIDAY=christmas` forces one for a test. The autopilot builds proper themed content the week before each one (Christmas first).
- Also fixed: the description still said "New battles every 2 hours"; it now says 4 a day.

## 2026-11-15/16 (Rellz's request): the charge

Rellz: "i also dont like how the charge is already shown then zoom out instantly ... make it like they arent fighting then a nice charge animation pops up with a voice saying charge like in a war and then they start running to eachother".

- **The stand-off (`rules.charge`, 2.6 s after the face-off):** both armies stand in their lines, breathing, under film bars, with READY… between them, while the camera eases in. The battle isn't stepped during it, so every battle plays out exactly as before; everything after is shifted by its length.
- **CHARGE!** slams in at 1.1 s with a flash, a shockwave, speed lines and each army's colour slashing across, then rushes at the camera as the troops set off. The old close-up that opened on a battle already running and then zoomed straight out is gone: the camera glides from the stand-off into the charge with no cut.
- **The voice:** a commander's war cry, his army shouting it back and a roar (`sfx/charge-1..3.wav`, one picked by the seed; made once by `sfx/make_charge.py` from Piper text-to-speech, deepened, roughened and layered into a crowd with a hall echo).
- **Four more of my own:** a war horn call while the lines hold; a drum roll that builds to the shout, then a big boom; the troops hop on the spot as their army roars; and the old CHARGE! word over the running battle is off, so it's never shown twice.
- Engine: `drawCharge()`, `must` (idle stance), `Director.fromCam()`; render.js: the stand-off frames and sounds. Army Clash only. Already-posted videos don't change.

## 2026-11-15 (midday, Rellz's request): readable banners on every team colour

Rellz, with a screenshot of a white banner with white words on it (a WHITE army's "SALTFANG CREW BUY SHIELD DOME!"): "fix unreadability in ui".

- **The fix:** a banner's words now pick their colour from the banner's own: dark words on a light banner (white, silver, yellow, gold, cyan, lime and the pale event banners such as Blood Moon or Sandworm), white words on the rest.
- **Four more of my own:** white banner words now always carry a dark outline, so they stay crisp on mid colours (green, orange, red) and over a flash; the ticker line under the scoreboard (the latest thing that happened, in the team's light colour) gets a soft dark outline so it can't fade into a bright moment; a new contrast probe measures every word drawn on every quarter-second of a battle against what's behind it; and it was run on white, silver, yellow, cyan and lime armies, in a three-army battle and on the snow and dunes maps: nothing below a readable contrast is left (before: 14 banners and lines in three battles).
- `lumOf()` in `engine.js` (how light a colour is). Looks only; battles unchanged. Army Clash only (asked in the Army Clash chat).
- Already-posted videos don't change; the next video has the fix.

## 2026-11-15 (later): the two champions now taunt each other in the intro

Rellz: "it should be animated ... a 3 seconds visualizer showing who vs who ... a little face off ... the two main opponents are facing off/taunting each other for 3 seconds, make it very high quality".

The electric face-off from this morning's entry was already in both games, so I built on it rather than replacing it (I had a second face-off of my own half built when that one landed; I dropped mine so the two games keep one shared intro).

- **The champions are alive now.** They were a picture drawn once and held still; each one is now drawn fresh every frame, bobbing and swaying on the spot.
- **They taunt each other.** After the lightning strikes, they take it in turns to lunge at the seam using their own real attack move — the samurai's sword goes up and thrusts, the trooper's rifle comes round — leaning in, their ring punching toward the other one, a bright ring of their army's colour snapping out and extra arcs crackling round whoever is going. Then both go at once, just before WHO WINS? lands.
- **Three seconds** instead of 2.4 (`rules.intro.seconds`), which is what Rellz asked for and what the three taunts need.
- The names and counts stay put while the rings move, so no text jitters.
- **Tested:** `node --check` on every changed file; a full short render at 1080p with stills of the charge, both single taunts and the double taunt; a 1v1v1 checked separately (three bands, two seams, all three champions taunting). The battle is never touched — the intro is drawn before the first simulation tick — so no battle, balance, map or layout test applied.
- **Tower Clash:** `faceoff.js` is the same file in both repos, so **this change needs copying across** (the one extra thing it needs is a live `portrait` function from its own render.js). This session still can't reach that repo; the daily autopilot has it as its first job.

## 2026-11-15 (Rellz's request, from the Tower Clash chat, for both games): electric face-off intro, better music

Rellz: "add the better intro which is like a face off animated with electricity and do the same for army clash for music intro and other stuff".
- **Electric face-off intro** (`faceoff.js`, shared with Tower Clash): replaces the still title card. Each army's hero sits in a big glossy ring on a band of its colour; the bands slam in from opposite sides, a lightning seam strikes between them (two seams in a 1v1v1) and VS slams onto it, arcs crackle round the rings and sparks fly off the seams (whoosh, thunder, zaps), then a white flash opens onto the battle. Looks and sound only.
- **Better music** (`music.js`, the same file in both repos): every video gets its own two-bar hook on a lead instrument (brass, flute, square lead or synth by style), eight bars on and four off; wide detuned pads that breathe with the kick; staccato strings or an arpeggio; claps and four-on-the-floor for modern and sci-fi; a hall reverb and a ping-pong echo; a reversed swell and a sub boom into the drop; and the same loudness whatever the style.
- Both channels now post at the same times, 10:00, 14:00, 18:00 and 22:00 London, 4 a day (Tower Clash moved to Army Clash's times; nothing changed here).

## 2026-11-15 (morning, Rellz's request): UI never jumps, in both games

Rellz, with a screen recording of the "PURPLE: LAST 10" banner hopping up: "i said all ui should be smooth, it should never glitch or teleport like that and i mean that for all ui even in tower clash ... no glitch or teleporting ui for both games!"

- **The jump he saw:** while the roster strips are up (4 to 8.6 s), banners sit lower so they don't cover the top strip; at 8.6 s they snapped back up 80 px in one frame. Now banners glide down as the strips arrive and glide back up as they leave (`rosterK()`, eased over 0.4 s), so a banner on screen at that moment just drifts.
- **Four more of my own:** the chapter pill at the bottom glides the same way instead of jumping; a banner that's replaced lifts away and fades in 0.3 s instead of vanishing in one frame; tactic tags that step clear of another tag, or are held inside the camera's view, glide there (`glide()`); troop names that have to make room (another name, a floating word) fade out and back in instead of blinking.
- **New helper `glide()`** in `engine.js`: any value on screen eases to a new target over a few frames (video clock only, never the battle). The same fix is in Tower Clash's copy.
- **Tested:** a frame-by-frame probe (every text's position on every frame of a full battle) before and after, plus stills around 8.6 s. Battles are unchanged (looks only).
- Already-posted videos don't change; the next video has the fix.
- **Follow-up, same morning:** `glide()` is now a damped spring, so a label that moves sets off gently instead of hopping its first few pixels; the camera's aim is eased in two stages, so a new shot starts moving from rest instead of jolting off at full speed (the camera only; battles unchanged, same result hash with and without drawing, layout check passed, the finale still centres the falling troop as before).
- **Crash fixed:** the ground-ring helper for little people (`ring()`, added 2026-11-14) shared its name with the shrinking-arena event's data (`this.ring`), so a video with that event would crash when drawing. The helper is now `gRing()`, in both games' engines.

## 2026-11-15 (evening, Clash Autopilot + Rellz's live requests): an intro card, notices that never stack, two cross-era line-ups, new titles

Rellz, during today's run: "can you finish all steps (in army clash) so that army clash is complete", "when a notification comes it should not stack on top of each other and that goes for both games", and "make an intro for both games, instead of the video starting right in the battle it should be a bit like the thumbnail and should be a few seconds giving context about whats happening or who vs who".

**Today's three ideas:** (date roll 2026-11-15 → kinds 4, 5 and 6) Three fresh colour pairs that have never met, picked for the biggest colour gaps left (green vs magenta, gold vs indigo, crimson vs mint), so the arena looks new without new art. Two cross-era line-ups a viewer won't have seen: Samurai vs Troopers (katanas against blasters) and Knights vs Robots (steel against steel). And titles that sell exactly that: "PAST vs FUTURE: Samurai vs Troopers ⏳" for armies from different times, "Down to the LAST Soldier 😱" when the winner has one troop left, and "🇬🇧 UK vs USA 🇺🇸: The RIVALRY ⚔️" for nation battles.

- **Intro card** (`rules.intro`, Rellz's ask): every video now opens with a 2.4 s title card in the thumbnail's layout (logo, mode ribbon, each army's troops, names and sizes, VS, WHO WINS?) over the blurred opening battlefield. It lands with a boom, eases in, then a white flash opens onto the battle with a whoosh. The battle itself is untouched and starts right after it; sound, music and the beat punches are shifted to match, and the replay loop now fades back into the intro card. Videos are about 2.4 s longer.
- **Notices never stack** (`rules.ui.noStack`, Rellz's ask): the merchant's shop card and the upgrade cards used the exact same spot and could land on top of each other (seen on a still: the shop's wares printed over "TOXIC ROUNDS"). Now they take turns, and every banner, chapter pill and card claims its own box each frame and slides clear of anything already there, easing so nothing jumps. Four more of my own in the same spirit: the same banner twice is said once; news never piles up (with two banners waiting, the newest replaces the last one waiting, so nothing turns up seconds late); nothing new pops up during the slow-motion final blow and anything still up fades out; banners fade out fast once the battle ends instead of covering the result.
- **New colour pairs:** GREEN/MAGENTA (colour gap 74), GOLD/INDIGO (59), CRIMSON/MINT (61), weight 1 each (all well above the 30 minimum).
- **New line-ups:** SAMURAI vs TROOPERS (pre-tuned: bottom ×0.632, top won 50% of test battles) and KNIGHTS vs ROBOTS (bottom ×1, top won 60%). Both go into the normal rotation and are tuned again on the spot before each video, as every 1v1 is.
- **New titles** (`titles.js`): the three above, each only used when it's true (different eras, one survivor, a nation battle).
- **Tested:** `node --check` on every changed file, `rules.json` parses. Battles play out identically with notices on or off (3 line-ups, same winner, same end time, same troop positions). A stacking test drew every 8th frame of 5 full battles: no two notices overlapped; with the shop card forced onto an upgrade card, the old code overlapped in 12 frames, the new code in none (stills checked). Intro checked on stills at 0, 1.7, 2.1 and 2.3 s, and one short test render (title came out "PAST vs FUTURE: Samurai vs Troopers ⏳"). Layout check: all four parts pass. Not run: map, movement and stuck tests (nothing there changed). Learn-from-views skipped: only 9 videos are a day old in the stats so far.
- **Health:** uploads healthy; the last scheduled slot (22:00) posted at 22:35.
- **Tower Clash: not changed.** This run still has no access to `pimprello/tower-clash` (no way to attach it from here), so the intro and the no-stacking fix are only in Army Clash today. **Rellz:** give the session access to that repo (connect it, or install the Claude GitHub App on it) and the next run, or a Tower Clash chat, can bring both in. `engine.js` changed here today, so Tower Clash's copy is now behind on these two features.
- **Daily autopilot:** stays once a day. Its prompt now carries Tower Clash's pending intro and no-stacking port, so the first run that can reach that repo does it and posts a test video.
- Already-posted videos don't change; the next video (and the one posted with this update) has all of it.

## 2026-11-15 (afternoon): one Clash Autopilot for both games, lighter daily process

Rellz: "heavily optimise both autopliots, remove anything redundant or unnecesary, i want towerclash and army clash to run but without taking up as much usage", then, after he deleted Tower Clash's own scheduled run and asked whether it was even needed: "rename it to Clash Autopilot, make it work for both tower clash and army clash... add 3 unique things each time to each game and only run it and do checks once a day so we dont use up credits."

- **No code or rule changed today** — this entry is about the *process*, not the videos. Nothing in `rules.json`, `engine.js` or `render.js` moved.
- **The scheduled task is now one "Clash Autopilot" run a day for both games**, instead of a separate full session per game: it attaches both repos, does one health check and one round of changes per game, and pushes to both `main`s in the same pass. That's the actual usage saving Rellz asked for — one session's worth of setup overhead instead of two.
- **`AUTOPILOT.md` rewritten to cost less to run every day, regardless of game count:**
  - Trimmed the daily reading list (3 changelog entries instead of 10, 20 upload rows instead of 100, `RULES.md` skimmed for the relevant section instead of read whole).
  - The big "already built" / "not built yet" idea catalog moved out to a new `IDEAS.md`, only opened when actually picking a new thing, so it's not re-read on a health-check-only or fix-only day.
  - Section 3B now asks for **three** unique new things a day instead of one (Rellz's ask), with one combined brief instead of three separate ones, and three consecutive "kinds" from the monthly list instead of one, so all twelve still cycle through roughly every 4 days.
  - Section 5 (testing) rewritten to be scoped: list what today's three things actually touch (engine, visuals, a map, balance, or none of those) and only run the tests that apply, instead of the full suite every day regardless. A pure data/weight change now costs a syntax check, not a battery of test battles it can't affect. The regression smoke test dropped from "two untouched line-ups" to one.
  - "Fix what looks wrong" (3C) now only fires when something actually looked wrong in the health check or in building B, instead of a routine still-render hunt every day.
  - "Learn from views" (3A) now skips itself if it already ran in the last 3 days with nothing crossing a threshold, instead of recomputing the same unchanged conclusion daily.
- **Tower Clash:** this session has no access to `pimprello/tower-clash` (no `add_repo` tool available here), so I couldn't open or update its `AUTOPILOT.md` today. The merged trigger's own prompt tells the next run to attach it and give it the same efficiency pass the first time it has access. **Rellz needs to grant GitHub access to that repo** (connect it the way Army Clash is connected, or install the Claude GitHub App on it) before the merged autopilot can actually touch it — until then the daily run will do Army Clash only and say so.
- **Parked, not lost:** four new nations (Ireland/Scotland, Nigeria/Ghana — today's planned "add one new thing" before the process work took priority) are stashed in this repo (`git stash list`), coded and passing `node --check` and the colour-gap check, but not yet checked on a still or committed. Pick this up on a future run.
- **Tested:** `node --check` on every changed `.md`/file path reference; no JS, `rules.json` or workflow changed, so no battle or layout tests applied (nothing in scope for them moved).
- **Rellz:** already-posted videos don't change — this only affects how the daily update itself runs. Three-line summary below.

## 2026-11-14 (quality pass)

Rellz: "make them hella good, make it way better", "don't stop anything, just add", "do everything without my permission". (Correction, 2026-11-15: the channel now posts 4 a day at 10:00, 14:00, 18:00 and 22:00 London time, as Rellz set it later that day; this entry said 12 because it was written before that change.) Nothing was switched off.

- **Quality-first rules for every daily run** (`AUTOPILOT.md`, new section 0): judge each day's work by whether a stranger would stop scrolling and watch to the end. It covers the first 3 seconds, clean readable fights, heavy hits, true titles and thumbnails, one small tested improvement a day, and not over-reading tiny samples. Added only; no existing rule changed.
- **Learned from views (first time it ran):** 49 videos a day old, median 12 views. "Protect the King" battles had a median of 20 views (5 videos) against 11 for classic (15 videos) and 9 for King of the Hill (7 videos). Following the playbook's limits (at most 25% per weight, nothing to zero, classic stays most common): `modes.shares.king` 1.5 → 1.875 (13.8% → 17.1% of videos) and `hill` 1.5 → 1.2 (13.8% → 10.9%). Classic stays the most common at 36.4%. The samples are small, so this is a light nudge that the next runs will re-check.
- **Stills checked, nothing broken:** a full battle's frames at 0.5 s, 2.5 s, 10 s and the thumbnail. The black strip across the bottom of the arena in the first second is the film bar (kept tall on purpose). The thumbnail and the opening story card read well at phone size.
- **Tested:** `rules.json` parses; the mode picker is a plain weighted roll, so only how often each mode comes up changes. Line-ups, maps and battles themselves are untouched.
- **Rellz:** already-posted videos don't change. Tower Clash could not be changed from this session: its repo (`pimprello/tower-clash`) isn't attached to the session, so add it under the session's repositories if you want me to work on it. The shared "Clash Studio" upload, schedule and stats code is built and tested but kept on the session's disk until a repo exists for it.

## 2026-11-15: logic fixes (things that didn't make sense on screen)

Rellz: "fix every single logical issue one example is acid shouldn't be displayed over a tree".

- Nothing on the ground covers a tree, a rock or a wall any more: acid, lava and frost pools, blood pools, bones, spell areas, event marks and fire all lie under the map's obstacles (`obsLayer`, drawn back on top of the ground effects). In Tower Clash the towers, pads and base are likewise drawn above them (`liveDecorTop`).
- No blood pool for a troop that was dissolved by acid, burned, struck by lightning or swallowed by a crack (they leave bones, ash, a scorch mark or nothing).
- Skeletons, bonelets, liches, death knights and the bone colossus fall apart into a pile of bones instead of a coloured mark.
- A burned little person leaves a charred body lying down, and one falling into a crack is a shrinking figure, not a disc.
- Flying little people (jetpacks, valkyries) hover above their shadow with their legs hanging instead of standing on the ground; a spider's web never pins a flying troop to the floor.
- Health bars, names, callouts, the champion's crown, hearts, steam and other head-top marks sit above a little person's head instead of across it.
- An ice block covers a frozen little person from head to feet.
- No extra round contact shadow under little people (they cast their own); the guardian's hexagon lies at their feet.
- Skeletons raised by the graveyard spell never stand inside a tree or a rock (pushed out of obstacles).
- Troop names are drawn after every troop, so no troop is drawn across another's name.
- Tribe tactic tags stay inside what the camera shows (a zoomed-in camera used to cut them in half), and floating words move above a tag instead of landing across it.
- A little person's shot leaves from its gun or bow at chest height instead of from its feet.
- Weapon glints sit at a little person's hands.
- Troop and titan names are kept inside what the camera shows (a zoomed-in camera used to cut "ANCIENT TITAN" in half), and a name steps aside for a moment while a floating word like "TRIPLE KILL" sits on it.
- Two tactic tags pushed to the same edge of the view no longer overlap: the later one steps clear.
- The thumbnail's big portrait is one of the army's own troops, matching the name under it (a tank over "ARMORED", a sniper over "SNIPERS"), instead of the titan or giant character every army now brings along.
- Mounted troops (lancers, horse archers, wolf and boar riders, death knights, elephants, griffins, mammoths) carry a little person sitting up astride the mount, holding its own weapon, instead of a round rider; the horse archer keeps its horse.

## 2026-11-14 (late): bones that stay, rings on the ground, coins that fly in nicely

Rellz: "make every human become bones when they die and some other troops that makes sense also let the bones last longer ... also fix how the coins get given to the bottom it doesn't look nice when it comes from down under like that".

- **Everyone leaves bones** (`rules.ui.remains`): every little person and every flesh-and-blood creature (beasts, riders, trolls, goblins, demons...) is left as a skeleton that collapses where it fell; machines, spirits, stone and titans aren't.
- **The bones last**: they lie on a layer of their own that fades over about two minutes, far slower than the blood.
- **Coins**: each coin now starts on the battlefield where you can see it (never from off screen or below the panel), pops up with a glint, spins over in a high arc and drops into its tribe's gold with a short trail.
- Four more of my own: a torn scrap of the team's colour under each pile of bones, so you can tell whose they were; every ring round a little person (rage, slows, shields, champions...) now lies on the ground at its feet instead of circling it; coins shrink as they land; the coin's arc always rises above both ends, so it never dips under the panel.
- Looks only.

## 2026-11-14 (night): 4 a day and each one auditioned, music, beat punches, a seamless loop, little people, and the last circles off the troops

- **4 a day, each one as good as it can be** (Rellz: "make army clash upload 4 a day but make them hella good make it way better because its only four"): posts at 10:00, 14:00, 18:00 and 22:00 London time (`rules.schedule`). Every battle is now **auditioned** (`rules.quality.audition`): the line-up is fought 10 times headless with different battle dice, each run scored for drama (a real final blow near the end, a narrow win, the lead changing hands, a comeback, titans falling, spells), and only the best one is filmed. Encoded sharper too (`rules.quality`: CRF 17, a slower preset, a higher bitrate cap).

Rellz: "add background music to both army and tower clash and 5 more cool things you think will increase view retention", and again: "sometimes when there is a circle spell thing, troops are rendered under that please fix that".

- **Music** (`rules.music`, `music.js`, the same file in Tower Clash): an original soundtrack for every video, written from the seed in the era's style, ducking under the effects. Five more things for retention, all in both games:
  1. **the drop**: the full drums crash in on the first downbeat after the first kill;
  2. **the final blow**: a heartbeat in the last seconds, a riser, a beat of silence, then a huge hit;
  3. **a victory fanfare** in a major key over the outro;
  4. **beat punches**: in the last six seconds of the fight the camera punches in a little on every beat;
  5. **a seamless loop**: the outro's last 0.4 s fades into the first frame and the music resolves onto its opening chord, so YouTube's replay flows straight on (a rewatch).
- **Nothing round is drawn over the troops any more**: the event tornado's swirl and shadow, the earthquake's cracks and the airstrike's warning line and targets are now on the ground under the troops (like the spell circles since the 10th), a planted shield's bubble lies on the ground, and smoke puffs stay small (at most 18 px) so they never cover a fighter.
- **Little people instead of circles and triangles** (`rules.ui.humans`, Rellz: "replace all circle guys with the human looking guys ... make them all human like"): every person-shaped troop (over a hundred of them) is now a little person standing up with feet that step, a body in its team's colour, its own weapon in its hands (swung, thrust, drawn or fired at its target), a face looking where it goes and its own headgear. Four more touches of my own: the back of the head shows when a troop walks away; tier auras lie on the ground at its feet instead of ringing it; a spider's web pins a troop on the ground instead of covering it; and skin tones vary from troop to troop (orcs, goblins, zombies, skeletons and the undead have their own).
- Looks and sound only: no battle plays out differently.

## 2026-11-14 (thumbnail fit)
- Thumbnail text and pictures moved inside the part YouTube's Shorts shelf shows (about y 200 to 1720): the ARMY CLASH logo and WHO WINS? were being cut off. Rellz asked for this from the Tower Clash chat.

## 2026-11-10 (early morning): blood first, the little ones die first in a crowd, spell circles under the troops

Rellz: "when theres a lot of people fighting prioritise killing the little ones and the particles might be too much to prioritise the blood splatter instead of too much gun shot concentrated and particles. focus on the blood and its splatter", then "sometimes when there is a circle spell thing, troops are rendered under that please fix that".

- **The little ones go first in a crowd** (`rules.expendable.crowd`): a troop with 7 or more others within 100 px is in a crowd. Fighters go for the small troops in a crowd first, the most wounded of them before the rest; small troops packed in a crowd take 35% more damage (crushed in the press). Of Claude's own: a titan's, giant's or big troop's blow on a small troop in a crowd cuts through up to two more small troops next to it (half damage, a wide white arc), and in the last 15 s the targeting goes back to normal so the big ones are fought too and the battle still ends with a final blow.
- **Blood first, fewer gunfire particles** (`rules.ui.blood`, looks only): every hit throws a jet of blood the way the blow travelled and a fine mist, and a moment later a splatter lands on the ground behind the troop (a splat stretched the way it flew, smaller drops further out, a streak or two). It stays on the ground longer than the old marks. Gunfire makes much less: sparks only off metal and armour, one puff of musket smoke instead of three, fewer chips off walls, fewer laser and explosion sparks, and on a busy screen sparks and puffs thin out but blood never does. Of Claude's own:
  - a killing blow throws a last, bigger spurt and a **pool spreads out** under the fallen troop, wet and shining; a titan's fall splashes all the way round;
  - **whoever struck a troop down up close is spattered** with its blood for a few seconds, so you can see who did the killing;
  - **badly hurt troops are smeared with their own blood and leave a trail of drops** as they move;
  - **each creature bleeds its own colour**: oil for machines (which still spark), dust and chips for skeletons and stone, sap for treants, green ichor for acid creatures and spiders, glowing magma for fire creatures, meltwater for ice giants, violet for the Storm Colossus; rain washes the blood away faster.
- **Spell circles under the troops:** the shield dome's bubble and hexagons, the acid flask's target ring, the tornado's shadow, the war cry and heal rings were drawn over the troops, so troops looked like they were under them. They're now on the ground under the troops; only the dome's rim, the falling flask and the tornado funnel go over them. Also fixed the same way: the meteor warning circles, the Glacier Behemoth's frost cone and the thunderclap's and eruption's flashes. The heal light now stops at each troop's head, and the tornado funnel is see-through so you can see the troops spinning inside it.
- **Tested:** with these rules off, old battles and the battles posted so far play out exactly as before (same end, winner, survivors); blood on or off doesn't change a battle; stills of melee on dark and light maps, the dome and the tornado. Over 84 test battles with the crowd rule the battles end at about the same time as before (median 56 s); about one in seven runs to the time limit instead of one in ten (they still end with a winner on the clock).
- **Rellz:** already-posted videos don't change; the next videos have all of this.

## 2026-11-10 (autopilot)

- **Health:** uploads are fine. Every even-hour slot posted: 22:00 (22:45 UTC), midnight (01:18) and 02:00 (03:03); GitHub's timer ran about an hour late, which the 110-minute window covers. The spare runs in between skipped as they should. The manual run for last night's spell-book update was still making its video when I checked (started 03:33 UTC). No line-ups are waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`. The key now works (see the entry below), so the stats should start coming in on the next stats run; once 30+ videos are a day old the autopilot will start shifting weights.
- **New clickbait teasers** (today's new thing; the clickbait slots had nothing to say about most of the new systems). Each one only shows when it really happened in that battle:
  - world events: `The Simulation GLITCHED 👾`, `Then the WORLD Flipped 🙃`, `Left Became RIGHT Mid-Battle 🪞`, `Then the Lights Went OUT 🌑`, `TIME Stopped Mid-Battle ⏸️`, `A BLOOD MOON Rose 🩸`, `Then They Grew HUGE 😳`, `The Battle Turned Into a RAVE 🪩`;
  - the rest of the merchant's spell book, when the winners bought it: `They Went FULL RAGE 😡`, `One Spell HEALED Their Whole Army ✨`, `They Fought Under a SHIELD DOME 🛡️`, `They Threw an ACID FLASK 🧪` (when it melted fewer than 4; the bone title covers the rest);
  - `The Grass Caught FIRE 🔥` (spreading fire), `The FIRE / ACID / FROST Made Them STRONGER` or `LIGHTNING Made Them STRONGER ⚡` (the winners were fed by their element at least 3 times), and `The TITANS Went Head to Head 😱` (two or more titan clashes).
  - The battle now counts element feeding and titan clashes for the titles; that's bookkeeping only (the same six battles played out identically before and after).
- **Fix: upside-down words during "THE WORLD FLIPS".** When the battlefield turns over, the tribe tags (FOCUS FIRE!...) and troop titles (GIANT SLAYER...) were drawn upside down and mirrored, while the floating callouts stayed upright, which looked broken. Now every word on the battlefield stays upright where it is while the field turns under it (a tag's emblem stays on the correct side of its words).
- **Tested:** 6 full battles (three line-ups, a creative and a nations battle, maps with walls) with the director, old code against new: same end time, winner and survivors in every one; every battle ended in the outro with a winner. Clickbait titles come out right (for example `They Went FULL RAGE 😡` in a battle where the winners bought rage). Stills at 10 s and 25 s of a fantasy battle and a creative nations battle, and before/after stills of the world flip; one battle drawn frame by frame from start to end through the flip (no errors, same result as without drawing). No overlays moved, so the layout check wasn't needed. No preview videos.
- **Rellz:** nothing to do. Already-posted videos don't change; the new teasers show up in the next clickbait slots whose battles earn them.

## 2026-11-10 (night): the merchant's spell book, more titans and giants, expendable small troops, bones and ash, readable fights

Rellz: "add different spells with the market lady like heal, rage, skeleton graveyard thing that spawns skeletons from the ground, acid which melts everyone in circle into bones instantly except titans - who just take a lot of damage. i want more titans in the match and giant characters ... the smaller characters are more expendable like those triangles should have barely any health and knights get hurt. i want more realistic effects so acid makes your bones show ... when those creatures spit acid or lava make it a bit more realistic ... it stays too long make the animation smoother and faster ... too many particles or people at one place ... i want people to know exactly who did what attack ... beautiful fight sequences", plus four ideas of Claude's own for each of his. On from the next video; a video with it was posted straight away. Already-posted videos don't change.

- **The merchant's spell book** (`rules.spells`): his card shows four wares a visit, from eight new spells (a different set every battle and visit). Rellz's four: **HEAL** (every troop of the army gets 45% of its health back under shafts of light), **RAGE** (a war cry: 50% harder hits and 35% faster for 6 s, glowing red), **SKELETON GRAVEYARD** (the ground cracks, headstones push up and ten skeletons claw out of the ground) and **ACID FLASK** (a flask falls on the thickest knot of enemies and everyone in the splash melts to the bone on the spot; titans lose 42% of their health and show their bones). Claude's four: **GIANT GROWTH** (the army's three strongest troops grow to giants), **SHIELD DOME** (a glassy hexagon dome: 70% less damage for 5 s), **TORNADO** (tears through the enemy for 4 s, flinging small troops) and **EARTHQUAKE** (the ground splits across the enemy: small troops fall in, big ones are stunned). Each army buys what suits it (hurt: heal; losing: skeletons or a dome; enemies packed: acid, tornado or quake), and the camera goes to every spell. In 12 test battles all eight were bought.
- **More titans and giant characters:** 3 or 4 titans an army (was 2 or 3) and 1 or 2 giant characters (Troll, Ogre, Yeti, War Rhino, Juggernaut, Treant, Demon, and the new Minotaur and Goliath). New of Claude's own: the **Siege Golem** (hurls boulders on high arcs at enemies far away), the **Spider Queen** (hatches spiderlings and webs enemies to a crawl), the **Minotaur** (a bull-headed brute who charges with a double axe) and **Goliath** (a giant in plate whose greatsword spins through a crowd).
- **Expendable small troops** (`rules.expendable`): the cheapest troops have 40% of their health, the middle ones 75%, and armoured ones like knights take 25% more damage. Titans and giants keep theirs. So the big ones decide the fight while the small ones fall in droves.
- **Realistic remains** (`rules.ui.remains`): acid eats a raw patch with the ribs showing; killed by acid, a troop bubbles away to a skeleton that falls apart into a pile of bones that stays on the ground; burnt to death it chars black with embers and crumbles to ash; struck by lightning its skeleton flashes through it, x-ray style; swallowed by the earthquake it drops into the crack.
- **Spit and lava, faster and more real:** the Acid Leviathan's spit flies faster on a lower arc as a spurt of acid with drops strung out behind; the Magma Colossus's eruption throws blobs of lava and rock on real arcs; pools splash out fast and shrink away as they soak in, after about 3 s instead of 5, and bubble faster.
- **Readable fights** (`rules.ui.clean`): every shot is tied to its shooter by a fading streak in the shooter's team colour; the camera frames where the troops are (up to 1.35x) instead of the whole empty field; troop names and floating words never pile on top of each other; health bars only on titans and big troops; smoke and frost mist stay thin; fewer new particles when the screen is busy; no giant damage numbers on instant kills; and two titans trading blows get the camera ("TITAN CLASH!").
- **Endings:** with small troops falling fast the pacing used to hold a beaten army's last troops back; now, over the last 9 s, while one army is at least twice the other, the fighting speeds back up and the last five or six are hunted down. Over 42 test battles 4 ran out of time (6 the day before), and battles end at 56 s on average.
- New true titles when they happen: "8 Troops MELTED to the BONE 🦴", "They Bought a TORNADO 🌪️", "The GROUND Split Open 💥", "Skeletons Clawed Out of the GROUND 💀", "They Grew GIANTS Mid-Battle 😳".
- **Tested:** with the new rules off, old battles play out exactly as before; with them on, drawing never changes a battle; stills of every spell (camera on it), the new troops for both teams, acid melts and bone piles; the layout check passed for all 175 battles with the spell book on the merchant's card. CLAUDE.md now says to post a video after every update Rellz asks for, and to add four ideas of Claude's own to each of his.

## 2026-11-09 (evening): titans in every army, the graveyard spell, element-loving troops, a centred final blow

Rellz: "the ending doesn't zoom in well enough, it should make the person getting killed always mostly near the centre", "make the map kind of infinite so there won't be the weird borders", "prevent ... things leaving the screen like crazy", "some lava troops get stronger in lava instead of losing health ... if ur an acid troop ur stronger in acid", "add more titans in each match like 3 or 2, and if a titan dies their people can buy the grave yard spell which opens a hole and brings the titan back to life, also add a few more different titans now and other types of big creatures". On from the next video. Already-posted videos don't change.

- **The final blow, centred:** the finale camera now keeps the troop about to fall in the middle of the picture (the killer only pulls the framing a little, where it used to be a 62/38 split), follows it faster and zooms closer (about 3x, a little less for big troops). It used to stop at the arena's edge, so a kill near the edge ended up at the side of the screen; now it goes past the edge. Measured over 16 battles: the falling troop was on average 290 px from the middle of the screen, now 20 px (most within a few pixels; the worst case went from 640 px to about 90).
- **No borders when zoomed in:** past the arena's edge the floor simply carries on, mirrored with its stains and decorations, the grid lines kept evenly spaced, and tints like night or a sandstorm cover it too, so a close-up at the edge shows no border at all (the first try showed a dark void with a rim; Rellz: "this looks horrible"). Only the part in view is copied, so those frames take no longer to draw than others.
- **Nothing flies off the battlefield:** sparks, shrapnel, streaks and other particles are clipped to the battlefield and kept under the film bars (with the camera wide they used to fly out over the frame and onto the side of the screen), and particles that fly well away are dropped.
- **Two or three titans in every army** (`rules.titans`): counting any it already had, from the ground titans (Giant, Golem, Bone Colossus, Cyclops, War Elephant, War Mammoth, Hydra, and less often the Ancient Titan, Living Fortress and Star Eater) and five new big creatures, never the same one twice in an army (their own dice). They're paid for partly by small troops at the back and have 75% of their usual health, so battles still end with a final blow; the per-video tuning balances the armies with them in. In the last seconds, the last two or three troops of an army are now hunted down faster when titans are on (the titans' big health made more battles run out of time).
- **The graveyard spell:** when a titan falls, its army's tribes pay 22 gold (30% off when behind) if they have it: the ground cracks, a hole opens with a headstone and a glow rising out of it, the camera goes there, "THUNDER PLATOON BUY THE GRAVEYARD SPELL!", and the titan climbs out with 70% health, throwing back enemies standing on the grave ("RISEN FROM THE GRAVE!"). Once per army a battle, not in the last 9 seconds. A new true title when the winners did it: `Their Ironhorn Rose From the GRAVE 🪦`.
- **Five new big creatures** (class Titan; flat cartoon, black outlines, team colours, and they get the shine): **Magma Colossus** (cooling rock with lava in its cracks; slams the ground open into pools of lava), **Glacier Behemoth** (a hulk of ice with crystals on its back; freezing breath that freezes and slows, and ices the ground over), **Storm Colossus** (slate armour, a glowing core, storm clouds circling its head; a thunderclap calls lightning on the four nearest enemies), **Acid Leviathan** (a great serpent; spits globs of acid that leave pools of acid) and **Ironhorn** (a colossal horned beast; charges straight through a line, throwing troops aside).
- **Element-loving troops** (`rules.affinity`): a troop of an element (fire, ice, storm or acid, its own or its tribe's from weapon tier 4) is fed by it instead of hurt: lava (the World Furnace's rivers, rising lava, lava pools), burning, fireballs and meteors feed fire troops; acid pools, poison and plague clouds feed acid troops; ice, frost and freezing feed ice troops; lightning feeds storm troops. Fed, it heals by what it would have lost and for 3 seconds hits 30% harder and moves 15% faster, glowing in its element's colour with an arrow over its head ("LAVA POWER!", "ACID POWER!").
- **Tested:** with both rules off, old battles play out exactly as before (same end, winner and positions), and drawing never changes a battle with them on; 42 battles with and without the new rules (same line-ups, maps and seeds): battles still end at about 56 s on average (55.8 before), 6 of 42 ran out of time (5 before; 10 before the faster hunt-down was added), and a titan rose from the grave 1.4 times a battle; a real render (1080p, seed 123) made a 64 s video with the final blow on a Cyclops dead centre, and its description already names the new creatures ("Watch for: the Glacier Behemoth (freezing breath), the Acid Leviathan (spits acid pools)"); stills of the finale at the edge (before and after), the mirrored floor, the five creatures for both teams, lava, acid and ice pools, the graveyard opening and the titan rising, and fed troops; 4K draw time checked; layout check passed for all 175 battles with titans in the roster cards. No preview videos.

## 2026-11-10: a related video in every description, no repeated titles

Rellz: "always add related videos", and asked whether tags and titles are optimised for views. On from the next video. Already-posted videos don't change.

- **Related video:** every description now has a link to another Short as its second line, right under the match-up: `▶ Their last battle: <title> <link>` when a recent video (one of the last 36) had a tribe or army that's in this battle, otherwise `▶ Watch next: ...`. Once view stats exist, it picks the most-viewed of those. YouTube's own "related video" button on a Short can't be set by the upload API (only by hand in YouTube Studio or the app), so the description link is what can be done automatically.
- **No repeated titles:** `The Weapons Came ALIVE 🗡️` went out twice in a row (and `LIGHTNING Struck the Battlefield ⚡` twice in a day). A title used in the last 12 videos is now skipped when there's another true one; a clickbait slot with nothing new falls back to a general teaser (`Wait for the ENDING... 😳`).
- **The YouTube key works:** a read-only list run of the "Delete low-view videos" workflow read every video's views with the new `YT_API_KEY` (nothing was deleted). The stats step will run with it on the next slot about 20 hours after its last try.
- Tested: short real renders of a list, a clickbait and a creative video (the related line shows and links real videos); the title picker with recent titles.

## 2026-11-09 (autopilot)

- **Health:** uploads are fine. Every slot since the switch to every 2 hours has posted: 22:00 (22:23 UTC), midnight (00:08, the manual run), 02:00 (02:22). The spare runs in between correctly skipped. Making a 4K video took about 25 minutes (02:10 to 02:35), well inside the 100-minute limit and under the 40 minutes where the playbook says to slow things down. No line-ups are waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`. The stats step is still refused because no `YT_API_KEY` secret reaches the run.
- **New hazard: the Sandworm** (today's new thing). The ground bulges and cracks inside a red warning ring for about a second, then a giant segmented worm bursts out mouth first (a round mouth ringed with teeth), arcs over the battle with its shadow on the ground, and dives back in 230 px away. Anyone on the ground at either hole gets hurt and thrown aside (flying troops are safe). There's one worm per army, the same distance behind the front line on each side, so it hits both sides the same; in three-way battles there's one per army, turned the same way round the centre. It joins the list of "big moments" a battle can get (`rules.events`), but not in pirate battles (they have the kraken) or on the ice, sky-temple and moon maps. New true titles: `A SANDWORM Burst Out 🪱`, and `The SANDWORM Took 5 of Them 🪱` when it kills at least 4.
  - **Fair to both sides:** the same army on both sides, 30 battles with and 30 without the sandworm: the top army won 43% without it and 57% with it (Vikings mirror); a second mirror (Snipers, 24 each): 58% without, 50% with. Both swings are within what chance alone gives at this size and go opposite ways. It kills about 0.2 to 1 troop a battle on average and hurts and throws many more; the knock-backs are the main show.
- **Fix: "⚔️ WARRIORS vs Warriors".** That title went out twice in two days for the line-up with the same army on both sides, and it says nothing. When both sides are the same army, the title now tells them apart by their team colours: `⚔️ White WARRIORS vs Purple Warriors` or `40 White Warriors vs 38 Purple Warriors ⚔️`.
- **Tested:** with the sandworm left out, old battles play out exactly the same (same winner, end time and events); 7 full battles with the director and the sandworm forced on (1v1, two three-way, a creative match-up; beach, open, furnace, swamp, trenches and neon maps): every one ended with a winner and the outro, no broken positions; 108 test battles for the fairness check above; stills at 1x and at 4K of the warning ring, the burst, the arc and the dive (1v1 and three-way); titles checked for the same-army line-up and the sandworm teasers; a short real render (title, description and tags fine). No overlays changed, so the layout check wasn't needed. No preview videos.
- **Playbook:** `AUTOPILOT.md` said the channel posts twice a day and called a gap of over an hour broken; it now says every 2 hours and counts a missed slot as broken. It also says videos run about 62 to 70 s with the slow-motion finale (it said never past 64 s, which the finale has made untrue since 7 November; RULES.md already said 62 to 70), notes test battles now take about 10 s each here, and says to reset an old local copy to GitHub's `main` before starting. The sandworm is crossed off the ideas list.
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Already-posted videos don't change; the sandworm shows up from the next videos whose dice land on it.

## 2026-11-09 (night): 4K, no lag, labels that stay put

Rellz: "remove all lag, fix all visual errors, make it 4k and 144hz", and "when it does the little text that says stuff like regrouping ... it disappears then reappears ... it should either stay in the same place then fade out or glide with the character". On from the next video. Already-posted videos don't change.

- **4K** (`rules.video.scale` 2): videos are drawn natively at 2160×3840, not stretched up from 1080p: troops, effects, text, the ground, the stains, the background and the shine layers are all drawn at twice the size, so lines and text stay crisp. Even viewers at 1080p benefit, because YouTube encodes 4K uploads at higher quality. Encoded as H.264 High at a constant 60 fps (about 13 Mbps). A video now takes about 20 to 30 minutes to make on GitHub instead of 8, so the job's time limit went from 40 to 100 minutes (slots are 2 hours apart). The thumbnail stays 1080×1920.
- **Not 144 fps:** YouTube plays at most 60 fps and converts anything higher down on upload, so a 144 fps file would look the same and take 2.4 times as long to make. Videos stay at 60 fps, made as smooth as possible:
- **No more lag** (`rules.video.smooth`): the battle moves in fixed 1/120 s steps, so in slow motion one step can last several frames. Troops' positions were already drawn in between steps, but their turning and everything timed by the battle clock (attacks, glows, effects) stepped, which made slow motion judder (about 220 frames a video). Now those are drawn in between steps too. The camera shake wobbles smoothly instead of jumping to a new random spot every frame. Heavy blows ease into a quick slow-motion dip instead of freezing for three frames, the big-unit hit-stop is softer, and the final blow's freeze is shorter and softer, so nothing looks like the video has hung. Battles play out exactly the same (tested).
- **Labels that stay put:** the tribe tags (REGROUP!, SHIELD WALL!, CHARGE!...) followed the tribe's centre, which is only worked out every 1.5 s, so a tag jumped to a new spot mid-way (it looked like it vanished and reappeared), and a new tag could cut an old one off. Now a tag stays where it was called, drifts up a little and fades out there; its spot is settled once, so it never hops to make room; and a tag still showing is never cut short. The small labels over troops (DODGE, PARRY...) already stayed in place.
- **Visual fixes:** the colour split, radial blur and flashes no longer smear the floating labels (they're applied before the labels are drawn); the glitch and 3D-film effects' offsets scale with 4K; the rim light is only worked out where troops are, and its bands never overlap.

## 2026-11-08 (midnight): a Short every 2 hours

Rellz: "can you make it upload one now and make it upload every 2 hours a day so 00:00 02:00 04:00".
- One posted straight away (a manual run), the first video with the shine.
- `rules.schedule.hours` is now every even hour, London time: 12 a day. GitHub's timer is often 30 to 60 minutes late, so the workflow now wakes every 15 minutes all day and `slot.js` lets the first run after a slot starts post, up to 110 minutes late (`windowMinutes`), instead of only inside the slot's own hour. That way a late timer no longer skips a slot.
- **Thumbnail timing fixed:** the first video with the new thumbnail code (posted at midnight) showed that the uploader can't tell when YouTube has finished processing (the public thumbnail picture exists straight away), so the second set came only 2 minutes after the upload, likely still during processing. It now sets the thumbnail again at about 4, 8 and 12 minutes after the upload (50 API units each).
- The description's line now says "New battles every 2 hours". YouTube allows 100 API uploads a day per project; the channel posted about 95 a day in late October without hitting a limit, so 12 is well inside it.

## 2026-11-08 (evening): every troop shines, damage you can see, cinematic hits

Rellz: "Make literally every character have that shiny texture ... even the dragon ... the titans", with damage that depends on the element, far more particles, and hit-stops, camera kicks, colour fringing and radial blur. On from the next video. Already-posted videos don't change.

- **Gloss on every troop** (`rules.ui.shine`): the troops are drawn on a layer of their own, so the finish follows every shape exactly, from triangles and slimes to titans and dragons: a soft highlight and a hot spot towards the light, a rim of light just inside the outline on the lit side (the light swings slowly, so it slides round them), a band of light sweeping across a troop as it moves, and the odd sparkle.
- **Damage that stays and depends on what hit it:** dents, bruises, glowing cracks and drips (oil from machines); fire chars black with a red-hot glow, flames and black smoke, and burning troops reflect the flames; acid dulls the shine, pits, sizzles and drips, and corrodes the ground; ice frosts and gleams, grows crystals, spikes from the ground when frozen solid, and a troop that dies frozen shatters; lightning leaves scorch lines, left-over sparks and a spasm; void and poison flake, glitch and bubble; a laser flashes the troop see-through; rain soaks everyone.
- **More of everything on screen:** sprays thrown the way the blow travelled, sparks, shrapnel, shards and drops (up to 2,600 particles instead of 700); explosions with a black smoke core and a shockwave ring; meteors with a darkening sky and a mushroom cloud; lightning bolts with branches and one white frame; slams with fault lines and shards; black holes with a spinning accretion disk and debris lifting off; poison clouds that bubble and draw health out of the troops; lava geysers; sound-wave rings on heavy shoves; much denser tornadoes, earthquakes, blizzards and sandstorms (with a dusty grade).
- **The camera feels it:** directional jolts on heavy blows, a red and cyan colour split for an instant, radial blur on big explosions, vignette pulses, and a three-frame hit-stop on the heaviest blows (at most one every 1.2 s).
- Looks only: battles play out the same with it on or off and with or without drawing (tested), with it off every frame is exactly as before (tested), and it adds about 10% to the time a video takes to draw. Dials in `RULES.md`.
- **Thumbnails that stick** (Rellz: "they generate it but when i check my uploads it doesnt actually have the thumbnail on"): YouTube accepted each thumbnail ("Thumbnail set.") but the uploads still showed a frame from the video. `upload.js` set it about 5 seconds after the upload, while YouTube was still processing the video, and a thumbnail set then can be replaced when processing finishes. It now sets it right away, waits for processing (up to about 9 minutes, checking every 20 s), then sets it twice more. One thing no code can change: custom thumbnails on Shorts are YouTube's newest feature (rolling out since July 2026, Partner Program channels first), and if the channel doesn't have it yet YouTube accepts the thumbnail and ignores it. Where it works, a Short's thumbnail shows on the channel page, the home page and in search, never in the swipe feed. Already-posted videos keep the frame YouTube picked.
- **Everything shines, not only the troops on the field:** the troops on the roster cards, the strips and the thumbnail, the merchant's mule and wagon and the camps, the stampede's animals, the kraken's tentacles, and troops in the moment they fall.
- **A few more from the effects list:** the kraken's holes surge with water, foam rings and spray, and soak everyone near a tentacle (wet troops gleam and drip); a black hole opening bends space inwards with a jolt; troops being healed stand a little taller; in a sandstorm troops lean into the wind.
- The layout check now draws every battle with the animation and the shine on, the way the videos do: it passes for all 175 battles (so the shine also ran without an error in every line-up and mode).
- The other 8 new line-ups are now pre-tuned too (all 14 have a `combatBalance`). README: the schedule line said 98 a day; it's 4.

## 2026-11-08 (afternoon): the rest of the brief: market 2.0, animation, impact effects, descriptions, pre-tuned line-ups

Rellz: "finish the other updates". What was still open from the big brief is now in. On from the next video. Already-posted videos don't change.

- **Market 2.0** (`rules.tribes.market2`): when the merchant arrives, a card shows his wares and prices. Besides evolution cores he now sells battle spells in the tribe's element (Firestorm, Frost Nova, Chain Lightning, Plague Cloud, Holy Light), barrages (catapult boulders, a missile strike or an orbital strike along the enemy line) and summons (a skeleton army, drone swarm, robot squad, shadow clan or ghost crew). Armies that are losing badly buy reinforcements, ones facing a packed enemy buy a barrage, otherwise an evolution and then a spell; a second buy when there's gold to spare. Each purchase gets a banner and the camera. In 8 test battles: about 2.3 evolutions, 1.3 summons, 0.8 spells and a few barrages per battle.
- **Animation for every troop** (`rules.ui.anim`): a stretch on every strike, a squash on every hit, a bounce in the step, breathing when standing, a sway when walking, a shrink-and-fade with a white ring when a troop falls. Looks only.
- **Impact effects:** a star and a ring on heavy hits, speed lines behind anything moving very fast (charges, dives, blinks, troops thrown back).
- **Descriptions and tags:** a "Watch for:" line naming the battle's three standout troops and what they do, "new battles four times a day", `#armyclash`, and tags for the classes and standout troops (kept under YouTube's 500-character limit).
- **Pre-tuned line-ups:** the first 6 of the 14 new line-ups got their starting sizes from test battles (`combatBalance` in `rules.json`), so their first videos start close to even (the others are still tuned on the spot, as every line-up is); `TUNE_ONLY=1 MATCHUP=<n> MODE=none node render.js` does this for any line-up.
- Vengeance marks now show only on the avenger whose vengeance is being shown, so the field stays readable.
- Tested: old seeds unchanged with the new options off; drawing every frame never changes a battle; the slow-motion finale lands on the same blow (6 battles); stills of the shop card, a market evolution and the animation layer; the layout check (175 battles).

## 2026-11-08: classes, a new roster, gravity, vengeance and pathfinding

Rellz asked for an overhaul with "quality over quantity, visual polish, strategic depth, and smarter movement", plus two kinds of upgrade, smooth little labels and "personal vengeance instead of all going to the nearest person". On from the next video. Already-posted videos don't change.

- **Pathfinding for every troop** (`rules.nav`): a navigation grid with flow fields round walls, engagement rings (fighters spread round their target instead of queueing behind each other, and pick another enemy when there's no room), avoidance (teammates in the way are steered round; packed in on both sides, a troop waits in the second rank instead of shoving), and unsticking. Stuck test (8 battles, troops trying to reach an enemy): stuck 21% of the time before, about 11% now; on maps full of walls 21% before, 9% now; stuck right behind a teammate 18% before, 8% now; stuck against a wall 2.8% before, 0.7% now.
- **Minds and vengeance** (`rules.minds`): every troop has a personality (brave, vengeful, protector, hunter, glory-seeker, cautious). Friends of a fallen troop swear vengeance on its killer ("VENGEANCE!", a red thread, the killer marked), troops hit hard turn on their attacker, protectors step in for the hurt and for shooters, healers and chiefs, hunters finish off the wounded, and two glory-seekers who meet fight a duel.
- **19 classes with subclasses** (`rules.classes`, `CLASSES.md`): Rellz's twelve plus Gravitons, Chronomancers, Tricksters, Menders, Vanguard, Marksmen and Swarm. Each has a passive (royal aura, decree, taunt and bodyguard, backstab, frenzy, battle orders, time field, misdirection, cleanse...), a counter table, a badge on the roster cards and its own effect on the battlefield. Descriptions list each side's classes.
- **Roster** (`rules.roster`): 14 weak or redundant troops retired (their line-ups leave the rotation; small shares are replaced); 11 new troops with their own drawings, moves and effects: Singularity Sage, Orbit Knight, Pulsar, Zero-G Ranger (gravity), Crystal Queen, Sun King, Throne Walker, Trapmaster, Blink Blade, Bastion Engineer, Warmaster; and the **Gravity Tyrant** upgraded (tougher, harder-hitting, plus Crush, Repulse, orbiting debris and a once-a-battle Event Horizon black hole with a slow-motion close-up) and the **Gravity Monk** (Levitate, and his pull ends in a slam). 12 new armies and 14 new line-ups.
- **Two kinds of upgrade** (`rules.tribes.evolve.market`): small forge upgrades (tiers 1 to 3, about 20 a battle) show only as a little badge rising over the chief; the element evolutions (tiers 4 and 5) now come only from the merchant, who visits twice, and each is a big moment (card, ring, elemental burst from every troop, close-up). About 3 a battle.
- **Smooth labels:** DODGE, RICOCHET and the other little labels fade in, drift up slowly and fade out, and under the zoomed camera they stay at screen size instead of swelling and swimming.
- **Speed:** test battles take about 40-50% longer to work out with pathfinding, so three-way balancing now also stops after `combat.balanceSeconds` (90 s), like 1v1 tuning. A full local test render took 414 s against 364 s with the new rules off (this sandbox is slower than GitHub's runners).
- Tested: old seeds play out exactly as before with the new rules off; with everything on the slow-motion finale lands on the same final blow (8 battles), and drawing never changes a battle (same end, winner and positions with and without drawing every frame); every new line-up runs without errors; mirror matches (the same army on both sides, 16 armies) split 6/10, within luck; a full render of an invented match-up with the new thumbnail and description; the layout check passes (175 battles).

## 2026-11-08: four videos a day

Rellz: "make it upload 4 videos a day". The channel now posts at 10am, 2pm, 6pm and 10pm London time (`rules.schedule.hours` 10, 14, 18, 22; the workflow now also wakes around 2pm and 6pm). Each upload uses 1,600 of the project's 10,000 daily YouTube API units, so four a day still leaves room for thumbnails and stats. AUTOPILOT, CLAUDE, README and RULES updated to say 4 a day.

## 2026-11-08 (autopilot)

- **Health:** uploads are fine. Last night's 10pm post went up at 22:18 UTC (`Pick ONE: Frost, Tempest, Spirits 👇`); the later runs in that slot correctly skipped, and nothing is due until the 10am slot. Making that video took 5 minutes (a three-way battle with its test battles first), under the 6-minute limit. No line-ups are waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`. The stats step is still refused because no `YT_API_KEY` secret reaches the run.
- **New formation: Echelon** (today's new thing). The old "oblique order": one long line stepped diagonally, so the army's right wing (as you see it on screen) hits first and its left wing is held back. It's now the seventh formation in the rotation, and descriptions say "echelon formation". Win rates for the top army, 32 battles each with every system on, open ground (line vs line → echelon on top → echelon on bottom): Swarm vs Knights 78% → 75% → 72%; Armored vs Snipers 47% → 31% → 53% (a second set of 32: 69% → 56%); Bombers vs Knights 94% → 91% → 91%; Giant vs Archers 3% → 19% → 19%. On average an echelon army did about 2 points worse than a line, and never more than 15 points, so its army is 1% bigger (`formationBudget.echelon: 1.01`), and every video is still tuned on the spot as before.
- **Fix: the upgrade card.** The bonus line ("+20% DAMAGE") sat right on the card's bottom border. The card's text now sits a few pixels higher, so the line has room.
- **Tested:** old battles play out exactly as before (same winner and end time with and without today's code); 10 full battles with the director using echelon on both sides, on forest, clockwork, temple and overgrown maps: no errors or broken positions, every one ended with a winner and the outro (battles ending 49 to 60 s); stills at 1 s and 10 s of a medieval and a modern battle (the stepped line shows clearly, nothing clipped); a short real render (the description names the echelon formation); the full layout check passes.
- **Playbook:** the layout check can now run in parts (`node check-layout.js all 1/4` and so on), because the whole check takes longer than one command may run here; `AUTOPILOT.md` says so and notes how long test battles really take in this sandbox.
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Also, the scheduled autopilot task's own prompt still says the channel posts "every 15 minutes"; I followed the repo (2 a day, at 10am and 10pm), but you may want to update that wording in the task. Already-posted videos don't change; echelon shows up from the next videos whose turn lands on it. No preview videos were made.

## 2026-11-07 (night): upgrades you can see, and a thumbnail for every video

Rellz asked for "market upgrades more visible ... evolved skins and weapons each time they upgrade and make them upgrade more often, the whole upgrade is its own visual aspect", and a consistent thumbnail on each video. On from the next video. Already-posted videos don't change.

- **Evolution** (`rules.tribes.evolve`): upgrades are cheaper as they go, so a battle now has about 25 (it was a handful) and most battles have a tribe reaching tier 4 or 5. Weapons go to tier 5 and armour to tier 4. Tier 4 turns the weapon into the tribe's element (flame, frost, storm, venom or holy, each with a real effect on hit: burn, slow, chain lightning, poison, a little healing), tier 5 is its master form (FLAME then HELLFIRE, CRYO then ABSOLUTE ZERO...).
- **You see every upgrade:** brighter rims and shoulder plates per armour tier, glowing weapons from tier 3, element-coloured weapons and sword swings at tier 4, an aura at tier 5. Each upgrade gets a card at the top of the battlefield (from what to what, the bonus, tier pips; "EVOLVE" for element tiers), and the big ones a ring sweeping out from the tribe's chief, a sound, and the camera on the chief (slow motion for tiers 4 and 5).
- **Thumbnails** (`rules.thumbnail`): every video gets a thumbnail in the same layout: the ARMY CLASH logo, the mode, each army's signature troop big in its colour with two of its troops behind, VS, the names and sizes, and WHO WINS? (never who won), over a blurred moment of that battle. `upload.js` sets it after uploading. YouTube only allows custom thumbnails on Shorts for channels in the YouTube Partner Program, so until Army Clash is in it YouTube will refuse and the run shows a "Thumbnail not set" warning; the upload itself is unaffected. Custom Shorts thumbnails appear on the home page, search and the channel's Shorts tab, not in the Shorts feed.
- Also fixed old notes in `AUTOPILOT.md` and `README.md` that still described 98 uploads a day.
- Tested: old seeds play out exactly as before with evolution off; with it on, the slow-motion finale still lands on the same final blow (8 battles); upgrade counts over 6 battles (12 tier-4 and 7 tier-5 upgrades); still frames of the upgrade card and of thumbnails for 1v1, Protect the King and three-way battles; a full test render; the layout check.

## 2026-11-07 (later still): 30 new characters, more varied match-ups

Rellz asked for "a variety of characters and a variety of mashups, more diverse matchups and more frequently seeing new characters". On from the next video.

- **30 new original troops** (plus a watchtower, a war totem and one-hit skeletons they make), each with its own move and drawing:
  Builder (builds watchtowers), Barrel Bomber (runs in and blows up), Grave Witch (raises skeletons), Totem Shaman (war totems make friends hit harder and faster), Dark Goblin (backstabs, steals gold), **Time Traveller** (when his king, chief or giant falls, he goes back in time and saves them; otherwise he rewinds everyone's wounds), **Mr 3D** (goes 3D: the battlefield turns red and cyan and he hits three times as hard, knocking enemies back), Juggernaut (tougher the more hurt he is, can't be knocked back), Chain Hook (drags shooters in), Bard (songs speed friends up), Beekeeper (bee swarms), War Chef (pies slow, feasts heal), Jester (confetti makes enemies laugh and freeze), Mimic (a treasure chest that bites), Jetpack Trooper, Werewolf (turns into a wolf when hurt), Oracle (marks the biggest threat for everyone to focus), Balloon Bomber, Sumo (stomps everyone back), Sandman (puts groups to sleep), Valkyrie (dives from the sky), Paladin (holy shields on the wounded), Flamethrower, Medic Drone, Yeti, Shadow Ninja (shadow clones), Gunslinger (six fast shots, then reload), Axe Thrower, Gorgon (turns enemies to stone), Phalanx (shield wall) and Tesla Gunner (lightning jumps between enemies). 146 troop types in all.
- **31 new armies** built around them, and 34 new match-ups spread through the rotation.
- **Freshness** (`rules.creative.fresh`): invented match-ups now pick the troops seen least lately, so new characters turn up first and every troop keeps coming round. Teams more often bring a third troop type.
- Tested: every new army in battles on both sides (no errors), still frames of the new troops in action, and a full test render of an invented three-way battle with Barrel Bombers, Paladins and Yetis.

## 2026-11-07 (later): two uploads a day, at 10am and 10pm

Rellz asked to stop uploading and post only 2 videos a day: one straight away, then always at 10am and 10pm.
- Stopped the posting chain (cancelled the running post, removed the self-queuing step).
- New schedule (`rules.schedule`, `slot.js`): the workflow wakes every 10 minutes around 10am and 10pm London time and posts once per slot. A manual run posts immediately.
- Also in this push: 30 new troops (third batch) with their own armies, ready but only used once freshness is switched on; each video now records which troop types were in it.

## 2026-11-07: the slow-motion finale

Rellz asked: "make it go slow mo at the end so we see how the last kill was make it cinematic ... make the ending the best part". On from the next video (`rules.video.finale`).

- Before each video is drawn, the battle is played through once (no drawing, a few seconds) to find exactly when and where the final blow lands. The battle plays out the same both times (checked on 12 battles across all modes: same winner, same moment, same troop).
- Two seconds of battle before the end, the camera goes to the troop about to fall (with its killer in shot when they're close), with film bars, at under half speed. The last 0.6 seconds slow right down and zoom in.
- On the final blow: a white flash, the picture nearly freezes, then plays out slowly for 1.7 seconds under **FINAL BLOW** and who did it ("THE MUSKETEER ENDS IT"). Then the winner banner, confetti and fanfare. If time runs out instead, the same over the heaviest fighting with **TIME!**
- No floating labels cover the final moments.
- Videos are about 6 seconds longer (roughly 62 to 70 seconds). Already-posted videos don't change. No preview videos were made.

## 2026-11-05: Army Clash 2.0, part 2: smarter fighting, weapon hits you can see, earthquakes, spreading fire

Rellz asked (09:21) for the spear to be at the spearman's side, earthquakes that actually do something you notice (and the crack line no longer drawn over the troops), more realistic looks with more visible damage, fire spreading, better weapon animations (real sword slices and spear strikes), and better fight logic ("they all just join in a pack to the nearest person"). On from the next video.

- **Smarter fighting** (`rules.combat.smart`): troops spread out over the enemy instead of piling onto one, prefer enemies in their own lane so the armies meet along a front, fast fighters swing round the flank to reach shooters and healers, and a badly hurt fighter with friends nearby steps back for a moment. Tested over 32 mirror battles: the same end times and the same fairness as before.
- **Weapons:** a sword swing now sweeps a solid crescent, and every hit shows: a bright slice across the target for blades, a streak through it for spears, an arc for axes, a ring of force for giants and hammers. Spear thrusts leave speed lines.
- **The spearman** holds his spear in his right hand at his side, instead of it running across his body.
- **Damage you can see:** hurt troops get scuffs and cracks; damaged machines and big units smoke (darker and sparking when nearly dead); explosions leave scorch marks and crater rings on the ground that fade slowly.
- **Earthquakes:** the crack now rips across the field bit by bit, glowing orange inside, with dust and rocks bursting out and the screen shaking. Troops near it are thrown into the air, and the crack is drawn on the ground under the troops.
- **Spreading fire** (`rules.world.fire`): big explosions and fire attacks can set the grass alight; it spreads patch by patch, burns everyone standing in it (both sides alike), and leaves scorched ground ("THE GRASS IS ON FIRE"). Not on snow, ice, sand or other maps that don't burn.
- With these options off, old battles play out exactly as before (checked). No preview videos were made.

## 2026-11-05 (later): a button to delete low-view videos

Rellz asked to delete videos posted before today with under 100 views.
- New manual workflow **Delete low-view videos** (Actions tab → Run workflow). Run it with `list` first: it shows every matching video in the run's summary and deletes nothing. Run it with `delete` to delete them, at most 50 a run (oldest first) so it can't eat the upload quota. Videos posted today are never touched.
- **Rellz:** deleting needs one new secret, `YT_DELETE_REFRESH_TOKEN` (a refresh token with the full `youtube` scope; see RULES.md, "Deleting low-view videos"). Listing works with the `YT_API_KEY` you added.
- Tested against a fake YouTube: list mode deletes nothing; delete mode deleted only matching videos from before today and stopped at the per-run limit; without the delete token it refuses.

## 2026-11-05 (later): weapons sound different

Rellz asked for a wider variety of sound effects for the different weapons.

- **Each weapon now has its own hit sound:** swords ring, axes and clubs chop, spears and lances stab with a whistle, maces and war hammers land with a heavy low ring, shields bash, and ninjas and assassins make a quick light *shing*. Before, every melee hit used the same clash sound. Guns, cannons, bows and magic already had their own sounds and keep them.
- **No two hits sound exactly alike:** every sound gets a small pitch and volume change (up to about 6%), so a big fight sounds like a crowd of fighters, not one sound on repeat.
- Both are dials in `rules.json` (`sound.weapons`, `sound.variety`, see RULES.md). They only change what you hear: the same battles were run with the old and new code and every winner, survivor count and ending time matched.
- **Tested:** the new sounds play cleanly (no clipping or broken audio); in test battles the new hits really fire (a knights-and-spearmen battle used `crush`, `stab`, `chop` and `bonk` hundreds of times; a ninja battle used `shing`); with the dials off, the sound is exactly as before; a short real render has picture and sound and ends on time. No preview videos were made.
- Videos already posted don't change; the new sounds start with the next video.

## 2026-11-05: Army Clash 2.0, part 1: a clean layout built for phones

Rellz asked for a major UI update ("make everything look clean and smooth... make sure the ui will fit in every phone and look nice") and an easier-to-follow story. This is the first part of the 2.0 update; the rest (art pass, world events, the new market, new characters, video length and upload timing) follows in the next entries. On from the next video (`rules.ui`, explained in RULES.md).

- **Built around YouTube's Shorts overlay.** The scoreboard is at the top: logo, the hook, both armies' names and flags, live troop counts that ease up and down, and the battle clock in a centre pill that turns gold and pulses in the last 10 seconds. The battlefield is drawn 90 px higher, and the tribes' strip sits just under it, above where YouTube shows the title and channel name. Nothing is drawn under the like/comment/share buttons or within 48 px of the sides.
- **A story you can follow in two beats.** For the first 4 seconds a card over the top of the battlefield shows the two rival tribes with their emblems and one line: what it's about ("REVENGE FOR LAST TIME", "3 WINS IN A ROW. WHO STOPS THEM?", "THEY BURNED OUR FORGE"), then what they're fighting for. Then each army's three main troops slide in on strips beside it, with what each is good at.
- **Chapter cards** mark the turning points (the merchant arriving, a chief falling, a blood feud, the final push, sudden death): one small card at a time at the bottom of the battlefield, instead of big banners stacking up.
- **Less clutter:** floating labels capped at four a second, callouts and damage numbers at two, banners wait their turn instead of replacing each other, and nothing covers the story card.
- **The war council strip** under the battlefield: a ticker line and one compact cell per tribe (gold, iron, weapon and armour tiers, tactic). In the outro it shows the chronicle line.
- **Art finish** (`rules.ui.art`): every troop on the ground casts a soft shadow (all drawn in one pass, so no shadow covers a neighbour), round troops share one light from the top left (a soft rim highlight), and the plain troops that had blank bodies (soldiers, swordsmen, spearmen, crossbowmen, berserkers, shield bearers) now have little faces like the rest.
- **Fixed:** the king's crown now sits centred on his head (a proper top-down crown with a velvet cap, jewels and a small shadow), slightly smaller so his army's colour still shows around it.
- **World events** (`rules.world`): about 7 battles in 10 now have one moment where the whole world goes strange, and some get a second later on. Each opens with a big title and one line saying what it does:
  - **Glitch:** the picture tears, rows slide sideways, red and cyan split, scanlines, "SIGNAL LOST", troops blink out, and one corrupted troop on each side hits 60% harder and runs 40% faster;
  - **The World Flips:** the camera rolls upside down and every shot curves while it's flipped;
  - **Mirror Shift:** the whole battle mirrors left to right, then back;
  - **Blackout:** darkness, lit only by gunfire, explosions and spells;
  - **Time Stops:** everything freezes in grey (shots hang in the air) except three time-walkers on each side;
  - **Blood Moon:** a red moon, and every hit does 35% more;
  - **Supersize:** one champion on each side grows huge;
  - **Rave Mode:** spotlights, a disco ball, and everyone moves and strikes faster.
  All of them hit both sides alike (tested over 48 battles: no crashes, every battle still ended on time, wins split evenly).
- **Fixed before it reached a video:** a name clash in the new code would have drawn some troops as roster strips; caught by the layout check.
- **Tested:** the layout check now also checks the Shorts safe zone at eight moments of every battle plus the outro; it passes for all 127 battles. Battles play out exactly the same in the new and old layouts (fingerprints of five full battles match). Stills checked with a mock of YouTube's buttons and title on top.
- Videos already posted don't change. No preview videos were made.

## 2026-11-05: the video ends 3 seconds after the battle, and battles finish around 60 seconds

Rellz asked for the video to end 3 seconds after the match finishes (not at a fixed 60 seconds) and for matches to always finish roughly around 60 seconds. On from the next video (`rules.video`, explained in RULES.md).

- **The video now ends 3 seconds after the battle.** Those 3 seconds show the winner, the result, the MVP, "WHO DID YOU PICK?" and the tribes' closing line. The long empty outros are gone.
- **Battles are paced to finish close to 60 seconds:**
  - twice a second, the losing side is compared with a curve that reaches zero just before the limit. If it's falling too fast, every hit in the battle (both sides alike) does less damage for a while; if it's well ahead of the curve, hits do a little more. Only the speed of the fighting changes, never who is stronger;
  - the final pushes now come in the last 6 seconds;
  - sudden death starts 12 seconds before the limit, so it closes the battle out right at the end;
  - a side down to its last few troops in the last seconds is finished off rather than held on to.
- **Results over 24 test battles:** half ended between 58.7 and 60 seconds, nine in ten after 54 seconds, and the earliest at 49.7 seconds (it used to be 37 seconds without pacing). About three in ten reach the limit, where time is called and the side with more troops wins, as before.
- Most videos are now 58 to 63 seconds long (never more than 64). YouTube counts vertical videos up to 3 minutes as Shorts. The description says the real length ("A 62-second battle simulation...").
- **Balance:** 46 line-ups have a fresh starting size from test battles with combat and tribes on (`combatBalance`); the rest start from their old size. Every video is still tuned on the spot first, now with 10 test battles a step and at most 100 seconds of tuning.
- Also from last night: a tribe whose chief falls loses its trait for the rest of the battle (the panel says NO CHIEF), and the merchant title reads "Sold Them a War Horn".
- **Tested:**
  - with the new options off, old battles play out exactly as before;
  - the end-time measurements above, plus king-mode and three-way battles;
  - a full render: 63.1 seconds long, the battle ended at 60.0, sound the same length;
  - a still of the last frame of a video;
  - the layout check passes.
- Videos already posted don't change. No preview videos were made.

## 2026-11-05 (autopilot)

- **Health:** uploads are fine. The last 20 runs all posted (the few "cancelled" ones are spare scheduled starts skipped because a run was already going) and videos are about 15 minutes apart. One run (02:02 UTC) was slow: installing ffmpeg took 15 minutes on that GitHub machine and making the video took 10.5 minutes instead of the usual 4, so that gap was 35 minutes. The runs after it were back to normal, so it looks like a slow runner, not our code. No line-ups were waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`; the stats step is still refused ("insufficient authentication scopes") because the `YT_API_KEY` secret is missing.
- **Fix: videos that ended mid-fight.** Two videos (`Then the Ground SPLIT Open 😱` today and `Nobody Expected the TANK to Fall 💥` on 2 Nov) have an empty result in `uploads.md`. I re-ran today's one from its seed: it was a Champion Duel with one close-up after another near the end, so the camera never pulled back wide and the slow motion was never caught up. The video hit 60 seconds with the battle still going (game clock at 55.6 s), so there was no winner and no outro. Now:
  - when time is running short, the director also catches up during normal-speed close-ups, not just wide shots;
  - as a safety net, if the video is 2 seconds from its end and the fight is still going, time is called (most troops left wins, as at the normal time limit), so every video ends with a winner and an outro. That same video now ends "CRIMSON WINS · SKY RETREATS 2 VS 1".
  - The battle itself doesn't change: over 60 test battles (1v1, creative and three-way) every winner, survivor count and ending time is the same as before; only the camera's pace near the end differs.
- **New hook lines** (today's new thing):
  - *Under the logo:* one new line per genre: ONLY ONE SURVIVES (three-way), MACHINES OR MEN? (sci-fi), WHO TAKES THE GOLD? (pirates), COUNT THE SURVIVORS (zombies), WHOSE BLADE IS FASTER? (samurai), THIS SHOULDN'T EXIST (dream teams), STEEL OR SORCERY? (fantasy), HISTORY VS THE FUTURE (old vs new), WHO PUSHES FIRST? (modern), WHO BREAKS FIRST? (classic).
  - *Titles:* four new true outcome lines, each used only when it really happened: `Half the Size and Still WON 😳` (winner started with under 60% of the other army), `They Barely Got SCRATCHED 😤` (winner lost under 10%), `They Were ALMOST Wiped Out... 😱` (winner dropped below 20% of its strength), `One Troop CARRIED the Whole Army 😳` (20+ kills by one troop). Two new match-up titles: `Can Orcs Survive KNIGHTS? 🛡️` and, for three-way battles, `Pick ONE: Storm Mages, Dragon Bones, Iron Orcs 👇`.
- **Tested:** the 60 before/after battles above; the broken video's seed re-run before and after the fix; titles checked over hundreds of made-up results (each new line only shows when its condition is true); stills at 1.5 s and 10 s of a nation battle, a creative match-up and a three-way battle (new hook shows correctly, nothing clipped); `node check-layout.js` passes.
- **Playbook:** `AUTOPILOT.md` now explains a quick way to run battles without drawing and says every battle must end with a winner.
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Videos already posted don't change (the two with no result stay as they are). No preview videos were made.

## 2026-11-04 (later): living tribes, with a story, trading and the forge

Rellz asked for smart troops that form tribes, with a backstory, a trading system and a way to build up and upgrade their weapons. All of it is on from the next video (`rules.tribes`; everything is explained in RULES.md).

- **Tribes:** every army is now two tribes (three-way armies are one each), taken from a fixed pool of 112 invented tribes (16 per genre: the *Iron Boar Clan*, the *Coven of Ash*, the *Viper Company*, the *Helix Cohort*, the *Saltfang Crew*, the *House of the Red Crane* and the rest), each with its own emblem and a trait (smiths, traders, hunters, miners, zealots or stoneskin). The same tribes come back video after video. Each tribe has a **chief** carrying its banner; when a chief falls, the tribe panics for a moment.
- **A story every battle:**
  - two lines typed out under the battle timer at the start, and in the description (marked "made up for fun");
  - built from what really happened in earlier videos: revenge for a past defeat, a winning streak, a tribe that has never won. Otherwise it's a raid, an oath or a first battle, always over something on the map (the mountain pass, the treasure cove, the sky-temple relic...).
  - Rival tribes have a **blood feud**. The ending says who took the prize: "THE IRON BOAR CLAN TAKE THE MOUNTAIN PASS · REVENGE! · 31 KILLS".
- **Gold, iron and the forge:**
  - kills earn gold, and losses earn a little too, so a side that's behind can still come back;
  - each tribe's camp (drawn behind its lines) digs iron;
  - tribes buy better weapons when they're winning their fights and better armour when they're taking a beating, three tiers each with names that fit the genre (iron, steel and runic blades; hollow-point, armour-piercing and incendiary rounds; Mk II, Mk III and plasma weapons; Kevlar, ceramic and titanium...);
  - troops show it: a glint at the weapon in the tier's colour, a metal arc on the shoulders and forge sparks.
- **Trading:** when a tribe is short of iron or gold and its sister tribe has some to spare, a little cart carries the goods along the back line. Most battles have one to three trades.
- **The merchant:** about 40% of the way in, a merchant's wagon arrives. Each army's richest tribe can buy a Rune of Fury (top-tier weapons), Sellswords (four hired swordsmen) or a War Horn. The side that's behind gets 30% off.
- **Smart tactics:**
  - every tribe picks a tactic from what it is and what's happening: shield wall, flank, focus fire (with a reticle on the shared target), hold the line, protect the chief, surround a big enemy, charge;
  - badly hurt troops fall back to a healer or their chief once;
  - each new tactic shows as a tag with the tribe's emblem.
- **The war council panel:** in the empty space under the battle timer, one row per tribe (emblem, name, tactic, gold, iron, weapon and armour tiers, trait) and the last two things that happened.
- **The chronicle:** `TROPHIES.md` now has a tribes' chronicle: standings, great rivalries and the latest results. Tribe stories and merchant items are also added to the view stats, so the autopilot can learn which ones get watched.
- **Layout check (new):** `node check-layout.js` draws the roster card, the story, the panel and the outro line for all 113 line-ups, the three-way line-ups and invented match-ups. It fails if anything overlaps, has to be squashed, is under 18 px on the panel, or leaves its space. It found and fixed two problems before anything went out (pips running out of the narrow three-way rows, and long tribe names squashed there). The autopilot now has to run it after any overlay change.
- **Tested:**
  - with tribes off, battles play out exactly as before, with or without combat;
  - test battles in every mode and on obstacle maps: no errors, most fights 40 to 50 seconds, two to four upgrades per tribe, a top-tier weapon in about half the battles, and the merchant sells something in almost every battle;
  - stills of the story, the panel (two and three armies), chief banners, camps, carts, the merchant and the outro line;
  - revenge and streak stories from a made-up history;
  - a full 60-second render took 4 minutes on a 2-core machine, including the tuning.
- **Loot you can see:** after the story, a coin flies from each fallen troop to the gold of the tribe that killed it on the panel.
- **Fix:** when the Undefeated General rewinds a battle, chiefs, kings and duellists now carry on as their rewound selves.
- **Faster tuning:** the first video with combat on spent 2.5 minutes tuning on GitHub, so tuning now uses 12 test battles a step, stops once it's close to even, and never takes more than 80 seconds.
- Videos already posted don't change. No preview videos were made.

## 2026-11-04: intelligent combat, battle modes, skins, eight new maps, ten new colours

Rellz asked for 20% fewer troops, cool fight moves instead of so many bullets, troops with different weapons and abilities, and to make it easy to see how each one is different; and for more maps, colours, match-ups, skins and battle modes. All of it is on from the next video (`rules.combat`, `rules.modes`, `rules.skins`; see RULES.md).

- **Fewer troops, tougher troops:** armies are 20% smaller and each troop 30% tougher, so fights last long enough to watch the moves.
- **Melee moves you can see**, each with its own trail and a short callout (at most three a second): blades **PARRY** and **RIPOSTE**, shields **BLOCK** and **SHIELD BASH**, axes and clubs **CLEAVE** through a group, spears, pikes and lances **PIERCE** the troop behind, maces and hammers **STUN** (stars over the head), and agile troops (ninjas, duelists, assassins, elves) **DODGE**.
- **Different weapons:** basic soldiers and skeletons now carry a sword, sword and shield, axe, spear or mace; knights a war hammer; giants a club.
- **Fewer bullets:** machine guns and other rapid-fire weapons fire half as many rounds, each doing double damage (same firepower, a calmer screen). Damage numbers are capped at three a second.
- **Roster card:** for the first four seconds, a card over the scoreboard shows each army's three main troops with a portrait, the name, what it's good at (PARRIES, CLEAVES, ANTI-CAVALRY, BULLET-PROOF...) and how many. Close-up name tags show the specialty too.
- **Five battle modes** (about six videos in ten; classic battles are still the most common): **Protect the King** (a king at the back behind a royal shield for the first 40% of the fight; when he falls, his army loses heart), **Champion Duel** (the two best fighters duel in the middle while both armies watch, then everyone charges), **Last Stand** (a small band of heroes with gold rings against a full army), **Mirror Match** (the same army on both sides) and **King of the Hill** (hold the hill in the middle to hit 25% harder). Each has its own hook, titles (`👑 Protect the KING: Knights vs Orcs`, `25 HEROES vs 80 Zombies 🛡️`) and a line in the description saying how it works.
- **Eight army skins** (looks only): royal, neon, shadow, frost, lava, ghost, toxic and golden. About three armies in ten get one; mirror matches always do ("Neon Samurai vs Shadow Samurai").
- **Eight new maps:** Pirate Beach, Snowy Pass, Dune Sea, Murk Swamp, Neon City, Sky Temple, Haunted Graveyard and Moon Base, each mirrored and listed for the genres it suits.
- **Ten new colours** (magenta, sky, mint, amber, crimson, navy, lavender, olive, rose, sand) in twelve new pairs and four new three-way trios, all checked so no two teams look alike.
- **Creative match-ups** now lead with a hand-to-hand troop three times in four.
- **Balance:** combat changes who is strong, so every 1v1 video is now tuned on the spot with 16 quick test battles at up to five sizes before it's rendered, starting from wherever the same line-up and mode ended up last time (kept in `videos.jsonl`), so each line-up gets closer to 50/50 every time it comes round. Hand-made three-way line-ups are re-tuned the same way.
- **Tested:** with combat switched off, old battles play out exactly as before (same survivors, same positions); battles with combat on in every mode reach an ending with no errors, most fights last 30 to 55 seconds, champion duels finish in 3 to 10 seconds, troops don't get stuck on the new maps (under 0.12% of troop-time); stills of every mode, the roster card (two and three armies), the skins, the new colours and all eight maps; short renders of every mode for titles, descriptions and tags; and a full 60-second render.
- Videos already posted don't change; the new things start with the next video. No preview videos were made.

## 2026-11-04 (autopilot)

- **Health:** uploads are fine. The last 20 runs all posted (the few "cancelled" ones are spare scheduled starts skipped because a run was already going), the newest videos are about 15 minutes apart, and no line-ups were waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`; the stats step is still refused ("insufficient authentication scopes") because the `YT_API_KEY` secret is missing.
- **Two new nations and two new rivalries:** **Denmark** (a slim white cross on red) and **Finland** (a broad blue cross on white), each with its real flag drawn in the video, on flag poles, in banners and above the winner, plus 🇩🇰 / 🇫🇮 in titles. New pairs: **Denmark vs Sweden** (the Øresund football rivalry) and **Finland vs Sweden** (the big ice-hockey rivalry), weight 1 each. Finland's troops are white with a navy ring, so they stand apart from Sweden's blue (colour gap 37.9; Denmark vs Sweden 39.8; the limit is 30). Team colours are looks only, so battles and balance are unchanged.
- **Fix:** line-ups that mix two old genres but aren't invented custom teams (Samurai vs Vikings, Pirates vs Vikings, Vampires vs Samurai and so on) could show "DREAM TEAM BATTLE" under the logo, a label meant for the invented teams. They now show "CLASH OF WORLDS" instead, and their tags say "crossover battle" instead of "dream team". Creative match-ups and three-way battles keep "DREAM TEAM".
- **Tested:** the same three battles (samurai vs knights, orcs vs mages, snipers vs assault, full 60 s on the forest map with events on) play out exactly the same before and after the change (same survivors, same positions); stills at about 1.5 and 10 seconds of Denmark vs Sweden (samurai vs knights), Sweden vs Finland (orcs vs mages, Clockwork Colosseum) and a modern battle look right, flags are accurate and the teams are easy to tell apart; short real renders of Denmark vs Sweden, Finland vs Sweden and Sweden vs Norway have good titles, descriptions and tags. No preview videos.
- **Playbook:** `AUTOPILOT.md` now explains how to grab still frames from a scratch copy of `render.js`.
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Videos already posted don't change; the new rivalries show up whenever the team pick lands on them.

## 2026-11-03 (autopilot)

- **Health:** uploads are fine. The last 20 runs all posted (the few "cancelled" ones are spare scheduled starts skipped because a run was already going), the newest videos are about 15 minutes apart, and no line-ups were waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`; the stats step is still refused ("insufficient authentication scopes") because the `YT_API_KEY` secret is missing.
- **New map: Castle Siege** (`castle`). Each army starts in front of its own castle: a stone wall with crenellations, a main gate between two round towers, open flanks and corner towers, a flagstone courtyard behind it, a dirt road through the middle and catapult craters on the field. Reinforcements pour out of the courtyard through the gate and round the flanks. Arrows, bullets and spells fly over the walls (as if shot from the battlements), but troops have to go round them, and with destructible terrain on, walls and towers can be smashed. Mirrored top to bottom, so both sides get the same ground. Used in medieval, fantasy, samurai, horror, old-vs-new and creative battles; descriptions call it "the Castle Siege map".
  - **Why the walls are low:** my first version had full walls with three gates that blocked shots. Melee armies won a lot more on it (Mages vs Horde dropped from 57% to 38%), because archers and mages got trapped against the walls. Moving the walls back, opening the flanks, letting shots fly over and swapping the middle rubble for craters fixed it.
  - **Win rates, open ground vs castle** (top army, line formations, every system and event on): Knights vs Archers 50% → 55% (40 battles each), Mages vs Horde 57% → 43% (40), Orcs vs Mages 47% → 53% (32), Swarm vs Knights 47% → 41% (32). All within the 15-point limit, so no army sizes changed.
- **Tested:** old line-ups play out exactly as before on old maps (same winners, times and positions); full 60-second battles on the castle map of Siege vs Fortress, Cavalry vs Longbows, Hydra vs Knights, Living Fortress vs Orcs and Samurai vs Knights, plus two untouched line-ups on the forest and bombed maps: no errors or broken positions, every battle reached an ending, troops stuck on walls at most 0.28% of the time (knights in Hydra vs Knights; well under the 0.5% limit). The director still ends at exactly 60 s and is zoomed in about 62% of the fight on both the castle and open ground. Stills at about 10 seconds of three battles (one per era) look right, and short real renders of a castle line-up and a creative castle match-up have good titles, descriptions and tags. No preview videos.
- **Playbook:** `AUTOPILOT.md` now says to test new maps with 32–40 battles a side (24 was too noisy) and explains low walls; the castle siege map is crossed off the ideas list (ballistas and archers standing on the walls are still to do).
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Videos already posted don't change; the castle map shows up from the next videos whose turn in the map rotation lands on it.

## 2026-11-02: magic troops, the crazy units, battle systems, eight new maps

Everything from Rellz's two idea lists, plus more of my own. Most videos stay 1v1 (every fourth is a three-way battle, as before).

- **About 80 new troops**, each with its own look and behaviour (all listed in RULES.md under Units):
  - *Factions:* pikemen, duelists, royal guards, lancers and horse archers on horseback, longbowmen, fire archers, poison hunters, standard bearers, drummers, a general, peasants, war elephants, necromancers, dread knights, wolf and boar riders, trolls, cyclopes, druids, treants, illusionists, imps, demons, hellhounds, warlocks, dwarves, goblin engineers (with turrets), stone golems, a hydra, an ancient titan, a phoenix, griffin riders and a walking fortress.
  - *Magic and monsters:* frost witches (freezing bolts), liches (drain life), storm callers (lightning), forest spirits, gargoyles (turn to stone), sirens (charm enemies, who walk to them with pink hearts), the mirror knight, phase reaper, plague alchemist, gravity monk, soul smith, false soldier and fortress turtle.
  - *Beasts and machines:* war mammoths, war rhinos, ogres that eat their own wounded to grow, catapults, siege gunners (mortars), kamikaze drones, an attack helicopter, and assassins that stay invisible until they strike.
  - *The crazy ones:* the Thousand-Man, Copycats, the Immortal Fraud, the Mirror King, the Eye of the Unmaker, the Billionaire, the Gravity Tyrant, the Meteor Shepherd, the Glitch, the **Star Eater** (darkens the sky, then opens a black hole), the **Timeline Executioner** (rewinds enemies and executes two), the **Walking Cathedral** (its bell raises the dead), the **Storm Emperor** (lightning hunts the strongest enemy; the storm stays after it dies), the **Worldroot** (roots spread over the field), the **Hourglass Titan** (ages enemies into skeletons), the **Moon Caller** (the moon pulls fliers down and the tide rises), the **Unqualified King** (a goblin enemies defect to), the **Undefeated General** (rewinds the whole battle once when its army is about to lose), the **Empty Army** (everything it kills gets back up as empty armour on its side), **the Player** (a giant cartoon hand that picks troops up and throws them), **the Universe** (an ordinary-looking soldier that opens a universe when it dies) and the **Living Fortress** (a castle that wakes up and swallows troops).
- **55 new army types** built from them (EMPIRE, LEGION, FORBIDDEN, STAREATER, PLAYER and the rest, listed in RULES.md), plus 54 new hand-made line-ups and 8 new three-way line-ups. Creative match-ups (every second video) can now use the new troops and big units straight away.
- **Battle systems** (all on, each can be switched off in `rules.json`): evolution with visible stages and mutations, slayer titles, the Forbidden Army's peasants who can become God Eaters, champions with made-up names, traits, critical hits with damage numbers, army synergies, weather (fog, rain, sandstorm, eclipse, blood moon), battle modifiers, boss phases, morale, portals with neutral monsters, sudden death, extinction events, weapon drops, destructible walls and trees, boss transformations, living weapons, and ten new supply-drop power-ups (time freeze, portal, phoenix heart, chain lightning, chaos dice, evolution crystal, pocket singularity, king's crown, clone ray, ghost army), each crate with its own icon.
- **New hazards:** a stampede of mammoths and rhinos (both halves at once) and, in pirate battles, the kraken.
- **Eight new maps whose ground does something**, all mirrored so neither side gets the better ground: the Godboard (a giant chessboard), the World Furnace (lava rivers), the Frozen End (slippery, cracking ice), the Titan's Grave, the Overgrown Kingdom, the Clockwork Colosseum, the Shattered Sky (fall off the islands) and the Mirror Dimension.
- **Director:** quick spotlight shots on big moments (a slayer, a fusion, a possession, a rewind), and a split-second freeze-frame when a crit finishes a big unit.
- **Trophy room:** `TROPHIES.md` now keeps the channel's records (most kills, fastest wipe-outs, biggest wins, champions, the rarest titles, mutations and moments), updated after every upload.
- **Titles** can now lead with the new moments when they really happened ("The CASTLE Was Alive 😱", "The General REWOUND the Battle ⏪", "A Peasant Became a GOD 😱") and name the bosses properly ("120 Soldiers vs the STAR EATER 🌑").
- **Faster videos:** floating texts (kill streaks, damage numbers, "ARMED UP") are now drawn once and reused, which cut drawing time per frame by about a fifth.
- **Balance with the new systems on:** all 59 line-ups that were already in the rotation (including this morning's three Viking ones) were re-checked with every system switched on, on their maps (which now include the eight new ones), with 18 fresh test battles each, and 25 got a new army size. The ones that still landed outside 35–65% got a second pass with 20 battles a step and a 24-battle check, and a few where the smooth score and the wins disagreed (Armored vs Snipers, Undead vs Troopers, Ninja Bots vs Sky Snipers, Sylvan vs Legion, Glitch vs Troopers) got a third pass steered by wins alone. Archers vs Knights swings a lot from battle to battle (72% and 29% in two checks at the same size), so it keeps its size.
- **All the new line-ups are on:** 54 one-on-one line-ups (each balanced by army-size bisection with every system and event on, then checked on fresh battles, 35–65% for the top army) and 8 three-way ones (no army winning more than about half of 24 fresh battles, on open ground). The rotation now has 113 one-on-one line-ups and 14 three-way ones. The Forbidden Army couldn't beat a Titan army at any size, so the peasants fight the skeleton horde instead. Two of the older three-way line-ups shifted with the systems on (Mages won 71% in Horde vs Elves vs Mages; Infantry 58% in Zombies vs Infantry vs Samurai) and were rebalanced, and Dragon vs Armored vs Mechs now stays on open ground (the dragon won 67% in the canyon). Creative match-ups (every second video) use every new troop and big unit too, balanced with test battles before each video.
- **Speed:** a full video of one of the heaviest new line-ups (Undead Legion vs Empire, lots of raised skeletons and cavalry) took 3 minutes 10 seconds to make on the 2-core test machine, and the first videos made on GitHub with the new code took about 2 minutes.
- **Tested:** old line-ups play out exactly as before when the systems are off (same winners, positions and timings, with and without the director); full battles of every new army type, one-on-one and three-way, on open ground and obstacle maps with every system and event on (no errors, no broken positions, every battle reaching an ending); still frames of every new troop, the moon and tide, the roots, darkness, the stampede, the Player's hand and the crate icons; short real renders of a new line-up, an old one and two creative ones (titles, descriptions and tags checked).
- Videos already posted don't change; the new things start with the next video. No preview videos were made.

## 2026-11-02 (autopilot)

- **Health:** uploads are fine. The last 20 runs all posted (the "cancelled" ones are spare scheduled starts skipped because a run was already going) and the newest videos are about 15 minutes apart. No line-ups were waiting to be balanced.
- **Not learned from views yet:** still no `stats/summary.md`, because the stats step is refused ("insufficient authentication scopes"). The `YT_API_KEY` secret is still missing.
- **New army type: Vikings** (medieval). Axe-swinging berserkers (45%) behind a wall of shield bearers (20%), spearmen stabbing from the second rank (20%) and a few archers (15%). Titles call them "Vikings" with an 🪓, e.g. `Samurai vs VIKINGS 🪓` or `125 Pirates vs 85 Vikings`. Vikings are only used when a line-up names them, so random old-style battles and older videos' seeds play out exactly as before.
- **Three new line-ups**, each balanced with test battles spread over every map and formation the line-up can get (army-size bisection with battle events on, 12 battles a step, then 24 fresh battles):
  - **Vikings vs Knights:** Vikings won 100% at equal size, so the knights get 33% more troops; top side now wins 46%.
  - **Samurai vs Vikings:** Vikings are 6.5% smaller; samurai win 58%.
  - **Pirates vs Vikings** (sea raiders vs sea raiders): Vikings are 4% smaller; pirates win 58%.
  The rotation now has 59 line-ups.
- **Tested:** old line-ups and random battles play out exactly the same as before the change (same winner, same ending time, same troops left); full 60-second battles of every new line-up on obstacle maps (ruins, forest, city, enchanted, rocks, bombed, trenches) plus two untouched line-ups: no errors, every battle reached an ending, troops stuck on walls at most 0.01% of the time; stills at 10 seconds of all three new line-ups look right; short real renders with good titles, descriptions and tags. No preview videos.
- **Noticed, left alone:** line-ups between two old genres that aren't custom teams (Samurai vs Vikings, Pirates vs Vikings, Vampires vs Samurai and others) show "DREAM TEAM BATTLE" under the logo, a label meant for the invented custom teams. It's harmless, so I didn't change the title code today.
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Videos already posted don't change.

## 2026-11-01 (evening): three-way battles, better titles

- **Three-way battles (1v1v1):** every fourth video is now three armies at once (the rest stay 1v1). They start at three points around the middle, each troop fights whichever enemy is closest, and the last army standing wins. The scoreboard shows three columns and a three-colour bar, drops land nearer whichever army is weakest, the director's shots follow all three, and the losers fall back toward their corners at the end. Colour trios like Red/Blue/Green, Orange/Purple/Cyan and friendly nation trios (Australia/New Zealand/UK, Brazil/Argentina/Spain, USA/UK/Brazil) are measured so no two of the three look alike. They use open ground or a new desert map, **canyon** (sandstone mesas). Half of them are three custom teams invented on the spot and balanced with test battles before rendering (in tests, no army won more than about half of 24 fresh battles); the other half use six hand-made three-way line-ups: Knights vs Orcs vs Robots, Zombies vs Infantry vs Samurai, Dragon vs Armored vs Mechs, Pirates vs Ninjas vs Archers, Vampires vs Troopers vs Knights and Horde vs Elves vs Mages. Each was balanced with 128 test battles and checked on 24 fresh ones: on open ground no army won more than 46%. Three of them leaned too far one way in the canyon, so they stay on open ground.
- **Titles rewritten from research on Shorts:** short hooks that fit before the feed cuts them off (about 40 characters), one or two emojis chosen for what's in the video, one or two words in CAPITALS, curiosity and outcome hints instead of plain questions, army sizes when they're a real promise, and no "#shorts" in the title. Titles name the armies instead of just the colours, for example `180 Zombies vs 90 Ninjas 🧟`, `150 Knights vs a DRAGON Army 🐉`, `🇬🇧 UK vs USA 🇺🇸`, `3 Armies, Only 1 SURVIVES 💀`, and sometimes lead with what really happened (`Won With Only 2 LEFT 😱`, `The MECH Went Down 🤖`). Every claim comes from that battle, and descriptions still say it's a simulation.
- **Tested:** old line-ups on open ground play out exactly as before; full three-way renders with the director (one took 4.6 minutes on a 2-core test machine, inside the 880-second gap); three-way balancing on 4 invented match-ups, checked on fresh battles. No preview videos.

## 2026-11-01 (midday): drop kinds, power-ups, weather, clickbait titles

- **Colours never look alike:** every colour pair is now measured for how different it looks (the main colour and the darker shade some troops use). Blue vs Purple was too close and is replaced by Purple vs Lime (and a new Blue vs Green); Belgium's yellow is lighter so it stands apart from the Netherlands' orange. Any pair under the limit (`minColourGap`) is skipped automatically, so this can't come back.
- **Six kinds of supply drop, two per battle:** crates land nearer the side that's behind (the leader can still steal them), so drops help comebacks instead of tipping the balance. Kinds: squad, med kit (heals that side), rage (hits 50% harder for 8 s), shield (half damage for 8 s), speed (35% faster for 8 s) and big unit (a giant, tank, dragon, mech or cannon). Each crate has its own colour, icon and parachute, and the boosts show on the troops (red-hot rings, blue bubbles, speed lines).
- **More weather and disasters:** besides meteors and airstrikes, battles can now get a lightning storm (any genre), a tornado that crosses the field flinging troops around, a blizzard that slows everyone, or an earthquake that cracks the ground open. Nine battles in ten get one.
- **Taller film bars** in slow-motion moments, so those moments stand out more.
- **Clickbait titles:** every fifth video gets a short, funny teaser title with no team names, hashtags or tags, picked from what really happened in that battle, such as "Won With Only 2 Left 😱", "The Biggest Comeback I've Ever Seen 😱" or "A Tornado Hit the Battlefield 🌪️".
- **Kill streaks and MVP:** "TRIPLE KILL", "RAMPAGE" and "UNSTOPPABLE" pop up over troops on a streak; the winner screen names the MVP and their kills, and the camera ends on them wearing a gold crown.
- **New robot look:** round armoured robots in the team colour with a steel chest plate, a domed head with one glowing eye, and piston fists that punch in turn (the old square ones are gone).
- **Ideas list:** `AUTOPILOT.md` now has a list of bigger ideas (cavalry, helicopters, boss troops, a volcano map, replays of the best kill and more) for the daily run to build one at a time.
- **Balance with the new events:** a sample of 14 line-ups (16 test battles each, open ground) gave the top side 31–81%, 58% on average; 12 of 14 sit inside 25–75%. Next autopilot run: re-check every line-up's balance with these events on and nudge the ones outside 35–65%.
- **Tested:** old line-ups on open ground without events play out exactly as before; 12 full battles with the director and every event on every map with no errors, each still ending at 60 s; stills of every crate kind, boost, hazard, the new robots and the MVP screen; short renders of a clickbait video and a creative one. No preview videos.

## 2026-11-01: real flags, faster rendering

- **Flags:** nation battles now show the real flag, not just its colours: beside each team's score at the top, on flag poles carried by about one troop in ten, in banners like "CANADA GRABS THE DROP · +4", and big above the winner's name at the end. All 16 nations are drawn: UK, USA, France, Germany, Italy, Brazil, Argentina, Canada, Spain, Portugal, Australia, New Zealand, Netherlands, Belgium, Sweden and Norway. The flags are looks only; battles play out the same.
- **Faster videos:** close-up frames were drawing the whole battlefield picture through the camera, which made videos take 3–6 minutes to make. Close-ups now copy only the part in view, and troops out of view are skipped. In tests a close-up frame dropped from about 126 ms to about 40 ms to draw. Battles are unchanged.

## 2026-11-01 (autopilot)

- **Health:** uploads are fine. The last 20 runs all posted (the few "cancelled" runs are spare scheduled starts skipped because a run was already going), and the newest videos are about 15 minutes apart.
- **20 line-ups switched on:** the 18 line-ups added yesterday evening (new genres, mixed teams, robots vs giant and so on) were never balanced, so they never came up in the rotation. Each one is now balanced with test battles (army-size bisection with battle events on, 12 battles a step, then a check of 16 fresh battles), spread over the maps and formations the line-up can get. The top side won 31–69% in the first checks; the three outside 35–65% (Pirates vs Buccaneers, Vampires vs Samurai, Zombies vs Swarm) got 16–20 extra test battles each and now sit at 45–56%. The rotation now has 56 line-ups instead of 36. A few swing hard with army size (Vampires vs Samurai went from 60% to 5% between 1.2x and 1.4x samurai), so a run of videos can lean one way. Zombies vs Swarm needs a swarm 2.7 times bigger (about 300 troops on screen), because every soldier the zombies kill joins them.
- **New troop: the vampire** (horror). Pale face, slicked-back black hair, red eyes, a black cape and a collar in the team colour. It is fast, and every bite heals it by half the damage it deals; its eyes flare and a red ring flashes when it feeds. Zombies can't turn it. New army type **Vampires** (vampires with zombies and skeletons), in two new line-ups: **Vampires vs Samurai** and **Knights vs Vampires**. Vampires can also turn up in creative match-ups (for example "Mega Vampires").
- **Not learned from views yet:** there is still no `stats/summary.md`. The stats step fails with "Request had insufficient authentication scopes", which means the `YT_API_KEY` secret is missing.
- **Tested:** old line-ups play out exactly as before (same winner and positions with and without today's change); full 60-second battles of the new line-ups on obstacle maps with no errors, all reaching an ending, with troops stuck on walls under 0.03% of the time; the director still fills exactly 60 seconds, with at least 3 seconds of winner outro in every test; stills of the vampires; short real renders of Knights vs Vampires and a creative "Giant Archers vs Mega Vampires" (titles, descriptions and tags fine). No preview videos.
- **Worth knowing:** making a video now takes about 3:40–4:10 on GitHub (the playbook aims for under 3 minutes). It's still well inside the 880-second gap, so posting isn't affected, but the director and creative balancing made it slower. I left it alone because speeding up the drawing code without watching a video is risky.
- **Playbook:** `AUTOPILOT.md` now says to look for line-ups still waiting to be balanced, and to run long test-battle jobs in short foreground steps (a background job was stopped partway through today).
- **Rellz:** add a `YT_API_KEY` secret (a YouTube Data API key from the same Google project) so the autopilot can start learning from views. Videos already posted don't change.

## 2026-10-31 (evening): director, new genres, creative match-ups, events, themed maps

- **Cinematic director (camera and slow motion):** videos now open on a close-up of the two front lines with film bars, show first blood in slow motion, fly in and slow time right before a giant, tank, dragon, mech or cannon falls, punch in on big blasts, follow troops on a killing spree with a kill counter, follow the last troop of a losing army to the end, and push in on the winners in the outro. It keeps the whole arena in view about half the fight. Time spent in slow motion is caught up gently afterwards, so every video still ends at exactly 60 seconds. The battle itself plays out the same as with a fixed camera.
- **New genres:** sci-fi (laser troopers, robots, rocket mechs), pirates (cutlass pirates, musketeers, cannons), horror (zombies that turn the troops they kill into zombies) and samurai (armoured samurai, ninjas that dodge shots). New army types: Troopers, Robots, Mechs, Pirates, Buccaneers, Zombies, Undead, Samurai, Ninjas.
- **Mixed-genre teams:** a side can now be a custom team mixing any troops and big units, for example "Spellguns" (wizards, riflemen and machine gunners + a tank) vs "Dragon Armor" (orcs and riflemen + 2 dragons and a tank).
- **Creative match-ups:** every second video is a brand-new match-up made up on the spot, two custom teams with names like "Storm Mages" or "Dragon Bones". Before rendering, each one is balanced with 48 quick test battles on its own map and formations. These videos get "dream team" titles with the team names.
- **18 new line-ups** in the rotation list (new genres against each other and against the old ones, plus four hand-made mixed teams). They join the rotation once balanced.
- **Battle events:** every battle has a supply drop: a plane (or a parachute crate in older eras) drops it on the middle line, troops race for it, and the first to reach it wins a squad. Most battles also get an airstrike called in by the side that's behind (an orbital strike in sci-fi), or a meteor shower, cannon barrage or lightning storm that hits both sides.
- **Themed maps:** forest (dark green, trees and bushes), bombed city (cracked asphalt, a road, ruined buildings, burning car wrecks) and fantasy land (violet ground, rune circle, crystals, giant toadstools, sparkles). Each has its own ground colour; the page around the arena stays the classic dark style.
- **Troops no longer get stuck on walls:** troops now path around obstacles toward their target, and shooters take cover beside or behind an obstacle only when they have a target in range, moving to find a clear shot when a wall is in the way. In test battles, time spent stuck against a wall dropped from 1–10% (worst on trenches and city) to about 0.1%. On open ground nothing changed.
- **More colours:** lime, teal, gold, silver, indigo and coral, in pairs like Gold vs Silver. **New friendly nation pairs:** Australia vs New Zealand, Netherlands vs Belgium, Sweden vs Norway.
- **More videos a day:** one post about every 880 seconds instead of every 900, so 98 a day instead of 96. YouTube's API allows 100 uploads a day per project, so this is as close to the limit as is safe. Getting around the limit with extra Google projects breaks YouTube's rules.
- **Tested:** old line-ups on open ground play out exactly as before; battles with and without the director end the same way; stills of every new troop, map, event and camera shot; short and full renders. No preview videos.

## 2026-10-31

- **Maps:** battles now rotate through five battlefields. `open`, `rocks` (boulders) and `ruins` (stone pillars and walls) can come up in any battle. `trenches` (sandbag lines and craters) and `city` (rooftops and crates) are for modern and old-vs-new battles. Obstacles block troops, bullets and arrows; grenades, shells and fireballs fly over them. Every map is the same for both sides.
- **Fantasy:** new troops (skeletons, orcs, elves, wizards with fireballs, and dragons that fly and breathe fire) and five new army types: Horde, Orcs, Elves, Mages, Dragon.
- **Old vs new:** line-ups can mix eras, for example Knights vs Infantry, Giant vs Tank and Dragon vs Armored. Titles use hooks like "Old vs New 🕰️".
- **Nations:** UK vs USA, UK vs France, Brazil vs Argentina, USA vs Canada, Germany vs Italy and Spain vs Portugal join the colour pairs. They use flag colours, flag emojis in titles, and an accent ring on every troop.
- **Bullets:** machine guns show a tracer on every third round, tracers are drawn in one pass, and a cap of 160 bullets in the air keeps busy firefights readable.
- **Stats:** every video's settings are logged to `videos.jsonl`, and view counts are fetched once a day into `stats/summary.md`. This needs a `YT_API_KEY` GitHub secret.
- **Autopilot:** a daily run follows `AUTOPILOT.md` to check health, learn from views, add one new thing a day, and log it here.
- **Testing:** test battles on every new map and era, plus nation teams. No stuck troops and no errors. The 12 new line-ups are marked "pending" and join the rotation once each is balanced.
- **Fantasy line-ups balanced and live:** Horde vs Elves, Orcs vs Mages, Dragon vs Orcs, Elves vs Orcs, Mages vs Horde and Dragon vs Knights. With equal army sizes one side won 90–100% of test battles; with tuned sizes the top side wins 40–65%. 
- **Old-vs-new line-ups balanced and live:** Knights vs Infantry, Armored vs Giant, Archers vs Snipers, Dragon vs Armored, Swarm vs Assault and Horde vs Infantry. The top side now wins 45–60% of test battles. These swing hard with army size (Knights vs Infantry went from 80% to 25% between 6% and 10% extra infantry), so a run of videos can still lean one way. All 36 line-ups are now in the rotation.
