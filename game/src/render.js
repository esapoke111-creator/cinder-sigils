// Rendering: every screen is HTML built from run state; main.js binds clicks.
import { CARD_LIBRARY, RELICS, POTIONS, cardDef } from "./cards.js";
import { intentText, intentHint } from "./enemies.js";
import { NODE_META, availableNodes } from "./map.js";
import {
  backdropSvg, relicTrayHtml, potionTrayHtml, comboMeterHtml,
  stairStripHtml, objectiveBannerHtml,
} from "./scene.js";

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

export function cardHtml(card, { action = "card", index = -1, playable = true,
  selected = false, price = null, sold = false } = {}) {
  const def = cardDef(card);
  const text = card.upgraded ? def.upText : def.text;
  return `
  <button class="card rarity-${def.rarity} ${playable ? "playable" : "unplayable"}
      ${selected ? "selected" : ""} ${sold ? "sold" : ""}"
    style="--hue:${def.hue}" data-action="${action}"
    data-uid="${card.uid}" data-id="${card.id}" ${sold ? "disabled" : ""}
    aria-label="${esc(def.name)}, cost ${def.cost}. ${esc(text)}">
    <span class="card-cost">${def.cost}</span>
    ${index >= 0 ? `<span class="card-key">${index + 1}</span>` : ""}
    <span class="card-name">${esc(def.name)}${card.upgraded ? "+" : ""}</span>
    <span class="card-art"><span class="card-icon">${def.icon}</span></span>
    <span class="card-type">${def.type} · ${def.rarity}</span>
    <span class="card-text">${esc(text)}</span>
    ${price !== null ? `<span class="card-price">${sold ? "SOLD" : `◉ ${price} gold`}</span>` : ""}
  </button>`;
}

function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip block-chip">⛨ ${entity.block}</span>`);
  if (entity.strength > 0) chips.push(`<span class="chip buff-chip">▲ STR ${entity.strength}</span>`);
  if (entity.plated > 0) chips.push(`<span class="chip buff-chip">⛨ Plated ${entity.plated}</span>`);
  if (entity.vulnerable > 0) chips.push(`<span class="chip debuff-chip">◎ Vuln ${entity.vulnerable}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip debuff-chip">▼ Weak ${entity.weak}</span>`);
  if (!isPlayer && entity.burn > 0) chips.push(`<span class="chip burn-chip">🔥 ${entity.burn}</span>`);
  if (!isPlayer && entity.poison > 0) chips.push(`<span class="chip poison-chip">☣ ${entity.poison}</span>`);
  return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
}

function floatsHtml(floats, key) {
  return floats.filter((f) => f.key === key)
    .map((f) => `<span class="float-num ${f.cls}">${esc(f.text)}</span>`).join("");
}

