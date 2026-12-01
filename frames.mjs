import { Cube, FACES } from './cube.mjs';

const parity = a => {
  let p = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) p ^= +(a[j] > a[i]);
  return p;
};

export function assertSolvable(cube) {
  if (!(cube instanceof Cube)) throw new Error('Invalid cube');
  for (const [a, n] of [[cube.cp, 8], [cube.ep, 12]]) {
    if (a.length !== n || new Set(a).size !== n || a.some(x => !Number.isInteger(x) || x < 0 || x >= n)) throw new Error('Invalid cubie permutation');
  }
  for (const [a, n, mod] of [[cube.co, 8, 3], [cube.eo, 12, 2]]) {
    if (a.length !== n || a.some(x => !Number.isInteger(x) || x < 0 || x >= mod) || a.reduce((s,x) => s+x, 0) % mod) throw new Error('Impossible cubie orientation');
  }
  if (parity(cube.cp) !== parity(cube.ep)) throw new Error('Impossible cubie parity');
}

export function invertCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    const j = cube.cp[i]; inv.cp[j] = i; inv.co[j] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const j = cube.ep[i]; inv.ep[j] = i; inv.eo[j] = cube.eo[i];
  }
  return inv;
}

export const invertMoves = moves => moves.slice().reverse().map(m => Math.floor(m/3)*3 + 2-m%3);

export function normalizeMoves(moves) {
  const blocks = [];
  for (const m of moves) {
    const face = Math.floor(m/3), axis = face%3;
    let b = blocks[blocks.length-1];
    if (!b || b.axis !== axis) { b = {axis, powers:[0,0]}; blocks.push(b); }
    const side = Math.floor(face/3);
    b.powers[side] = (b.powers[side] + m%3 + 1)%4;
    if (b.powers[0] === 0 && b.powers[1] === 0) blocks.pop();
  }
  return blocks.flatMap(b => b.powers.flatMap((p, i) => p ? [(b.axis+3*i)*3+p-1] : []));
}

const NORMALS = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const pos = (f,r,c) => [
  [c-1,1,r-1], [1,1-r,1-c], [c-1,1-r,1],
  [c-1,-1,1-r], [-1,1-r,c-1], [1-c,1-r,-1]
][f];
const stickers = Array.from({length:54}, (_, i) => ({p:pos(Math.floor(i/9),Math.floor(i%9/3),i%3), n:NORMALS[Math.floor(i/9)]}));
const key = (p,n) => [...p,...n].join(',');
const index = new Map(stickers.map((s,i) => [key(s.p,s.n),i]));
const rotateX = ([x,y,z]) => [x,-z,y];
const rotateY = ([x,y,z]) => [z,y,-x];
const rotations = [v=>v];
const seen = new Set();
const frames = [];
for (let i=0; i<rotations.length; i++) {
  const rotate = rotations[i];
  const faces = NORMALS.map(n => NORMALS.findIndex(t => t.every((v,j) => v===rotate(n)[j])));
  const signature = faces.join(',');
  if (seen.has(signature)) continue;
  seen.add(signature);
  const frame = {faces, inverse:faces.map((_,i)=>faces.indexOf(i)), destinations:stickers.map(s => index.get(key(rotate(s.p),rotate(s.n))))};
  frames.push(Object.freeze(frame));
  rotations.push(v=>rotateX(rotate(v)),v=>rotateY(rotate(v)));
}
export const FRAMES = Object.freeze(frames);

export function transformCube(cube, frame) {
  const text = cube.toFacelets(), out = new Array(54);
  for (let i=0; i<54; i++) out[frame.destinations[i]] = FACES[frame.faces[FACES.indexOf(text[i])]];
  const transformed = Cube.fromFacelets(out.join(''));
  if (!transformed) throw new Error('Invalid transformed cube');
  return transformed;
}

export const unmapMoves = (moves, frame) => moves.map(m => frame.inverse[Math.floor(m/3)]*3 + m%3);
