/* Shared by every page: offline support, install button, audio, checklists. */
(function () {
  'use strict';

  // Saved progress. Storage can be blocked, so every call is guarded.
  window.store = {
    get: function (k, d) { try { var v = localStorage.getItem('bosoo-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('bosoo-' + k, JSON.stringify(v)); } catch (e) { /* not saved */ } }
  };

  // 1. Service worker: saves the site on the device so it opens offline.
  var status = document.getElementById('offline-status');
  function say(text) { if (status) status.textContent = text; }
  function report() {
    if (!navigator.onLine) say('You are offline. Lessons, video and practice still work; outside links do not.');
    else if (navigator.serviceWorker && navigator.serviceWorker.controller) say('Saved on this device. You can use Bosoo offline.');
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('service-worker.js').then(function () { return navigator.serviceWorker.ready; }).then(function () {
      setTimeout(report, 300);
      navigator.serviceWorker.addEventListener('controllerchange', report);
    }).catch(function () { say('Offline saving is not available in this browser.'); });
  }
  window.addEventListener('online', report);
  window.addEventListener('offline', report);

  // 2. Install button: shown only when the browser says the app can be installed.
  var installEvent = null;
  var installButtons = document.querySelectorAll('[data-install]');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvent = e;
    installButtons.forEach(function (b) { b.hidden = false; });
  });
  installButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!installEvent) return;
      installEvent.prompt();
      installEvent = null;
      installButtons.forEach(function (x) { x.hidden = true; });
    });
  });

  // 3. Listen buttons: <button data-audio="audio/stem.mp3">
  var player = new Audio(), current = null;
  function stop() {
    player.pause();
    if (current) { current.querySelector('.label').textContent = current.dataset.label; current.setAttribute('aria-pressed', 'false'); }
    current = null;
  }
  player.addEventListener('ended', stop);
  document.querySelectorAll('[data-audio]').forEach(function (b) {
    b.dataset.label = b.querySelector('.label').textContent;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var same = current === b;
      stop();
      if (same) return;
      current = b;
      player.src = b.dataset.audio;
      player.play().catch(stop);
      b.querySelector('.label').textContent = 'Stop';
      b.setAttribute('aria-pressed', 'true');
    });
  });

  // 4. Checklists: remember what was ticked.
  document.querySelectorAll('[data-checklist]').forEach(function (list) {
    var key = 'check-' + list.dataset.checklist, saved = store.get(key, []);
    var boxes = list.querySelectorAll('input[type=checkbox]');
    var note = document.getElementById(list.dataset.checklist + '-note');
    function update() {
      var on = Array.prototype.map.call(boxes, function (b) { return b.checked; });
      var n = on.filter(Boolean).length;
      store.set(key, on);
      if (note) note.textContent = n === boxes.length ? 'All set. You are ready to write.' : n + ' of ' + boxes.length + ' done';
    }
    boxes.forEach(function (b, i) { b.checked = !!saved[i]; b.addEventListener('change', update); });
    update();
  });

  // 5. The gold word on the home page.
  var hero = document.getElementById('hero-word');
  if (hero) {
    var write = function () { Brush.animate(hero, Brush.naraStrokes(), { w: 440, h: 740, color: '#E0B04A', ms: 5200 }); };
    write();
    document.getElementById('hero-again').addEventListener('click', write);
  }
})();
