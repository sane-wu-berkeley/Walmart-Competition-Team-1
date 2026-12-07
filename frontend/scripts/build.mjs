import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist');
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
for (const name of ['index.html', 'favicon.svg', 'styles.css', 'src', 'data']) await cp(resolve(root, name), resolve(out, name), { recursive: true });
console.log(`Built static frontend: ${out}`);