export function hpBar(hp, maxHp, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span>${hp} / ${maxHp}</span></div>`;
}

// Character sprites: Kenney "Tiny Dungeon" (CC0 1.0, kenney.nl), one
// sprite per enemy kind, staged on a glowing pedestal. See
// game/assets/LICENSE-KENNEY.txt. The SVG silhouettes below remain as a
// fallback style reference.
const SPRITES = {
  mite: "tile_0122", wraith: "tile_0121", ox: "tile_0109", hag: "tile_0111",
  knight: "tile_0096", serpent: "tile_0120", choir: "tile_0108", boss: "tile_0110",
};
export function enemyArt(enemy) {
  const sprite = SPRITES[enemy.kind] ?? "tile_0122";
  return `<span class="sprite-stage ${enemy.boss ? "boss-stage" : ""}">
    <img class="sprite" src="assets/${sprite}.png" alt="${esc(enemy.name)}">
  </span>`;
}
function enemyArtSvgFallback(enemy) {
  const h = enemy.hue;
  const body = `hsl(${h} 65% 46%)`;
  const dark = `hsl(${h} 70% 26%)`;
  const light = `hsl(${h} 90% 72%)`;
  const eye = "#fff7d6";
  const shapes = {
    mite: `
      <path d="M30 118 L12 140 M52 126 L40 150 M148 118 L168 140 M128 126 L142 150"
        stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="90" cy="92" rx="58" ry="46" fill="${body}"/>
      <path d="M90 48 Q96 92 90 138" stroke="${dark}" stroke-width="6" fill="none"/>
      <path d="M62 54 Q40 22 22 26 M118 54 Q140 22 158 26" stroke="${dark}"
        stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="20" cy="26" r="8" fill="${light}"/><circle cx="160" cy="26" r="8" fill="${light}"/>
      <circle cx="68" cy="86" r="10" fill="${eye}"/><circle cx="112" cy="86" r="10" fill="${eye}"/>
      <circle cx="68" cy="88" r="4.5" fill="#1a0f0a"/><circle cx="112" cy="88" r="4.5" fill="#1a0f0a"/>
      <path d="M72 116 Q90 126 108 116" stroke="#1a0f0a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    wraith: `
      <path d="M90 14 Q138 40 134 96 L126 150 L106 128 L90 152 L72 128 L54 150 L46 96 Q42 40 90 14Z"
        fill="${body}" opacity="0.92"/>
      <path d="M90 14 Q138 40 134 96 L128 138 Q110 60 90 30 Q70 60 52 138 L46 96 Q42 40 90 14Z"
        fill="${light}" opacity="0.35"/>
      <ellipse cx="68" cy="72" rx="9" ry="14" fill="#0b1620"/>
      <ellipse cx="112" cy="72" rx="9" ry="14" fill="#0b1620"/>
      <ellipse cx="90" cy="108" rx="10" ry="16" fill="#0b1620"/>
      <path d="M46 96 Q18 104 14 128 M134 96 Q162 104 166 128" stroke="${dark}"
        stroke-width="10" fill="none" stroke-linecap="round"/>`,
    ox: `
      <path d="M38 44 Q6 30 12 66 Q30 58 44 70 M142 44 Q174 30 168 66 Q150 58 136 70"
        fill="none" stroke="${light}" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="90" cy="96" rx="62" ry="52" fill="${body}"/>
      <ellipse cx="90" cy="122" rx="34" ry="24" fill="${light}"/>
      <circle cx="76" cy="120" r="6" fill="${dark}"/><circle cx="104" cy="120" r="6" fill="${dark}"/>
      <circle cx="58" cy="82" r="8" fill="${eye}"/><circle cx="122" cy="82" r="8" fill="${eye}"/>
      <circle cx="58" cy="84" r="3.6" fill="#120d08"/><circle cx="122" cy="84" r="3.6" fill="#120d08"/>
      <path d="M40 52 Q58 26 82 44 M140 52 Q122 26 98 44" stroke="${dark}" stroke-width="8"
        fill="none" stroke-linecap="round"/>
      <circle cx="90" cy="146" r="9" fill="none" stroke="#ffd166" stroke-width="5"/>`,
    hag: `
      <path d="M90 8 L128 74 L52 74Z" fill="${dark}"/>
      <ellipse cx="90" cy="76" rx="56" ry="12" fill="${dark}"/>
      <circle cx="90" cy="104" r="34" fill="${light}"/>
      <circle cx="76" cy="100" r="6" fill="#1c1206"/><circle cx="104" cy="100" r="6" fill="#1c1206"/>
      <path d="M74 122 Q90 132 108 120" stroke="#1c1206" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M52 132 Q90 112 128 132 L138 156 L42 156Z" fill="${body}"/>
      <path d="M132 96 L152 84" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>
      <rect x="140" y="82" width="30" height="38" rx="7" fill="#2b1c08" stroke="#ffd166" stroke-width="4"/>
      <circle cx="155" cy="101" r="10" fill="#ffca5f"/>`,
    knight: `
      <path d="M90 16 Q126 26 124 74 L118 104 L62 104 L56 74 Q54 26 90 16Z" fill="${body}"/>
      <path d="M90 16 Q96 60 90 104" stroke="${dark}" stroke-width="6" fill="none"/>
      <rect x="64" y="58" width="52" height="10" rx="5" fill="#0d141c"/>
      <circle cx="78" cy="63" r="3.4" fill="#ffdf6b"/><circle cx="102" cy="63" r="3.4" fill="#ffdf6b"/>
      <path d="M90 8 Q112 2 124 20 Q104 18 94 30Z" fill="#ff5c5c"/>
      <path d="M34 96 L74 86 L74 132 Q54 148 34 132Z" fill="${dark}" stroke="${light}" stroke-width="4"/>
      <path d="M54 96 L54 132 M40 110 L68 110" stroke="${light}" stroke-width="5"/>
      <path d="M132 140 L158 62" stroke="#dfe9f5" stroke-width="9" stroke-linecap="round"/>
      <path d="M124 128 L146 140" stroke="#ffd166" stroke-width="8" stroke-linecap="round"/>
      <path d="M62 104 L118 104 L128 156 L52 156Z" fill="${dark}"/>`,
    serpent: `
      <path d="M24 140 Q60 104 96 132 Q132 158 158 124" fill="none" stroke="${body}"
        stroke-width="30" stroke-linecap="round"/>
      <path d="M40 108 Q74 76 112 96" fill="none" stroke="${dark}" stroke-width="24" stroke-linecap="round"/>
      <path d="M112 96 Q138 78 134 44" fill="none" stroke="${body}" stroke-width="24" stroke-linecap="round"/>
      <ellipse cx="134" cy="38" rx="24" ry="18" fill="${body}" transform="rotate(-18 134 38)"/>
      <circle cx="140" cy="32" r="5" fill="${eye}"/>
      <path d="M154 44 L176 38 M166 40 L176 30" stroke="#ff5c7a" stroke-width="5" stroke-linecap="round"/>
      <path d="M56 96 L66 78 L76 94 M88 88 L98 70 L108 86" fill="${light}"/>`,
    choir: `
      ${[48, 90, 132].map((x, i) => `
        <ellipse cx="${x}" cy="${i === 1 ? 74 : 92}" rx="30" ry="42" fill="${i === 1 ? body : dark}"/>
        <ellipse cx="${x - 10}" cy="${i === 1 ? 62 : 80}" rx="5" ry="9" fill="${eye}"/>
        <ellipse cx="${x + 10}" cy="${i === 1 ? 62 : 80}" rx="5" ry="9" fill="${eye}"/>
        <ellipse cx="${x}" cy="${i === 1 ? 94 : 112}" rx="8" ry="14" fill="#140a1c"/>
        ${[-14, -5, 5, 14].map((dx) => `<path d="M${x + dx} ${i === 1 ? 82 : 100} l4 8 l4 -8Z" fill="#fff7d6"/>`).join("")}
      `).join("")}
      <path d="M30 150 Q90 128 150 150 L150 160 L30 160Z" fill="${dark}"/>`,
    boss: `
      <path d="M90 30 Q142 58 138 116 L146 158 L34 158 L42 116 Q38 58 90 30Z" fill="${dark}"/>
      <path d="M90 30 Q142 58 138 116 L142 146 Q112 74 90 48 Q68 74 38 146 L42 116 Q38 58 90 30Z"
        fill="${body}" opacity="0.75"/>
      <circle cx="90" cy="66" r="30" fill="${light}"/>
      <path d="M62 44 L72 20 L86 40 L96 16 L108 40 L120 22 L118 48 Q90 34 62 44Z" fill="#ffd166"/>
      <circle cx="78" cy="64" r="5.5" fill="#160b24"/><circle cx="102" cy="64" r="5.5" fill="#160b24"/>
      <path d="M76 84 Q90 76 104 84" stroke="#160b24" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M48 112 Q69 100 90 112 Q111 100 132 112 L132 146 Q111 134 90 146 Q69 134 48 146Z"
        fill="#f4e7c8" stroke="#8a6d3b" stroke-width="4"/>
      <path d="M90 112 L90 146 M58 118 Q72 112 82 118 M98 118 Q110 112 122 118" stroke="#8a6d3b"
        stroke-width="3.4" fill="none"/>
      <circle cx="34" cy="96" r="9" fill="#ff9a5c"/><circle cx="146" cy="96" r="9" fill="#ff9a5c"/>`,
  };
  return `<svg viewBox="0 0 180 165" class="enemy-svg" role="img"
    aria-label="${esc(enemy.name)}">${shapes[enemy.kind] ?? shapes.mite}</svg>`;
}

export function playerArt() {
  return `<span class="sprite-stage player-stage">
    <img class="sprite player-sprite" src="assets/tile_0084.png" alt="The Sigil Keeper">
  </span>`;
}
function playerArtSvgFallback() {
  return `<svg viewBox="0 0 180 165" class="enemy-svg" role="img" aria-label="The Sigil Keeper">
    <path d="M90 18 Q136 44 130 102 L140 158 L40 158 L50 102 Q44 44 90 18Z" fill="#27354d"/>
    <path d="M90 18 Q136 44 130 102 L136 140 Q108 66 90 42 Q72 66 44 140 L50 102 Q44 44 90 18Z"
      fill="#3d5a80" opacity="0.8"/>
    <circle cx="90" cy="72" r="27" fill="#f2c99a"/>
    <path d="M63 66 Q90 38 117 66 Q104 52 90 54 Q76 52 63 66Z" fill="#1d2738"/>
    <circle cx="79" cy="72" r="4.4" fill="#17202e"/><circle cx="101" cy="72" r="4.4" fill="#17202e"/>
    <path d="M79 90 Q90 96 101 90" stroke="#17202e" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="90" cy="122" r="17" fill="none" stroke="#ffb35c" stroke-width="5"/>
    <path d="M90 108 L98 122 L90 136 L82 122Z" fill="#ff8a3d"/>
    <path d="M48 112 Q26 124 22 146 M132 112 Q154 124 158 146" stroke="#27354d"
      stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="22" cy="148" r="9" fill="#ffb35c"/><circle cx="158" cy="148" r="9" fill="#ffb35c"/>
  </svg>`;
}

export function hudHtml(run) {
  const relics = run.relics.map((id) =>
    `<span class="relic-icon" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`,
  ).join("");
  return `<header class="hud">
    <div class="hud-title">🔥 CINDER SIGILS</div>
    <div class="hud-stat hp-stat"><span>♥</span>${hpBar(run.hp, run.maxHp)}</div>
    <div class="hud-stat gold-stat" title="Gold">◉ ${run.gold}</div>
    <div class="hud-stat" title="Floor">🪜 Floor ${run.floor} / 8</div>
    <button class="hud-btn" data-action="show-deck" title="View your deck (D)">
      🂠 Deck ${run.deck.length}</button>
    <div class="hud-relics">${relics || '<span class="dim">no relics yet</span>'}</div>
    <button class="hud-btn" data-action="toggle-mute" title="Sound on/off">🔊</button>
    <button class="hud-btn" data-action="show-help" title="How to play">?</button>
  </header>`;
}

export function miniMapHtml(run) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  let cells = "";
  for (let floor = 1; floor <= 8; floor++) {
    const nodes = run.map.filter((n) => n.floor === floor);
    cells += `<div class="mini-col">`;
    for (let col = 0; col < 3; col++) {
      const node = nodes.find((n) => n.column === col);
      if (!node) { cells += `<span class="mini-node empty"></span>`; continue; }
      const meta = NODE_META[node.type];
      const cls = node.done ? "done" : node.id === run.currentNodeId ? "current"
        : available.has(node.id) ? "available" : "";
      cells += `<span class="mini-node ${cls}" style="--node:${meta.color}"
        title="Floor ${floor}: ${meta.label}">${node.done ? "✓" : meta.icon}</span>`;
    }
    cells += `<span class="mini-floor">${floor === 8 ? "BOSS" : "F" + floor}</span></div>`;
  }
  return `<div class="mini-map"><div class="rail-title">🗺 THE ASHEN STAIR</div>
    <div class="mini-cols">${cells}</div></div>`;
}

function enemyHtml(run, enemy, floats) {
  const c = run.combat;
  const targetable = c.selectedUid !== null && !enemy.dead;
  return `<div class="enemy ${enemy.dead ? "dead" : ""} ${enemy.boss ? "boss" : ""}
      ${targetable ? "targetable" : ""}"
    data-action="enemy" data-uid="${enemy.uid}"
    style="--scale:${enemy.scale}" role="button"
    aria-label="${esc(enemy.name)}, ${enemy.hp} of ${enemy.maxHp} HP">
    <div class="intent intent-${enemy.intent.kind}" title="${esc(intentHint(enemy.intent))}">
      <strong>${intentText(enemy.intent, enemy.strength)}</strong>
      <small>${esc(intentHint(enemy.intent))}</small>
    </div>
    <div class="enemy-art">${enemyArt(enemy)}${floatsHtml(floats, `e${enemy.uid}`)}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.boss ? " ♛" : ""}
      ${enemy.phase2 ? '<span class="phase-badge">🔥 PHASE 2</span>' : ""}
      ${enemy.enraged ? '<span class="phase-badge">💢 ENRAGED</span>' : ""}</div>
    ${hpBar(enemy.hp, enemy.maxHp, "enemy-hp")}
    ${statusChips(enemy)}
  </div>`;
}

export function combatHtml(run, floats) {
  const c = run.combat;
  const node = run.map.find((n) => n.id === run.currentNodeId);
  const roomLabel = node ? `Floor ${node.floor} · ${NODE_META[node.type].label}` : "";
  const energyPips = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="energy-pip ${i < c.energy ? "full" : ""}"></span>`).join("");
  const hand = c.hand.map((card, i) => cardHtml(card, {
    index: i,
    playable: cardDef(card).cost <= c.energy && !c.locked,
    selected: c.selectedUid === card.uid,
  })).join("");
  const hint = c.locked ? "Enemies are acting…"
    : c.selectedUid !== null ? "🎯 Choose an enemy target (right-click to cancel)"
    : "Click a card to play it · keys 1–9 work too";
  return `<div class="screen combat-screen">
    ${hudHtml(run)}
    <div class="tray-row">
      ${stairStripHtml(run)}
      ${relicTrayHtml(run)}
      ${potionTrayHtml(run)}
      ${comboMeterHtml(c)}
    </div>
    <main class="stage">
      <section class="arena">
        <div class="arena-top">
          <span class="room-label">${esc(roomLabel)}</span>
          <span class="turn-label">TURN ${c.turn}</span>
          ${objectiveBannerHtml(node)}
          <span class="arena-hint">${hint}</span>
        </div>
        <div class="battlefield">
          ${backdropSvg(run.floor, node?.type)}
          <div class="player-zone">
            <div class="player-art">${playerArt()}${floatsHtml(floats, "player")}</div>
            <div class="enemy-name">Sigil Keeper (you)</div>
            ${hpBar(run.hp, run.maxHp, "player-hp")}
            ${statusChips(c, true)}
          </div>
          <div class="enemies">${c.enemies.map((e) => enemyHtml(run, e, floats)).join("")}</div>
        </div>
        <div class="hand-row">
          <div class="side-stack">
            <div class="energy-box" title="Energy">
              <div class="energy-num">${c.energy}<span>/${c.maxEnergy}</span></div>
              <div class="energy-pips">${energyPips}</div><small>ENERGY</small>
            </div>
            <div class="pile draw-pile" title="Draw pile">
              <span class="pile-count">${c.drawPile.length}</span><small>DECK</small></div>
          </div>
          <div class="hand">${hand || '<div class="empty-hand">Hand empty — end your turn</div>'}</div>
          <div class="side-stack">
            <button class="end-turn" data-action="end-turn" ${c.locked ? "disabled" : ""}>
              END TURN ⏭<small>Enter</small></button>
            <div class="pile discard-pile" title="Discard pile">
              <span class="pile-count">${c.discardPile.length}</span><small>DISCARD</small></div>
          </div>
        </div>
        <div class="log-strip"><span class="tray-label">📜 LOG</span>${run.log.slice(-2).map((line) =>
          `<span class="log-line">${esc(line)}</span>`).join('<span class="log-sep">·</span>')}</div>
      </section>
    </main>
  </div>`;
}

