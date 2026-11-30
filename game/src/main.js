// Emberfall Wilds — boot, the game loop, camera, collisions and the state
// machine (title / play / pause / game over). The one file that wires the
// other modules together.
const Main = {
  canvas: null,
  ctx: null,
  G: null,
  lastT: 0,

  newGame() {
    const G = {
      state: 'title',
      time: 0,
      day: 1,
      dayT: 0.12, // late morning on day one: time to gather before dusk
      score: 0,
      kills: 0,
      crafted: 0,
      cam: { x: 560, y: 500 },
      shake: 0,
      toasts: [],
      menuRects: [],
      weather: 'leaves',
      weatherTimer: 40,
      spawnTimer: 10,
      nightSpawned: false,
      alphaSpawned: false,
      player: null,
      nodes: [],
      patches: [],
      flowers: [],
      pond: null,
      structures: [],
      enemies: [],
    };
    G.player = Player.create(1200, 900);
    World.gen(G);
    Particles.initAmbient();
    return G;
  },

  boot() {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    Main.canvas = canvas;
    Main.ctx = ctx;
    Main.G = Main.newGame();
    Input.init(canvas, Main.G);
    Main.applyShotParams(Main.G);
    Main.lastT = performance.now();
    requestAnimationFrame(Main.loop);
  },

  // Screenshot helper only: ?shot=cover|day|night|craft stages a rich scene
  // (a campfire, supplies, wolves nearby) so the game can be photographed
  // at its best. It changes nothing about normal play.
  applyShotParams(G) {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return;
    G.state = 'play';
    const p = G.player;
    if (shot === 'cover') {
      G.dayT = 0.6; // dusk: the sky is ember-orange, wolves are coming
      p.inv = { wood: 14, stone: 9, berry: 6, meat: 2, cooked: 1, bandage: 1 };
      p.spear = true;
      p.torch = true;
      p.hp = 86;
      p.hunger = 74;
      G.score = 340;
      G.kills = 4;
      G.crafted = 3;
      G.day = 2;
      G.structures.push({ kind: 'campfire', x: p.x + 90, y: p.y + 60, hp: 9999, maxHp: 9999, born: 0 });
      G.structures.push({ kind: 'wall', x: p.x - 70, y: p.y + 90, hp: 60, maxHp: 60, born: 0 });
      Enemies.spawnWolf(G, false, p.x + 260, p.y - 120);
      Enemies.spawnWolf(G, false, p.x + 330, p.y + 40);
      const near = Gather.nearestHint(G);
      if (near) { near.hp = 1; }
      Particles.floatText(p.x + 40, p.y - 60, '+2 Wood', '#ffe9a8');
    } else if (shot === 'day') {
      G.dayT = 0.25;
      p.inv = { wood: 8, stone: 4, berry: 5, meat: 0, cooked: 0, bandage: 0 };
      p.hp = 96;
      p.hunger = 88;
      G.score = 120;
      G.day = 1;
      // Stand beside a pine so the shot shows a swing mid-gather.
      let pine = null;
      let bestD = 1e9;
      for (const n of G.nodes) {
        if (n.kind !== 'pine' || n.dead) continue;
        const d = dist(p.x, p.y, n.x, n.y);
        if (d < bestD) { bestD = d; pine = n; }
      }
      if (pine) {
        p.x = pine.x - 52;
        p.y = pine.y + 18;
        p.aimX = 1;
        p.aimY = 0;
      }
    } else if (shot === 'night') {
      G.dayT = 0.78; // deep night
      p.inv = { wood: 11, stone: 6, berry: 3, meat: 1, cooked: 1, bandage: 1 };
      p.spear = true;
      p.torch = true;
      p.hp = 88;
      p.hunger = 61;
      G.score = 410;
      G.kills = 6;
      G.crafted = 3;
      G.day = 2;
      G.structures.push({ kind: 'campfire', x: p.x + 80, y: p.y + 70, hp: 9999, maxHp: 9999, born: 0 });
      Enemies.spawnWolf(G, false, p.x + 220, p.y - 160);
      Enemies.spawnWolf(G, false, p.x + 300, p.y + 90);
      Enemies.spawnWolf(G, true, p.x + 380, p.y - 40);
      G.nightSpawned = true;
      G.alphaSpawned = true;
    } else if (shot === 'craft') {
      G.dayT = 0.3;
      p.inv = { wood: 12, stone: 7, berry: 6, meat: 1, cooked: 0, bandage: 0 };
      p.hp = 92;
      p.hunger = 80;
      G.score = 180;
      G.day = 1;
      G.structures.push({ kind: 'campfire', x: p.x + 100, y: p.y + 60, hp: 9999, maxHp: 9999, born: 0 });
      Crafting.menuOpen = true;
    }
  },

  // Circle-vs-node/structure collision for walking things.
  hitsObstacle(G, x, y, r) {
    for (const n of G.nodes) {
      if (n.dead) continue;
      if (n.kind === 'rock' && dist(x, y, n.x, n.y) < r + 14) return true;
      if ((n.kind === 'pine' || n.kind === 'oak') && dist(x, y, n.x, n.y) < r + 8) return true;
    }
    for (const s of G.structures) {
      if (s.kind === 'wall' && Math.abs(x - s.x) < r + 18 && Math.abs(y - s.y) < r + 22) return true;
      if (s.kind === 'campfire' && dist(x, y, s.x, s.y) < r + 10) return true;
    }
    // The pond is wadeable at its edge but not swimmable: block the middle.
    const p = G.pond;
    if (p) {
      const dx = (x - p.x) / (p.rx * 0.8);
      const dy = (y - p.y) / (p.ry * 0.8);
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  },

  onKey(G, k, e) {
    if (k === 'm') {
      AudioSys.toggleMute();
      return;
    }
    if (G.state === 'title') {
      if (k === 'enter' || k === ' ') Main.startGame(G);
      return;
    }
    if (G.state === 'over') {
      if (k === 'r' || k === 'enter' || k === ' ') Main.restart(G);
      return;
    }
    if (k === 'p' || k === 'escape') {
      if (Crafting.menuOpen) {
        Crafting.menuOpen = false;
      } else if (G.state === 'play') {
        G.state = 'pause';
      } else if (G.state === 'pause') {
        G.state = 'play';
      }
      return;
    }
    if (G.state !== 'play') return;
    if (k === 'c') {
      Crafting.menuOpen = !Crafting.menuOpen;
      return;
    }
    if (Crafting.menuOpen) {
      const map = { c: 'campfire', s: 'spear', t: 'torch', w: 'wall', b: 'bandage' };
      if (map[k]) Crafting.craft(G, map[k]);
      return;
    }
    if (k === ' ') Player.swing(G);
    else if (k === 'e') Crafting.tryCook(G);
    else if (k === '1') Player.eat(G, 'berry');
    else if (k === '2') Player.eat(G, 'cooked');
    else if (k === '3') Player.useBandage(G);
    else if (k === '4') {
      if (G.player.torch) {
        G.player.torch = false;
        G.toasts.push({ text: 'Torch stowed', t: 2 });
      } else if (G.player.inv.wood >= 1) {
        Crafting.craft(G, 'torch');
      } else {
        G.toasts.push({ text: 'No torch — craft one with 2 wood + 1 berry (C)', t: 3 });
      }
    }
  },

  onClick(G, cx, cy) {
    if (G.state === 'title') {
      Main.startGame(G);
      return;
    }
    if (G.state === 'over') {
      Main.restart(G);
      return;
    }
    if (G.state === 'pause') {
      G.state = 'play';
      return;
    }
    if (G.state !== 'play') return;
    if (Crafting.menuOpen) {
      for (const r of G.menuRects) {
        if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) {
          Crafting.craft(G, r.id);
          return;
        }
      }
      Crafting.menuOpen = false;
      return;
    }
    Player.swing(G);
  },

  startGame(G) {
    G.state = 'play';
    G.toasts.push({ text: 'Gather wood and stone before dusk — wolves hunt at night', t: 5 });
    AudioSys.init();
    AudioSys.resume();
  },

  restart(G) {
    const fresh = Main.newGame();
    fresh.state = 'play';
    Main.G = fresh;
    Input.keys = {};
    fresh.toasts.push({ text: 'A new dawn in the Emberfall Wilds', t: 4 });
  },

  gameOver(G) {
    if (G.state === 'over') return;
    G.state = 'over';
    AudioSys.gameOver();
  },

  update(dt, G) {
    G.time += dt;
    if (G.state !== 'play') {
      // The title screen still drifts the camera over the world.
      if (G.state === 'title') {
        G.cam.x = 560 + Math.sin(G.time * 0.08) * 160;
        G.cam.y = 500 + Math.cos(G.time * 0.06) * 120;
      }
      return;
    }
    // Weather changes every 35–70 seconds.
    G.weatherTimer -= dt;
    if (G.weatherTimer <= 0) {
      G.weatherTimer = rand(35, 70);
      G.weather = choice(['leaves', 'leaves', 'rain', 'clear']);
      if (G.weather === 'rain') G.toasts.push({ text: 'Rain drifts in — the fire still burns', t: 3 });
    }
    DayNight.update(dt, G);
    Player.update(dt, G);
    Enemies.update(dt, G);
    Crafting.update(dt, G);
    Particles.update(dt, G);
    AudioSys.musicTick(dt, DayNight.isNight(G));
    // Toasts age out.
    for (let i = G.toasts.length - 1; i >= 0; i--) {
      G.toasts[i].t -= dt;
      if (G.toasts[i].t <= 0) G.toasts.splice(i, 1);
    }
    // Camera follows the player, clamped to the world.
    const tx = clamp(G.player.x - 640, 0, World.WIDTH - 1280);
    const ty = clamp(G.player.y - 400, 0, World.HEIGHT - 800);
    G.cam.x = lerp(G.cam.x, tx, 1 - Math.pow(0.001, dt));
    G.cam.y = lerp(G.cam.y, ty, 1 - Math.pow(0.001, dt));
    // Screen shake decays.
    G.shake = Math.max(0, G.shake - dt * 26);
    // Hold-to-gather: holding the mouse keeps swinging.
    if (Input.mouse.down && !Crafting.menuOpen) Player.swing(G);
  },

  render(G) {
    const ctx = Main.ctx;
    const cam = {
      x: G.cam.x + (G.shake > 0 ? rand(-G.shake, G.shake) * 0.5 : 0),
      y: G.cam.y + (G.shake > 0 ? rand(-G.shake, G.shake) * 0.5 : 0),
    };
    World.drawGround(ctx, cam, G);
    DayNight.drawStars(ctx, cam, G);
    // Y-sorted drawables: nodes, structures, enemies, player.
    const drawables = [];
    for (const n of G.nodes) drawables.push({ y: n.y, draw: () => World.drawNode(ctx, cam, n, G.time) });
    for (const s of G.structures) drawables.push({ y: s.y, draw: () => Crafting.drawOne(ctx, cam, s, G) });
    for (const e of G.enemies) drawables.push({ y: e.y, draw: () => Enemies.draw(ctx, cam, G) });
    drawables.push({ y: G.player.y, draw: () => Player.draw(ctx, cam, G) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    Particles.drawAmbient(ctx, cam, G);
    Particles.draw(ctx, cam);
    DayNight.drawLighting(ctx, cam, G);
    if (G.state === 'play' || G.state === 'pause') Hud.draw(ctx, G);
    if (Crafting.menuOpen && G.state === 'play') Crafting.drawMenu(ctx, G);
    if (G.state === 'title') Hud.drawTitle(ctx, G);
    if (G.state === 'pause') Hud.drawPaused(ctx, G);
    if (G.state === 'over') Hud.drawGameOver(ctx, G);
  },

  loop(t) {
    const dt = Math.min(0.05, (t - Main.lastT) / 1000);
    Main.lastT = t;
    const G = Main.G;
    // Drain the click queue before updating so clicks land this frame.
    while (Input.clickQueue.length > 0) {
      const c = Input.clickQueue.shift();
      Main.onClick(G, c.x, c.y);
    }
    Main.update(dt, G);
    Main.render(G);
    requestAnimationFrame(Main.loop);
  },
};

window.addEventListener('DOMContentLoaded', () => Main.boot());
