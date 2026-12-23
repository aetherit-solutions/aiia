const {geoOrthographic,geoPath,geoGraticule}=require('d3-geo');const {TAU,clamp,lerp,rgba,mix,lin,rad,circ,hash,glow,C}=require('./lib');
const P=require('../assets/paleo.json');const ages=Object.keys(P).filter(k=>/^\d+$/.test(k)).map(Number).sort((a,b)=>a-b);
// Own horizon clipping: points behind the globe slide to the limb. d3's polygon clipping
// sometimes filled a whole hemisphere for one frame.
const land={};for(const a of ages)land[a]=P[a].map(r=>r.map(([lo,la])=>{const l=lo*Math.PI/180,f=la*Math.PI/180;return[Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)]}));
function landPath(c,a,x,y,r,lon,lat,roll){const l=lon*Math.PI/180,f=lat*Math.PI/180,cl=Math.cos(l),sl=Math.sin(l),cf=Math.cos(f),sf=Math.sin(f),cr=Math.cos(roll*Math.PI/180),sr=Math.sin(roll*Math.PI/180);c.beginPath();
 for(const poly of land[a]){const Q=poly.map(p=>{const u=p[0]*cl+p[1]*sl,e=-p[0]*sl+p[1]*cl,d=u*cf+p[2]*sf,n=-u*sf+p[2]*cf;return[e*cr-n*sr,-(e*sr+n*cr),d]});if(!Q.some(q=>q[2]>0))continue;let pa=null,first=true;const L=(X,Y)=>{first?c.moveTo(x+X*r,y+Y*r):c.lineTo(x+X*r,y+Y*r);first=false};
  for(const q of Q){if(q[2]>=0){L(q[0],q[1]);pa=null}else{const an=Math.atan2(q[1],q[0]);if(pa!==null){let d=an-pa;d-=TAU*Math.round(d/TAU);const n=Math.ceil(Math.abs(d)/.12);for(let i=1;i<n;i++)L(1.06*Math.cos(pa+d*i/n),1.06*Math.sin(pa+d*i/n))}L(1.06*Math.cos(an),1.06*Math.sin(an));pa=an}}c.closePath()}}
const grat=geoGraticule().step([30,30])();
// lon/lat = map point facing us; o.age Ma; light = direction of the sun in screen space
function globe(c,x,y,r,o={}){const {lon=0,lat=15,tilt=0,age=70,pal={}}=o;const sea=pal.sea||['#2BB6C4','#0E6C93','#0A3E6B'],ld=pal.land||'#F2C06B',lx=o.lx??-.45,ly=o.ly??-.5;
 c.save();if(o.halo!==0){c.fillStyle=rad(c,x,y,r*.96,r*1.22,[[0,rgba('#7EE3F2',.5)],[.4,rgba('#7EE3F2',.14)],[1,rgba('#7EE3F2',0)]]);circ(c,x,y,r*1.22);c.fill()}
 circ(c,x,y,r);c.fillStyle=(()=>{const g=c.createRadialGradient(x+lx*r*.7,y+ly*r*.7,0,x,y,r*1.25);g.addColorStop(0,sea[0]);g.addColorStop(.55,sea[1]);g.addColorStop(1,sea[2]);return g})();c.fill();c.clip();
 const pr=geoOrthographic().scale(r).translate([x,y]).rotate([-lon,-lat,tilt]).clipAngle(90).precision(.4),pt=geoPath(pr,c);
 c.beginPath();pt(grat);c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=Math.max(1,r*.006);c.stroke();
 const a=ages.reduce((m,v)=>Math.abs(v-age)<Math.abs(m-age)?v:m,ages[0]);
 landPath(c,a,x,y,r,lon,lat,tilt);c.strokeStyle='rgba(126,227,242,.35)';c.lineWidth=r*.05;c.lineJoin='round';c.stroke();
 c.save();c.translate(0,r*.012);c.fillStyle=rgba('#0A3E6B',.45);c.fill();c.restore();
 landPath(c,a,x,y,r,lon,lat,tilt);const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,mix(ld,'#FFF1DC',.35));g.addColorStop(.5,ld);g.addColorStop(1,mix(ld,'#B2503E',.6));c.fillStyle=g;c.fill();c.strokeStyle=rgba('#FFF1DC',.55);c.lineWidth=Math.max(.8,r*.005);c.stroke();
 // night side
 const q=c.createRadialGradient(x+lx*r*.9,y+ly*r*.9,r*.55,x+lx*r*.5,y+ly*r*.5,r*1.75);q.addColorStop(0,'rgba(18,10,43,0)');q.addColorStop(.5,'rgba(18,10,43,.18)');q.addColorStop(1,'rgba(18,10,43,.85)');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);
 c.restore();return pr}
