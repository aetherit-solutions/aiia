export async function bytes(name: string): Promise<Uint8Array> {
  const e = document.getElementById('a:' + name); if (e) { const s = e.textContent!; const F = (Uint8Array as any).fromBase64; let u: Uint8Array; if (F) u = F(s); else { const b = atob(s); u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); } return u; }
  const r = await fetch('assets/' + name); if (!r.ok) throw new Error('missing asset ' + name); return new Uint8Array(await r.arrayBuffer());
}
export async function image(name: string) { return createImageBitmap(new Blob([await bytes(name) as any], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
