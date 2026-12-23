// items.js — item boxes and the four items: Chili Boost, Bubble Shield,
// Ink Splat (homing shot at the rival ahead), and Coin Magnet.
// Comeback weighting: karts further back draw stronger items.
window.LB = window.LB || {};

LB.Items = (function () {
  var Track = LB.Track;

  var DEFS = {
    chili:  { label: 'CHILI BOOST', color: '#ff3b30' },
    shield: { label: 'BUBBLE SHIELD', color: '#4cc9f0' },
    ink:    { label: 'INK SPLAT', color: '#cdb4ff' },
    magnet: { label: 'COIN MAGNET', color: '#ffb703' }
  };

  function rollItem(rank, fieldSize) {
    var backness = (rank - 1) / Math.max(1, fieldSize - 1); // 0 = leading, 1 = last
    var table = [
      ['chili', 0.30 + backness * 0.25],
      ['ink', 0.10 + backness * 0.30],
      ['shield', 0.32 - backness * 0.10],
      ['magnet', 0.28 - backness * 0.15]
    ];
    var total = table.reduce(function (s, e) { return s + e[1]; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < table.length; i++) {
      roll -= table[i][1];
      if (roll <= 0) return table[i][0];
    }
    return 'chili';
  }

  // Fire the player's held item. Mutates race state; returns a HUD message.
  function useItem(state) {
    var item = state.item;
    if (!item) return null;
    state.item = null;
    if (item === 'chili') {
      state.player.boostT = 2.3;
      LB.Audio.boost();
      return 'CHILI BOOST!';
    }
    if (item === 'shield') {
      state.shield = true;
      LB.Audio.shield();
      return 'SHIELD UP!';
    }
    if (item === 'magnet') {
      state.magnetT = 6;
      LB.Audio.magnet();
      return 'COIN MAGNET!';
    }
    if (item === 'ink') {
      state.inkShots.push({
        z: Track.increase(state.position + Track.playerZ, 500),
        offset: state.playerX, life: 2.6
      });
      LB.Audio.inkShot();
      return 'INK AWAY!';
    }
    return null;
  }

  // Ink shots home toward the nearest rival ahead; a hit spins them once
  // (a shielded rival shrugs it off and loses the shield instead).
  function updateInkShots(state, dt, onHit) {
    state.inkShots = state.inkShots.filter(function (shot) {
      shot.life -= dt;
      shot.z = Track.increase(shot.z, dt * 21000);
      var best = null, bestDelta = 1e12;
      state.rivals.forEach(function (rival) {
        var d = Track.loopDelta(shot.z, rival.z);
        if (d > -250 && d < 900 && Math.abs(d) < Math.abs(bestDelta)) { best = rival; bestDelta = d; }
      });
      if (best) shot.offset += Track.clamp(best.offset - shot.offset, -dt * 3, dt * 3);
      if (best && Math.abs(bestDelta) < 320 && Math.abs(best.offset - shot.offset) < 0.55) {
        if (best.shieldT > 0) { best.shieldT = 0; onHit(best, 'shielded'); }
        else { best.spinT = 1.25; best.inkT = 2.2; onHit(best, 'spun'); }
        return false;
      }
      return shot.life > 0;
    });
  }

  return { DEFS: DEFS, rollItem: rollItem, useItem: useItem, updateInkShots: updateInkShots };
})();
