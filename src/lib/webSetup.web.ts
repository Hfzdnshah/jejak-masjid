// Make the web version behave like an app on a phone:
// - fill exactly the screen, no page-level scrolling or rubber-banding sideways,
// - no automatic zoom when tapping a text box (iOS Safari zooms in on inputs under 16px).
//   Pinch zoom stays on, for people who need bigger text.
if (typeof document !== 'undefined') {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement('meta');
    vp.setAttribute('name', 'viewport');
    document.head.appendChild(vp);
  }
  vp.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');

  const style = document.createElement('style');
  style.textContent = `
    html, body, #root { height: 100%; width: 100%; margin: 0; overflow: hidden; overscroll-behavior: none; }
    body { position: fixed; inset: 0; -webkit-text-size-adjust: 100%; }
    input, textarea { font-size: 16px; }
    html { font-synthesis-weight: none; } /* the wordmark font has one weight: don't smear it */
    :focus-visible { outline: 2px solid #0F6B4F !important; outline-offset: 2px; }
    .jm-dialog { width: min(340px, calc(100vw - 48px)); box-sizing: border-box; padding: 20px 0 0; border: 0; border-radius: 14px; background: #fff; color: #1B1B1B; font: 16px/1.4 system-ui, sans-serif; overflow: hidden auto; }
    .jm-dialog::backdrop { background: rgba(14, 23, 41, .5); }
    .jm-dialog h2 { margin: 0 20px; font-size: 18px; }
    .jm-dialog p { margin: 6px 20px 0; color: #6B6B6B; font-size: 15px; }
    .jm-dialog h2 + button, .jm-dialog p + button { margin-top: 18px; }
    .jm-dialog button { display: block; width: 100%; min-height: 48px; padding: 10px 20px; border: 0; border-top: 1px solid #E6E2D8; background: none; color: #0F6B4F; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    .jm-dialog button:active { background: #E3F1EB; }
    .jm-dialog button:focus-visible { outline-offset: -3px; }
  `;
  document.head.appendChild(style);

  // Bold blocky wordmark font for the landing screen.
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Rubik+Mono+One&display=swap';
  document.head.appendChild(font);

  // Add to Home Screen: run full screen like an app.
  for (const [name, content] of [['apple-mobile-web-app-capable', 'yes'], ['mobile-web-app-capable', 'yes'], ['apple-mobile-web-app-title', 'Jejak Masjid']]) {
    const m = document.createElement('meta');
    m.setAttribute('name', name);
    m.setAttribute('content', content);
    document.head.appendChild(m);
  }
}
export {};
