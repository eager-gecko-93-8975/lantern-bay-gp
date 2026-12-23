// hud.js — race HUD drawn on the same canvas: lap + timer, big position,
// minimap with live dots, item slot, coin count, speedometer, centre
// messages (countdown / GO / FINAL LAP / FINISH), pause and the
// results podium. Bold and sparse so it reads at thumbnail size.
window.LB = window.LB || {};

LB.HUD = (function () {
  var Track = LB.Track, Sprites = LB.Sprites;
  var W = 1280, H = 800;
  var FONT = 'system-ui, sans-serif';

  function panel(ctx, x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(18,10,38,' + (alpha || 0.62) + ')';
    Sprites.rr(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
    Sprites.rr(ctx, x, y, w, h, 16); ctx.stroke();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 900) + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(str, x, y);
  }
  function formatTime(t) {
    if (t == null || !isFinite(t)) return '--:--.-';
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  function ordinal(n) {
    return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  }

  function drawHUD(ctx, state) {
    if (state.mode === 'results') { drawResults(ctx, state); return; }
    // Lap + timers, top-left.
    panel(ctx, 22, 20, 302, 104);
    text(ctx, 'LAP ' + state.lap + '/3', 42, 54, 42, '#ffffff');
    text(ctx, 'TIME ' + formatTime(state.time), 42, 96, 21, '#ffd166', 'left', 700);
    if (state.bestLap != null) {
      text(ctx, 'BEST ' + formatTime(state.bestLap), 178, 96, 20, '#aee9ff', 'left', 700);
    }

    // Position, top-centre, huge.
    var posColor = state.rank === 1 ? '#ffd166' : '#ffffff';
    ctx.save();
    ctx.shadowColor = 'rgba(20,8,40,0.85)'; ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 4;
    text(ctx, ordinal(state.rank), W / 2 - 34, 58, 68, posColor, 'center');
    ctx.restore();
    text(ctx, '/ 8', W / 2 + 58, 72, 30, 'rgba(255,255,255,0.85)', 'left');
    text(ctx, 'L A N T E R N   B A Y   G P', W / 2, 112, 17, 'rgba(255,225,170,0.95)', 'center', 800);

    drawMinimap(ctx, state);
    drawItemSlot(ctx, state);
    drawSpeedometer(ctx, state);

    // Controls hint during the countdown and opening seconds.
    if (state.mode === 'countdown' || state.time < 5) {
      panel(ctx, W / 2 - 330, H - 52, 660, 38, 0.5);
      text(ctx, 'WASD / arrows drive · SHIFT drift · SPACE item · P pause · M mute',
        W / 2, H - 32, 19, '#ffffff', 'center', 700);
    }
    if (LB.Audio.muted) text(ctx, 'MUTED (M)', W - 26, H - 24, 18, '#ffb3c1', 'right', 700);

    drawCentreMessage(ctx, state);
    if (state.mode === 'paused') drawPause(ctx);
  }

  function drawMinimap(ctx, state) {
    var x = W - 238, y = 20, w = 216, h = 152;
    panel(ctx, x, y, w, h, 0.58);
    text(ctx, 'TRACK', x + 16, y + 22, 16, '#ffd166', 'left', 800);
    var pts = Track.minimapPoints;
    var padX = 26, padTop = 40, padBot = 18;
    function mapX(p) { return x + padX + p.x * (w - padX * 2); }
    function mapY(p) { return y + padTop + p.y * (h - padTop - padBot); }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(mapX(p), mapY(p)); else ctx.lineTo(mapX(p), mapY(p)); });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#4b4e6d'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(mapX(p), mapY(p)); else ctx.lineTo(mapX(p), mapY(p)); });
    ctx.closePath(); ctx.stroke();
    // Start/finish tick.
    var start = pts[0];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mapX(start) - 7, mapY(start) - 2, 14, 4);

    function dotFor(z, color, r, ring) {
      var segIdx = Track.findSegment(z).index;
      var best = pts[0], bestD = 1e12;
      pts.forEach(function (p) {
        var d = Math.abs(p.seg - segIdx);
        d = Math.min(d, Track.segments.length - d);
        if (d < bestD) { bestD = d; best = p; }
      });
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(mapX(best), mapY(best), r, 0, Math.PI * 2); ctx.fill();
      if (ring) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke(); }
    }
    state.rivals.forEach(function (rival) { dotFor(rival.z, rival.body, 5, false); });
    dotFor(state.position + Track.playerZ, '#e63946', 7.5, true);
  }

  function drawItemSlot(ctx, state) {
    var x = 24, y = H - 150, s = 104;
    panel(ctx, x, y, s, s, 0.66);
    if (state.item) {
      var def = LB.Items.DEFS[state.item];
      var pulse = 1 + Math.sin(state.time * 6) * 0.05;
      Sprites.drawItemIcon(ctx, state.item, x + s / 2, y + s / 2 - 8, 72 * pulse);
      text(ctx, def.label, x + s / 2, y + s - 16, def.label.length > 10 ? 11.5 : 14.5, def.color, 'center', 900);
      text(ctx, 'SPACE', x + s / 2, y + 15, 13, 'rgba(255,255,255,0.75)', 'center', 700);
    } else {
      text(ctx, '?', x + s / 2, y + s / 2 - 8, 52, 'rgba(255,255,255,0.35)', 'center');
      text(ctx, 'ITEM', x + s / 2, y + s - 16, 14.5, 'rgba(255,255,255,0.55)', 'center', 800);
    }
    // Active-effect badges + coin count beside the slot.
    var bx = x + s + 14;
    if (state.shield) badge(ctx, bx, y + 8, 'shield', 'SHIELD');
    if (state.magnetT > 0) badge(ctx, bx, y + (state.shield ? 52 : 8), 'magnet', 'MAGNET ' + Math.ceil(state.magnetT));
    var coinY = y + s - 22;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(bx + 14, coinY, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b97d10'; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, '★', bx + 14, coinY + 1, 16, '#b97d10', 'center');
    text(ctx, '× ' + state.coins, bx + 36, coinY + 1, 26, '#ffd166', 'left');
  }
  function badge(ctx, x, y, item, label) {
    panel(ctx, x, y, 132, 40, 0.6);
    Sprites.drawItemIcon(ctx, item, x + 22, y + 20, 30);
    text(ctx, label, x + 42, y + 21, 16, '#ffffff', 'left', 800);
  }

  function drawSpeedometer(ctx, state) {
    var cx = W - 118, cy = H - 108, r = 82;
    panel(ctx, cx - r - 14, cy - r - 6, (r + 14) * 2, r + 92, 0.55);
    var frac = Math.min(1.3, state.speed / state.maxSpeed);
    var startA = Math.PI * 0.78, endA = Math.PI * 2.22;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, startA, endA); ctx.stroke();
    var grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    grad.addColorStop(0, '#4cc9f0'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#ff3b30');
    ctx.strokeStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, startA, startA + (endA - startA) * Math.min(1, frac)); ctx.stroke();
    var kmh = Math.round(state.speed / state.maxSpeed * 168);
    text(ctx, String(kmh), cx, cy + 6, 52, state.player.boostT > 0 ? '#ffb703' : '#ffffff', 'center');
    text(ctx, 'km/h', cx, cy + 42, 17, 'rgba(255,255,255,0.8)', 'center', 700);
    if (state.player.boostT > 0) text(ctx, 'BOOST!', cx, cy + 66, 21, '#ff8c42', 'center');
    else if (state.player.drifting) text(ctx, 'DRIFT!', cx, cy + 66, 21, '#aee9ff', 'center');
  }

  function drawCentreMessage(ctx, state) {
    if (state.mode === 'countdown') {
      var n = Math.ceil(state.countdownT);
      var frac = state.countdownT - Math.floor(state.countdownT);
      var scale = 1 + (1 - frac) * 0.25;
      ctx.save();
      ctx.translate(W / 2, H * 0.40); ctx.scale(scale, scale);
      ctx.font = '900 170px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(24,8,44,0.9)';
      ctx.strokeText(String(n), 0, 0);
      ctx.fillStyle = n === 1 ? '#ff8c42' : '#ffffff';
      ctx.fillText(String(n), 0, 0);
      ctx.restore();
      text(ctx, 'GET READY…', W / 2, H * 0.40 + 128, 34, '#ffd166', 'center');
      return;
    }
    if (state.message && state.message.t > 0) {
      var msg = state.message;
      var pop = 1 + Math.max(0, msg.t - (msg.maxT - 0.18)) * 1.6;
      ctx.save();
      ctx.translate(W / 2, H * (msg.y || 0.34)); ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, msg.t / 0.35);
      ctx.font = '900 ' + (msg.size || 84) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(24,8,44,0.9)';
      ctx.strokeText(msg.text, 0, 0);
      ctx.fillStyle = msg.color || '#ffffff';
      ctx.fillText(msg.text, 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  function drawPause(ctx) {
    ctx.fillStyle = 'rgba(16,8,34,0.62)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 240, H / 2 - 130, 480, 260, 0.92);
    text(ctx, 'PAUSED', W / 2, H / 2 - 72, 58, '#ffffff', 'center');
    text(ctx, 'P — resume', W / 2, H / 2 - 6, 26, '#ffd166', 'center', 700);
    text(ctx, 'R — restart race', W / 2, H / 2 + 38, 26, '#ffffff', 'center', 700);
    text(ctx, 'M — mute', W / 2, H / 2 + 82, 26, '#ffffff', 'center', 700);
  }

  function drawResults(ctx, state) {
    ctx.fillStyle = 'rgba(16,8,34,0.55)';
    ctx.fillRect(0, 0, W, H);
    var pw = 640, ph = 640, px = W / 2 - pw / 2, py = 80;
    panel(ctx, px, py, pw, ph, 0.94);
    text(ctx, 'RESULTS', W / 2, py + 52, 48, '#ffd166', 'center');
    text(ctx, 'You finished ' + ordinal(state.finishRank) + '  ·  ' + formatTime(state.finishTime) +
      (state.bestLap != null ? '  ·  best lap ' + formatTime(state.bestLap) : ''),
      W / 2, py + 102, 24, '#ffffff', 'center', 700);

    // Podium: top three blocks with their karts on top.
    var order = state.standings;
    var podiumSlots = [
      { idx: 1, x: W / 2 - 190, h: 92, label: '2' },
      { idx: 0, x: W / 2, h: 132, label: '1' },
      { idx: 2, x: W / 2 + 190, h: 64, label: '3' }
    ];
    var baseY = py + 372;
    podiumSlots.forEach(function (slot) {
      var entry = order[slot.idx];
      if (!entry) return;
      ctx.fillStyle = slot.idx === 0 ? '#c9930a' : slot.idx === 1 ? '#8b93a7' : '#a86a3a';
      Sprites.rr(ctx, slot.x - 78, baseY - slot.h, 156, slot.h, 8); ctx.fill();
      text(ctx, slot.label, slot.x, baseY - slot.h / 2, 54, 'rgba(255,255,255,0.92)', 'center');
      Sprites.drawKart(ctx, slot.x, baseY - slot.h - 6, slot.idx === 0 ? 138 : 118, entry.colors, {
        number: entry.number, flameSeed: state.time
      });
      text(ctx, entry.name, slot.x, baseY - slot.h - (slot.idx === 0 ? 118 : 104), 24,
        entry.isPlayer ? '#ffd166' : '#ffffff', 'center');
    });

    // Full standings, player highlighted.
    var ly = baseY + 32;
    order.forEach(function (entry, i) {
      var rowY = ly + i * 24;
      if (entry.isPlayer) {
        ctx.fillStyle = 'rgba(255,209,102,0.22)';
        Sprites.rr(ctx, px + 90, rowY - 13, pw - 180, 26, 8); ctx.fill();
      }
      ctx.fillStyle = entry.colors.body;
      ctx.beginPath(); ctx.arc(px + 140, rowY, 9, 0, Math.PI * 2); ctx.fill();
      text(ctx, ordinal(i + 1), px + 196, rowY, 21, '#ffffff', 'right', 800);
      text(ctx, entry.name, px + 216, rowY, 21, entry.isPlayer ? '#ffd166' : '#ffffff', 'left', 700);
      text(ctx, entry.note || '', px + pw - 120, rowY, 19, 'rgba(255,255,255,0.75)', 'right', 600);
    });
    text(ctx, 'ENTER — race again', W / 2, py + ph - 24, 26, '#ffd166', 'center');
  }

  return { drawHUD: drawHUD, formatTime: formatTime, ordinal: ordinal };
})();
