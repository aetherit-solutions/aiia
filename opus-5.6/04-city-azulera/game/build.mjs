import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', write: false, minify: !process.argv.includes('--dev'), loader: { '.glb': 'binary' }, target: 'es2022', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); const html = fs.readFileSync('index.src.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.writeFileSync('../index.html', html); console.log('azulera.html', (html.length / 1e6).toFixed(2), 'MB');
