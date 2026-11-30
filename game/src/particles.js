// Emberfall Wilds — particles, floating combat text, drifting weather and
// fireflies. Everything here is cosmetic: it never changes game state.
const Particles = {
  list: [],
  floats: [],
  motes: [],

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const s = rand(0.3, 1) * (speed || 120);
      this.list.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: rand(0.35, 0.8),
        maxLife: 0.8,
        size: rand(2, 5),
        color,
        grav: 260,
      });
    }
  },

  embers(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        x: x + rand(-14, 14),
        y: y + rand(-4, 4),
        vx: rand(-8, 8),
        vy: rand(-70, -30),
        life: rand(0.5, 1.1),
        maxLife: 1.1,
        size: rand(1.5, 3.5),
        color: Math.random() < 0.5 ? '#ffb347' : '#ff7b2f',
        grav: -30,
        flicker: true,
      });
    }
  },

  floatText(x, y, text, color) {
    this.floats.push({ x, y, text, color: color || '#ffffff', life: 1.1, maxLife: 1.1 });
  },

  // Ambient motes: leaves by day, rain streaks when it rains, fireflies at night.
  initAmbient() {
    this.motes = [];
    for (let i = 0; i < 90; i++) {
      this.motes.push({
        x: rand(0, 2400),
        y: rand(0, 1800),
        vx: rand(-14, -4),
        vy: rand(6, 20),
        size: rand(2, 4.5),
        sway: rand(0, TAU),
        kind: 'leaf',
      });
    }
    for (let i = 0; i < 40; i++) {
      this.motes.push({
        x: rand(0, 2400),
        y: rand(0, 1800),
        vx: rand(-6, 6),
        vy: rand(-4, 4),
        size: rand(1.5, 3),
        sway: rand(0, TAU),
        kind: 'firefly',
        phase: rand(0, TAU),
      });
    }
  },

  update(dt, G) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.list.splice(i, 1);
        continue;
      }
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    const raining = G.weather === 'rain';
    for (const m of this.motes) {
      if (m.kind === 'leaf') {
        m.sway += dt * 2;
        m.x += (m.vx + Math.sin(m.sway) * 12) * dt;
        m.y += m.vy * dt;
        if (m.y > 1800) { m.y = -10; m.x = rand(0, 2400); }
        if (m.x < -10) m.x = 2400;
      } else {
        m.phase += dt * 2.4;
        m.x += Math.sin(m.phase * 0.7) * 14 * dt;
        m.y += Math.cos(m.phase * 0.5) * 10 * dt;
      }
      if (raining && m.kind === 'leaf') {
        m.vy = 320;
        m.vx = -30;
      }
    }
  },

  drawAmbient(ctx, cam, G) {
    const night = DayNight.isNight(G);
    for (const m of this.motes) {
      const sx = m.x - cam.x;
      const sy = m.y - cam.y;
      if (sx < -20 || sx > 1300 || sy < -20 || sy > 820) continue;
      if (m.kind === 'leaf') {
        ctx.globalAlpha = G.weather === 'rain' ? 0.35 : 0.55;
        ctx.fillStyle = G.weather === 'rain' ? '#9db8d6' : '#e8a33d';
        if (G.weather === 'rain') {
          ctx.fillRect(sx, sy, 1.5, 9);
        } else {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(m.sway);
          ctx.fillRect(-2.5, -1.5, 5, 3);
          ctx.restore();
        }
      } else if (night) {
        const glow = 0.35 + 0.35 * Math.sin(m.phase * 2);
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#cfe86a';
        ctx.beginPath();
        ctx.arc(sx, sy, m.size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  draw(ctx, cam) {
    for (const p of this.list) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;
  },
};
