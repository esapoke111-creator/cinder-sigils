// Cinder Sigils — game state, screen flow, input and the ember backdrop.
import { CARD_LIBRARY, STARTER_DECK, RELICS, POTIONS, rollPotion, makeCard, needsTarget } from "./cards.js";
import { encounterFor } from "./enemies.js";
import { generateMap, availableNodes, nodeById, mysteryOutcome } from "./map.js";
import {
  createCombat, startPlayerTurn, playCard, discardHand, enemyAct,
  finishEnemyPhase, rollRewardCards, rollRelic, goldForWin, usePotion,
} from "./combat.js";
import {
  titleHtml, mapHtml, combatHtml, rewardHtml, restHtml, shopHtml,
  treasureHtml, mysteryHtml, deckOverlayHtml, helpOverlayHtml, endHtml,
} from "./render.js";
import { sfx } from "./audio.js";

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
let toastTimer = null;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let rng = mulberry32((Date.now() % 2147483647) || 12345);
let run = null;
let screen = "title";
let floats = [];
let floatSeq = 1;
let showDeck = false;
let showHelp = false;
let runToken = 0;

function newRun(seed) {
  rng = mulberry32(seed ?? ((Date.now() % 2147483647) || 98765));
  run = {
    hp: 80, maxHp: 80, gold: 45, floor: 1,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], potions: ["emberDraught", null, null], phoenixUsed: false,
    map: generateMap(rng),
    currentNodeId: null, floorsCleared: 0,
    combat: null, pendingReward: null, pendingRelic: null,
    shop: null, shopMode: null, restMode: null,
    mysteryText: "", mysteryGain: "", won: false,
    log: ["The stair smells of rain on hot stone."],
  };
  floats = [];
  showDeck = false;
  showHelp = false;
  runToken++;
  return run;
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2100);
}

const hooks = {
  log(line) {
    run.log.push(line);
    if (run.log.length > 40) run.log.shift();
  },
  float(key, text, cls) {
    const id = floatSeq++;
    floats.push({ id, key, text, cls });
    setTimeout(() => { floats = floats.filter((f) => f.id !== id); }, 1300);
  },
  sfx(name) { sfx[name]?.(); },
};

function render() {
  let html = "";
  if (screen === "title" || !run) {
    const samples = [makeCard("flameWave", true), makeCard("meteor"), makeCard("aegisRune")];
    html = titleHtml(samples);
  } else if (screen === "map") html = mapHtml(run);
  else if (screen === "combat") html = combatHtml(run, floats);
  else if (screen === "reward") html = rewardHtml(run);
  else if (screen === "rest") html = restHtml(run);
  else if (screen === "shop") html = shopHtml(run);
  else if (screen === "treasure") html = treasureHtml(run);
  else if (screen === "mystery") html = mysteryHtml(run);
  else if (screen === "end") html = endHtml(run, run.won);
  if (run && showDeck) html += deckOverlayHtml(run);
  if (showHelp) html += helpOverlayHtml();
  app.innerHTML = html;
}

function gainRelic(id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === "emberHeart") {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
  hooks.log(`Relic gained: ${RELICS[id].name}.`);
}

function completeCurrentNode() {
  const node = nodeById(run, run.currentNodeId);
  if (node && !node.done) {
    node.done = true;
    run.floorsCleared += 1;
  }
}

function leaveToMap() {
  completeCurrentNode();
  run.shopMode = null;
  run.restMode = null;
  screen = "map";
  render();
}

function startCombat(enemyIds) {
  createCombat(run, enemyIds, rng);
  const names = run.combat.enemies.map((e) => e.name).join(" + ");
  hooks.log(`⚔ ${names} ${run.combat.enemies.length > 1 ? "block" : "blocks"} the stair!`);
  startPlayerTurn(run, rng, hooks);
  screen = "combat";
  render();
}

function enterNode(nodeId) {
  const node = nodeById(run, nodeId);
  if (!node || !availableNodes(run).some((n) => n.id === nodeId)) return;
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  sfx.click();
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(encounterFor(node.floor, node.type, rng));
  } else if (node.type === "rest") {
    run.restMode = null;
    screen = "rest";
    render();
  } else if (node.type === "shop") {
    run.shop = makeShop();
    run.shopMode = null;
    screen = "shop";
    render();
  } else if (node.type === "treasure") {
    const relic = rollRelic(run, rng);
    if (relic) {
      run.pendingRelic = relic;
      screen = "treasure";
    } else {
      run.gold += 70;
      run.mysteryText = "No relic — but the coffer is heavy with old coins.";
      run.mysteryGain = "◉ +70 gold";
      screen = "mystery";
    }
    render();
  } else if (node.type === "mystery") {
    resolveMystery();
  }
}

