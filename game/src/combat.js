// Combat engine: turns, energy, Block, statuses, intents and card resolution.
import { CARD_LIBRARY, cardDef, cardValue, needsTarget, REWARD_POOL, rarityWeight, RELICS } from "./cards.js";
import { ENEMY_TYPES } from "./enemies.js";

export function shuffle(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let enemyUid = 1;
export function spawnEnemy(typeId, floor, nodeType, rng) {
  const base = ENEMY_TYPES[typeId];
  let hp = base.hp;
  if (!base.boss) hp = Math.round(hp * (1 + (floor - 1) * 0.05));
  if (nodeType === "elite") hp = Math.round(hp * 1.3);
  hp += Math.floor(rng() * 5);
  return {
    uid: enemyUid++, typeId, name: base.name, kind: base.kind, hue: base.hue,
    scale: base.scale, boss: Boolean(base.boss),
    hp, maxHp: hp, block: 0, strength: 0,
    vulnerable: 0, weak: 0, burn: 0, poison: 0,
    pattern: base.pattern, patternIndex: 0,
    intent: base.pattern[0], dead: false, flash: 0,
    enraged: false, phase2: false,
  };
}

export function createCombat(run, enemyIds, rng) {
  const node = run.map.find((n) => n.id === run.currentNodeId);
  const combat = {
    enemies: enemyIds.map((id) => spawnEnemy(id, run.floor, node?.type, rng)),
    drawPile: shuffle(run.deck, rng),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3, block: 0, strength: 0, plated: 0,
    vulnerable: 0, weak: 0, turn: 0, thorns: 0, burnAmp: false,
    combo: 0, comboBonusUsed: false, comboDouble: false,
    selectedUid: null, locked: false, over: false, won: false,
    nodeType: node?.type ?? "battle",
  };
  if (run.relics.includes("warDrum")) combat.strength += 1;
  if (run.relics.includes("stoneIdol")) combat.block += 6;
  if (run.relics.includes("ashCrown")) {
    combat.maxEnergy += 1;
    for (const enemy of combat.enemies) enemy.strength += 1;
  }
  run.combat = combat;
  return combat;
}

export function drawCards(run, count, rng, hooks = {}) {
  const c = run.combat;
  let drawn = 0;
  while (drawn < count) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) break;
      c.drawPile = shuffle(c.discardPile, rng);
      c.discardPile = [];
      hooks.log?.("Discard pile reshuffled into the deck.");
    }
    if (c.hand.length >= 10) break;
    c.hand.push(c.drawPile.pop());
    drawn++;
  }
  if (drawn) hooks.sfx?.("draw");
  return drawn;
}

export function startPlayerTurn(run, rng, hooks = {}) {
  const c = run.combat;
  c.turn += 1;
  c.block = c.plated;
  c.energy = c.maxEnergy;
  c.combo = 0;
  c.comboBonusUsed = false;
  c.comboDouble = false;
  if (c.turn === 1 && run.relics.includes("brassBell")) c.energy += 1;
  const draw = 5 + (c.turn === 1 && run.relics.includes("deepPocket") ? 1 : 0);
  drawCards(run, draw, rng, hooks);
  hooks.log?.(`— Turn ${c.turn} · Energy ${c.energy} —`);
}

export function damageEnemy(run, enemy, raw, hooks = {}, { ignoreBlock = false } = {}) {
  if (enemy.dead || raw <= 0) return 0;
  let amount = raw;
  if (enemy.vulnerable > 0 && !ignoreBlock) amount = Math.floor(amount * 1.5);
  let hpDamage = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    hpDamage = amount - absorbed;
    if (absorbed) hooks.float?.(`e${enemy.uid}`, `⛨ ${absorbed}`, "blocked");
  }
  enemy.hp -= hpDamage;
  enemy.flash = Date.now();
  if (hpDamage > 0) hooks.float?.(`e${enemy.uid}`, `-${hpDamage}`, hpDamage >= 14 ? "crit" : "damage");
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    hooks.log?.(`${enemy.name} crumbles into ash!`);
    hooks.sfx?.("death");
    if (run.relics.includes("fangAmulet")) {
      run.hp = Math.min(run.maxHp, run.hp + 2);
      hooks.float?.("player", "+2 HP", "heal");
    }
  } else if (hpDamage > 0) {
    hooks.sfx?.(hpDamage >= 14 ? "bigHit" : "hit");
    checkEnrageAndPhase(run, enemy, hooks);
  }
  return hpDamage;
}

