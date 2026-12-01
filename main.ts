import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { solveCube } from './solver.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const id of readdirSync(input).sort()) {
  if (!/^i\d{3}$/.test(id)) continue;
  const cube = Cube.fromFacelets(readFileSync(join(input,id,'cube.txt'),'utf8').trim());
  if (!cube) throw new Error('Invalid cube in '+id);
  const {moves} = solveCube(cube);
  const text = moves.map(moveName).join(' ')+'\n';
  if (Buffer.byteLength(text)>1024) throw new Error('Solution exceeds output cap');
  mkdirSync(join(output,id),{recursive:true});
  writeFileSync(join(output,id,'solution.txt'),text);
}
