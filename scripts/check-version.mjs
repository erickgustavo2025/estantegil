import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = process.argv[2]?.replace(/^v/, '');
if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/.test(version)) {
  throw new Error('Informe uma versão SemVer, por exemplo 0.1.0-alpha.1.');
}
const pkg = JSON.parse(readFileSync(path.join(root, 'apps/web/package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(path.join(root, 'apps/web/package-lock.json'), 'utf8'));
if ([pkg.version, lock.version, lock.packages[''].version].some((value) => value !== version)) {
  throw new Error('A tag, o package.json e o lockfile precisam ter a mesma versão.');
}
console.log(version);
