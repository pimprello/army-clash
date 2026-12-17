// Renders one Army Clash Short (team colours from rules.json): 1080x1920 (or 2160x3840 with rules.video.scale 2), 60 fps, H.264 + AAC sound.
// The battle is paced to end close to rules.video.fightSeconds, and the video ends rules.video.outroSeconds after it does.
// Output: out/army-clash.mp4 and out/meta.json (title, description and tags for the upload).
'use strict';
// (2026-12-06) the long's big moments (broadcast.js lower thirds), for the crowd's roar under each (ambience.js)
const BC_MOMENTS = [];
// (2026-12-06) a heartbeat under the music while it's neck and neck late on (ambience.js heartbeat/tension; rules.tension)
const HBR = [];
const { createCanvas, registerFont } = require('canvas');
const GRADE_VF = (() => { try { const g = (require('./rules.json').video || {}).grade || {}; const sat = g.saturation ?? 1.4, con = g.contrast ?? 1.06, gam = g.gamma ?? 0.97;
  return sat === 1 && con === 1 && gam === 1 ? '' : `,eq=saturation=${sat}:contrast=${con}:gamma=${gam}`; } catch (e) { return ''; } })();
const { spawn } = require('child_process');
const POST = require('./post.js');
const { once } = require('events');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

registerFont(path.join(__dirname, 'fonts/BarlowCondensed-ExtraBoldItalic.ttf'), { family: 'Barlow Condensed', weight: '800', style: 'italic' });
registerFont(path.join(__dirname, 'fonts/BarlowCondensed-Bold.ttf'), { family: 'Barlow Condensed', weight: '700', style: 'normal' });

const RVB = require('./engine.js');
const CO = require('./coldopen.js');
const AR = RVB.AR;
const C = require('./creative.js');
const { makeTitle, nounOf } = require('./titles.js');
const SEO = require('./seo.js');   // (2026-12-12: titles, descriptions, tags and hashtags to what gets videos found and clicked)
const { Cliff } = require('./cliffhanger.js');
// (rules.ui.notch, Rellz 2026-11-21: "nothing in the UI should be in the top 190 px": the phone's notch and YouTube's top bar)
const NOTCH = !!(require('./rules.json').ui || {}).notch;
const chronicle = require('./chronicle.js');
const Music = require('./music.js');
const Commentary = require('./commentary.js');
const Narrate = require('./narrate.js');
const Titans = require('./titans.js');
const Fun = require('./fun.js');   // (2026-11-28) the fun layer: captions, reaction faces, prompts (looks and sound only)
const Ambience = require('./ambience.js');   // (2026-12-02) the quiet sound of the place under the music: sea, wind, forest, fire...
const Master = require('./master.js');   // (2026-12-02) the finishing pass for the sound: -14 LUFS, true peak, AAC 384k
const Eggs = require('./eggs.js');   // (2026-12-02) the Easter eggs hidden in the map: the golden duck and more (looks only)
// (2026-12-02) the places on this map where an Easter egg can hide (eggs.js): never in a rock, a tree, a wall, a fire or a puddle
// (except the ones that float in one), never under the armies' starting lines, tucked beside an obstacle when one is near (a real
// hiding place), in the middle part of the field the camera keeps in view (x 220-860), inside the part of the battlefield every
// phone shows: clear of the like/comment column and of the Shorts' prompt lane and poll below y 1110 on screen. The egg's own dice
// (R) only: never the battle's.
function armyEggPlaces(game) {
  const dy = (rules.ui && rules.ui.layout >= 2) ? -90 : 0, long = process.env.LONG === '1' && process.env.LONG_ONE === '1';
  const box = { x0: AR.x + 160, x1: AR.x + AR.w - 160, y0: AR.y + 40, y1: long ? AR.y + AR.h - 44 : Math.min(AR.y + AR.h - 44, 1110 - dy) };
  const start = (game.units || []).map(u => ({ x: u.x, y: u.y, r: u.r || 10 }));   // (where the troops stand before the charge)
  const obD = (o, x, y) => o.circle ? Math.hypot(x - o.x, y - o.y) - o.r : Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1));
  const free = (hab, x, y) => {
    if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1 || (!long && x > 845 && y + dy > 880)) return false;
    if ((game.obstacles || []).some(o => obD(o, x, y) < 18)) return false;
    for (const d of game.decor || []) {
      const r = Math.hypot(x - d.x, y - d.y);
      if (d.kind === 'fire' && r < d.r + 28) return false;
      if (hab !== 'puddle' && d.kind === 'puddle' && r < d.r + 14) return false;
      if (d.kind === 'crater' && r < d.r * 0.7) return false;
    }
    return true;
  };
  return {
    free,
    spot(hab, R) {
      if (hab === 'puddle') {
        const P = (game.decor || []).filter(d => d.kind === 'puddle' && d.r >= 22 && free('puddle', d.x, d.y) && !start.some(u => Math.hypot(u.x - d.x, u.y - d.y) < u.r + 30));
        if (!P.length) return null;
        const d = P[Math.floor(R() * P.length)];
        return { x: d.x + (R() - 0.5) * d.r * 0.35, y: d.y + (R() - 0.5) * d.r * 0.2 };
      }
      if (hab !== 'land') return null;
      let best = null, bs = -1;
      for (let i = 0; i < 60; i++) {
        const x = box.x0 + R() * (box.x1 - box.x0), y = box.y0 + R() * (box.y1 - box.y0);
        if (!free('land', x, y) || start.some(u => Math.hypot(u.x - x, u.y - y) < u.r + 34)) continue;
        let near = 1e9; for (const o of game.obstacles || []) near = Math.min(near, obD(o, x, y));
        const sc = (near < 48 ? 2 : 0) + R();
        if (sc > bs) { bs = sc; best = { x, y }; }
      }
      return best;
    },
  };
}
RVB.makeCanvas = (w, h) => createCanvas(w, h);

// rules.video.scale 2 = 4K: everything is laid out in 1080x1920 units and drawn at twice the size (not stretched up).
// 60 fps is YouTube's highest frame rate (anything faster is converted down on upload).
const FPS = 60, W = 1080, H = 1920, SR = 48000, RS = Math.max(1, Math.min(2, Number(process.env.SCALE || (JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).video || {}).scale || 1)));
RVB.RS = RS;
// Video length (rules.video): with outroSeconds set, the battle is paced to finish close to fightSeconds and the video ends
// outroSeconds after the battle does (the safety net calls time 2 s before SECS, so a video is never longer than SECS + 1;
// with the finale, rules.video.finale, the slow-motion final blow adds about 6 s more and there is no safety net).
// Without it, every video is exactly 60 seconds as before. SECS=<n> in the environment makes a short test clip of n seconds.
const VID = JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).video || {};
// (2026-12-01, the long-form video, LONG=1 LONG_ONE=1, Rellz: "dont make it 7 battles 1 vid long make it 1 long battle with visible
// and understandable progression it should be a different style video to shorts"): ONE long battle (rules.long.one: about six
// minutes) where both armies come in big waves of reinforcements, drawn as a 1920x1080 broadcast (broadcast.js): the battlefield
// in the middle, a phase timeline, each army's card, the strength graph, the event log, chapter cards and the result
const LG1 = (JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).long || {}).one || {}, LA1 = LG1.army || {};
const LONG1 = process.env.LONG === '1' && process.env.LONG_ONE === '1';
// (2026-12-17, Rellz: "it shouldn't be a compilation ... 1 very long landscape video with a storyline and cinematic throughout")
// the long as one film (cinema.js, rules.long.one.style 'cinema'; 'broadcast' = the old broadcast layout)
const CINE1 = LONG1 && (process.env.LONG_STYLE || LG1.style || 'cinema') === 'cinema';
const LFIGHT = Number(process.env.LONG_SECS || LA1.seconds || 360);
const OUTRO = process.env.SECS ? 0 : LONG1 ? (LG1.outroSeconds || 9) : VID.outroSeconds || 0;
const SECS = process.env.SECS ? Number(process.env.SECS) : OUTRO ? (LONG1 ? LFIGHT : (VID.fightSeconds || 60)) + OUTRO : 60;
// (the finale's slow motion adds up to about 8 s after the battle: rules.video.finale)
// (LONG=1: a long-form battle runs to its real ending, so it gets a minute more room)
// (the long battle: its close-ups in slow motion stretch it by about a third, so it gets half again its length)
const MAXFRAMES = FPS * (OUTRO ? (LONG1 ? Math.round(SECS * 1.5) + 40 : SECS + 16 + (process.env.LONG === '1' ? 60 : 0)) : SECS);
// the intro (rules.intro, Rellz 2026-11-15: "instead of the video starting right in the battle it should be a bit like the
// thumbnail and should be a few seconds giving context about who vs who"): a short title card before the battle
// (the long battle, Rellz 2026-12-02: "longs have nothing to do with shorts": no Shorts face-off; long.js opens it with its own title card)
const INTRO = (() => { const r = JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).intro || {}; return r.on && !LONG1 && (!process.env.SECS || process.env.INTRO === '1') ? Math.max(1, Math.min(4, r.seconds || 2.4)) : 0; })();
const INTRO_F = Math.round(INTRO * FPS), IN_S = INTRO_F / FPS;
// the charge (rules.charge, Rellz 2026-11-15: "make it like they arent fighting then a nice charge animation pops up with a voice
// saying charge like in a war and then they start running to eachother"): a stand-off before the battle, with both armies still
// in their lines, then CHARGE! and a war cry; the battle is not stepped during it, so it plays out exactly as before
const CHARGE = (() => { const r = JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).charge || {}; return r.on && (!process.env.SECS || process.env.CHARGE === '1') ? { len: Math.max(1.4, Math.min(4, r.seconds || 2.6)), at: Math.max(0.5, Math.min(2.5, r.shoutAt || 1.1)), voices: r.voices || 3 } : null; })();
const OUT = path.join(__dirname, 'out');
const seed = process.env.SEED ? Number(process.env.SEED) >>> 0 : crypto.randomBytes(4).readUInt32LE(0);

