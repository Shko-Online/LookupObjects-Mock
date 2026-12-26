// The types are the same for `import` and `require`, but TypeScript wants a file for each of them.
import fs from 'node:fs';

const lib = new URL('../lib/', import.meta.url);
for (const file of fs.readdirSync(lib)) {
    if (file.endsWith('.d.ts') && file !== 'index.d.ts') fs.rmSync(new URL(file, lib));
}
const types = fs.readFileSync(new URL('index.d.ts', lib), 'utf8');
if (/from '\.\//.test(types)) throw new Error('index.d.ts must not import the types of other files of the package');
fs.writeFileSync(new URL('index.d.cts', lib), types);
