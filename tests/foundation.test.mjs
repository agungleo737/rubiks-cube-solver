import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, parseMoves } from '../cube.mjs';

const foundation = await import('../frames.mjs').catch(() => ({}));
const sample = () => new Cube().apply(parseMoves("R U2 F' L D B2 R'"));

test('cube notation and each face turn round-trip', () => {
  assert.equal(new Cube().toFacelets(), 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB');
  for (let m = 0; m < 18; m++) {
    const c = sample().turn(m);
    assert.equal(Cube.fromFacelets(c.toFacelets()).toFacelets(), c.toFacelets());
    assert.equal(new Cube().turn(m).turn(Math.floor(m / 3) * 3 + 2 - m % 3).isSolved(), true);
  }
});

test('solvability validation rejects impossible twist, flip and parity', () => {
  const { assertSolvable } = foundation;
  assert.equal(typeof assertSolvable, 'function');
  assert.doesNotThrow(() => assertSolvable(sample()));
  const flip = new Cube(); flip.eo[0] = 1;
  const twist = new Cube(); twist.co[0] = 1;
  const swap = new Cube(); [swap.ep[0], swap.ep[1]] = [swap.ep[1], swap.ep[0]];
  for (const bad of [flip, twist, swap, null]) assert.throws(() => assertSolvable(bad));
});

test('inversion cancels the cube from either side', () => {
  const { invertCube, invertMoves } = foundation;
  assert.equal(typeof invertCube, 'function');
  const c = sample();
  assert.equal(c.clone().cornerMultiply(invertCube(c)).edgeMultiply(invertCube(c)).isSolved(), true);
  assert.equal(invertCube(c).cornerMultiply(c).edgeMultiply(c).isSolved(), true);
  assert.equal(c.clone().apply(invertMoves(parseMoves("R U2 F' L D B2 R'"))).isSolved(), true);
});

test('all proper frames preserve every face turn and unmap correctly', () => {
  const { FRAMES, transformCube, unmapMoves } = foundation;
  assert.equal(FRAMES?.length, 24);
  assert.equal(new Set(FRAMES.map(f => f.faces.join(','))).size, 24);
  for (const frame of FRAMES) {
    assert.equal(transformCube(new Cube(), frame).isSolved(), true);
    for (let m = 0; m < 18; m++) {
      const mapped = frame.faces[Math.floor(m / 3)] * 3 + m % 3;
      const lhs = transformCube(sample().turn(m), frame);
      const rhs = transformCube(sample(), frame).turn(mapped);
      assert.equal(lhs.toFacelets(), rhs.toFacelets());
      assert.deepEqual(unmapMoves([mapped], frame), [m]);
    }
  }
});

test('normalization cancels moves through commuting opposite faces', () => {
  const { normalizeMoves } = foundation;
  assert.equal(typeof normalizeMoves, 'function');
  assert.deepEqual(normalizeMoves(parseMoves("U D U' D' R R2 R'")), parseMoves('R2'));
  for (let seed = 1; seed <= 100; seed++) {
    const moves = Array.from({length: 30}, (_, i) => (seed * 17 + i * i * 13) % 18);
    const norm = normalizeMoves(moves);
    assert.ok(norm.length <= moves.length);
    assert.equal(new Cube().apply(norm).toFacelets(), new Cube().apply(moves).toFacelets());
    assert.deepEqual(normalizeMoves(norm), norm);
  }
});
