import type { Choice } from './dialog';

// react-native-web's Alert does nothing, so the web uses the browser's own dialogs:
// a message alone -> alert; one action + Cancel -> confirm; a menu -> numbered prompt.
export function ask(title: string, message?: string, choices?: Choice[]) {
  const text = message ? `${title}\n\n${message}` : title;
  const actions = (choices ?? []).filter((c) => c.style !== 'cancel');
  if (actions.length === 0) {
    window.alert(text);
    return;
  }
  if (actions.length === 1) {
    if (window.confirm(`${text}\n\n→ ${actions[0].text}?`)) actions[0].onPress?.();
    return;
  }
  const menu = actions.map((c, i) => `${i + 1}. ${c.text}`).join('\n');
  const pick = window.prompt(`${text}\n\n${menu}\n\n(1-${actions.length})`);
  const n = Number(pick);
  if (Number.isInteger(n) && n >= 1 && n <= actions.length) actions[n - 1].onPress?.();
}