// Video rules live in rules.json (team colours, how often swordsmen appear). See RULES.md.
const rules = JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8'));
// (2026-11-29) the channel's own colour round the battlefield, like its profile picture and banner (rules.brand; engine.js background)
RVB.BRAND = rules.brand && rules.brand.on !== false && process.env.BRAND !== '0' ? rules.brand : null;
// (rules.atmos, 2026-12-01) the light over the battlefield: clouds' shadows, the sun, dust (atmos.js, the same in all three games)
RVB.ATMOS = rules.atmos && rules.atmos.on !== false && process.env.ATMOS !== '0' ? require('./atmos.js').create(seed, rules.atmos) : null;
// (rules.life, 2026-12-06) the living world over the battlefield: birds and their shadows, butterflies, leaves, embers, sand, bats,
// fireflies, seeds, motes, mist, rain rings... (life.js, the same in all three games; looks only, its own dice), made for each
// battle from its map the first time it is drawn (the picks' own snow isn't doubled; rain brings rings on the ground)
// (2026-12-08) lava that looks real (lava.js, the same file as Tower Clash's): engine.js drawLavaField / drawLavaOver; rules.video.lava false = the old flat look
RVB.LAVA = (rules.video || {}).lava !== false ? require('./lava.js') : null;
RVB.LIFE = rules.life && rules.life.on !== false && process.env.LIFE !== '0' ? (L => game => L.create((seed ^ (game.seed >>> 0)) >>> 0, Object.assign({}, rules.life, { map: game.opts.map, wind: RVB.ATMOS && RVB.ATMOS.wind, drop: game.pkWx === 'snow' ? ['snow'] : [], add: game.pkWx === 'rain' || game.weather === 'rain' ? ['ripples'] : [] })))(require('./life.js')) : null;
const pick = RVB.rng(seed ^ 0x5bd1e995);
function weighted(list) {
  const total = list.reduce((t, x) => t + (x.weight ?? 1), 0);
  let r = pick.next() * total;
  for (const x of list) if ((r -= x.weight ?? 1) <= 0) return x;
  return list[list.length - 1];
}
// Troop line-up: not random. Videos go through rules.matchups in order, one per video,
// using how many videos are already in uploads.md to know where we are in the list.
// every posted video so far (videos.jsonl): used for the tribes' history and as the starting size for on-the-spot tuning
const pastVideos = (() => { try { return fs.readFileSync(path.join(__dirname, 'videos.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } })();
const posted = fs.existsSync(path.join(__dirname, 'uploads.md'))
  ? (fs.readFileSync(path.join(__dirname, 'uploads.md'), 'utf8').match(/^\| \d{4}-/gm) || []).length : 0;
const forcedEarly = process.env.MATCHUP !== undefined && process.env.MATCHUP !== '';
// Three-way battles (1v1v1): every Nth video (rules.threeWay.every); the rest stay 1v1. THREE=1 forces one.
const tw = rules.threeWay || {};
const three = process.env.THREE === '1' || (!forcedEarly && !LONG1 && (tw.every || 0) > 1 && posted % tw.every === 1);   // (the long battle is always one army against one)
// Two teams must never look alike: a pair (or trio) whose colours are too close (rules.minColourGap, CIEDE2000) is skipped.
const minGap = rules.minColourGap ?? 30;
const gapOk = names => names.every((a, i) => names.every((b, j) => j <= i || RVB.colourGap(a, b) >= minGap));
let pair;
if (three) {
  const okTrios = (tw.teamTriples || [{ teams: ['RED', 'BLUE', 'GREEN'] }]).filter(p => gapOk(p.teams));
  pair = weighted(okTrios.length ? okTrios : [{ teams: ['RED', 'BLUE', 'GREEN'] }]).teams.slice();
  const k = Math.floor(pick.next() * 3); pair.push(...pair.splice(0, k));
} else {
  const okPairs = rules.teamPairs.filter(p => gapOk(p.teams));
  pair = weighted(okPairs.length ? okPairs : rules.teamPairs).teams.slice();
  if (pick.next() < 0.5) pair.reverse();
}
RVB.setTeams(pair[0], pair[1], pair[2]);
// the roster (rules.roster): with it on, line-ups built around a retired troop leave the rotation
const roster = rules.roster && rules.roster.on ? rules.roster : null;
const retiredSide = d => !!roster && (typeof d === 'string' ? RVB.docRetired(d) : d && typeof d === 'object' && Object.keys(d.mix || {}).concat(d.heavy || []).some(k => RVB.RETIRED.includes(k)));
// line-ups marked "pending" are still being balanced and stay out of the rotation until then
const matchups = (rules.matchups || []).filter(m => !m.pending && !retiredSide(m.top) && !retiredSide(m.bottom));
// Creative slots: every Nth video (rules.creative.every) is a brand-new match-up invented from the seed, balanced on the spot.
// MATCHUP=<n> forces line-up n from the list; WILD=1 forces a creative one.
const creative = rules.creative || {};
const every = creative.every || 0;
const forced = process.env.MATCHUP !== undefined && process.env.MATCHUP !== '';
const slot = forced ? Number(process.env.MATCHUP) : posted;
// Clickbait specials (rules.specials, specials.js, Rellz 2026-11-28: "make more clickbait videos"): every Nth video is a hand-made
// dream match-up with its own title (zombies vs pirates, robots vs knights...), balanced on the spot like a creative one.
// SPECIAL=<id> forces one. Never on a three-way slot. Off (rules.specials.on false) = old seeds unchanged.
const SPECIALS = require('./specials.js'), spc = rules.specials || {};
const special = process.env.SPECIAL ? SPECIALS.find(x => x.id === process.env.SPECIAL) || null
  : !forced && !three && spc.on && spc.every > 1 && slot % spc.every === (spc.offset ?? 0) ? SPECIALS[Math.floor(slot / spc.every) % SPECIALS.length] : null;
if (special) console.log(`Special: ${special.id}`);
const wild = !!special || process.env.WILD === '1' || (!forced && every > 1 && slot % every === every - 1);
const listSlot = forced || every < 2 ? slot : slot - Math.floor((slot + 1) / every);
// three-way: alternate between the hand-made three-way line-ups and invented ones
const lineups3 = (tw.lineups || []).filter(m => !m.pending && !(m.three || m.sides || []).some(retiredSide));
const invent3 = three && (process.env.WILD === '1' || Math.floor(posted / Math.max(1, tw.every || 4)) % 2 === 1 || !lineups3.length);
// Intelligent combat (rules.combat): smaller armies, visible melee moves (parry, block, cleave, pierce, stun, dodge), fewer but harder
// bullets from rapid-fire guns, and a roster card at the start. Off when "on" is false, which keeps old seeds playing out as before.
const combat = rules.combat && rules.combat.on !== false ? rules.combat : null;
// freshness (rules.creative.fresh): invented match-ups pick the troops seen least in the last 150 videos (videos.jsonl "units"),
// so all 140+ troops, the new ones included, keep turning up
const fresh = (() => {
  if (!(rules.creative && rules.creative.fresh)) return undefined;
  const f = {};
  const docs = {}; for (const d of RVB.ALL_DOCTRINES()) docs[d.name] = d;
  const typesOf = side => (side && typeof side === 'object' ? Object.keys(side.mix || {}).concat(side.heavy || []) : docs[side] ? Object.keys(docs[side].mix || {}).concat(docs[side].heavy || []) : []);
  for (const v of pastVideos.slice(-150)) {
    // (older videos didn't save their troop types: work them out from the armies)
    const list = v.units || [...new Set([].concat(...(v.sides || v.armies || []).map(typesOf)))];
    for (const k of list) f[k] = (f[k] || 0) + 1;
  }
  return f;
})();
// Rellz's picks (rules.picks, 2026-11-16): 26 updates for all three games (new troops, spells, modes, weather, dusk, the MVP card,
// the commentator, the crowd and map music). PICKS=0 turns them off for a test; with them off every old seed plays as before.
const PK = rules.picks && rules.picks.on && process.env.PICKS !== '0' ? rules.picks : null;
const melee = Object.assign({}, combat && combat.creativeMelee ? { melee: combat.creativeMelee } : {}, fresh ? { fresh } : {}, roster ? { roster: true } : {}, PK && PK.troops !== false ? { picks: true } : {});
const mu0 = three
  ? (invent3 ? C.invent3(seed, melee) : lineups3[Math.floor(posted / Math.max(1, tw.every || 4) / 2) % lineups3.length])
  : special ? { top: special.top, bottom: special.bottom, wild: true } : wild ? C.invent(seed, melee) : matchups.length ? matchups[listSlot % matchups.length] : null;
// Battle modes (rules.modes, 1v1 only) and army skins (rules.skins, looks only) roll their own dice, so nothing else in the rotation moves.
// MODE=king|duel|heroes|mirror|hill|none and SKINS=neon,shadow force them.
const MR = RVB.rng((seed ^ 0x6D0DE5) >>> 0);
const modeRoll = MR.next(), sideRoll = MR.next(), skinRolls = [MR.next(), MR.next(), MR.next(), MR.next(), MR.next(), MR.next()];
const modeCfg = rules.modes || {};
// troop armies (a crowd of one kind) can be mirrored or made into a band of heroes; one-of-a-kind boss armies can't
const crowd = d => typeof d === 'string' && !!nounOf({ name: d }).count;
let mode = null, heroTeam = 0;
if (process.env.MODE) mode = process.env.MODE === 'none' ? null : process.env.MODE;
else if (combat && !three && modeCfg.shares && mu0) {
  const list = Object.entries(Object.assign({}, modeCfg.shares, PK && PK.modes ? PK.modes : {})), total = list.reduce((a, [, w]) => a + w, 0);
  let r = modeRoll * total;
  for (const [k, w] of list) if ((r -= w) <= 0) { mode = k; break; }
  if (mode === 'classic') mode = null;
  // (2026-11-29) a special's title promises its two armies ("Robots vs Knights"), so it never turns one of them into a single boss
  if (special && mode === 'boss') mode = null;
}
let mu = mu0;
if (mode === 'mirror') {
  // the same army on both sides (one of the two from this line-up), told apart by colour and skin
  const ok = wild ? [] : [0, 1].filter(i => crowd(i ? mu0.bottom : mu0.top));
  if (!ok.length && !process.env.MODE) mode = null;
  const s = ok.length ? ok[Math.floor(sideRoll * ok.length)] : 0, d = s ? mu0.bottom : mu0.top, tt = s ? mu0.bottomTroops : mu0.topTroops;
  if (mode) mu = { ...mu0, top: d, bottom: d, topTroops: tt, bottomTroops: tt, balance: 1, combatBalance: 1 };
}
if (mode === 'heroes') {
  // a small band of heroes (30% of the troops, each far stronger) against a full army
  const ok = wild ? [0, 1] : [0, 1].filter(i => crowd(i ? mu0.bottom : mu0.top));
  if (!ok.length && !process.env.MODE) mode = null;
  heroTeam = ok.length ? ok[Math.floor(sideRoll * ok.length)] : 0;
}
let skins;
if (process.env.SKINS) skins = process.env.SKINS.split(',').map(k => k || null);
else if (combat && rules.skins && (rules.skins.list || []).length) {
  const left = rules.skins.list.slice(), n = three ? 3 : 2, need = mode === 'mirror';
  skins = Array.from({ length: n }, (_, i) => (need || skinRolls[i * 2] < (rules.skins.chance ?? 0.3) ? left.splice(Math.floor(skinRolls[i * 2 + 1] * left.length), 1)[0] : null));
  if (!skins.some(Boolean)) skins = undefined;
}
const sides = !mu ? undefined : three ? mu.three : [mu.top, mu.bottom];
// era (genre) comes from the two sides: 'medieval', 'modern', 'fantasy', 'scifi', 'pirate', 'horror', 'samurai',
// 'mixed' when two army types come from different genres, 'wild' for teams that mix genres themselves
const eras = sides ? sides.map(x => RVB.eraOf(x)) : ['medieval', 'medieval'];
const custom = !!mu && sides.some(x => typeof x === 'object');
// two genres from different times (knights vs tanks) are an "old vs new" battle; other mixes (zombies vs infantry) count as wild match-ups
const OLD = ['medieval', 'fantasy', 'samurai', 'pirate'], NEW = ['modern', 'scifi'];
const oldVsNew = (OLD.includes(eras[0]) && NEW.includes(eras[1])) || (OLD.includes(eras[1]) && NEW.includes(eras[0]));
const era = three ? 'wild' : wild || (custom && !(eras[0] === eras[1] && eras[0] !== 'mixed')) ? 'wild' : eras[0] === eras[1] ? eras[0] : oldVsNew ? 'mixed' : 'wild';
// Formations also rotate, shifting by one each time the line-up list starts over, so pairings keep changing.
const forms = rules.formations || ['line'];
const shift = Math.floor(slot / Math.max(1, matchups.length));
const formations = [forms[(slot + shift) % forms.length], forms[(slot * 5 + 2 + shift) % forms.length]];
// Optional troops for this line-up, e.g. "troops": ["spearman", "healer"]; shares come from rules.troopShares.
const shares = rules.troopShares || {};
const troops = (mu && mu.troops) || [];
const shareOf = type => (troops.includes(type) ? (shares[type] ?? 0.12) : 0);
const swordsmen = shareOf('swordsman');
const crossbowmen = shareOf('crossbowman');
const extras = troops.filter(t => t !== 'swordsman' && t !== 'crossbowman').map(type => ({ type, share: shareOf(type) }));
// topTroops / bottomTroops give one side its own extra troops (any troop type, from any era)
const sideTroops = mu ? [mu.topTroops || [], mu.bottomTroops || []] : [[], []];
const extrasByTeam = sideTroops.some(l => l.length) ? sideTroops.map(l => extras.concat(l.map(type => ({ type, share: shares[type] ?? 0.12 })))) : undefined;
const doctrines = sides;
// balance: bottom army size relative to the top, tuned so each match-up is close to 50/50 (three-way: one size per army).
// (with intelligent combat on, a line-up's "combatBalance" is used: combat changes which side is stronger)
const balOf = m => (combat && m.combatBalance !== undefined ? m.combatBalance : m.balance);
const budgetMul = !mu ? undefined : three ? (balOf(mu) || [1, 1, 1]) : [1, balOf(mu) ?? 1];
// Maps rotate too, among the ones allowed for this era (see rules.maps; three-way battles use maps marked "three").
const mapList = three ? ((mu && mu.maps) || tw.maps || ['open']).map(name => ({ name })) : (rules.maps || [{ name: 'open' }]).filter(m => !m.eras || m.eras.includes(era));
// holiday specials (holiday.js, Rellz 2026-11-16): on a holiday the map that suits it is used when the line-up allows it
const Holiday = require('./holiday.js'), HOL = Holiday.of();
// (rules.mapsFresh, Rellz 2026-11-21: the new fun-park maps) until the given date, every few videos is on one of the newest maps
const MF = rules.mapsFresh, freshList = MF && MF.on && !three && new Date() < new Date(MF.until) ? mapList.filter(m => m.fresh) : [];
const freshMap = freshList.length && slot % (MF.every || 2) === 0 ? freshList[Math.floor(slot / (MF.every || 2)) % freshList.length].name : null;
const map = process.env.MAP || Holiday.map(HOL, mapList.map(m => m.name)) || freshMap || (mapList.length ? mapList[(slot * 7 + 3 + shift) % mapList.length].name : 'open');
fs.mkdirSync(OUT, { recursive: true });

function ffmpeg(args) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => {
    p.on('error', reject);
    p.on('close', code => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });
  return { p, done };
}

function writeWav(file, L, R, frames) {
  const buf = Buffer.alloc(44 + frames * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + frames * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(frames * 4, 40);
  for (let i = 0; i < frames; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

const titleCase = s => s.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');

async function main() {
  const t0 = Date.now();
  // teamStyles: a colour can have its own fighting style, e.g. ORANGE armies are mostly swordsmen.
  const styles = rules.teamStyles || {};
  // (colour styles are about medieval troops, so they're ignored in modern battles)
  const style = (name, i) => (!three && eras[i] === 'medieval' && !(doctrines && typeof doctrines[i] === 'object') ? styles[name] : null);
  const swordsmenByTeam = pair.map((name, i) => (style(name, i) && style(name, i).swordsmenShare !== undefined) ? style(name, i).swordsmenShare : swordsmen);
  // a style's budget scales that army's size so the style stays fair (tested over many battles)
  const bm = (budgetMul || [1, 1]).map((v, i) => v * ((style(pair[i], i) && style(pair[i], i).budget) || 1));
  // formationBudget: slightly smaller armies for formations that tested stronger than a line, bigger for weaker ones
  const fbud = rules.formationBudget || {};
  if (!three) formations.forEach((f, i) => { bm[i] *= fbud[f] ?? 1; });
  // battle events (rules.events): supply drops, airstrikes, meteor showers
  const events = Array.isArray(rules.events) && rules.events.length ? rules.events : undefined;
  const systems = rules.systems || {};
  // living tribes (rules.tribes): each army is made of tribes that earn, trade, forge and follow tactics; their history comes from past videos
  const tribesOn = rules.tribes && rules.tribes.on;
  const trbOpts = tribesOn ? { tribes: Object.assign({}, rules.tribes, { history: chronicle.history(pastVideos) }) } : {};
  const cmbOpts = combat ? { combat: { armySize: combat.armySize ?? 0.8, hp: combat.hp ?? 1, moves: combat.moves !== false, fewerBullets: combat.fewerBullets !== false, roster: combat.roster !== false, smart: !!combat.smart, buyIn: LONG1 ? null : combat.buyIn, duelStart: combat.duelStart }, mode: mode || undefined, skins, heroes: mode === 'heroes' ? heroTeam : undefined } : {};
  // (rules.video.calmCam, Rellz 2026-11-23) close-ups in slow motion, no fast-forward, the camera on the busiest fighting (camera and pace only)
  const CALM = VID.calmCam && VID.calmCam.on ? { slow: VID.calmCam.slow ?? 0.5, focus: !!VID.calmCam.focus } : null;
  // (the long battle: the pacing may hold the fighting back harder, down to rules.long.one.army.paceSlowest of its speed instead of
  // 15%, so a war of several minutes isn't over in two)
  const pacing = Object.assign(OUTRO ? { outroSecs: OUTRO, pace: VID.pace !== false && (LONG1 ? { slowest: LA1.paceSlowest ?? 0.05, gain: LA1.paceGain ?? 3 } : true) } : {}, VID.smooth ? { smooth: true } : {}, CALM ? { calmCam: CALM } : {}, VID.steadyCam && VID.steadyCam.on ? { steadyCam: true } : {} /* (2026-11-29: engine.js Director) */, (rules.ui || {}).tidy ? { tidy: true } : {}, (JSON.parse(fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')).ui || {}).inside ? { inside: true } : {}, VID.backdrop && VID.backdrop.on !== false ? { backdrop: VID.backdrop } : {} /* (2026-12-08: the living backdrop, engine.js drawBackdrop) */);
  const UIL = (rules.ui && rules.ui.layout) || 1; // 2 = the Shorts-safe layout (scoreboard on top, tribes strip above YouTube's title)
  // (the long battle) both armies, about three times a Short's, come in waves (engine.js longWaves)
  let LTOPK = 1;   // (the long battle's sizing: the top army's share, so the two sizes meet in the middle and the total stays the same)
  const LWV = LONG1 ? { at: LA1.waveAt || [0.12, 0.26, 0.4, 0.54, 0.68], share: LA1.waveShare || [0.2, 0.16, 0.16, 0.16, 0.16, 0.16] } : null, LK = LA1.budget || 3.2;
  const optsFor = mul => ({ ...(LONG1 ? { longWaves: LWV, budgetLo: 190 * LK, budgetHi: 215 * LK } : {}), ...(CHARGE && rules.cinematic !== false && process.env.CINEMATIC !== '0' ? { charge: true } : {}), target: SECS, fixedLength: SECS, weaponSfx: !!(rules.sound && rules.sound.weapons), ...pacing, swordsmen, crossbowmen, map, doctrines, budgetMul: three ? mul : [bm[0] * LTOPK, bm[1] * mul], swordsmenByTeam, extras, extrasByTeam, era, formations, events,
    teams: three ? 3 : 2, dream: !!(wild || custom || three), ...systems, ...cmbOpts, ...trbOpts, ...(UIL >= 2 ? { ui: UIL } : {}), ...(rules.ui && rules.ui.art >= 2 ? { art: rules.ui.art } : {}), ...(rules.ui && rules.ui.anim ? { anim: true } : {}), ...(rules.ui && rules.ui.shine && rules.ui.shine.on ? { shine: rules.ui.shine } : {}), ...(rules.world && rules.world.on ? { world: rules.world } : {}),
    // the roster, classes, minds and pathfinding (each off when its rule is off, which keeps old seeds playing out as before)
    ...(roster ? { roster } : {}), ...(rules.classes && rules.classes.on ? { classes: rules.classes } : {}), ...(rules.minds && rules.minds.on ? { minds: rules.minds } : {}),
    ...(rules.nav && rules.nav.on ? { nav: rules.nav } : {}),
    // two or three titans in every army and the graveyard spell (rules.titans), troops fed by their own element (rules.affinity)
    ...(rules.titans && rules.titans.on ? { titans: rules.titans } : {}), ...(rules.titanThrow && rules.titanThrow.on ? { titanThrow: rules.titanThrow } : {}), ...(rules.build && rules.build.on ? { build: rules.build } : {}), ...(rules.affinity && rules.affinity.on ? { affinity: rules.affinity } : {}),
    // the merchant's spell book (rules.spells), expendable small troops (rules.expendable), and the cleaner battlefield and remains (rules.ui)
    ...(rules.spells && rules.spells.on ? { spells: rules.spells } : {}), ...(rules.expendable && rules.expendable.on ? { expendable: rules.expendable } : {}),
    ...(rules.ui && rules.ui.clean ? { clean: true } : {}), ...(rules.ui && rules.ui.remains ? { remains: true } : {}),
    // screen notices never stack on top of each other (rules.ui.noStack; looks only)
    ...(rules.ui && rules.ui.noStack ? { noStack: true } : {}),
    // fewer words on screen at once (rules.ui.calm; looks only)
    ...(rules.ui && rules.ui.calm && rules.ui.calm.on ? { calm: { floats: rules.ui.calm.floats ?? 2, live: rules.ui.calm.live ?? 3 } } : {}),
    // blood first: splatter, pools and spattered fighters instead of sparks and smoke (rules.ui.blood; looks only)
    ...(rules.ui && rules.ui.blood && rules.ui.blood.on ? { blood: rules.ui.blood } : {}),
    // little people instead of circles and triangles (rules.ui.humans; looks only)
    ...(rules.ui && rules.ui.humans ? { humans: true } : {}), ...(rules.ui && rules.ui.cineClean ? { cineClean: true } : {}), ...(NOTCH ? { notch: true } : {}), ...(rules.ui && rules.ui.cineLook ? { cineLook: true } : {}), ...(rules.ui && rules.ui.noRings ? { noRings: true } : {}),
    // the picks, with the holiday (Christmas snow) and which side defends a siege or is the boss (the mode's own dice)
    ...(PK ? { picks: Object.assign({}, PK, { on: true, holiday: HOL ? HOL.key : null }), pkSide: sideRoll < 0.5 ? 0 : 1 } : {}),
    // real-life damage (rules.realism, Rellz 2026-11-21): deadly guns, black holes that erase, limping wounded (battle logic, no dice)
    ...(rules.realism && rules.realism.on && process.env.REALISM !== '0' ? { realism: rules.realism } : {}),
    // (2026-12-07, UPGRADES A041/A042/A044) wounded fall back to healers, troops step out of enemy fire, shooters focus titans
    ...(rules.logic && rules.logic.on !== false && process.env.LOGIC !== '0' ? { logic: rules.logic } : {}) });
  // a creative match-up is new, so balance it now with quick test battles on this map and these formations
  let wildMul = three ? bm.slice(0, 3) : 1, wildRate = null, tuned = null;
  // with intelligent combat on, every 1v1 battle is tuned on the spot with quick test battles (combat changes who is strong),
  // starting from the size the same line-up and mode ended up with last time (videos.jsonl), so it gets closer every time
  const sideName = d => (typeof d === 'object' ? d.name : d);
  const balKey = !three && !wild && mu ? `${sideName(mu.top)}|${sideName(mu.bottom)}|${mode || 'classic'}${mode === 'heroes' ? heroTeam : ''}` : null;
  if (combat && !three && mode !== 'mirror' && (combat.balanceSteps ?? 5) > 0) {
    let start = mode === 'heroes' ? ((modeCfg.heroStart || 1) ** (heroTeam ? -1 : 1)) : 1;
    try {
      const lines = pastVideos.slice().reverse();
      // (videos.jsonl keeps the bottom army's full size; it's turned back into a step on top of this line-up's size here,
      // so a later change to the line-up's combatBalance doesn't throw the start off)
      let near = null;
      const rel = v => (typeof v.balance === 'number' ? v.balance / (balOf(mu) ?? 1) : v.tuned);
      for (const ln of lines) {
        const v = ln; if (!balKey || !v.tuned || !v.balKey) continue;
        if (v.balKey === balKey) { near = rel(v); break; }
        // no video of this mode yet: the same line-up in another mode (not a last stand) is the next best start
        if (near === null && mode !== 'heroes' && v.balKey.startsWith(`${sideName(mu.top)}|${sideName(mu.bottom)}|`) && !v.balKey.includes('|heroes')) near = rel(v);
      }
      if (near !== null) start = near;
    } catch (e) { /* no history yet */ }
    // (TUNE_ONLY=1: pre-tune a line-up with more test battles and no time limit, print the result and stop; used to give new
    // line-ups a good starting size in rules.json before their first video)
    const pre = process.env.TUNE_ONLY === '1';
    const b = await C.tune(optsFor, { sims: pre ? Number(process.env.PRE_SIMS || 16) : combat.balanceBattles || 16, steps: pre ? Number(process.env.PRE_STEPS || 6) : combat.balanceSteps ?? 5, seed, start, spread: combat.balanceSpread || (mode === 'heroes' ? 2.6 : 2),
      maxMs: pre ? Infinity : (combat.balanceSeconds || 90) * 1000, log: console.log });
    wildMul = b.balance; wildRate = b.rate; tuned = b.balance;
    console.log(`Tuned ${balKey || 'creative match-up'}: bottom x${wildMul} on top of its usual size, top won ${(b.rate * 100).toFixed(0)}% of test battles (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    if (pre) { console.log('TUNE_RESULT ' + JSON.stringify({ top: sideName(mu.top), bottom: sideName(mu.bottom), mode: mode || 'classic', start: balOf(mu) ?? 1, tuned: b.balance, rate: b.rate })); process.exit(0); }
  } else if (combat && three && !invent3) {
    const b = await C.balance3(optsFor, { sims: tw.balanceBattles || 12, rounds: combat.balanceRounds3 || 4, seed, start: wildMul, log: console.log, maxMs: (combat.balanceSeconds || 90) * 1000 });
    wildMul = b.balance; wildRate = b.rates;
    console.log(`Three-way line-up ${sides.map(sideName).join(' vs ')}: sizes ${wildMul.join('/')} with combat on (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  } else if (three && invent3) {
    const b = await C.balance3(optsFor, { sims: tw.balanceBattles || 12, rounds: tw.balanceRounds || 6, seed, log: console.log, maxMs: (combat ? combat.balanceSeconds || 90 : 120) * 1000 });
    wildMul = b.balance; wildRate = b.rates;
    console.log(`Three-way creative match-up ${mu.three.map(x => x.name).join(' vs ')}: sizes ${wildMul.join('/')}, wins ${b.rates.map(x => (x * 100).toFixed(0) + '%').join('/')} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  } else if (wild && !three && !combat) {
    const b = await C.balance(optsFor, { sims: creative.balanceBattles || 8, steps: creative.balanceSteps || 6, seed, log: console.log });
    wildMul = b.balance; wildRate = b.rate;
    console.log(`Creative match-up ${mu.top.name} vs ${mu.bottom.name}: bottom army x${wildMul}, top won ${(b.rate * 100).toFixed(0)}% of test battles (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  // the cinematic director: camera moves, close-ups and slow motion (rules.cinematic, on unless set to false)
  const cinematic = rules.cinematic !== false && process.env.CINEMATIC !== '0';
  // the finale (rules.video.finale): play the battle through once without drawing to find exactly when and where the
  // final blow lands (the battle plays out the same both times), so the director can be there for it in slow motion
  let finale = null;
  // ----- the audition (rules.quality.audition): with only a few videos a day, every one has to be a great battle. The same
  // line-up, map and size is fought out headless with several sets of battle dice, each battle is scored for drama (a real
  // final blow near the end, a narrow win, the lead changing hands, a comeback, titans falling, spells and events), and the
  // best one is the one that gets filmed. Deterministic: the same seed always auditions and picks the same way. -----
  const AUD = (rules.quality || {}).audition || 0;
  const drama = (opts, bs) => {
    const g = new RVB.Army(bs, opts), dd = new RVB.Director(g, { seed: bs }); g.noLate = true;
    const n0 = [0, 1].map(t => Math.max(1, g.units.filter(u => u.team === t && !RVB.UNIT[u.type].uncounted).length));
    let lead = 0, changes = 0, worst = [0, 0], sec = 0;
    for (let k = 0; g.phase === 'fight' && k < MAXFRAMES * 3; k++) {
      dd.advance(1 / FPS); g.sfx.length = 0;
      if (g.fightT >= sec) { sec += 1; const f = [0, 1].map(t => g.units.filter(u => u.team === t && !u.dead && !RVB.UNIT[u.type].uncounted).length / n0[t]), d = f[0] - f[1];
        const L = d > 0.08 ? 1 : d < -0.08 ? -1 : 0; if (L && lead && L !== lead) changes++; if (L) lead = L; worst[0] = Math.max(worst[0], -d); worst[1] = Math.max(worst[1], d); }
    }
    const kill = g.endHow === 'kill', alive = [0, 1].map(t => g.units.filter(u => u.team === t && !u.dead && !RVB.UNIT[u.type].uncounted).length), w = alive[0] >= alive[1] ? 0 : 1;
    const titans = g.units.filter(u => u.dead && RVB.isTitan(u.type)).length, spells = g.sp3 ? (g.sp3.fx || []).filter(f => /heal|rage|yard|splash|grow|dome|tornado|quake/.test(f.kind)).length : 0;
    const score = (kill ? 3 : 0) + Math.min(changes, 4) * 0.5 + Math.min(worst[w], 0.5) * 4 + (1 - alive[w] / n0[w]) * 1.5 + Math.min(titans, 4) * 0.25 + Math.min(spells, 6) * 0.12 - Math.abs(g.fightT - (VID.fightSeconds || 60) + 2) * 0.15;
    return { score, kill, changes, comeback: worst[w], left: alive[w], titans, spells, end: g.fightT };
  };
  let bseed = seed;
  if (AUD > 1 && process.env.AUDITION !== '0') {
    const ta = Date.now(), opts = optsFor(wildMul); let best = null;
    for (let k = 0; k < AUD; k++) {
      const bs = k ? (Math.imul(seed ^ 0x0A0D17, k * 2654435761) ^ (k << 16)) >>> 0 : seed, r = drama(opts, bs);
      console.log(`  audition ${k + 1}/${AUD}: drama ${r.score.toFixed(2)} (${r.kill ? 'final blow' : 'time'} at ${r.end.toFixed(1)} s, ${r.changes} lead changes, comeback ${(r.comeback * 100).toFixed(0)}%, ${r.left} left, ${r.titans} titans fell, ${r.spells} spells)`);
      if (!best || r.score > best.score) best = { ...r, bs };
      if (Date.now() - ta > ((rules.quality || {}).auditionSeconds || 240) * 1000) break;
    }
    bseed = best.bs;
    console.log(`Audition: picked battle dice ${bseed} (drama ${best.score.toFixed(2)}) in ${((Date.now() - ta) / 1000).toFixed(0)} s`);
    if (process.env.AUDITION_ONLY === '1') process.exit(0);
  }
  // (rules.coldOpen) how much happens in every frame of the battle, for the cold open's moment: kills, titans falling, blasts,
  // big hits (the camera's shake), and how many each side has left (so the moment never shows who's winning)
  const CO_R = rules.coldOpen || {}, coldOn = CO_R.on !== false && !process.env.SECS && !LONG1;
  const coldHeat = coldOn ? { list: [], see(g) {
    const al = g.alive.reduce((a, b) => a + b, 0), kills = this.al === undefined ? 0 : Math.max(0, this.al - al); this.al = al;
    const ld = g.lastDeath, titan = ld && ld !== this.ld && RVB.isTitan(ld.type) ? 1 : 0; this.ld = ld;
    const nb = (g.booms || []).length, booms = Math.max(0, nb - (this.nb || 0)); this.nb = nb;
    if (g.phase === 'fight') this.list.push([g.fightT, kills * 2 + titan * 10 + booms * 1.5 + Math.min(20, g.shakeAmt || 0) * 0.08, [0, 1, 2].map(t => ((g.alive[t] || 0) + (g.reserve[t] || 0)) / Math.max(1, g.start[t] || 0))]);
  } } : null;
  // (2026-12-02, the long battle) a lopsided line-up would be over in a minute and a half (cowboys vs aliens: 92 s of a 360 s
  // battle, the beaten side's waves thrown in early one after another), so the long battle sizes the bottom army until the
  // battle lasts: headless runs, a stronger bottom army when the top wins too soon and a weaker one when it does, halving the
  // gap, keeping the run that ends closest to rules.long.one.army.endAt of its length (LONG_MUL=<x> skips it for a test)
  if (LONG1 && !three && typeof wildMul === 'number') {
    if (process.env.LONG_MUL) { const m = Number(process.env.LONG_MUL); LTOPK = 1 / Math.sqrt(m); wildMul *= Math.sqrt(m); }
    else {
      // (m is the bottom army's size against the top's: the bottom gets √m and the top 1/√m, so the armies don't grow overall)
      const tl = Date.now(), want = LFIGHT * (LA1.endAt ?? 0.88), runEnd = m => {
        LTOPK = 1 / Math.sqrt(m); const g = new RVB.Army(bseed, optsFor(wildMul0 * Math.sqrt(m))), d = new RVB.Director(g, { seed: bseed }); g.noLate = true;
        const n0 = [0, 1].map(i => (g.alive[i] || 0) + (g.reserve[i] || 0));
        for (let k = 0; g.phase === 'fight' && k < MAXFRAMES * 3; k++) { d.advance(1 / FPS); g.sfx.length = 0; }
        return { t: g.fightT, w: g.winner, n0 };
      };
      const wildMul0 = wildMul; let lo = null, hi = null, m = 1, best = null;
      for (let it = 0; it < (LA1.searches ?? 7); it++) {
        const r = runEnd(m), sc = Math.abs(r.t - want);
        if (!best || sc < best.sc) best = { m, sc, t: r.t };
        console.log(`Long battle: bottom army x${m.toFixed(3)} against the top (${r.n0.join(' vs ')} troops) ends at ${r.t.toFixed(1)} s, won by ${r.w === 0 ? 'the top' : r.w === 1 ? 'the bottom' : 'nobody'}`);
        if (r.t >= LFIGHT * (LA1.longEnough ?? 0.78) || (r.w !== 0 && r.w !== 1)) break;
        if (r.w === 0) lo = m; else hi = m;
        // (never past rules.long.one.army.maxSize either way: a line-up that needs more isn't a fair fight for a long battle,
        // and long.js tries another line-up instead)
        const MX = LA1.maxSize ?? 4, nm = lo != null && hi != null ? Math.sqrt(lo * hi) : lo != null ? m * 1.7 : m / 1.7;
        if (nm > MX * 1.0001 && m >= MX - 1e-6 || nm < 1 / MX / 1.0001 && m <= 1 / MX + 1e-6) break;
        m = Math.min(MX, Math.max(1 / MX, nm));
      }
      LTOPK = 1 / Math.sqrt(best.m); wildMul = wildMul0 * Math.sqrt(best.m);
      console.log(`Long battle: the bottom army x${best.m.toFixed(3)} against the top (top x${LTOPK.toFixed(3)}, bottom x${(wildMul / wildMul0).toFixed(3)}), ends at about ${best.t.toFixed(0)} s of ${LFIGHT} (searched in ${((Date.now() - tl) / 1000).toFixed(0)} s)`);
      if (process.env.LONG_SEARCH_ONLY === '1') { console.log('LONG_FIT ' + JSON.stringify({ m: +best.m.toFixed(4), t: +best.t.toFixed(1), of: LFIGHT })); process.exit(0); }
    }
  }
  if (cinematic && OUTRO && VID.finale !== false) {
    const tf = Date.now(), pre = new RVB.Army(bseed, optsFor(wildMul)), pd = new RVB.Director(pre, { seed: bseed });
    pre.noLate = true;
    for (let k = 0; pre.phase === 'fight' && k < MAXFRAMES * 3; k++) { pd.advance(1 / FPS); pre.sfx.length = 0; if (coldHeat) coldHeat.see(pre); }
    const d = pre.lastDeath || {}, kill = pre.endHow === 'kill';
    finale = { t: pre.fightT, how: kill ? 'kill' : 'time', uid: kill ? d.uid : 0, by: kill ? d.by : 0, x: d.x, y: d.y };
    if (coldHeat) { coldHeat.endT = pre.fightT; coldHeat.winner = pre.winner; }
    console.log(`Finale: the battle ends at ${pre.fightT.toFixed(2)} s by ${kill ? `the final blow on a ${d.type}${d.byType ? ` by a ${d.byType}` : ''}` : 'time'} (found in ${((Date.now() - tf) / 1000).toFixed(0)} s)`);
  }
  if (process.env.DUMP_OPTS) { fs.writeFileSync(process.env.DUMP_OPTS, JSON.stringify({ bseed, opts: optsFor(wildMul) })); process.exit(0); }
  const game = new RVB.Army(bseed, optsFor(wildMul));
  // (the long battle, 2026-12-02: none of the Shorts' screen UI over the battlefield (scoreboard, banners, cards, strips, poll, outro);
  // only the world's own words stay: health bars, status marks, names, floating numbers. broadcast.js draws everything else. Looks only)
  if (LONG1) { game.noUi = true; game.worldUi = true; }
  // (2026-12-02, Rellz: "duck should be placed in the map like easter egg not on the screen more easter eggs") the Easter eggs
  // (eggs.js, the same in all three games): the golden duck and a few more secrets hidden IN the map, drawn in the world pass
  // with the map's obstacles, under the troops (engine.js eggsDraw); the description lists only the ones really on screen
  const EGR = rules.eggs || {};
  const EGG = EGR.on === false ? null : Eggs.create(Object.assign({ seed, self: 'army', n: LONG1 ? (EGR.long ?? 5) : (EGR.shorts ?? 3), holiday: HOL && HOL.key, map: game.opts.map, month: new Date().getUTCMonth(), night: game.mod === 'night' || !!game.pkDusk || ['graveyard', 'grave', 'haunted', 'swamp', 'shroom'].includes(game.opts.map),
    rainbow: EGR.rainbow, scale: EGR.scale ?? 1.15, T: SECS + 6, rs: RS, font: (sz, w = 800) => `${w} ${sz}px ${RVB.FONT || 'sans-serif'}`,
    // (where an egg counts as seen: the part of the frame every phone shows; in the long, the battlefield's window)
    area: LONG1 ? { x0: AR.x + 8, y0: AR.y - 90 + 8, x1: AR.x + AR.w - 8, y1: AR.y - 90 + AR.h - 8 } : undefined, column: !LONG1 }, armyEggPlaces(game)));
  if (EGG) game.eggsDraw = c => EGG.draw(c, game.eggT || 0, { hide: (x, y) => game.underLava(x, y) });
  // every troop type in this battle (saved in videos.jsonl, so freshness can pick the troops seen least)
  const unitsAtStart = [...new Set(game.units.filter(u => !RVB.UNIT[u.type].uncounted).map(u => u.type).concat(...(game.waves || []).flat().map(w => w.list || [])))];
  const director = cinematic ? new RVB.Director(game, { seed: bseed, finale }) : null;
  // (the long battle: no Shorts stand-off either; it opens straight on the broadcast. opts.charge stays as it was, so the battle and
  // the director's opening glide are the same)
  const CH_F = CHARGE && director && !LONG1 ? Math.round(CHARGE.len * FPS) : 0, CH_S = CH_F / FPS;
  const synth = new RVB.Synth(SR, MAXFRAMES / FPS + 4 + IN_S + CH_S + 6);
  synth.reset(bseed);
  synth.variety = (rules.sound && rules.sound.variety) || 0;   // rules.json: how much each sound's pitch and volume vary (0 = off)
  const canvas = createCanvas(W * RS, H * RS);
  const ctx = canvas.getContext('2d');
  // ----- (long-form, LONG_ONE=1) the broadcast (broadcast.js): one phase per wave of reinforcements (the headless run gave the
  // battle's length), and every frame the live state is read from the game (looks only: nothing here changes the battle) -----
  let BC = null, bcState = null, BC_T = LFIGHT, bcResultAt = null, bcPeakVt = null, bcWaves = 0, NRV = null;
  const TSQ = 1.25;   // (the film: the titans' lines are captions in speech marks, so they get the sped-up voice too)
  const bcPhases = [], bcChapters = [], bcStings = [], bcEvQ = [], bcSeenT = {}, bcSnap = [];
  const START0 = [0, 1].map(i => (game.alive[i] || 0) + (game.reserve[i] || 0)), STR0 = [0, 1].map(i => Math.max(1, game.strength(i)));
  const LNAME = i => (pair[i] === 'NEWZEALAND' ? 'NEW ZEALAND' : pair[i]), LARMY = i => String(RVB.docLabel(game.doc[i]) || '').toUpperCase();
  if (LONG1) {
    BC_T = Math.max(10, finale ? finale.t : LFIGHT);
    const ats = [...new Set([].concat(...game.waves.slice(0, 2).map(ws => ws.map(w => +w.at.toFixed(3)))))].sort((a, b) => a - b);
    const NAMES = LA1.names || ['THE VANGUARD', 'THE SECOND WAVE', 'THE THIRD WAVE', 'THE FOURTH WAVE', 'THE FIFTH WAVE', 'THE LAST WAVE', 'THE FINAL WAVE'];
    const cnt = at => [0, 1].map(tm => game.waves[tm].filter(w => Math.abs(w.at - at) < 1e-3).reduce((a, w) => a + w.list.length, 0));
    bcPhases.push({ name: NAMES[0], sub: `${game.alive[0]} ${LNAME(0)} VS ${game.alive[1]} ${LNAME(1)} · ${ats.length} WAVES OF REINFORCEMENTS TO COME`, t0: 0 });
    ats.forEach((at, k) => { if (at >= BC_T - 3) return; const c = cnt(at); bcPhases.push({ name: k === ats.length - 1 ? NAMES[NAMES.length - 2] || 'THE LAST WAVE' : NAMES[Math.min(k + 1, NAMES.length - 3)], sub: `REINFORCEMENTS: +${c[0]} ${LNAME(0)} · +${c[1]} ${LNAME(1)}`, kick: `WAVE ${k + 1} OF ${ats.length} INCOMING`, t0: at }); });
    if (game.pushAt && game.pushAt[0] < BC_T - 2 && game.pushAt[0] > (bcPhases[bcPhases.length - 1].t0 + 8)) bcPhases.push({ name: 'THE FINAL PUSH', sub: 'EVERY HIT COUNTS DOUBLE, THEN MORE', t0: game.pushAt[0] });
    bcPhases.forEach((ph, i) => { ph.t1 = i < bcPhases.length - 1 ? bcPhases[i + 1].t0 : BC_T; });
    bcWaves = bcPhases.filter(ph => /^REINFORCEMENTS/.test(ph.sub || '')).length;
    const dy = (rules.ui && rules.ui.layout >= 2) ? -90 : 0;
    const bcSides = [0, 1].map(i => ({ name: LARMY(i) || LNAME(i), short: LNAME(i), col: RVB.TEAMS[i].c }));
    if (CINE1) {
      // (cinema.js) the film's camera is the only camera: the vertical frame is drawn wide (the director keeps its own camera, put
      // back after each frame, and its slow motion), and the film's camera follows the fiercest fighting: the director's hotspot,
      // worked out afresh so the director itself is untouched
      let fcAt = -1, fcV = null;
      const focus = () => { if (game.phase !== 'fight' || !director) return fcV; if (fcAt === game.t) return fcV; fcAt = game.t; try { const p = RVB.Director.prototype.hotspot0.call(director); fcV = { x: p.x, y: p.y + dy }; } catch (e) { fcV = null; } return fcV; };
      const A1 = (s => s || 'THE ARMY')(LARMY(0) || LNAME(0)), B1 = (s => s || 'THE ARMY')(LARMY(1) || LNAME(1));
      // (narrate.js, 2026-12-17 evening) the captions spoken: sfx/speak.py makes each caption's own words as it comes up
      NRV = (LG1.voice || {}).on === false ? null : await Narrate.start({ game: 'army', out: OUT });
      BC = require('./cinema.js').create({ game: 'army-clash', src: { W, H, RS }, arena: [AR.x + 2, AR.y + dy + 2, AR.w - 4, AR.h - 4], phases: bcPhases, T: BC_T, sides: bcSides, focus,
        noClip: () => !!game.wNow || !!game._camOut, voice: NRV ? q => NRV.say(q) : null,
        title: { kicker: `A WAR IN ${require('./cinema.js').chapters(bcPhases.length)}`, big: `${A1} VS ${B1}`, sub: `${START0[0]} AGAINST ${START0[1]} · ${bcWaves} WAVES OF REINFORCEMENTS TO COME` },
        story: { open: [`AT DAWN, ${A1} AND ${B1} MEET ON THE FIELD`, `${bcWaves} WAVES OF REINFORCEMENTS WILL COME. THE LAST ARMY STANDING WINS`], dusk: 'THE SUN IS SETTING ON THE BATTLEFIELD', night: 'NIGHT FALLS. THE WAR IS NOT OVER YET' } });
    } else BC = require('./broadcast.js').create({ game: 'army-clash', src: { W, H, RS }, arena: [AR.x + 2, AR.y + dy + 2, AR.w - 4, AR.h - 4], phases: bcPhases, T: BC_T, sides: bcSides });
    // the battle's own news for the event log (its banners and the ticker; the same news twice is logged once)
    const ob = game.banner, os = game.say;
    game.banner = function (text, ...a) { if (text && this.phase === 'fight') bcEvQ.push({ text: String(text), col: a[0] }); return ob.call(this, text, ...a); };
    if (typeof os === 'function') game.say = function (text, team, ...a) { if (text && this.phase === 'fight') bcEvQ.push({ text: String(text), col: team != null && RVB.TEAMS[team] ? RVB.TEAMS[team].c : null, say: true }); return os.call(this, text, team, ...a); };
    const GOLDC = '#FFD23F', mm = require('./broadcast.js').mmss;
    let lastSay = -9;
    bcState = (mode, vt, hold) => {
      const g = game, t = mode === 'window' ? 0 : Math.min(g.fightT, BC_T), st = { mode, vt, t, hold };
      if (mode === 'window') {
        st.windowLeft = [{ text: 'ONE BATTLE · NO CUTS', small: true }, { text: LNAME(0), col: RVB.TEAMS[0].c }, { text: LARMY(0), big: true }, { text: `${START0[0]} TROOPS · ${bcWaves} WAVES`, small: true }];
        st.windowRight = [{ text: 'PICK A SIDE NOW', small: true }, { text: LNAME(1), col: RVB.TEAMS[1].c }, { text: LARMY(1), big: true }, { text: `${START0[1]} TROOPS · ${bcWaves} WAVES`, small: true }];
        return st;
      }
      const ids = [0, 1], field = ids.map(tm => g.alive[tm] || 0), res = ids.map(tm => g.reserve[tm] || 0), left = ids.map(tm => field[tm] + res[tm]);
      // (fallen: the engine's own count, as on its scoreboard and outro: everyone who started or joined, less those left)
      const str = ids.map(tm => g.strength(tm)), fallen = ids.map(tm => Math.max(0, (g.start[tm] || 0) + (g.gained ? g.gained[tm] || 0 : 0) - left[tm]));
      const tit = ids.map(tm => g.units.filter(u => u.team === tm && !u.dead && RVB.isTitan(u.type)).length + g.waves[tm].filter(w => !w.done).reduce((a, w) => a + w.list.filter(k => RVB.isTitan(k)).length, 0));
      st.sides = ids.map(tm => {
        const nx = g.waves[tm].find(w => !w.done);
        return { num: left[tm], label: 'TROOPS LEFT · FIGHTING + STILL TO COME', bar: Math.min(1, str[tm] / STR0[tm]), down: left[tm] === 0,
          sub: nx ? `NEXT WAVE: +${nx.list.length} TROOPS IN ${mm(Math.max(0, nx.at - g.fightT))}` : g.phase === 'fight' ? 'NO WAVES LEFT · EVERYONE IS IN' : 'THE BATTLE IS OVER',
          stats: [['ON THE FIELD', field[tm]], ['STILL TO COME', res[tm]], ['FALLEN', fallen[tm]], ['TITANS LEFT', tit[tm]]] };
      });
      st.share = [str[0] / Math.max(1e-6, str[0] + str[1])];
      st.events = [];
      while (bcEvQ.length) {
        const e = bcEvQ.shift(), key = e.text.replace(/[0-9]+/g, '#');
        if ((bcSeenT[key] ?? -99) > t - 4) continue;
        if (e.say && t - lastSay < 2.5) continue;
        bcSeenT[key] = t; if (e.say) lastSay = t;
        st.events.push({ t, text: e.text.toUpperCase().slice(0, 48), col: e.col || GOLDC });
      }
      st.callouts = [];
      if (t > 6) st.callouts.push({ id: 'stakes', title: `${START0[0] + START0[1]} TROOPS · ${bcPhases.length} PHASES`, lines: [`THEY COME IN WAVES: THE LAST ARMY STANDING WINS`, 'COMMENT YOUR PICK BEFORE THE END'], col: GOLDC, dur: 6 });
      if (t > BC_T * 0.5) st.callouts.push({ id: 'half', title: 'HALFWAY REPORT', lines: [`${LNAME(0)}: ${left[0]} LEFT · ${LNAME(1)}: ${left[1]} LEFT`, `${fallen[0] + fallen[1]} TROOPS HAVE FALLEN SO FAR`, `TITANS STILL STANDING: ${tit[0]} · ${tit[1]}`], col: '#7DD3FC', dur: 6.5 });
      // (2026-12-07, UPGRADES A098) a recap card at each new chapter: what each army lost in the phase that just ended (true numbers)
      { let pi = 0; bcPhases.forEach((p, i) => { if (t >= p.t0) pi = i; }); if (bcSnap[pi] === undefined) bcSnap[pi] = fallen.slice();
        const a = bcSnap[pi - 1], b = bcSnap[pi];
        if (pi >= 1 && a && g.phase === 'fight') { const d0 = Math.max(0, b[0] - a[0]), d1 = Math.max(0, b[1] - a[1]);
          st.callouts.push({ id: 'recap' + pi, title: `PHASE ${pi} RECAP`, lines: [`${LNAME(0)} LOST ${d0} · ${LNAME(1)} LOST ${d1}`, d0 === d1 ? 'AN EVEN PHASE: NEITHER SIDE GAINED GROUND' : `${LNAME(d0 < d1 ? 0 : 1)} CAME OUT OF IT AHEAD`], col: '#C4B5FD', dur: 5 }); } }
      if (t > BC_T * 0.8) st.callouts.push({ id: 'pick', title: 'LOCK IN YOUR PREDICTION', lines: ['THE LAST WAVES ARE IN', 'WHO WINS? COMMENT NOW'], col: '#FDA4AF', dur: 5 });
      st.onPhase = (pi, at) => { bcChapters.push({ name: bcPhases[pi].name, at }); bcStings.push([at, 'whoosh', 0.45], [at + 0.38, 'impact', 0.42]); };
      st.onMoment = at => { BC_MOMENTS.push(at); bcStings.push([at, 'whoosh', 0.3]); };   // (2026-12-02: a big moment's lower third slides in)
      if (g.phase !== 'fight') {
        if (bcResultAt == null) { bcResultAt = vt + 1.9; bcChapters.push({ name: 'The result', at: vt }); bcStings.push([vt + 2, 'tada', 0.4]); }
        const w = g.winner, ok = w === 0 || w === 1;
        st.result = { at: bcResultAt, kicker: `AFTER ${mm(BC_T)} OF WAR`, text: ok ? `${LNAME(w)} WINS!` : 'IT\'S A DRAW!', sub: ok ? `THE ${LARMY(w).replace(/^THE /, '')} OUTLAST THE ${LARMY(1 - w).replace(/^THE /, '')}` : 'NEITHER ARMY HAS ANYONE LEFT', col: ok ? RVB.TEAMS[w].c : GOLDC,
          // (2026-12-07, UPGRADES A106) the totals as FINAL STATS tiles under the card
          stats: [['TROOPS FELL', fallen[0] + fallen[1]], ['PHASES', bcPhases.length], ...(ok ? [[`${LNAME(w)} LEFT`, left[w]]] : []), ['BEST MULTI-KILL', g.mkBest >= 2 ? `x${g.mkBest}` : 'NONE']],
          cast: [0, 1].map(i => [LARMY(i) || LNAME(i), `${START0[i]} TROOPS + ${Math.max(0, (g.start[i] || 0) + (g.gained ? g.gained[i] || 0 : 0) - START0[i])} REINFORCEMENTS`]) };
      }
      return st;
    };
  }
  const OUTF = (mode, vt, hold) => (LONG1 && BC ? BC.frame(canvas, bcState(mode, vt, hold)) : canvas);

  const silent = path.join(OUT, 'video-only.mp4');
  const enc = ffmpeg([
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', LONG1 ? '1920x1080' : `${W * RS}x${H * RS}`, '-r', String(FPS), '-i', '-',
    // (2026-11-28, Rellz: "make it more saturated") a colour grade on the way out, the same in all three games: richer colour and
    // a touch more contrast (rules.video.grade; saturation 1 and contrast 1 = the old look). Looks only.
    // (2026-12-01, Rellz: "add post processing to make it look better") then the finishing pass (post.js, the same in all three
    // games): bloom, a filmic curve, the channel's grade, a vignette and a fine grain. rules.post.on false = the old chain exactly
    '-vf', LONG1 ? POST.vf(rules, 1920, 1080, GRADE_VF) : POST.vf(rules, W * RS, H * RS, GRADE_VF),
    // (constant 60 fps, every frame kept; a keyframe every 2 s; the bitrate cap scales with the picture)
    '-c:v', 'libx264', '-preset', (rules.quality || {}).preset || 'veryfast', '-crf', String((rules.quality || {}).crf || (RS > 1 ? 19 : 18)), '-maxrate', RS > 1 ? '45M' : '12M', '-bufsize', RS > 1 ? '90M' : '24M',
    '-profile:v', 'high', '-level', RS > 1 ? '5.2' : '4.2', '-g', String(FPS * 2), '-fps_mode', 'cfr',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-r', String(FPS), silent,
  ]);

  // the thumbnail (rules.thumbnail): each army's troops at the start, and the busiest even moment of the battle as its background
  const TH = rules.thumbnail || {};
  const thumbLists = TH.on ? [...Array(game.N).keys()].map(t => {
    const n = {};
    for (const u of game.units) if (u.team === t && !RVB.UNIT[u.type].uncounted) n[u.type] = (n[u.type] || 0) + 1;
    return Object.entries(n);
  }) : null;
  const thumbEnd = finale ? finale.t : 40;
  let thumbBg = null, thumbScore = -1;
  let nFrames = 0;
  // ----- music (rules.music, music.js): an original soundtrack written from the seed in this era's style, following the battle.
  // The camera punches in on the beat in the last seconds of the fight, and the outro fades into the opening frame so the
  // Short's replay loops seamlessly. (Looks and sound only: the battle is the same with or without it.)
  // (2026-11-29) a long-form battle never fades back into its first frame at the end: that's the Shorts' seamless loop
  const MU = Object.assign({}, rules.music || {}, process.env.LONG === '1' ? { loop: false } : {}), muOn = MU.on !== false;
  const muStyle = { ancient: 'ancient', medieval: 'ancient', fantasy: 'ancient', pirate: 'ancient', modern: 'modern', ww2: 'modern', scifi: 'scifi', future: 'scifi' }[era] || 'epic';
  // (rules.picks.mapMusic: the map's own sound on top of the era's style; festive at Christmas)
  const mp = muOn ? Music.plan(seed, muStyle, Object.assign(PK && PK.mapMusic !== false ? { map, festive: !!(HOL && HOL.key === 'christmas') } : {}, MU.human ? { human: true } : {})) : null, mtr = muOn ? Music.tracker() : null;
  let firstCv = null;
  const FIGHT_S = LONG1 ? LFIGHT : VID.fightSeconds || 60;
  // ----- the cold open (rules.coldOpen, coldopen.js: the same file in Army Clash, Tower Clash and Territory Clash; Rellz
  // 2026-11-17: "make an improved intro system for all 3 games"): the best few seconds of this very battle, full screen with no
  // scoreboard, cards or words, before the face-off. It punches in on the action, slows into the peak, lands it with an impact
  // frame, freezes, then rewinds back to the start and flashes into the face-off (see coldopen.js). Played on a copy of the
  // battle (looks only: the battle is the same with or without it). -----
  let CO_F = 0;
  if (coldHeat && cinematic) {
    const ct0 = Date.now();
    if (coldHeat.endT === undefined) { const pre = new RVB.Army(bseed, optsFor(wildMul)), pd = new RVB.Director(pre, { seed: bseed }); pre.noLate = true;
      for (let k = 0; pre.phase === 'fight' && k < MAXFRAMES * 3; k++) { pd.advance(1 / FPS); pre.sfx.length = 0; coldHeat.see(pre); } coldHeat.endT = pre.fightT; coldHeat.winner = pre.winner; }
    const H0 = coldHeat.list, win = coldHeat.winner ?? 0;
    // never a moment where the eventual winner is clearly ahead (the cold open mustn't hint at the result)
    const spoil = t => { const e = H0.find(q => q[0] >= t); if (!e) return true; const fr = e[2], mine = fr[win], best = Math.max(...fr.filter((_, k) => k !== win && k < game.N)); return mine > best + 0.35; };
    const peakT = CO.pick(H0, { endT: coldHeat.endT, minT: 8, tail: 4, spoil });
    if (peakT != null) {
      const CT = CO.make({ fps: FPS, seconds: CO_R.seconds || 3.4, rewind: CO_R.rewind !== false });
      const g3 = new RVB.Army(bseed, optsFor(wildMul)); g3.noLate = true; g3.fixedTicks = true; g3.tickAcc = 0; g3.camEv = [];
      if (EGG) g3.eggsDraw = c => EGG.draw(c, (g3.fightT || 0) + 6, { track: false, hide: (x, y) => g3.underLava(x, y) });   // (the eggs are in the flash-forward too, but it doesn't count as seeing them)
      const t0 = Math.max(4, peakT - CT.lead);
      let q = 0; while (g3.phase === 'fight' && g3.fightT < t0 && q < MAXFRAMES * 3) { g3.frame(1 / FPS); g3.sfx.length = 0; q++; }
      // where the action is at the peak (another copy run up to it), so the camera is already heading there
      const hot = g => RVB.Director.prototype.hotspot.call({ g, cx: AR.x + AR.w / 2, cy: AR.y + AR.h / 2 });
      let pk = null;
      { const g4 = new RVB.Army(bseed, optsFor(wildMul)); g4.noLate = true; g4.fixedTicks = true; g4.tickAcc = 0; g4.camEv = []; let k = 0;
        while (g4.phase === 'fight' && g4.fightT < peakT && k < MAXFRAMES * 3) { g4.frame(1 / FPS); g4.sfx.length = 0; k++; }
        if (g4.phase === 'fight') pk = hot(g4); }
      if (g3.phase === 'fight') {
        const KS = CO_R.sharp || 1.5, big = createCanvas(Math.round(W * RS * KS), Math.round(H * RS * KS)), bx = big.getContext('2d');
        const aim = f => { const a = hot(g3); if (!pk) return a; const w = Math.max(0, Math.min(1, 1 - Math.abs(f - CO.PEAK) / 0.5)) * 0.6 + 0.4; return { x: a.x + (pk.x - a.x) * w, y: a.y + (pk.y - a.y) * w }; };
        const a0 = aim(0); g3.cam = { x: a0.x, y: a0.y, z: 1.4 }; g3.noUi = true;
        const dy = (rules.ui && rules.ui.layout >= 2) ? -90 : 0, ins = 8, k2 = RS * KS;
        const crop = { sx: (AR.x + ins) * k2, sy: (AR.y + dy + ins) * k2, sw: (AR.w - ins * 2) * k2, sh: (AR.h - ins * 2) * k2 };
        const cold = new CO.ColdOpen(ctx, { fps: FPS, seconds: CT.seconds, rewind: CT.rewind, seed, hook: CO_R.hook });
        for (let j = 0; j < CT.n; j++) {
          const f = j / CT.n;
          if (CT.live(j)) {
            const fc = aim(f); g3.cam.x += (fc.x - g3.cam.x) * 0.07; g3.cam.y += (fc.y - g3.cam.y) * 0.07; g3.cam.z = 1.4 + 0.45 * Math.min(1, f / 0.5) * (2 - Math.min(1, f / 0.5));
            g3.floats.length = 0; g3.banners.length = 0;
            bx.setTransform(k2, 0, 0, k2, 0, 0); g3.draw(bx);
            cold.frame(j, big, crop);
          } else cold.frame(j, null, null);
          if (j === 0 && muOn && MU.loop !== false) { firstCv = createCanvas(W * RS, H * RS); firstCv.getContext('2d').drawImage(canvas, 0, 0); }
          if (process.env.COLD_STILLS && [3, Math.round(CT.n * 0.25), CT.peakJ, CT.peakJ + 2, Math.round(CT.n * 0.5), Math.round(CT.n * 0.7), Math.round(CT.n * 0.9), CT.n - 3].includes(j)) fs.writeFileSync(path.join(OUT, `still-cold-${String(j).padStart(3, '0')}.png`), canvas.toBuffer('image/png'));
          const frame = canvas.toBuffer('raw'); if (!enc.p.stdin.write(frame)) await once(enc.p.stdin, 'drain');
          nFrames++;
          if (CT.live(j)) { const sp = CT.speed(f); if (sp > 0) g3.frame(sp / FPS); for (const ev of g3.sfx) synth.play(ev, (j + 1) / FPS); g3.sfx.length = 0; }
        }
        CO.sounds(synth, 0, CT);
        CO_F = CT.n;
        console.log(`Cold open: ${CT.seconds.toFixed(1)} s, peak ${peakT.toFixed(1)} s into the battle, made in ${((Date.now() - ct0) / 1000).toFixed(0)} s`);
        if (process.env.COLD_ONLY) process.exit(0);
      }
    }
  }
  const CO_S = CO_F / FPS;
  // ----- the intro (rules.intro): the thumbnail's layout (logo, both armies' troops and counts, VS, WHO WINS?) over the
  // blurred opening battlefield, easing in with a slam, then a flash into the battle's first frame. Looks only: the battle
  // starts exactly as before, everything after it (sound, music, beat punches) is just shifted by the intro's length.
  // (2026-11-28) the face-off and the thumbnail say the same number as the scoreboard at the start (they used game.start, which
  // also counts units the scoreboard doesn't, e.g. a king: 32 vs 31 on screen); taken here, before a single tick
  const START_SHOWN = [0, 1, 2].map(i => { const n = ((game.alive || [])[i] || 0) + ((game.reserve || [])[i] || 0); return n > 0 ? n : (game.start || [])[i]; });
  const shownCount = i => START_SHOWN[i];
  if (INTRO_F && thumbLists) {
    const ids0 = three ? [0, 1, 2] : [0, 1];
    ctx.setTransform(RS, 0, 0, RS, 0, 0); game.draw(ctx);
    const battle0 = createCanvas(W * RS, H * RS); battle0.getContext('2d').drawImage(canvas, 0, 0);
    const bg1 = createCanvas(W, H); bg1.getContext('2d').drawImage(canvas, 0, 0, W, H);
    const nm = k => (k === 'NEWZEALAND' ? 'NEW ZEALAND' : k);
    const sides0 = ids0.map(i => ({ team: i, list: thumbLists[i] || [], label: RVB.docLabel(game.doc[i]), name: nm(pair[i]), count: shownCount(i) }));
    const tag0 = three ? '1 v 1 v 1' : game.mode && RVB.MODE_HOOK[game.mode] ? RVB.MODE_HOOK[game.mode].replace(/!$/, '') : '';
    const card = createCanvas(W * RS, H * RS), cc = card.getContext('2d'); cc.scale(RS, RS);
    game.drawThumb(cc, bg1, sides0, { tag: tag0 });
    const ease = x => 1 - Math.pow(1 - x, 3);
    // two armies: the electric face-off (faceoff.js, shared with Tower Clash; Rellz 2026-11-15 "a face off animated with
    // electricity"): each army's hero in a ring in its colour, a lightning seam between them, VS, then a flash into the battle
    const FO = sides0.length >= 2 ? require('./faceoff.js') : null;
    // the champions are drawn live every frame so they can square up and taunt each other (Rellz, 2026-11-15:
    // "the two main opponents are facing off/taunting each other for 3 seconds"): the hero's own attack animation,
    // driven by the pose faceoff.js hands back. The battle is not stepped during any of this.
    const foSides = FO ? sides0.map((sd, n) => {
      const hero = game.thumbPicks(sd.list).hero, U = hero && RVB.UNIT ? RVB.UNIT[hero] : null;
      const live = hero ? (c, r, pose) => {
        const ur = (U && U.r) || 14, sc = r * 0.7 / ur, flip = n % 2 === 1;
        const fake = { fake: true, type: hero, team: sd.team, r: ur, x: 0, y: 0, face: -Math.PI / 2 + 0.5, mface: -Math.PI / 2 + 0.5,
          vx: 0, vy: 0, gait: n * 2.3, lunge: pose.lunge || 0, swing: pose.swing || 0, hp: 1, max: 1, cd: 1,
          heads: (U && U.heads) || 0, bodies: [], souls: 0, decoyEnd: 99, look: 'illusion', lives: 1, muzzle: 0, flying: !!(U && U.flying) };
        c.save(); c.translate(0, r * 0.04); c.rotate(flip ? -pose.lean : pose.lean); c.scale(flip ? -sc : sc, sc);
        const t0 = game.t, f0 = game.fightT; game.t = pose.t; game.fightT = pose.t;
        try { game.drawBody(c, fake, 0, 0, RVB.TEAMS[sd.team], !!(U && U.sword)); } catch (e) { /* no portrait */ }
        game.t = t0; game.fightT = f0; c.restore();
      } : null;
      return { col: RVB.TEAMS[sd.team], name: sd.label, sub: sd.name, count: sd.count ? `×${sd.count}` : '', portrait: live };
    }) : null;
    const IN_STYLE = (process.env.INTRO_STYLE || (rules.intro || {}).style || 'lightning');
    const fo = FO ? { W, H, RS, seed, dur: IN_S, title: NOTCH ? null : 'ARMY CLASH', tag: tag0, question: 'WHO WINS?', sides: foSides, bg: bg1, battle0, style: IN_STYLE } : null;
    if (FO) FO.faceoffSounds(synth, IN_S, CO_S, IN_STYLE, foSides.length);
    else { synth.play({ type: 'boom', gain: 0.8 }, CO_S + 0.02); synth.play({ type: 'whoosh' }, CO_S + Math.max(0, IN_S - 0.35)); }
    for (let k = 0; k < INTRO_F; k++) {
      if (FO) {
        FO.drawFaceoff(ctx, k / FPS, fo);
        if (k === 0 && muOn && MU.loop !== false && !firstCv) { firstCv = createCanvas(W * RS, H * RS); firstCv.getContext('2d').drawImage(canvas, 0, 0); }
        if (process.env.INTRO_STILLS && [12, 60, 100, INTRO_F - 10].includes(k)) fs.writeFileSync(path.join(__dirname, 'out', `intro-${k}.png`), OUTF('window', CO_S + k / FPS).toBuffer('image/png'));
        const frame = OUTF('window', CO_S + k / FPS).toBuffer('raw'); if (!enc.p.stdin.write(frame)) await once(enc.p.stdin, 'drain');
        nFrames++; continue;
      }
      const t = k / FPS, z = 1.04 - 0.04 * ease(Math.min(1, t / 0.5)) + 0.025 * Math.max(0, t - 0.5) / IN_S;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05070D'; ctx.fillRect(0, 0, W * RS, H * RS);
      ctx.save(); ctx.translate(W * RS / 2, H * RS / 2); ctx.scale(z, z); ctx.drawImage(card, -W * RS / 2, -H * RS / 2); ctx.restore();
      // the last 0.35 s: a white flash that opens onto the battle's first frame
      const out = (t - (IN_S - 0.35)) / 0.35;
      if (out > 0) { ctx.globalAlpha = ease(Math.min(1, out)); ctx.drawImage(battle0, 0, 0); ctx.globalAlpha = Math.max(0, 0.55 * (1 - Math.abs(out - 0.35) / 0.35)); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W * RS, H * RS); ctx.globalAlpha = 1; }
      if (k === 0 && muOn && MU.loop !== false && !firstCv) { firstCv = createCanvas(W * RS, H * RS); firstCv.getContext('2d').drawImage(canvas, 0, 0); }
      const frame = OUTF('window', CO_S + k / FPS).toBuffer('raw');
      if (!enc.p.stdin.write(frame)) await once(enc.p.stdin, 'drain');
      nFrames++;
    }
    if (mtr) mtr.frame(CO_S + IN_S, game);
    console.log(`Intro: ${IN_S.toFixed(2)} s ${fo && fo.style !== 'lightning' ? fo.style : 'electric face-off'}`);
  }
  // ----- the charge (rules.charge): both armies hold their lines (breathing, under film bars, READY…) while the camera eases in,
  // then CHARGE! slams in with the commander's war cry, his army shouting it back and a roar; the troops hop on the spot, and the
  // battle starts as the word rushes at the camera. The battle is not stepped here; everything after is shifted by its length.
  const PRE = CO_S + (INTRO_F && thumbLists ? IN_S : 0);
  if (CH_F) {
    const at = CHARGE.at, len = CH_S, cam = game.cam, x0 = cam.x, y0 = cam.y;
    const sm = x => x * x * (3 - 2 * x);
    // sound: a war horn as the lines hold, a drum roll building to the shout, the shout (one of the war cries in sfx/, picked
    // by the seed), a big boom and a whoosh as the armies set off
    for (const [f, t, d] of [[98, 0.05, 0.75], [147, 0.42, 0.55]]) synth.voice(PRE + t, { dur: d + 0.5, gain: 0.11, attack: 0.09, partials: [1, 2, 3, 4, 5, 6].map(h => ({ f: f * h, f2: f * h * 1.012, a: 1 / h, decay: d * 0.9 })) });
    for (let tr = 0.15; tr < at - 0.02; tr += Math.max(0.035, 0.16 - tr * 0.11)) synth.voice(PRE + tr, { dur: 0.08, gain: 0.05 + 0.13 * (tr / at), noise: { a: 1, decay: 0.025, lp: 0.45, hp: true } });
    synth.play({ type: 'boom', gain: 1.1 }, PRE + at);
    synth.play({ type: 'whoosh' }, PRE + len - 0.3);
    try {
      const wav = fs.readFileSync(path.join(__dirname, 'sfx', `charge-${1 + (seed % CHARGE.voices)}.wav`));
      // a plain 16-bit PCM wav at the synth's own rate (sfx/make_charge.py writes them)
      let o = 12; while (o < wav.length - 8 && wav.toString('ascii', o, o + 4) !== 'data') o += 8 + wav.readUInt32LE(o + 4);
      const ch = wav.readUInt16LE(22), n = wav.readUInt32LE(o + 4) / 2 / ch, s0 = Math.round((PRE + at - 0.04) * SR), g = 0.95;
      for (let i = 0; i < n && s0 + i < synth.len; i++) { synth.L[s0 + i] += wav.readInt16LE(o + 8 + i * 2 * ch) / 32768 * g; synth.R[s0 + i] += wav.readInt16LE(o + 8 + (i * ch + ch - 1) * 2) / 32768 * g; }
    } catch (e) { console.log('Charge: no war cry (' + e.message + ')'); synth.play({ type: 'roar' }, PRE + at); }
    for (let k = 0; k < CH_F; k++) {
      const t = k / FPS, kk = t - at;
      // the camera: a slow push in on the two lines, a punch on the shout, a little shake with the roar
      const punch = kk > 0 ? 0.085 * Math.exp(-kk * 6) * Math.cos(kk * 14) + 0.03 * sm(Math.min(1, kk / 0.4)) : 0;
      cam.x = x0; cam.y = y0; cam.z = 1 + 0.05 * sm(Math.min(1, t / at)) + punch;
      const sh = kk > 0 ? 7 * Math.exp(-kk * 4) : 0; game.shakeX = Math.sin(t * 57) * sh; game.shakeY = Math.cos(t * 49) * sh;
      game.must = { t, at, len }; game.cine.bars = Math.min(1, t / at);
      game.eggT = PRE + t; ctx.setTransform(RS, 0, 0, RS, 0, 0); game.draw(ctx); game.drawCharge(ctx, game.must);
      if (process.env.CHARGE_STILLS && [10, Math.round(at * FPS) - 10, Math.round(at * FPS) + 4, Math.round(at * FPS) + 20, CH_F - 8].includes(k)) fs.writeFileSync(path.join(OUT, `charge-${k}.png`), OUTF('live', PRE + t, true).toBuffer('image/png'));
      const frame = OUTF('live', PRE + t, true).toBuffer('raw'); if (!enc.p.stdin.write(frame)) await once(enc.p.stdin, 'drain');
      nFrames++;
    }
    game.must = null; game.shakeX = 0; game.shakeY = 0; director.fromCam();
    if (mtr) mtr.frame(PRE + CH_S, game);
    console.log(`Charge: ${CH_S.toFixed(2)} s stand-off, CHARGE! at ${at.toFixed(2)} s`);
  }
  const OFF = PRE + CH_S;
  const pkCalls = [], pkCrowd = [];
  // (2026-12-08, Rellz: "create a sound profile for all titans ... in army clash ... they can talk") the titans talk: a speech bubble
  // over the titan and its own voice (titans.js, sfx/titans/): the first titan to strike taunts, one that has crushed three boasts,
  // one at half health shrugs it off, a falling one has its last words. At most rules.titanVoices.max lines a video, gap seconds
  // apart, one character at a time; the narrator makes way. Looks and sound only.
  const TVR = rules.titanVoices || {}, talkList = [];
  const TT = TVR.on === false ? null : Titans.talker({ font: (sz, w = 800) => `${w} ${sz}px ${RVB.FONT || 'sans-serif'}`, max: LONG1 ? (TVR.longMax ?? 10) : (TVR.max ?? 3), gap: LONG1 ? (TVR.longGap ?? 18) : (TVR.gap ?? 7), from: TVR.from ?? 1.5 });
  // (the titans' speech bubbles: the world's own words, over the bars and names, under the screen's UI; in the long too)
  game.drawWorldTop = c => { if (TT) TT.draw(c, game.fightT, u => ({ x: u.x, y: u.y - (u.r || 20) * 0.95, r: u.r || 20 }), RS); };
  const tSaid = { taunt: 0, kill: 0, hurt: 0, fall: 0 }, tCap = { taunt: 1, kill: 1, hurt: 1, fall: 2 }, tDead = new Set(), CLRq = rules.cliffhanger || {};
  const titanTalk = (i) => {
    if (!TT || game.phase !== 'fight') return;
    const T = game.fightT, q = finale ? finale.t - (CLRq.lead ?? 0.5) : null, cap = m => LONG1 ? 99 : tCap[m];
    const sayIt = (u, m, who = u.type) => {
      if (tSaid[m] >= cap(m)) return false;
      if (CINE1 && BC && BC.quiet && !BC.quiet()) return false;   // (the film: one voice at a time, a titan waits for a gap in the captions)
      const r = TT.say(u, who, m, T, (u.uid || 0) * 7 + (bseed % 97), LONG1 ? null : q); if (!r) return false;
      if (CINE1 && BC && BC.heard) BC.heard(who, r.plain || r.text, r.len / TSQ, (i + 1) / FPS + OFF);
      tSaid[m]++; console.log(`Titan: ${who} ${m} at ${T.toFixed(1)} s: ${r.text}`); talkList.push({ t: (i + 1) / FPS + OFF, file: r.file, len: r.len, pan: (u.x - (AR.x + AR.w / 2)) / 700 });
      return true;
    };
    for (const u of game.units) {
      if (u.team > 2 || !RVB.isTitan(u.type) || !Titans.has(u.type)) continue;
      if (u.dead) { if (!tDead.has(u)) { tDead.add(u); sayIt({ x: u.x, y: u.y, r: u.r, uid: u.uid, dead: true }, 'fall', u.type); } continue; }
      if (TT.busy(T)) return;
      if (!u._tk && (u.swing > 0 || (u.muzzle || 0) > 0.3 || (u.lunge || 0) > 0.1)) { u._tk = 1; if (sayIt(u, 'taunt')) return; }
      if ((u.kills || 0) >= 3 && !u._kk) { u._kk = 1; if (sayIt(u, 'kill')) return; }
      if (u.hp < u.max * 0.5 && !u._hk) { u._hk = 1; if (sayIt(u, 'hurt')) return; }
    }
  };
  // (2026-11-28, Rellz: "make the videos funnier ... prompts with context ... viewer retention") the fun layer (fun.js, the same in
  // all three games): comic captions with cartoon stings on big moments, reaction faces, a hidden golden duck to spot, and two
  // context prompts (find the duck; still sure about your pick?). Looks and sound only.
  const FU = rules.fun || {}, fEnd = Math.min(FIGHT_S, finale ? finale.t : FIGHT_S);
  if (EGG) EGG.duckWindow(OFF + 8, OFF + Math.max(12, fEnd * 0.85));   // (the duck wakes up once the fight is on, never in its last seconds)
  // (the long battle: none of the Shorts' fun layer, no captions, faces, duck or prompts; it only carries the broadcast's stings)
  const FUN = FU.on === false ? null : Fun.create({ seed, extrasOnly: LONG1, cues: pkCalls, font: (s, w = 800) => `${w} ${s}px ${RVB.FONT || 'sans-serif'}`, maxCaps: FU.maxCaps ?? 4, capGap: FU.capGap ?? 7,
    box: { x0: 130, y0: 460, x1: 950, y1: 1320 }, duck: { from: OFF + 8, to: OFF + Math.max(12, fEnd * 0.8) }, laneY: 1090 /* (2026-11-29: above the WHO WINS? poll, which sits at 1140-1300; at 1180 a prompt covered its top) */,
    guest: { self: 'army', from: OFF + 12, to: OFF + fEnd * 0.75, chance: process.env.FUN_GUEST === '1' ? 1 : undefined },   // (FUN_GUEST=1: always, for testing)
    prompts: [...(EGG && EGG.list.length ? [{ at: OFF + 1.2, dur: 3.2, text: 'SPOT THE HIDDEN EASTER EGGS', icon: 'egg' }] : []),
      // (2026-12-06, retention) a nudge to watch again: how many of the hidden eggs did you find? (no number: not every egg is always on screen)
      ...(EGG && EGG.list.length && !LONG1 ? [{ at: OFF + fEnd * 0.8, dur: 2.6, text: 'HOW MANY EGGS DID YOU FIND?', icon: 'egg', col: '#FDE68A' }] : []),
      { at: OFF + fEnd * 0.36, dur: 2.6, text: 'LIKE IF YOU\'RE ENJOYING THE BATTLE', icon: 'heart', col: '#FDA4AF' },
      { at: OFF + fEnd * 0.6, dur: 2.8, text: game.N === 3 ? 'STILL SURE WHO SURVIVES?' : 'STILL SURE ABOUT YOUR PICK?', col: '#7DD3FC' }] });
  let pkEndAt = null, landOutro = null;
  // the slow-motion replay of the final kill (rules.picks.replay): the last moments of the fight are kept at half size, and as the
  // battle ends they play again at half speed over the start of the outro, then fade back; the video is no longer for it
  const RP = PK && PK.replay !== false && !LONG1 ? { n: Math.round((PK.replaySecs ?? 0.8) * FPS), ring: [], at: -1, k: 0 } : null;
  let cliffed = false;
  const aHist = [], aEmo = [null, null], aLow = [false, false], aBehind = [null, null];
  let aComeback = false;
  let lastCall = false;   // (the fun layer's last-chance prompt)
  const bcKill = []; bcKill.best = 0; bcKill.thumb = -1; let bcThumbVt = null;
  for (let i = 0; i < MAXFRAMES; i++) {
    ctx.setTransform(RS, 0, 0, RS, 0, 0);
    const z0 = game.cam && game.cam.z, punch = muOn && MU.pulse !== false && game.cam && game.phase === 'fight' && game.fightT > FIGHT_S - 6 ? Music.pulse(mp, i / FPS + OFF) : 0;
    if (punch) game.cam.z = z0 * (1 + punch);
    game.eggT = i / FPS + OFF;
    const camKeep = game.cam;
    if (CINE1 && BC && BC.begin) { BC.begin(ctx, i / FPS + OFF); game.cam = { x: AR.x + AR.w / 2, y: AR.y + AR.h / 2, z: 1 }; }
    game.draw(ctx);
    game.cam = camKeep;
    // defensive reset: clear any leaked canvas state from draw() so overlays are never invisible
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (punch) game.cam.z = z0;
    if (muOn && MU.loop !== false && !LONG1) {   // (the Shorts' seamless loop; a long-form video doesn't loop)
      if (i === 0 && !firstCv) { firstCv = createCanvas(W * RS, H * RS); firstCv.getContext('2d').drawImage(canvas, 0, 0); }
      const left = game.phase === 'outro' && game.outroLen ? game.outroLen - game.outroT : 9;
      if (firstCv && left < 0.45 && !game.holdOutro) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, (0.45 - left) / 0.4); ctx.drawImage(firstCv, 0, 0); ctx.globalAlpha = 1; }
    }
    // between 30% and 60% of the fight, twice a second: lots of troops on both sides, and neither side clearly ahead
    if (TH.on && game.phase === 'fight' && i % 30 === 0 && game.fightT > thumbEnd * 0.3 && game.fightT < thumbEnd * 0.6) {
      const al = [...Array(game.N).keys()].map(t => game.alive[t]), lo = Math.min(...al), hi = Math.max(...al, 1);
      const sc = (lo / hi) * al.reduce((a, b) => a + b, 0);
      if (sc > thumbScore) { thumbScore = sc; thumbBg = thumbBg || createCanvas(W, H); thumbBg.getContext('2d').drawImage(canvas, 0, 0, W, H); }
    }
    if (RP) {
      if (game.phase === 'fight' && game.fightT > FIGHT_S * 0.5) {
        // keep the last few frames (half size; the oldest canvas is reused)
        const c = RP.ring.length >= RP.n ? RP.ring.shift() : createCanvas(W * RS / 2, H * RS / 2);
        c.getContext('2d').drawImage(canvas, 0, 0, W * RS / 2, H * RS / 2); RP.ring.push(c);
      } else if (game.phase === 'outro' && RP.ring.length >= 4) {
        if (RP.at < 0) RP.at = i;
        const k = i - RP.at, len = RP.ring.length * 2, fade = 8;
        if (k < len + fade) {
          // half speed (each kept frame twice), a slow push in, film bars and a REPLAY tag, then a fade back to the outro
          const f = RP.ring[Math.min(RP.ring.length - 1, k >> 1)], a = k < len ? 1 : 1 - (k - len) / fade, z = 1 + 0.06 * Math.min(1, k / len);
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
          ctx.drawImage(f, (W * RS - W * RS * z) / 2, (H * RS - H * RS * z) / 2, W * RS * z, H * RS * z);
          ctx.fillStyle = 'rgba(40,20,10,0.14)'; ctx.fillRect(0, 0, W * RS, H * RS);
          if (!(rules.ui && rules.ui.cineLook)) { const bar = 120 * RS; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W * RS, bar); ctx.fillRect(0, H * RS - bar, W * RS, bar); }
          ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.font = `800 54px ${RVB.FONT || 'sans-serif'}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          const tx = 70, ty = 66; ctx.fillStyle = '#E11D48'; ctx.beginPath(); ctx.arc(tx, ty, 13 * (0.75 + 0.25 * Math.cos(k * 0.35)), 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,11,20,0.9)'; ctx.strokeText('REPLAY', tx + 30, ty); ctx.fillStyle = '#FFFFFF'; ctx.fillText('REPLAY', tx + 30, ty);
          ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          if (k === 0) synth.play({ type: 'whoosh' }, (i + 0.5) / FPS + OFF);
        } else if (RP.ring.length) RP.ring.length = 0;
      }
    }
    if (FUN && game.phase === 'fight') {
      ctx.setTransform(RS, 0, 0, RS, 0, 0);
      // (2026-11-28, "make the videos funnier") the two armies react on the scoreboard: an army that loses a big chunk in a moment
      // pulls a shocked face by its count and the other one laughs; one down to its last three sweats it out (looks only)
      if (game.N === 2) {
        const tv = i / FPS + OFF, now = [0, 1].map(t => game.alive[t] || 0);
        aHist.push(now); if (aHist.length > 90) aHist.shift();
        const was = aHist[0];
        // (2026-11-28) a comeback: an army that was well behind (three quarters of the other's count or less) takes the lead by 3+
        // once in a video; the narrator and the captions get a 'comeback' cue (looks and sound only)
        for (let t = 0; t < 2; t++) { if (now[t] > 0 && now[t] <= now[1 - t] * 0.75) aBehind[t] = tv; }
        if (!aComeback) for (let t = 0; t < 2; t++) if (aBehind[t] != null && tv - aBehind[t] < 20 && now[t] >= now[1 - t] + 3) { aComeback = true; pkCalls.push({ t: tv, kind: 'comeback' }); }
        for (let t = 0; t < 2; t++) {
          if (was[t] - now[t] >= Math.max(6, was[t] * 0.18) && tv - (aEmo[t] ? aEmo[t].t : -9) > 4) { aEmo[t] = { t: tv, f: 'shock' }; if (!aEmo[1 - t] || tv - aEmo[1 - t].t > 1) aEmo[1 - t] = { t: tv, f: 'laugh' }; }
          if (now[t] > 0 && now[t] <= 3 && !aLow[t]) { aLow[t] = true; aEmo[t] = { t: tv, f: 'shock' }; }
          const e = aEmo[t];
          if (e && tv - e.t < 1.6 && !LONG1) { const k = (tv - e.t) / 1.6, pz = k < 0.12 ? 0.5 + 0.5 * k / 0.12 * 1.1 : 1; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 4); Fun.drawFace(ctx, e.f, t ? 700 : 380, 292 - 8 * Math.sin(k * Math.PI), 26 * pz); ctx.restore(); }
        }
      }
      // (with the calm camera the Short can run out of time before the finale: then the freeze comes when the director's clock hits FIGHT_S)
      if (!lastCall && ((finale && game.fightT >= finale.t - 7.5) || (CALM && director && director.t >= FIGHT_S - 7))) { lastCall = true; FUN.trigger({ text: process.env.LONG === '1' ? 'LOCK IN YOUR PICK NOW!' : 'LAST CHANCE TO LOCK IN YOUR PICK', dur: 2.6, col: '#FCA5A5' }, i / FPS + OFF); }
      // (quiet too while the roster strips are up: in a three-way they fill the top of the battlefield, where captions pop)
      // (2026-11-29) and the prompt lane waits while the WHO WINS? poll is up just under it (three cards stacked looked crowded)
      const pollOn = game.cmb && game.opts.guess !== false && game.phase === 'fight' && Math.abs(game.fightT - ((game.opts.guessAt ?? 12) + 1.9)) < 2.4;
      // (2026-11-30) and no new comic caption while a world event's big title is up in the middle of the battle, or about to be (a
      // test had ON A ROLL printed across SUPERSIZE): the title shows for its first 1.5 s, a caption lives 1.7 s
      const wtUp = !!game.wq && game.wq.some(e => { const t0 = e.t0 ?? e.at; return t0 !== undefined && game.fightT >= t0 - 1.8 && game.fightT < t0 + 1.6; });
      FUN.draw(ctx, i / FPS + OFF, { quiet: (!!finale && game.fightT > finale.t - 3) || (CALM && director && director.t >= FIGHT_S - 2.5) || (game.ui2 && game.rosterK && game.rosterK() > 0.05) || wtUp, hold: pollOn });
    }
    // (the long battle's teaser: the busiest two seconds in the middle of the battle, away from the cards over the battlefield)
    if (LONG1 && game.phase === 'fight') {
      const tot = game.alive[0] + game.reserve[0] + game.alive[1] + game.reserve[1], ft = game.fightT;
      bcKill.push([ft, Math.max(0, (bcKill.last ?? tot) - tot)]); bcKill.last = tot; while (bcKill.length && bcKill[0][0] < ft - 2) bcKill.shift();
      // (the teaser shows 2.2 s before to 3 s after this moment: never across a chapter band or a callout card)
      const clash = (a, b) => ft + 3.2 > a && ft - 2.4 < b, busy = bcPhases.some(ph => clash(ph.t0 - 0.2, ph.t0 + 3.4)) || clash(BC_T * 0.5, BC_T * 0.5 + 6.5) || clash(BC_T * 0.8, BC_T * 0.8 + 5.5) || clash(6, 12.5);
      if (ft > BC_T * 0.25 && ft < BC_T * 0.75 && !busy) { const k = bcKill.reduce((a, q) => a + q[1], 0); if (k > bcKill.best) { bcKill.best = k; bcPeakVt = i / FPS + OFF; } }
      // (the long's thumbnail: an even, busy moment early on, so the picture never hints at who wins)
      if (ft > Math.max(14, BC_T * 0.12) && ft < BC_T * 0.45 && i % 15 === 0 && !bcPhases.some(ph => ft > ph.t0 - 0.5 && ft < ph.t0 + 3.6)) { const s0 = game.strength(0), s1 = game.strength(1), sc = (1 - Math.min(1, Math.abs(s0 / Math.max(1e-6, s0 + s1) - 0.5) * 3)) * (game.alive[0] + game.alive[1]); if (sc > bcKill.thumb) { bcKill.thumb = sc; bcThumbVt = i / FPS + OFF; if (BC && BC.wantClean) BC.wantClean(); } }
    }
    const frame = OUTF('live', i / FPS + OFF).toBuffer('raw');
    if (!enc.p.stdin.write(frame)) await once(enc.p.stdin, 'drain');
    nFrames++;
    // ----- the cliffhanger ending (rules.cliffhanger, cliffhanger.js, the same in all three games; Rellz 2026-11-21: "instead of
    // fully ending and saying game over just end at the cliff hanger and say subscribe"): just before the final blow lands (the
    // finale already knows when), the picture freezes and the Short ends on WHO WINS?! and SUBSCRIBE TO SEE THE ENDING. The
    // battle is then played on to its end without drawing, so the titles, description and records still know what happened. -----
    const CLR = rules.cliffhanger || {};
    // (rules.video.calmCam: no fast-forward, so the Short may run out before the battle does; then it ends on the cliffhanger right there)
    const outOfTime = CALM && director && game.phase === 'fight' && director.t >= FIGHT_S;
    // (LONG=1: a battle for a long-form video, which plays to its real ending: no cliffhanger)
    if (CLR.on !== false && process.env.LONG !== '1' && game.phase === 'fight' && (outOfTime || (finale && game.fightT >= finale.t - (finale.how === 'kill' ? (CLR.lead ?? 0.5) : (CLR.leadTime ?? 1.5))))) {
      const still = createCanvas(W * RS, H * RS); still.getContext('2d').drawImage(canvas, 0, 0);
      const C = new Cliff({ W, H, RS, fps: FPS, seed: bseed, seconds: CLR.seconds || 3.4, question: game.N === 3 ? 'WHO SURVIVES?!' : 'WHO WINS?!', pick: pair.map(k => String(k).replace('NEWZEALAND', 'NEW ZEALAND').toUpperCase()).join(pair.length > 2 ? ', ' : ' OR ').replace(/, ([^,]*)$/, ' OR $1') + '?', cta: ['SUBSCRIBE', 'TO SEE THE ENDING'] });
      C.sounds(synth, (i + 1) / FPS + OFF);
      for (let j = 0; j < C.n; j++) { C.frame(ctx, j, still); const fr = canvas.toBuffer('raw'); if (!enc.p.stdin.write(fr)) await once(enc.p.stdin, 'drain'); nFrames++; }
      cliffed = true;
      for (let k = 0; !game.finished && k < MAXFRAMES * 3; k++) { if (director) director.advance(1 / FPS); else game.frame(1 / FPS); game.sfx.length = 0; }
      console.log(`cliffhanger: froze ${(finale.t - (game.lastFightT ?? game.fightT)).toFixed(2)} s before the end (${game.headline || ''})`);
      break;
    }
    // the video ends when the outro does (outroSeconds after the battle), or at the fixed length
    if (OUTRO && game.finished) break;
    if (director) director.advance(1 / FPS); else game.frame(1 / FPS);
    const off = OFF;
    for (const ev of game.sfx) {
      // the commentator's cues and the crowd's swells are kept for the mix after the battle (commentary.js)
      if (ev.type === 'pk_call') { pkCalls.push({ t: (i + 1) / FPS + off, kind: ev.kind }); continue; }
      if (ev.type === 'pk_crowd') { pkCrowd.push({ t: (i + 1) / FPS + off, k: ev.k || 1 }); continue; }
      if (ev.type === 'mk') { if (typeof FUN !== 'undefined' && FUN) FUN.sting((i + 1) / FPS + off, ev.n >= 4 ? 'airhorn' : 'impact', ev.n >= 4 ? 0.2 : 0.26); continue; }   // (2026-12-06: a multi-kill's sting)
      synth.play(ev, (i + 1) / FPS + off);
    }
    titanTalk(i);
    if (landOutro == null && game.phase !== 'fight') landOutro = (i + 1) / FPS + off;   // (the long's landscape layout hands back here)
    if (PK && game.phase !== 'fight' && pkEndAt == null && game.fightT > 1) { pkEndAt = (i + 1) / FPS + off; pkCalls.push({ t: pkEndAt, kind: 'end' }); }
    if (mtr) mtr.frame((i + 1) / FPS + off, game);
    if (i % 15 === 0 && game.phase === 'fight') HBR.push([(i + 1) / FPS + off, game.totals()]);
    game.sfx.length = 0;
    if ((i + 1) % (FPS * 6) === 0) console.log(`frame ${i + 1} (${((i + 1) / FPS).toFixed(0)} s of video) after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  const DUR = nFrames / FPS;
  enc.p.stdin.end();
  await enc.done;

  // Sound: the match's sound effects, soft-limited, exactly as long as the video.
  const frames = Math.round(SR * DUR);
  const gain = game.audioGain || 1;
  // the commentator and the crowd (rules.picks), into the effects before they're limited
  // (rules.picks.general, Rellz 2026-11-21: "make the voice sound like a war general and have a fade and blend in with the music")
  // the war general on a bus of its own, faded in and out, sent into a hall like the music's and landed on the beat; the music
  // dips smoothly under each line (music.js mix: voice, dips) instead of being chopped by the effects' ducking
  const GEN = PK && PK.general && PK.general.on ? PK.general : null, vBus = GEN ? { L: new Float32Array(synth.L.length), R: new Float32Array(synth.R.length) } : null, vDips = GEN ? [] : null;
  if (FUN) for (const [st0, nm, gn] of bcStings) FUN.sting(st0, nm, gn);   // (the long battle's chapter and result stings)
  if (PK && (PK.commentator !== false || PK.crowd !== false)) {
    // (the film, 2026-12-17 evening: its narrator speaks every caption, so the old commentator's lines stay out; the titans' lines
    // are mixed with the captions (narrate.js) and the stings and quacks that would land on a spoken line are dropped)
    const stingList = (FUN ? FUN.stings() : []).concat(EGG ? EGG.stings() : []), filmLines = CINE1 && BC && BC.spoken ? BC.spoken().concat(talkList.map(x => ({ t: x.t, len: x.len / TSQ, file: x.file }))) : null;
    const said = Commentary.mix(synth.L, synth.R, { sr: SR, cues: CINE1 ? [] : PK.commentator !== false ? pkCalls : [], crowd: pkCrowd, seed, startAt: OFF + 1, endAt: Math.min(DUR, (pkEndAt ?? DUR) + 2.5),
      bed: PK.crowd !== false ? (PK.crowdBed ?? 0.075) : 0, voice: GEN ? (GEN.voice ?? 0.7) : PK.voice ?? 0.62, max: LONG1 ? (LG1.calls ?? 7) : PK.maxCalls ?? 8, min: PK.minPrio ?? 0, hook: CINE1 ? null : PK.hookAt ?? null, stings: filmLines ? Narrate.clear(stingList, filmLines) : stingList, avoid: FUN && FUN.duck.rainbow ? ['hook-duck'] : [], guest: FUN && !CINE1 ? FUN.guest : null, gap: PK.callGap ?? 6, talk: CINE1 ? [] : talkList, talkGain: TVR.gain ?? 1,
      ...(GEN ? { lines: 'general', bus: vBus, fade: GEN.fade || [0.04, 0.25], wet: GEN.wet ?? 0.22, soft: !!GEN.soft, beat: mp && GEN.onBeat !== false ? mp.beat : 0, dips: vDips } : {}) });
    if (FUN && FUN.guest && !said.some(x => / guest$/.test(x))) FUN.dropGuest();   // (2026-11-29: no line, no claim of a guest)
    console.log(`Commentator: ${said.length ? said.join(', ') : 'quiet'}; crowd ${PK.crowd !== false ? `on, ${pkCrowd.length} swells` : 'off'}`);
  }
  const L = new Float32Array(frames), R = new Float32Array(frames);
  const vIn = vBus && !muOn ? vBus : null;   // (no music: the general goes straight in with the effects)
  for (let i = 0; i < frames; i++) { L[i] = Math.tanh((synth.L[i] + (vIn ? vIn.L[i] : 0)) * gain); R[i] = Math.tanh((synth.R[i] + (vIn ? vIn.R[i] : 0)) * gain); }
  let mixed = { L, R };
  if (muOn) {
    const cues = mtr.cues(), mus = Music.render(mp, { sr: SR, dur: DUR, cues });
    mixed = Music.mix(L, R, mus, { sr: SR, volume: MU.volume ?? 0.45, duck: MU.duck ?? 0.45, levels: MU.levels || null,
      ...(vBus ? { voice: { L: vBus.L.map(v => v * gain), R: vBus.R.map(v => v * gain) }, dips: vDips, dipDb: GEN.dipDb ?? -6 } : {}) });
    // (the cliffhanger: the sound fades away over the last moments instead of being cut off)
    if (cliffed) { const fo = Math.round(SR * 0.9); for (let k = 0; k < fo; k++) { const f = frames - fo + k, g = 1 - k / fo; if (f >= 0) { mixed.L[f] *= g * g; mixed.R[f] *= g * g; } } }
    console.log(`Music: ${muStyle}${mp.theme ? ` (${mp.theme} theme)` : ''}${mp.human ? ', human' : ''}, ${mp.bpm} bpm, the drop at ${mus.drop.toFixed(1)} s, the final hit at ${mus.fin.toFixed(1)} s`);
  }
  const wav = path.join(OUT, 'sound.wav');
  // (2026-12-02, Rellz: "more realistic and better audio quality") the sound of the place under everything (ambience.js, the
  // same in all three games: sea, wind, forest, fire, night, space), quiet: about 13 dB under the music
  // (2026-12-06) the heartbeat: neck and neck late on (Army: the top two sides within a few troops; Tower: the base under 25%; Territory: the top two kingdoms within a land or two)
  // (2026-12-06) the long's drum roll into the result card (ambience.js drumroll)
  if (LONG1 && typeof bcResultAt === 'number' && bcResultAt > 3) { try { Ambience.drumroll(mixed, SR, bcResultAt - 2.1, bcResultAt, -22); console.log(`Drum roll: ${(bcResultAt - 2.1).toFixed(1)} s`); } catch (e) { console.log('Drum roll skipped:', e.message); } }
  { const TN = rules.tension || {}; if (TN.heartbeat !== false && HBR.length > 8) { try {
    const t0 = HBR[0][0], t1 = HBR[HBR.length - 1][0], smp = HBR.map(([t, v]) => [t, (c => { const q = c.slice().sort((a, b) => b - a), a = q[0] || 0, b = q[1] || 0; return a + b >= 4 && b > 0 && a - b <= Math.max(2, 0.12 * (a + b)); })(v)]);
    const sp = Ambience.tension(smp, { after: t0 + (t1 - t0) * 0.6, before: t1 - 0.3, maxLen: TN.maxLen ?? 9 });
    if (sp) { Ambience.heartbeat(mixed, SR, sp.from, sp.to, TN.db ?? -24); console.log(`Heartbeat: ${sp.from.toFixed(1)}-${sp.to.toFixed(1)} s`); }
  } catch (e) { console.log('Heartbeat skipped:', e.message); } } }
  { const AMB = rules.ambience || {}; if (AMB.on !== false) { try { const wet = game.pkWx === 'rain' || game.weather === 'rain', b = Ambience.bed({ map: AMB.map || game.opts.map, seconds: frames / SR, sr: SR, seed: seed, level: AMB.level ?? -35, rain: wet, storm: wet || game.weather === 'bloodmoon' || game.weather === 'eclipse', night: game.mod === 'night' || !!game.pkDusk, nightFrom: game.mod === 'night' ? 0 : frames / SR * 0.62, ...(BC_MOMENTS.length ? { extras: ['crowd', 'murmur'], crowd: BC_MOMENTS.map(x => Math.max(0, x - 0.2)) } : {}) }); Ambience.addTo(mixed, b); console.log(`Ambience: ${b.kind}${b.extras && b.extras.length ? ' + ' + b.extras.join(', ') : ''}`); } catch (e) { console.log('Ambience skipped:', e.message); } } }
  // (narrate.js) the film's spoken captions, last: everything under each line dips, then the line; the sound captions' sounds
  if (CINE1 && BC && BC.spoken) { try {
    const film = BC.spoken().concat(talkList.map(x => ({ t: x.t, file: path.join(__dirname, 'sfx', x.file), len: x.len / TSQ, role: 'char', pan: x.pan, speed: TSQ, gain: (TVR.gain ?? 1) * 0.62 })));
    const said = Narrate.mix(mixed, SR, film, { seed, duck: (LG1.voice || {}).duck ?? -8 }); console.log(`Spoken captions: ${said.length} (${said.slice(0, 14).join(', ')}${said.length > 14 ? ' ...' : ''})`);
  } catch (e) { console.log('Spoken captions skipped:', e.message); } }
  if (NRV) NRV.stop();
  writeWav(wav, mixed.L, mixed.R, frames);

  const final = path.join(OUT, 'army-clash.mp4');
  // (2026-12-02, Rellz: "better audio quality and more professional") the finishing pass for the sound (master.js, the same in
  // all three games): a steady gain to -14 LUFS, peaks under -1.5 dBTP, AAC at 384 kb/s; the plain mix if it fails
  const MSR = rules.master || {}, mst = MSR.on === false ? { file: wav, ok: false } : Master.wav(wav, path.join(OUT, 'sound-master.wav'), { I: MSR.lufs, TP: MSR.truePeak });
  if (mst.ok) console.log(`Master: ${mst.before.I.toFixed(1)} LUFS, peak ${mst.before.TP.toFixed(1)} dBTP -> -14 LUFS (gain ${mst.gain.toFixed(1)} dB)`);
  await ffmpeg(['-i', silent, '-i', mst.file, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', ...Master.AAC, '-t', DUR.toFixed(3), '-movflags', '+faststart', final]).done;
  fs.rmSync(silent); fs.rmSync(wav); if (mst.ok) fs.rmSync(mst.file, { force: true });

  // nations keep their usual short names (UK, USA); colours are title-cased
  const NATION = { UK: 'UK', USA: 'USA', FRANCE: 'France', GERMANY: 'Germany', ITALY: 'Italy', BRAZIL: 'Brazil', ARGENTINA: 'Argentina', CANADA: 'Canada', SPAIN: 'Spain', PORTUGAL: 'Portugal',
    AUSTRALIA: 'Australia', NEWZEALAND: 'New Zealand', NETHERLANDS: 'Netherlands', BELGIUM: 'Belgium', SWEDEN: 'Sweden', NORWAY: 'Norway',
    DENMARK: 'Denmark', FINLAND: 'Finland' };
  const FLAG = { UK: '🇬🇧', USA: '🇺🇸', FRANCE: '🇫🇷', GERMANY: '🇩🇪', ITALY: '🇮🇹', BRAZIL: '🇧🇷', ARGENTINA: '🇦🇷', CANADA: '🇨🇦', SPAIN: '🇪🇸', PORTUGAL: '🇵🇹',
    AUSTRALIA: '🇦🇺', NEWZEALAND: '🇳🇿', NETHERLANDS: '🇳🇱', BELGIUM: '🇧🇪', SWEDEN: '🇸🇪', NORWAY: '🇳🇴',
    DENMARK: '🇩🇰', FINLAND: '🇫🇮' };
  const EMOJI = { RED: '🔴', BLUE: '🔵', GREEN: '🟢', PURPLE: '🟣', ORANGE: '🟠', YELLOW: '🟡', PINK: '🩷', CYAN: '🩵', WHITE: '⚪', BROWN: '🟤',
    LIME: '💚', TEAL: '🌊', GOLD: '🥇', SILVER: '🥈', INDIGO: '🫐', CORAL: '🪸', MAGENTA: '🔮', SKY: '☁️', MINT: '🌿', AMBER: '🍯', CRIMSON: '❤️',
    NAVY: '⚓', LAVENDER: '🪻', OLIVE: '🫒', ROSE: '🌹', SAND: '🏜️', ...FLAG };
  const teamName = k => NATION[k] || titleCase(k);
  const ns = pair.map(teamName), [n0, n1] = ns;
  const armyName = i => titleCase(RVB.docLabel(game.doc[i]));
  const red = `${n0} ${armyName(0)}`, blue = `${n1} ${armyName(1)}`;
  // Clickbait slots (rules.clickbait.every): a short teaser about something that really happened, with no team names, hashtags or tags.
  const cbEvery = (rules.clickbait && rules.clickbait.every) || 0;
  const clickbait = !special && (process.env.CLICKBAIT === '1' || (!forced && cbEvery > 1 && slot % cbEvery === Math.floor(cbEvery / 2)));
  const ids = three ? [0, 1, 2] : [0, 1];
  const Fx = game.facts || {};
  const tf = game.tribeFacts ? game.tribeFacts() : null;
  const skinNames = skins ? ids.map(i => (skins[i] && RVB.SKINS[skins[i]] ? RVB.SKINS[skins[i]].name : null)) : undefined;
  const nationBattle = pair.every(k => NATION[k]);
  const { title: title0, kind: titleKind0 } = makeTitle({ guest: !!(FUN && FUN.guest),
    cliff: cliffed,
    teams: pair, nations: nationBattle ? NATION : null, flags: FLAG, docs: game.doc, start: game.start.slice(0, ids.length),
    left: ids.map(t => game.alive[t] + game.reserve[t]), gained: ids.map(t => (game.gained && game.gained[t]) || 0), winner: game.winner,
    low: Fx.low, falls: Fx.falls || [], drops: Fx.drops || [], strike: Fx.strike, hazard: Fx.hazard, wild: wild || custom || (three && invent3), three, clickbait, seed,
    xf: game.xf || {}, world: game.worldLog || [], label: RVB.labelOf, mvp: game.best && game.best[game.winner],
    mode: game.mode || undefined, heroes: mode === 'heroes' ? heroTeam : undefined, skins: skinNames, tribes: tf,
    recent: pastVideos.slice(-40).map(v => v.title), eras: three ? null : eras, weight: SEO.weights(SEO.readViews(__dirname)),
  });
  // a special's own clickbait title (one of its lines, by seed); everything else keeps the usual title
  const title = special ? SEO.title(special.titles[seed % special.titles.length]) : title0, titleKind = special ? 'special' : titleKind0;
  const hook = title;
  const MAP_NAME = { open: 'open field', rocks: 'rocky field', ruins: 'ruins', trenches: 'trenches', city: 'city rooftops', forest: 'forest', bombed: 'bombed city', enchanted: 'fantasy land', canyon: 'canyon',
    godboard: 'Godboard (a giant chessboard)', furnace: 'World Furnace (lava)', frozen: 'Frozen End (ice)', grave: "Titan's Grave", overgrown: 'Overgrown Kingdom', clockwork: 'Clockwork Colosseum', shattered: 'Shattered Sky (floating islands)', mirror: 'Mirror Dimension', castle: 'Castle Siege',
    beach: 'Pirate Beach', snow: 'Snowy Pass', dunes: 'Dune Sea', swamp: 'Murk Swamp', neon: 'Neon City', temple: 'Sky Temple', graveyard: 'Haunted Graveyard', moon: 'Moon Base',
    rainbow: 'Rainbow Skyway (a rainbow road in space)', pyramid: 'Pyramid Sands (quicksand and sandstorms)', cloud: 'Cloud Kingdom (islands in the sky)', candy: 'Candy Hills', jungle: 'Snapjaw Jungle', airship: 'Storm Galleon (a flying ship)', galaxy: 'Starfall Orbit (low gravity)' };
  // battle modes, said plainly in the description
  const MODE_LINE = { king: 'Protect the King: each army has a king at the back, behind a royal shield for the first part of the battle; an army whose king falls loses heart (weaker and slower) for the rest of the fight.',
    duel: 'Champion Duel: each army\'s best fighter duels in the middle first while both armies watch, then everyone charges.',
    heroes: `Last Stand: one army is a small band of heroes (far stronger fighters, gold rings) against a full army.`,
    mirror: 'Mirror Match: the same army on both sides, told apart by colour and look.',
    hill: `King of the Hill: the army with more troops on the hill in the middle takes it and hits 25% harder while it holds it${PK && PK.hillScore !== false ? `; the first army to hold it for ${PK.hillTarget ?? 25} seconds wins` : ''}.`,
    tug: 'Tug of War: a rope across the middle; every troop near it pushes the knot toward the enemy, and the army that gets it past the other\'s line wins.',
    siege: 'Siege: one army defends a castle wall with a gate in the middle; the other has to break the gate (or the wall) to get at them.',
    boss: 'Boss Fight: one army is a single giant boss champion with a small guard, against a whole crowd.' };
  const GENRE = { modern: 'modern warfare ', fantasy: 'fantasy ', mixed: 'old vs new ', scifi: 'sci-fi ', pirate: 'pirate ', horror: 'zombie ', samurai: 'samurai ', wild: 'mixed-genre ' };
  // custom teams get their own names in the title ("Storm Mages vs Dragon Bones"); army types stay in the description otherwise
  const showNames = era === 'wild';
  const sk = i => (skinNames && skinNames[i] ? `${skinNames[i].toLowerCase()} look, ` : '');
  const who = i => `${showNames ? armyName(i) : `${ns[i]} ${armyName(i)}`} (${showNames ? `${C.describeSide(game.doc[i])}, ` : ''}${mode === 'heroes' && heroTeam === i ? 'heroes, ' : ''}${sk(i)}`;
  // the tribes, in plain words, and the story (it's made up, and the description says so)
  const tcName = n => n.split(' ').map(w => (['OF', 'THE'].includes(w) ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase())).join(' ').replace(/^the /, 'the ');
  const storyText = tf && tf.story ? (() => {
    let txt = tf.story.text.toLowerCase().replace(/(^|\. )([a-z])/g, (m0, a, b) => a + b.toUpperCase());
    for (const tb of tf.tribes) txt = txt.split(tb.name.toLowerCase()).join(tcName(tb.name).replace(/^the /, ''));
    return txt.split(tf.stake.toLowerCase()).join(tcName(tf.stake));
  })() : '';
  const tribeLine = tf ? `Tribes: ${ids.map(i => `${tf.tribes.filter(x => x.team === i).map(x => tcName(x.name).replace(/^the /, 'the ').replace(/^./, c => c.toUpperCase())).join(' and ')} (${ns[i]})`).join(' vs ')}. Story (made up for fun): ${storyText} During the battle each tribe earns gold and iron, trades with its sister tribe and forges better weapons and armour.` : '';
  const heavyIn = k => game.doc.some(d => d[k] || (d.heavy || []).includes(k));
  // the standout troops of this battle and what they do (the costliest few), for viewers and search: "Watch for: ..."
  const standout = [...new Set(unitsAtStart)].filter(k => RVB.UNIT[k] && !RVB.UNIT[k].uncounted && RVB.specOf(k) && !['FIGHTS', 'SHOOTS'].includes(RVB.specOf(k)))
    .sort((a, b) => (RVB.UNIT[b].cost || 0) - (RVB.UNIT[a].cost || 0) || (a < b ? -1 : 1)).slice(0, 3);
  const watchFor = standout.length ? ` Watch for: ${standout.map(k => `the ${titleCase(RVB.labelOf(k).replace(/^THE /, ''))} (${RVB.specOf(k).toLowerCase()})`).join(', ')}.` : '';
  // the troop classes on each side (rules.classes), in plain words
  const classLine = rules.classes && rules.classes.on ? ' Troop classes: ' + ids.map(i => {
    const types = Object.keys(game.doc[i].mix || {}).concat(game.doc[i].heavy || []).filter(k => RVB.UNIT[k]);
    const cl = [...new Set(types.map(k => RVB.classOf(k)[0]))].map(c => titleCase(RVB.CLASSES[c].plural));
    return `${ns[i]}: ${cl.join(', ')}`;
  }).join(' · ') + '.' : '';
  const unique = (list) => [...new Set(list)];
  // a related video in every description (Rellz, 2026-11-10: "always add related videos"). YouTube's own "related video" link on
  // a Short can only be set in YouTube Studio, not through the upload API, so the description links one instead: one of the last
  // 36 videos, preferring one with a tribe or army from this battle ("their last battle"), then the most viewed (stats/views.json,
  // once the stats run), then the newest.
  const related = (() => {
    let views = {};
    try { for (const v of JSON.parse(fs.readFileSync(path.join(__dirname, 'stats', 'views.json'), 'utf8'))) if (v.id) views[v.id] = v.views || 0; } catch (e) { /* no stats yet */ }
    const mine = new Set([...(tf ? tf.tribes.map(x => x.name) : []), ...game.doc.map(d => d.name)]);
    const shares = v => (v.tribes || []).some(x => mine.has(x.name)) || (!v.wild && (v.armies || []).some(a => mine.has(a)));
    const list = pastVideos.slice(-36).map((v, i) => ({ v, i })).filter(({ v }) => v.id && /^[\w-]{6,}$/.test(v.id));
    if (!list.length) return null;
    list.sort((a, b) => (shares(b.v) - shares(a.v)) || ((views[b.v.id] || 0) - (views[a.v.id] || 0)) || (b.i - a.i));
    const best = list[0].v;
    return { id: best.id, title: best.title, kin: shares(best) && !!(tf && (best.tribes || []).some(x => mine.has(x.name))) };
  })();
  const relatedLine = related ? `▶ ${related.kin ? 'Their last battle' : 'Watch next'}: ${related.title} https://youtube.com/shorts/${related.id}` : null;
  const meta = {
    // (2026-11-29) for the long-form video's landscape layout (long.js): when the battle itself starts (after the cold open and
    // the face-off; the charge is already on the battlefield) and when the outro (winner, replay) begins
    land: { intro: +PRE.toFixed(3), outro: landOutro == null ? null : +landOutro.toFixed(3), three: !!three },
    seed,
    // (long-form videos, long.js) who fought and who won, in a few words
    matchup: ids.map(i => `${ns[i]} ${armyName(i)}`).join(' vs '),
    colors: ids.map(i => RVB.TEAMS[i].l || RVB.TEAMS[i].c),   // (2026-11-29: the long-form panel writes each side in its own colour)
    result: game.winner != null && game.winner >= 0 && ns[game.winner] ? `${ns[game.winner]} ${armyName(game.winner)} wins` : 'a draw',
    seconds: +DUR.toFixed(2),
    // (long-form, LONG_ONE=1) what long.js needs: the chapters (video seconds), the phases, the battle's length, the teaser's moment
    long1: LONG1 ? { T: +BC_T.toFixed(1), moments: BC_MOMENTS.map(x => +x.toFixed(2)), phases: bcPhases.map(ph => ({ name: ph.name, t0: +ph.t0.toFixed(1) })), chapters: bcChapters.map(c => ({ name: c.name, at: +c.at.toFixed(2) })), peak: bcPeakVt != null ? +bcPeakVt.toFixed(2) : null, thumbAt: bcThumbVt != null ? +bcThumbVt.toFixed(2) : null,
      waves: bcWaves, sides: [0, 1].map(LARMY), teams: [0, 1].map(LNAME), cols: [0, 1].map(i => RVB.TEAMS[i].c), arn: BC ? BC.ARN : null, start: START0, winner: game.winner, map } : undefined,
    title: Holiday.title(HOL, title),
    // (2026-12-12, seo.js) the hook line first, with the words people search for (search and the "more" fold show it), then the
    // question, the line-up and the rest, why subscribe, and 5 hashtags at the end (research: 3-5; more dilutes them)
    description: SEO.short({
      hook: `${ids.map(i => `${EMOJI[pair[i]] || ''}${showNames ? armyName(i) : `${ns[i]} ${armyName(i)}`}`).join(' vs ')}: who would win? A ${Math.round(DUR)}-second ${three ? 'three-way ' : ''}army battle simulation ⚔️`,
      ask: `💬 Pick a side in the comments BEFORE the battle ends, then watch to the last second!`,
      lines: [
        `⚔️ ${ids.map(i => `${EMOJI[pair[i]] || ''}${who(i)}${three ? '' : `${formations[i]} formation, `}${game.start[i]} troops)`).join(' vs ')}`,
        '',
        `${GENRE[era] ? GENRE[era].trim().replace(/^./, c => c.toUpperCase()) + ' battle' : 'Battle'} on the ${MAP_NAME[map] || map} map. Pure strategy and chance, no real footage: every troop has its own class, tactics and personality.${game.mode && MODE_LINE[game.mode] ? ' ' + MODE_LINE[game.mode] : ''}${watchFor}`,
      ],
      extra: [tribeLine ? `🏴 ${tribeLine}` : ''],
      cta: SEO.CTA,
      tagsLine: SEO.hashtags(['shorts', 'armyclash', 'battlesimulation', 'whowouldwin', ns.length === 2 && (ns[0] + ns[1]).length <= 18 ? `${ns[0]}vs${ns[1]}` : 'epicbattle']),
    }),
    // (2026-12-12) tags through seo.js: the match-up and the search phrases first, no filler, under YouTube's limit; the
    // clickbait slot gets them too now (its title still names who fights)
    tags: SEO.tags([ids.map(i => (showNames ? armyName(i) : `${ns[i]} ${armyName(i)}`).toLowerCase()).join(' vs '), SEO.SEARCH.army, unique([
      `${ns[0].toLowerCase()} vs ${ns[1] ? ns[1].toLowerCase() : ''}`,
      'army battle', 'battle simulation', 'army simulation', 'who wins', 'army clash', 'epic battle', 'strategy game',
      'military simulation', 'army vs army', 'troop simulation', 'unit battle', 'troop battle',
      ids.map(i => (showNames ? armyName(i) : `${ns[i]} ${armyName(i)}`).toLowerCase()).join(' vs '),
      'shorts', 'short video', 'viral shorts', 'clash game', 'clash universe', ...(special ? special.tags : []),
    ]
      .concat(HOL ? HOL.tags : [])
      .concat(three ? ['1v1v1', 'three way battle', '3 armies'] : [])
      .concat(tf ? ['tribes', 'tribal war', 'war economy'] : [])
      .concat({ king: ['protect the king', 'king battle'], duel: ['champion duel', '1v1 duel', 'hero battle'], heroes: ['last stand', 'heroes vs army', 'underdog battle'], mirror: ['mirror match', 'same army'], hill: ['king of the hill', 'hill battle'] }[game.mode] || [])
      .concat({ modern: ['modern warfare', 'modern army', 'guns vs tanks'], fantasy: ['fantasy battle', 'dragon', 'fantasy army', 'wizard battle'], mixed: ['old vs new', 'swords vs guns', 'ancient vs modern'], scifi: ['sci fi battle', 'robots vs soldiers', 'future war'], pirate: ['pirate battle', 'pirates', 'sea battle'],
        horror: ['zombie battle', 'zombies vs soldiers', 'undead army'], samurai: ['samurai battle', 'ninja', 'feudal japan battle'], wild: wild || custom || three ? ['dream team', 'crazy matchup', 'custom army'] : ['crossover battle', 'crazy matchup'] }[era] || [])
      .concat(heavyIn('tank') ? ['tank battle', 'tank vs infantry'] : []).concat(heavyIn('dragon') ? ['dragon battle', 'fantasy dragon'] : []).concat(heavyIn('mech') ? ['mech battle', 'giant robot'] : [])
      .concat(standout.map(k => RVB.labelOf(k).replace(/^THE /, '').toLowerCase()))
      .concat(rules.classes && rules.classes.on ? [...new Set(unitsAtStart.filter(k => RVB.UNIT[k] && !RVB.UNIT[k].uncounted).map(k => RVB.CLASSES[RVB.classOf(k)[0]].plural.toLowerCase()))].slice(0, 4) : [])
    )]),
    teams: pair,
    troops,
    units: unitsAtStart,
    era,
    map,
    formations,
    armies: game.doc.map(d => d.name),
    sides: doctrines,
    wild: wild || (three && invent3) || undefined,
    special: special ? special.id : undefined,
    three: three || undefined,
    titleKind,
    balance: wild || (three && invent3) || (combat && three) ? wildMul : tuned !== null && mu ? Math.round((balOf(mu) ?? 1) * tuned * 1000) / 1000 : mu ? balOf(mu) : undefined,
    mode: game.mode || undefined,
    heroes: mode === 'heroes' ? heroTeam : undefined,
    skins: skinNames && skinNames.some(Boolean) ? skinNames : undefined,
    combat: combat ? true : undefined,
    balKey: balKey || undefined,
    tuned: tuned ?? undefined,
    winTeam: game.winner,
    tribes: tf ? tf.tribes.map(x => ({ name: x.name, team: x.team, kills: x.kills, wt: x.wt, at: x.at })) : undefined,
    story: tf && tf.story ? tf.story.kind : undefined,
    storyText: storyText || undefined,
    chron: tf ? tf.chron : undefined,
    economy: tf ? { forges: tf.forges, trades: tf.trades, merchant: tf.merchant ? tf.merchant.name : undefined } : undefined,
    cinematic,
    hook,
    related: related ? related.id : undefined,
    clickbait: clickbait || undefined,
    slot,
    winner: game.headline,
    // for the trophy room (TROPHIES.md): the best fighter, how fast it was over, titles and mutations earned
    trophy: (() => {
      const m = game.best && game.best[game.winner], x = game.xf || {};
      return { mvp: m && m.kills ? { unit: RVB.labelOf(m.type), kills: m.kills, name: m.champ || undefined, title: m.title || undefined } : undefined, fight: +game.fightT.toFixed(1), wipeout: game.retreat === undefined || game.retreat === -1 ? true : undefined,
        left: game.alive[game.winner] + game.reserve[game.winner], titles: x.titles && x.titles.length ? x.titles : undefined, mutations: x.muts && x.muts.length ? [...new Set(x.muts)] : undefined,
        moments: ['possess', 'fusion', 'godEater', 'portal', 'extinct', 'sudden', 'copied'].filter(k => x[k]).map(k => `${k}${typeof x[k] === 'string' ? ':' + x[k] : ''}`) };
    })(),
  };
  if (HOL) meta.description = `${HOL.emoji} ${HOL.line}\n\n${meta.description}`.slice(0, 4900);
  // (2026-12-02) the Easter eggs: the description lists the ones that were really on screen and asks for the times they were
  // spotted (rewatch bait); the long battle's line goes to long.js (meta.eggLine)
  const eggLine = EGG ? EGG.line(LONG1) : '';
  { const more = [LONG1 ? '' : eggLine, FUN && FUN.on && FUN.guest ? FUN.guestLine() : ''].filter(Boolean).join('\n'); if (more) meta.description = (meta.description.includes(SEO.CTA) ? meta.description.replace(SEO.CTA, `${more}\n\n${SEO.CTA}`) : `${meta.description}\n\n${more}`).slice(0, 4900); }
  if (FUN && FUN.on) meta.fun = FUN.meta();
  if (EGG) { meta.eggs = EGG.meta(); if (eggLine) meta.eggLine = eggLine; }
  // (cinema.js) the long's thumbnail picture: a clean frame of the film at the moment picked above (long.js thumbOne)
  if (LONG1 && BC && BC.clean && BC.clean()) { try { fs.writeFileSync(path.join(OUT, 'long-thumb.png'), BC.clean().toBuffer('image/png')); } catch (e) { /* the frame from the video instead */ } }
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
  // the thumbnail: out/thumb.jpg (upload.js sets it on the video when YouTube allows it)
  if (TH.on && thumbLists) {
    const tc = createCanvas(W, H), tctx = tc.getContext('2d');
    const sides = ids.map(i => ({ team: i, list: thumbLists[i] || [], label: RVB.docLabel(game.doc[i]), name: ns[i].toUpperCase(), count: shownCount(i) }));
    const tag = three ? '1 v 1 v 1' : game.mode && RVB.MODE_HOOK[game.mode] ? RVB.MODE_HOOK[game.mode].replace(/!$/, '') : '';
    if (!thumbBg) { thumbBg = createCanvas(W, H); thumbBg.getContext('2d').drawImage(canvas, 0, 0, W, H); }
    game.drawThumb(tctx, thumbBg, sides, { tag });
    fs.writeFileSync(path.join(OUT, 'thumb.jpg'), tc.toBuffer('image/jpeg', { quality: 0.9 }));
    POST.still(rules, path.join(OUT, 'thumb.jpg'));   // (2026-12-01) the same finishing look as the video (post.js)
  }
  const mb = (fs.statSync(final).size / 1048576).toFixed(1);
  console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${final} (${mb} MB, ${DUR.toFixed(1)} s long, battle ended at ${game.fightT.toFixed(1)} s) | ${meta.title} | ${game.headline}, ${game.detail}`);
  if (director) console.log(`Camera: ${director.shots.map(x => `${x.kind}@${x.t}`).join(' ')}`);
}

main().catch(err => { console.error(err); process.exit(1); });
