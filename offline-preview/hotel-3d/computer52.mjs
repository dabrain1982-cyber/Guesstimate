// One deterministic policy over public board information. No dice or future draws.
import {BUILD_RULES,LAND_PRICES,FIELDS,FIELD_COUNT,HOTEL_BY_ID,nightRate} from './drive-core.mjs';

export function computerReserve(game,seat=1){
  const here=game.cars[seat].field;let danger=0;
  for(let n=1;n<=6;n++){const id=game.bays[(here+n)%FIELD_COUNT],p=id&&game.properties[id];if(p&&p.owner!==seat&&p.owner!==null)danger=Math.max(danger,nightRate(id,p));}
  return Math.max(1500,Math.min(3500,danger*3));
}
export function computerBookValue(game,id){
  const p=game.properties[id],rule=BUILD_RULES[id];
  return LAND_PRICES[id]+rule.buildings.slice(0,p.buildings).reduce((a,b)=>a+b,0)+(p.facilities?rule.facilities:0);
}
export function computerBid(game,id,buyer=1){
  if(!game.properties[id]||game.properties[id].owner===buyer)return null;
  const cash=game.cash[buyer],reserve=Math.min(500,computerReserve(game,buyer));
  const bid=Math.floor(Math.min(computerBookValue(game,id)*.55,cash-reserve));
  return bid>=100?bid:null;
}
export function computerSaleHotel(game,seat=1){
  return game.ownedHotels(seat).map(h=>{const p=game.properties[h.id],entrances=Object.values(game.bays).filter(id=>id===h.id).length;return {id:h.id,income:p.buildings?nightRate(h.id,p)*(1+entrances):0,value:computerBookValue(game,h.id)};})
    .sort((a,b)=>a.income-b.income||a.value-b.value||a.id.localeCompare(b.id))[0]?.id??null;
}
export function chooseComputerAction(game,seat=1){
  if(game.active!==seat||game.phase==='gameover'||game.winner!==null&&game.phase!=='reception')return null;
  const action=(kind,details={},message='')=>({kind,...details,message,revision:game.revision});
  if(game.phase==='ready'&&game.canRoll)return action('roll',{},'Blau würfelt.');
  if(game.phase==='reception'){
    if(game.stay?.status==='awaiting')return action('nights',{},'Blau würfelt die Übernachtungen.');
    if(['paid','own','insolvent'].includes(game.stay?.status))return action('finish',{},'Blau kehrt ins Cabrio zurück.');
    return null; // A human must supply their own auction bid.
  }
  if(game.phase!=='arrived'||!game.canEndTurn)return null;
  const cash=game.cash[seat],reserve=computerReserve(game,seat);
  const bay=(kind)=>game.bayOffers(kind).filter(o=>o.price===0||cash-o.price>=500)
    .sort((a,b)=>nightRate(b.hotel,game.properties[b.hotel])-nightRate(a.hotel,game.properties[a.hotel])||a.price-b.price)[0];
  const freeBay=bay('free');
  if(freeBay)return action('bay',{hotel:freeBay.hotel,field:freeBay.fields[0],bayKind:'free'},`Blau legt eine kostenlose Haltebucht für ${HOTEL_BY_ID[freeBay.hotel].name} an.`);
  const free=FIELDS[game.cars[seat].field].type==='freeBuild',builds=[];
  for(const offer of game.constructionOffers()){
    const p=game.properties[offer.hotel],rule=BUILD_RULES[offer.hotel];
    for(let count=1;count<=(free?1:offer.remaining);count++){
      const q=game.quoteBuild(offer.hotel,count);if(!q.ok||(!q.free&&q.maxCost>cash-reserve))continue;
      const old=p.buildings?nightRate(offer.hotel,p):0;
      const next=q.kind==='facilities'?{...p,facilities:true}:{...p,buildings:p.buildings+count};
      const gain=nightRate(offer.hotel,next)-old,coverage=1+Object.values(game.bays).filter(id=>id===offer.hotel).length;
      builds.push({hotel:offer.hotel,count,free:q.free,score:q.free?gain*coverage+q.baseCost*.04:gain*coverage/Math.max(1,q.baseCost)});
    }
  }
  builds.sort((a,b)=>b.score-a.score||a.count-b.count||a.hotel.localeCompare(b.hotel));
  if(free&&builds.length){const b=builds[0];return action('build',{hotel:b.hotel,count:b.count},`Blau nutzt die Gratisphase für ${HOTEL_BY_ID[b.hotel].name}.`);}
  const owned=game.ownedHotels(seat).length;
  const offers=game.purchaseOffers().filter(o=>o.available&&o.price<=cash-reserve&&owned<3)
    .map(o=>({...o,score:nightRate(o.id,{buildings:1,facilities:false})/(o.price+BUILD_RULES[o.id].buildings[0])}))
    .sort((a,b)=>b.score-a.score||a.price-b.price);
  if(offers.length){const o=offers[0];return action('buy',{hotel:o.id},`Blau ${o.takeover?'übernimmt':'kauft'} ${HOTEL_BY_ID[o.id].name}.`);}
  const paidBay=bay('townHall');
  if(paidBay)return action('bay',{hotel:paidBay.hotel,field:paidBay.fields[0],bayKind:'townHall'},`Blau kauft eine Haltebucht für ${HOTEL_BY_ID[paidBay.hotel].name}.`);
  const facilities=game.facilityOffers().filter(o=>o.available&&cash-o.cost>=reserve)
    .sort((a,b)=>(nightRate(b.hotel,{...game.properties[b.hotel],facilities:true})-nightRate(b.hotel,game.properties[b.hotel]))/b.cost-(nightRate(a.hotel,{...game.properties[a.hotel],facilities:true})-nightRate(a.hotel,game.properties[a.hotel]))/a.cost);
  if(facilities.length)return action('facility',{hotel:facilities[0].hotel},`Blau baut die Freizeitanlage von ${HOTEL_BY_ID[facilities[0].hotel].name}.`);
  if(builds.length){const b=builds[0];return action('build',{hotel:b.hotel,count:b.count},`Blau beantragt den Ausbau von ${HOTEL_BY_ID[b.hotel].name}.`);}
  return action('end',{},game.lastRoll===6?'Blau beginnt seinen Zusatzug.':'Blau beendet seinen Zug.');
}

// No timeouts survive a load/toggle. A state revision can be committed only once.
export function createComputerPacer(){
  let current='',due=0,committed='';
  return {
    reset(){current='';due=0;committed='';},
    ready(now,key,blocked,delay=1100){
      if(blocked){current='';due=0;return false;}
      if(key===committed)return false;
      if(current!==key){current=key;due=now+delay;return false;}
      return now>=due;
    },
    commit(key){committed=key;current='';due=0;}
  };
}
