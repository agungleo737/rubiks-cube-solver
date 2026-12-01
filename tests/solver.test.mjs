import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, parseMoves } from '../cube.mjs';
import { solve as search } from '../search.mjs';
const api = await import('../solver.mjs').catch(() => ({}));

function solve(cube, options) {
  assert.equal(typeof api.solveCube, 'function', 'solver must exist');
  return api.solveCube(cube, options);
}

test('solved cube returns no moves', () => {
  assert.deepEqual(solve(new Cube()).moves, []);
});

test('all one-turn cubes have a one-move solution', () => {
  for (let m = 0; m < 18; m++) {
    const c = new Cube().turn(m);
    const r = solve(c, {nodesPerView:0});
    assert.deepEqual(r.moves, [Math.floor(m/3)*3+2-m%3]);
    assert.equal(c.clone().apply(r.moves).isSolved(), true);
  }
});

test('bounded improvement retains a valid candidate', () => {
  const c = new Cube().apply(parseMoves("R U F2 D L2 B R2 F U' L D2 B'"));
  for (const nodesPerView of [0, 1, 100000]) {
    const r = solve(c, {nodesPerView});
    assert.ok(r.moves.length > 0 && r.moves.length <= 30);
    assert.equal(c.clone().apply(r.moves).isSolved(), true);
    assert.deepEqual(solve(c, {nodesPerView}).moves, r.moves);
    assert.ok(r.stats.improvementNodes <= nodesPerView*6);
  }
});

test('phase-two depth cap preserves work for other phase-one candidates', () => {
  const c = new Cube().turn(0);
  const capped = search(c, {maxLength:1,nodes:100,maxPhase2:0});
  assert.equal(capped.moves,null);
  const ordinary = search(c, {maxLength:1,nodes:100});
  assert.deepEqual(ordinary.moves,[2]);
});

test('solver rejects impossible input without searching', () => {
  const c = new Cube(); c.co[0] = 1;
  assert.throws(() => solve(c), /orientation/);
});
