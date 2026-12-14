import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const prefix=process.argv[2] || '/tmp/spark-bake'
const stamp=Number(readFileSync(prefix+'.stamp','utf8'))
if(statSync(prefix+'.rgb').size!==2048**2*3)throw Error('Incomplete atlas')
execFileSync('convert',['-size','2048x2048','-depth','8','rgb:'+prefix+'.rgb','-sampling-factor','4:4:4','-quality','85','public/rail/amber.jpg'])
execFileSync('convert',['public/rail/amber.jpg','-quality','83','-define','webp:method=4','public/rail/amber-lite.webp'])
writeFileSync('src/explore/bake-id.js','export const bakeId = '+stamp+'\n')
console.log('Baked light transfer:',statSync('public/rail/amber.jpg').size,'bytes')
