// Card library for Cinder Sigils. Every card is data; combat.js resolves it.
export const CARD_LIBRARY = {
  strike:      { name: "Sigil Strike", cost: 1, type: "Attack", rarity: "starter", icon: "⚔", hue: 18,
                 text: "Deal 6 damage.", upText: "Deal 9 damage.", damage: 6, upDamage: 9 },
  guard:       { name: "Ash Guard", cost: 1, type: "Skill", rarity: "starter", icon: "⛨", hue: 210,
                 text: "Gain 5 Block.", upText: "Gain 8 Block.", block: 5, upBlock: 8 },
  emberJab:    { name: "Ember Jab", cost: 0, type: "Attack", rarity: "common", icon: "✦", hue: 32,
                 text: "Deal 3 damage. Draw 1.", upText: "Deal 5 damage. Draw 1.", damage: 3, upDamage: 5, draw: 1 },
  sparkDart:   { name: "Spark Dart", cost: 1, type: "Attack", rarity: "common", icon: "➶", hue: 42,
                 text: "Deal 4 damage. Apply 2 Burn.", upText: "Deal 6 damage. Apply 3 Burn.",
                 damage: 4, upDamage: 6, burn: 2, upBurn: 3 },
  venomTip:    { name: "Venom Tip", cost: 1, type: "Attack", rarity: "common", icon: "☣", hue: 110,
                 text: "Deal 3 damage. Apply 3 Poison.", upText: "Deal 5 damage. Apply 4 Poison.",
                 damage: 3, upDamage: 5, poison: 3, upPoison: 4 },
  expose:      { name: "Expose", cost: 1, type: "Skill", rarity: "common", icon: "◎", hue: 275,
                 text: "Apply 2 Vulnerable.", upText: "Apply 3 Vulnerable.", vulnerable: 2, upVulnerable: 3 },
  hamstring:   { name: "Hamstring", cost: 1, type: "Attack", rarity: "common", icon: "✂", hue: 350,
                 text: "Deal 4 damage. Apply 2 Weak.", upText: "Deal 7 damage. Apply 2 Weak.",
                 damage: 4, upDamage: 7, weak: 2 },
  aegisRune:   { name: "Aegis Rune", cost: 1, type: "Skill", rarity: "common", icon: "◇", hue: 190,
                 text: "Gain 4 Block. Draw 1.", upText: "Gain 7 Block. Draw 1.", block: 4, upBlock: 7, draw: 1 },
  kindling:    { name: "Kindling", cost: 0, type: "Skill", rarity: "common", icon: "♨", hue: 25,
                 text: "Apply 3 Burn. Exhaust.", upText: "Apply 5 Burn. Exhaust.", burn: 3, upBurn: 5, exhaust: true },
  reckless:    { name: "Reckless Swing", cost: 0, type: "Attack", rarity: "common", icon: "💢", hue: 0,
                 text: "Deal 5 damage. Lose 2 HP.", upText: "Deal 8 damage. Lose 2 HP.",
                 damage: 5, upDamage: 8, selfDamage: 2 },
  leechBlade:  { name: "Leech Blade", cost: 1, type: "Attack", rarity: "uncommon", icon: "🩸", hue: 330,
                 text: "Deal 5 damage. Heal 2.", upText: "Deal 8 damage. Heal 3.",
                 damage: 5, upDamage: 8, heal: 2, upHeal: 3 },
  twinFangs:   { name: "Twin Fangs", cost: 1, type: "Attack", rarity: "uncommon", icon: "⋈", hue: 160,
                 text: "Deal 3 damage twice.", upText: "Deal 4 damage twice.", damage: 3, upDamage: 4, hits: 2 },
  ironWall:    { name: "Iron Wall", cost: 2, type: "Skill", rarity: "uncommon", icon: "▦", hue: 220,
                 text: "Gain 11 Block.", upText: "Gain 15 Block.", block: 11, upBlock: 15 },
  flameWave:   { name: "Flame Wave", cost: 2, type: "Attack", rarity: "uncommon", icon: "🌊", hue: 20,
                 text: "Deal 7 damage to ALL enemies. Apply 1 Burn.",
                 upText: "Deal 10 damage to ALL enemies. Apply 2 Burn.",
                 damage: 7, upDamage: 10, burn: 1, upBurn: 2, all: true },
  battleFocus: { name: "Battle Focus", cost: 1, type: "Power", rarity: "uncommon", icon: "♞", hue: 48,
                 text: "Gain 2 Strength. Exhaust.", upText: "Gain 3 Strength. Exhaust.",
                 strength: 2, upStrength: 3, exhaust: true },
  secondWind:  { name: "Second Wind", cost: 0, type: "Skill", rarity: "uncommon", icon: "🍃", hue: 140,
                 text: "Draw 2 cards. Exhaust.", upText: "Draw 3 cards. Exhaust.", draw: 2, upDraw: 3, exhaust: true },
  bloodPact:   { name: "Blood Pact", cost: 0, type: "Skill", rarity: "uncommon", icon: "✚", hue: 300,
                 text: "Lose 3 HP. Gain 2 Energy. Draw 1. Exhaust.",
                 upText: "Lose 3 HP. Gain 2 Energy. Draw 2. Exhaust.",
                 selfDamage: 3, energy: 2, draw: 1, upDraw: 2, exhaust: true },
  shieldBash:  { name: "Shield Bash", cost: 1, type: "Attack", rarity: "uncommon", icon: "⛉", hue: 200,
                 text: "Deal damage equal to your Block.", upText: "Deal damage equal to your Block +4.",
                 shieldBash: true, upBonus: 4 },
  fanFlames:   { name: "Fan the Flames", cost: 1, type: "Attack", rarity: "uncommon", icon: "🔥", hue: 15,
                 text: "Deal 2 damage per Burn on the target.", upText: "Deal 3 damage per Burn on the target.",
                 perBurn: 2, upPerBurn: 3 },
  stoneSkin:   { name: "Stone Skin", cost: 2, type: "Power", rarity: "rare", icon: "🪨", hue: 90,
                 text: "Gain 3 Plated Armor. Exhaust.", upText: "Gain 4 Plated Armor. Exhaust.",
                 plated: 3, upPlated: 4, exhaust: true },
  executioner: { name: "Executioner", cost: 2, type: "Attack", rarity: "rare", icon: "☠", hue: 260,
                 text: "Deal 14 damage. +8 if Vulnerable.", upText: "Deal 18 damage. +10 if Vulnerable.",
                 damage: 14, upDamage: 18, vulnerableBonus: 8, upVulnerableBonus: 10 },
  meteor:      { name: "Meteor Sigil", cost: 3, type: "Attack", rarity: "rare", icon: "☄", hue: 28,
                 text: "Deal 18 damage to ALL enemies. Exhaust.",
                 upText: "Deal 24 damage to ALL enemies. Exhaust.",
                 damage: 18, upDamage: 24, all: true, exhaust: true },
  mend:        { name: "Mend", cost: 1, type: "Skill", rarity: "rare", icon: "✿", hue: 130,
                 text: "Heal 7 HP. Exhaust.", upText: "Heal 11 HP. Exhaust.", heal: 7, upHeal: 11, exhaust: true },
  stormSigil:  { name: "Storm Sigil", cost: 1, type: "Skill", rarity: "rare", icon: "⚡", hue: 55,
                 text: "Gain 1 Energy. Draw 2. Exhaust.", upText: "Gain 2 Energy. Draw 2. Exhaust.",
                 energy: 1, upEnergy: 2, draw: 2, exhaust: true },
  grandCleave: { name: "Grand Cleave", cost: 2, type: "Attack", rarity: "rare", icon: "🪓", hue: 10,
                 text: "Deal 11 damage to ALL enemies.", upText: "Deal 15 damage to ALL enemies.",
                 damage: 11, upDamage: 15, all: true },
  wildfire:    { name: "Wildfire", cost: 2, type: "Attack", rarity: "uncommon", icon: "🌋", hue: 22,
                 text: "Deal 6 damage to ALL. Apply 2 Burn to ALL.",
                 upText: "Deal 8 damage to ALL. Apply 3 Burn to ALL.",
                 damage: 6, upDamage: 8, burn: 2, upBurn: 3, all: true },
  adrenaline:  { name: "Adrenaline", cost: 0, type: "Skill", rarity: "uncommon", icon: "💉", hue: 95,
                 text: "Gain 1 Energy. Draw 1. Exhaust.", upText: "Gain 1 Energy. Draw 2. Exhaust.",
                 energy: 1, draw: 1, upDraw: 2, exhaust: true },
  thornmail:   { name: "Thornmail Sigil", cost: 1, type: "Power", rarity: "uncommon", icon: "🌵", hue: 120,
                 text: "Gain 7 Block and 2 Thorns. Exhaust.",
                 upText: "Gain 10 Block and 3 Thorns. Exhaust.",
                 block: 7, upBlock: 10, thorns: 2, upThorns: 3, exhaust: true },
  cinderHeart: { name: "Cinder Heart", cost: 2, type: "Power", rarity: "rare", icon: "❤️‍🔥", hue: 8,
                 text: "Your Burn ticks twice as hard. Exhaust.",
                 upText: "Your Burn ticks twice as hard. Draw 1. Exhaust.",
                 burnAmp: true, draw: 0, upDraw: 1, exhaust: true },
  phoenixRite: { name: "Phoenix Rite", cost: 2, type: "Skill", rarity: "rare", icon: "🕊", hue: 36,
                 text: "Deal 10 damage. Heal 6. Exhaust.",
                 upText: "Deal 14 damage. Heal 9. Exhaust.",
                 damage: 10, upDamage: 14, heal: 6, upHeal: 9, exhaust: true },
  echoSigil:   { name: "Echo Sigil", cost: 1, type: "Skill", rarity: "rare", icon: "🔁", hue: 205,
                 text: "Draw 2. Your Combo counts double this turn. Exhaust.",
                 upText: "Draw 3. Your Combo counts double this turn. Exhaust.",
                 draw: 2, upDraw: 3, comboDouble: true, exhaust: true },
};

