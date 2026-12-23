// karts.js — the eight racers: identities, grid slots, and rival AI
// (racing line, braking for bends, gentle rubber-banding, item use).
window.LB = window.LB || {};

LB.Karts = (function () {
  var Track = LB.Track;

  var PLAYER = { name: 'YOU', body: '#e63946', trim: '#ffd166', helmet: '#ffffff' };
  var RIVALS = [
    { name: 'Momo', body: '#4361ee', trim: '#ffffff', helmet: '#ffd166', skill: 0.965 },
    { name: 'Kite', body: '#ffb703', trim: '#3a2a00', helmet: '#e63946', skill: 0.955 },
    { name: 'Pesto', body: '#2a9d3f', trim: '#ffffff', helmet: '#ffffff', skill: 0.945 },
    { name: 'Vega', body: '#8338ec', trim: '#ffd6ff', helmet: '#00e5ff', skill: 0.95 },
    { name: 'Bram', body: '#fb5607', trim: '#ffffff', helmet: '#22223b', skill: 0.94 },
    { name: 'Suki', body: '#ff5d8f', trim: '#ffffff', helmet: '#4361ee', skill: 0.96 },
    { name: 'Noor', body: '#00b4a2', trim: '#073b4c', helmet: '#ffb703', skill: 0.935 }
  ];

  // Grid: player at the back, seven rivals staggered ahead toward the
  // gantry, so the opening frame is a packed launch, not an empty road.
  function gridPosition(slot) { // slot 0 = player, 1..7 = rivals front-to-back pairs
    var back = Track.trackLength - 2650;
    if (slot === 0) return { z: back, offset: 0 };
    var row = Math.ceil(slot / 2);               // 1..4 rows ahead
    var side = slot % 2 === 1 ? -0.46 : 0.46;
    if (slot === 7) side = 0;
    return { z: back + row * 620, offset: side };
  }

  function makeRivals() {
    return RIVALS.map(function (r, i) {
      var grid = gridPosition(i + 1);
      return {
        name: r.name, body: r.body, trim: r.trim, helmet: r.helmet, skill: r.skill,
        z: grid.z, offset: grid.offset, homeOffset: grid.offset,
        speed: 0, crossings: 0, finished: false,
        spinT: 0, inkT: 0, shieldT: 0, boostT: 0,
        itemTimer: 5 + i * 1.7, phase: i * 1.93, steerLean: 0
      };
    });
  }

  function progressOf(kart) { return kart.crossings * Track.trackLength + kart.z; }

  // One rival's driving for a frame. ctx: { dt, time, playerProgress, maxSpeed, racing }
  function updateRival(rival, ctx) {
    var seg = Track.findSegment(rival.z);
    var ahead = Track.segments[(seg.index + 14) % Track.segments.length];
    var target = ctx.maxSpeed * rival.skill;
    target *= 1 - Math.min(0.34, Math.abs(ahead.curve) * 0.05);       // brake for bends
    var gap = ctx.playerProgress - progressOf(rival);                  // rubber-band
    target += Track.clamp(gap * 0.005, -650, 950);
    if (rival.boostT > 0) { rival.boostT -= ctx.dt; target = ctx.maxSpeed * 1.28; }
    if (rival.shieldT > 0) rival.shieldT -= ctx.dt;
    if (rival.inkT > 0) rival.inkT -= ctx.dt;

    if (!ctx.racing) { rival.speed = 0; return; }
    if (rival.spinT > 0) {
      rival.spinT -= ctx.dt;
      rival.speed += (2200 - rival.speed) * Math.min(1, ctx.dt * 3);
    } else {
      var accel = rival.speed < target ? 5200 : 9000;
      rival.speed += Track.clamp(target - rival.speed, -accel * ctx.dt, accel * ctx.dt);
    }
    // Racing line: hug the inside of the bend ahead, plus a personal weave.
    var line = Track.clamp(-ahead.curve * 0.085, -0.62, 0.62)
      + Math.sin(ctx.time * 0.55 + rival.phase) * 0.22;
    var prevOffset = rival.offset;
    rival.offset += Track.clamp(line - rival.offset, -ctx.dt * 0.55, ctx.dt * 0.55);
    rival.steerLean = Track.clamp((rival.offset - prevOffset) / Math.max(ctx.dt, 0.001), -1, 1);

    var prevZ = rival.z;
    rival.z = Track.increase(rival.z, ctx.dt * rival.speed);
    if (prevZ > rival.z) rival.crossings++;                            // crossed start/finish
    if (rival.crossings >= 4) rival.finished = true;

    // Rivals pick up and fire items too: boosts and shields, visibly.
    rival.itemTimer -= ctx.dt;
    if (rival.itemTimer <= 0 && rival.spinT <= 0) {
      rival.itemTimer = 7 + Math.random() * 7;
      if (Math.random() < 0.6) rival.boostT = 1.7; else rival.shieldT = 5;
    }
  }

  return { PLAYER: PLAYER, RIVALS: RIVALS, gridPosition: gridPosition,
           makeRivals: makeRivals, progressOf: progressOf, updateRival: updateRival };
})();
