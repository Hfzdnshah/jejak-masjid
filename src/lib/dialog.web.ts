import type { Choice } from './dialog';
import { line, T } from './i18n';
import { theme } from './store';

// react-native-web's Alert does nothing, so the web uses the browser's own <dialog>:
// it traps focus, closes on Escape, and every choice is a real button.
export function ask(title: string, message?: string, choices?: Choice[]) {
  const box = document.createElement('dialog');
  box.className = 'jm-dialog';
  const h = document.createElement('h2');
  h.textContent = title;
  h.id = `jm-dialog-${Date.now()}`;
  box.setAttribute('aria-labelledby', h.id);
  box.append(h);
  if (message) {
    const p = document.createElement('p');
    p.textContent = message;
    box.append(p);
  }
  const list: Choice[] = choices?.length ? choices : [{ text: line(T.close) }];
  // Cancel goes last, closest to the thumb, whatever order the caller used.
  for (const c of [...list.filter((x) => x.style !== 'cancel'), ...list.filter((x) => x.style === 'cancel')]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.text;
    if (c.style === 'destructive') b.style.color = theme.danger;
    if (c.style === 'cancel') b.style.fontWeight = '400';
    b.onclick = () => { box.close(); c.onPress?.(); };
    box.append(b);
  }
  box.addEventListener('close', () => box.remove());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // tap outside
  document.body.append(box);
  box.showModal();
}
