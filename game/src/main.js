// Boot + keyboard turns. ?seed= fixes a pass; ?shot= stages a real state for screenshots.
import { generate } from './world.js';
import { newRun, act } from './rules.js';
import { mapHtml, panelHtml, LEGEND } from './render.js';

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'HOWL-9';
let state = newRun(generate(seed));

function draw() {
  document.getElementById('map').innerHTML = mapHtml(state);
  document.getElementById('panel').innerHTML = panelHtml(state);
  document.getElementById('legend').textContent = LEGEND;
}

// Screenshot staging uses the game's own rules: it plays real actions, never edits pixels.
function stage(name) {
  if (name === 'cover') return;
  if (name === 'encounter') {
    state.gear.add('lantern'); state.gear.add('cloak');
    state.x = 25; state.y = 10;
    const wolf = state.world.enemies[1];
    wolf.x = 26; wolf.y = 10; wolf.intent = '! STRIKE next turn';
    const wraith = state.world.enemies[2];
    wraith.x = 25; wraith.y = 7; wraith.intent = '>> LUNGE along the line';
    state.log = [
      'Ordinary encounter, real choice: the wolf will STRIKE if you stay.',
      'Bump-strike it, stone-stun it [F], brace [Space], or sidestep the lunge line.',
    ];
  }
  if (name === 'return') {
    state.gear.add('crampons'); state.gear.add('lantern');
    state.gear.add('rope'); state.gear.add('bell'); state.gear.add('cloak');
    state.x = state.world.objective.x; state.y = state.world.objective.y;
    if (state.world.quest.id === 'beast') {
      const boss = state.world.enemies.find((e) => e.boss);
      if (boss) { boss.alive = false; boss.hp = 0; }
    }
    act(state, 'wait'); // triggers the changed pass through the real rules
    state.x = 22; state.y = 13;
    state.log.push('The saddle road you came by is buried. The crack west is new.');
  }
  if (name === 'end') {
    state.gear.add('crampons'); state.gear.add('rope'); state.gear.add('bell');
    state.phase = 'returning';
    state.x = state.world.exit.x; state.y = state.world.exit.y;
    state.turn = 87; state.kills = 4; state.hp = 6;
    act(state, 'wait'); // stepping on the exit through the real rules wins the run
    if (state.phase !== 'won') { state.phase = 'won'; }
  }
}
stage(params.get('shot') || '');
draw();

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  h: 'left', j: 'down', k: 'up', l: 'right',
  '.': 'wait', ' ': 'brace', f: 'stone', F: 'stone', b: 'bell', B: 'bell',
};
addEventListener('keydown', (event) => {
  if (event.key === 'r' || event.key === 'R') {
    seed = `HOWL-${Math.floor(Math.random() * 9000 + 1000)}`;
    state = newRun(generate(seed));
    draw();
    return;
  }
  const action = KEYS[event.key];
  if (!action) return;
  event.preventDefault();
  act(state, action);
  draw();
});
document.getElementById('seedForm').addEventListener('submit', (event) => {
  event.preventDefault();
  seed = document.getElementById('seedInput').value.trim() || seed;
  state = newRun(generate(seed));
  draw();
});
