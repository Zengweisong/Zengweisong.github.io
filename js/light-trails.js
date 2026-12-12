// The SVG controller supplies the only clock. A resize repaints the same frame,
// including when playback is paused or the visitor prefers reduced motion.
(() => {
  const canvas = document.getElementById('trails');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const halo = document.createElement('canvas');
  halo.width = halo.height = 24;
  const gl = halo.getContext('2d');
  const glow = gl.createRadialGradient(12, 12, 0, 12, 12, 12);
  glow.addColorStop(0, '#cbadffbb');
  glow.addColorStop(.24, '#9465ff55');
  glow.addColorStop(1, '#6e48ee00');
  gl.fillStyle = glow;
  gl.fillRect(0, 0, 24, 24);

  let width, height, amplitude, color, frame;
  let stars, bundles, segments;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2, 2400 / width);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = 'lighter';
    amplitude = Math.min(height * .28, width * .122);
    color = ctx.createLinearGradient(0, 0, width, 0);
    ['#6359ff','#aa8bff','#d6c9ff','#a575ff','#5c60fa'].forEach((c, i) => color.addColorStop(i / 4, c));

    let seed = 78;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const compact = width < 740;
    segments = compact ? 40 : 80;
    stars = Array.from({length: Math.min(width * .46, 850)}, () => ({
      x: random() - .5, y: random() - .5, size: .55 + random() ** 5 * 1.8,
      alpha: random() * .76, phase: random() * 2 * Math.PI
    }));

    for (const star of stars) {
      star.cos = Math.cos(star.phase);
      star.sin = Math.sin(star.phase);
    }

    // Cache the two wave components. Only the phase and envelope vary per frame.
    bundles = [];
    const rows = compact ? 24 : 40;
    for (const side of [-1, 1]) {
      for (let row = 0; row < rows; row++) {
        const t = row / (rows - 1);
        const points = Array.from({length: segments + 1}, (_, i) => {
          const u = i / segments;
          const envelope = amplitude * u ** .75 * Math.min(1, u * 8);
          const a = 6.7 * u + side * .35;
          const b = 9.2 * u - t * 2.8 + side * .9;
          return {
            sinA: envelope * .48 * Math.sin(a), cosA: envelope * .48 * Math.cos(a),
            sinB: envelope * .45 * Math.sin(b), cosB: envelope * .45 * Math.cos(b),
            bias: envelope * .75 * (2 * t - 1) * Math.cos(4.7 * u + t)
          };
        });
        const dust = Array.from({length: Math.min(width / 42, 42)}, () => ({
          u: Math.sqrt(random()), offset: (random() - .5) * random() ** 3 * amplitude,
          size: .5 + random(), alpha: random() * .72
        }));
        bundles.push({side, points, dust, row, alpha: (.065 + .25 * t ** 4) * (40 / rows)});
      }
    }
    if (frame) draw(frame);
  }

  function draw(s) {
    frame = s;
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const spread = 1 - s.collapse;
    const wave = 1 - s.alignment;
    const cx = width / 2, cy = height / 2;
    ctx.fillStyle = '#e4d7ff';
    for (const star of stars) {
      const drift = s.sinB * star.cos + s.cosB * star.sin;
      const x = cx + star.x * width * (.76 + .24 * spread) + drift * 6;
      const y = cy + star.y * height * (.78 + .22 * wave) + drift * 4;
      ctx.globalAlpha = star.alpha * (.73 + .27 * drift) * (.48 + .52 * spread);
      if (star.size > 2) ctx.drawImage(halo, x - 11, y - 11);
      ctx.fillRect(x, y, star.size, star.size);
    }

    // Fade before lines coincide so the centre never flashes white.
    if (spread === 0) return;
    ctx.strokeStyle = color;
    for (const {side, points, dust, row, alpha} of bundles) {
      if (wave > 0) {
        ctx.beginPath();
        for (let i = 0; i <= segments; i++) {
          const p = points[i];
          p.y = cy + wave * (p.bias + p.sinA * s.cosA + side * p.cosA * s.sinA
            - p.sinB * s.cosB + side * p.cosB * s.sinB);
          ctx.lineTo(cx + side * cx * i / segments, p.y);
        }
        ctx.lineWidth = row % 7 ? .65 : 1.2;
        ctx.globalAlpha = alpha * wave;
        ctx.stroke();
        if (row % 4 === 0) {
          ctx.lineWidth = 16;
          ctx.globalAlpha = .025 * wave;
          ctx.stroke();
        }
      }
      for (const particle of dust) {
        const u = particle.u * (1 - .42 * s.alignment) * (1 + .04 * (1 - particle.u) * s.sinA);
        const pos = u * segments, i = Math.min(segments - 1, Math.floor(pos));
        const y = wave === 0 ? cy : points[i].y + (points[i + 1].y - points[i].y) * (pos - i);
        ctx.globalAlpha = particle.alpha * (.025 + .975 * wave) * spread;
        ctx.fillRect(cx + side * cx * u * spread, y + particle.offset * (.08 + .92 * wave) * spread, particle.size, particle.size);
      }
    }
  }

  window.drawLightTrails = draw;
  resize();
  new ResizeObserver(resize).observe(canvas);
})();
