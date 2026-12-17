import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'vite';

for (const key of Object.keys(process.env)) if (key.startsWith('VITE_')) delete process.env[key];
await build({ envFile: false });
await rm('dist/googlefc2bb8ee73b78147.html', { force: true });
const forbidden = /AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{19,}|github_pat_[A-Za-z0-9_]{19,}|sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{22,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:AKIA|ASIA)[A-Z0-9]{16}|VITE_GEMINI_API_KEY|generativelanguage\.googleapis\.com/;
async function verify(dir) {
  let count = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) throw Error('Unsafe build file: ' + path);
    if (entry.isDirectory()) count += await verify(path);
    else {
      if (forbidden.test(await readFile(path, 'latin1'))) throw Error('Credential or server provider marker in browser output: ' + path);
      count++;
    }
  }
  return count;
}
console.log('Verified ' + await verify('dist') + ' browser files contain no known key or upstream API patterns.');