function resolveMystery() {
  const outcome = mysteryOutcome(rng);
  run.mysteryText = outcome.text;
  run.mysteryGain = "";
  if (outcome.kind === "ambush") {
    toast("Ambush!");
    startCombat(encounterFor(run.floor, "battle", rng));
    return;
  }
  if (outcome.kind === "gold") {
    run.gold += outcome.amount;
    run.mysteryGain = `◉ +${outcome.amount} gold`;
    sfx.gold();
  } else if (outcome.kind === "heal") {
    const healed = Math.min(run.maxHp - run.hp, outcome.amount);
    run.hp += healed;
    run.mysteryGain = `♥ +${healed} HP`;
    sfx.heal();
  } else if (outcome.kind === "relic") {
    const relic = rollRelic(run, rng);
    if (relic) {
      gainRelic(relic);
      run.mysteryGain = `${RELICS[relic].icon} ${RELICS[relic].name} — ${RELICS[relic].text}`;
    } else {
      run.gold += 60;
      run.mysteryGain = "◉ +60 gold";
    }
  }
  screen = "mystery";
  render();
}

function makeShop() {
  const ids = rollRewardCards(run, rng).concat(rollRewardCards(run, rng)[0]);
  const priceOf = (id) => {
    const rarity = CARD_LIBRARY[id].rarity;
    const base = rarity === "rare" ? 115 : rarity === "uncommon" ? 72 : 46;
    return base + Math.floor(rng() * 14);
  };
  return {
    cards: [...new Set(ids)].slice(0, 4)
      .map((id) => ({ id, price: priceOf(id), sold: false })),
    removePrice: 60,
    healPrice: 40,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function afterCombatIfOver() {
  const c = run.combat;
  if (!c?.over) return false;
  c.locked = true;
  const token = runToken;
  setTimeout(() => {
    if (token !== runToken) return;
    if (!c.won) {
      run.won = false;
      screen = "end";
      sfx.defeat();
      render();
      return;
    }
    const node = nodeById(run, run.currentNodeId);
    const gold = goldForWin(run, rng);
    run.gold += gold;
    sfx.victory();
    sfx.gold();
    if (node?.type === "boss") {
      completeCurrentNode();
      run.won = true;
      screen = "end";
      render();
      return;
    }
    let relic = null;
    if (node?.type === "elite") {
      relic = rollRelic(run, rng);
      if (relic) gainRelic(relic);
    }
    let potion = null;
    const emptySlot = run.potions.indexOf(null);
    const dropChance = node?.type === "elite" && run.relics.includes("alchemistBelt") ? 1 : 0.35;
    if (emptySlot >= 0 && rng() < dropChance) {
      potion = rollPotion(rng);
      run.potions[emptySlot] = potion;
    }
    run.pendingReward = { gold, relic, potion, cards: rollRewardCards(run, rng) };
    screen = "reward";
    render();
  }, 780);
  render();
  return true;
}

function tryPlay(cardUid, targetUid = null) {
  const result = playCard(run, cardUid, targetUid, rng, hooks);
  if (!result.ok) {
    if (result.reason === "energy") toast("Not enough Energy ⚡");
    render();
    return;
  }
  render();
  afterCombatIfOver();
}

function clickCard(cardUid) {
  const c = run.combat;
  if (!c || c.locked || c.over) return;
  const card = c.hand.find((item) => item.uid === cardUid);
  if (!card) return;
  if (CARD_LIBRARY[card.id].cost > c.energy) {
    toast(`Need ${CARD_LIBRARY[card.id].cost} Energy — you have ${c.energy} ⚡`);
    return;
  }
  if (needsTarget(card)) {
    c.selectedUid = c.selectedUid === cardUid ? null : cardUid;
    sfx.click();
    render();
  } else {
    tryPlay(cardUid);
  }
}

function clickEnemy(enemyUid) {
  const c = run.combat;
  if (!c || c.locked || c.over) return;
  if (c.selectedUid === null) {
    const enemy = c.enemies.find((e) => e.uid === enemyUid);
    if (enemy && !enemy.dead) toast(`${enemy.name}: pick an Attack card first 🎯`);
    return;
  }
  tryPlay(c.selectedUid, enemyUid);
}

async function endTurn() {
  const c = run.combat;
  if (!c || c.locked || c.over) return;
  const token = runToken;
  c.locked = true;
  sfx.endTurn();
  discardHand(run);
  hooks.log("You end your turn. The enemy moves…");
  render();
  await sleep(520);
  for (const enemy of c.enemies) {
    if (token !== runToken) return;
    if (enemy.dead || c.over) continue;
    enemyAct(run, enemy, hooks);
    render();
    await sleep(680);
  }
  if (token !== runToken) return;
  finishEnemyPhase(run);
  if (afterCombatIfOver()) return;
  c.locked = false;
  startPlayerTurn(run, rng, hooks);
  render();
}

function handleAction(action, el, event) {
  switch (action) {
    case "start-run":
      newRun();
      screen = "map";
      sfx.power();
      toast("Choose a glowing room to begin 🗺");
      render();
      break;
    case "map-node": enterNode(el.dataset.id); break;
    case "card": clickCard(Number(el.dataset.uid)); break;
    case "use-potion": {
      const result = usePotion(run, Number(el.dataset.slot), rng, hooks);
      if (result.ok) { render(); afterCombatIfOver(); }
      break;
    }
    case "enemy": clickEnemy(Number(el.dataset.uid)); break;
    case "end-turn": endTurn(); break;
    case "show-deck": showDeck = true; sfx.click(); render(); break;
    case "close-deck":
      if (el.classList.contains("modal-backdrop") && event.target !== el
        && !el.classList.contains("big-btn")) return;
      showDeck = false; render();
      break;
    case "show-help": showHelp = true; sfx.click(); render(); break;
    case "close-help":
      if (el.classList.contains("modal-backdrop") && event.target !== el
        && !el.classList.contains("big-btn")) return;
      showHelp = false; render();
      break;
    case "toggle-mute": toast(sfx.toggleMute() ? "Sound off 🔇" : "Sound on 🔊"); break;
    case "reward-card": {
      const id = el.dataset.id;
      run.deck.push(makeCard(id, Boolean(run.pendingReward?.upgraded?.includes(id))));
      toast(`${CARD_LIBRARY[id].name} added to your deck 🂠`);
      sfx.gold();
      run.pendingReward = null;
      leaveToMap();
      break;
    }
    case "reward-skip":
      run.pendingReward = null;
      leaveToMap();
      break;
    case "rest-heal": {
      const healed = Math.min(run.maxHp - run.hp, Math.floor(run.maxHp * 0.3));
      run.hp += healed;
      toast(`Rested: +${healed} HP ♥`);
      sfx.heal();
      leaveToMap();
      break;
    }
    case "rest-upgrade-mode": run.restMode = "upgrade"; render(); break;
    case "rest-back": run.restMode = null; render(); break;
    case "rest-upgrade": {
      const card = run.deck.find((item) => item.uid === Number(el.dataset.uid));
      if (card && !card.upgraded) {
        card.upgraded = true;
        toast(`${CARD_LIBRARY[card.id].name}+ forged 🔨`);
        sfx.power();
      }
      leaveToMap();
      break;
    }
    case "shop-card": {
      const item = run.shop.cards.find((entry) => entry.id === el.dataset.id && !entry.sold);
      if (!item) break;
      if (run.gold < item.price) { toast("Not enough gold ◉"); break; }
      run.gold -= item.price;
      item.sold = true;
      run.deck.push(makeCard(item.id));
      toast(`${CARD_LIBRARY[item.id].name} bought 🂠`);
      sfx.gold();
      render();
      break;
    }
    case "shop-remove-mode": run.shopMode = "remove"; render(); break;
    case "shop-remove": {
      if (run.gold < run.shop.removePrice) { toast("Not enough gold ◉"); break; }
      const uid = Number(el.dataset.uid);
      const card = run.deck.find((item) => item.uid === uid);
      run.deck = run.deck.filter((item) => item.uid !== uid);
      run.gold -= run.shop.removePrice;
      run.shop.removePrice += 25;
      run.shopMode = null;
      toast(`${CARD_LIBRARY[card.id].name} burned away ✂`);
      sfx.death();
      render();
      break;
    }
    case "shop-heal": {
      if (run.gold < run.shop.healPrice || run.hp >= run.maxHp) break;
      run.gold -= run.shop.healPrice;
      run.hp = Math.min(run.maxHp, run.hp + 18);
      toast("Tonic drunk: +18 HP ✿");
      sfx.heal();
      render();
      break;
    }
    case "claim-treasure":
      gainRelic(run.pendingRelic);
      toast(`${RELICS[run.pendingRelic].name} claimed!`);
      sfx.victory();
      run.pendingRelic = null;
      leaveToMap();
      break;
    case "leave-room": leaveToMap(); break;
    default: break;
  }
}

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  handleAction(el.dataset.action, el, event);
});

