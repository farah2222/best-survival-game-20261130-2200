// Emberfall Wilds — the threats: shadow wolves that hunt at night, and the
// ember alpha that leads the pack from the third night on.
const Enemies = {
  spawnWolf(G, alpha, nearX, nearY) {
    let x;
    let y;
    if (nearX !== undefined) {
      const a = rand(0, TAU);
      x = clamp(nearX + Math.cos(a) * rand(300, 460), 40, World.WIDTH - 40);
      y = clamp(nearY + Math.sin(a) * rand(300, 460), 40, World.HEIGHT - 40);
    } else {
      // Spawn at a map edge, outside the camera view.
      const edge = randi(0, 3);
      if (edge === 0) { x = rand(0, World.WIDTH); y = 40; }
      else if (edge === 1) { x = rand(0, World.WIDTH); y = World.HEIGHT - 40; }
      else if (edge === 2) { x = 40; y = rand(0, World.HEIGHT); }
      else { x = World.WIDTH - 40; y = rand(0, World.HEIGHT); }
    }
    const w = {
      kind: alpha ? 'alpha' : 'wolf',
      x, y,
      r: alpha ? 30 : 20,
      hp: alpha ? 140 : 30,
      maxHp: alpha ? 140 : 30,
      speed: alpha ? 185 : rand(140, 165),
      dmg: alpha ? 16 : 9,
      attackCd: 0,
      growlCd: rand(2, 6),
      flash: 0,
      walkPhase: rand(0, TAU),
      facing: -1,
      kbx: 0, kby: 0,
    };
    G.enemies.push(w);
    return w;
  },

  // How many wolves the night should hold. Nights get harder as days pass.
  nightQuota(G) {
    return Math.min(9, 2 + G.day);
  },

  update(dt, G) {
    const p = G.player;
    const night = DayNight.isNight(G);
    // Night spawns: a pack at dusk, then a trickle.
    if (night) {
      if (!G.nightSpawned) {
        G.nightSpawned = true;
        const n = Enemies.nightQuota(G);
        for (let i = 0; i < n; i++) Enemies.spawnWolf(G, false, p.x, p.y);
        G.toasts.push({ text: 'The pack is hunting — ' + n + ' shadow wolves!', t: 4 });
        AudioSys.growl();
      }
      if (G.day >= 3 && !G.alphaSpawned) {
        G.alphaSpawned = true;
        Enemies.spawnWolf(G, true, p.x, p.y);
        G.toasts.push({ text: 'The Ember Alpha has come for you!', t: 5 });
        AudioSys.growl();
      }
      G.spawnTimer -= dt;
      if (G.spawnTimer <= 0 && G.enemies.length < Enemies.nightQuota(G) + 1) {
        Enemies.spawnWolf(G, false, p.x, p.y);
        G.spawnTimer = rand(14, 22);
      }
    }
    for (let i = G.enemies.length - 1; i >= 0; i--) {
      const e = G.enemies[i];
      if (e.hp <= 0) {
        G.enemies.splice(i, 1);
        continue;
      }
      if (e.flash > 0) e.flash -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.growlCd > 0) {
        e.growlCd -= dt;
        if (e.growlCd <= 0 && dist(e.x, e.y, p.x, p.y) < 420) {
          AudioSys.growl();
          e.growlCd = rand(6, 12);
        }
      }
      // Chase the player; wolves slow a little in daylight and near fire.
      const d = dist(e.x, e.y, p.x, p.y);
      let speed = e.speed;
      if (!night) speed *= 0.75;
      let nearFire = false;
      for (const s of G.structures) {
        if (s.kind === 'campfire' && dist(e.x, e.y, s.x, s.y) < 150) nearFire = true;
      }
      if (nearFire) speed *= 0.55;
      const a = angleTo(e.x, e.y, p.x, p.y);
      e.facing = Math.cos(a) >= 0 ? 1 : -1;
      e.walkPhase += dt * 10;
      let vx = Math.cos(a) * speed;
      let vy = Math.sin(a) * speed;
      // Knockback decay.
      vx += e.kbx;
      vy += e.kby;
      e.kbx *= Math.pow(0.001, dt);
      e.kby *= Math.pow(0.001, dt);
      // Separation: wolves do not stack on each other.
      for (const o of G.enemies) {
        if (o === e || o.hp <= 0) continue;
        const od = dist(e.x, e.y, o.x, o.y);
        if (od > 0 && od < e.r + o.r + 6) {
          const pa = angleTo(o.x, o.y, e.x, e.y);
          vx += Math.cos(pa) * 60;
          vy += Math.sin(pa) * 60;
        }
      }
      const nx = e.x + vx * dt;
      const ny = e.y + vy * dt;
      if (!Main.hitsObstacle(G, nx, e.y, e.r)) e.x = nx;
      if (!Main.hitsObstacle(G, e.x, ny, e.r)) e.y = ny;
      e.x = clamp(e.x, 24, World.WIDTH - 24);
      e.y = clamp(e.y, 24, World.HEIGHT - 24);
      // Attack when close.
      if (d < e.r + p.r + 8 && e.attackCd <= 0 && p.hp > 0) {
        e.attackCd = 1.25;
        Player.takeDamage(G, e.dmg, e.x, e.y);
      }
      // Daylight thins the pack: stray wolves wander off at dawn.
      if (!night && G.dayT > 0.1 && G.dayT < 0.5) {
        e.hp -= 0; // wolves stay but are slower; the pack is a night threat.
      }
    }
  },

  damage(G, e, dmg, dx, dy) {
    e.hp -= dmg;
    e.flash = 0.18;
    const kb = 130;
    const len = Math.hypot(dx, dy) || 1;
    e.kbx += (dx / len) * kb;
    e.kby += (dy / len) * kb;
    AudioSys.hitEnemy();
    G.shake = Math.min(10, G.shake + 3);
    Particles.burst(e.x, e.y - 6, '#c9a7f5', 8, 110);
    Particles.floatText(e.x, e.y - e.r - 8, '-' + dmg, '#ffd76a');
    if (e.hp <= 0) {
      G.kills++;
      G.score += e.kind === 'alpha' ? 150 : 25;
      AudioSys.wolfDie();
      Particles.burst(e.x, e.y, '#8a7bd8', 22, 180);
      Particles.burst(e.x, e.y, '#ffffff', 8, 90);
      const meat = e.kind === 'alpha' ? 3 : 1;
      G.player.inv.meat += meat;
      G.toasts.push({ text: (e.kind === 'alpha' ? 'Alpha slain! +150  ' : 'Wolf slain! +25  ') + '+' + meat + ' raw meat', t: 3 });
      Particles.floatText(e.x, e.y - 30, '+' + meat + ' meat', '#ff9a7a');
      if (G.enemies.filter((w) => w.hp > 0).length === 0 && DayNight.isNight(G)) {
        G.toasts.push({ text: 'The night is quiet… for now.', t: 3 });
      }
    }
  },

  draw(ctx, cam, G) {
    for (const e of G.enemies) {
      const sx = e.x - cam.x;
      const sy = e.y - cam.y;
      if (sx < -90 || sx > 1370 || sy < -90 || sy > 890) continue;
      const bob = Math.sin(e.walkPhase) * 2;
      const alpha = e.kind === 'alpha';
      const flash = e.flash > 0;
      ctx.save();
      ctx.translate(sx, sy + bob * 0.3);
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, e.r * 0.7, e.r, e.r * 0.32, 0, 0, TAU);
      ctx.fill();
      // Body.
      ctx.fillStyle = flash ? '#ffffff' : (alpha ? '#4a2a4a' : '#3a3348');
      ctx.beginPath();
      ctx.ellipse(0, 0, e.r, e.r * 0.62, 0, 0, TAU);
      ctx.fill();
      // Tail.
      ctx.strokeStyle = flash ? '#ffffff' : (alpha ? '#4a2a4a' : '#3a3348');
      ctx.lineWidth = alpha ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(-e.r * 0.9 * e.facing, -2);
      ctx.quadraticCurveTo(-e.r * 1.5 * e.facing, -10 + bob, -e.r * 1.35 * e.facing, 6);
      ctx.stroke();
      // Head.
      const hx = e.facing * e.r * 0.95;
      ctx.fillStyle = flash ? '#ffffff' : (alpha ? '#5a3550' : '#453d58');
      ctx.beginPath();
      ctx.arc(hx, -6, e.r * 0.55, 0, TAU);
      ctx.fill();
      // Ears.
      ctx.beginPath();
      ctx.moveTo(hx - 6, -14);
      ctx.lineTo(hx - 9, -24);
      ctx.lineTo(hx - 1, -17);
      ctx.moveTo(hx + 6, -14);
      ctx.lineTo(hx + 9, -24);
      ctx.lineTo(hx + 1, -17);
      ctx.fill();
      // Snout.
      ctx.fillStyle = flash ? '#ffffff' : (alpha ? '#3a2038' : '#2e2838');
      ctx.beginPath();
      ctx.ellipse(hx + e.facing * e.r * 0.4, -4, e.r * 0.3, e.r * 0.18, 0, 0, TAU);
      ctx.fill();
      // Glowing eyes — the thing you see first in the dark.
      ctx.fillStyle = alpha ? '#ff4a3d' : '#b78cff';
      ctx.beginPath();
      ctx.arc(hx + e.facing * 3 - 3, -9, 2.6, 0, TAU);
      ctx.arc(hx + e.facing * 3 + 4, -9, 2.6, 0, TAU);
      ctx.fill();
      // Alpha's ember mane.
      if (alpha) {
        ctx.strokeStyle = '#ff7b2f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -2, e.r * 0.9, Math.PI * 0.9, Math.PI * 2.1);
        ctx.stroke();
      }
      // Legs.
      ctx.strokeStyle = flash ? '#ffffff' : (alpha ? '#4a2a4a' : '#3a3348');
      ctx.lineWidth = 4;
      const legSwing = Math.sin(e.walkPhase) * 4;
      ctx.beginPath();
      ctx.moveTo(-e.r * 0.5, e.r * 0.5);
      ctx.lineTo(-e.r * 0.5 + legSwing, e.r * 0.85);
      ctx.moveTo(e.r * 0.5, e.r * 0.5);
      ctx.lineTo(e.r * 0.5 - legSwing, e.r * 0.85);
      ctx.stroke();
      // Health bar when hurt.
      if (e.hp < e.maxHp) {
        const w = e.r * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(-w / 2, -e.r - 16, w, 5);
        ctx.fillStyle = '#e84a4a';
        ctx.fillRect(-w / 2, -e.r - 16, w * (e.hp / e.maxHp), 5);
      }
      ctx.restore();
    }
  },
};