function nodePosition(node) {
  return { x: 5 + (node.floor - 1) * 12.4, y: [24, 52, 80][node.column] };
}

export function mapHtml(run) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  let lines = "";
  for (const node of run.map) {
    const from = nodePosition(node);
    for (const nextId of node.next) {
      const target = run.map.find((n) => n.id === nextId);
      const to = nodePosition(target);
      const traveled = node.done && target.done;
      const open = node.done && available.has(target.id);
      lines += `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"
        class="map-line ${traveled ? "traveled" : open ? "open" : ""}"/>`;
    }
  }
  const nodes = run.map.map((node) => {
    const pos = nodePosition(node);
    const meta = NODE_META[node.type];
    const isAvailable = available.has(node.id);
    const cls = node.done ? "done" : node.id === run.currentNodeId ? "current"
      : isAvailable ? "available" : "locked";
    return `<button class="map-node ${cls} ${node.type === "boss" ? "boss-node" : ""}"
      style="left:${pos.x}%;top:${pos.y}%;--node:${meta.color}"
      data-action="map-node" data-id="${node.id}" ${isAvailable ? "" : "disabled"}
      aria-label="Floor ${node.floor} ${meta.label}">
      <span class="map-icon">${node.done ? "✓" : meta.icon}</span>
      <span class="map-label">${meta.label}</span>
    </button>`;
  }).join("");
  const floorLabels = Array.from({ length: 8 }, (_, i) =>
    `<span class="floor-label" style="left:${5 + i * 12.4}%">${i === 7 ? "♛ BOSS" : "FLOOR " + (i + 1)}</span>`,
  ).join("");
  return `<div class="screen map-screen">
    ${hudHtml(run)}
    <main class="map-main">
      <h1 class="map-title">🗺 Choose your next room</h1>
      <p class="map-sub">Climb the Ashen Stair. Every room you clear grows your deck —
        the Archivist waits at the top. Glowing rooms are reachable.</p>
      <div class="map-board">
        <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
        ${nodes}${floorLabels}
      </div>
      <div class="map-legend">${Object.values(NODE_META).map((m) =>
        `<span style="--node:${m.color}"><b>${m.icon}</b> ${m.label}</span>`).join("")}</div>
    </main>
  </div>`;
}

