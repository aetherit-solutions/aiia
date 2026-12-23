// A Shepard tone: it always sounds like it is rising. Everything is synthesised, no files.
let ac, master, vo = [], filt, on = false, heat = .2;
export const sound = {
  toggle() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
      filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400; filt.Q.value = .8; filt.connect(master);
      for (let i = 0; i < 7; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = i % 2 ? 'triangle' : 'sawtooth'; g.gain.value = 0; o.connect(g).connect(filt); o.start(); vo.push({ o, g, p: i / 7 }); }
      const len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; sound.noise = buf;
    }
    ac.resume(); on = !on; master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, on ? 1.2 : .15); return on;
  },
  get on() { return on; }, heat(h) { heat = h; },
  tick(dt) { if (!ac || !on) return; const now = ac.currentTime; for (const v of vo) { v.p += dt * (.006 + heat * .022); if (v.p > 1) v.p -= 1; v.o.frequency.setTargetAtTime(27.5 * 2 ** (v.p * 7), now, .05); v.g.gain.setTargetAtTime(Math.pow(Math.sin(Math.PI * v.p), 2) * .055, now, .08); } filt.frequency.setTargetAtTime(220 + heat * 1500, now, .6); },
  hit(kind) {
    if (!ac || !on) return; const t = ac.currentTime; const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = sound.noise; nf.type = 'bandpass'; nf.Q.value = kind === 'step' ? 2 : .7; const L = kind === 'step' ? .35 : 1.6;
    nf.frequency.setValueAtTime(kind === 'suck' ? 3000 : 200, t); nf.frequency.exponentialRampToValueAtTime(kind === 'suck' ? 60 : 2600, t + L * .7); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(kind === 'step' ? .07 : .3, t + L * .35); ng.gain.exponentialRampToValueAtTime(.0001, t + L); n.connect(nf).connect(ng).connect(master); n.start(t); n.stop(t + L);
    if (kind === 'step') return; const o = ac.createOscillator(), g = ac.createGain(); const big = kind === 'blast' || kind === 'white'; o.frequency.setValueAtTime(big ? 130 : 80, t); o.frequency.exponentialRampToValueAtTime(28, t + (big ? 1.4 : .7)); g.gain.setValueAtTime(big ? .9 : .4, t); g.gain.exponentialRampToValueAtTime(.0001, t + (big ? 2.2 : 1)); o.connect(g).connect(master); o.start(t); o.stop(t + 2.4);
  }
};
