// render-sprites.js — every drawn object that sits on the road:
// detailed rear-view karts, item boxes, coins, palms, lanterns,
// grandstands, the finish gantry, shortcut sign/arch, lighthouse.
// All vector art on Canvas 2D; no images, no fonts beyond system sans.
window.LB = window.LB || {};

LB.Sprites = (function () {
  // World width of each sprite type (road half-width is 1550).
  var WIDTHS = {
    palm: 1050, lantern: 420, rock: 800, umbrella: 760, flag: 380,
    grandstand: 2550, lighthouse: 1500, itembox: 430, coin: 300,
    'sign-shortcut': 1150, arch: 2600, gantry: 4300
  };

  function rr(ctx, x, y, w, h, r) { // rounded rect path
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ---- The kart: big, saturated, readable from behind at any size ----
  // opts: { lean, driftAngle, spinAngle, boost, shield, ink, name, flameSeed }
  function drawKart(ctx, cx, bottomY, w, colors, opts) {
    opts = opts || {};
    var h = w * 0.66;
    ctx.save();
    ctx.translate(cx, bottomY);
    if (opts.spinAngle) ctx.rotate(Math.sin(opts.spinAngle) * 0.5);
    ctx.rotate((opts.lean || 0) * 0.06 + (opts.driftAngle || 0));
    var squash = 1 + Math.sin((opts.flameSeed || 0) * 40) * 0.006;
    ctx.scale(1, squash);

    ellipse(ctx, 0, -h * 0.015, w * 0.52, h * 0.075, 'rgba(20,10,40,0.35)'); // shadow

    // Rear tires: the biggest shapes, they sell speed and scale.
    [-1, 1].forEach(function (s) {
      var tw = w * 0.20, th = h * 0.42, tx = s * w * 0.40 - tw / 2, ty = -th;
      ctx.fillStyle = '#17171f'; rr(ctx, tx, ty, tw, th, tw * 0.32); ctx.fill();
      ctx.fillStyle = '#2b2b38'; rr(ctx, tx + tw * 0.14, ty + th * 0.08, tw * 0.72, th * 0.84, tw * 0.26); ctx.fill();
      ellipse(ctx, s * w * 0.40, -th * 0.5, tw * 0.26, th * 0.24, '#e8e8f0');
      ellipse(ctx, s * w * 0.40, -th * 0.5, tw * 0.13, th * 0.12, colors.body);
      // Front tires peeking out.
      var fw2 = w * 0.13, fh2 = h * 0.30;
      ctx.fillStyle = '#17171f';
      rr(ctx, s * w * 0.34 - fw2 / 2, -fh2 - h * 0.10, fw2, fh2, fw2 * 0.3); ctx.fill();
    });

    // Body shell.
    var bodyGrad = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.08);
    bodyGrad.addColorStop(0, colors.body); bodyGrad.addColorStop(1, shade(colors.body, -38));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.38, -h * 0.10);
    ctx.lineTo(-w * 0.34, -h * 0.46);
    ctx.quadraticCurveTo(-w * 0.30, -h * 0.60, -w * 0.16, -h * 0.62);
    ctx.lineTo(w * 0.16, -h * 0.62);
    ctx.quadraticCurveTo(w * 0.30, -h * 0.60, w * 0.34, -h * 0.46);
    ctx.lineTo(w * 0.38, -h * 0.10);
    ctx.quadraticCurveTo(0, h * 0.01, -w * 0.38, -h * 0.10);
    ctx.closePath(); ctx.fill();
    // Trim stripe + number plate.
    ctx.fillStyle = colors.trim;
    rr(ctx, -w * 0.36, -h * 0.30, w * 0.72, h * 0.075, h * 0.035); ctx.fill();
    ctx.fillStyle = '#ffffff'; rr(ctx, -w * 0.105, -h * 0.52, w * 0.21, h * 0.20, w * 0.03); ctx.fill();
    ctx.fillStyle = '#22223b';
    ctx.font = '900 ' + Math.round(w * 0.135) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (w > 46) ctx.fillText(opts.number || '7', 0, -h * 0.415);
    // Exhaust pipes.
    [-0.20, 0.20].forEach(function (fx) {
      ellipse(ctx, w * fx, -h * 0.16, w * 0.045, h * 0.045, '#9aa0b5');
      ellipse(ctx, w * fx, -h * 0.16, w * 0.026, h * 0.026, '#33334a');
    });

    // Exhaust flames over the rear bodywork.
    if (opts.boost) {
      [-0.20, 0.20].forEach(function (fx) {
        var flick = 0.8 + Math.random() * 0.55;
        var fl = w * 0.34 * flick, fw = w * 0.09;
        var grad = ctx.createLinearGradient(0, -h * 0.16, 0, -h * 0.16 + fl);
        grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.35, '#ffb703');
        grad.addColorStop(0.7, '#fb5607'); grad.addColorStop(1, 'rgba(230,57,70,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * fx - fw, -h * 0.18);
        ctx.quadraticCurveTo(w * fx, -h * 0.18 + fl, w * fx + fw, -h * 0.18);
        ctx.closePath(); ctx.fill();
      });
    }

    // Seat back + driver torso + arms to the wheel.
    ctx.fillStyle = '#22223b'; rr(ctx, -w * 0.19, -h * 0.78, w * 0.38, h * 0.30, w * 0.07); ctx.fill();
    ctx.fillStyle = shade(colors.body, 26);
    rr(ctx, -w * 0.155, -h * 0.86, w * 0.31, h * 0.30, w * 0.09); ctx.fill();
    ctx.strokeStyle = shade(colors.body, 26); ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.14, -h * 0.80);
      ctx.quadraticCurveTo(s * w * 0.26, -h * 0.72, s * w * 0.20, -h * 0.62);
      ctx.stroke();
    });
    // Steering wheel rim.
    ctx.strokeStyle = '#17171f'; ctx.lineWidth = w * 0.035;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.64, w * 0.17, h * 0.085, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

    // Spoiler wing on struts, above the seat.
    ctx.fillStyle = '#22223b';
    rr(ctx, -w * 0.30, -h * 0.97, w * 0.06, h * 0.20, w * 0.02); ctx.fill();
    rr(ctx, w * 0.24, -h * 0.97, w * 0.06, h * 0.20, w * 0.02); ctx.fill();
    var wingGrad = ctx.createLinearGradient(0, -h * 1.06, 0, -h * 0.92);
    wingGrad.addColorStop(0, shade(colors.body, 30)); wingGrad.addColorStop(1, colors.body);
    ctx.fillStyle = wingGrad;
    rr(ctx, -w * 0.39, -h * 1.06, w * 0.78, h * 0.135, w * 0.045); ctx.fill();
    ctx.fillStyle = colors.trim;
    rr(ctx, -w * 0.39, -h * 0.955, w * 0.78, h * 0.035, w * 0.015); ctx.fill();

    // Helmet: glossy dome, stripe, visor hint at the sides.
    var hr = w * 0.138, hy = -h * 0.93;
    var helmGrad = ctx.createRadialGradient(-hr * 0.4, hy - hr * 0.5, hr * 0.2, 0, hy, hr * 1.25);
    helmGrad.addColorStop(0, '#ffffff'); helmGrad.addColorStop(0.25, colors.helmet);
    helmGrad.addColorStop(1, shade(colors.helmet, -42));
    ctx.fillStyle = helmGrad;
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = colors.body;
    ctx.fillRect(-hr * 0.30, hy - hr, hr * 0.60, hr * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-hr * 0.45, hy - hr * 0.45, hr * 0.30, hr * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Ink splat over the whole kart.
    if (opts.ink) {
      ctx.fillStyle = 'rgba(26,10,60,0.88)';
      for (var i = 0; i < 9; i++) {
        var a = i * 2.4, rad = w * (0.10 + (i % 3) * 0.09);
        ellipse(ctx, Math.cos(a) * rad, -h * 0.55 + Math.sin(a) * rad * 0.8,
          w * (0.07 + (i % 4) * 0.025), w * 0.06, 'rgba(26,10,60,0.88)');
      }
    }
    // Bubble shield.
    if (opts.shield) {
      var sg = ctx.createRadialGradient(-w * 0.18, -h * 0.85, w * 0.1, 0, -h * 0.55, w * 0.62);
      sg.addColorStop(0, 'rgba(180,240,255,0.10)');
      sg.addColorStop(0.8, 'rgba(76,201,240,0.16)');
      sg.addColorStop(1, 'rgba(76,201,240,0.55)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(0, -h * 0.55, w * 0.58, h * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,230,255,0.8)'; ctx.lineWidth = Math.max(1.5, w * 0.008);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.5, w * 0.012);
      ctx.beginPath(); ctx.ellipse(0, -h * 0.55, w * 0.50, h * 0.54, 0, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
    }
    ctx.restore();

    // Name tag (rivals only, small pill above the spoiler).
    if (opts.name && w > 54) {
      ctx.save();
      ctx.font = '700 ' + Math.max(11, Math.round(w * 0.085)) + 'px system-ui, sans-serif';
      var tw3 = ctx.measureText(opts.name).width + 14;
      var ty3 = bottomY - h * 1.16 - 12;
      ctx.fillStyle = 'rgba(18,10,38,0.72)';
      rr(ctx, cx - tw3 / 2, ty3 - 11, tw3, 22, 11); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.name, cx, ty3 + 1);
      ctx.restore();
    }
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
    var b = Math.max(0, Math.min(255, (n & 0xff) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // ---- Roadside + pickup sprites. (x, y) = ground point, w = width px ----
  function drawSprite(ctx, type, x, y, w, time) {
    switch (type) {
      case 'palm': drawPalm(ctx, x, y, w); break;
      case 'lantern': drawLanternPost(ctx, x, y, w); break;
      case 'rock': drawRock(ctx, x, y, w); break;
      case 'umbrella': drawUmbrella(ctx, x, y, w); break;
      case 'flag': drawFlag(ctx, x, y, w, time); break;
      case 'grandstand': drawGrandstand(ctx, x, y, w); break;
      case 'lighthouse': drawLighthouse(ctx, x, y, w, time); break;
      case 'itembox': drawItemBox(ctx, x, y, w, time); break;
      case 'coin': drawCoin(ctx, x, y, w, time); break;
      case 'sign-shortcut': drawShortcutSign(ctx, x, y, w); break;
      case 'arch': drawLanternArch(ctx, x, y, w, time); break;
      case 'gantry': drawGantry(ctx, x, y, w, time); break;
    }
  }

  function drawPalm(ctx, x, y, w) {
    var h = w * 1.25;
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = Math.max(2, w * 0.055); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.10, y - h * 0.55, x + w * 0.24, y - h * 0.92); ctx.stroke();
    var tx = x + w * 0.24, ty = y - h * 0.92;
    ctx.strokeStyle = '#1e9e57'; ctx.lineWidth = Math.max(2, w * 0.045);
    for (var i = 0; i < 7; i++) {
      var a = Math.PI * (0.08 + i * 0.14);
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * w * 0.34, ty - Math.sin(a) * w * 0.30 - w * 0.08,
        tx + Math.cos(a) * w * 0.52, ty - Math.sin(a) * w * 0.30 + w * 0.16);
      ctx.stroke();
    }
    ellipse(ctx, tx - w * 0.05, ty + w * 0.05, w * 0.055, w * 0.055, '#8a5a2b');
    ellipse(ctx, tx + w * 0.06, ty + w * 0.07, w * 0.05, w * 0.05, '#8a5a2b');
  }

  function drawLanternPost(ctx, x, y, w) {
    var h = w * 2.5;
    ctx.strokeStyle = '#3d2b52'; ctx.lineWidth = Math.max(2, w * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    var glow = ctx.createRadialGradient(x, y - h, 2, x, y - h, w * 0.85);
    glow.addColorStop(0, 'rgba(255,190,80,0.85)'); glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - h, w * 0.85, 0, Math.PI * 2); ctx.fill();
    ellipse(ctx, x, y - h, w * 0.30, w * 0.38, '#ffcf6e');
    ctx.strokeStyle = '#d97b29'; ctx.lineWidth = Math.max(1, w * 0.035);
    [-0.18, 0, 0.18].forEach(function (o) {
      ctx.beginPath(); ctx.ellipse(x + w * o, y - h, w * 0.10, w * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.fillStyle = '#8a3b12'; rr(ctx, x - w * 0.16, y - h - w * 0.46, w * 0.32, w * 0.10, w * 0.04); ctx.fill();
  }

  function drawRock(ctx, x, y, w) {
    ctx.fillStyle = '#6d6a8a';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y); ctx.lineTo(x - w * 0.30, y - w * 0.42);
    ctx.lineTo(x + w * 0.05, y - w * 0.58); ctx.lineTo(x + w * 0.38, y - w * 0.34);
    ctx.lineTo(x + w * 0.5, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8b88a8';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.30, y - w * 0.42); ctx.lineTo(x + w * 0.05, y - w * 0.58);
    ctx.lineTo(x + w * 0.10, y - w * 0.20); ctx.lineTo(x - w * 0.12, y - w * 0.14);
    ctx.closePath(); ctx.fill();
  }

  function drawUmbrella(ctx, x, y, w) {
    var h = w * 1.05;
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = Math.max(2, w * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * 0.08, y - h); ctx.stroke();
    var cols = ['#ff5d8f', '#ffffff', '#ff5d8f', '#ffffff', '#ff5d8f', '#ffffff'];
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.moveTo(x + w * 0.08, y - h);
      var a1 = Math.PI + i * Math.PI / 6, a2 = Math.PI + (i + 1) * Math.PI / 6;
      ctx.lineTo(x + w * 0.08 + Math.cos(a1) * w * 0.55, y - h - Math.sin(a1) * w * 0.30);
      ctx.lineTo(x + w * 0.08 + Math.cos(a2) * w * 0.55, y - h - Math.sin(a2) * w * 0.30);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawFlag(ctx, x, y, w, time) {
    var h = w * 2.6;
    ctx.strokeStyle = '#e8e8f0'; ctx.lineWidth = Math.max(1.5, w * 0.045);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    var wave = Math.sin(time * 6 + x * 0.05) * w * 0.06;
    var cols = ['#e63946', '#ffd166', '#4361ee', '#2a9d3f'];
    ctx.fillStyle = cols[Math.abs(Math.round(x)) % 4];
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.quadraticCurveTo(x + w * 0.45, y - h + wave, x + w * 0.85, y - h + w * 0.16 + wave);
    ctx.quadraticCurveTo(x + w * 0.45, y - h + w * 0.30 + wave, x, y - h + w * 0.38);
    ctx.closePath(); ctx.fill();
  }

  function drawGrandstand(ctx, x, y, w) {
    var h = w * 0.46;
    ctx.fillStyle = '#4a3a6b'; rr(ctx, x - w / 2, y - h, w, h, w * 0.02); ctx.fill();
    // Crowd: deterministic confetti of heads.
    var cols = ['#ffd166', '#ff5d8f', '#4cc9f0', '#ffffff', '#fb5607', '#2a9d3f'];
    for (var row = 0; row < 5; row++) {
      for (var i = 0; i < 26; i++) {
        var cx = x - w / 2 + (i + 0.5) * w / 26 + ((row * 37 + i * 13) % 7 - 3);
        var cy = y - h * 0.78 + row * h * 0.15;
        ellipse(ctx, cx, cy, w * 0.011, w * 0.011, cols[(row * 7 + i * 3) % cols.length]);
      }
    }
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.56, y - h); ctx.lineTo(x, y - h * 1.22); ctx.lineTo(x + w * 0.56, y - h);
    ctx.lineTo(x + w * 0.48, y - h * 0.94); ctx.lineTo(x - w * 0.48, y - h * 0.94);
    ctx.closePath(); ctx.fill();
    if (w > 220) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 ' + Math.round(w * 0.052) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LANTERN BAY', x, y - h * 0.10);
    }
  }

  function drawLighthouse(ctx, x, y, w, time) {
    var h = w * 1.7;
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
      var y1 = y - h * i / 5, y2 = y - h * (i + 1) / 5;
      var w1 = w * (0.30 - i * 0.022), w2 = w * (0.30 - (i + 1) * 0.022);
      ctx.beginPath();
      ctx.moveTo(x - w1, y1); ctx.lineTo(x + w1, y1); ctx.lineTo(x + w2, y2); ctx.lineTo(x - w2, y2);
      ctx.closePath(); ctx.fill();
    }
    ellipse(ctx, x, y - h * 1.04, w * 0.13, w * 0.13, '#ffd166');
    ctx.fillStyle = '#22223b';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.20, y - h * 1.10); ctx.lineTo(x, y - h * 1.30); ctx.lineTo(x + w * 0.20, y - h * 1.10);
    ctx.closePath(); ctx.fill();
    var beam = 0.25 + 0.2 * Math.sin(time * 1.4);
    ctx.fillStyle = 'rgba(255,220,120,' + beam.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(x, y - h * 1.04);
    ctx.lineTo(x + w * 1.5, y - h * 1.28); ctx.lineTo(x + w * 1.5, y - h * 0.82);
    ctx.closePath(); ctx.fill();
  }

  function drawItemBox(ctx, x, y, w, time) {
    var bob = Math.sin(time * 3.2 + x * 0.02) * w * 0.10;
    var cy = y - w * 0.85 + bob, s = w * 0.52;
    var glow = ctx.createRadialGradient(x, cy, 2, x, cy, w * 0.95);
    glow.addColorStop(0, 'rgba(255,220,90,0.75)'); glow.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, cy, w * 0.95, 0, Math.PI * 2); ctx.fill();
    ellipse(ctx, x, y - w * 0.04, w * 0.34, w * 0.09, 'rgba(20,10,40,0.30)');
    // Isometric crate, slowly rocking.
    var rock = Math.sin(time * 2.4 + x * 0.02) * 0.10;
    ctx.save(); ctx.translate(x, cy); ctx.rotate(rock);
    ctx.fillStyle = '#ff9f1c'; rr(ctx, -s / 2, -s / 2, s, s, s * 0.16); ctx.fill();
    ctx.fillStyle = '#ffb703'; rr(ctx, -s / 2, -s / 2, s, s * 0.42, s * 0.16); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, s * 0.07);
    rr(ctx, -s / 2, -s / 2, s, s, s * 0.16); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + Math.round(s * 0.72) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, s * 0.04);
    ctx.restore();
  }

  function drawCoin(ctx, x, y, w, time) {
    var spin = Math.abs(Math.cos(time * 4 + x * 0.03)) * 0.75 + 0.25;
    var cy = y - w * 0.62 + Math.sin(time * 3 + x * 0.02) * w * 0.06;
    ellipse(ctx, x, y - w * 0.03, w * 0.26, w * 0.07, 'rgba(20,10,40,0.25)');
    var grad = ctx.createRadialGradient(x - w * 0.1, cy - w * 0.12, 2, x, cy, w * 0.34);
    grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#e09f1f');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(x, cy, w * 0.30 * spin, w * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b97d10'; ctx.lineWidth = Math.max(1.5, w * 0.035); ctx.stroke();
    if (spin > 0.55 && w > 26) {
      ctx.fillStyle = '#b97d10';
      ctx.font = '900 ' + Math.round(w * 0.36) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★', x, cy + 1);
    }
  }

  function drawShortcutSign(ctx, x, y, w) {
    var h = w * 0.95;
    ctx.fillStyle = '#5a3d1e';
    rr(ctx, x - w * 0.045, y - h, w * 0.09, h, w * 0.02); ctx.fill();
    ctx.fillStyle = '#ffd166';
    rr(ctx, x - w * 0.52, y - h - w * 0.34, w * 1.04, w * 0.40, w * 0.07); ctx.fill();
    ctx.strokeStyle = '#8a3b12'; ctx.lineWidth = Math.max(2, w * 0.035);
    rr(ctx, x - w * 0.52, y - h - w * 0.34, w * 1.04, w * 0.40, w * 0.07); ctx.stroke();
    ctx.fillStyle = '#5a2408';
    ctx.font = '900 ' + Math.round(w * 0.205) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SHORTCUT →', x, y - h - w * 0.135);
  }

  function drawLanternArch(ctx, x, y, w, time) {
    // x is the centre of the dirt cut; posts straddle it.
    var postH = w * 0.62, half = w * 0.42;
    [-half, half].forEach(function (o) {
      ctx.strokeStyle = '#6b2d12'; ctx.lineWidth = Math.max(3, w * 0.035); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + o, y); ctx.lineTo(x + o, y - postH); ctx.stroke();
    });
    ctx.strokeStyle = '#6b2d12'; ctx.lineWidth = Math.max(3, w * 0.030);
    ctx.beginPath();
    ctx.moveTo(x - half, y - postH);
    ctx.quadraticCurveTo(x, y - postH - w * 0.20, x + half, y - postH);
    ctx.stroke();
    for (var i = 0; i < 5; i++) {
      var t = i / 4, lx = x - half + t * half * 2;
      var ly = y - postH - Math.sin(t * Math.PI) * w * 0.10 + w * 0.055;
      var sway = Math.sin(time * 2 + i * 1.3) * w * 0.008;
      var glow = ctx.createRadialGradient(lx + sway, ly, 1, lx + sway, ly, w * 0.11);
      glow.addColorStop(0, 'rgba(255,190,80,0.9)'); glow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx + sway, ly, w * 0.11, 0, Math.PI * 2); ctx.fill();
      ellipse(ctx, lx + sway, ly, w * 0.038, w * 0.05, i % 2 ? '#ff8fa3' : '#ffcf6e');
    }
  }

  function drawGantry(ctx, x, y, w, time) {
    // Spans the road: posts at the kerbs, checkered beam, title banner.
    var postH = w * 0.34, half = w * 0.40;
    [-half, half].forEach(function (o) {
      ctx.fillStyle = '#2b2b4a';
      rr(ctx, x + o - w * 0.022, y - postH, w * 0.044, postH, w * 0.012); ctx.fill();
      ctx.fillStyle = '#ffd166';
      rr(ctx, x + o - w * 0.022, y - postH, w * 0.044, w * 0.03, w * 0.012); ctx.fill();
    });
    var beamY = y - postH, beamH = w * 0.115;
    // Banner panel.
    var grad = ctx.createLinearGradient(0, beamY - beamH, 0, beamY);
    grad.addColorStop(0, '#3a1c71'); grad.addColorStop(1, '#711c4d');
    ctx.fillStyle = grad;
    rr(ctx, x - half - w * 0.045, beamY - beamH, (half + w * 0.045) * 2, beamH, w * 0.02); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(2, w * 0.008);
    rr(ctx, x - half - w * 0.045, beamY - beamH, (half + w * 0.045) * 2, beamH, w * 0.02); ctx.stroke();
    // Checkered strip along the beam bottom.
    var sq = beamH * 0.30, bx = x - half - w * 0.045, bw = (half + w * 0.045) * 2;
    for (var i = 0; i < Math.floor(bw / sq); i++) {
      ctx.fillStyle = (i % 2) ? '#17171f' : '#ffffff';
      ctx.fillRect(bx + i * sq, beamY - sq, sq, sq);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + Math.round(beamH * 0.52) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255,150,40,0.9)'; ctx.shadowBlur = w * 0.012;
    ctx.fillText('LANTERN BAY GP', x, beamY - beamH * 0.62);
    ctx.shadowBlur = 0;
    // Pennant flags along the top.
    var cols = ['#e63946', '#ffd166', '#4cc9f0', '#2a9d3f', '#ff5d8f'];
    for (var f = 0; f < 9; f++) {
      var fx = x - half + f * (half * 2 / 8);
      var wave = Math.sin(time * 5 + f * 1.1) * w * 0.008;
      ctx.fillStyle = cols[f % cols.length];
      ctx.beginPath();
      ctx.moveTo(fx, beamY - beamH);
      ctx.lineTo(fx + w * 0.045, beamY - beamH - w * 0.028 + wave);
      ctx.lineTo(fx, beamY - beamH - w * 0.052);
      ctx.closePath(); ctx.fill();
    }
  }

  // Item icons for the HUD slot (also reused on the results screen).
  function drawItemIcon(ctx, item, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy);
    if (item === 'chili') {
      ctx.rotate(-0.5);
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.42);
      ctx.quadraticCurveTo(s * 0.42, -s * 0.30, s * 0.34, s * 0.22);
      ctx.quadraticCurveTo(s * 0.26, s * 0.52, -s * 0.16, s * 0.46);
      ctx.quadraticCurveTo(s * 0.10, s * 0.10, -s * 0.28, -s * 0.18);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.38, -s * 0.1, -s * 0.42);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(s * 0.16, -s * 0.08, s * 0.07, s * 0.20, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a9d3f'; ctx.lineWidth = s * 0.10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.40);
      ctx.quadraticCurveTo(-s * 0.30, -s * 0.58, -s * 0.08, -s * 0.62); ctx.stroke();
    } else if (item === 'shield') {
      var g = ctx.createRadialGradient(-s * 0.15, -s * 0.2, s * 0.08, 0, 0, s * 0.52);
      g.addColorStop(0, 'rgba(200,245,255,0.25)'); g.addColorStop(1, 'rgba(76,201,240,0.75)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#aee9ff'; ctx.lineWidth = s * 0.05; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = s * 0.07;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.36, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
      ellipse(ctx, s * 0.18, s * 0.22, s * 0.07, s * 0.07, 'rgba(255,255,255,0.8)');
    } else if (item === 'ink') {
      ctx.fillStyle = '#5a2ac0';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.08, s * 0.34, s * 0.40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a2ac0'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
      [-0.24, -0.08, 0.08, 0.24].forEach(function (o, i) {
        ctx.beginPath(); ctx.moveTo(s * o, s * 0.24);
        ctx.quadraticCurveTo(s * o * 1.5, s * 0.44, s * o + (i % 2 ? s * 0.08 : -s * 0.08), s * 0.54);
        ctx.stroke();
      });
      ellipse(ctx, -s * 0.13, -s * 0.16, s * 0.075, s * 0.10, '#ffffff');
      ellipse(ctx, s * 0.13, -s * 0.16, s * 0.075, s * 0.10, '#ffffff');
      ellipse(ctx, -s * 0.13, -s * 0.14, s * 0.04, s * 0.055, '#17171f');
      ellipse(ctx, s * 0.13, -s * 0.14, s * 0.04, s * 0.055, '#17171f');
    } else if (item === 'magnet') {
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = s * 0.30; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.30, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-s * 0.45, -s * 0.02, s * 0.30, s * 0.34);
      ctx.fillRect(s * 0.15, -s * 0.02, s * 0.30, s * 0.34);
      ctx.fillStyle = '#e8e8f0';
      ctx.fillRect(-s * 0.45, s * 0.20, s * 0.30, s * 0.16);
      ctx.fillRect(s * 0.15, s * 0.20, s * 0.30, s * 0.16);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
      [-0.30, 0, 0.30].forEach(function (o) {
        ctx.beginPath(); ctx.moveTo(s * o, s * 0.46); ctx.lineTo(s * o, s * 0.58); ctx.stroke();
      });
    }
    ctx.restore();
  }

  return { WIDTHS: WIDTHS, drawKart: drawKart, drawSprite: drawSprite,
           drawItemIcon: drawItemIcon, rr: rr, ellipse: ellipse, shade: shade };
})();
