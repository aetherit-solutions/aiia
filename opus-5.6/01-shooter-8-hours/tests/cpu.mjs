import fs from 'fs';
// cpu cost of the simulation and of the js side of drawing, in a busy fight
export default async ({ ev, o }) => { await ev(fs.readFileSync('tests/bot.js', 'utf8')); await ev(`window.FX=1;G.god=true;window.B=mkBot({});B(${o.pre ?? 1500});void 0`);
  console.log(await ev(`(()=>{const t=[],F={};const P=(ob,k,n)=>{const f=ob[k];ob[k]=function(...a){const q=performance.now();const r=f.apply(this,a);F[n]=(F[n]||0)+performance.now()-q;return r}};P(G.pl,'step','player');P(G.foes,'step','foes');P(G.fx,'frame','fx');P(G.guns,'view','gunview');P(G.L.nav,'field','field');P(G.R,'frame','render(js+gpu)');P(G,'adapt','adapt');P(G.hud,'frame','hud');P(G,'draw','draw');
   const N=${o.n ?? 600};let mx=0;for(let i=0;i<N;i++){const q=performance.now();B(1);const d=performance.now()-q;t.push(d)}t.sort((a,b)=>a-b);const r={mean:t.reduce((a,b)=>a+b)/N,p95:t[N*.95|0],max:t[N-1],foes:G.foes.alive};for(const k in F)F[k]=+(F[k]/N).toFixed(3);return JSON.stringify([r,F])})()`)); };
