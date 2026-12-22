/* Practice page: tracing pad, quiz and word gallery. */
(function () {
  'use strict';
  var INK = '#16203A', W = 440, H = 740;

  /* ---------- Tracing pad ---------- */
  var WORDS = {
    nara: { script: 'ᠨᠠᠷᠠ', name: 'nara', cyr: 'нар', means: 'sun', letters: 'n + a + r + a' },
    mori: { script: 'ᠮᠣᠷᠢ', name: 'mori', cyr: 'морь', means: 'horse', letters: 'm + o + r + i' },
    nom: { script: 'ᠨᠣᠮ', name: 'nom', cyr: 'ном', means: 'book', letters: 'n + o + m' },
    eke: { script: 'ᠡᠬᠡ', name: 'eke', cyr: 'эх', means: 'mother', letters: 'e + k + e' },
    usu: { script: 'ᠤᠰᠤ', name: 'usu', cyr: 'ус', means: 'water', letters: 'u + s + u' },
    alta: { script: 'ᠠᠯᠲᠠ', name: 'alta', cyr: 'алт', means: 'gold', letters: 'a + l + t + a' }
  };
  var pad = document.getElementById('pad'), ctx, target = 'stem', lines = [], line = null;
  var ghost = document.createElement('canvas'), mine = document.createElement('canvas');
  ghost.width = mine.width = W; ghost.height = mine.height = H;
  var result = document.getElementById('pad-result');

  function paintGuide(c, color) {
    c.save();
    if (Brush.STROKES[target]) {
      c.translate(0, 90);
      Brush.draw(c, Brush.STROKES[target].main, color);
    } else if (target === 'nara') {
      Brush.draw(c, Brush.naraStrokes(), color);
    } else {
      // Mongolian fonts are drawn sideways, so turn the canvas a quarter turn.
      c.fillStyle = c.strokeStyle = color;
      c.lineWidth = 7; c.lineJoin = 'round';
      c.font = '300px Mongol';
      var word = WORDS[target].script, size = Math.min(300, 300 * 640 / c.measureText(word).width);
      c.font = size + 'px Mongol';
      var m = c.measureText(word);
      c.translate(W / 2 - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, 50);
      c.rotate(Math.PI / 2);
      c.fillText(word, 0, 0); c.strokeText(word, 0, 0);
    }
    c.restore();
  }
  function inkLine(c, l) { c.fillStyle = INK; l.forEach(function (p) { Brush.stamp(c, p[0], p[1], p[2]); }); }
  function redraw() {
    ctx = Brush.fit(pad, W, H);
    if (Brush.STROKES[target] && target !== 'stem') {
      ctx.save(); ctx.translate(0, 90); Brush.draw(ctx, Brush.STROKES[target].ghost, '#EEF2F8'); ctx.restore();
    }
    paintGuide(ctx, '#CBD5E8');
    lines.forEach(function (l) { inkLine(ctx, l); });
  }
  function choose(name) {
    target = name; lines = [];
    document.querySelectorAll('[data-target]').forEach(function (b) {
      var on = b.dataset.target === name;
      b.classList.toggle('btn-ink', on); b.classList.toggle('btn-line', !on); b.setAttribute('aria-pressed', on);
    });
    result.innerHTML = 'Trace the pale shape. Move slowly for a thicker line and quickly for a thinner one.';
    redraw();
  }
  function point(e) {
    var r = pad.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  // Brush width: pen pressure if the device reports it, otherwise speed.
  function widthFor(e, dist, last) {
    var w = e.pointerType === 'pen' && e.pressure > 0 ? 6 + e.pressure * 40 : Math.max(10, 32 - dist * 0.75);
    return last + (w - last) * 0.25;
  }
  pad.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    var p = point(e);
    line = [[p[0], p[1], 14]];
    lines.push(line);
    inkLine(ctx, line);
  });
  pad.addEventListener('pointermove', function (e) {
    if (!line) return;
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (ev) {
      var p = point(ev), a = line[line.length - 1], d = Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (d < 1.5) return;
      var w = widthFor(ev, d, a[2]), n = Math.ceil(d / 1.5), add = [];
      for (var k = 1; k <= n; k++) add.push([a[0] + (p[0] - a[0]) * k / n, a[1] + (p[1] - a[1]) * k / n, a[2] + (w - a[2]) * k / n]);
      inkLine(ctx, add);
      Array.prototype.push.apply(line, add);
    });
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { pad.addEventListener(n, function () { line = null; }); });

  // Compare the learner's ink with the guide, pixel by pixel.
  function check() {
    if (!lines.length) { result.textContent = 'The page is still empty. Trace the pale shape, then check it.'; return; }
    var g = ghost.getContext('2d', { willReadFrequently: true }), m = mine.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, W, H); m.clearRect(0, 0, W, H);
    paintGuide(g, '#000');
    lines.forEach(function (l) { inkLine(m, l); });
    var a = g.getImageData(0, 0, W, H).data, b = m.getImageData(0, 0, W, H).data;
    var guide = 0, covered = 0, ink = 0, inside = 0, near = 9;
    for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) {
      var i = (y * W + x) * 4 + 3, isG = a[i] > 100, isM = b[i] > 100;
      if (isG) { guide++; if (isM) covered++; }
      if (isM) {
        ink++;
        var ok = isG;
        for (var q = 0; q < 8 && !ok; q++) {
          var xx = x + Math.round(near * Math.cos(q * Math.PI / 4)), yy = y + Math.round(near * Math.sin(q * Math.PI / 4));
          ok = xx >= 0 && yy >= 0 && xx < W && yy < H && a[(yy * W + xx) * 4 + 3] > 100;
        }
        if (ok) inside++;
      }
    }
    var cover = covered / guide, neat = inside / ink, score = Math.round(100 * Math.min(1, cover * 1.12) * neat);
    var tip = score >= 85 ? 'Steady and full. Try it again a little faster, or move to the next shape.'
      : neat < 0.8 ? 'Your ink wanders outside the shape. Slow down and follow the middle of it.'
      : cover < 0.7 ? 'Some of the shape is still pale. Reach both ends, and slow down where it is thick.'
      : 'Close. Watch where the shape thins out, and speed up there.';
    var best = store.get('best-' + target, 0);
    if (score > best) store.set('best-' + target, score);
    result.innerHTML = '<strong>' + score + ' out of 100</strong>' + tip + (best ? ' Your best so far was ' + best + '.' : '');
  }
  document.querySelectorAll('[data-target]').forEach(function (b) { b.addEventListener('click', function () { choose(b.dataset.target); }); });
  document.getElementById('pad-check').addEventListener('click', check);
  document.getElementById('pad-clear').addEventListener('click', function () { lines = []; redraw(); result.textContent = 'Cleared. Trace the pale shape again.'; });
  document.getElementById('pad-undo').addEventListener('click', function () { lines.pop(); redraw(); });
  var timer; window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(redraw, 150); });
  choose('stem');

  /* ---------- Quiz ---------- */
  // The first option in each list is the correct one; options are shuffled when shown.
  var QUIZ = [
    { q: 'Which stroke is this?', draw: 'tooth', o: ['Tooth', 'Tail', 'Bow', 'Stomach'], why: 'A tooth is a short wedge that leaves the stem to the left.' },
    { q: 'In which direction do you write a Mongolian word?', o: ['Top to bottom', 'Left to right', 'Right to left', 'Bottom to top'], why: 'Each word runs down one vertical line.' },
    { q: 'You reach the bottom of the page. Where does the next column go?', o: ['To the right of the first', 'To the left of the first', 'Underneath the first', 'On a new page'], why: 'Columns move from left to right.' },
    { q: 'Which stroke is this?', draw: 'bow', o: ['Bow', 'Stomach', 'Head', 'Tail'], why: 'The bow is the wide curve on the right side. The stomach is a loop on the left.' },
    { q: 'How do you make a line thicker with a brush?', o: ['Press down more', 'Move faster', 'Use more water', 'Lean the brush over'], why: 'Pressure spreads the hairs. Leaning the brush makes one ragged edge.' },
    { q: 'Which stroke is this?', draw: 'head', o: ['Head', 'Tooth', 'Bow', 'Stem'], why: 'The head, also called the crown, opens many words.' },
    { q: 'In nara, what does the dot beside the head tell you?', o: ['The letter is n', 'The word has ended', 'The vowel is long', 'The word is a name'], why: 'The dot marks the letter n at the start of the word.' },
    { q: 'Why do you put felt under the paper?', o: ['It soaks up ink that passes through', 'It keeps the ink warm', 'It makes the paper slide', 'It sharpens the brush'], why: 'Thin paper lets ink through. Felt also gives the brush a soft surface.' }
  ];
  var box = document.getElementById('quiz'), n = 0, right = 0;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ask(focus) {
    var item = QUIZ[n]; box.innerHTML = '';
    var bar = el('div', 'progress mb-3'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Quiz progress');
    bar.setAttribute('aria-valuenow', n); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', QUIZ.length);
    var fill = el('div', 'progress-bar'); fill.style.width = n / QUIZ.length * 100 + '%'; bar.append(fill); box.append(bar);
    box.append(el('p', 'mb-1', 'Question ' + (n + 1) + ' of ' + QUIZ.length));
    var h = el('h3', 'mb-3', item.q); h.tabIndex = -1; h.style.outline = 'none'; box.append(h);
    if (item.draw) {
      var c = el('canvas', 'mb-3'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A brush stroke to name');
      box.append(c); var s = Brush.STROKES[item.draw]; Brush.animate(c, s.main, { w: 440, h: 520, ghost: s.ghost, ms: 1200 });
    }
    var out = el('p', 'mt-3 mb-0'); out.setAttribute('role', 'status');
    shuffle(item.o.slice()).forEach(function (o) {
      var b = el('button', 'choice', o); b.type = 'button';
      b.addEventListener('click', function () {
        var ok = o === item.o[0]; if (ok) right++;
        box.querySelectorAll('.choice').forEach(function (x) { x.disabled = true; if (x.textContent === item.o[0]) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        out.textContent = (ok ? 'Correct. ' : 'Not quite. ') + item.why;
        var go = el('button', 'btn btn-ink mt-3', n + 1 < QUIZ.length ? 'Next question' : 'See your score'); go.type = 'button';
        go.addEventListener('click', function () { n++; if (n < QUIZ.length) ask(true); else finish(); });
        box.append(go); go.focus({ preventScroll: true });
      });
      box.append(b);
    });
    box.append(out);
    if (focus) h.focus({ preventScroll: true });
  }
  function finish() {
    var best = Math.max(right, store.get('quiz', 0)); store.set('quiz', best);
    box.innerHTML = '';
    var h = el('h3', '', 'You got ' + right + ' of ' + QUIZ.length); h.tabIndex = -1; h.style.outline = 'none';
    box.append(h, el('p', '', right === QUIZ.length ? 'You know the basics. Time to put ink on paper.' : 'Look over the strokes in the tutorial, then try again.'), el('p', '', 'Best score on this device: ' + best + '.'));
    var b = el('button', 'btn btn-ink', 'Take the quiz again'); b.type = 'button';
    b.addEventListener('click', function () { n = right = 0; ask(true); }); box.append(b); h.focus({ preventScroll: true });
  }
  ask(false);

  /* ---------- Word gallery ---------- */
  var modal = document.getElementById('word-modal');
  document.querySelectorAll('[data-word]').forEach(function (b) {
    b.addEventListener('click', function () {
      var w = WORDS[b.dataset.word];
      document.getElementById('word-title').textContent = w.name + ', ' + w.means;
      document.getElementById('word-script').textContent = w.script;
      document.getElementById('word-letters').textContent = w.letters;
      document.getElementById('word-cyr').textContent = w.cyr;
      modal.dataset.current = b.dataset.word;
      bootstrap.Modal.getOrCreateInstance(modal).show();
    });
  });
  document.getElementById('word-trace').addEventListener('click', function () {
    modal.addEventListener('hidden.bs.modal', function () {
      choose(modal.dataset.current);
      document.getElementById('trace').scrollIntoView();
    }, { once: true });
    bootstrap.Modal.getInstance(modal).hide();
  });
  // Redraw once the Mongolian font has loaded.
  if (document.fonts) document.fonts.load('60px Mongol', 'ᠨᠠᠷᠠ').then(redraw);
})();
