// Background: three-phase power waveforms (the physical world: factories, meters, the grid) that, as the page
// scrolls through the career, break into points and rewire into a layered neural network with signals moving
// through it (the AI years). Drawn faintly with mix-blend-mode: difference so it reads on yellow and on black.
(() => {
  const cv = document.createElement('canvas');
  cv.id = 'bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROWS = 3, PER = 34, N = ROWS * PER, LAYERS = 6;
  let W = 0, H = 0, dpr = 1, wave = [], net = [], edges = [], pulses = [];

  const layout = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // wave homes: three rows, one per phase, 120 degrees apart
    wave = Array.from({length: N}, (_, i) => ({row: i % ROWS, x: (Math.floor(i / ROWS) + .5) / PER * W}));
    // network homes: layers across the screen, nodes spread down each layer with a little jitter
    const per = Math.ceil(N / LAYERS);
    net = Array.from({length: N}, (_, i) => {
      const l = Math.floor(i / per), k = i % per, n = Math.min(per, N - l * per);
      const r = Math.sin(i * 12.9898) * 43758.5453 % 1;  // stable pseudo-random
      return {l, x: W * (.08 + .84 * l / (LAYERS - 1)) + r * 18, y: H * (.12 + .76 * (k + .5) / n) + r * 22};
    });
    // each node feeds its three nearest nodes in the next layer
    edges = [];
    for (let i = 0; i < N; i++) {
      const nx = net.map((p, j) => [j, p]).filter(([, p]) => p.l === net[i].l + 1)
        .sort((a, b) => Math.abs(a[1].y - net[i].y) - Math.abs(b[1].y - net[i].y)).slice(0, 3);
      for (const [j] of nx) edges.push([i, j]);
    }
    pulses = [];
  };

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let last = 0, raf = 0;
  const frame = now => {
    raf = 0;
    if (now - last < 33 && !reduce) { raf = requestAnimationFrame(frame); return; }  // about 30 fps is plenty for a backdrop
    last = now;
    const time = reduce ? 0 : now / 1000;
    const max = document.documentElement.scrollHeight - innerHeight;
    // the journey: waves until about a fifth of the way down, fully a network by three quarters
    const m = ease(Math.max(0, Math.min(1, (scrollY / Math.max(1, max) - .18) / .55)));
    ctx.clearRect(0, 0, W, H);
    const pts = wave.map((w, i) => {
      const base = H * (.3 + .2 * w.row), ph = w.row * 2 * Math.PI / 3;
      const wy = base + Math.sin(w.x / W * 4 * Math.PI + ph - time * .9) * H * .06;
      const n = net[i], drift = Math.sin(time * .6 + i) * 4;
      return {x: w.x + (n.x - w.x) * m, y: wy + (n.y + drift - wy) * m};
    });
    // waves fade out as the network fades in
    if (m < .98) {
      ctx.lineWidth = 1.4;
      for (let r = 0; r < ROWS; r++) {
        ctx.strokeStyle = `rgba(255,255,255,${.22 * (1 - m)})`;
        ctx.beginPath();
        for (let i = r; i < N; i += ROWS) i === r ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }
    if (m > .02) {
      ctx.lineWidth = .8; ctx.strokeStyle = `rgba(255,255,255,${.06 * m})`;
      ctx.beginPath();
      for (const [a, b] of edges) { ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); }
      ctx.stroke();
      // signals: a few pulses flow forward through the layers
      if (!reduce && pulses.length < 14 && Math.random() < .25) pulses.push({e: edges[Math.random() * edges.length | 0], t: 0});
      ctx.fillStyle = `rgba(255,255,255,${.5 * m})`;
      pulses = pulses.filter(p => {
        p.t += .025;
        if (p.t >= 1) { const nxt = edges.filter(e => e[0] === p.e[1]); if (!nxt.length) return false; p.e = nxt[Math.random() * nxt.length | 0]; p.t = 0; }
        const a = pts[p.e[0]], b = pts[p.e[1]];
        ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t, 2.2, 0, 7); ctx.fill();
        return true;
      });
    }
    ctx.fillStyle = `rgba(255,255,255,${.12 + .12 * m})`;
    for (const p of pts) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.3 + m * 1.2, 0, 7); ctx.fill(); }
    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  layout(); kick();
  addEventListener('resize', () => { layout(); kick(); });
  addEventListener('scroll', kick, {passive: true});
  document.addEventListener('visibilitychange', kick);
})();
