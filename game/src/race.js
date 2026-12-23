// race.js — race state machine and driving model: countdown start,
// 3 laps, positions, drift + mini-boost, off-road slowdown, the dirt
// shortcut (faster, bumpy, less curve drag), rival collisions (spin
// once), item/coin pickups, finish + results, pause/restart.
window.LB = window.LB || {};

LB.Race = (function () {
  var Track = LB.Track, Karts = LB.Karts, Items = LB.Items;
  var MAX_SPEED = 12000;
  var TOTAL_LAPS = 3;

  var state = null;

  function newPlayer() {
    return {
      lean: 0, drifting: false, driftDir: 0, driftCharge: 0,
      boostT: 0, miniBoostT: 0, spinT: 0, inkT: 0, invulnT: 0
    };
  }

  function resetRace() {
    Track.resetPickups();
    var grid = Karts.gridPosition(0);
    state = {
      mode: 'countdown',           // countdown | racing | paused | finished | results
      countdownT: 3.0, lastBeep: 4,
      position: grid.z - Track.playerZ, // camera z; kart sits at position+playerZ
      playerX: grid.offset,
      speed: 0, maxSpeed: MAX_SPEED,
      player: newPlayer(),
      rivals: Karts.makeRivals(),
      crossings: 0, lap: 1, rank: 8,
      time: 0, lapStartTime: 0, bestLap: null, finishTime: null, finishRank: null,
      item: null, shield: false, magnetT: 0, coins: 0,
      inkShots: [], particles: [], message: null,
      skyOffset: 0, hillOffset: 0, cameraShake: 0,
      offRoad: false, onShortcut: false, shortcutAnnounced: false,
      finishedT: 0, standings: [], frozen: false,
      playerScreen: { x: 640, y: 640 }
    };
    updateRank();
    return state;
  }

  function playerZ() { return Track.increase(state.position, Track.playerZ); }
  function playerProgress() { return state.crossings * Track.trackLength + playerZ(); }

  function showMessage(text, color, size, dur, y) {
    state.message = { text: text, color: color || '#ffffff', size: size || 84,
                      t: dur || 1.6, maxT: dur || 1.6, y: y };
  }

  function updateRank() {
    var pp = playerProgress();
    var rank = 1;
    state.rivals.forEach(function (rival) {
      if (Karts.progressOf(rival) > pp) rank++;
    });
    state.rank = rank;
  }

  function computeStandings() {
    var entries = state.rivals.map(function (rival, i) {
      return { name: rival.name, colors: rival, number: String(i + 2),
               progress: Karts.progressOf(rival), isPlayer: false,
               note: rival.finished ? 'finished' : '' };
    });
    entries.push({ name: 'YOU', colors: Karts.PLAYER, number: '1',
                   progress: playerProgress(), isPlayer: true,
                   note: LB.HUD.formatTime(state.finishTime) });
    entries.sort(function (a, b) { return b.progress - a.progress; });
    return entries;
  }

  // ---------------- per-frame update ----------------
  function update(dt) {
    if (!state || state.frozen) return;
    handlePressedKeys();
    if (state.mode === 'paused' || state.mode === 'results') {
      LB.Audio.engine(0, false);
      return;
    }

    var axes = LB.Input.axes();
    state.time += state.mode === 'racing' || state.mode === 'finished' ? dt : 0;
    if (state.message) state.message.t -= dt;
    updateParticles(dt);

    if (state.mode === 'countdown') {
      updateCountdown(dt, axes);
    } else {
      updateDriving(dt, axes);
      updateRivals(dt);
      updatePickups(dt);
      Items.updateInkShots(state, dt, onInkHit);
      checkCollisions(dt);
      if (state.mode === 'racing') updateRank();
      if (state.mode === 'finished') {
        state.finishedT += dt;
        if (state.finishedT > 2.4) state.mode = 'results';
      }
    }

    // Backdrop parallax from the bend the kart is in.
    var seg = Track.findSegment(playerZ());
    var speedPercent = state.speed / MAX_SPEED;
    state.skyOffset += seg.curve * speedPercent * dt * 900;
    state.hillOffset += seg.curve * speedPercent * dt * 2600;
    LB.Audio.engine(Math.min(1.25, speedPercent), state.mode === 'racing');
  }

  function handlePressedKeys() {
    LB.Input.drainPressed().forEach(function (key) {
      if (key === 'm') LB.Audio.toggleMute();
      else if (key === 'p') {
        if (state.mode === 'racing') state.mode = 'paused';
        else if (state.mode === 'paused') state.mode = 'racing';
      } else if (key === 'r') {
        resetRace();
      } else if (key === 'enter') {
        if (state.mode === 'results') resetRace();
        else if (state.mode === 'countdown') state.countdownT = Math.min(state.countdownT, 0.05);
      } else if (key === ' ' && state.mode === 'racing') {
        var msg = Items.useItem(state);
        if (msg) showMessage(msg, '#ffd166', 54, 1.1);
      }
    });
  }

  function updateCountdown(dt, axes) {
    state.countdownT -= dt;
    var n = Math.ceil(state.countdownT);
    if (n !== state.lastBeep && n >= 1) { state.lastBeep = n; LB.Audio.countdownBeep(false); }
    if (axes.accelerate && Math.random() < 0.5) spawnExhaustPuff();
    if (state.countdownT <= 0) {
      state.mode = 'racing';
      state.lapStartTime = 0;
      LB.Audio.countdownBeep(true);
      showMessage('GO!', '#7bf1a8', 118, 1.0, 0.255);
    }
  }

  function updateDriving(dt, axes) {
    var p = state.player;
    var seg = Track.findSegment(playerZ());
    var speedPercent = state.speed / MAX_SPEED;
    state.onShortcut = seg.shortcut && state.playerX > 1.02 && state.playerX < 2.05;
    state.offRoad = Math.abs(state.playerX) > 1 && !state.onShortcut;
    if (state.onShortcut && !state.shortcutAnnounced) {
      state.shortcutAnnounced = true;
      showMessage('SHORTCUT!', '#ffd166', 64, 1.3);
    }
    if (!seg.shortcut) state.shortcutAnnounced = false;

    if (p.boostT > 0) p.boostT -= dt;
    if (p.miniBoostT > 0) p.miniBoostT -= dt;
    if (p.inkT > 0) p.inkT -= dt;
    if (p.invulnT > 0) p.invulnT -= dt;
    if (state.magnetT > 0) state.magnetT -= dt;

    var boosting = p.boostT > 0 || p.miniBoostT > 0;
    var topSpeed = boosting ? MAX_SPEED * 1.30 : MAX_SPEED;
    if (state.offRoad) topSpeed = Math.min(topSpeed, MAX_SPEED * 0.36);

    // Steering: lateral speed scales with road speed; bends throw the
    // kart outward (centrifugal), less so on the shortcut's cut line.
    var dx = dt * 1.52 * Math.min(1, speedPercent + 0.12);
    var steer = p.spinT > 0 ? 0 : axes.steer;
    updateDrift(dt, axes, steer);
    state.playerX += dx * steer * (p.drifting ? 1.25 : 1);
    var centrifugal = state.onShortcut ? 0.06 : 0.16;
    state.playerX -= dx * speedPercent * seg.curve * centrifugal;
    state.playerX = Track.clamp(state.playerX, -2.35, 2.35);
    p.lean += (steer - p.lean) * Math.min(1, dt * 9);

    // Longitudinal speed.
    if (p.spinT > 0) {
      p.spinT -= dt;
      state.speed += (1800 - state.speed) * Math.min(1, dt * 2.6);
    } else if (state.mode === 'finished') {
      state.speed = Math.max(3200, state.speed - 2600 * dt);
    } else if (axes.accelerate) {
      state.speed += (boosting ? 8200 : 5600) * dt;
    } else if (axes.brake) {
      state.speed -= 9800 * dt;
    } else {
      state.speed -= 2200 * dt;
    }
    if (state.offRoad && state.speed > topSpeed) state.speed -= 7600 * dt;
    state.speed = Track.clamp(state.speed, 0, topSpeed);

    // Advance. The dirt cut is genuinely shorter: progress runs 38%
    // faster there, paid for with bumps that fight the steering.
    var advance = dt * state.speed * (state.onShortcut ? 1.38 : 1);
    var prevZ = playerZ();
    state.position = Track.increase(state.position, advance);
    if (state.onShortcut && state.speed > 1500) {
      state.cameraShake = Math.sin(state.time * 47) * 26;
      state.playerX += Math.sin(state.time * 31) * dt * 0.55;
      if (Math.random() < 0.75) spawnDust();
    } else if (state.offRoad && state.speed > 1200) {
      state.cameraShake = Math.sin(state.time * 39) * 14;
      if (Math.random() < 0.6) spawnDust();
    } else {
      state.cameraShake *= 0.7;
    }
    if (p.drifting) spawnDriftSmoke();
    if (prevZ > playerZ()) onCrossStartLine();
  }

  function updateDrift(dt, axes, steer) {
    var p = state.player;
    var canDrift = axes.drift && steer !== 0 && state.speed > MAX_SPEED * 0.45 &&
      !state.offRoad && p.spinT <= 0 && state.mode === 'racing';
    if (canDrift) {
      if (!p.drifting) { p.drifting = true; p.driftDir = steer; p.driftCharge = 0; }
      p.driftCharge += dt;
      state.speed -= 500 * dt; // slight scrub while sideways
    } else if (p.drifting) {
      p.drifting = false;
      if (p.driftCharge > 0.55 && state.mode === 'racing') {
        p.miniBoostT = 0.55 + Math.min(0.75, p.driftCharge * 0.45);
        showMessage('DRIFT BOOST!', '#aee9ff', 52, 0.9);
        LB.Audio.boost();
      }
      p.driftCharge = 0;
    }
  }

  function onCrossStartLine() {
    state.crossings++;
    if (state.crossings === 1) {           // leaving the grid: lap 1 begins
      state.lap = 1; state.lapStartTime = state.time;
      return;
    }
    var lapTime = state.time - state.lapStartTime;
    if (state.bestLap == null || lapTime < state.bestLap) state.bestLap = lapTime;
    state.lapStartTime = state.time;
    if (state.crossings > TOTAL_LAPS) {    // crossed after lap 3: finish
      if (state.mode === 'racing') finishRace();
      return;
    }
    state.lap = state.crossings;
    if (state.lap === TOTAL_LAPS) {
      showMessage('FINAL LAP!', '#ff8c42', 92, 1.8);
      LB.Audio.pickup();
    } else {
      showMessage('LAP ' + state.lap + '!', '#ffffff', 84, 1.5);
    }
  }

  function finishRace() {
    state.mode = 'finished';
    state.finishedT = 0;
    state.finishTime = state.time;
    updateRank();
    state.finishRank = state.rank;
    showMessage('FINISH!', '#ffd166', 108, 2.4, 0.405);
    state.standings = computeStandings(); // freeze order at the line
    LB.Audio.fanfare();
    spawnConfetti(170);
  }

  function updateRivals(dt) {
    var ctx = {
      dt: dt, time: state.time, playerProgress: playerProgress(),
      maxSpeed: MAX_SPEED, racing: state.mode === 'racing' || state.mode === 'finished'
    };
    state.rivals.forEach(function (rival) { Karts.updateRival(rival, ctx); });
  }

  function checkCollisions(dt) {
    var p = state.player;
    if (state.mode !== 'racing' || p.invulnT > 0 || p.spinT > 0) return;
    var pz = playerZ();
    for (var i = 0; i < state.rivals.length; i++) {
      var rival = state.rivals[i];
      var dz = Track.loopDelta(pz, rival.z);
      if (Math.abs(dz) < 330 && Math.abs(state.playerX - rival.offset) < 0.40) {
        if (state.shield) {
          state.shield = false;
          rival.spinT = 1.25;
          p.invulnT = 2;
          showMessage('SHIELD BLOCK!', '#aee9ff', 54, 1.1);
          LB.Audio.splat();
        } else {
          p.spinT = 1.15;                  // spin once, then recover
          p.invulnT = 2.2;
          p.drifting = false;
          state.speed *= 0.38;
          showMessage('SPIN OUT!', '#ff8fa3', 64, 1.2);
          LB.Audio.spin();
        }
        spawnSparkles(state.playerScreen.x, state.playerScreen.y);
        return;
      }
    }
  }

  function onInkHit(rival, result) {
    LB.Audio.splat();
    showMessage(result === 'spun' ? 'INKED ' + rival.name.toUpperCase() + '!' :
      rival.name.toUpperCase() + ' BLOCKED IT!', '#cdb4ff', 54, 1.2);
  }

  // Item boxes and coins live as sprites on segments; collect on overlap.
  function updatePickups(dt) {
    var seg = Track.findSegment(playerZ());
    var nearSegs = [seg, Track.segments[(seg.index + 1) % Track.segments.length]];
    nearSegs.forEach(function (s) {
      s.sprites.forEach(function (sprite) {
        if (sprite.taken && state.time > sprite.respawnAt) sprite.taken = false;
        if (sprite.taken) return;
        var lateral = Math.abs(state.playerX - sprite.offset);
        if (sprite.type === 'itembox' && lateral < 0.42 && !state.item) {
          sprite.taken = true;
          sprite.respawnAt = state.time + 9;
          state.item = Items.rollItem(state.rank, 8);
          showMessage(Items.DEFS[state.item].label + '!', Items.DEFS[state.item].color, 56, 1.2);
          LB.Audio.pickup();
          spawnSparkles(state.playerScreen.x, state.playerScreen.y - 60);
        } else if (sprite.type === 'coin') {
          var magnetReach = state.magnetT > 0 ? 1.5 : 0.40;
          if (lateral < magnetReach) {
            sprite.taken = true;
            sprite.respawnAt = state.time + 14;
            state.coins++;
            state.speed = Math.min(MAX_SPEED * 1.05, state.speed + 260); // coin nudge
            LB.Audio.coin();
            spawnSparkles(state.playerScreen.x, state.playerScreen.y - 40);
          }
        }
      });
    });
    // Magnet also vacuums coins a few segments ahead.
    if (state.magnetT > 0) {
      for (var k = 2; k < 9; k++) {
        var ahead = Track.segments[(seg.index + k) % Track.segments.length];
        ahead.sprites.forEach(function (sprite) {
          if (sprite.type === 'coin' && !sprite.taken) {
            sprite.taken = true;
            sprite.respawnAt = state.time + 14;
            state.coins++;
            spawnSparkles(state.playerScreen.x + (Math.random() - 0.5) * 220,
              state.playerScreen.y - 60 - Math.random() * 90);
          }
        });
      }
    }
  }

  // ---------------- particles ----------------
  function addParticle(pt) {
    pt.maxLife = pt.life;
    state.particles.push(pt);
    if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
  }
  function spawnDriftSmoke() {
    var c = state.playerScreen;
    for (var i = 0; i < 3; i++) {
      addParticle({ kind: 'smoke', x: c.x + (Math.random() - 0.5) * 260, y: c.y + 118,
        vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 50,
        size: 11 + Math.random() * 15, life: 0.7 + Math.random() * 0.5 });
    }
  }
  function spawnDust() {
    var c = state.playerScreen;
    addParticle({ kind: 'dust', x: c.x + (Math.random() - 0.5) * 280, y: c.y + 122,
      vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 70,
      size: 10 + Math.random() * 16, life: 0.55 + Math.random() * 0.4 });
  }
  function spawnExhaustPuff() {
    var c = state.playerScreen;
    addParticle({ kind: 'smoke', x: c.x + (Math.random() < 0.5 ? -70 : 70), y: c.y + 112,
      vx: (Math.random() - 0.5) * 30, vy: 26, size: 9 + Math.random() * 10, life: 0.5 });
  }
  function spawnSparkles(x, y) {
    for (var i = 0; i < 14; i++) {
      addParticle({ kind: 'sparkle', x: x, y: y,
        vx: (Math.random() - 0.5) * 340, vy: (Math.random() - 0.7) * 340,
        size: 3 + Math.random() * 5, life: 0.45 + Math.random() * 0.4 });
    }
  }
  function spawnConfetti(count) {
    var cols = ['#e63946', '#ffd166', '#4cc9f0', '#2a9d3f', '#ff5d8f', '#ffffff'];
    for (var i = 0; i < count; i++) {
      addParticle({ kind: 'confetti',
        x: Math.random() * 1280, y: -30 - Math.random() * 320,
        vx: (Math.random() - 0.5) * 90, vy: 130 + Math.random() * 170,
        size: 9 + Math.random() * 11, rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 9, color: cols[i % cols.length],
        life: 3.4 + Math.random() * 1.6 });
    }
  }
  function updateParticles(dt) {
    state.particles = state.particles.filter(function (pt) {
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.kind === 'confetti') { pt.rot += pt.vr * dt; pt.vy += 60 * dt; }
      if (pt.kind === 'sparkle') pt.vy += 420 * dt;
      return pt.life > 0;
    });
  }

  // ---------------- debug / staging hook ----------------
  // window.__race lets the acceptance pass drive real game states for
  // screenshots and flow tests. It only sets state the game itself
  // reaches in play; rendering is always the genuine game frame.
  function installDebugHook() {
    window.__race = {
      state: function () {
        return {
          mode: state.mode, lap: state.lap, rank: state.rank,
          speed: Math.round(state.speed), coins: state.coins, item: state.item,
          shield: state.shield, magnetT: state.magnetT, crossings: state.crossings,
          playerX: state.playerX, onShortcut: state.onShortcut,
          drifting: state.player.drifting, boosting: state.player.boostT > 0,
          finishRank: state.finishRank, time: state.time,
          trackSegments: Track.segments.length
        };
      },
      freeze: function (on) { state.frozen = !!on; },
      giveItem: function (item) { state.item = item; },
      useItem: function () { return Items.useItem(state); },
      setSpeed: function (v) { state.speed = v; },
      // Stage a genuine race moment for a screenshot, then freeze it.
      scenario: function (name) {
        resetRace();
        if (name === 'grid') {
          state.mode = 'racing';
          state.time = 0.4;
          state.speed = 2600;                    // just launched off the grid
          state.rivals.forEach(function (r) { r.speed = 2600; });
          showMessage('GO!', '#7bf1a8', 118, 1.0, 0.255);
        } else if (name === 'boost') {
          placePlayerAt(0.155, -0.25, 1);
          state.speed = MAX_SPEED * 1.24;
          state.player.boostT = 2.0;
          state.item = 'shield';
          state.coins = 9;
          clusterRivalsAhead([900, 1500, 2100, 2900], [-0.55, 0.35, -0.1, 0.6]);
          showMessage('CHILI BOOST!', '#ffb703', 62, 1.4);
        } else if (name === 'drift') {
          var segIdx = Track.shortcut.startSeg - 21;
          placePlayerAtSegment(segIdx, 0.85, 2);
          state.onShortcut = true;
          state.speed = MAX_SPEED * 0.92;
          state.player.drifting = true;
          state.player.driftDir = 1;
          state.player.lean = 0.9;
          state.shield = true;
          state.item = 'ink';
          state.coins = 14;
          clusterRivalsAhead([2200, 3400], [-0.35, 0.30]);
          state.rivals[0].inkT = 2.0;
          state.rivals[0].spinT = 1.1;
          for (var i = 0; i < 14; i++) spawnDriftSmoke();
          state.particles.forEach(function (pt) {
            pt.life = pt.maxLife;
            pt.x += (Math.random() - 0.5) * 210;
            pt.y -= Math.random() * 42;
          });
        } else if (name === 'finish') {
          placePlayerAtSegment(Track.segments.length - 7, 0.1, 3);
          state.crossings = 3;
          state.lap = 3;
          state.speed = MAX_SPEED * 1.05;
          state.player.boostT = 1.2;
          state.coins = 21;
          state.time = 52.4;
          state.bestLap = 16.8;
          clusterRivalsAhead([-1500, -2300, 950], [-0.62, 0.55, 0.66]);
          state.rivals[2].crossings = 2; // about to be lapped
          spawnConfetti(150);
          state.particles.forEach(function (pt) {
            if (pt.kind === 'confetti') pt.y = Math.random() * 520;
          });
          showMessage('FINISH!', '#ffd166', 108, 2.0, 0.405);
        }
        updateRank();
        state.frozen = true;
        return window.__race.state();
      },
      // Fast-forward: drop the player just before the line on lap 3.
      nearFinish: function () {
        state.mode = 'racing';
        state.crossings = 3;
        state.lap = 3;
        placePlayerAtSegment(Track.segments.length - 16, 0, 3);
        state.speed = MAX_SPEED;
        state.frozen = false;
      }
    };
  }

  function placePlayerAt(frac, offset, lap) {
    placePlayerAtSegment(Math.floor(Track.segments.length * frac), offset, lap);
  }
  function placePlayerAtSegment(segIdx, offset, lap) {
    var z = segIdx * Track.segmentLength;
    state.position = Track.increase(z, -Track.playerZ);
    state.playerX = offset;
    state.mode = 'racing';
    state.crossings = lap;
    state.lap = lap;
    state.time = 6 + lap * 14;
    state.lapStartTime = state.time - 9;
    // Rivals start far behind unless a scenario clusters them.
    state.rivals.forEach(function (rival, i) {
      rival.z = Track.increase(z, -4200 - i * 1600);
      rival.crossings = lap;
      rival.speed = MAX_SPEED * 0.9;
    });
  }
  function clusterRivalsAhead(deltas, offsets) {
    var pz = playerZ();
    deltas.forEach(function (delta, i) {
      var rival = state.rivals[i];
      rival.z = Track.increase(pz, delta);
      rival.offset = offsets[i];
      rival.crossings = state.crossings + (delta < 0 ? 0 : 0);
      rival.speed = MAX_SPEED * 0.88;
    });
  }

  return {
    resetRace: resetRace, update: update, installDebugHook: installDebugHook,
    get state() { return state; },
    MAX_SPEED: MAX_SPEED
  };
})();