export function damagePlayer(run, raw, hooks = {}, attacker = null) {
  const c = run.combat;
  let amount = raw;
  if (c.vulnerable > 0) amount = Math.floor(amount * 1.5);
  let hpDamage = amount;
  if (c.block > 0) {
    const absorbed = Math.min(c.block, amount);
    c.block -= absorbed;
    hpDamage = amount - absorbed;
    if (absorbed) hooks.float?.("player", `⛨ ${absorbed}`, "blocked");
    hooks.sfx?.("block");
  }
  if (hpDamage > 0) {
    run.hp -= hpDamage;
    hooks.float?.("player", `-${hpDamage}`, "hurt");
    hooks.sfx?.("hurt");
    hooks.log?.(`You take ${hpDamage} damage. (${Math.max(0, run.hp)}/${run.maxHp} HP)`);
  } else {
    hooks.log?.("Your Block holds. No damage taken.");
  }
  const thorns = (run.relics.includes("thornCharm") ? 3 : 0) + (c.thorns ?? 0);
  if (attacker && !attacker.dead && thorns > 0) {
    damageEnemy(run, attacker, thorns, hooks, { ignoreBlock: true });
  }
  if (run.hp <= 0 && run.relics.includes("phoenixFeather") && !run.phoenixUsed) {
    run.phoenixUsed = true;
    run.hp = Math.ceil(run.maxHp * 0.3);
    hooks.float?.("player", "🪶 REVIVED!", "heal");
    hooks.log?.("🪶 The Phoenix Feather burns — you rise at 30% HP!");
    hooks.sfx?.("victory");
  }
  if (run.hp <= 0) {
    run.hp = 0;
    c.over = true;
    c.won = false;
  }
  return hpDamage;
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => !e.dead);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (run.hp <= 0) { c.over = true; c.won = false; return true; }
  if (livingEnemies(run).length === 0) { c.over = true; c.won = true; return true; }
  return false;
}

export function playCard(run, cardUid, targetUid, rng, hooks = {}) {
  const c = run.combat;
  const index = c.hand.findIndex((card) => card.uid === cardUid);
  if (index < 0 || c.locked || c.over) return { ok: false, reason: "locked" };
  const card = c.hand[index];
  const def = cardDef(card);
  if (def.cost > c.energy) return { ok: false, reason: "energy" };

  let targets = [];
  if (def.all) {
    targets = livingEnemies(run);
  } else if (needsTarget(card)) {
    const target = c.enemies.find((e) => e.uid === targetUid && !e.dead)
      ?? livingEnemies(run)[0];
    if (!target) return { ok: false, reason: "target" };
    targets = [target];
  }

  c.hand.splice(index, 1);
  c.energy -= def.cost;
  c.selectedUid = null;
  hooks.sfx?.("playCard");
  hooks.log?.(`Played ${def.name}${card.upgraded ? "+" : ""}.`);

  if (def.selfDamage) {
    run.hp -= def.selfDamage;
    hooks.float?.("player", `-${def.selfDamage}`, "hurt");
    if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; }
  }
  if (def.block) {
    const gained = cardValue(card, "block");
    c.block += gained;
    hooks.float?.("player", `⛨ +${gained}`, "blocked");
    hooks.sfx?.("block");
  }
  if (def.strength) {
    c.strength += cardValue(card, "strength");
    hooks.float?.("player", `▲ STR ${c.strength}`, "buff");
    hooks.sfx?.("power");
  }
  if (def.plated) {
    c.plated += cardValue(card, "plated");
    hooks.float?.("player", `⛨ Plated ${c.plated}`, "buff");
    hooks.sfx?.("power");
  }
  if (def.heal) {
    const healed = Math.min(run.maxHp - run.hp, cardValue(card, "heal"));
    run.hp += healed;
    if (healed) hooks.float?.("player", `+${healed} HP`, "heal");
    hooks.sfx?.("heal");
  }
  if (def.energy) c.energy += cardValue(card, "energy");
  if (def.thorns) {
    c.thorns += cardValue(card, "thorns");
    hooks.float?.("player", `🌵 Thorns ${c.thorns}`, "buff");
  }
  if (def.burnAmp) {
    c.burnAmp = true;
    hooks.float?.("player", "❤️‍🔥 Burn ×2", "buff");
    hooks.sfx?.("power");
  }
  if (def.comboDouble) c.comboDouble = true;

  for (const enemy of targets) {
    if (enemy.dead) continue;
    if (def.vulnerable) enemy.vulnerable += cardValue(card, "vulnerable");
    if (def.weak) enemy.weak += cardValue(card, "weak");
    if (def.burn) enemy.burn += cardValue(card, "burn");
    if (def.poison) enemy.poison += cardValue(card, "poison");
    let base = 0;
    if (def.shieldBash) base = c.block + (card.upgraded ? (def.upBonus ?? 0) : 0);
    else if (def.perBurn) base = enemy.burn * cardValue(card, "perBurn");
    else if (def.damage) {
      base = cardValue(card, "damage") + c.strength;
      if (c.weak > 0) base = Math.floor(base * 0.75);
      if (def.vulnerableBonus && enemy.vulnerable > 0) {
        base += cardValue(card, "vulnerableBonus");
      }
    }
    const hits = def.hits ?? 1;
    for (let h = 0; h < hits && !enemy.dead && base > 0; h++) {
      damageEnemy(run, enemy, base, hooks);
    }
    if (!enemy.dead && (def.burn || def.poison)) {
      hooks.float?.(`e${enemy.uid}`,
        def.burn ? `🔥 Burn ${enemy.burn}` : `☣ Poison ${enemy.poison}`, "status");
    }
  }

  if (cardValue(card, "draw") > 0) drawCards(run, cardValue(card, "draw"), rng, hooks);
  advanceCombo(run, rng, hooks);
  if (def.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);
  checkCombatEnd(run);
  return { ok: true };
}

