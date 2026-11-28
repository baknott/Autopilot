import { coinURL } from './sprites';

/** Pluie de Kekocoins : pièces pixel-art qui tombent en tournant sur elles-mêmes (canvas plein écran temporaire). */
export function coinRain(n: number): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const W = innerWidth, H = innerHeight;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:100;pointer-events:none';
  document.body.appendChild(cv);
  const g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
  const img = new Image(); img.src = coinURL();
  const coins: Array<{ x: number; y: number; vy: number; vm: number; sway: number; swayV: number; swayA: number; ph: number; spin: number; s: number }> = [];
  for (let i = 0; i < n; i++) {
    coins.push({
      x: Math.random() * W,
      y: -40 - Math.random() * H * 1.1,                   // départs étalés => vraie « pluie »
      vy: 2 + Math.random() * 2, vm: 6 + Math.random() * 4, // vitesse de chute plafonnée
      sway: Math.random() * Math.PI * 2, swayV: 0.03 + Math.random() * 0.05, swayA: 0.3 + Math.random() * 0.9,
      ph: Math.random() * Math.PI * 2, spin: 0.08 + Math.random() * 0.16,
      s: Math.random() < .65 ? 32 : 48,                     // multiples de 16 : pixels nets
    });
  }
  let last = performance.now(), done = false;
  const stop = () => { if (done) return; done = true; cv.remove(); };
  setTimeout(stop, 9000);                                   // garde-fou
  (function frame(t: number) {
    if (done) return;
    const k = Math.min(3, (t - last) / 16.67); last = t;
    g.clearRect(0, 0, W, H);
    let alive = 0;
    for (const c of coins) {
      c.vy = Math.min(c.vm, c.vy + 0.12 * k); c.y += c.vy * k; c.ph += c.spin * k; c.sway += c.swayV * k; c.x += Math.sin(c.sway) * c.swayA * k;
      if (c.y > H + 60) continue;
      alive++;
      if (c.y < -c.s) continue;
      const sx = Math.max(0.14, Math.abs(Math.cos(c.ph))); // effet de rotation autour de l'axe vertical
      const w = Math.round(c.s * sx);
      g.drawImage(img, Math.round(c.x - w / 2), Math.round(c.y - c.s / 2), w, c.s);
    }
    if (alive) requestAnimationFrame(frame); else stop();
  })(last);
}
