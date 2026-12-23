// Compiles src/kernel.c to src/kernel.wasm.js (base64). Needs clang with the wasm32 target; the result is checked in.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, out = here + 'src/kernel.wasm';
execFileSync('clang', ['--target=wasm32', '-O3', '-ffast-math', '-msimd128', '-nostdlib', '-ffreestanding', '-fno-builtin', '-Wl,--no-entry', '-Wl,--export-dynamic', '-Wl,--allow-undefined', '-fvisibility=hidden', '-o', out, here + 'src/kernel.c'], { stdio: 'inherit' });
writeFileSync(here + 'src/kernel.wasm.js', `export default "${readFileSync(out).toString('base64')}";\n`); rmSync(out);
