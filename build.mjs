import { createHash } from 'node:crypto';
import { copyFile, readFile, writeFile } from 'node:fs/promises';

await copyFile('node_modules/vue/dist/vue.esm-browser.prod.js', 'public/vue.js');
const assets = ['index.html', 'style.css', 'app.js', 'vue.js'];
const digest = createHash('sha256');
for (const asset of assets) digest.update(await readFile('public/' + asset));
const worker = await readFile('worker.template.js', 'utf8');
digest.update(worker);
await writeFile('public/sw.js', worker
    .replace('__RELEASE__', digest.digest('hex').slice(0, 16))
    .replace('__ASSETS__', JSON.stringify(assets)));