export function titleHtml(sampleCards) {
  return `<div class="screen title-screen">
    <div class="title-inner">
      <div class="title-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1 class="game-title">CINDER<br>SIGILS</h1>
      <p class="title-sub">Climb the Ashen Stair. Build a deck of burning sigils,
        read every enemy's intent, and burn the Archivist's library down.</p>
      <button class="big-btn" data-action="start-run">▶ &nbsp;BEGIN THE CLIMB</button>
      <div class="title-cards">${sampleCards.map((card) =>
        cardHtml(card, { action: "noop" })).join("")}</div>
      <div class="howto-row">
        <div class="howto"><b>🂠 Build</b><span>Win fights, draft 1 of 3 cards,
          upgrade at rests, shop, and collect relics.</span></div>
        <div class="howto"><b>⚡ Spend</b><span>3 Energy a turn, draw 5.
          Click a card, then click its target.</span></div>
        <div class="howto"><b>👁 Read</b><span>Intent bubbles show exactly what
          each enemy will do. Plan Block around them.</span></div>
        <div class="howto"><b>🗺 Climb</b><span>7 branching floors of battles,
          elites, rests and shops — then the boss.</span></div>
      </div>
      <p class="title-foot">Keyboard: 1–9 play cards · Enter ends turn · D views deck · M map</p>
    </div>
  </div>`;
}

