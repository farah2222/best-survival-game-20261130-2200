// Emberfall Wilds — the world: terrain patches, trees, rocks, berry bushes,
// flowers, a pond and the stumps left behind. Layout is seeded so every
// playthrough starts from the same hand-made feeling map.
const World = {
  WIDTH: 2400,
  HEIGHT: 1800,

  gen(G) {
    const rng = mulberry32(20261130);
    G.nodes = [];
    G.patches = [];
    G.flowers = [];
    G.pond = { x: 1880, y: 420, rx: 190, ry: 120 };

    // Soft colour patches so the grass is not one flat green.
    for (let i = 0; i < 26; i++) {
      G.patches.push({
        x: rng() * World.WIDTH,
        y: rng() * World.HEIGHT,
        r: 120 + rng() * 220,
        color: rng() < 0.5 ? '#4c7a3a' : '#5d8a42',
      });
    }
    for (let i = 0; i < 160; i++) {
      G.flowers.push({
        x: rng() * World.WIDTH,
        y: rng() * World.HEIGHT,
        color: ['#e86a8a', '#f2d06b', '#c9a7f5', '#f5f0e6'][Math.floor(rng() * 4)],
        phase: rng() * TAU,
      });
    }

    const clearOfPond = (x, y, pad) => {
      const dx = (x - G.pond.x) / (G.pond.rx + pad);
      const dy = (y - G.pond.y) / (G.pond.ry + pad);
      return dx * dx + dy * dy > 1;
    };
    const clearOfSpawn = (x, y) => dist(x, y, 1200, 900) > 160;

    // Pine trees give wood. A few ember-oaks give extra wood.
    for (let i = 0; i < 74; i++) {
      const x = 60 + rng() * (World.WIDTH - 120);
      const y = 60 + rng() * (World.HEIGHT - 120);
      if (!clearOfPond(x, y, 40) || !clearOfSpawn(x, y)) continue;
      G.nodes.push({
        kind: rng() < 0.2 ? 'oak' : 'pine',
        x, y,
        hp: 3, maxHp: 3,
        r: 22,
        sway: rng() * TAU,
        dead: false,
      });
    }
    // Grey boulders give stone.
    for (let i = 0; i < 42; i++) {
      const x = 60 + rng() * (World.WIDTH - 120);
      const y = 60 + rng() * (World.HEIGHT - 120);
      if (!clearOfPond(x, y, 30) || !clearOfSpawn(x, y)) continue;
      G.nodes.push({
        kind: 'rock', x, y,
        hp: 3, maxHp: 3,
        r: 20,
        sway: rng() * TAU,
        dead: false,
      });
    }
    // Berry bushes give food.
    for (let i = 0; i < 34; i++) {
      const x = 60 + rng() * (World.WIDTH - 120);
      const y = 60 + rng() * (World.HEIGHT - 120);
      if (!clearOfPond(x, y, 30) || !clearOfSpawn(x, y)) continue;
      G.nodes.push({
        kind: 'bush', x, y,
        hp: 2, maxHp: 2,
        r: 20,
        sway: rng() * TAU,
        dead: false,
      });
    }
    G.structures = [];
    G.enemies = [];
  },

  // At dawn, a few harvested nodes grow back so the world never runs dry.
  regrow(G) {
    let grown = 0;
    for (const n of G.nodes) {
      if (n.dead && grown < 14 && Math.random() < 0.6) {
        n.dead = false;
        n.hp = n.maxHp;
        grown++;
      }
    }
  },

  drawGround(ctx, cam, G) {
    ctx.fillStyle = '#557d3d';
    ctx.fillRect(0, 0, 1280, 800);
    // Colour patches.
    for (const p of G.patches) {
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;
      if (sx < -p.r || sx > 1280 + p.r || sy < -p.r || sy > 800 + p.r) continue;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Pond.
    const px = G.pond.x - cam.x;
    const py = G.pond.y - cam.y;
    ctx.fillStyle = '#3f7d9e';
    ctx.beginPath();
    ctx.ellipse(px, py, G.pond.rx, G.pond.ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#5aa3c4';
    ctx.beginPath();
    ctx.ellipse(px - 20, py - 14, G.pond.rx * 0.7, G.pond.ry * 0.6, 0, 0, TAU);
    ctx.fill();
    // Flowers.
    for (const f of G.flowers) {
      const sx = f.x - cam.x;
      const sy = f.y - cam.y;
      if (sx < -10 || sx > 1290 || sy < -10 || sy > 810) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, TAU);
      ctx.fill();
    }
  },

  drawNode(ctx, cam, n, t) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -80 || sx > 1360 || sy < -120 || sy > 880) return;
    const sway = Math.sin(t * 1.2 + n.sway) * 2;
    if (n.kind === 'pine' || n.kind === 'oak') {
      if (n.dead) {
        ctx.fillStyle = '#7a5a38';
        ctx.fillRect(sx - 8, sy - 8, 16, 10);
        ctx.fillStyle = '#a8814f';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 8, 9, 3.5, 0, 0, TAU);
        ctx.fill();
        return;
      }
      // Trunk.
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(sx - 5, sy - 14, 10, 18);
      // Canopy: three stacked blobs.
      const greens = n.kind === 'oak'
        ? ['#c96a2e', '#d98a3d', '#e8a33d']
        : ['#2f6b2f', '#3c7d38', '#4a8f42'];
      const sizes = [26, 21, 15];
      const ys = [-30, -48, -62];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = greens[i];
        ctx.beginPath();
        ctx.arc(sx + sway * (i + 1) * 0.3, sy + ys[i], sizes[i], 0, TAU);
        ctx.fill();
      }
      if (n.kind === 'oak') {
        ctx.fillStyle = '#ff8c42';
        ctx.beginPath();
        ctx.arc(sx - 10 + sway, sy - 34, 3, 0, TAU);
        ctx.arc(sx + 8 + sway, sy - 52, 3, 0, TAU);
        ctx.fill();
      }
    } else if (n.kind === 'rock') {
      if (n.dead) return;
      ctx.fillStyle = '#8d8d94';
      ctx.beginPath();
      ctx.moveTo(sx - 20, sy + 4);
      ctx.lineTo(sx - 12, sy - 18);
      ctx.lineTo(sx + 6, sy - 22);
      ctx.lineTo(sx + 20, sy - 4);
      ctx.lineTo(sx + 12, sy + 6);
      ctx.lineTo(sx - 12, sy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b5b5bc';
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy - 18);
      ctx.lineTo(sx + 6, sy - 22);
      ctx.lineTo(sx + 2, sy - 8);
      ctx.lineTo(sx - 8, sy - 6);
      ctx.closePath();
      ctx.fill();
      // Sparkle hint that this rock can be mined.
      ctx.fillStyle = '#dfe6ff';
      ctx.fillRect(sx - 2, sy - 14, 3, 3);
    } else if (n.kind === 'bush') {
      if (n.dead) {
        ctx.fillStyle = '#5a7a3a';
        ctx.beginPath();
        ctx.arc(sx, sy - 4, 12, 0, TAU);
        ctx.fill();
        return;
      }
      ctx.fillStyle = '#3e7a34';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 4, 11, 0, TAU);
      ctx.arc(sx + 8, sy - 4, 11, 0, TAU);
      ctx.arc(sx, sy - 12, 12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e84a6a';
      const berries = [[-9, -8], [4, -14], [10, -4], [-2, -2]];
      for (const [bx, by] of berries) {
        ctx.beginPath();
        ctx.arc(sx + bx, sy + by, 3, 0, TAU);
        ctx.fill();
      }
    }
    // Damage cracks / remaining hits.
    if (!n.dead && n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('x' + n.hp, sx, sy - 78);
    }
  },
};
