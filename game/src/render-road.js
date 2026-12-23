// render-road.js — the pseudo-3D scene: sunset sky/sea/cliffs backdrop,
// segmented road projection with curves, hills, kerbs and the dirt
// shortcut strip, then sprites + rival karts back-to-front, the player's
// big foreground kart, and screen-space particles / speed lines.
window.LB = window.LB || {};

LB.Render = (function () {
  var Track = LB.Track, Sprites = LB.Sprites;
  var W = 1280, H = 800;

  var PALETTE = [
    { road: '#4b4e6d', ground: '#1f9d72', rumble: '#e63946', lane: '#f8f4e3' },
    { road: '#43465f', ground: '#189164', rumble: '#f8f4e3', lane: null }
  ];

  function project(p, cameraX, cameraY, cameraZ) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = Track.cameraDepth / p.camera.z;
    p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * Track.roadWidth * W / 2);
  }

  function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  // ---- Backdrop: gradient sky, sun, sea, cliffs, drifting clouds ----
  function drawBackdrop(ctx, state) {
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.58);
    sky.addColorStop(0, '#2a1650');
    sky.addColorStop(0.38, '#711c4d');
    sky.addColorStop(0.66, '#c73e5a');
    sky.addColorStop(0.88, '#fb8b4c');
    sky.addColorStop(1, '#ffd166');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var horizon = H * 0.545;
    // Sun with glow, low over the sea.
    var sunX = W * 0.74 - (state.skyOffset % 2400) * 0.12;
    var sunY = horizon - 118;
    var glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 340);
    glow.addColorStop(0, 'rgba(255,225,150,0.95)');
    glow.addColorStop(0.25, 'rgba(255,170,80,0.55)');
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 340, sunY - 340, 680, 680);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();

    // Cloud bands (two parallax layers, wrapping).
    drawCloudLayer(ctx, state.skyOffset * 0.35, 66, 'rgba(255,150,150,0.35)', 1);
    drawCloudLayer(ctx, state.skyOffset * 0.7, 150, 'rgba(255,190,140,0.45)', 0.7);

    // Birds.
    ctx.strokeStyle = 'rgba(40,16,60,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (var b = 0; b < 5; b++) {
      var bx = ((b * 263 - state.skyOffset * 0.5) % (W + 120) + W + 120) % (W + 120) - 60;
      var by = 92 + b * 26 + Math.sin(state.time * 2 + b * 2) * 4;
      var flap = Math.sin(state.time * 7 + b * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }

    // Sea band with sun glitter.
    var sea = ctx.createLinearGradient(0, horizon - 66, 0, horizon + 26);
    sea.addColorStop(0, '#e86a92'); sea.addColorStop(0.5, '#7a4a9e'); sea.addColorStop(1, '#3a2a7a');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon - 66, W, 92);
    ctx.fillStyle = 'rgba(255,220,150,0.75)';
    for (var s = 0; s < 42; s++) {
      var sx = sunX + Math.sin(s * 12.9898) * (26 + s * 3.4);
      var sy = horizon - 58 + (s * 37) % 76;
      var sw = 12 + (s * 53) % 44;
      ctx.globalAlpha = 0.25 + ((s * 29) % 10) / 16;
      ctx.fillRect(sx - sw / 2, sy, sw, 2.4);
    }
    ctx.globalAlpha = 1;

    // Cliff silhouettes, near layer darker.
    drawCliffs(ctx, state.hillOffset * 0.55, horizon + 8, '#5a2a63', 92, 0.7);
    drawCliffs(ctx, state.hillOffset, horizon + 22, '#3d1c50', 128, 1);

    // Ground base (segment bands paint over this).
    var ground = ctx.createLinearGradient(0, horizon, 0, H);
    ground.addColorStop(0, '#27b37e'); ground.addColorStop(1, '#0f7a52');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon + 18, W, H - horizon);
  }

  function drawCloudLayer(ctx, offset, baseY, color, scale) {
    ctx.fillStyle = color;
    for (var i = 0; i < 7; i++) {
      var x = ((i * 340 - offset) % 2380 + 2380) % 2380 - 320;
      var y = baseY + (i % 3) * 34;
      var w = (190 + (i % 4) * 60) * scale;
      ctx.beginPath();
      ctx.ellipse(x, y, w / 2, 15 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(x + w * 0.28, y - 10 * scale, w / 3, 13 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(x - w * 0.30, y - 6 * scale, w / 3.4, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCliffs(ctx, offset, baseY, color, amp, scale) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (var x = 0; x <= W; x += 32) {
      var t = (x + offset) * 0.0016 * scale;
      var y = baseY - amp * (0.35 + 0.4 * Math.abs(Math.sin(t * 2.1)) + 0.25 * Math.sin(t * 5.3));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, baseY);
    ctx.closePath(); ctx.fill();
  }

  // ---- One road band ----
  function drawSegment(ctx, seg) {
    var p1 = seg.p1.screen, p2 = seg.p2.screen;
    var pal = PALETTE[seg.color];
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);

    // Dirt shortcut strip on the inside of the big right-hander.
    if (seg.shortcut) {
      var dirt = seg.color ? '#b07a45' : '#c08a52';
      polygon(ctx,
        p1.x + p1.w * 1.06, p1.y, p1.x + p1.w * 2.02, p1.y,
        p2.x + p2.w * 2.02, p2.y, p2.x + p2.w * 1.06, p2.y, dirt);
      polygon(ctx, // worn darker racing groove in the dirt
        p1.x + p1.w * 1.34, p1.y, p1.x + p1.w * 1.74, p1.y,
        p2.x + p2.w * 1.74, p2.y, p2.x + p2.w * 1.34, p2.y, 'rgba(90,55,25,0.35)');
    }

    var r1 = p1.w * 0.14, r2 = p2.w * 0.14;
    polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, pal.rumble);
    polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, pal.rumble);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, pal.road);

    if (seg.index < 2) { // checkered start/finish line
      var squares = 12;
      for (var i = 0; i < squares; i++) {
        var fx1 = -1 + 2 * i / squares, fx2 = -1 + 2 * (i + 1) / squares;
        polygon(ctx,
          p1.x + p1.w * fx1, p1.y, p1.x + p1.w * fx2, p1.y,
          p2.x + p2.w * fx2, p2.y, p2.x + p2.w * fx1, p2.y,
          (i + seg.index) % 2 ? '#17171f' : '#ffffff');
      }
    } else if (pal.lane) {
      [-1 / 3, 1 / 3].forEach(function (laneX) {
        var lw1 = p1.w * 0.018, lw2 = p2.w * 0.018;
        polygon(ctx,
          p1.x + p1.w * laneX - lw1, p1.y, p1.x + p1.w * laneX + lw1, p1.y,
          p2.x + p2.w * laneX + lw2, p2.y, p2.x + p2.w * laneX - lw2, p2.y, pal.lane);
      });
    }

    if (seg.fog > 0.01) { // sunset haze swallowing the distance
      ctx.fillStyle = 'rgba(251,139,76,' + (seg.fog * 0.62).toFixed(3) + ')';
      ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    }
  }

  function expFog(distance, density) {
    var d = distance * density;
    return 1 - 1 / Math.pow(Math.E, d * d);
  }

  // ---- Whole scene ----
  function drawScene(ctx, state) {
    drawBackdrop(ctx, state);

    var segments = Track.segments;
    var baseSegment = Track.findSegment(state.position);
    var basePercent = (state.position % Track.segmentLength) / Track.segmentLength;
    var playerSegment = Track.findSegment(state.position + Track.playerZ);
    var playerPercent = ((state.position + Track.playerZ) % Track.segmentLength) / Track.segmentLength;
    var playerY = playerSegment.p1.world.y +
      (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
    var cameraY = Track.cameraHeight + playerY + (state.cameraShake || 0);

    var maxY = H;
    var x = 0, dx = -(baseSegment.curve * basePercent);
    var drawn = [];
    for (var n = 0; n < Track.drawDistance; n++) {
      var seg = segments[(baseSegment.index + n) % segments.length];
      seg.looped = seg.index < baseSegment.index;
      seg.fog = expFog(n / Track.drawDistance, 4.2);
      seg.clip = maxY;
      var camZ = state.position - (seg.looped ? Track.trackLength : 0);
      project(seg.p1, state.playerX * Track.roadWidth - x, cameraY, camZ);
      project(seg.p2, state.playerX * Track.roadWidth - x - dx, cameraY, camZ);
      x += dx; dx += seg.curve;
      if (seg.p1.camera.z <= Track.cameraDepth ||
          seg.p2.screen.y >= seg.p1.screen.y ||
          seg.p2.screen.y >= maxY) continue;
      drawSegment(ctx, seg);
      drawn.push(seg);
      maxY = seg.p1.screen.y;
    }

    // Index rival karts + ink shots by segment for back-to-front drawing.
    var kartsBySegment = {};
    state.rivals.forEach(function (rival) {
      var idx = Track.findSegment(rival.z).index;
      (kartsBySegment[idx] = kartsBySegment[idx] || []).push(rival);
    });
    var inkBySegment = {};
    state.inkShots.forEach(function (shot) {
      var idx = Track.findSegment(shot.z).index;
      (inkBySegment[idx] = inkBySegment[idx] || []).push(shot);
    });

    for (var m = drawn.length - 1; m >= 0; m--) {
      var segment = drawn[m];
      drawSegmentSprites(ctx, state, segment);
      (inkBySegment[segment.index] || []).forEach(function (shot) {
        drawWorldObject(ctx, segment, shot.z, shot.offset, 360, function (sx, sy, w) {
          Sprites.ellipse(ctx, sx, sy - w * 0.5, w * 0.5, w * 0.42, '#2a0a5e');
          Sprites.ellipse(ctx, sx - w * 0.16, sy - w * 0.62, w * 0.11, w * 0.09, 'rgba(255,255,255,0.85)');
        });
      });
      (kartsBySegment[segment.index] || []).forEach(function (rival) {
        drawWorldObject(ctx, segment, rival.z, rival.offset, 640, function (sx, sy, w) {
          Sprites.drawKart(ctx, sx, sy, w, rival, {
            lean: rival.steerLean,
            boost: rival.boostT > 0,
            shield: rival.shieldT > 0,
            ink: rival.inkT > 0,
            spinAngle: rival.spinT > 0 ? state.time * 11 : 0,
            name: rival.name,
            number: String(state.rivals.indexOf(rival) + 2),
            flameSeed: state.time
          });
        });
      });
    }

    drawPlayerKart(ctx, state);
    drawParticles(ctx, state);
    if (state.player.boostT > 0 || state.player.miniBoostT > 0) drawSpeedLines(ctx, state);
    if (state.magnetT > 0) drawMagnetRing(ctx, state);
  }

  function drawSegmentSprites(ctx, state, segment) {
    segment.sprites.forEach(function (sprite) {
      if (sprite.taken) return;
      var scale = segment.p1.screen.scale;
      var destX = segment.p1.screen.x + scale * sprite.offset * Track.roadWidth * W / 2;
      var destY = segment.p1.screen.y;
      var destW = Sprites.WIDTHS[sprite.type] * scale * W / 2 * sprite.scale;
      if (destW < 3 || destX < -destW * 1.6 || destX > W + destW * 1.6) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, segment.clip); ctx.clip();
      Sprites.drawSprite(ctx, sprite.type, destX, destY, destW, state.time);
      ctx.restore();
    });
  }

  // Project an object that lives at world (z, offset) inside a segment.
  function drawWorldObject(ctx, segment, z, offset, worldWidth, draw) {
    var percent = ((z % Track.segmentLength) + Track.segmentLength) % Track.segmentLength / Track.segmentLength;
    var scale = segment.p1.screen.scale +
      (segment.p2.screen.scale - segment.p1.screen.scale) * percent;
    var sx = segment.p1.screen.x + (segment.p2.screen.x - segment.p1.screen.x) * percent +
      scale * offset * Track.roadWidth * W / 2;
    var sy = segment.p1.screen.y + (segment.p2.screen.y - segment.p1.screen.y) * percent;
    var w = worldWidth * scale * W / 2;
    if (w < 4) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, segment.clip); ctx.clip();
    draw(sx, sy, w);
    ctx.restore();
  }

  function drawPlayerKart(ctx, state) {
    var p = state.player;
    var bounce = Math.sin(state.time * 26) * (state.speed / state.maxSpeed) * 2.2;
    var shake = state.offRoad && state.speed > 800 ? (Math.random() - 0.5) * 7 : 0;
    var kartW = 348;
    var cx = W / 2 + p.lean * 26;
    var bottomY = H - 30 + bounce + shake;
    Sprites.drawKart(ctx, cx, bottomY, kartW, LB.Karts.PLAYER, {
      lean: p.lean,
      driftAngle: p.drifting ? -p.driftDir * 0.30 : 0,
      spinAngle: p.spinT > 0 ? state.time * 11 : 0,
      boost: p.boostT > 0 || p.miniBoostT > 0,
      shield: state.shield,
      ink: p.inkT > 0,
      number: '1',
      flameSeed: state.time
    });
    state.playerScreen = { x: cx, y: bottomY - kartW * 0.36 };
  }

  function drawParticles(ctx, state) {
    state.particles.forEach(function (pt) {
      var alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.kind === 'smoke') {
        ctx.fillStyle = 'rgba(240,238,248,' + (alpha * 0.42).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (1.6 - alpha * 0.6), 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'dust') {
        ctx.fillStyle = 'rgba(196,138,82,' + (alpha * 0.6).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'sparkle') {
        ctx.fillStyle = 'rgba(255,209,102,' + alpha.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'confetti') {
        ctx.save();
        ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.globalAlpha = Math.min(1, alpha * 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    });
  }

  function drawSpeedLines(ctx, state) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineCap = 'round';
    for (var i = 0; i < 26; i++) {
      var a = (i / 26) * Math.PI * 2 + (state.time * 3 + i) % 0.4;
      var r1 = 300 + ((i * 137 + Math.floor(state.time * 900)) % 260);
      var r2 = r1 + 70 + (i % 5) * 22;
      var cx = W / 2, cy = H * 0.52;
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMagnetRing(ctx, state) {
    var c = state.playerScreen || { x: W / 2, y: H - 140 };
    ctx.save();
    ctx.strokeStyle = 'rgba(255,183,3,0.75)';
    ctx.lineWidth = 4;
    for (var i = 0; i < 3; i++) {
      var r = 120 + ((state.time * 160 + i * 70) % 210);
      ctx.globalAlpha = 0.75 * (1 - (r - 120) / 210);
      ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  return { W: W, H: H, drawScene: drawScene, project: project };
})();