app.addEventListener("contextmenu", (event) => {
  if (screen === "combat" && run?.combat?.selectedUid !== null) {
    event.preventDefault();
    run.combat.selectedUid = null;
    render();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    showDeck = false;
    showHelp = false;
    if (run?.combat) run.combat.selectedUid = null;
    render();
    return;
  }
  if (event.key.toLowerCase() === "d" && run && screen !== "title") {
    showDeck = !showDeck;
    render();
    return;
  }
  if (screen !== "combat" || !run?.combat) return;
  if (event.key === "Enter") { endTurn(); return; }
  const index = Number(event.key) - 1;
  const card = run.combat.hand[index];
  if (!card) return;
  // Number keys play the card outright (as the hint promises): targeted
  // cards hit the lowest-HP living enemy; mouse users can still aim.
  if (needsTarget(card) && CARD_LIBRARY[card.id].cost <= run.combat.energy) {
    const target = run.combat.enemies.filter((e) => !e.dead)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target) { tryPlay(card.uid, target.uid); return; }
  }
  clickCard(card.uid);
});

// Rich mid-run states so the game's own screenshots show a real climb.
// Open index.html#cover / #map / #reward / #boss to view them.
function markPathTo(targetId) {
  const parent = new Map();
  const queue = run.map.filter((n) => n.floor === 1).map((n) => n.id);
  for (const id of queue) parent.set(id, null);
  while (queue.length) {
    const id = queue.shift();
    if (id === targetId) break;
    for (const next of nodeById(run, id).next) {
      if (!parent.has(next)) { parent.set(next, id); queue.push(next); }
    }
  }
  let cursor = parent.get(targetId);
  const path = [];
  while (cursor) { path.push(cursor); cursor = parent.get(cursor); }
  for (const id of path.reverse()) nodeById(run, id).done = true;
  run.floorsCleared = path.length;
}

