const {TAU,clamp,lerp,rgba,mix,lin,rad,circ,hash,glow}=require('./lib');
// Rudist (Torreites-like): horn-shaped lower valve + cap valve. Foot at (0,0), grows up to -h.
const geo=(v,h)=>({x:-34*Math.sin(v*2.4)*h/640+ 60*(1-v)*(1-v)*h/640,y:-v*h,w:lerp(58,152,Math.pow(v,.8))*h/640*(1+.014*Math.sin(v*27))});
const LIVE={a:'#F3D9B1',b:'#C98A63',d:'#6E3B4C',lip:'#FFE9C8',cap:'#E9B98C',moss:'#4E8C79'};
const STONE={a:'#D9CDBB',b:'#A3917F',d:'#54465A',lip:'#EFE6D6',cap:'#C2B29E',moss:'#8A7B74'};
function outline(c,h,v0=0,v1=1){const n=44;c.beginPath();for(let i=0;i<=n;i++){const g=geo(lerp(v0,v1,i/n),h);i?c.lineTo(g.x-g.w,g.y):c.moveTo(g.x-g.w,g.y)}
 const t=geo(v1,h);c.ellipse(t.x,t.y,t.w,t.w*.2,0,Math.PI,0,true);for(let i=n;i>=0;i--){const g=geo(lerp(v0,v1,i/n),h);c.lineTo(g.x+g.w,g.y)}const b=geo(v0,h);c.ellipse(b.x,b.y,b.w,b.w*.25,0,0,Math.PI);c.closePath()}
function shell(c,x,y,h,o={}){const p=o.pal||LIVE,open=o.open??.5,extra=o.extra||[];c.save();c.translate(x,y);
 outline(c,h);const T=geo(1,h);c.fillStyle=lin(c,-160*h/640,0,170*h/640,0,[[0,p.b],[.3,p.a],[.52,p.a],[.82,p.b],[1,p.d]]);c.fill();
 c.save();outline(c,h);c.clip();
 const n=46;for(let i=1;i<n;i++){const v=i/n,g=geo(v,h),k=hash(i+3);c.strokeStyle=rgba(k>.5?p.d:p.lip,.12+.26*hash(i*7));c.lineWidth=(1.5+4*k)*h/640;c.beginPath();c.ellipse(g.x,g.y,g.w*1.02,g.w*.2,0,0,Math.PI);c.stroke()}
 // vertical folds (the two infoldings typical of the group)
 for(const f of[-.62,-.2,.28,.66]){c.beginPath();for(let i=0;i<=20;i++){const g=geo(i/20,h),X=g.x+g.w*f,Y=g.y+g.w*.2*Math.sqrt(1-f*f);i?c.lineTo(X,Y):c.moveTo(X,Y)}c.strokeStyle=rgba(p.d,.2);c.lineWidth=11*h/640;c.stroke();c.strokeStyle=rgba(p.lip,.25);c.lineWidth=4*h/640;c.translate(8*h/640,0);c.stroke();c.translate(-8*h/640,0)}
 c.fillStyle=lin(c,0,-h*.35,0,0,[[0,rgba(p.moss,0)],[1,rgba(p.moss,.6)]]);c.fillRect(-300,-h*.35,600,h*.4);
 for(let i=0;i<16;i++){const v=hash(i+50)*.5,g=geo(v,h);c.fillStyle=rgba(i%2?p.moss:p.d,.35);circ(c,g.x+(hash(i+9)*2-1)*g.w,g.y,(4+9*hash(i+80))*h/640);c.fill()}
 c.restore();
 // extra new layers on the rim
 let yy=T.y,k0=h/640;const tops=[];extra.forEach((e,i)=>{if(e<=0)return;const th=33*k0*e,w=T.w*(1+.012*i);c.fillStyle=lin(c,-w+T.x,0,w+T.x,0,[[0,mix('#D98B4E',p.b,.3)],[.35,i%2?'#FFE3AE':'#FFC872'],[.75,i%2?'#F0AE66':'#EE9A4B'],[1,'#8E4B4A']]);
  c.beginPath();c.ellipse(T.x,yy,w,w*.2,0,0,Math.PI);c.lineTo(T.x-w,yy-th);c.ellipse(T.x,yy-th,w,w*.2,0,Math.PI,0,true);c.closePath();c.fill();c.strokeStyle='rgba(110,59,76,.35)';c.lineWidth=2;c.beginPath();c.ellipse(T.x,yy,w,w*.2,0,0,Math.PI);c.stroke();yy-=th;tops.push([T.x+w,yy+th/2])});
 // rim, living tissue, cap
 const w=T.w*(1+.012*extra.length);c.fillStyle=p.lip;c.beginPath();c.ellipse(T.x,yy,w,w*.2,0,0,TAU);c.fill();c.fillStyle=o.dead?'#4A3D50':'#0F5F5D';c.beginPath();c.ellipse(T.x,yy,w*.84,w*.155,0,0,TAU);c.fill();
 if(!o.dead){for(let i=0;i<22;i++){const a=i/22*TAU,q=Math.sin((o.t||0)*2+i)*3;c.fillStyle=i%2?'#58D6B4':'#2FA88F';c.beginPath();c.ellipse(T.x+Math.cos(a)*w*.76,yy+Math.sin(a)*w*.13+q*.4,11*k0,9*k0,0,0,TAU);c.fill()}}
 const lift=open*46*k0;c.save();c.translate(T.x,yy-lift);c.rotate(-.05*open);c.fillStyle='rgba(20,30,50,.28)';c.beginPath();c.ellipse(0,lift*.75,w*.8,w*.14,0,0,TAU);c.fill();
 c.fillStyle=lin(c,-w,0,w,0,[[0,p.b],[.35,p.lip],[.7,p.cap],[1,p.d]]);c.beginPath();c.ellipse(0,0,w*.99,w*.19,0,0,Math.PI);c.bezierCurveTo(-w*.92,-w*.42,-w*.3,-w*.56,0,-w*.55);c.bezierCurveTo(w*.35,-w*.55,w*.92,-w*.4,w*.99,0);c.closePath();c.fill();
 c.save();c.clip();c.strokeStyle=rgba(p.d,.3);for(let i=1;i<5;i++){c.lineWidth=3*k0;c.beginPath();c.ellipse(0,-w*.1*i,w*(1-.17*i),w*.19*(1-.12*i),0,0,Math.PI);c.stroke()}for(let i=0;i<9;i++){const a=(i-4)*.3;c.lineWidth=2.5*k0;c.beginPath();c.moveTo(0,-w*.55);c.lineTo(Math.sin(a)*w*1.1,w*.2);c.stroke()}c.restore();c.restore();
 c.restore();return{top:y+yy,cx:x+T.x,w,tops:tops.map(q=>[x+q[0],y+q[1]])}}