function overlayShell(run, inner, cls = "") {
  return `<div class="screen overlay-screen ${cls}">${hudHtml(run)}
    <main class="overlay-main">${inner}</main></div>`;
}

export function rewardHtml(run) {
  const reward = run.pendingReward;
  const cards = reward.cards.map((id) =>
    cardHtml({ uid: 0, id, upgraded: Boolean(reward.upgraded?.includes(id)) },
      { action: "reward-card" })).join("");
  const relicLine = reward.relic
    ? `<div class="relic-banner">${RELICS[reward.relic].icon}
        <b>${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}</div>`
    : "";
  return overlayShell(run, `
    <h1 class="overlay-title victory-title">🏆 VICTORY!</h1>
    <p class="overlay-sub">The room is ash. You loot <b class="gold-text">◉ ${reward.gold} gold</b>.</p>
    ${relicLine}
    ${reward.potion ? `<div class="relic-banner">${POTIONS[reward.potion].icon}
      Potion found: <b>${esc(POTIONS[reward.potion].name)}</b> — ${esc(POTIONS[reward.potion].text)}</div>` : ""}
    <h2 class="choose-label">Choose a card for your deck <span class="dim">(or skip to stay lean)</span></h2>
    <div class="choice-row">${cards}</div>
    <button class="ghost-btn" data-action="reward-skip">Skip — keep the deck lean</button>`);
}

