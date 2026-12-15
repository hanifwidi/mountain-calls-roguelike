// Turn rules: movement, gear gating, telegraphed enemy intents, the changed return.
import { tileAt, GEAR } from './world.js';
import { key, manhattan } from './random.js';

export function newRun(world) {
  return {
    world, x: world.start.x, y: world.start.y,
    hp: 14, maxHp: 14, focus: 2, stones: 3, turn: 0,
    gear: new Set(), phase: 'outbound', // outbound -> returning -> won | dead
    log: ['The mountain called. Nine regions. One quest. Come back alive.'],
    kills: 0, braced: false, cause: '',
  };
}

const say = (s, text) => { s.log.push(text); if (s.log.length > 6) s.log.shift(); };

function hurt(s, amount, why) {
  if (s.braced) amount = Math.max(0, amount - 2);
  s.hp -= amount;
  say(s, `${why} (-${amount} HP)`);
  if (s.hp <= 0) { s.hp = 0; s.phase = 'dead'; s.cause = why; }
}

function enemyAt(s, x, y) {
  return s.world.enemies.find((e) => e.alive && e.x === x && e.y === y);
}

export function passable(s, x, y) {
  const t = tileAt(s.world, x, y);
  if (t === '^' || t === 'T' || t === '#') return false;
  if (t === '=' && !s.gear.has('rope')) return false;
  return true;
}

function tileEffect(s) {
  const t = tileAt(s.world, s.x, s.y);
  if (t === '%' && !s.gear.has('crampons')) hurt(s, 1, 'Ice bites through bare boots — find Spiked Crampons (s)');
  if (t === ':' && !s.gear.has('lantern')) hurt(s, 1, 'Darkness drains you — find the Storm Lantern (L)');
  if (t === 'g' && !s.gear.has('cloak')) {
    const nx = s.x + (s.world.rng.chance(0.5) ? 1 : -1);
    if (passable(s, nx, s.y) && !enemyAt(s, nx, s.y)) { s.x = nx; say(s, 'A wind gate shoves you sideways — an Ember Cloak (e) would hold.'); }
  }
  if (t === '=' ) say(s, 'Your rope holds over the chasm.');
}

function pickup(s) {
  for (const item of s.world.items) {
    if (item.taken || item.x !== s.x || item.y !== s.y) continue;
    item.taken = true;
    if (item.id === 'ration') { s.hp = Math.min(s.maxHp, s.hp + 5); say(s, 'Ate a trail ration (+5 HP).'); }
    else { s.gear.add(item.id); say(s, `Gear: ${GEAR[item.id].name} — ${GEAR[item.id].use}.`); }
  }
}

function objectiveCheck(s) {
  const w = s.world;
  if (s.phase === 'returning' && s.x === w.exit.x && s.y === w.exit.y) {
    s.phase = 'won';
    say(s, 'You came back through the changed pass. The mountain lets you go.');
    return;
  }
  if (s.phase !== 'outbound') return;
  const onObjective = s.x === w.objective.x && s.y === w.objective.y;
  const beastDead = w.quest.id === 'beast' && !w.enemies.some((e) => e.boss && e.alive);
  if ((w.quest.id !== 'beast' && onObjective) || beastDead) {
    s.phase = 'returning';
    say(s, w.quest.done);
    // The pass changes: avalanche seals the saddle road, a crack opens a new way,
    // the tarn freezes solid, and every survivor turns storm-mad.
    for (let x = 18; x <= 26; x++) w.blocked.add(key(x, 11));
    for (let y = 8; y <= 15; y++) { w.tiles[y][16] = '.'; w.opened.add(key(16, y)); }
    for (let y = 1; y <= 7; y++) for (let x = 31; x <= 44; x++)
      if (w.tiles[y][x] === '~') w.tiles[y][x] = '%';
    for (const e of w.enemies) if (e.alive) { e.dmg += 1; e.intent = 'storm-mad'; }
    say(s, 'RETURN CHANGED: avalanche (#) seals the saddle, a crack (.) opens west, beasts are storm-mad (+1 dmg). Reach > in region 1.');
  }
}

// Enemy intents are telegraphed one turn ahead: ! = strikes if you stay adjacent,
// >> = lunges along its row/column, o = circles to your flank. Reading the intent
// and choosing strike / stone-stun / brace / sidestep is the ordinary-encounter choice.
function planIntents(s) {
  for (const e of s.world.enemies) {
    if (!e.alive) continue;
    if (e.stunned > 0) { e.intent = 'stunned *'; continue; }
    const d = manhattan(e, s);
    if (d <= 1) e.intent = '! STRIKE next turn';
    else if ((e.x === s.x || e.y === s.y) && d <= 4) e.intent = '>> LUNGE along the line';
    else if (d <= 5) e.intent = 'o circling to your flank';
    else e.intent = s.phase === 'returning' ? 'storm-mad prowl' : 'prowl';
  }
}

