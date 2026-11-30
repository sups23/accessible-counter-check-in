import { copyFile } from 'node:fs/promises';
await copyFile('node_modules/vue/dist/vue.esm-browser.prod.js', 'public/vue.js');