export function restHtml(run) {
  const healAmount = Math.floor(run.maxHp * 0.3);
  if (run.restMode === "upgrade") {
    const upgradable = run.deck.filter((card) => !card.upgraded);
    return overlayShell(run, `
      <h1 class="overlay-title">🔨 Upgrade a card</h1>
      <p class="overlay-sub">The campfire's heat reforges one sigil permanently.</p>
      <div class="deck-grid">${upgradable.map((card) =>
        cardHtml(card, { action: "rest-upgrade" })).join("") ||
        '<p>Every card is already upgraded.</p>'}</div>
      <button class="ghost-btn" data-action="rest-back">← Back</button>`);
  }
  return overlayShell(run, `
    <h1 class="overlay-title">🔥 A quiet landing</h1>
    <p class="overlay-sub">Embers, a kettle, and a moment to breathe.
      You are at <b>${run.hp}/${run.maxHp} HP</b>.</p>
    <div class="choice-row">
      <button class="choice-panel" data-action="rest-heal">
        <span class="choice-icon">♥</span><b>Rest</b>
        <span>Heal ${healAmount} HP (30% of max)</span></button>
      <button class="choice-panel" data-action="rest-upgrade-mode">
        <span class="choice-icon">🔨</span><b>Forge</b>
        <span>Upgrade one card in your deck</span></button>
    </div>`);
}