const cr=[...Array(34)].map((_,i)=>{const a=hash(i*3+1)*TAU,d=Math.sqrt(hash(i*5+2))*.92;return[Math.cos(a)*d,Math.sin(a)*d,.02+.085*Math.pow(hash(i*7+4),2.4)]});
const maria=[[-.32,-.38,.3,.24,.2],[.18,-.36,.2,.17,.1],[.36,-.12,.2,.17,-.3],[-.45,.02,.26,.4,.2],[.52,.12,.12,.18,.3],[-.14,.3,.2,.13,-.2],[.62,-.3,.09,.11,0]];
function moon(c,x,y,r,o={}){c.save();if(o.halo!==0)glow(c,x,y,r*2.1,'#FFE9C4',.28);circ(c,x,y,r);c.fillStyle=rad(c,x-r*.3,y-r*.35,0,r*1.5,[[0,'#FFF8EA'],[.5,'#E9D9C6'],[1,'#A892A0']]);c.fill();c.clip();c.translate(x,y);c.rotate(o.rot||0);
 c.fillStyle='rgba(120,98,124,.36)';c.beginPath();for(const m of maria){for(const q of [[0,0,1,1,0],[.05,.05,.8,.72,.5]]){const X=(m[0]+q[0])*r,Y=(m[1]+q[1])*r,A=m[4]+q[4];c.moveTo(X+Math.cos(A)*m[2]*q[2]*r,Y+Math.sin(A)*m[2]*q[2]*r);c.ellipse(X,Y,m[2]*q[2]*r,m[3]*q[3]*r,A,0,TAU)}}c.fill('nonzero');
 for(const k of cr){const d=Math.hypot(k[0],k[1]),sq=Math.sqrt(1-d*d*.9),an=Math.atan2(k[1],k[0]);c.save();c.translate(k[0]*r,k[1]*r);c.rotate(an);c.scale(sq,1);const R=k[2]*r;c.fillStyle='rgba(98,76,104,.42)';circ(c,0,0,R);c.fill();c.fillStyle='rgba(214,196,184,.75)';circ(c,R*.14*Math.cos(-an+.8),R*.14*Math.sin(-an+.8),R*.8);c.fill();c.lineWidth=Math.max(.6,R*.12);c.strokeStyle='rgba(255,248,232,.7)';c.beginPath();c.arc(0,0,R,-an+.2,-an+2);c.stroke();c.restore()}
 c.rotate(-(o.rot||0));const g=c.createRadialGradient(-r*.4,-r*.45,r*.5,-r*.2,-r*.25,r*1.6);g.addColorStop(0,'rgba(18,10,43,0)');g.addColorStop(1,'rgba(18,10,43,.88)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()}
const SF=[...Array(260)].map((_,i)=>[hash(i+1)*1500-210,hash(i*2+500)*2300-190,Math.pow(hash(i*3+90),4)*3.2+.9,hash(i*11)*TAU]);
function stars(c,t,o={}){c.save();const {dx=0,dy=0,a=1,rot=0}=o;c.translate(540,960);c.rotate(rot);c.translate(-540,-960);for(const s of SF){const tw=.55+.45*Math.sin(t*1.6+s[3]);c.globalAlpha=a*tw;c.fillStyle=s[3]>5?'#FFD6A0':s[3]>4?'#A9DCFF':'#FFF1DC';circ(c,s[0]+dx*s[2],s[1]+dy*s[2],s[2]);c.fill()}c.restore()}
function space(c,t,o={}){c.fillStyle=lin(c,0,0,0,1920,[[0,'#1A0F3D'],[.5,'#171040'],[1,'#2C1250']]);c.fillRect(0,0,1080,1920);glow(c,860,340,760,'#7A2A8C',.34);glow(c,140,1450,820,'#0E5C8C',.36);stars(c,t,o)}
module.exports={globe,moon,stars,space,oman:P.oman70};
