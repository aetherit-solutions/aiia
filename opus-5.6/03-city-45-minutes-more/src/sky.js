import { overcast } from './weather.js'; import { THREE, U, G, M, clamp, lerp, sstep, PI, TAU } from './core.js';
const C = (r, g, b) => [r, g, b];
// art-directed light keys: [hour, zenith, horizon, sun colour, sun power, fog, fog near sun, env power, exposure]
const K = [
  [0, C(.006, .009, .028), C(.028, .034, .075), C(.5, .6, 1), .32, C(.022, .027, .058), C(.03, .035, .07), .75, 1.32],
  [4.9, C(.008, .012, .036), C(.05, .05, .10), C(.5, .6, 1), .3, C(.03, .034, .07), C(.05, .045, .08), .8, 1.3],
  [6.1, C(.10, .14, .32), C(.72, .42, .36), C(1, .5, .3), .5, C(.36, .28, .33), C(1.0, .5, .3), .95, 1.12],
  [7.6, C(.14, .26, .58), C(.78, .66, .56), C(1, .74, .5), 3.0, C(.56, .55, .60), C(1, .74, .5), 1, 1.0],
  [11, C(.12, .30, .70), C(.60, .72, .86), C(1, .93, .82), 3.9, C(.58, .69, .82), C(.85, .82, .75), 1, .92],
  [15, C(.12, .29, .66), C(.66, .70, .78), C(1, .9, .74), 3.8, C(.60, .66, .76), C(.95, .82, .62), 1, .94],
  [17.4, C(.15, .22, .52), C(.98, .62, .38), C(1, .66, .36), 3.7, C(.66, .50, .48), C(1.35, .74, .34), 1, 1.0],
  [18.5, C(.11, .12, .36), C(1.0, .42, .26), C(1, .42, .2), 1.6, C(.48, .30, .38), C(1.25, .5, .24), .95, 1.12],
  [19.4, C(.035, .04, .14), C(.38, .17, .24), C(.6, .5, .9), .16, C(.15, .10, .19), C(.40, .18, .2), .9, 1.3],
  [20.6, C(.008, .012, .036), C(.04, .043, .09), C(.5, .6, 1), .3, C(.028, .032, .068), C(.04, .04, .08), .75, 1.32],
  [24, C(.006, .009, .028), C(.028, .034, .075), C(.5, .6, 1), .32, C(.022, .027, .058), C(.03, .035, .07), .75, 1.32]];
