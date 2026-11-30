// Emberfall Wilds — the player: a lone ember-keeper surviving the wilds.
// Movement, swinging, hunger, health, eating and healing live here.
const Player = {
  create(x, y) {
    return {
      x, y,
      r: 18,
      hp: 100, maxHp: 100,
      hunger: 100, maxHunger: 100,
      speed: 235,
      facing: 1, // -1 left, 1 right
      aimX: 1, aimY: 0,
      swing: 0, swingCd: 0,
      hurtFlash: 0,
      moving: false,
      walkPhase: 0,
      inv: { wood: 0, stone: 0, berry: 0, meat: 0, cooked: 0, bandage: 0 },
      spear: false,
      torch: false,
      gathered: 0,
    };
  },

  update(dt, G) {
    const p = G.player;
    if (p.hp <= 0) return;
    // Movement.
    let mx = 0;
    let my = 0;
    const k = Input.keys;
    if (k['arrowleft'] || k['a']) mx -= 1;
    if (k['arrowright'] || k['d']) mx += 1;
    if (k['arrowup'] || k['w']) my -= 1;
    if (k['arrowdown'] || k['s']) my += 1;
    const len = Math.hypot(mx, my);
    p.moving = len > 0;
    if (p.moving) {
      mx /= len;
      my /= len;
      p.walkPhase += dt * 11;
      const nx = p.x + mx * p.speed * dt;
      const ny = p.y + my * p.speed * dt;
      if (!Main.hitsObstacle(G, nx, p.y, p.r)) p.x = nx;
      if (!Main.hitsObstacle(G, p.x, ny, p.r)) p.y = ny;
      p.x = clamp(p.x, 24, World.WIDTH - 24);
      p.y = clamp(p.y, 24, World.HEIGHT - 24);
      if (Math.abs(mx) > 0.1) p.facing = mx > 0 ? 1 : -1;
      p.aimX = mx;
      p.aimY = my;
    }
    // Mouse aim: the swing goes toward the cursor.
    const mwx = Input.mouse.x + G.cam.x;
    const mwy = Input.mouse.y + G.cam.y;
    const mdx = mwx - p.x;
    const mdy = mwy - p.y;
    if (Math.hypot(mdx, mdy) > 30) {
      p.aimX = mdx / Math.hypot(mdx, mdy);
      p.aimY = mdy / Math.hypot(mdx, mdy);
    }

    // Swing timer.
    if (p.swing > 0) p.swing -= dt;
    if (p.swingCd > 0) p.swingCd -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;

    // Hunger drains; starving drains health.
    p.hunger = Math.max(0, p.hunger - dt * 0.42);
    if (p.hunger <= 0) {
      p.hp -= 2.2 * dt;
      if (Math.random() < dt * 0.5) {
        Particles.floatText(p.x, p.y - 30, 'starving!', '#ff9a5a');
      }
    }
    // Slow regen when well fed; faster near a lit campfire.
    let regen = 0;
    if (p.hunger > 60) regen += 0.8;
    for (const s of G.structures) {
      if (s.kind === 'campfire' && dist(p.x, p.y, s.x, s.y) < 170) regen += 3.2;
    }
    if (regen > 0) p.hp = Math.min(p.maxHp, p.hp + regen * dt);
    if (p.hp <= 0) {
      p.hp = 0;
      Main.gameOver(G);
    }
  },

  // Swing the tool toward the aim direction: gather a node or hit a wolf.
  swing(G) {
    const p = G.player;
    if (p.swingCd > 0 || G.state !== 'play') return;
    p.swingCd = p.spear ? 0.3 : 0.38;
    p.swing = 0.22;
    AudioSys.swing();
    const reach = p.spear ? 100 : 72;
    const ax = p.x + p.aimX * reach * 0.7;
    const ay = p.y + p.aimY * reach * 0.7;
    // Enemies first: hitting a wolf matters more than gathering.
    let hitEnemy = false;
    for (const e of G.enemies) {
      if (e.hp <= 0) continue;
      if (dist(ax, ay, e.x, e.y) < reach * 0.55 + e.r) {
        const dmg = p.spear ? 22 : 9;
        Enemies.damage(G, e, dmg, p.aimX, p.aimY);
        hitEnemy = true;
      }
    }
    if (hitEnemy) return;
    // Then the nearest gatherable node in range.
    let best = null;
    let bestD = reach + 30;
    for (const n of G.nodes) {
      if (n.dead) continue;
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    if (best) Gather.hitNode(G, best);
  },

  takeDamage(G, amount, fromX, fromY) {
    const p = G.player;
    if (p.hp <= 0 || G.state !== 'play') return;
    p.hp -= amount;
    p.hurtFlash = 0.35;
    G.shake = Math.min(14, G.shake + 7);
    AudioSys.hurt();
    Particles.burst(p.x, p.y - 10, '#e84a4a', 10, 140);
    Particles.floatText(p.x, p.y - 34, '-' + amount, '#ff6a5a');
    // Knockback away from the attacker.
    const a = angleTo(fromX, fromY, p.x, p.y);
    p.x = clamp(p.x + Math.cos(a) * 14, 24, World.WIDTH - 24);
    p.y = clamp(p.y + Math.sin(a) * 14, 24, World.HEIGHT - 24);
    if (p.hp <= 0) {
      p.hp = 0;
      Main.gameOver(G);
    }
  },

  eat(G, kind) {
    const p = G.player;
    if (kind === 'berry' && p.inv.berry > 0) {
      p.inv.berry--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 16);
      AudioSys.eat();
      Particles.floatText(p.x, p.y - 30, '+16 food', '#7ddc7d');
    } else if (kind === 'cooked' && p.inv.cooked > 0) {
      p.inv.cooked--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 42);
      p.hp = Math.min(p.maxHp, p.hp + 10);
      AudioSys.eat();
      Particles.floatText(p.x, p.y - 30, '+42 food  +10 HP', '#7ddc7d');
    }
  },

  useBandage(G) {
    const p = G.player;
    if (p.inv.bandage <= 0 || p.hp >= p.maxHp) return;
    p.inv.bandage--;
    p.hp = Math.min(p.maxHp, p.hp + 30);
    AudioSys.craft();
    Particles.floatText(p.x, p.y - 30, '+30 HP', '#7ddc7d');
    Particles.burst(p.x, p.y - 8, '#7ddc7d', 8, 80);
  },

  draw(ctx, cam, G) {
    const p = G.player;
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2.5 : Math.sin(G.time * 2) * 1;
    const flash = p.hurtFlash > 0 && Math.floor(G.time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(sx, sy + bob * 0.4);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 14, 5, 0, 0, TAU);
    ctx.fill();
    // Cloak body (ember-orange, the keeper's mark).
    ctx.fillStyle = flash ? '#ffffff' : '#c96a2e';
    ctx.beginPath();
    ctx.moveTo(-13, 14);
    ctx.quadraticCurveTo(-15, -6, -7, -12);
    ctx.lineTo(7, -12);
    ctx.quadraticCurveTo(15, -6, 13, 14);
    ctx.quadraticCurveTo(0, 18, -13, 14);
    ctx.fill();
    // Belt.
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-12, 4, 24, 3);
    // Hood + face.
    ctx.fillStyle = flash ? '#ffffff' : '#a84f1d';
    ctx.beginPath();
    ctx.arc(0, -18, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.facing * 2, -17, 6.5, 0, TAU);
    ctx.fill();
    // Eyes.
    ctx.fillStyle = '#20242e';
    ctx.fillRect(p.facing * 2 - 4, -19, 2.4, 2.4);
    ctx.fillRect(p.facing * 2 + 1.5, -19, 2.4, 2.4);
    // Tool in hand: spear or hatchet.
    const handX = p.facing * 12;
    const handY = -2;
    ctx.strokeStyle = p.spear ? '#8a6a3a' : '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(handX, handY + 8);
    ctx.lineTo(handX + p.aimX * 22, handY + p.aimY * 22 - 4);
    ctx.stroke();
    if (p.spear) {
      ctx.fillStyle = '#dfe6f2';
      ctx.beginPath();
      ctx.moveTo(handX + p.aimX * 30, handY + p.aimY * 30 - 4);
      ctx.lineTo(handX + p.aimX * 22 - p.aimY * 4, handY + p.aimY * 22 - p.aimX * 4 - 4);
      ctx.lineTo(handX + p.aimX * 22 + p.aimY * 4, handY + p.aimY * 22 + p.aimX * 4 - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#9aa2b0';
      ctx.fillRect(handX + p.aimX * 20 - 4, handY + p.aimY * 20 - 8, 9, 7);
    }
    // Swing arc.
    if (p.swing > 0) {
      const a0 = Math.atan2(p.aimY, p.aimX) - 0.9;
      const a1 = Math.atan2(p.aimY, p.aimX) + 0.9;
      ctx.strokeStyle = 'rgba(255, 230, 150,' + (p.swing / 0.22 * 0.9) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, p.spear ? 52 : 42, a0, a1);
      ctx.stroke();
    }
    // Torch glow in hand.
    if (p.torch) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(-p.facing * 12, -6, 4 + Math.sin(G.time * 9) * 1.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};