export const STARTER_DECK = [
  "strike", "strike", "strike", "strike", "strike",
  "guard", "guard", "guard", "guard", "emberJab",
];

export const REWARD_POOL = Object.keys(CARD_LIBRARY)
  .filter((id) => CARD_LIBRARY[id].rarity !== "starter");

export const RELICS = {
  emberHeart: { name: "Ember Heart", icon: "♥", text: "+10 Max HP. Heal 10 now." },
  brassBell:  { name: "Brass Bell", icon: "🔔", text: "+1 Energy on the first turn of each fight." },
  luckyCoin:  { name: "Lucky Coin", icon: "◉", text: "Earn 40% more gold from fights." },
  thornCharm: { name: "Thorn Charm", icon: "✿", text: "Attackers take 3 damage back." },
  warDrum:    { name: "War Drum", icon: "🥁", text: "Start each fight with +1 Strength." },
  deepPocket: { name: "Deep Pocket", icon: "▣", text: "Draw 1 extra card on the first turn." },
  stoneIdol:  { name: "Stone Idol", icon: "♜", text: "Start each fight with 6 Block." },
  fangAmulet: { name: "Fang Amulet", icon: "🦷", text: "Heal 2 HP whenever an enemy dies." },
  comboCharm: { name: "Combo Charm", icon: "🧿", text: "Sigil Combo bonus also grants 4 Block." },
  phoenixFeather: { name: "Phoenix Feather", icon: "🪶", text: "Once per run, revive at 30% HP instead of dying." },
  alchemistBelt: { name: "Alchemist Belt", icon: "🧪", text: "Gain a random potion after every elite fight." },
  ashCrown:   { name: "Ash Crown", icon: "👑", text: "+1 max Energy. Enemies start with +1 Strength." },
};

