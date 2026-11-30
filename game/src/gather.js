// Emberfall Wilds — gathering: chopping trees, mining boulders, picking berries.
// Every swing that lands on a node pays out resources and shows it instantly.
const Gather = {
  YIELDS: {
    pine: { res: 'wood', perHit: 2, label: 'Wood' },
    oak: { res: 'wood', perHit: 3, label: 'Wood' },
    rock: { res: 'stone', perHit: 2, label: 'Stone' },
    bush: { res: 'berry', perHit: 2, label: 'Berries' },
  },

  hitNode(G, node) {
    const spec = Gather.YIELDS[node.kind];
    if (!spec) return;
    node.hp -= 1;
    G.player.gathered += spec.perHit;
    G.player.inv[spec.res] += spec.perHit;
    G.score += 2;
    if (node.kind === 'rock') AudioSys.rockHit();
    else AudioSys.chop();
    const colors = { wood: '#d9a05a', stone: '#b5b5bc', berry: '#e84a6a' };
    Particles.burst(node.x, node.y - 20, colors[spec.res] || '#ffffff', 8, 100);
    Particles.floatText(node.x, node.y - 46, '+' + spec.perHit + ' ' + spec.label, '#ffe9a8');
    G.shake = Math.min(8, G.shake + 1.5);
    if (node.hp <= 0) {
      node.dead = true;
      Particles.burst(node.x, node.y - 10, '#ffffff', 14, 150);
      if (node.kind === 'pine' || node.kind === 'oak') {
        G.toasts.push({ text: 'Tree felled — stumps regrow at dawn', t: 2.5 });
      }
    }
  },

  // The closest node the player could gather right now, for the hint line.
  nearestHint(G) {
    const p = G.player;
    let best = null;
    let bestD = 130;
    for (const n of G.nodes) {
      if (n.dead) continue;
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  },
};
