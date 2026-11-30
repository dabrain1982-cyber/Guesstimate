// One confirmation and request path for the lobby and the in-game menu.
export const confirmations = {
  restart: 'Partie wirklich neu beginnen? Ihr kehrt mit denselben Mitspielern und Farben in die Lobby zurück. Die bisherige Partie wird vorher gesichert.',
  close: 'Lobby wirklich für alle beenden? Danach könnt ihr eine neue Lobby erstellen. Eine vorhandene Sicherung bleibt erhalten.',
};
export function confirmAction(name, ask = message => window.confirm(message)) {
  return !confirmations[name] || ask(confirmations[name]);
}
export async function postAction(page, name) {
  const form = new FormData();
  form.set('csrf_token', page.dataset.csrf);
  form.set('command', name);
  const response = await fetch(page.dataset.actionUrl, {method:'POST', body:form});
  const result = await response.json();
  if (!response.ok || result.error) throw Error(result.error || 'Die Aktion konnte nicht ausgeführt werden.');
  return result;
}
