const FIGURES = {
  infantry: {name:'Oger',url:new URL('../../../static/conquest/ui/cards/fantasy/ogre.png',import.meta.url).href},
  cavalry: {name:'Wolfsreiter',url:new URL('../../../static/conquest/pieces/fantasy/wolf-rider-v1.png',import.meta.url).href},
  artillery: {name:'Katapult',url:new URL('../../../static/conquest/ui/cards/fantasy/war-catapult.png',import.meta.url).href},
};

export function figureForTroops(count) {
  if(!Number.isInteger(count)||count<0)throw Error('Ungültige Truppenstärke.');
  return count===0?null:count<=4?'infantry':count<=9?'cavalry':'artillery';
}

export function mountPieceFigure(button, count) {
  button.classList.add('figure-marker');
  const image=document.createElement('img');image.className='piece-figure';
  image.alt='';image.draggable=false;
  const flag=document.createElement('span');flag.className='piece-flag';flag.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.className='piece-count';
  button.replaceChildren(image,flag,label);
  setPieceCount(button,count);
}

export function setPieceCount(button,count) {
  const image=button.querySelector('.piece-figure');
  if(image) {
    const symbol=figureForTroops(count),figure=FIGURES[symbol];
    image.hidden=!figure;
    button.querySelector('.piece-flag').hidden=!figure;
    if(figure&&button.dataset.figure!==symbol)image.src=figure.url;
    button.dataset.figure=symbol||'';
  }
  const label=button.querySelector('.piece-count');
  if(label)label.textContent=String(count);
  else button.textContent=String(count);
}
