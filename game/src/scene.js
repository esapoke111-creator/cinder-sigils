// Scene dressing: the burning library backdrop and the run-status trays
// (relics with names, potions, combo meter, stair progress) that make a
// screenshot read as a complete deckbuilder at a glance.
import { RELICS, POTIONS } from "./cards.js";
import { NODE_META } from "./map.js";

function bookshelf(x, width, hueShift) {
  let books = "";
  let cursor = x + 8;
  let seed = x * 7 + hueShift;
  while (cursor < x + width - 14) {
    seed = (seed * 37 + 11) % 997;
    const w = 9 + (seed % 9);
    const h = 52 + (seed % 34);
    const hue = [18, 38, 200, 265, 140, 330][seed % 6];
    books += `<rect x="${cursor}" y="${196 - h}" width="${w}" height="${h}" rx="2"
      fill="hsl(${hue} 42% ${20 + (seed % 14)}%)"/>`;
    cursor += w + 3;
  }
  return `<g opacity="0.9">
    <rect x="${x}" y="96" width="${width}" height="112" rx="6" fill="#160d14"/>
    ${books}
    <rect x="${x}" y="196" width="${width}" height="9" fill="#2b1a12"/>
    <rect x="${x}" y="92" width="${width}" height="8" fill="#2b1a12"/>
  </g>`;
}

export function backdropSvg(floor, nodeType) {
  const boss = nodeType === "boss";
  const moon = boss ? "#ff8a7a" : "#ffe9bb";
  return `<svg class="backdrop" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice"
    aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${boss ? "#2a0f1e" : "#131a33"}"/>
        <stop offset="0.55" stop-color="${boss ? "#3d1420" : "#1d1836"}"/>
        <stop offset="1" stop-color="#241118"/>
      </linearGradient>
      <radialGradient id="moonGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="${moon}" stop-opacity="0.95"/>
        <stop offset="0.55" stop-color="${moon}" stop-opacity="0.35"/>
        <stop offset="1" stop-color="${moon}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a2118"/>
        <stop offset="1" stop-color="#170c0a"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="460" fill="url(#sky)"/>
    <circle cx="1010" cy="92" r="120" fill="url(#moonGlow)"/>
    <circle cx="1010" cy="92" r="46" fill="${moon}"/>
    <circle cx="992" cy="78" r="9" fill="rgba(120,80,60,0.35)"/>
    <circle cx="1028" cy="106" r="7" fill="rgba(120,80,60,0.3)"/>
    ${[70, 210, 350, 490, 630, 770].map((x) => `
      <path d="M${x} 300 L${x} 120 Q${x + 55} 62 ${x + 110} 120 L${x + 110} 300Z"
        fill="rgba(255,214,150,0.07)" stroke="rgba(255,190,120,0.16)" stroke-width="3"/>`).join("")}
    ${bookshelf(24, 150, 3)}${bookshelf(196, 150, 9)}${bookshelf(854, 150, 5)}
    <g opacity="0.95">
      <path d="M430 300 L560 208 L690 300Z" fill="#1c1020"/>
      <path d="M470 300 L560 232 L650 300Z" fill="#26162a"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${500 + i * 6}" y="${268 - i * 17}"
        width="${120 - i * 12}" height="8" rx="3" fill="rgba(255,179,92,${0.24 + i * 0.1})"/>`).join("")}
    </g>
    <rect y="300" width="1200" height="160" fill="url(#floorGrad)"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="${i * 240 - 80}" y1="460"
      x2="${420 + i * 72}" y2="300" stroke="rgba(255,190,120,0.13)" stroke-width="3"/>`).join("")}
    <ellipse cx="600" cy="392" rx="520" ry="46" fill="rgba(255,138,61,0.13)"/>
    ${boss ? `<g fill="#ff7a3d" opacity="0.8">
      ${[120, 300, 520, 760, 980].map((x, i) => `<path d="M${x} 330 Q${x + 16} ${268 - i * 9}
        ${x + 4} 226 Q${x + 34} 282 ${x + 30} 330Z"/>`).join("")}</g>` : ""}
    <text x="36" y="52" class="backdrop-floor">FLOOR ${floor}${boss ? " · FINAL BOSS" : ""}</text>
  </svg>`;
}

export function relicTrayHtml(run) {
  if (!run.relics.length) {
    return `<div class="relic-tray"><span class="tray-label">RELICS</span>
      <span class="tray-empty">win an elite or open treasure</span></div>`;
  }
  const chips = run.relics.map((id) => `<span class="relic-chip"
    title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}
    <b>${RELICS[id].name}</b></span>`).join("");
  return `<div class="relic-tray"><span class="tray-label">RELICS</span>${chips}</div>`;
}

export function potionTrayHtml(run) {
  const slots = [0, 1, 2].map((slot) => {
    const id = run.potions?.[slot];
    if (!id) return `<span class="potion-slot empty" title="Empty potion slot">·</span>`;
    const potion = POTIONS[id];
    return `<button class="potion-slot" data-action="use-potion" data-slot="${slot}"
      title="${potion.name}: ${potion.text} (click to drink)">${potion.icon}
      <small>${potion.name.split(" ")[0]}</small></button>`;
  }).join("");
  return `<div class="potion-tray"><span class="tray-label">POTIONS</span>${slots}</div>`;
}

export function comboMeterHtml(combat) {
  const combo = combat?.combo ?? 0;
  const flames = "🔥".repeat(Math.min(5, combo));
  return `<div class="combo-meter ${combo >= 3 ? "combo-hot" : ""}"
    title="Play 3 cards in a turn: gain 1 Energy and draw 1 (once per turn)">
    <span class="combo-label">SIGIL COMBO</span>
    <b>×${combo}</b><span class="combo-flames">${flames || "—"}</span>
    <small>${combo >= 3 ? "BONUS TRIGGERED ⚡" : `${3 - combo} more for ⚡+draw`}</small>
  </div>`;
}

// Horizontal stair progress: every floor, its rooms, where you stand.
export function stairStripHtml(run) {
  let cols = "";
  for (let floor = 1; floor <= 8; floor++) {
    const nodes = run.map.filter((n) => n.floor === floor);
    const node = nodes.find((n) => n.id === run.currentNodeId)
      ?? nodes.find((n) => n.done) ?? nodes[1] ?? nodes[0];
    const meta = NODE_META[node.type];
    const cls = node.done ? "done" : node.id === run.currentNodeId ? "current" : "ahead";
    cols += `<div class="stair-col">
      <span class="stair-dot ${cls}" style="--node:${meta.color}"
        title="Floor ${floor}: ${meta.label}">${node.done ? "✓" : meta.icon}</span>
      <small>${floor === 8 ? "♛ BOSS" : "F" + floor}</small></div>`;
    if (floor < 8) cols += `<span class="stair-arrow">›</span>`;
  }
  return `<div class="stair-strip"><span class="tray-label">🗺 ASHEN STAIR</span>${cols}</div>`;
}

export function objectiveBannerHtml(node) {
  if (node?.type === "boss") {
    return `<div class="objective-banner boss-banner">♛ FINAL BOSS
      <span>Phase 2 ignites below half HP — burn him down first</span></div>`;
  }
  if (node?.type === "elite") {
    return `<div class="objective-banner">☠ ELITE FIGHT
      <span>Win: draft a card + claim a relic · enrages below half HP</span></div>`;
  }
  return `<div class="objective-banner">⚔ ROOM REWARD
    <span>Win: gold + draft 1 of 3 cards (or skip to stay lean)</span></div>`;
}
