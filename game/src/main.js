// main.js — boot: build the circuit, bind input, run the fixed-step
// loop (update at 60 Hz, render every animation frame).
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  LB.Track.buildCircuit();
  LB.Input.bind(canvas);
  LB.Race.resetRace();
  LB.Race.installDebugHook();

  var STEP = 1 / 60;
  var last = performance.now();
  var accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    var elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      LB.Race.update(STEP);
      accumulator -= STEP;
    }
    LB.Render.drawScene(ctx, LB.Race.state);
    LB.HUD.drawHUD(ctx, LB.Race.state);
  }
  requestAnimationFrame(frame);
})();
