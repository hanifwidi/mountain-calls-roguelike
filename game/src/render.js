// Rendering: the ASCII pass on the left, a legible quest/gear/intent panel on the right.
import { W, H, REGION_NAMES, GEAR, regionOf, tileAt } from './world.js';
import { outcome } from './rules.js';
import { manhattan } from './random.js';

const TILE_CLASS = {
  '^': 'rock', T: 'pine', '.': 'road', '%': 'ice', ':': 'dark',
  '=': 'chasm', g: 'wind', '#': 'rubble', '>': 'exit', '*': 'goal', '&': 'goal', B: 'boss',
};

export function mapHtml(s) {
  const w = s.world;
  const itemAt = new Map(w.items.filter((i) => !i.taken)
    .map((i) => [`${i.x},${i.y}`, i.id === 'ration' ? '+' : GEAR[i.id].glyph]));
  const foeAt = new Map(w.enemies.filter((e) => e.alive).map((e) => [`${e.x},${e.y}`, e]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let glyph = tileAt(w, x, y);
      let cls = TILE_CLASS[glyph] || 'road';
      const item = itemAt.get(`${x},${y}`);
      if (item) { glyph = item; cls = 'gear'; }
      const foe = foeAt.get(`${x},${y}`);
      if (foe) { glyph = foe.glyph; cls = foe.boss ? 'boss' : 'foe'; }
      if (x === s.x && y === s.y) { glyph = '@'; cls = 'hero'; }
      html += `<span class="${cls}">${glyph}</span>`;
    }
    html += '\n';
  }
  return html;
}

function nearestIntent(s) {
  const near = s.world.enemies.filter((e) => e.alive && manhattan(e, s) <= 6)
    .sort((a, b) => manhattan(a, s) - manhattan(b, s));
  if (!near.length) return 'No foe near. Read the land, mind the gear gates.';
  return near.slice(0, 3).map((e) =>
    `${e.glyph} ${e.name} HP ${e.hp}/${e.maxHp} — intent: ${e.intent}`).join('<br>');
}

export function panelHtml(s) {
  const w = s.world;
  const region = regionOf(s.x, s.y);
  const gear = Object.entries(GEAR).map(([id, g]) =>
    `<span class="${s.gear.has(id) ? 'have' : 'lack'}">${g.glyph} ${g.name}${s.gear.has(id) ? ' ✓' : ''}</span>`).join(' · ');
  const objective = s.phase === 'returning'
    ? 'RETURN: reach &gt; exit in region 1 through the CHANGED pass'
    : `QUEST: ${w.quest.verb} in region ${w.clueRegion}`;
  const end = outcome(s);
  return `
  <div class="stat">Seed <b>${w.seed}</b> · Turn <b>${s.turn}</b> · Phase <b>${s.phase.toUpperCase()}</b></div>
  <div class="stat">Region <b>${region}/9 — ${REGION_NAMES[region - 1]}</b></div>
  <div class="quest">${objective}</div>
  <div class="clue">${w.quest.clue(w.clueRegion)}</div>
  <div class="stat">HP <b>${s.hp}/${s.maxHp}</b> · Focus <b>${s.focus}/3</b> · Stones <b>${s.stones}</b> · Foes felled <b>${s.kills}</b></div>
  <div class="gear">Gear: ${gear}</div>
  <div class="intent"><b>Enemy intents (telegraphed):</b><br>${nearestIntent(s)}</div>
  <div class="choice"><b>Your choice each turn:</b> move/bump-strike · [.] wait+focus · [Space] brace (-2 dmg) · [F] throw stone (stun) · [B] ring bell</div>
  <div class="log">${s.log.map((l) => `&gt; ${l}`).join('<br>')}</div>
  ${end ? `<div class="end">${end}<br><b>Press R for a new seed.</b></div>` : ''}`;
}

export const LEGEND = '@ you · ^ rock · T pine · % ice (crampons) · : dark (lantern) · = chasm (rope) · g wind gate (cloak) · # avalanche · > exit · w/c/W/k foes · B beast · + ration';
