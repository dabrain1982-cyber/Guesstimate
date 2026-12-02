import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardCatalog, cardArtForWorld, isCardSet, createCountryCard } from './cards.js';

const world = JSON.parse(readFileSync(new URL('./assets/world.json', import.meta.url), 'utf8'));
const cards = cardCatalog(world);
test('All 42 countries keep a stable symbol, with two distinct wildcard cards', () => {
  assert.equal(cards.length, 44);
  assert.equal(new Set(cards.map(card => card.id)).size, 44);
  assert.deepEqual(['infantry', 'cavalry', 'artillery', 'wild'].map(symbol => cards.filter(card => card.symbol === symbol).length), [14, 14, 14, 2]);
  assert.equal(cards.find(card => card.id === 'japan').symbol, 'artillery');
});
test('Selection accepts three equal, three distinct and matching wildcard sets', () => {
  const group = symbol => cards.filter(card => card.symbol === symbol);
  for (const symbol of ['infantry', 'cavalry', 'artillery']) {
    assert.ok(isCardSet(group(symbol).slice(0, 3)));
    assert.ok(isCardSet([...group(symbol).slice(0, 2), group('wild')[0]]));
    assert.ok(isCardSet([group(symbol)[0], ...group('wild')]));
  }
  assert.ok(isCardSet(['infantry', 'cavalry', 'artillery'].map(symbol => group(symbol)[0])));
  assert.ok(isCardSet(['infantry', 'cavalry', 'wild'].map(symbol => group(symbol)[0])));
});
test('Duplicate cards and a non-matching mixed set cannot be selected as a set', () => {
  const infantry = cards.filter(card => card.symbol === 'infantry');
  const cavalry = cards.find(card => card.symbol === 'cavalry');
  assert.equal(isCardSet([infantry[0], infantry[0], infantry[0]]), false);
  assert.equal(isCardSet([infantry[0], infantry[1], cavalry]), false);
  assert.equal(isCardSet(infantry.slice(0, 2)), false);
});

test('Mixed map/figure choices combine the real countries with the selected troop symbols',()=>{
  for(const file of ['world.json','worlds/fantasy-v1.json','worlds/sturmreiche-54.json','worlds/sturmreiche-60.json']){
    const source=JSON.parse(readFileSync(new URL('../../static/conquest/'+file,import.meta.url)));
    const ids=Object.keys(source.cardSymbols);
    for(const style of ['fantasy','klassisch']){
      const selected={...source,presentation:{...source.presentation,figureStyle:style}},catalog=cardCatalog(selected);
      assert.equal(cardArtForWorld(selected),style==='fantasy'?'fantasy':'classic');
      assert.deepEqual(catalog.map(card=>card.id),ids);
      for(const row of source.territories){
        const card=catalog.find(c=>c.id===row.id);
        assert.equal(card.name,row.name);assert.equal(card.symbol,source.cardSymbols[row.id]);
        assert.equal(card.continentName,source.continents.find(c=>c.id===row.continent).name);
      }
      const infantry=catalog.filter(c=>c.symbol==='infantry');
      assert.equal(infantry[0].type,style==='fantasy'?'Oger':'Infanterie');
      assert.ok(isCardSet(infantry.slice(0,3)));
    }
  }
});

test('Cards distinguish owned countries, opponents and jokers with an explicit bonus',()=>{
  const saved=globalThis.document;
  class Element {
    constructor(){this.children=[];this.dataset={};this.attributes=new Map();this.style={setProperty(){}};this.classList={add(){}};this.textContent='';this.className='';}
    append(...children){this.children.push(...children);}
    setAttribute(key,value){this.attributes.set(key,value);}
  }
  globalThis.document={createElement:()=>new Element(),createElementNS:()=>new Element()};
  const text=element=>element.textContent+' '+element.children.map(text).join(' ');
  try{
    const card=cards.find(row=>row.id==='alaska');
    const own=createCountryCard(card,{owned:true,ownerName:'Stormseed',bonusAvailable:true});
    assert.ok(own.children.find(e=>e.className==='country-card-symbol').children[0].src.endsWith('/ui/cards/classic/infantry.png'));
    assert.ok(!own.children.some(e=>e.className==='country-card-map'));
    assert.equal(own.dataset.owned,'true');assert.match(text(own),/Dein Gebiet/);assert.match(text(own),/\+2 hier beim Eintausch/);
    const other=createCountryCard(card,{ownerName:'Robin'});
    assert.equal(other.dataset.owned,'false');assert.match(text(other),/Gebiet von Robin/);assert.doesNotMatch(text(other),/\+2/);
    const spent=createCountryCard(card,{owned:true,bonusAvailable:false});
    assert.match(text(spent),/\+2 hier beim Eintausch/);assert.doesNotMatch(text(spent),/genutzt|wählbar/);
    const joker=createCountryCard(cards.find(row=>row.id==='joker-1'),{owned:true,bonusAvailable:true});
    assert.equal(joker.dataset.owned,'false');assert.doesNotMatch(text(joker),/\+2/);
    // Both old server payloads and freshly drawn rewards still carry classic
    // type captions; the selected card art must give them the correct labels.
    const fantasy=createCountryCard(card,{owned:true,artSet:'fantasy'});
    assert.equal(fantasy.children[0].textContent,'Alaska');
    assert.match(text(fantasy),/Oger/);assert.doesNotMatch(text(fantasy),/Infanterie/);
    assert.match(fantasy.attributes.get('aria-label'),/Alaska – Oger/);
    const picture=fantasy.children.find(e=>e.className==='country-card-symbol').children[0];
    assert.ok(picture.src.endsWith('/ui/cards/fantasy/ogre.png'));assert.equal(picture.alt,'Oger');
    const fantasyJoker=createCountryCard(cards.find(row=>row.id==='joker-1'),{artSet:'fantasy'});
    assert.deepEqual(fantasyJoker.children.find(e=>e.className.includes('joker-symbols')).children.map(e=>e.alt),['Oger','Wolfsreiter','Katapult']);
  }finally{globalThis.document=saved;}
});
