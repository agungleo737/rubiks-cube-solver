import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { Cube, parseMoves } from '../cube.mjs';

const repo = resolve(import.meta.dirname,'..');
const scratch = process.env.TMPDIR || tmpdir();

test('real main writes all IDs deterministically and every answer solves', () => {
  assert.ok(existsSync(join(repo,'main.ts')), 'main.ts must exist');
  const base = mkdtempSync(join(scratch,'rubik-integration-'));
  const input = join(base,'input');
  const cases = [new Cube(), ...Array.from({length:9},(_,i)=>new Cube().apply(Array.from({length:i+2},(_,j)=>(i*7+j*j*5)%18)))];
  for (let i=0;i<10;i++) {
    const id = 'i'+String(i+1).padStart(3,'0');
    mkdirSync(join(input,id),{recursive:true});
    writeFileSync(join(input,id,'cube.txt'), cases[i].toFacelets()+'\n');
  }
  const manifests = [];
  for (const n of [1,2]) {
    const out = join(base,'out'+n);
    const run = spawnSync(process.execPath,[join(repo,'main.ts')], {cwd:repo,env:{...process.env,MAKEFUN_INPUT_DIR:input,MAKEFUN_OUTPUT_DIR:out},timeout:60000,encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    const ids = readdirSync(out).sort();
    assert.deepEqual(ids,Array.from({length:10},(_,i)=>'i'+String(i+1).padStart(3,'0')));
    manifests.push(ids.map((id,i)=>{
      assert.deepEqual(readdirSync(join(out,id)),['solution.txt']);
      const bytes = readFileSync(join(out,id,'solution.txt'));
      assert.ok(bytes.length<=1024);
      const moves = parseMoves(new TextDecoder('utf8',{fatal:true}).decode(bytes));
      assert.ok(moves);
      assert.equal(cases[i].clone().apply(moves).isSolved(),true,id);
      return [id,bytes.length,createHash('sha256').update(bytes).digest('hex')];
    }));
  }
  assert.deepEqual(manifests[0],manifests[1]);
});
