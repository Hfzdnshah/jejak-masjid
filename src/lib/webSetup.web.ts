// Make the web version behave like an app on a phone:
// - fill exactly the screen, no page-level scrolling or rubber-banding sideways,
// - no automatic zoom when tapping a text box (iOS Safari zooms in on small inputs).
if (typeof document !== 'undefined') {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement('meta');
    vp.setAttribute('name', 'viewport');
    document.head.appendChild(vp);
  }
  vp.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover');

  const style = document.createElement('style');
  style.textContent = `
    html, body, #root { height: 100%; width: 100%; margin: 0; overflow: hidden; overscroll-behavior: none; }
    body { position: fixed; inset: 0; -webkit-text-size-adjust: 100%; }
    input, textarea { font-size: 16px; }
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
