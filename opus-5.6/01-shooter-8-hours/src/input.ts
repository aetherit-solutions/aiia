// Ctrl is left out on purpose: Ctrl + W closes the browser tab
const DEF: Record<string, string[]> = { fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], slide: ['KeyC'], fire: ['Mouse0'], aim: ['Mouse2'], reload: ['KeyR'], use: ['KeyE'], quench: ['KeyQ', 'Mouse3'], hammer: ['KeyF', 'KeyV', 'Mouse4'], pot: ['KeyG'], w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], w4: ['Digit4'], w5: ['Digit5'], last: ['KeyX'] };
export const BIND: Record<string, string[]> = {};
/** own keys (action -> code) over the defaults; a key taken by one action leaves every other */
export function rebind(own: Record<string, string> = {}) { const used = new Set(Object.values(own)); for (const a in DEF) BIND[a] = own[a] ? [own[a], ...DEF[a].slice(1).filter(k => !used.has(k))] : DEF[a].filter(k => !used.has(k)); }
rebind();
let LAY: any = null; try { (navigator as any).keyboard?.getLayoutMap?.().then((m: any) => { LAY = m; }).catch(() => { }); } catch { }
const NM: Record<string, string> = { Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', AltLeft: 'Alt', ControlLeft: 'Ctrl' };
/** what is printed on that key on this keyboard */
export const codeName = (c?: string) => !c ? 'none' : NM[c] ?? (/^Digit/.test(c) ? c.slice(5) : LAY?.get(c)?.toUpperCase() ?? c.replace(/^Key/, ''));
const PADN: Record<string, string> = { jump: 'A', slide: 'B', reload: 'X', last: 'Y', quench: 'LB', pot: 'RB', aim: 'LT', fire: 'RT', dash: 'L3', hammer: 'R3', use: 'Up' };
export const keyName = (a: string, pad = false) => pad && PADN[a] ? PADN[a] : codeName(BIND[a][0]);
const TOK: Record<string, string> = { Q: 'quench', F: 'hammer', G: 'pot', E: 'use', C: 'slide', R: 'reload', X: 'last', RMB: 'aim', LMB: 'fire', SHIFT: 'dash', SPACE: 'jump' };
/** [Q] in a text becomes the key now bound to it */
export const keys = (s: string, pad = false) => s.replace(/\[([^\]]+)\]/g, (_, t) => `<kbd>${TOK[t] ? keyName(TOK[t], pad) : t === 'W A S D' ? pad ? 'Left stick' : ['fwd', 'left', 'back', 'right'].map(a => keyName(a)).join(' ') : t === 'MOUSE' && pad ? 'Right stick' : t}</kbd>`);
export const PADMAP: Record<string, number> = { jump: 0, slide: 1, reload: 2, last: 3, quench: 4, pot: 5, aim: 6, fire: 7, dash: 10, hammer: 11, use: 12 };
export class Input {
  down = new Set<string>(); hit = new Set<string>(); dx = 0; dy = 0; wheel = 0; mx = 0; my = 0; pad = false; pdown = new Set<string>(); locked = false; bot: any = null; lx = 0; ly = 0;
  constructor(public el: HTMLElement) {
    addEventListener('keydown', e => { if (this.locked && e.code === 'Escape') document.exitPointerLock(); if (this.locked && !/^(F\d+|Escape)$/.test(e.code)) e.preventDefault(); if (!e.repeat) { this.pad = false; this.down.add(e.code); this.hit.add(e.code); } }); addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('mousedown', e => { if (!this.locked) return; const k = 'Mouse' + e.button; this.down.add(k); this.hit.add(k); this.pad = false; if (e.button > 2) e.preventDefault(); }); addEventListener('mouseup', e => { this.down.delete('Mouse' + e.button); if (e.button > 2) e.preventDefault(); }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (!this.locked) return; let x = e.movementX, y = e.movementY; if (Math.abs(x) > 400 || Math.abs(y) > 400) return; this.dx += x; this.dy += y; }); addEventListener('wheel', e => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true }); addEventListener('blur', () => { this.down.clear(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.el; if (!this.locked) this.down.clear(); this.onlock?.(this.locked); });
  }
  onlock?: (l: boolean) => void;
  lock() { try { const p = (this.el as any).requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { (this.el as any).requestPointerLock()?.catch?.(() => { }); } catch { } }); } catch { try { this.el.requestPointerLock(); } catch { } } }
  is(a: string) { if (this.bot?.down?.has(a)) return true; if (this.pdown.has(a)) return true; for (const k of BIND[a]) if (this.down.has(k)) return true; return false; }
  press(a: string) { if (this.bot?.hit?.has(a)) return true; if (this.phit.has(a)) return true; for (const k of BIND[a]) if (this.hit.has(k)) return true; return false; }
  phit = new Set<string>();
  poll(dt: number, sens: number) {
    this.mx = (this.is('right') ? 1 : 0) - (this.is('left') ? 1 : 0); this.my = (this.is('fwd') ? 1 : 0) - (this.is('back') ? 1 : 0); this.lx = this.dx * .0022 * sens; this.ly = this.dy * .0022 * sens; this.dx = this.dy = 0; this.phit.clear();
    const gp = (navigator.getGamepads?.() ?? []).find(g => g && g.connected && g.mapping === 'standard'); if (gp) { const dz = (v: number) => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86; const ax = dz(gp.axes[0]), ay = dz(gp.axes[1]), rx = dz(gp.axes[2]), ry = dz(gp.axes[3]); if (ax || ay || rx || ry) this.pad = true; if (ax || ay) { this.mx = ax; this.my = -ay; } this.lx += Math.sign(rx) * Math.abs(rx) ** 1.7 * dt * 3.6 * sens; this.ly += Math.sign(ry) * Math.abs(ry) ** 1.7 * dt * 2.5 * sens; for (const a in PADMAP) { const d = gp.buttons[PADMAP[a]]?.pressed || (gp.buttons[PADMAP[a]]?.value ?? 0) > .4; if (d) { this.pad = true; if (!this.pdown.has(a)) this.phit.add(a); this.pdown.add(a); } else this.pdown.delete(a); } }
    if (this.bot) { this.mx = this.bot.mx ?? 0; this.my = this.bot.my ?? 0; }
  }
  end() { this.hit.clear(); this.wheel = 0; if (this.bot?.hit) this.bot.hit.clear(); }
}