export function discardHand(run) {
  const c = run.combat;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selectedUid = null;
}

// One enemy's turn: damage-over-time ticks, then it follows its shown intent.
export function enemyAct(run, enemy, hooks = {}) {
  const c = run.combat;
  if (enemy.dead || c.over) return;
  if (enemy.poison > 0) {
    hooks.log?.(`Poison eats at ${enemy.name}.`);
    damageEnemy(run, enemy, enemy.poison, hooks, { ignoreBlock: true });
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (checkCombatEnd(run) || enemy.dead) return;
  }
  if (enemy.burn > 0) {
    hooks.log?.(`${enemy.name} burns.`);
    damageEnemy(run, enemy, enemy.burn * (c.burnAmp ? 2 : 1), hooks, { ignoreBlock: true });
    enemy.burn = Math.max(0, enemy.burn - 1);
    if (checkCombatEnd(run) || enemy.dead) return;
  }
  enemy.block = 0;
  const intent = enemy.intent;
  if (intent.kind === "attack") {
    let each = intent.value + enemy.strength;
    if (enemy.weak > 0) each = Math.floor(each * 0.75);
    const hits = intent.hits ?? 1;
    hooks.log?.(`${enemy.name} attacks${hits > 1 ? ` ${hits} times` : ""} for ${each}.`);
    for (let h = 0; h < hits && !c.over && !enemy.dead; h++) {
      damagePlayer(run, each, hooks, enemy);
    }
  } else if (intent.kind === "defend") {
    enemy.block += intent.value;
    hooks.float?.(`e${enemy.uid}`, `⛨ +${intent.value}`, "blocked");
    hooks.log?.(`${enemy.name} braces behind ${intent.value} Block.`);
    hooks.sfx?.("block");
  } else if (intent.kind === "buff") {
    enemy.strength += intent.value;
    hooks.float?.(`e${enemy.uid}`, `▲ STR ${enemy.strength}`, "buff");
    hooks.log?.(`${enemy.name} grows stronger (+${intent.value} Strength).`);
    hooks.sfx?.("power");
  } else if (intent.kind === "debuff") {
    if (intent.label === "Weak") c.weak += intent.value;
    else c.vulnerable += intent.value;
    hooks.float?.("player", `▼ ${intent.label}`, "status");
    hooks.log?.(`${enemy.name} makes you ${intent.label}.`);
  }
  enemy.patternIndex = (enemy.patternIndex + 1) % enemy.pattern.length;
  enemy.intent = enemy.pattern[enemy.patternIndex];
  if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
  if (enemy.weak > 0) enemy.weak -= 1;
  checkCombatEnd(run);
}

