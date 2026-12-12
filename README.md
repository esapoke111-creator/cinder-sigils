# Cinder Sigils — Climb the Ashen Stair

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/esapoke111-creator/cinder-sigils/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/esapoke111-creator/cinder-sigils/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder that runs entirely in the browser from static files.
Climb seven branching floors of battles, elites, rests, shops, treasure and
mystery rooms, draft a deck of burning sigils, and defeat the Ashen Archivist.

## How to play

- Serve `game/` with any static HTTP server and open `index.html`.
- Each turn you draw 5 cards and spend 3 Energy. Click a card, then click
  its target. Keys `1`–`9` select cards, `Enter` ends the turn, `D` shows
  your deck.
- The bubble over each enemy is its intent — exactly what it will do next.
  Block absorbs damage and resets each turn; Vulnerable takes +50% damage;
  Burn and Poison tick before enemies act.
- Win fights to draft 1 of 3 cards, upgrade at rests, burn weak cards at
  shops, and collect relics from elites and treasure.

## Structure

- `game/src/cards.js` — the 25-card library and relics
- `game/src/enemies.js` — enemy roster, intent patterns, encounters
- `game/src/map.js` — the branching Ashen Stair map
- `game/src/combat.js` — turns, energy, statuses, card resolution
- `game/src/render.js` — every screen, cards, creature art
- `game/src/main.js` — run flow, input, demo states (`#cover`, `#map`,
  `#reward`, `#boss`)
- `game/src/audio.js` — procedural WebAudio sound effects

Entered in the [make.fun roguelike deckbuilder bounty](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).
MIT licensed.