export const S = { zen: [0, 0, 0], hor: [0, 0, 0], sunC: [0, 0, 0], sunP: 0, fog: [0, 0, 0], fogS: [0, 0, 0], env: 1, exp: 1, dir: new THREE.Vector3(), sunDir: new THREE.Vector3() };
function key(h) { let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), m = (p, q) => p.map((v, k) => lerp(v, q[k], t)); S.zen = m(a[1], b[1]); S.hor = m(a[2], b[2]); S.sunC = m(a[3], b[3]); S.sunP = lerp(a[4], b[4], t); S.fog = m(a[5], b[5]); S.fogS = m(a[6], b[6]); S.env = lerp(a[7], b[7], t); S.exp = lerp(a[8], b[8], t); }
const SKY = `
uniform vec3 uZen,uHor,uSunCol,uSunDir; uniform float uNight,uTime,uDisc,uRain;
float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vv(p); p=p*2.07+vec2(3.1,7.7); a*=.5; } return s; }
vec3 sky(vec3 d){
  float y=max(d.y,0.); float t=pow(1.-y,3.2); vec3 c=mix(uZen,uHor,t*.92+.0); c=mix(c,uHor*1.08,exp(-y*9.)*.55);
  float s=max(dot(d,uSunDir),0.); float up=smoothstep(-.18,.04,uSunDir.y); c+=uSunCol*up*(pow(s,6.)*.20*(.4+t)+pow(s,48.)*.35+pow(s,420.)*.9);
  vec3 anti=vec3(.52,.32,.5)*max(uHor.r-uZen.b,0.)*.55; c=mix(c,c*.6+anti,pow(max(-dot(normalize(d.xz+1e-4),normalize(uSunDir.xz)),0.),2.)*exp(-y*5.)*.55*(1.-uNight));
  return c; }
`;
export function initSky(scene, renderer) {
  const uni = { uZen: U.uZen, uHor: U.uHor, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uNight: U.uNight, uTime: U.uTime, uDisc: { value: 1 }, uRain: (S.uRain = { value: 0 }) };
  const frag = (env) => SKY + `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=sky(d);
   ${env ? `float a=atan(d.z,d.x); float hgt=.10+.17*hh(vec2(floor(a*9.),3.))+.1*hh(vec2(floor(a*23.),7.)); vec3 low=mix(uHor*.30+uZen*.18,uHor*.45,.3+.3*hh(vec2(floor(a*9.),5.))); c=mix(low,c,smoothstep(hgt-.03,hgt+.03,d.y)); vec3 gr=(uHor*.32+uZen*.25)*vec3(.62,.56,.52); c=mix(c,gr,smoothstep(.015,-.06,d.y)); float l=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(l)*vec3(1.08,.99,.93),.5*(1.-uNight));` : `
   if(d.y>0.){ vec2 p=d.xz/(d.y+.16); float n=fb(p*1.15+uTime*.0035), m=fb(p*2.9+vec2(5.,1.)-uTime*.002); float cl=smoothstep(.50-.34*uRain,.78-.2*uRain,n*.78+m*.28)*smoothstep(0.,.16,d.y);
     float s=max(dot(d,uSunDir),0.); float up=smoothstep(-.18,.04,uSunDir.y); vec3 lit=mix(uHor*.95+uSunCol*.22*up,uSunCol*1.25+uHor*.2,pow(s,3.)*up); vec3 dk=mix(uZen*1.1+uHor*.16,uHor*.5,.4); vec3 cc=mix(lit,dk,smoothstep(.52,.92,n)*.75); c=mix(c,cc,cl*.8);
     float up2=smoothstep(.0,.0003,dot(d,uSunDir)-.99955); c+=uSunCol*up2*14.*(1.-cl*.85)*smoothstep(-.02,.03,uSunDir.y);
     vec3 q=floor(d*210.); float st=step(.9972,hh(q.xy+q.z*17.3)); float tw=.6+.4*sin(uTime*2.+hh(q.xy)*40.); c+=vec3(.9,.92,1.)*st*tw*uNight*(1.-cl)*smoothstep(.02,.3,d.y)*.8;
     vec3 md=normalize(vec3(.42,.5,-.62)); float mo=dot(d,md); float disc=smoothstep(.99935,.9995,mo); c+=uNight*(vec3(.95,.93,.85)*disc*(1.1-.35*vv(d.xy*90.))+vec3(.16,.19,.3)*pow(max(mo,0.),180.)*.6)*(1.-cl*.7); }
   { float a=atan(d.z,d.x); float r=.035+.05*fb(vec2(a*3.+4.,2.))+.012*fb(vec2(a*19.,9.)); float north=smoothstep(.15,-.45,d.z); r*=north; c=mix(c,mix(uHor*.62+uZen*.5,uHor,.35),smoothstep(r+.002,r-.002,d.y)*north*.8); }
   if(d.y<0.) c=mix(c,uHor*.8,smoothstep(0.,-.05,d.y));`}
   gl_FragColor=vec4(c,1.); }`;
  const mk = env => new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: !env, toneMapped: false, uniforms: uni, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: frag(env) }));
  const dome = mk(false); dome.scale.setScalar(3000); dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);
  const eScene = new THREE.Scene(); const ed = mk(true); ed.material.vertexShader = 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'; ed.scale.setScalar(50); eScene.add(ed);
  const pm = new THREE.PMREMGenerator(renderer); let rt = null, lastH = -99, lastR = 0;
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  const R = 95; const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 520; sun.shadow.radius = 2.2;
  const right = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), tgt = new THREE.Vector3(), night = new THREE.Vector3(.42, .5, -.62).normalize();
  S.setShadow = q => { const n = q === 'high' ? 4096 : q === 'medium' ? 2048 : 1024; sun.castShadow = q !== 'low'; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; } };
  S.update = (focus) => {
    const h = G.hour; key(h); overcast(S); const a = (h - 6) / 12.6 * PI; S.sunDir.set(Math.cos(a) * .95, Math.sin(a) * .86, .38 + .16 * Math.sin(a)).normalize();
    const nightK = 1 - sstep(-.10, .10, S.sunDir.y); G.night = nightK; U.uNight.value = nightK; U.uSunDir.value.copy(S.sunDir); U.uLampK.value = 4.2 * sstep(.35, .85, nightK);
    U.uZen.value.setRGB(...S.zen); U.uHor.value.setRGB(...S.hor); U.uSunCol.value.setRGB(...S.sunC); U.uFogCol.value.setRGB(...S.fog); U.uFogSun.value.setRGB(...S.fogS);
    const useMoon = S.sunDir.y < -.02; S.dir.copy(useMoon ? night : S.sunDir); if (!useMoon && S.dir.y < .07) { S.dir.y = .07; S.dir.normalize(); }
    const fade = useMoon ? sstep(-.02, -.12, S.sunDir.y) : sstep(-.02, .05, S.sunDir.y); sun.intensity = S.sunP * fade; sun.color.setRGB(...S.sunC);
    // snap the shadow frustum to whole shadow texels so shadows never swim while moving
    right.crossVectors(Y, S.dir).normalize(); up.crossVectors(S.dir, right); const px = 2 * R / sun.shadow.mapSize.x; const u = Math.round(focus.dot(right) / px) * px, v = Math.round(focus.dot(up) / px) * px, w = focus.dot(S.dir); tgt.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(S.dir, w);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(S.dir, 260); sun.target.updateMatrixWorld();
    S.uRain.value = G.rain; dome.position.copy(G.camera.position); scene.environmentIntensity = S.env * lerp(1.65, 1.9, nightK);
    if (Math.abs(h - lastH) > .12 || Math.abs(G.rain - lastR) > .16) { lastH = h; lastR = G.rain; const o = rt; rt = pm.fromScene(eScene, 0, .1, 100); scene.environment = rt.texture; o?.dispose(); }
  };
  S.sun = sun; return S;
}
