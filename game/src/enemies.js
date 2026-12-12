// Enemy roster for the Ashen Stair. Patterns are intent cycles the player reads.
export const ENEMY_TYPES = {
  cindermite: {
    name: "Cindermite", kind: "mite", hp: 26, hue: 24, scale: 0.92,
    pattern: [
      { kind: "attack", value: 6 },
      { kind: "attack", value: 8 },
      { kind: "defend", value: 6 },
    ],
  },
  glassWraith: {
    name: "Glass Wraith", kind: "wraith", hp: 32, hue: 195, scale: 1,
    pattern: [
      { kind: "debuff", value: 1, label: "Weak" },
      { kind: "attack", value: 9 },
      { kind: "attack", value: 7, hits: 2 },
    ],
  },
  brambleOx: {
    name: "Bramble Ox", kind: "ox", hp: 44, hue: 105, scale: 1.12,
    pattern: [
      { kind: "defend", value: 9 },
      { kind: "attack", value: 11 },
      { kind: "buff", value: 2, label: "Strength" },
      { kind: "attack", value: 13 },
    ],
  },
  lanternHag: {
    name: "Lantern Hag", kind: "hag", hp: 38, hue: 45, scale: 1,
    pattern: [
      { kind: "attack", value: 7, label: "Burns you" },
      { kind: "debuff", value: 1, label: "Vulnerable" },
      { kind: "attack", value: 10 },
    ],
  },
  rustKnight: {
    name: "Rust Knight", kind: "knight", hp: 52, hue: 210, scale: 1.08,
    pattern: [
      { kind: "attack", value: 10 },
      { kind: "defend", value: 12 },
      { kind: "attack", value: 6, hits: 2 },
      { kind: "buff", value: 2, label: "Strength" },
    ],
  },
  mireSerpent: {
    name: "Mire Serpent", kind: "serpent", hp: 44, hue: 150, scale: 1.05,
    pattern: [
      { kind: "attack", value: 5, hits: 2 },
      { kind: "debuff", value: 1, label: "Weak" },
      { kind: "attack", value: 12 },
    ],
  },
  choirTeeth: {
    name: "Choir of Teeth", kind: "choir", hp: 40, hue: 285, scale: 1,
    pattern: [
      { kind: "buff", value: 2, label: "Strength" },
      { kind: "attack", value: 4, hits: 3 },
      { kind: "attack", value: 11 },
    ],
  },
  ashenArchivist: {
    name: "The Ashen Archivist", kind: "boss", hp: 138, hue: 265, scale: 1.34, boss: true,
    pattern: [
      { kind: "attack", value: 11 },
      { kind: "debuff", value: 1, label: "Vulnerable" },
      { kind: "attack", value: 7, hits: 2 },
      { kind: "defend", value: 16 },
      { kind: "buff", value: 3, label: "Strength" },
      { kind: "attack", value: 16 },
    ],
  },
};

// Encounter tables by depth. Elites always fight alone but hit harder.
export function encounterFor(floor, nodeType, rng) {
  if (nodeType === "boss") return ["ashenArchivist"];
  if (nodeType === "elite") {
    const elites = floor <= 4
      ? ["brambleOx", "rustKnight"]
      : ["rustKnight", "choirTeeth", "brambleOx"];
    return [elites[Math.floor(rng() * elites.length)]];
  }
  const early = [
    ["cindermite"],
    ["cindermite", "cindermite"],
    ["glassWraith"],
    ["cindermite", "glassWraith"],
  ];
  const middle = [
    ["lanternHag", "cindermite"],
    ["mireSerpent"],
    ["glassWraith", "glassWraith"],
    ["brambleOx"],
    ["lanternHag", "glassWraith"],
  ];
  const late = [
    ["rustKnight", "cindermite"],
    ["choirTeeth", "glassWraith"],
    ["mireSerpent", "lanternHag"],
    ["rustKnight"],
    ["choirTeeth", "mireSerpent"],
  ];
  const table = floor <= 2 ? early : floor <= 5 ? middle : late;
  return table[Math.floor(rng() * table.length)];
}

export function intentText(intent, strength = 0) {
  if (!intent) return "…";
  if (intent.kind === "attack") {
    const each = intent.value + strength;
    return intent.hits > 1 ? `⚔ ${each}×${intent.hits}` : `⚔ ${each}`;
  }
  if (intent.kind === "defend") return `⛨ ${intent.value}`;
  if (intent.kind === "buff") return `▲ +${intent.value} ${intent.label}`;
  if (intent.kind === "debuff") return `▼ ${intent.label}`;
  return "?";
}

export function intentHint(intent) {
  if (!intent) return "";
  if (intent.kind === "attack") return intent.hits > 1 ? "multi-hit — Block helps" : "incoming damage";
  if (intent.kind === "defend") return "gaining Block";
  if (intent.kind === "buff") return "growing stronger";
  return "will weaken you";
}
