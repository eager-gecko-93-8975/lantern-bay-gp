// track.js — circuit geometry: segmented pseudo-3D road, roadside
// scenery placement, item/coin rows, the signed dirt shortcut, and the
// minimap outline. Pure data + lookup helpers; no drawing, no race state.
window.LB = window.LB || {};

LB.Track = (function () {
  var segmentLength = 200;      // world units per road segment
  var rumbleLength = 3;         // segments per red/white kerb stripe
  var roadWidth = 1550;         // half-width of the road in world units
  var cameraHeight = 1220;
  var cameraDepth = 0.72;       // 1 / tan(fieldOfView / 2)
  var drawDistance = 150;       // segments drawn ahead of the camera
  var playerZ = cameraHeight * cameraDepth;

  var segments = [];
  var trackLength = 0;
  var shortcut = { startSeg: 0, endSeg: 0, side: 1 }; // dirt cut, right side
  var minimapPoints = [];

  // Deterministic pseudo-random so scenery is identical every load.
  var seed = 1234567;
  function rand() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function lastY() { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

  function addSegment(curve, y) {
    var n = segments.length;
    segments.push({
      index: n,
      curve: curve,
      shortcut: false,
      fog: 0, clip: 0, looped: false,
      sprites: [],
      p1: { world: { x: 0, y: lastY(), z: n * segmentLength }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y, z: (n + 1) * segmentLength }, camera: {}, screen: {} },
      color: Math.floor(n / rumbleLength) % 2
    });
  }

  // A road section: ease the curve in, hold it, ease it out, while the
  // elevation eases from the current height to startY + y.
  function addRoad(enter, hold, leave, curve, y) {
    var startY = lastY(), endY = startY + y, total = enter + hold + leave, n;
    for (n = 0; n < enter; n++) addSegment(curve * (n / enter), easeInOut(startY, endY, n / total));
    for (n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (n = 0; n < leave; n++) addSegment(curve * (1 - n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
  function addStraight(n) { addRoad(n, n, n, 0, 0); }
  function addHill(n, y) { addRoad(n, n, n, 0, y); }
  function addCurve(n, curve, y) { addRoad(n, n, n, curve, y || 0); }

  function addSprite(segIndex, type, offset, scale) {
    var seg = segments[((segIndex % segments.length) + segments.length) % segments.length];
    seg.sprites.push({ type: type, offset: offset, scale: scale || 1, taken: false, respawnAt: 0 });
  }

  function buildCircuit() {
    segments = []; seed = 1234567;
    addStraight(14);            // start/finish straight (grandstand + gantry)
    addCurve(22, 2, 900);       // gentle right, climbing off the bay
    addStraight(10);
    addCurve(26, -4, -500);     // lighthouse hairpin (left)
    addCurve(18, 3, 300);       // S-curve right
    addCurve(18, -3, 300);      // S-curve left
    addHill(20, 1400);          // crest with the sea below
    addHill(16, -900);
    // Big right-hander with the dirt shortcut cutting its inside.
    var shortcutStart = segments.length + 26;
    addRoad(26, 42, 26, 5, -500);
    shortcut.startSeg = shortcutStart;
    shortcut.endSeg = shortcutStart + 42;
    addCurve(20, -2, -400);     // coastal sweep back left
    addStraight(12);
    addCurve(20, 3, -600);      // final right onto the home straight
    addStraight(16);            // home straight (grid sits here, gantry ahead)
    // Elevation deltas above sum to zero, so the loop joins seamlessly.
    trackLength = segments.length * segmentLength;
    for (var i = shortcut.startSeg; i < shortcut.endSeg; i++) segments[i].shortcut = true;
    decorateRoadside();
    placePickups();
    buildMinimapOutline();
  }

  function decorateRoadside() {
    var i, side;
    for (i = 4; i < segments.length; i += 5) {
      side = (i / 5) % 2 === 0 ? -1 : 1;
      var kind = rand();
      var type = kind < 0.42 ? 'palm' : kind < 0.72 ? 'lantern' : kind < 0.86 ? 'rock' : 'umbrella';
      var offset = side * (1.55 + rand() * 1.1);
      if (segments[i].shortcut && side > 0) offset = 2.9 + rand() * 0.5; // keep the dirt cut clear
      addSprite(i, type, offset, 0.85 + rand() * 0.5);
    }
    // Grandstands flanking the start/finish straight and the home straight.
    for (i = 2; i < 30; i += 7) { addSprite(i, 'grandstand', -3.6, 1); addSprite(i + 3, 'grandstand', 3.6, 1); }
    for (i = segments.length - 26; i < segments.length - 2; i += 7) addSprite(i, 'grandstand', -3.6, 1);
    for (i = 0; i < 24; i += 4) { addSprite(i, 'flag', -1.35, 1); addSprite(i + 2, 'flag', 1.35, 1); }
    addSprite(1, 'gantry', 0, 1);                                   // finish gantry + title banner
    addSprite(shortcut.startSeg - 9, 'sign-shortcut', 1.75, 1);     // "SHORTCUT ->" sign
    addSprite(shortcut.startSeg + 2, 'arch', 1.55, 1);              // lantern arch over the cut
    addSprite(shortcut.endSeg - 4, 'arch', 1.55, 1);
    var hairpin = Math.floor(segments.length * 0.24);
    addSprite(hairpin, 'lighthouse', -3.4, 1.5);
    addSprite(hairpin + 30, 'lighthouse', 3.6, 1.1);
  }

  function placePickups() {
    var rows = [0.010, 0.20, 0.38, 0.55, 0.72, 0.90];
    rows.forEach(function (frac) {
      var base = Math.floor(segments.length * frac);
      [-0.55, 0, 0.55].forEach(function (off) { addSprite(base, 'itembox', off, 1); });
    });
    // Coin lines and arcs on the racing line.
    [0.028, 0.12, 0.31, 0.47, 0.64, 0.82, 0.96].forEach(function (frac, k) {
      var base = Math.floor(segments.length * frac);
      for (var i = 0; i < 6; i++) {
        addSprite(base + i * 2, 'coin', Math.sin(i * 0.9 + k) * 0.55, 1);
      }
    });
    // A tempting coin trail through the shortcut dirt.
    for (var j = 6; j < 36; j += 5) addSprite(shortcut.startSeg + j, 'coin', 1.5, 1);
  }

  // Integrate heading from segment curves to get a closed outline,
  // distributing the closure error so the loop joins exactly.
  function buildMinimapOutline() {
    var heading = 0, x = 0, y = 0, pts = [], i;
    for (i = 0; i < segments.length; i += 3) {
      heading += segments[i].curve * 0.017 * 3;
      x += Math.sin(heading) * 3; y -= Math.cos(heading) * 3;
      pts.push({ x: x, y: y, seg: i });
    }
    var errX = pts[pts.length - 1].x - pts[0].x, errY = pts[pts.length - 1].y - pts[0].y;
    pts.forEach(function (p, k) {
      p.x -= errX * k / (pts.length - 1);
      p.y -= errY * k / (pts.length - 1);
    });
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    pts.forEach(function (p) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    minimapPoints = pts.map(function (p) {
      return { x: (p.x - minX) / (maxX - minX), y: (p.y - minY) / (maxY - minY), seg: p.seg };
    });
  }

  function findSegment(z) {
    return segments[Math.floor(z / segmentLength) % segments.length];
  }
  function increase(start, inc) {
    var result = start + inc;
    while (result >= trackLength) result -= trackLength;
    while (result < 0) result += trackLength;
    return result;
  }
  // Signed shortest distance from a to b along the loop.
  function loopDelta(a, b) {
    var d = b - a;
    if (d > trackLength / 2) d -= trackLength;
    if (d < -trackLength / 2) d += trackLength;
    return d;
  }
  function isShortcutSegment(seg) { return !!seg.shortcut; }
  function resetPickups() {
    segments.forEach(function (seg) {
      seg.sprites.forEach(function (s) { s.taken = false; s.respawnAt = 0; });
    });
  }

  return {
    segmentLength: segmentLength, rumbleLength: rumbleLength, roadWidth: roadWidth,
    cameraHeight: cameraHeight, cameraDepth: cameraDepth, drawDistance: drawDistance,
    playerZ: playerZ, clamp: clamp,
    buildCircuit: buildCircuit, findSegment: findSegment, increase: increase,
    loopDelta: loopDelta, isShortcutSegment: isShortcutSegment, resetPickups: resetPickups,
    get segments() { return segments; },
    get trackLength() { return trackLength; },
    get shortcut() { return shortcut; },
    get minimapPoints() { return minimapPoints; }
  };
})();
