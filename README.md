# Bosoo: learn Mongolian calligraphy

A five-page website and installable web app (PWA). Built with HTML, CSS, Bootstrap 5.3.3 and plain JavaScript.
There is no build step: edit the files and publish them.

## Files

| File or folder | What it holds |
| --- | --- |
| `index.html`, `getting-started.html`, `tutorial.html`, `practice.html`, `tips.html` | The five pages |
| `css/style.css` | Colors, fonts, layout. The palette is at the top, under `:root` |
| `js/brush.js` | The brush: stroke shapes and the code that draws them |
| `js/app.js` | Offline status, install button, audio, checklists |
| `js/tutorial.js` | Animated strokes and the step-by-step word |
| `js/practice.js` | Tracing pad and its score, quiz, word gallery |
| `images/`, `icons/` | Illustrations, annotated diagram, app icons (192 and 512) |
| `audio/`, `video/` | Narration, video lesson, captions |
| `manifest.json`, `service-worker.js` | The PWA parts |
| `practice-sheet.pdf` | Printable tracing sheet |

## Try it on your computer

Install the **Live Server** extension in VS Code, right-click `index.html` and choose **Open with Live Server**.
Opening the file directly also shows the pages, but offline saving only works from a server or a published site.

## Publish on GitHub Pages

1. Create a public repository on GitHub, for example `bosoo`.
2. Upload everything in this folder. `index.html` must be at the top level, not inside another folder.
3. Open **Settings**, then **Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute or two the site is at `https://YOUR-USERNAME.github.io/bosoo/`.

**After any later change**, raise `VERSION` in `service-worker.js` by one. Otherwise returning visitors keep the old files.
If you add a file, add its name to the `CORE` or `MEDIA` list there too.

## Test offline and install

1. Open the published site in Chrome and wait until the footer says it is saved on this device.
2. Press F12, open **Application**, then **Service workers**, and tick **Offline**.
3. Reload and visit every page. Play the video.
4. Untick Offline. Use the install icon in the address bar and open the app. It should have its own window with no address bar.

## Easy changes to make yourself

- **Boldness of the brush:** `WEIGHT` near the top of `js/brush.js`. Try 0.8 or 1.4.
- **Colors:** the `:root` block in `css/style.css`.
- **Quiz questions:** the `QUIZ` list in `js/practice.js`. The first option is always the correct one.
- **Words:** the `WORDS` list in `js/practice.js`, and the matching button in `practice.html`.
- **Your own video:** save it as `video/six-strokes.mp4`, and update `video/six-strokes.vtt` to match.

## Credits

Bootstrap (MIT). Alegreya, Alegreya Sans and Noto Sans Mongolian (SIL Open Font License).
History and stroke names: UNESCO and Wikipedia, linked on the Tips page.
Narration: Kokoro text-to-speech, an AI voice.
