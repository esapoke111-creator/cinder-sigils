// The Ashen Stair: 7 branching floors of rooms, then the Archivist's landing.
export const NODE_META = {
  battle:   { icon: "⚔", label: "Battle", color: "#ff9a5c" },
  elite:    { icon: "☠", label: "Elite", color: "#ff5c7a" },
  rest:     { icon: "🔥", label: "Rest", color: "#7ee2a0" },
  shop:     { icon: "◉", label: "Shop", color: "#ffd166" },
  treasure: { icon: "▣", label: "Treasure", color: "#6ee7ff" },
  mystery:  { icon: "?", label: "Mystery", color: "#c792ff" },
  boss:     { icon: "♛", label: "BOSS", color: "#ff3860" },
};

const FLOOR_PLANS = [
  ["battle", "battle", "battle"],
  ["battle", "mystery", "battle"],
  ["battle", "shop", "elite"],
  ["elite", "battle", "treasure"],
  ["battle", "rest", "elite"],
  ["shop", "battle", "mystery"],
  ["rest", "battle", "rest"],
];

export function generateMap(rng) {
  const nodes = [];
  FLOOR_PLANS.forEach((plan, floorIndex) => {
    const shuffled = [...plan].sort(() => rng() - 0.5);
    shuffled.forEach((type, column) => {
      nodes.push({
        id: `f${floorIndex + 1}-${column}`,
        floor: floorIndex + 1,
        column,
        type,
        next: [],
        done: false,
      });
    });
  });
  nodes.push({ id: "boss", floor: 8, column: 1, type: "boss", next: [], done: false });

  for (const node of nodes) {
    if (node.type === "boss") continue;
    const nextFloor = nodes.filter((n) => n.floor === node.floor + 1);
    const near = nextFloor.filter((n) => Math.abs(n.column - node.column) <= 1);
    const picks = new Set();
    picks.add(near[Math.floor(rng() * near.length)].id);
    if (rng() < 0.55 && near.length > 1) {
      picks.add(near[Math.floor(rng() * near.length)].id);
    }
    node.next = [...picks];
  }
  // Guarantee every room can be reached from the floor below.
  for (const node of nodes) {
    if (node.floor <= 1) continue;
    const below = nodes.filter((n) => n.floor === node.floor - 1);
    if (!below.some((n) => n.next.includes(node.id))) {
      const closest = below.sort(
        (a, b) => Math.abs(a.column - node.column) - Math.abs(b.column - node.column),
      )[0];
      closest.next.push(node.id);
    }
  }
  return nodes;
}

export function availableNodes(run) {
  if (!run.currentNodeId) return run.map.filter((n) => n.floor === 1);
  const current = run.map.find((n) => n.id === run.currentNodeId);
  if (!current || !current.done) return current ? [current] : [];
  return current.next
    .map((id) => run.map.find((n) => n.id === id))
    .filter(Boolean);
}

export function nodeById(run, id) {
  return run.map.find((n) => n.id === id);
}

export function mysteryOutcome(rng) {
  const roll = rng();
  if (roll < 0.3) return { kind: "gold", amount: 35 + Math.floor(rng() * 30),
    text: "A hollow statue spills old coins into your hands." };
  if (roll < 0.55) return { kind: "heal", amount: 14,
    text: "Warm rain falls from nowhere. Your wounds close." };
  if (roll < 0.8) return { kind: "relic",
    text: "Something glints inside the ash. It hums when you touch it." };
  return { kind: "ambush",
    text: "The floor was a mouth. It was never a room at all!" };
}