export function finishEnemyPhase(run) {
  const c = run.combat;
  if (c.vulnerable > 0) c.vulnerable -= 1;
  if (c.weak > 0) c.weak -= 1;
}

export function rollRewardCards(run, rng) {
  const picks = [];
  const pool = [...REWARD_POOL];
  while (picks.length < 3 && pool.length) {
    const weights = pool.map((id) => rarityWeight(CARD_LIBRARY[id].rarity, run.floor));
    let roll = rng() * weights.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (roll > weights[idx]) { roll -= weights[idx]; idx++; }
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
}

export function rollRelic(run, rng) {
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!unowned.length) return null;
  return unowned[Math.floor(rng() * unowned.length)];
}

export function goldForWin(run, rng) {
  const type = run.combat?.nodeType ?? "battle";
  let gold = type === "boss" ? 120 : type === "elite" ? 55 + Math.floor(rng() * 25)
    : 18 + Math.floor(rng() * 18) + run.floor * 2;
  if (run.relics.includes("luckyCoin")) gold = Math.round(gold * 1.4);
  return gold;
}

// Elites enrage and the boss ignites Phase 2 below half HP: the fight
// visibly changes instead of just getting shorter.
export function checkEnrageAndPhase(run, enemy, hooks = {}) {
  if (enemy.dead || enemy.hp > enemy.maxHp / 2) return;
  if (enemy.boss && !enemy.phase2) {
    enemy.phase2 = true;
    enemy.strength += 2;
    enemy.block += 10;
    hooks.float?.(`e${enemy.uid}`, "🔥 PHASE 2!", "crit");
    hooks.log?.("The Archivist ignites! Phase 2: +2 Strength, +10 Block.");
    hooks.sfx?.("bigHit");
  } else if (run.combat?.nodeType === "elite" && !enemy.enraged) {
    enemy.enraged = true;
    enemy.strength += 2;
    hooks.float?.(`e${enemy.uid}`, "💢 ENRAGED!", "crit");
    hooks.log?.(`${enemy.name} enrages below half HP (+2 Strength)!`);
    hooks.sfx?.("power");
  }
}

// Potions are free actions: drink one any time on your turn.
export function usePotion(run, slot, rng, hooks = {}) {
  const c = run.combat;
  const id = run.potions?.[slot];
  if (!id || !c || c.locked || c.over) return { ok: false };
  run.potions[slot] = null;
  if (id === "emberDraught") {
    hooks.log?.("🧪 Ember Draught shatters over every enemy!");
    for (const enemy of livingEnemies(run)) damageEnemy(run, enemy, 12, hooks);
  } else if (id === "tonic") {
    c.block += 12;
    hooks.float?.("player", "⛨ +12", "blocked");
    hooks.log?.("🍶 Iron Tonic: +12 Block.");
    hooks.sfx?.("block");
  } else if (id === "elixir") {
    c.energy += 2;
    drawCards(run, 2, rng, hooks);
    hooks.float?.("player", "⚡ +2 Energy", "buff");
    hooks.log?.("✨ Star Elixir: +2 Energy, draw 2.");
    hooks.sfx?.("power");
  } else if (id === "salve") {
    const healed = Math.min(run.maxHp - run.hp, 15);
    run.hp += healed;
    hooks.float?.("player", `+${healed} HP`, "heal");
    hooks.log?.(`🩹 Mend Salve: +${healed} HP.`);
    hooks.sfx?.("heal");
  }
  checkCombatEnd(run);
  return { ok: true };
}

// Sigil Combo: chaining 3 cards in one turn refunds Energy and a draw,
// rewarding cheap-card engines and careful sequencing.
export function advanceCombo(run, rng, hooks = {}) {
  const c = run.combat;
  c.combo += c.comboDouble ? 2 : 1;
  if (c.combo >= 3 && !c.comboBonusUsed) {
    c.comboBonusUsed = true;
    c.energy += 1;
    if (run.relics.includes("comboCharm")) c.block += 4;
    drawCards(run, 1, rng, hooks);
    hooks.float?.("player", "🔥 COMBO! ⚡+1", "buff");
    hooks.log?.("🔥 Sigil Combo ×3: +1 Energy, draw 1!");
    hooks.sfx?.("power");
  }
}