export const POTIONS = {
  emberDraught: { name: "Ember Draught", icon: "🧪", text: "Deal 12 damage to ALL enemies." },
  tonic:        { name: "Iron Tonic", icon: "🍶", text: "Gain 12 Block." },
  elixir:       { name: "Star Elixir", icon: "✨", text: "Gain 2 Energy and draw 2." },
  salve:        { name: "Mend Salve", icon: "🩹", text: "Heal 15 HP." },
};

export function rollPotion(rng) {
  const ids = Object.keys(POTIONS);
  return ids[Math.floor(rng() * ids.length)];
}

let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

export function cardDef(card) {
  return CARD_LIBRARY[card.id];
}

export function cardValue(card, field) {
  const def = cardDef(card);
  if (card.upgraded) {
    const upField = "up" + field[0].toUpperCase() + field.slice(1);
    if (def[upField] !== undefined) return def[upField];
  }
  return def[field] ?? 0;
}

export function needsTarget(card) {
  const def = cardDef(card);
  return !def.all && Boolean(
    def.damage || def.burn || def.poison || def.vulnerable || def.weak ||
    def.shieldBash || def.perBurn,
  );
}

export function rarityWeight(rarity, floor) {
  if (rarity === "rare") return 4 + floor;
  if (rarity === "uncommon") return 30;
  return 62;
}
