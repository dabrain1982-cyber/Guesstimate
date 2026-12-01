// Public account identity, kept outside the unchanged two-seat rules and AI.
const room = globalThis.HOTEL_ROOM;
const players = room?.players ?? [];
export function playerName(seat) {
  return players.find(player => player.seat === seat)?.name ?? (seat === 0 ? 'Spieler 1' : 'Computer');
}
export function playerMarkup(seat) {
  return playerName(seat).replace(/[&<>"']/g, character =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
}
export function playerText(text) {
  return String(text).replace(/\b(Rot|Blau)(s)?\b/g, (_, color, possessive) =>
    playerName(color === 'Rot' ? 0 : 1) + (possessive ? 's' : ''));
}
export function purchaseRows(game) {
  return game.phase === 'arrived' && !game.boughtThisTurn ? game.purchaseOffers() : [];
}
export function mountPlayers() {
  for (const [seat,color] of [[0,'red'],[1,'blue']]) {
    const player = players.find(player => player.seat === seat);
    const name = document.getElementById(`player-${color}-name`);
    name.textContent = playerName(seat);
    name.hidden = seat === 1 && !room;
    const frame = document.getElementById(`player-${color}-avatar`);
    if (!player?.portrait) continue;
    const image = document.createElement('img');
    image.src = player.portrait.url;
    image.alt = player.portrait.alt;
    const crop = player.portrait.head_crop ?? player.portrait.crop;
    image.style.width = `${crop.scale * 100}%`;
    image.style.top = `${crop.top}%`;
    image.style.left = `${crop.left ?? (100 - crop.scale * 100)/2}%`;
    frame.replaceChildren(image);
    frame.hidden = false;
    frame.setAttribute('aria-label', `Avatar von ${playerName(seat)}`);
  }
}
