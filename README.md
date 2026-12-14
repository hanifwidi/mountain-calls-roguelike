# When the Mountain Calls — ASCII Roguelike

[![make.fun · When the Mountain Calls](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hanifwidi/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hanifwidi/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

One `@` crosses a seeded mountain pass of **nine connected regions**,
one keyboard turn at a time. Each seed sets a single quest — recover
the Sun Relic, break the Mountain Curse, or drive out the Beast — and
writes **one clue that is true**. The gear you find gates the danger,
and when you turn back, **the pass has changed**: a landslide seals
the Scree shortcut, the storm rises, wolves patrol the Pines again.
Death ends the run, with its outcome shown.

## Ordinary encounters carry the tactics

Every enemy shows its intent over its head — *Bite 3*, *SLAM 5 next*,
*Steal!* — and the preview panel prices each answer in **exact HP**
before you commit:

- **Strike** 3 (+1 on high ground, +3 focused) — the panel shows the
  enemy's HP after, and what answers you back.
- **Guard** takes 2 less and counters 2. **Swift** moves 2 tiles but
  takes +1 and makes wolves lunge for 4. **Focus** banks +3 damage.
- **Throw a stone** to distract for 2 turns, or stand in pine cover
  where bites land softer. Golems telegraph their slam a turn early;
  crows steal your supplies instead of fighting.

Preview and resolution share one code path (`game/src/tactics.js`):
what the panel says is what the turn does. No hidden rolls.

## Gear gates danger — twice over

Torch, Rope, Lantern, Axe, Spike Boots, Temple Key, Warm Cloak. Each
gate also has a costlier way past: climb the cliff for 3 HP, probe
the cave traps, take the golem choke, walk the crow shore, break the
temple door and wake its guardian, shelter from the storm. The Beast
falls to steel **or** to bait and a rope snare.

## Deterministic, proven

One seeded stream builds the mountain (`?seed=`). Oracle tests
(`node tests/oracle-test.mjs`) verify over 200 seeds: nine connected
regions, the clue naming the real quest site, the quest solvable and
the way home open **after** the pass changes, preview numbers equal
to resolved numbers, permadeath recording its outcome, and identical
world hashes for identical seeds. Screenshots replay real runs
through the same engine (`?shot=cover|gate|return|death`).

## Run it

`node serve.ts` then open http://localhost:8080 — WASD/arrows or
click to move, bump to strike, E interact, 1–4 stances, T stone,
Q herbal, Space wait, R new seed, ? help. Original work; no external
assets, no library — every glyph is drawn by the game itself.
