// Emberfall Wilds — the day/night cycle. One full day lasts 150 seconds.
// Dawn 0.00–0.08, day 0.08–0.55, dusk 0.55–0.65, night 0.65–0.95, late night to 1.0.
// Nights are dangerous: wolves hunt, and the dark hides them until they are close.
const DayNight = {
  DAY_LENGTH: 150,

  phaseName(G) {
    const t = G.dayT;
    if (t < 0.08) return 'Dawn';
    if (t < 0.55) return 'Day';
    if (t < 0.65) return 'Dusk';
    if (t < 0.95) return 'Night';
    return 'Late Night';
  },

  isNight(G) {
    return G.dayT >= 0.62 && G.dayT < 0.97;
  },

  // 1.0 in bright daylight, ~0.3 in the dead of night.
  lightLevel(G) {
    const t = G.dayT;
    if (t < 0.08) return lerp(0.55, 1, t / 0.08);
    if (t < 0.55) return 1;
    if (t < 0.65) return lerp(1, 0.32, (t - 0.55) / 0.1);
    if (t < 0.95) return 0.32;
    return lerp(0.32, 0.55, (t - 0.95) / 0.05);
  },

  update(dt, G) {
    const before = G.dayT;
    G.dayT += dt / DayNight.DAY_LENGTH;
    if (G.dayT >= 1) {
      G.dayT -= 1;
      G.day += 1;
      G.score += 100;
      World.regrow(G);
      G.toasts.push({ text: 'Day ' + G.day + ' — you survived the night!  +100', t: 4 });
      AudioSys.dayBreak();
      G.nightSpawned = false;
      G.alphaSpawned = false;
    }
    // Dusk warning the first time the light starts falling.
    if (before < 0.55 && G.dayT >= 0.55) {
      G.toasts.push({ text: 'Dusk falls — wolves come out at night. Light a campfire!', t: 5 });
      AudioSys.growl();
    }
  },

  // Sun / moon dial position for the HUD clock.
  sunAngle(G) {
    return G.dayT * TAU - Math.PI / 2;
  },

  drawStars(ctx, cam, G) {
    if (!DayNight.isNight(G)) return;
    const level = 1 - DayNight.lightLevel(G);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 173 + 41) % 1280);
      const sy = ((i * 97 + 13) % 420);
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(G.time * 1.5 + i));
      ctx.globalAlpha = level * tw * 0.9;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;
  },

  // Darkness overlay plus warm pools of light around the player, torches and fires.
  drawLighting(ctx, cam, G) {
    const light = DayNight.lightLevel(G);
    const dark = (1 - light) * 0.62;
    if (dark <= 0.01) return;
    ctx.fillStyle = 'rgba(8, 12, 38,' + dark.toFixed(3) + ')';
    ctx.fillRect(0, 0, 1280, 800);
    // Warm light pools, drawn additively over the dark.
    ctx.globalCompositeOperation = 'lighter';
    const pools = [];
    pools.push({ x: G.player.x, y: G.player.y, r: G.player.torch ? 210 : 110, a: 0.20 });
    for (const s of G.structures) {
      if (s.kind === 'campfire') pools.push({ x: s.x, y: s.y, r: 190, a: 0.26 });
      if (s.kind === 'wall') pools.push({ x: s.x, y: s.y, r: 60, a: 0.08 });
    }
    for (const p of pools) {
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;
      const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, p.r);
      grad.addColorStop(0, 'rgba(255, 190, 90,' + p.a + ')');
      grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};
