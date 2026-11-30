// Emberfall Wilds — the HUD: health and hunger bars, the day clock, the
// score, the hotbar inventory and the toast messages. Drawn in the same
// parchment-and-ember art as the world so the screen reads as one game.
const Hud = {
  draw(ctx, G) {
    Hud.drawStatus(ctx, G);
    Hud.drawHotbar(ctx, G);
    Hud.drawToasts(ctx, G);
    Hud.drawHints(ctx, G);
  },

  bar(ctx, x, y, w, h, frac, fill, label, text) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.75)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), h);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x + 6, y + h - 5);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h - 5);
  },

  drawStatus(ctx, G) {
    const p = G.player;
    // Parchment panel, top-left.
    ctx.fillStyle = 'rgba(245, 234, 210, 0.94)';
    ctx.fillRect(16, 14, 300, 108);
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 14, 300, 108);
    ctx.fillStyle = '#3a2a14';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Emberfall Wilds', 28, 38);
    // Day + phase + clock dial.
    const phase = DayNight.phaseName(G);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#6a5a3a';
    ctx.fillText('Day ' + G.day + ' · ' + phase, 28, 60);
    const cx = 292;
    const cy = 52;
    ctx.fillStyle = '#2a3350';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#f5ead2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, TAU);
    ctx.stroke();
    const a = DayNight.sunAngle(G);
    const sx = cx + Math.cos(a) * 10;
    const sy = cy + Math.sin(a) * 10;
    ctx.fillStyle = DayNight.isNight(G) ? '#e8e4c8' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, TAU);
    ctx.fill();
    // Health + hunger bars.
    Hud.bar(ctx, 28, 70, 200, 18, p.hp / p.maxHp, '#c0392b', 'HP', fmtInt(p.hp) + ' / 100');
    Hud.bar(ctx, 28, 94, 200, 18, p.hunger / p.maxHunger, '#e67e22', 'Food', fmtInt(p.hunger) + ' / 100');
    // Score, top-right.
    ctx.fillStyle = 'rgba(245, 234, 210, 0.94)';
    ctx.fillRect(1000, 14, 264, 66);
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(1000, 14, 264, 66);
    ctx.fillStyle = '#3a2a14';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('Score  ' + G.score, 1248, 40);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#6a5a3a';
    ctx.fillText('Wolves slain ' + G.kills + '   ·   Crafted ' + G.crafted, 1248, 64);
  },

  hotbarSlots(G) {
    const p = G.player;
    return [
      { icon: '🪵', label: 'Wood', count: p.inv.wood, key: '' },
      { icon: '🪨', label: 'Stone', count: p.inv.stone, key: '' },
      { icon: '🫐', label: 'Berry', count: p.inv.berry, key: '1' },
      { icon: '🍖', label: 'Meat', count: p.inv.meat, key: '' },
      { icon: '🍲', label: 'Cooked', count: p.inv.cooked, key: '2' },
      { icon: '🩹', label: 'Bandage', count: p.inv.bandage, key: '3' },
      { icon: '🔱', label: 'Spear', count: p.spear ? 1 : 0, key: '', owned: p.spear },
      { icon: '🔥', label: 'Torch', count: p.torch ? 1 : 0, key: '4', owned: p.torch },
    ];
  },

  drawHotbar(ctx, G) {
    const slots = Hud.hotbarSlots(G);
    const sw = 76;
    const sh = 62;
    const gap = 8;
    const total = slots.length * sw + (slots.length - 1) * gap;
    let x = (1280 - total) / 2;
    const y = 800 - sh - 14;
    ctx.textAlign = 'center';
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      ctx.fillStyle = s.count > 0 || s.owned ? 'rgba(245, 234, 210, 0.95)' : 'rgba(245, 234, 210, 0.6)';
      ctx.fillRect(x, y, sw, sh);
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, sw, sh);
      ctx.font = '24px serif';
      ctx.fillText(s.icon, x + sw / 2, y + 30);
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillStyle = '#3a2a14';
      ctx.fillText(s.label, x + sw / 2, y + 48);
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = s.count > 0 ? '#2f6b2f' : '#8a7a5a';
      ctx.textAlign = 'right';
      ctx.fillText('x' + s.count, x + sw - 6, y + 16);
      ctx.textAlign = 'center';
      if (s.key) {
        ctx.font = '11px Georgia, serif';
        ctx.fillStyle = '#8a7a5a';
        ctx.fillText('[' + s.key + ']', x + 12, y + 14);
      }
      x += sw + gap;
    }
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = 'rgba(245, 234, 210, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText('WASD move · Click / Space gather & fight · E cook at fire · C craft · P pause · M mute', 640, y - 8);
  },

  drawToasts(ctx, G) {
    ctx.textAlign = 'center';
    let y = 140;
    for (let i = G.toasts.length - 1; i >= 0; i--) {
      const t = G.toasts[i];
      const a = clamp(t.t / 1.2, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = 'bold 17px Georgia, serif';
      const w = ctx.measureText(t.text).width + 28;
      ctx.fillStyle = 'rgba(10, 14, 26, 0.78)';
      ctx.fillRect(640 - w / 2, y - 20, w, 28);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(t.text, 640, y);
      ctx.globalAlpha = 1;
      y += 34;
    }
  },

  drawHints(ctx, G) {
    if (G.state !== 'play' || Crafting.menuOpen) return;
    const p = G.player;
    const hint = Gather.nearestHint(G);
    let text = '';
    if (p.hunger < 30 && p.inv.berry > 0) text = 'You are hungry — press 1 to eat berries';
    else if (p.hunger < 30 && p.inv.cooked > 0) text = 'You are hungry — press 2 to eat cooked meat';
    else if (hint) text = 'Click near the ' + (hint.kind === 'bush' ? 'berry bush' : hint.kind) + ' to gather';
    else if (DayNight.isNight(G) && G.enemies.length > 0) text = 'Wolves! Fight with click / Space — a campfire keeps them back';
    if (!text) return;
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(245, 234, 210, 0.85)';
    const w = ctx.measureText(text).width + 24;
    ctx.fillRect(640 - w / 2, 800 - 140, w, 24);
    ctx.fillStyle = '#3a2a14';
    ctx.fillText(text, 640, 800 - 123);
  },

  drawTitle(ctx, G) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.55)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL WILDS', 640, 250);
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('Gather by day. Survive the night. Keep the ember alive.', 640, 296);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    const lines = [
      'WASD / Arrows — move      ·      Click / Space — gather & fight',
      'E — cook meat at a campfire      ·      C — crafting      ·      1 / 2 / 3 — eat, eat cooked, bandage',
      'Chop wood, mine stone, pick berries — build a campfire before dark.',
      'Shadow wolves hunt at night. The Ember Alpha comes from Night 3.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 640, 360 + i * 30));
    const pulse = 0.6 + 0.4 * Math.sin(G.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('— Click to begin —', 640, 540);
    ctx.globalAlpha = 1;
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#c9bda0';
    ctx.fillText('An original survival game · best played with sound on (M to mute)', 640, 590);
  },

  drawPaused(ctx, G) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.6)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused', 640, 360);
    ctx.font = '19px Georgia, serif';
    ctx.fillText('Press P or click to keep surviving · M to mute', 640, 404);
  },

  drawGameOver(ctx, G) {
    ctx.fillStyle = 'rgba(20, 6, 10, 0.72)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('The ember went out…', 640, 300);
    ctx.fillStyle = '#f5ead2';
    ctx.font = '24px Georgia, serif';
    ctx.fillText('You survived ' + (G.day - 1) + (G.day - 1 === 1 ? ' day' : ' days') + ' in the Emberfall Wilds', 640, 352);
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('Final score: ' + G.score, 640, 404);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Wolves slain ' + G.kills + '   ·   Resources gathered ' + G.player.gathered + '   ·   Items crafted ' + G.crafted, 640, 444);
    const pulse = 0.6 + 0.4 * Math.sin(G.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Press R or click to try again', 640, 520);
    ctx.globalAlpha = 1;
  },
};
