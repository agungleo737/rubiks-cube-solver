import { solve } from './search.mjs';
import { FRAMES, assertSolvable, invertCube, invertMoves, normalizeMoves, transformCube, unmapMoves } from './frames.mjs';

// 3 distinct phase-two axes
const axes = new Set();
const views = FRAMES.filter(f => {
  const axis = f.inverse[0]%3;
  if (axes.has(axis)) return false;
  axes.add(axis); return true;
});
export const NODES_PER_VIEW = 2_000_000;

export function solveCube(cube, {nodesPerView = NODES_PER_VIEW} = {}) {
  assertSolvable(cube);
  if (!Number.isSafeInteger(nodesPerView) || nodesPerView < 0) throw new Error('Invalid work budget');
  const stats = {fallbackNodes:0, improvementNodes:0};
  if (cube.isSolved()) return {moves:[], stats};
  for (let m = 0; m < 18; m++) {
    if (cube.clone().turn(m).isSolved()) return {moves:[m], stats};
  }
  let best = null;
  const consider = moves => {
    if (!moves) return;
    const normalized = normalizeMoves(moves);
    if (!cube.clone().apply(normalized).isSolved()) throw new Error('Search produced invalid solution');
    const key = normalized.map(m=>String(m).padStart(2,'0')).join(',');
    const oldKey = best?.map(m=>String(m).padStart(2,'0')).join(',');
    if (!best || normalized.length < best.length || (normalized.length === best.length && key < oldKey)) best = normalized;
  };
  const fallback = solve(cube, {maxLength:22, nodes:2_000_000, first:true});
  stats.fallbackNodes += fallback.nodes;
  consider(fallback.moves);
  if (!best) {
    const longer = solve(cube, {maxLength:30, nodes:5_000_000, first:true});
    stats.fallbackNodes += longer.nodes;
    consider(longer.moves);
  }
  if (!best) throw new Error('Fallback work budget exhausted');
  if (best.length <= 14 || nodesPerView === 0) return {moves:best, stats};
  for (const inverted of [false, true]) {
    const input = inverted ? invertCube(cube) : cube;
    for (const frame of views) {
      const result = solve(transformCube(input,frame), {maxLength:best.length-1, nodes:nodesPerView, maxPhase2:10});
      stats.improvementNodes += result.nodes;
      if (result.moves) {
        const original = unmapMoves(result.moves,frame);
        consider(inverted ? invertMoves(original) : original);
      }
      if (best.length <= 14) return {moves:best, stats};
    }
  }
  return {moves:best, stats};
}