// cut face: thick layered walls around the body cavity
function section(c,x,y,h){const p=STONE;c.save();c.translate(x,y);outline(c,h);c.fillStyle='#E9DCC4';c.fill();c.save();c.clip();
 for(let i=0;i<150;i++){const v=i/150,g=geo(v,h);c.strokeStyle=i%2?rgba('#A5623F',.75):rgba('#FFF4DC',.9);c.lineWidth=h/640*2.3;c.beginPath();c.moveTo(g.x-g.w,g.y+22);c.quadraticCurveTo(g.x-g.w*.7,g.y-12,g.x-g.w*.4,g.y+26);c.moveTo(g.x+g.w,g.y+22);c.quadraticCurveTo(g.x+g.w*.7,g.y-12,g.x+g.w*.4,g.y+26);c.stroke()}
 // cavity
 c.beginPath();const n=30;for(let i=0;i<=n;i++){const g=geo(lerp(.2,1.03,i/n),h),k=.44*Math.min(1,i/9);i?c.lineTo(g.x-g.w*k,g.y):c.moveTo(g.x,g.y)}for(let i=n;i>=0;i--){const g=geo(lerp(.2,1.03,i/n),h),k=.44*Math.min(1,i/9);c.lineTo(g.x+g.w*k,g.y)}c.closePath();c.fillStyle=lin(c,0,-h,0,0,[[0,'#6A5568'],[1,'#4A3A54']]);c.fill();c.lineWidth=5;c.strokeStyle='#8B5A45';c.stroke();
 for(let i=0;i<60;i++){const v=.25+.72*hash(i+7),g=geo(v,h);c.fillStyle=rgba('#CBB7A8',.16+.2*hash(i));circ(c,g.x+(hash(i+99)*2-1)*g.w*.36,g.y,3+6*hash(i+31));c.fill()}
 c.restore();outline(c,h);c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#FFF6E4';c.stroke();c.restore()}
module.exports={shell,section,outline,geo,LIVE,STONE};
