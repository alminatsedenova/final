/* Bosoo brush engine
   A stroke is a list of points [x, y, width]. We draw a smooth curve through
   the points and stamp a slanted oval along it, the way a brush tip presses
   on paper. The same strokes drive the lessons, the tracing pad and the video. */
(function (root) {
  'use strict';

  var NIB_ANGLE = -0.6;   // slant of the brush tip, in radians
  var NIB_RATIO = 0.62;   // how flat the tip is (1 = round)
  var WEIGHT = 1.15;      // overall boldness: try 0.8 or 1.4

  // The six main strokes. "ghost" shows where the stroke sits on the stem.
  var STEM = [[230, 30, 20], [230, 250, 21], [230, 490, 20]];
  var STROKES = {
    stem: { ghost: [], main: [[[222, 34, 14], [229, 48, 28], [230, 90, 23], [230, 250, 21], [230, 420, 22], [230, 470, 26], [231, 488, 16]]] },
    tooth: { ghost: [STEM], main: [[[221, 236, 24], [202, 243, 35], [152, 250, 27], [104, 251, 11], [84, 250, 3]]] },
    head: { ghost: [[[230, 215, 20], [230, 350, 21], [230, 490, 20]]],
      main: [[[296, 52, 9], [316, 82, 24], [306, 122, 25], [262, 142, 22], [190, 150, 21], [112, 156, 10], [92, 157, 4]],
             [[96, 157, 5], [150, 160, 17], [200, 170, 23], [226, 200, 24], [230, 260, 21]]] },
    stomach: { ghost: [STEM], main: [[[225, 172, 17], [186, 156, 19], [128, 162, 22], [88, 206, 26], [86, 262, 27], [126, 304, 23], [186, 312, 19], [225, 294, 17]]] },
    bow: { ghost: [[[230, 30, 20], [230, 110, 21], [230, 186, 19]]],
      main: [[[92, 238, 5], [132, 206, 17], [190, 182, 22], [262, 178, 24], [322, 208, 29], [342, 268, 32], [314, 330, 28], [256, 362, 18], [204, 372, 6]]] },
    tail: { ghost: [[[230, 30, 20], [230, 130, 21], [230, 232, 20]]],
      main: [[[230, 200, 20], [226, 240, 22], [184, 254, 21], [136, 290, 18], [100, 340, 9], [96, 346, 6]],
             [[98, 344, 6], [152, 334, 18], [222, 340, 27], [300, 368, 28], [364, 410, 16], [398, 442, 3]]] }
  };

  // The word nara, "sun": n + a + r + a, written in six movements.
  var NARA = {
    width: 440, height: 720,
    parts: [
      { id: 'head', letter: 'n', strokes: [
        [[296, 34, 9], [316, 64, 23], [306, 102, 24], [262, 122, 21], [180, 131, 20], [112, 138, 9], [94, 139, 4]],
        [[98, 139, 5], [150, 141, 16], [200, 150, 22], [226, 178, 23], [230, 236, 21]]] },
      { id: 'stem', letter: '', strokes: [[[230, 200, 21], [230, 340, 21], [230, 508, 21]]] },
      { id: 'tooth', letter: 'a', strokes: [[[221, 251, 24], [198, 259, 33], [148, 265, 25], [102, 265, 9], [88, 264, 3]]] },
      { id: 'horn', letter: 'r', strokes: [
        [[224, 372, 18], [180, 384, 21], [112, 412, 21], [56, 444, 12], [38, 456, 4]],
        [[56, 366, 5], [82, 384, 18], [112, 410, 14]]] },
      { id: 'tail', letter: 'a', strokes: [
        [[230, 490, 20], [226, 522, 22], [184, 536, 21], [136, 566, 18], [100, 612, 9], [96, 618, 6]],
        [[98, 616, 6], [152, 606, 18], [222, 612, 27], [300, 640, 28], [366, 676, 15], [402, 702, 3]]] },
      { id: 'dot', letter: 'n', strokes: [[[24, 118, 8], [42, 136, 25], [60, 158, 15], [66, 168, 4]]] }
    ]
  };

  // The letter a standing alone: head, then tail. Used for the logo.
  var LETTER_A = [
    [[296, 34, 9], [316, 64, 25], [306, 102, 27], [262, 122, 25], [180, 131, 24], [112, 138, 11], [94, 139, 4]],
    [[98, 139, 5], [150, 141, 18], [200, 150, 26], [226, 178, 27], [230, 236, 25]],
    [[230, 220, 24], [226, 256, 27], [184, 270, 25], [136, 300, 21], [100, 346, 10], [96, 352, 6]],
    [[98, 350, 6], [152, 340, 21], [222, 346, 32], [300, 374, 33], [366, 410, 17], [402, 436, 3]]
  ];

  function catmull(a, b, c, d, t) {
    var t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
  }

  // Turn control points into closely spaced samples.
  function sample(pts) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.2));
      for (var k = 0; k < n; k++) {
        var t = k / n;
        out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t),
                  WEIGHT * Math.max(1.5, catmull(p0[2], p1[2], p2[2], p3[2], t))]);
      }
    }
    var end = pts[pts.length - 1];
    out.push([end[0], end[1], WEIGHT * end[2]]);
    return out;
  }

  function stamp(ctx, x, y, w) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2 / Math.sqrt(NIB_RATIO), w / 2 * Math.sqrt(NIB_RATIO), NIB_ANGLE, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw a list of strokes up to "progress" (0 to 1). Returns the brush tip.
  function draw(ctx, strokes, color, progress) {
    var sets = strokes.map(sample), total = 0, tip = null;
    sets.forEach(function (s) { total += s.length; });
    var left = Math.round(total * (progress === undefined ? 1 : progress));
    ctx.fillStyle = color;
    for (var i = 0; i < sets.length && left > 0; i++) {
      var n = Math.min(left, sets[i].length);
      for (var k = 0; k < n; k++) stamp(ctx, sets[i][k][0], sets[i][k][1], sets[i][k][2]);
      tip = sets[i][n - 1];
      left -= n;
    }
    return tip;
  }

  // Fit a canvas to its CSS size and set up a logical coordinate system.
  function fit(canvas, w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var cssW = canvas.clientWidth || w;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssW * h / w * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0);
    return ctx;
  }

  var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Animate strokes. opts: ghost, color, ghostColor, ms, w, h, before(ctx), done()
  function animate(canvas, strokes, opts) {
    var ctx = fit(canvas, opts.w, opts.h), start = null;
    var id = canvas._run = (canvas._run || 0) + 1;
    function frame(now) {
      if (canvas._run !== id) return;
      if (start === null) start = now;
      var t = calm || opts.ms === 0 ? 1 : Math.min(1, (now - start) / opts.ms);
      ctx.clearRect(0, 0, opts.w, opts.h);
      if (opts.before) opts.before(ctx);
      if (opts.ghost) draw(ctx, opts.ghost, opts.ghostColor || '#D3DBEA', 1);
      draw(ctx, strokes, opts.color || '#16203A', t);
      if (t < 1) requestAnimationFrame(frame); else if (opts.done) opts.done();
    }
    requestAnimationFrame(frame);
  }

  root.Brush = { STROKES: STROKES, NARA: NARA, LETTER_A: LETTER_A, draw: draw, sample: sample, stamp: stamp, fit: fit, animate: animate,
    naraStrokes: function () { return NARA.parts.reduce(function (a, p) { return a.concat(p.strokes); }, []); } };
})(window);