function enemyTurn(s) {
  for (const e of s.world.enemies) {
    if (!e.alive || s.phase === 'dead') continue;
    if (e.stunned > 0) { e.stunned--; continue; }
    const d = manhattan(e, s);
    if (d > 7) continue;
    if (d <= 1) { hurt(s, e.dmg, `${e.name} hits you`); continue; }
    const lunge = (e.x === s.x || e.y === s.y) && d <= 4;
    const steps = lunge ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      const dx = Math.sign(s.x - e.x), dy = Math.sign(s.y - e.y);
      const tries = Math.abs(s.x - e.x) >= Math.abs(s.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      let moved = false;
      for (const [mx, my] of tries) {
        const nx = e.x + mx, ny = e.y + my;
        if ((mx || my) && passable(s, nx, ny) && !enemyAt(s, nx, ny) && !(nx === s.x && ny === s.y)) {
          e.x = nx; e.y = ny; moved = true; break;
        }
      }
      if (!moved) break;
      if (manhattan(e, s) <= 1 && lunge) { hurt(s, e.dmg, `${e.name} lunges into you`); break; }
    }
  }
  planIntents(s);
}

function finishTurn(s) {
  s.turn++;
  pickup(s);
  tileEffect(s);
  objectiveCheck(s);
  if (s.phase !== 'dead' && s.phase !== 'won') enemyTurn(s);
  objectiveCheck(s);
  s.braced = false;
}

export function act(s, action) {
  if (s.phase === 'dead' || s.phase === 'won') return s;
  const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  if (dirs[action]) {
    const [dx, dy] = dirs[action];
    const nx = s.x + dx, ny = s.y + dy;
    const foe = enemyAt(s, nx, ny);
    if (foe) {
      const dmg = 2 + (s.focus >= 3 ? 1 : 0);
      foe.hp -= dmg;
      say(s, `You strike ${foe.name} for ${dmg}${s.focus >= 3 ? ' (focus spent)' : ''}.`);
      if (s.focus >= 3) s.focus = 0;
      if (foe.hp <= 0) { foe.alive = false; s.kills++; say(s, `${foe.name} falls.`); }
    } else if (passable(s, nx, ny)) {
      s.x = nx; s.y = ny;
    } else {
      const t = tileAt(s.world, nx, ny);
      say(s, t === '=' ? 'Chasm: no crossing without the Climbing Rope (r). Detour east, exposed.'
        : t === '#' ? 'Avalanche rubble. The old road is gone — find the crack.'
        : 'Rock and pine block the way.');
      return s;
    }
  } else if (action === 'wait') {
    s.focus = Math.min(3, s.focus + 1);
    say(s, `You breathe and watch intents. Focus ${s.focus}/3.`);
  } else if (action === 'brace') {
    s.braced = true;
    s.focus = Math.min(3, s.focus + 1);
    say(s, 'Braced: next hits -2, focus +1. Let the ! strike waste itself.');
  } else if (action === 'stone') {
    if (s.stones <= 0) { say(s, 'No stones left.'); return s; }
    const near = s.world.enemies.filter((e) => e.alive && manhattan(e, s) <= 4)
      .sort((a, b) => manhattan(a, s) - manhattan(b, s))[0];
    if (!near) { say(s, 'No enemy within stone range (4).'); return s; }
    s.stones--;
    near.hp -= 1; near.stunned = 2;
    say(s, `Stone cracks ${near.name}: stunned 2 turns. Stones left ${s.stones}.`);
    if (near.hp <= 0) { near.alive = false; s.kills++; say(s, `${near.name} falls.`); }
  } else if (action === 'bell') {
    if (!s.gear.has('bell')) { say(s, 'You carry no Iron Bell (b) yet.'); return s; }
    let rung = 0;
    for (const e of s.world.enemies) if (e.alive && manhattan(e, s) <= 3) { e.stunned = Math.max(e.stunned, 2); rung++; }
    say(s, rung ? `The iron bell tolls: ${rung} foe(s) stunned.` : 'The bell tolls at empty rock.');
  } else {
    return s;
  }
  finishTurn(s);
  return s;
}

export function outcome(s) {
  const w = s.world;
  if (s.phase === 'won') return `OUTCOME: RETURNED — ${w.quest.verb} complete, back through the changed pass in ${s.turn} turns, ${s.kills} foes felled, HP ${s.hp}/${s.maxHp}.`;
  if (s.phase === 'dead') return `OUTCOME: DIED — ${s.cause}. Turn ${s.turn}, region reached, ${s.kills} foes felled. The mountain keeps the rest.`;
  return '';
}
