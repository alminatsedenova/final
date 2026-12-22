/* Tutorial page: animated strokes and the step-by-step word. */
(function () {
  'use strict';
  var W = 440, H = 520;

  document.querySelectorAll('.stroke').forEach(function (row) {
    var s = Brush.STROKES[row.dataset.stroke], canvas = row.querySelector('canvas');
    var show = function (ms) { Brush.animate(canvas, s.main, { w: W, h: H, ghost: s.ghost, ms: ms }); };
    show(0);
    row.querySelector('[data-watch]').addEventListener('click', function () { show(2600); });
  });

  // The word nara, one part at a time.
  var STEPS = [
    ['Head', 'Start high on the right. Curve down, sweep left to a point, then come back and turn down.'],
    ['Stem', 'Continue straight down. Leave room for a tooth, the letter r and the tail.'],
    ['Tooth, for a', 'Press where the wedge meets the stem and flick left. This is the letter a in the middle of a word.'],
    ['Horned shin, for r', 'Pull a longer slanted stroke down to the left, then add the small horn on top of it.'],
    ['Tail, for the last a', 'Curve out of the stem to the left, touch a point, and sweep right. Lift as you leave.'],
    ['Dot, for n', 'Place one short dot to the left of the head. It marks the letter n. The word is finished.']
  ];
  var canvas = document.getElementById('word-canvas'), parts = Brush.NARA.parts, i = 0;
  var title = document.getElementById('step-title'), text = document.getElementById('step-text');
  var prev = document.getElementById('step-prev'), next = document.getElementById('step-next');
  function show(ms) {
    var done = [];
    parts.slice(0, i).forEach(function (p) { done = done.concat(p.strokes); });
    title.textContent = (i + 1) + '. ' + STEPS[i][0];
    text.textContent = STEPS[i][1];
    prev.disabled = i === 0;
    next.disabled = i === parts.length - 1;
    Brush.animate(canvas, parts[i].strokes, { w: 440, h: 740, color: '#B8392F', ms: ms,
      before: function (ctx) { Brush.draw(ctx, Brush.naraStrokes(), '#E4EAF4'); Brush.draw(ctx, done, '#16203A'); } });
  }
  prev.addEventListener('click', function () { i--; show(1500); });
  next.addEventListener('click', function () { i++; show(1500); });
  document.getElementById('step-again').addEventListener('click', function () { show(1500); });
  show(0);

  window.addEventListener('resize', (function () {
    var t; return function () { clearTimeout(t); t = setTimeout(function () { show(0); }, 200); };
  })());
})();