function enrichDeck(extra) {
  for (const [id, upgraded] of extra) run.deck.push(makeCard(id, upgraded));
}

function setupDemoState(name) {
  newRun(20261212);
  if (name === "map") {
    enrichDeck([["sparkDart", false], ["expose", true], ["twinFangs", false],
      ["aegisRune", false], ["flameWave", false]]);
    run.hp = 57; run.maxHp = 72; run.gold = 118;
    gainRelic("warDrum"); gainRelic("luckyCoin");
    const floor3 = run.map.find((n) => n.floor === 3 && n.column === 1);
    markPathTo(floor3.id);
    floor3.done = true;
    run.floorsCleared += 1;
    run.currentNodeId = floor3.id;
    run.floor = 3;
    screen = "map";
  } else if (name === "reward") {
    enrichDeck([["sparkDart", true], ["hamstring", false], ["ironWall", false],
      ["battleFocus", false], ["leechBlade", false], ["kindling", false]]);
    run.hp = 39; run.maxHp = 72; run.gold = 204; // Ember Heart raises both by 10
    gainRelic("emberHeart"); gainRelic("warDrum"); gainRelic("thornCharm");
    const elite = run.map.find((n) => n.floor === 5 && n.type === "elite")
      ?? run.map.find((n) => n.floor === 5);
    markPathTo(elite.id);
    run.currentNodeId = elite.id;
    run.floor = 5;
    run.pendingReward = { gold: 86, relic: "warDrum", potion: "elixir",
      upgraded: ["meteor"], cards: ["meteor", "echoSigil", "cinderHeart"] };
    screen = "reward";
  } else if (name === "boss") {
    enrichDeck([["flameWave", true], ["expose", true], ["twinFangs", true],
      ["grandCleave", true], ["fanFlames", false], ["ironWall", true],
      ["bloodPact", false], ["secondWind", false], ["stoneSkin", false],
      ["sparkDart", true], ["aegisRune", true]]);
    run.maxHp = 80; run.hp = 28; run.gold = 212; // becomes 38/90 with Ember Heart
    gainRelic("emberHeart"); gainRelic("brassBell");
    gainRelic("warDrum"); gainRelic("phoenixFeather");
    run.potions = ["salve", "emberDraught", null];
    markPathTo("boss");
    run.currentNodeId = "boss";
    run.floor = 8;
    createCombat(run, ["ashenArchivist"], rng);
    const c = run.combat;
    const boss = c.enemies[0];
    boss.hp = 61; boss.maxHp = 138; boss.strength = 4; boss.phase2 = true;
    boss.vulnerable = 2; boss.burn = 3; boss.block = 0;
    boss.patternIndex = 5; boss.intent = boss.pattern[5];
    c.turn = 6; c.energy = 3; c.block = 11; c.strength = 2; c.plated = 3;
    c.combo = 3; c.comboBonusUsed = true;
    c.hand = [makeCard("grandCleave", true), makeCard("fanFlames"),
      makeCard("bloodPact"), makeCard("ironWall", true), makeCard("secondWind")];
    c.drawPile = run.deck.slice(0, 8);
    c.discardPile = run.deck.slice(8, 13);
    c.selectedUid = c.hand[1].uid;
    run.log = ["⚔ The Ashen Archivist blocks the stair!",
      "Played Expose+. The Archivist is Vulnerable.",
      "Fan the Flames is ready — Burn 3 will bite hard.",
      "🔥 PHASE 2! Intent: a crushing 20-damage blow. Block or kill first!"];
    hooks.float(`e${boss.uid}`, "-18", "crit");
    screen = "combat";
  } else { // cover: an elite fight mid-climb, everything on screen at once
    enrichDeck([["flameWave", true], ["expose", false], ["twinFangs", false],
      ["executioner", false], ["aegisRune", true], ["kindling", false]]);
    run.maxHp = 72; run.hp = 44; run.gold = 137; // becomes 54/82 with Ember Heart
    gainRelic("emberHeart"); gainRelic("warDrum"); gainRelic("comboCharm");
    run.potions = ["emberDraught", "elixir", null];
    const elite = run.map.find((n) => n.floor === 4 && n.type === "elite")
      ?? run.map.find((n) => n.floor === 4);
    markPathTo(elite.id);
    run.currentNodeId = elite.id;
    run.floor = 4;
    createCombat(run, ["rustKnight", "lanternHag"], rng);
    const c = run.combat;
    const [knight, hag] = c.enemies;
    knight.hp = 41; knight.maxHp = 68; knight.vulnerable = 2; knight.burn = 2;
    knight.patternIndex = 0; knight.intent = knight.pattern[0];
    hag.hp = 29; hag.maxHp = 44; hag.poison = 3;
    hag.patternIndex = 1; hag.intent = hag.pattern[1];
    c.turn = 3; c.energy = 3; c.block = 8; c.strength = 1; c.combo = 2;
    c.hand = [makeCard("flameWave", true), makeCard("expose"),
      makeCard("twinFangs"), makeCard("aegisRune", true), makeCard("executioner")];
    c.drawPile = run.deck.slice(0, 7);
    c.discardPile = run.deck.slice(7, 11);
    c.selectedUid = c.hand[4].uid;
    run.log = ["⚔ Rust Knight + Lantern Hag block the stair!",
      "Played Kindling. Rust Knight: Burn 2.",
      "Twin Fangs hit twice for 8. Poison eats at the Hag.",
      "Executioner is ready — Vulnerable means +8 more!"];
    hooks.float(`e${knight.uid}`, "-14", "crit");
    screen = "combat";
  }
  render();
}

// Drifting embers behind every screen.
function startEmbers() {
  const canvas = document.getElementById("embers");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  const particles = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * 2.4,
    speed: 0.008 + Math.random() * 0.03,
    sway: Math.random() * Math.PI * 2,
  }));
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.y -= p.speed * dt;
      p.sway += dt * 1.4;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const x = (p.x + Math.sin(p.sway) * 0.008) * width;
      const y = p.y * height;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, p.r * 4);
      glow.addColorStop(0, "rgba(255, 176, 92, 0.85)");
      glow.addColorStop(1, "rgba(255, 122, 45, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const demo = window.location.hash.replace("#", "");
if (["cover", "map", "reward", "boss"].includes(demo)) {
  setupDemoState(demo);
} else {
  newRun();
  screen = "title";
  render();
}
startEmbers();