export function shopHtml(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item) => cardHtml(
    { uid: 0, id: item.id, upgraded: false },
    { action: "shop-card", price: item.price, sold: item.sold,
      playable: run.gold >= item.price })).join("");
  return overlayShell(run, `
    <h1 class="overlay-title">◉ The Ash Peddler</h1>
    <p class="overlay-sub">“Sigils, secrets, second chances. You have
      <b class="gold-text">◉ ${run.gold} gold</b>.”</p>
    <div class="choice-row">${cards}</div>
    <div class="shop-services">
      <button class="choice-panel small" data-action="shop-remove-mode"
        ${run.gold < shop.removePrice ? "disabled" : ""}>
        <span class="choice-icon">✂</span><b>Burn a card</b>
        <span>Remove one card · ◉ ${shop.removePrice}</span></button>
      <button class="choice-panel small" data-action="shop-heal"
        ${run.gold < shop.healPrice || run.hp >= run.maxHp ? "disabled" : ""}>
        <span class="choice-icon">✿</span><b>Herbal tonic</b>
        <span>Heal 18 HP · ◉ ${shop.healPrice}</span></button>
      <button class="choice-panel small" data-action="leave-room">
        <span class="choice-icon">🪜</span><b>Climb on</b>
        <span>Back to the map</span></button>
    </div>
    ${run.shopMode === "remove" ? `<h2 class="choose-label">Choose a card to burn forever</h2>
      <div class="deck-grid">${run.deck.map((card) =>
        cardHtml(card, { action: "shop-remove" })).join("")}</div>` : ""}`);
}

