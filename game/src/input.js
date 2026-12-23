// input.js — keyboard (WASD/arrows, Shift drift, Space item, P pause,
// M mute, R restart, Enter start) and hold-mouse steering.
// Edge-triggered actions are queued for the race loop to consume.
window.LB = window.LB || {};

LB.Input = (function () {
  var keys = {};
  var mouseDown = false, mouseX = 0.5; // mouseX: 0..1 across the canvas
  var pressedQueue = [];

  function bind(canvas) {
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (!keys[k]) pressedQueue.push(k);
      keys[k] = true;
      LB.Audio.init();
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousedown', function (e) {
      mouseDown = true; updateMouse(e, canvas); LB.Audio.init();
    });
    window.addEventListener('mousemove', function (e) { if (mouseDown) updateMouse(e, canvas); });
    window.addEventListener('mouseup', function () { mouseDown = false; });
    canvas.addEventListener('touchstart', function (e) {
      mouseDown = true; updateMouse(e.touches[0], canvas); LB.Audio.init(); e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      updateMouse(e.touches[0], canvas); e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', function () { mouseDown = false; });
  }
  function updateMouse(e, canvas) {
    var rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) / rect.width;
  }

  function down() {
    for (var i = 0; i < arguments.length; i++) if (keys[arguments[i]]) return true;
    return false;
  }

  return {
    bind: bind,
    // Continuous driving axes, read every frame.
    axes: function () {
      var steer = 0;
      if (down('a', 'arrowleft')) steer -= 1;
      if (down('d', 'arrowright')) steer += 1;
      if (mouseDown) steer = Math.max(-1, Math.min(1, (mouseX - 0.5) * 3.2));
      return {
        steer: steer,
        accelerate: down('w', 'arrowup') || mouseDown,
        brake: down('s', 'arrowdown'),
        drift: down('shift')
      };
    },
    // One-shot key presses since the last frame ('p', 'm', 'r', 'enter', ' ').
    drainPressed: function () {
      var out = pressedQueue;
      pressedQueue = [];
      return out;
    }
  };
})();
