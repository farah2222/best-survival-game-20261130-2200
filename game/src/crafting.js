// Emberfall Wilds — crafting: turning gathered resources into the things
// that keep you alive. Campfires heal and cook, spears answer wolves,
// torches push the dark back, walls hold the pack off, bandages close wounds.
const Crafting = {
  menuOpen: false,

  recipes: [
    {
      id: 'campfire', name: 'Campfire', key: 'C',
      desc: 'Heals you nearby, cooks meat, scares wolves off',
      cost: { wood: 5, stone: 3 },
      build: 'structure',
    },
    {
      id: 'spear', name: 'Wooden Spear', key: 'S',
      desc: 'Longer reach, 22 damage — wolves fall in two hits',
      cost: { wood: 3, stone: 1 },
      build: 'gear',
    },
    {
      id: 'torch', name: 'Torch', key: 'T',
      desc: 'A wide pool of light to carry through the night',
      cost: { wood: 2, berry: 1 },
      build: 'gear',
    },
    {
      id: 'wall', name: 'Bramble Wall', key: 'W',
      desc: 'A thorny barricade wolves must walk around',
      cost: { wood: 4 },
      build: 'structure',
    },
    {
      id: 'bandage', name: 'Berry Bandage', key: 'B',
      desc: 'Restores 30 health when used (press 3)',
      cost: { berry: 2 },
      build: 'item',
    },
  ],

  costText(cost) {
    const names = { wood: 'Wood', stone: 'Stone', berry: 'Berry' };
    return Object.keys(cost).map((k) => cost[k] + ' ' + names[k]).join(' + ');
  },

  canAfford(G, recipe) {
    for (const k of Object.keys(recipe.cost)) {
      if (G.player.inv[k] < recipe.cost[k]) return false;
    }
    return true;
  },

  craft(G, id) {
    const recipe = Crafting.recipes.find((r) => r.id === id);
    if (!recipe) return false;
    if (recipe.id === 'spear' && G.player.spear) {
      G.toasts.push({ text: 'You already carry a spear', t: 2.5 });
      return false;
    }
    if (recipe.id === 'torch' && G.player.torch) {
      G.toasts.push({ text: 'Your torch is already lit', t: 2.5 });
      return false;
    }
    if (!Crafting.canAfford(G, recipe)) {
      G.toasts.push({ text: 'Not enough: ' + Crafting.costText(recipe.cost), t: 2.5 });
      return false;
    }
    for (const k of Object.keys(recipe.cost)) G.player.inv[k] -= recipe.cost[k];
    G.crafted++;
    G.score += 10;
    if (recipe.build === 'structure') {
      const p = G.player;
      const px = clamp(p.x + p.aimX * 64, 40, World.WIDTH - 40);
      const py = clamp(p.y + p.aimY * 64, 40, World.HEIGHT - 40);
      G.structures.push({
        kind: recipe.id,
        x: px, y: py,
        hp: recipe.id === 'wall' ? 60 : 9999,
        maxHp: recipe.id === 'wall' ? 60 : 9999,
        born: G.time,
      });
      AudioSys.build();
      Particles.burst(px, py - 10, '#ffb347', 16, 130);
      G.toasts.push({ text: recipe.name + ' built!  +10', t: 3 });
    } else if (recipe.build === 'gear') {
      if (recipe.id === 'spear') G.player.spear = true;
      if (recipe.id === 'torch') G.player.torch = true;
      AudioSys.craft();
      Particles.burst(G.player.x, G.player.y - 12, '#ffd76a', 14, 110);
      G.toasts.push({ text: recipe.name + ' ready!  +10', t: 3 });
    } else {
      G.player.inv.bandage += 1;
      AudioSys.craft();
      G.toasts.push({ text: 'Berry Bandage crafted — press 3 to use it', t: 3 });
    }
    return true;
  },

  // Cook raw meat at a campfire: stand close and press E.
  tryCook(G) {
    const p = G.player;
    let fire = null;
    for (const s of G.structures) {
      if (s.kind === 'campfire' && dist(p.x, p.y, s.x, s.y) < 130) fire = s;
    }
    if (!fire) return false;
    if (p.inv.meat <= 0) {
      G.toasts.push({ text: 'No raw meat to cook — wolves drop meat', t: 2.5 });
      return false;
    }
    p.inv.meat -= 1;
    p.inv.cooked += 1;
    AudioSys.craft();
    Particles.burst(fire.x, fire.y - 18, '#ffb347', 12, 100);
    Particles.floatText(fire.x, fire.y - 40, '+1 Cooked Meat', '#ffe9a8');
    return true;
  },

  // Campfire flame flicker and wall damage from wolves leaning on them.
  update(dt, G) {
    for (const s of G.structures) {
      if (s.kind === 'campfire' && Math.random() < dt * 14) {
        Particles.embers(s.x, s.y - 12, 1);
      }
    }
    // Wolves chew through walls that block them.
    for (let i = G.structures.length - 1; i >= 0; i--) {
      const s = G.structures[i];
      if (s.kind !== 'wall') continue;
      for (const e of G.enemies) {
        if (e.hp <= 0) continue;
        if (dist(e.x, e.y, s.x, s.y) < e.r + 16) {
          s.hp -= 12 * dt;
          if (Math.random() < dt * 4) Particles.burst(s.x, s.y - 8, '#8a6a3a', 3, 60);
        }
      }
      if (s.hp <= 0) {
        Particles.burst(s.x, s.y - 10, '#8a6a3a', 18, 140);
        G.structures.splice(i, 1);
        G.toasts.push({ text: 'A wall was torn down!', t: 3 });
      }
    }
  },

  drawStructures(ctx, cam, G) {
    for (const s of G.structures) Crafting.drawOne(ctx, cam, s, G);
  },

  drawOne(ctx, cam, s, G) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -80 || sx > 1360 || sy < -80 || sy > 880) return;
    if (s.kind === 'campfire') {
        // Stone ring.
        ctx.fillStyle = '#8d8d94';
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          ctx.beginPath();
          ctx.arc(sx + Math.cos(a) * 18, sy + Math.sin(a) * 8, 5, 0, TAU);
          ctx.fill();
        }
        // Logs.
        ctx.strokeStyle = '#6b4a2a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx - 10, sy - 2);
        ctx.lineTo(sx + 10, sy + 2);
        ctx.moveTo(sx + 10, sy - 2);
        ctx.lineTo(sx - 10, sy + 2);
        ctx.stroke();
        // Flame.
        const fl = 1 + Math.sin(G.time * 9 + s.born) * 0.18;
        ctx.fillStyle = '#ff7b2f';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 10 * fl, 7, 13 * fl, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 7 * fl, 3.5, 7 * fl, 0, 0, TAU);
        ctx.fill();
      } else if (s.kind === 'wall') {
        ctx.fillStyle = '#6a5a2e';
        ctx.fillRect(sx - 20, sy - 26, 40, 26);
        ctx.strokeStyle = '#4a3d1e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 20, sy - 13);
        ctx.lineTo(sx + 20, sy - 13);
        ctx.moveTo(sx - 10, sy - 26);
        ctx.lineTo(sx - 10, sy);
        ctx.moveTo(sx + 10, sy - 26);
        ctx.lineTo(sx + 10, sy);
        ctx.stroke();
        // Thorns.
        ctx.fillStyle = '#3e7a34';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + i * 12 - 4, sy - 26);
          ctx.lineTo(sx + i * 12, sy - 36);
          ctx.lineTo(sx + i * 12 + 4, sy - 26);
          ctx.closePath();
          ctx.fill();
        }
        if (s.hp < s.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(sx - 20, sy - 44, 40, 5);
          ctx.fillStyle = '#e84a4a';
          ctx.fillRect(sx - 20, sy - 44, 40 * (s.hp / s.maxHp), 5);
        }
      }
  },

  // The crafting panel, drawn over the world while open (game keeps running).
  drawMenu(ctx, G) {
    if (!Crafting.menuOpen) return;
    ctx.fillStyle = 'rgba(10, 14, 26, 0.72)';
    ctx.fillRect(0, 0, 1280, 800);
    const pw = 620;
    const ph = 500;
    const px = (1280 - pw) / 2;
    const py = (800 - ph) / 2;
    ctx.fillStyle = '#f5ead2';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#3a2a14';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Crafting — Emberfall Workbench', 640, py + 46);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#6a5a3a';
    ctx.fillText('Click a recipe to craft it · C or Esc to close', 640, py + 74);
    G.menuRects = [];
    let y = py + 96;
    for (const r of Crafting.recipes) {
      const afford = Crafting.canAfford(G, r);
      const owned = (r.id === 'spear' && G.player.spear) || (r.id === 'torch' && G.player.torch);
      ctx.fillStyle = owned ? '#d8cbb0' : afford ? '#fff8e6' : '#e8dcc4';
      ctx.fillRect(px + 24, y, pw - 48, 62);
      ctx.strokeStyle = '#b59a6a';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 24, y, pw - 48, 62);
      ctx.fillStyle = '#3a2a14';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(r.name + (owned ? '  (owned)' : ''), px + 44, y + 25);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = '#6a5a3a';
      ctx.fillText(r.desc, px + 44, y + 47);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = afford ? '#2f6b2f' : '#b03a2e';
      ctx.fillText(Crafting.costText(r.cost), px + pw - 44, y + 25);
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#8a7a5a';
      ctx.fillText('[' + r.key + ']', px + pw - 44, y + 47);
      G.menuRects.push({ x: px + 24, y, w: pw - 48, h: 62, id: r.id });
      y += 72;
    }
    ctx.textAlign = 'center';
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#6a5a3a';
    ctx.fillText('Your pack:  Wood ' + G.player.inv.wood + '   ·   Stone ' + G.player.inv.stone + '   ·   Berries ' + G.player.inv.berry, 640, py + ph - 18);
  },
};
