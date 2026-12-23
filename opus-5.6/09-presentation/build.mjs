import { build } from 'esbuild'; import fs from 'fs';
const dir = new URL('.', import.meta.url).pathname; const b64 = f => fs.readFileSync(dir + 'node_modules/' + f).toString('base64');
const js = (await build({ entryPoints: [dir + 'src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const face = (n, f, w, s, r) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(f)}) format('woff2');font-weight:${w};${s ? `font-stretch:${s};` : ''}${r ? `unicode-range:${r};` : ''}font-display:block}`;
const fonts = face('Any2', '@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2', '100 900', '50% 150%', 'U+20-2A,U+2C-3C,U+3E-D6,U+D8-24F,U+2010-203A') + face('Archivo', '@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2', '100 900') + face("'Special Elite'", '@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', '400');
const t = dir + 'src/thumbs/'; const th = fs.existsSync(t) ? fs.readdirSync(t).filter(f => f.endsWith('.jpg')).sort().map(f => 'data:image/jpeg;base64,' + fs.readFileSync(t + f).toString('base64')) : [];
let h = fs.readFileSync(dir + 'src/index.html', 'utf8'); const put = (k, v) => { h = h.replace(k, () => v); };
put('/*FONTS*/', fonts); put('/*CSS*/', fs.readFileSync(dir + 'src/style.css', 'utf8')); put('/*THUMBS*/', 'window.__THUMBS=' + JSON.stringify(th)); put('/*JS*/', js);
fs.writeFileSync(dir + 'index.html', h); console.log('index.html', (h.length / 1e6).toFixed(2), 'MB,', th.length, 'thumbnails');
