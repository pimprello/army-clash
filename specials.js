// Clickbait specials (Rellz, 2026-11-28: "make more clickbait videos now not thumbnails ... come up with as many funny creative
// clickbait ideas"): hand-made dream match-ups with a title written to make people tap, and always true to what the video shows.
// One video in every rules.specials.every is a special (rules.specials.offset picks which), in this order, round and round;
// SPECIAL=<id> forces one. Each side is a creative army (creative.js format: name up to 13 letters, troop mix, heavy units),
// balanced on the spot like any invented match-up, so the fight is still a real fight. Titles pick one of their lines by seed.
// Rules for new ones: original fantasy/history/sci-fi groups only (no real brands, games or characters), no real countries at
// war, nothing that pretends to be news. Every troop key must exist in engine.js UNIT and not be retired.
'use strict';
const side = (name, mix, heavy = [], base) => ({ name, mix, heavy, base: base || Object.keys(mix)[0] });
module.exports = [
  { id: 'zombies-pirates', top: side('ZOMBIE HORDE', { zombie: 0.75, skeleton: 0.25 }), bottom: side('PIRATE CREW', { pirate: 0.7, musketeer: 0.3 }),
    titles: ['Zombies Attack A Pirate Crew... 🧟🏴‍☠️', 'Pirates Were NOT Ready For This 🧟', 'Zombies vs Pirates: Who Survives? 🏴‍☠️'], tags: ['zombies vs pirates', 'zombie army', 'pirate battle'] },
  { id: 'ninjas-samurai', top: side('SHADOW NINJA', { ninja: 0.75, assassin: 0.25 }), bottom: side('IRON SAMURAI', { samurai: 0.8, horsearcher: 0.2 }),
    titles: ['Ninjas vs Samurai: Only ONE Clan Survives 🥷', 'The Ninja Clan Picked The WRONG Fight ⚔️', 'Samurai vs Ninja... It Got Brutal 🥷'], tags: ['ninja vs samurai', 'ninja battle', 'samurai battle'] },
  { id: 'robots-knights', top: side('ROBOT ARMY', { robot: 0.75, drone: 0.25 }, ['mech']), bottom: side('ROYAL KNIGHTS', { knight: 0.65, royalguard: 0.35 }),
    titles: ['Robots vs Knights... This Wasn\'t Fair 🤖⚔️', 'Medieval Knights Fight A ROBOT Army 🤖', 'Can Knights Beat Robots? 🛡️'], tags: ['robots vs knights', 'robot army', 'medieval vs future'] },
  { id: 'wizards-snipers', top: side('WIZARD CIRCLE', { wizard: 0.7, illusionist: 0.3 }), bottom: side('SNIPER SQUAD', { sniper: 0.6, rifleman: 0.4 }),
    titles: ['Wizards vs Snipers: Magic or Bullets? 🔮🎯', 'Snipers Tried To Hunt Wizards... 🧙', 'Magic vs Guns: Who Wins? 🔮'], tags: ['wizards vs snipers', 'magic vs guns', 'wizard battle'] },
  { id: 'orcs-elves', top: side('ORC WARBAND', { orc: 0.75, troll: 0.25 }), bottom: side('ELVEN GUARD', { elf: 0.6, longbow: 0.4 }),
    titles: ['Orcs vs Elves: The Final War 🏹', 'The Elves Should Have Run... 🧌', 'Orcs Storm The Elven Forest 🌲'], tags: ['orcs vs elves', 'fantasy war', 'elf army'] },
  { id: 'vampires-knights', top: side('VAMPIRE COVEN', { vampire: 0.7, hellhound: 0.3 }), bottom: side('CASTLE GUARD', { knight: 0.55, shieldbearer: 0.45 }),
    titles: ['Vampires Invade A Knight\'s Castle 🧛', 'The Knights Didn\'t See The Vampires Coming 🦇', 'Vampires vs Knights: Who Wins? 🧛'], tags: ['vampires vs knights', 'vampire army', 'castle battle'] },
  { id: 'vikings-skeletons', top: side('VIKING RAID', { berserker: 0.8, archer: 0.2 }), bottom: side('BONE LEGION', { skeleton: 0.75, necromancer: 0.25 }),
    titles: ['Vikings vs A Skeleton Army 💀🪓', 'The Vikings Raided A GRAVEYARD... 💀', 'Berserkers Fight The Undead 🪓'], tags: ['vikings vs skeletons', 'viking battle', 'skeleton army'] },
  { id: 'dragon-archers', top: side('DRAGON CULT', { imp: 0.7, demon: 0.3 }, ['dragon']), bottom: side('ARCHER HOST', { archer: 0.55, crossbowman: 0.45 }),
    titles: ['They Brought A DRAGON To An Archer Fight 🐉', 'Can Archers Shoot Down A Dragon? 🏹🐉', 'Archers vs A DRAGON... 🐉'], tags: ['dragon vs archers', 'dragon battle', 'archer army'] },
  { id: 'cowboys-aliens', top: side('OUTLAW GANG', { gunslinger: 0.7, rifleman: 0.3 }), bottom: side('SPACE TROOPS', { trooper: 0.7, drone: 0.3 }),
    titles: ['Cowboys vs Space Troopers 🤠🚀', 'Wild West Outlaws Fight The FUTURE 🤠', 'Cowboys vs Space Army: Who Wins? 🚀'], tags: ['cowboys vs space', 'wild west battle', 'sci-fi battle'] },
  { id: 'demons-dwarves', top: side('DEMON HOST', { demon: 0.6, imp: 0.4 }), bottom: side('DWARF HOLD', { dwarf: 0.75, engineer: 0.25 }),
    titles: ['The Dwarves Dug Too Deep... 🔥⛏️', 'Demons vs Dwarves: Who Wins? 🔥', 'Dwarves Fight Demons From Below ⛏️'], tags: ['demons vs dwarves', 'dwarf army', 'demon army'] },
  { id: 'werewolves-vampires', top: side('WOLF PACK', { wolfrider: 0.75, berserker: 0.25 }), bottom: side('BLOOD COVEN', { vampire: 0.75, gargoyle: 0.25 }),
    titles: ['Werewolves vs Vampires: The Blood Feud 🐺🧛', 'The Wolf Pack Hunts Vampires Tonight 🐺', 'Vampires vs Wolves... Who Wins? 🧛'], tags: ['werewolves vs vampires', 'wolf army', 'vampire battle'] },
  { id: 'knights-tanks', top: side('IRON KNIGHTS', { knight: 0.6, pikeman: 0.4 }), bottom: side('TANK DIVISION', { rifleman: 0.7, gunner: 0.3 }, ['tank']),
    titles: ['Medieval Knights vs A TANK 🛡️', 'They Sent Knights Against A Tank... 😳', 'Can Knights Stop A Tank? 🛡️'], tags: ['knights vs tank', 'medieval vs modern', 'old vs new'] },
  { id: 'trolls-musketeers', top: side('TROLL BRIDGE', { troll: 0.6, ogre: 0.4 }), bottom: side('MUSKET LINE', { musketeer: 0.7, grenadier: 0.3 }),
    titles: ['Trolls vs Musketeers: Who Wins? 🧌', 'The Musketeers Woke Up The Trolls 🧌', 'Muskets vs MONSTERS 💥'], tags: ['trolls vs musketeers', 'monster battle', 'musket battle'] },
  { id: 'witches-plague', top: side('FROST WITCHES', { frostwitch: 0.6, stormcaller: 0.4 }), bottom: side('PLAGUE TOWN', { plaguedoctor: 0.6, alchemist: 0.4 }),
    titles: ['Witches vs Plague Doctors 🧙‍♀️', 'The Plague Doctors Met The Wrong Witches ❄️', 'Ice Magic vs Poison: Who Wins? 🧪'], tags: ['witches vs plague doctors', 'witch battle', 'magic battle'] },
  { id: 'giant-army', top: side('GIANT CLAN', { ogre: 0.7, troll: 0.3 }, ['giant', 'cyclops']), bottom: side('PEASANT ARMY', { pikeman: 0.6, archer: 0.4 }),
    titles: ['An Army Of GIANTS vs Tiny Soldiers 😱', 'Giants Stomp Into Battle... 👣', 'Can Tiny Soldiers Beat Giants? 👣'], tags: ['giants vs soldiers', 'giant battle', 'size battle'] },
  { id: 'phoenix-frost', top: side('FIRE CULT', { firearcher: 0.6, imp: 0.4 }, ['phoenix']), bottom: side('ICE LEGION', { frostwitch: 0.5, shieldbearer: 0.5 }),
    titles: ['Fire vs Ice: The Ultimate Battle 🔥❄️', 'The Phoenix Tried To Melt An Ice Army 🔥', 'Fire Army vs Ice Army: Who Wins? ❄️'], tags: ['fire vs ice', 'phoenix battle', 'elemental battle'] },
  // (2026-11-28, Rellz: "make the videos funnier") the silly ones, still real fights with true titles
  { id: 'band-ogres', top: side('MARCHING BAND', { drummer: 0.4, bannerman: 0.3, pikeman: 0.3 }), bottom: side('OGRE GANG', { ogre: 0.7, troll: 0.3 }),
    titles: ['They Sent The MARCHING BAND To War 🥁😂', 'A Marching Band vs OGRES 🥁', 'The Band Played On... vs Ogres 🎺😂'], tags: ['marching band vs ogres', 'funny battle', 'ogre army'] },
  { id: 'archers-choppers', top: side('ARCHER CAMP', { archer: 0.6, longbow: 0.4 }), bottom: side('CHOPPER SQUAD', { drone: 0.5, rifleman: 0.5 }, ['helicopter']),
    titles: ['Bows And Arrows vs A HELICOPTER 🏹🚁', 'Arrows vs Rotor Blades: Who Wins? 🚁😂', 'Can Arrows Stop A Helicopter? 🏹'], tags: ['archers vs helicopter', 'medieval vs modern', 'funny battle'] },
  { id: 'pirates-ninjas', top: side('PIRATE CREW', { pirate: 0.7, musketeer: 0.3 }), bottom: side('NINJA CLAN', { ninja: 0.75, assassin: 0.25 }),
    titles: ['Pirates vs Ninjas: The Oldest Debate Ever 🏴‍☠️🥷', 'Finally Settling Pirates vs Ninjas 😤', 'Pirates vs Ninjas... Who REALLY Wins? 🥷'], tags: ['pirates vs ninjas', 'pirate battle', 'ninja battle'] },
  { id: 'robots-zombies', top: side('ROBOT ARMY', { robot: 0.7, drone: 0.3 }), bottom: side('ZOMBIE HORDE', { zombie: 0.8, skeleton: 0.2 }),
    titles: ['Robots vs Zombies: Who Survives The Apocalypse? 🤖🧟', 'The Robots Met A Zombie Horde 🧟😳', 'Zombies Want To Eat ROBOTS?! 🤖😂'], tags: ['robots vs zombies', 'zombie apocalypse', 'robot army'] },
  { id: 'sirens-pirates', top: side('SIREN REEF', { siren: 0.65, gargoyle: 0.35 }), bottom: side('PIRATE CREW', { pirate: 0.7, musketeer: 0.3 }),
    titles: ['Sirens Sang To A Pirate Crew... 🧜😂', 'Pirates vs Sirens: Don\'t Listen! 🏴‍☠️', 'Sirens Lured A Pirate Crew... 🧜'], tags: ['pirates vs sirens', 'siren battle', 'pirate battle'] },
  { id: 'mammoth-knights', top: side('ICE AGE HERD', { rhino: 0.6, ogre: 0.4 }, ['mammoth']), bottom: side('ROYAL KNIGHTS', { knight: 0.6, pikeman: 0.4 }),
    titles: ['Knights vs A MAMMOTH Stampede 🦣', 'They Brought A Mammoth To A Knight Fight 🦣😂', 'Can Knights Stop A Mammoth? 🛡️'], tags: ['knights vs mammoth', 'stampede', 'funny battle'] },
];
