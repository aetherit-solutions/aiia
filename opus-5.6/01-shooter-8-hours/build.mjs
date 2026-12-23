import * as esbuild from 'esbuild'; import fs from 'fs'; import path from 'path';
const rel = process.argv.includes('--release'); fs.mkdirSync('dist', { recursive: true });
const wk = await esbuild.build({ entryPoints: ['src/worker.ts'], bundle: true, minify: rel, format: 'iife', target: 'es2022', write: false });
const plug = { name: 'w', setup(b) { b.onResolve({ filter: /^worker:/ }, a => ({ path: a.path, namespace: 'w' })); b.onLoad({ filter: /.*/, namespace: 'w' }, () => ({ contents: wk.outputFiles[0].text, loader: 'text' })); } };
const font = (p, fam, w, st) => `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}`).toString('base64')}) format("woff2")}`;
const FONTS = [font('bodoni-moda/files/bodoni-moda-latin-600-italic.woff2', 'Bodoni Moda', '500 700', 'italic'), font('barlow-condensed/files/barlow-condensed-latin-500-normal.woff2', 'Barlow Condensed', 500, 'normal'), font('barlow-condensed/files/barlow-condensed-latin-600-normal.woff2', 'Barlow Condensed', '600 700', 'normal')].join('');
const r = await esbuild.build({ entryPoints: ['src/main.ts'], bundle: true, minify: rel, format: 'iife', target: 'es2022', write: false, loader: { '.css': 'text' }, define: { DEV: String(!rel) }, logLevel: 'error', plugins: [plug] });
const js = r.outputFiles[0].text; const css = fs.readFileSync('src/style.css', 'utf8').replace('/*FONTS*/', FONTS); let html = fs.readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css);
if (rel) {
  const list = []; const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : list.push(p); } }; walk('assets');
  const em = list.filter(f => /\.(webp|bin|ents\.json|ogg|mp3|woff2)$/.test(f)).map(f => `<script type="text/plain" id="a:${path.relative('assets', f)}">${fs.readFileSync(f).toString('base64')}</script>`).join('\n');
  html = html.replace('<!--ASSETS-->', () => em).replace('/*JS*/', () => js.replace(/<\/script/g, '<\\/script')); fs.writeFileSync('dist/index.html', html); console.log('dist/index.html', (fs.statSync('dist/index.html').size / 1048576).toFixed(1), 'MB');
} else { fs.mkdirSync('dev', { recursive: true }); fs.writeFileSync('dev/index.html', html.replace('/*JS*/', '').replace('</body>', '<script src="main.js"></script></body>')); fs.writeFileSync('dev/main.js', js); try { fs.symlinkSync('../assets', 'dev/assets'); } catch { } console.log('dev ok', (js.length / 1024) | 0, 'KB'); }
