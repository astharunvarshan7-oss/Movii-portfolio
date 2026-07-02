// Cursor glitter trail — the sea photo underneath never moves; only these
// small sparkle particles trail the cursor, mimicking light catching on
// water where the pointer passes. Inspired by bunkspace.org's cursor trail.
(() => {
  const canvas = document.getElementById('glitter-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  if (reduceMotion) return; // static sea only, no trail — respects motion preference

  const rand = (a, b) => a + Math.random() * (b - a);

  let particles = [];
  let lastX = null, lastY = null;
  const MAX_PARTICLES = 110;

  function spawn(x, y) {
    if (particles.length > MAX_PARTICLES) particles.splice(0, particles.length - MAX_PARTICLES);
    const angle = rand(0, Math.PI * 2);
    const speed = rand(0.05, 0.45);
    particles.push({
      x: x + rand(-8, 8),
      y: y + rand(-8, 8),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(0.05, 0.22),
      life: 0,
      maxLife: rand(650, 1250),
      size: rand(9, 22),
      warm: Math.random(),
    });
  }

  function pointerPos(e) {
    if ('clientX' in e) return [e.clientX, e.clientY];
    if (e.touches && e.touches[0]) return [e.touches[0].clientX, e.touches[0].clientY];
    return null;
  }

  function onMove(e) {
    const pos = pointerPos(e);
    if (!pos) return;
    const [px, py] = pos;
    if (lastX !== null) {
      const dist = Math.hypot(px - lastX, py - lastY);
      const steps = Math.min(Math.max(Math.floor(dist / 24), 1), 3);
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        spawn(lastX + (px - lastX) * t, lastY + (py - lastY) * t);
      }
    } else {
      spawn(px, py);
    }
    lastX = px; lastY = py;
  }

  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('mouseleave', () => { lastX = null; lastY = null; });

  let prevT = performance.now();
  let raf = null;

  function draw(now) {
    const dt = Math.min(now - prevT, 48);
    prevT = now;
    ctx.clearRect(0, 0, W, H);

    if (particles.length) {
      particles = particles.filter(p => p.life < p.maxLife);
      for (const p of particles) {
        p.life += dt;
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        const tNorm = p.life / p.maxLife;
        const fade = 1 - tNorm;
        const alpha = fade * fade * 0.95;
        const r = p.size * (1 - tNorm * 0.25);

        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.6);
        glow.addColorStop(0, `rgba(255,${Math.round(248 - p.warm * 18)},${Math.round(222 - p.warm * 60)},${alpha})`);
        glow.addColorStop(0.4, `rgba(255,205,140,${alpha * 0.45})`);
        glow.addColorStop(1, 'rgba(255,185,100,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    raf = requestAnimationFrame(draw);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; }
    else if (!document.hidden && !raf) { prevT = performance.now(); raf = requestAnimationFrame(draw); }
  });

  raf = requestAnimationFrame(draw);
})();
