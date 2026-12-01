// Local verification only: generate held-out sets with the unmodified kit generator.
// node tests/benchmark.mjs <kit> <new output directory> [sets=2]
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const [kitArg,rootArg,countArg='2'] = process.argv.slice(2);
if (!kitArg || !rootArg) throw new Error('Supply kit and fresh output paths');
const kit = resolve(kitArg), root = resolve(rootArg), count = Number(countArg);
if (!Number.isSafeInteger(count) || count<1 || count>100 || existsSync(root)) throw new Error('Invalid count or output already exists');
const { generate } = await import(pathToFileURL(join(kit,'program/generator/subject/generate.mjs')).href);
const { streamFor } = await import(pathToFileURL(join(kit,'program/generator/rng.ts')).href);
const sets = [];
for (let s=0;s<count;s++) {
  const name = 'set-'+String(s+1).padStart(2,'0');
  const seed = createHash('sha256').update('leo-bounded-cube-heldout-v1\n'+s).digest('hex');
  const input = join(root,name,'input'), reference = join(root,name,'reference');
  const instances = [];
  for (let i=0;i<10;i++) {
    const id='i'+String(i+1).padStart(3,'0');
    const instance=generate(streamFor(seed,'instance',i));
    const files=[];
    for (const [path,text] of Object.entries(instance.files)) {
      for (const dir of [input,reference]) {
        mkdirSync(join(dir,id),{recursive:true}); writeFileSync(join(dir,id,path),text);
      }
      files.push({name:path,kind:'text',sha256:createHash('sha256').update(text).digest('hex')});
    }
    instances.push({id,files,key:instance.key});
  }
  writeFileSync(join(reference,'manifest.json'),JSON.stringify({format:'makefun/solver-home/manifest/v1',instances})+'\n');
  sets.push({name,seed,input,reference});
}
writeFileSync(join(root,'sets.json'),JSON.stringify(sets,null,2));
console.log(JSON.stringify({sets:sets.length,directory:root}));
