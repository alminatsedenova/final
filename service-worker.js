/* Bosoo service worker
   Runs in the background, between the pages and the network.
   install:  save the files listed below in a cache on the device
   activate: delete caches from older versions
   fetch:    answer requests, from the cache when there is no connection

   IMPORTANT: when you change any file, raise VERSION by one before you publish. */
const VERSION = 1;
const CACHE = 'bosoo-v' + VERSION;

// Needed for the lessons. If one of these fails, the install is retried later.
const CORE = [
  './',
  'getting-started.html',
  'index.html',
  'practice.html',
  'tips.html',
  'tutorial.html',
  'manifest.json',
  'css/bootstrap.min.css',
  'css/style.css',
  'js/app.js',
  'js/bootstrap.bundle.min.js',
  'js/brush.js',
  'js/practice.js',
  'js/tutorial.js',
  'fonts/alegreya-cyrillic-500-normal.woff2',
  'fonts/alegreya-cyrillic-800-normal.woff2',
  'fonts/alegreya-cyrillic-ext-500-normal.woff2',
  'fonts/alegreya-cyrillic-ext-800-normal.woff2',
  'fonts/alegreya-latin-500-normal.woff2',
  'fonts/alegreya-latin-800-normal.woff2',
  'fonts/alegreya-latin-ext-500-normal.woff2',
  'fonts/alegreya-latin-ext-800-normal.woff2',
  'fonts/alegreya-sans-cyrillic-400-normal.woff2',
  'fonts/alegreya-sans-cyrillic-700-normal.woff2',
  'fonts/alegreya-sans-cyrillic-ext-400-normal.woff2',
  'fonts/alegreya-sans-cyrillic-ext-700-normal.woff2',
  'fonts/alegreya-sans-latin-400-normal.woff2',
  'fonts/alegreya-sans-latin-700-normal.woff2',
  'fonts/alegreya-sans-latin-ext-400-normal.woff2',
  'fonts/alegreya-sans-latin-ext-700-normal.woff2',
  'fonts/noto-sans-mongolian-mongolian-400-normal.woff2',
  'images/anatomy.webp',
  'images/direction.webp',
  'images/mistakes.webp',
  'images/pressure.webp',
  'images/tail.svg',
  'images/tools.webp',
  'images/video-poster.webp',
  'icons/apple-touch-icon.png',
  'icons/favicon-48.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
// Larger files. The app still installs if one of these fails to download.
const MEDIA = [
  'audio/bow.mp3',
  'audio/head.mp3',
  'audio/home.mp3',
  'audio/nara.mp3',
  'audio/outro.mp3',
  'audio/pressure.mp3',
  'audio/setup.mp3',
  'audio/stem.mp3',
  'audio/stomach.mp3',
  'audio/tail.mp3',
  'audio/title.mp3',
  'audio/tooth.mp3',
  'video/six-strokes.mp4',
  'video/six-strokes.vtt',
  'practice-sheet.pdf'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(url => new Request(url, { cache: 'reload' })));
    await Promise.all(MEDIA.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('bosoo-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Pages: try the network first so visitors see updates, then the saved copy.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () =>
      (await caches.match(request, { ignoreSearch: true })) || caches.match('index.html')));
    return;
  }

  // Everything else: the saved copy first, then the network.
  event.respondWith((async () => {
    const saved = await caches.match(request, { ignoreSearch: true });
    if (!saved) return fetch(request);
    const range = request.headers.get('range');
    return range ? partial(saved, range) : saved;
  })());
});

// Audio and video players ask for a slice of the file at a time.
async function partial(response, range) {
  const data = await response.arrayBuffer();
  const [from, to] = range.replace('bytes=', '').split('-');
  const start = from ? Number(from) : Math.max(0, data.byteLength - Number(to));
  const end = from && to ? Math.min(Number(to), data.byteLength - 1) : data.byteLength - 1;
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${data.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}
