// Bundles everything into one self-contained page: index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const bundle = async (entry, define) => (await build({ entryPoints: [here + entry], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', define })).outputFiles[0].text;
const worker = await bundle('src/worker.js');
const main = await bundle('src/main.js', { WORKER_SOURCE: JSON.stringify(worker) });
const font = readFileSync(here + 'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2').toString('base64');
const css = readFileSync(here + 'src/style.css', 'utf8').replace('FONT', `data:font/woff2;base64,${font}`);
const html = readFileSync(here + 'src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => main.replace(/<\/script/gi, '<\\/script'));
writeFileSync(here + 'index.html', html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} kB`);
