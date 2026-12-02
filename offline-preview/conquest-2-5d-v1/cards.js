export const SYMBOL_LABELS = { infantry: 'Infanterie', cavalry: 'Reiter', artillery: 'Geschütz', wild: 'Joker' };
const ART_LABELS = {classic:SYMBOL_LABELS, fantasy:{infantry:'Oger',cavalry:'Wolfsreiter',artillery:'Katapult',wild:'Joker'}};
const TYPES = ['infantry', 'cavalry', 'artillery'];

export function cardArtForWorld(world) {
  const style=world.presentation?.figureStyle;
  if(style==='fantasy')return 'fantasy';
  if(style==='klassisch')return 'classic';
  // Chips have no character theme. Legacy maps retain their existing symbols.
  return world.presentation?.cardArt==='fantasy'?'fantasy':'classic';
}

export function cardCatalog(world) {
  const names = new Map(world.territories.map(row => [row.id, row.name]));
  const continentNames = new Map((world.continents || []).map(row => [row.id,row.name]));
  const regions = new Map(world.territories.map(row => [row.id,continentNames.get(row.continent)]));
  names.set('joker-1', 'Joker I'); names.set('joker-2', 'Joker II');
  const symbols = world.cardSymbols || Object.fromEntries(world.territories.map((row, index) => [row.id, TYPES[index % 3]]));
  const labels=ART_LABELS[cardArtForWorld(world)];
  return Object.entries(symbols).map(([id, symbol]) => ({ id, name: names.get(id), symbol, type: labels[symbol], continentName: regions.get(id) || null }));
}

export function isCardSet(cards) {
  if (cards.length !== 3 || new Set(cards.map(card => card.id)).size !== 3) return false;
  if (cards.some(card => !SYMBOL_LABELS[card.symbol])) return false;
  const normal = cards.filter(card => card.symbol !== 'wild').map(card => card.symbol);
  return new Set(normal).size === 1 || new Set(normal).size === normal.length;
}

// One illustrated card face for rewards, compact hands and expanded hands.
const ART = {classic: {infantry:'infantry',cavalry:'cavalry',artillery:'artillery'},
  fantasy: {infantry:'ogre',cavalry:'wolf-rider',artillery:'war-catapult'}};
function symbolImage(symbol, artSet) {
  const image=document.createElement('img');
  image.src=new URL(`./ui/cards/${artSet}/${ART[artSet][symbol]}.png`,import.meta.url).href;
  image.alt=ART_LABELS[artSet][symbol];image.draggable=false;
  return image;
}

export function createCountryCard(card, { owned = false, ownerName = null, ownerColor = null, artSet = 'classic' } = {}) {
  if (!ART[artSet]) artSet = 'classic';
  const symbol = card.symbol || Object.keys(SYMBOL_LABELS).find(key => Object.values(ART_LABELS).some(labels=>labels[key]===card.type));
  const typeName=ART_LABELS[artSet][symbol];
  const article = document.createElement('article');
  article.className = 'country-card';
  article.dataset.cardId = card.id;
  article.dataset.symbol = symbol;
  article.dataset.owned = String(owned && symbol !== 'wild');
  if (ownerColor) article.style.setProperty('--card-owner', ownerColor);
  const title = document.createElement('h3');
  title.textContent = card.name;
  const face = document.createElement('div');
  face.className = 'country-card-symbol' + (symbol === 'wild' ? ' joker-symbols' : '');
  face.append(...(symbol === 'wild' ? TYPES : [symbol]).map(key => symbolImage(key,artSet)));
  const type = document.createElement('p');
  type.className = 'country-card-type';
  type.textContent = typeName;
  const region=document.createElement('span');region.className='country-card-region';
  region.textContent=symbol==='wild'?'Ersetzt jedes Symbol':card.continentName || 'Länderkarte';
  const brand = document.createElement('small');
  brand.textContent = 'stormseed´s conquest';
  const ownership = document.createElement('div');
  ownership.className = 'country-card-ownership';
  const status = symbol === 'wild' ? 'Joker · kein eigenes Gebiet'
    : owned ? 'Dein Gebiet' : ownerName ? 'Gebiet von ' + ownerName : 'Kein eigenes Gebiet';
  const label = document.createElement('strong'); label.textContent = status;
  ownership.append(label);
  if (owned && symbol !== 'wild') {
    const bonus = document.createElement('span'); bonus.className = 'country-card-bonus';
    bonus.textContent = '+2 hier beim Eintausch';
    ownership.append(bonus);
  }
  article.setAttribute('aria-label', `${card.name} – ${typeName} – ${status}${owned && symbol !== 'wild' ? ' – automatisch +2 Einheiten hier beim Eintausch' : ''}`);
  article.append(title, face, type, region, ownership, brand);
  return article;
}
