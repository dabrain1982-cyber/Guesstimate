// Physical denominations, independent of card symbols and combat rules.
export const PIECE_VALUES = Object.freeze({infantry:1,cavalry:5,artillery:10});

export function armyComposition(count) {
  if(!Number.isSafeInteger(count)||count<0)throw new Error('Ungültige Truppenstärke.');
  let remainder=count;
  return ['artillery','cavalry','infantry'].flatMap(type=>{
    const quantity=Math.floor(remainder/PIECE_VALUES[type]);
    remainder%=PIECE_VALUES[type];
    return quantity?[{type,value:PIECE_VALUES[type],quantity}]:[];
  });
}

export function armyDescription(count,style='fantasy') {
  const names=style==='klassisch'?{infantry:'Musketier',cavalry:'Reiter',artillery:'Kanone'}:{infantry:'Oger',cavalry:'Wolfsreiter',artillery:'Katapult'};
  return armyComposition(count).map(({type,quantity})=>`${quantity} ${quantity!==1&&style==='klassisch'?(type==='artillery'?'Kanonen':type==='infantry'?'Musketiere':names[type]):type==='artillery'&&quantity!==1?'Katapulte':names[type]}`).join(' + ');
}

export function formationSlots(count) {
  if(!Number.isSafeInteger(count)||count<0)throw new Error('Ungültige Figurenzahl.');
  const columns=Math.min(count<=4?2:3,count),rows=Math.ceil(count/Math.max(1,columns));
  const spacing=.375,scale=Math.min(1,1.8/Math.max(1,rows));
  const firstRow=count%columns||columns;
  return Array.from({length:count},(_,i)=>{
    const row=i<firstRow?0:1+Math.floor((i-firstRow)/columns),inRow=row===0?firstRow:columns;
    const column=row===0?i:(i-firstRow)%columns;
    return {x:(column-(inRow-1)/2)*spacing*scale,z:(row-(rows-1)/2)*.33*scale,scale};
  });
}