export function treasureHtml(run) {
  const relic = run.pendingRelic;
  return overlayShell(run, `
    <h1 class="overlay-title">▣ A sealed coffer</h1>
    <p class="overlay-sub">Inside, wrapped in scorched silk:</p>
    <div class="relic-banner big">${RELICS[relic].icon}
      <b>${esc(RELICS[relic].name)}</b> — ${esc(RELICS[relic].text)}</div>
    <button class="big-btn" data-action="claim-treasure">Take it &amp; climb</button>`);
}

export function mysteryHtml(run) {
  return overlayShell(run, `
    <h1 class="overlay-title">? Something stirs…</h1>
    <p class="overlay-sub mystery-text">${esc(run.mysteryText)}</p>
    ${run.mysteryGain ? `<div class="relic-banner">${esc(run.mysteryGain)}</div>` : ""}
    <button class="big-btn" data-action="leave-room">Climb on</button>`);
}

export function deckOverlayHtml(run) {
  const sorted = [...run.deck].sort((a, b) =>
    CARD_LIBRARY[a.id].name.localeCompare(CARD_LIBRARY[b.id].name));
  return `<div class="modal-backdrop" data-action="close-deck">
    <div class="modal" role="dialog" aria-label="Your deck">
      <h2>🂠 Your deck — ${run.deck.length} cards</h2>
      <div class="deck-grid">${sorted.map((card) =>
        cardHtml(card, { action: "noop" })).join("")}</div>
      <button class="big-btn" data-action="close-deck">Close (D)</button>
    </div></div>`;
}

export function helpOverlayHtml() {
  return `<div class="modal-backdrop" data-action="close-help">
    <div class="modal help-modal" role="dialog" aria-label="How to play">
      <h2>🔥 How to climb</h2>
      <ul>
        <li><b>Goal:</b> clear 7 floors of rooms and defeat the Ashen Archivist.</li>
        <li><b>Combat:</b> draw 5 cards, spend 3 Energy. Click a card, then its target.
          Keys 1–9 select, Enter ends the turn.</li>
        <li><b>Intents:</b> the bubble over each enemy is exactly what it does next.</li>
        <li><b>Block</b> absorbs damage and resets each turn. <b>Vulnerable</b> = +50%
          damage taken. <b>Weak</b> = −25% damage dealt.</li>
        <li><b>Burn / Poison</b> damage enemies before they act, then fade by 1.</li>
        <li><b>Deckbuilding:</b> draft after wins, upgrade at rests, burn weak cards
          at shops. A lean deck draws its best cards more often.</li>
      </ul>
      <button class="big-btn" data-action="close-help">Back to the climb</button>
    </div></div>`;
}

export function endHtml(run, won) {
  const score = run.floorsCleared * 100 + run.gold + run.deck.length * 5
    + run.relics.length * 40 + (won ? 500 + run.hp * 4 : 0);
  return `<div class="screen end-screen ${won ? "won" : "lost"}">
    <div class="title-inner">
      <div class="title-kicker">${won ? "THE LIBRARY BURNS FREE" : "THE STAIR CLAIMS ANOTHER"}</div>
      <h1 class="game-title end-title">${won ? "🏆 VICTORY" : "💀 DEFEAT"}</h1>
      <p class="title-sub">${won
        ? "The Ashen Archivist is ash, and every stolen story drifts home on the wind."
        : `You fell on floor ${run.floor}. Your sigils scatter — but the stair remembers.`}</p>
      <div class="stat-grid">
        <div><b>${run.floorsCleared}</b><span>rooms cleared</span></div>
        <div><b>${run.deck.length}</b><span>cards in deck</span></div>
        <div><b>${run.relics.length}</b><span>relics held</span></div>
        <div><b>◉ ${run.gold}</b><span>gold</span></div>
        <div><b>${Math.max(0, run.hp)}</b><span>HP left</span></div>
        <div><b>${score}</b><span>score</span></div>
      </div>
      <button class="big-btn" data-action="start-run">↻ &nbsp;CLIMB AGAIN</button>
    </div></div>`;
}
