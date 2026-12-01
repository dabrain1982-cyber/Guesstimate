// Classic MB plan, traced from the 1986 board photograph. Coordinates are
// reference pixels (563 x 440), not world metres. Index 0 is the arrow/start
// space; 1..31 are the remaining spaces. The original has no printed numbers.
export const BOARD = Object.freeze({ edition: 'MB 1986 · klassische Feldfolge', scale: .26, width: 563, height: 440 });
export const toWorld = ([x, z], y = 0) => [(x - 281) * BOARD.scale, y, (z - 220) * BOARD.scale];
export const FIELD_TYPES = Object.freeze({
  buy: { title: 'Grundstück kaufen', short: 'KAUF', color: '#66d7cf' },
  build: { title: 'Baugenehmigung', short: 'BAU', color: '#fca6c6' },
  freeBuild: { title: 'Eine Bauphase gratis', short: 'FREIBAU', color: '#ffe177' },
  freeEntrance: { title: 'Eine Haltebucht gratis', short: 'BUCHT', color: '#b9a6ff' },
});
export const HOTELS = Object.freeze([
  { id: 'fujiyama', name: 'Fujiyama', color: '#f5a8ad', interior: true, label: [420,300], buildings: [[390,264],[419,280],[449,261]], polygon: [[364,321],[369,288],[376,260],[390,245],[416,235],[450,235],[476,235],[501,240],[501,267],[491,293],[472,316],[450,331],[424,333],[392,326]] },
  { id: 'boomerang', name: 'Boomerang', color: '#ffb66f', interior: false, label: [459,409], buildings: [[503,389]], polygon: [[380,361],[410,369],[447,369],[483,359],[513,338],[533,310],[539,279],[552,281],[552,430],[377,430]] },
  { id: 'president', name: 'President', color: '#9fa7dd', interior: false, label: [137,367], buildings: [[47,356],[51,392],[88,392],[126,392]], polygon: [[10,190],[26,192],[27,215],[31,241],[46,265],[72,283],[100,293],[142,295],[178,305],[203,324],[229,348],[254,359],[273,363],[271,430],[10,430]] },
  { id: 'royal', name: 'Royal', color: '#7acb83', interior: true, label: [143,232], buildings: [[128,183],[163,180],[160,204],[193,207]], polygon: [[75,164],[92,150],[119,143],[150,151],[181,161],[209,170],[215,187],[211,215],[206,246],[209,265],[185,273],[153,263],[117,260],[92,258],[74,249],[62,231],[60,207],[63,185]] },
  { id: 'waikiki', name: 'Waikiki', color: '#ffe08a', interior: false, label: [117,79], buildings: [[43,91],[60,68],[79,46],[111,33],[157,46]], polygon: [[10,10],[185,10],[178,35],[179,62],[193,89],[218,108],[223,143],[184,132],[145,116],[118,110],[86,117],[65,132],[47,157],[29,185],[10,190]] },
  { id: 'tajMahal', name: 'Taj Mahal', color: '#c9a3a5', interior: false, label: [259,105], buildings: [[230,61],[258,44],[281,63]], polygon: [[185,10],[355,10],[359,23],[336,36],[314,62],[307,80],[307,120],[298,142],[283,151],[255,145],[223,136],[222,111],[197,91],[180,63],[177,35]] },
  { id: 'safari', name: 'Safari', color: '#e6c98d', interior: false, label: [485,112], buildings: [[506,33],[534,72],[534,115]], polygon: [[355,10],[552,10],[552,153],[474,153],[474,181],[454,176],[444,163],[444,122],[444,90],[438,65],[422,42],[397,26],[374,23],[359,25]] },
  { id: 'etoile', name: "L’Étoile", color: '#e3dfd3', interior: true, label: [279,257], buildings: [[249,218],[238,256],[272,292],[319,270],[319,235]], polygon: [[213,183],[246,181],[278,190],[306,176],[334,144],[342,91],[346,75],[362,65],[384,67],[404,85],[408,108],[408,144],[413,175],[427,195],[450,211],[470,217],[479,223],[445,222],[414,223],[389,234],[370,249],[360,274],[352,299],[348,316],[332,315],[316,318],[289,332],[274,334],[256,324],[237,306],[219,283],[210,266],[215,230],[220,207]] },
].map(hotel => Object.freeze(hotel)));
export const HOTEL_BY_ID = Object.freeze(Object.fromEntries(HOTELS.map(h => [h.id, h])));

// Left/right are seen from the driver's direction, not from the top-down map.
// null means no hotel frontage (bank, town hall, water, parking).
const rows = [
  [496,208,'freeBuild',null,null],
  [519,256,'buy',null,'fujiyama'],
  [513,297,'build','boomerang','fujiyama'],
  [486,330,'buy','boomerang','fujiyama'],
  [451,346,'build','boomerang','fujiyama'],
  [408,348,'buy','boomerang','fujiyama'],
  [369,334,'freeEntrance',null,'fujiyama'],
  [328,330,'buy',null,'etoile'],
  [289,347,'build',null,'etoile'],
  [249,339,'build','president','etoile'],
  [217,312,'freeBuild','president','etoile'],
  [184,289,'build','president','royal'],
  [141,277,'buy','president','royal'],
  [99,277,'build','president','royal'],
  [66,259,'buy','president','royal'],
  [45,231,'build','president','royal'],
  [42,201,'buy',null,'royal'],
  [51,166,'buy','waikiki','royal'],
  [78,135,'build','waikiki','royal'],
  [119,125,'freeEntrance','waikiki','royal'],
  [161,135,'buy','waikiki','royal'],
  [204,149,'build','waikiki','royal'],
  [246,163,'build','tajMahal','etoile'],
  [286,169,'buy','tajMahal','etoile'],
  [316,143,'build','tajMahal','etoile'],
  [325,99,'freeBuild','tajMahal',null],
  [335,55,'buy','tajMahal',null],
  [383,43,'buy','safari',null],
  [421,73,'buy','safari',null],
  [426,119,'build','safari',null],
  [432,161,'freeEntrance','safari',null],
  [453,192,'buy','safari',null],
];
export const FIELDS = Object.freeze(rows.map(([x,z,type,left,right], index) => Object.freeze({ index, point: [x,z], type, left, right })));
export const FIELD_COUNT = FIELDS.length;
export const LANDMARKS = Object.freeze([
  { id: 'bank', name: 'Bank', point: [313,390], afterField: 6, beforeField: 7, text: 'Beim Vorbeifahren: 2.000 von der Bank.' },
  { id: 'townHall', name: 'Rathaus', point: [374,111], afterField: 26, beforeField: 27, text: 'Beim Vorbeifahren: Haltebuchten kaufen.' },
]);
export const START_BAYS = Object.freeze([[534,168],[517,168]]);
export const fieldName = index => index === 0 ? 'Startfeld' : `Feld ${index}`;
export const frontage = field => ['left', 'right'].flatMap(side => field[side] ? [{ side, hotel: field[side] }] : []);
export const buyableHotels = field => field.type === 'buy' ? frontage(field).map(x => x.hotel) : [];
export function crossingLandmarks(from, steps) {
  return LANDMARKS.filter(mark => {
    const delta = ((mark.afterField + .5 - from) % FIELD_COUNT + FIELD_COUNT) % FIELD_COUNT;
    return delta > 0 && delta <= steps;
  });
}

export const wrap = (value, count = FIELD_COUNT) => ((value % count) + count) % count;
export const ease = t => { const x = Math.max(0, Math.min(1, t)); return x * x * x * (10 + x * (-15 + 6 * x)); };
export const easeVelocity = t => { const x = Math.max(0, Math.min(1, t)); return 30 * x * x * (1 - x) * (1 - x); };

/** Preview-only movement: absolute time, exact field stops, no personal game state. */
export class Drive {
  constructor() { this.reset(); }
  reset() { this.field = 0; this.from = 0; this.steps = 0; this.rolledSteps = 0; this.started = 0; this.duration = 0; this.moving = false; this.pausedAt = null; this.departed = false; this.firstTrip = true; }
  start(steps, now, occupied = []) {
    if (this.moving) return false;
    if (!Number.isInteger(steps) || steps < 1 || steps > 6 || !Number.isFinite(now)) throw new RangeError('Invalid preview move');
    this.firstTrip = !this.departed;
    this.departed = true;
    this.from = this.field;
    this.rolledSteps = steps;
    while (occupied.includes(wrap(this.from + steps))) steps++;
    this.steps = steps;
    this.started = now;
    this.duration = 1800 + steps * 950;
    this.pausedAt = null;
    this.moving = true;
    return true;
  }
  pause(now) { if (this.moving && this.pausedAt === null) this.pausedAt = now; }
  resume(now) { if (this.pausedAt !== null) { this.started += now - this.pausedAt; this.pausedAt = null; } }
  sample(now) {
    if (!this.moving) return { field: this.field, progress: 1, velocity: 0, moving: false, paused: false };
    const time = this.pausedAt ?? now;
    const t = Math.max(0, Math.min(1, (time - this.started) / this.duration));
    const field = this.from + this.steps * ease(t);
    if (t === 1) { this.field = wrap(this.from + this.steps); this.moving = false; this.pausedAt = null; }
    return { field, progress: t, velocity: this.pausedAt === null && this.moving ? this.steps * easeVelocity(t) / (this.duration / 1000) : 0, moving: this.moving, paused: this.pausedAt !== null };
  }
}

/** Two simulated seats in one browser; this is not the multiplayer authority. */
export class TwoCarPreview {
  constructor() { this.reset(); }
  reset() {
    this.cars = [new Drive(), new Drive()];
    // Both cars begin in their separate off-road parking bays.
    this.active = 0;
    this.completed = [0, 0];
  }
  get busy() { return this.cars.some(car => car.moving); }
  get windshieldSeat() { return this.active === 0 ? null : this.active; }
  switchTurn() {
    if (this.busy) return false;
    this.active = 1 - this.active;
    return true;
  }
  start(steps, now) {
    if (this.busy) return false;
    const occupied = this.cars.filter((car, seat) => seat !== this.active && car.departed).map(car => car.field);
    return this.cars[this.active].start(steps, now, occupied);
  }
  pause(now) { this.cars.forEach(car => car.pause(now)); }
  resume(now) { this.cars.forEach(car => car.resume(now)); }
  sample(now) {
    return this.cars.map((car, seat) => {
      const moving = car.moving;
      const sample = car.sample(now);
      if (moving && !sample.moving) this.completed[seat]++;
      return sample;
    });
  }
}

// Land and compulsory-purchase prices from the original MB title deeds.
export const LAND_PRICES = Object.freeze({ fujiyama:1000, boomerang:500, president:3500, royal:2500, waikiki:2500, tajMahal:1500, safari:2000, etoile:3000 });
export const STARTING_CASH = 12000;
export const BANK_INCOME = 2000;

/** Local two-seat test game. Money here is game money, not platform currency. */
export class HotelPurchaseGame extends TwoCarPreview {
  reset() {
    super.reset();
    this.cash=[STARTING_CASH,STARTING_CASH];
    this.properties=Object.fromEntries(HOTELS.map(h=>[h.id,{owner:null,buildings:0,acquiredTurn:null}]));
    this.phase='ready';this.turnNumber=1;this.boughtThisTurn=false;
    this.lastRoll=0;this.bankPaid=false;this.revision=0;this.ledger=[];
    this.lastEvent='Du und Blau starten mit je 12.000 Spielgeld.';
  }
  get canRoll() { return this.phase==='ready' && !this.busy; }
  get canEndTurn() { return this.phase==='arrived' && !this.busy; }
  get ownership() { return Object.fromEntries(HOTELS.map(h=>[h.id,this.properties[h.id].owner])); }
  ownedHotels(seat) { return HOTELS.filter(h=>this.properties[h.id].owner===seat); }
  start(steps,now) {
    if(!this.canRoll) return false;
    if(!super.start(steps,now)) return false;
    this.phase='driving';this.lastRoll=steps;this.bankPaid=false;this.boughtThisTurn=false;
    this.lastEvent=steps===6?'Eine Sechs: Nach diesem Zug darf derselbe Spieler erneut würfeln.':'Unterwegs zum nächsten Halt.';
    this.revision++;return true;
  }
  sample(now) {
    const samples=super.sample(now);
    if(this.phase==='driving') {
      const car=this.cars[this.active], sample=samples[this.active];
      if(!this.bankPaid && crossingLandmarks(car.from,Math.max(0,sample.field-car.from)).some(m=>m.id==='bank')) {
        this.bankPaid=true;
        const before=[...this.cash];this.cash[this.active]+=BANK_INCOME;
        this.ledger.push({kind:'bank',seat:this.active,amount:BANK_INCOME,turn:this.turnNumber,before,after:[...this.cash]});
        this.lastEvent=`${this.active===0?'Du erhältst':'Blau erhält'} 2.000 Spielgeld von der Bank.`;this.revision++;
      }
      if(!this.busy) {
        this.phase='arrived';this.revision++;
        if(!this.bankPaid) this.lastEvent=FIELDS[car.field].type==='buy'?'Wähle ein angrenzendes Grundstück oder beende den Zug.':'Auf diesem Feld gibt es keinen Grundstückskauf. Du kannst den Zug beenden.';
      }
    }
    return samples;
  }
  purchaseOffers() {
    if(!this.canEndTurn || this.boughtThisTurn) return [];
    const field=FIELDS[this.cars[this.active].field];
    return buyableHotels(field).map(id=>{
      const property=this.properties[id], owner=property.owner;
      const takeover=owner!==null && owner!==this.active;
      const price=takeover?LAND_PRICES[id]/2:LAND_PRICES[id];
      const reason=owner===this.active?'owned':property.buildings>0?'built':this.cash[this.active]<price?'funds':null;
      return {id,side:field.left===id?'left':'right',owner,price,takeover,reason,available:reason===null,revision:this.revision};
    });
  }
  buy(id,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision) return {ok:false,error:'stale'};
    if(!this.canEndTurn) return {ok:false,error:'phase'};
    if(this.boughtThisTurn) return {ok:false,error:'limit'};
    const offer=this.purchaseOffers().find(offer=>offer.id===id);
    if(!offer) return {ok:false,error:'frontage'};
    if(!offer.available) return {ok:false,error:offer.reason};
    const before=[...this.cash],seller=offer.owner;
    this.cash[this.active]-=offer.price;
    if(seller!==null) this.cash[seller]+=offer.price;
    Object.assign(this.properties[id],{owner:this.active,acquiredTurn:this.turnNumber});
    this.boughtThisTurn=true;
    this.ledger.push({kind:offer.takeover?'takeover':'purchase',seat:this.active,hotel:id,seller,amount:offer.price,turn:this.turnNumber,before,after:[...this.cash]});
    const who=this.active===0?'Du hast':'Blau hat';
    const receiver=seller===null?'an die Bank':seller===0?'an dich':'an Blau';
    this.lastEvent=`${who} ${HOTEL_BY_ID[id].name} ${offer.takeover?'übernommen':'gekauft'}. ${offer.price.toLocaleString('de-DE')} Spielgeld ${receiver}.`;
    this.revision++;return {ok:true,hotel:id,price:offer.price,takeover:offer.takeover};
  }
  endTurn() {
    if(!this.canEndTurn) return false;
    if(this.lastRoll!==6) this.active=1-this.active;
    this.phase='ready';this.turnNumber++;this.boughtThisTurn=false;
    this.lastEvent=this.lastRoll===6?'Zusatzug nach einer Sechs: gleicher Spieler, neuer Zug.':`${this.active===0?'Du bist':'Blau ist'} am Zug.`;
    this.revision++;return true;
  }
  switchTurn() { return this.endTurn(); }
}

// Original MB title-deed costs. Every phase adds a separate building model.
export const BUILD_RULES=Object.freeze({
  fujiyama:{buildings:[2200,1400,1400],facilities:500},
  boomerang:{buildings:[1800],facilities:250},
  president:{buildings:[5000,3000,2250,1750],facilities:5000},
  royal:{buildings:[3600,2600,1800,1800],facilities:3000},
  waikiki:{buildings:[3500,2500,2500,1750,1750],facilities:2500},
  tajMahal:{buildings:[2400,1000,500],facilities:1000},
  safari:{buildings:[2600,1200,1200],facilities:2000},
  etoile:{buildings:[3300,2200,1800,1800,1800],facilities:4000},
});
export const PLANNING_FACES=Object.freeze(['green','green','green','red','free','double']);
export const buildingName=index=>index===0?'Gebäude 1 · Hauptgebäude':`Gebäude ${index+1}`;
export const buildingRangeName=(start,count)=>count===1?buildingName(start):`Gebäude ${start+1} bis ${start+count}`;

/** Construction on top of the same local purchase/movement state. */
export class HotelBuildGame extends HotelPurchaseGame {
  reset() {
    super.reset();
    for(const property of Object.values(this.properties)) Object.assign(property,{facilities:false,lastBuiltTurn:null});
    this.buildAttempted=false;this.pendingPlan=null;this.buildResolution=null;this.example=false;
  }
  startBuildingExample() {
    this.reset();this.example=true;this.turnNumber=3;this.phase='arrived';
    this.cars[0].field=2;this.cars[1].field=6;
    this.cars.forEach(car=>{car.departed=true;car.firstTrip=false;});
    this.completed=[1,1];this.cash[0]=11000;
    Object.assign(this.properties.fujiyama,{owner:0,acquiredTurn:1});
    this.lastEvent='Beispiel: Fujiyama ist bereits gekauft.';
    this.revision++;
  }
  endTurn() {
    if(!super.endTurn()) return false;
    this.buildAttempted=false;this.pendingPlan=null;this.buildResolution=null;return true;
  }
  sample(now) {
    const before=this.phase,samples=super.sample(now);
    if(before==='driving' && this.phase==='arrived' && !this.bankPaid) {
      const type=FIELDS[this.cars[this.active].field].type;
      if(type==='build') this.lastEvent='Kein Kauffeld. Hier kannst du den Bau für eines deiner eigenen Hotels beantragen.';
      if(type==='freeBuild') this.lastEvent='Kein Kauffeld. Hier bekommst du eine Bauphase für ein eigenes Hotel gratis.';
      if(type==='freeEntrance') this.lastEvent='Kein Kauffeld. Eine kostenlose Haltebucht setzt ein eigenes Hauptgebäude voraus.';
    }
    return samples;
  }
  quoteBuild(id,count=1) {
    if(this.phase!=='arrived'||this.busy) return {ok:false,error:'phase'};
    if(this.buildAttempted) return {ok:false,error:'attempt'};
    const field=FIELDS[this.cars[this.active].field];
    if(!['build','freeBuild'].includes(field.type)) return {ok:false,error:'field'};
    const hotel=HOTELS.find(h=>h.id===id),p=hotel&&this.properties[id];
    if(!p||p.owner!==this.active) return {ok:false,error:'owner'};
    if(p.acquiredTurn===null||p.acquiredTurn>=this.turnNumber) return {ok:false,error:'purchaseTurn'};
    const rule=BUILD_RULES[id],free=field.type==='freeBuild';
    if(!Number.isInteger(count)||count<1||count>(free?1:rule.buildings.length-p.buildings)) return {ok:false,error:'count'};
    const kind=p.buildings===rule.buildings.length?'facilities':'buildings';
    if(kind==='facilities'&&(!free||p.facilities||p.lastBuiltTurn>=this.turnNumber)) return {ok:false,error:'complete'};
    const baseCost=kind==='facilities'?rule.facilities:rule.buildings.slice(p.buildings,p.buildings+count).reduce((sum,n)=>sum+n,0);
    if(!free&&this.cash[this.active]<baseCost) return {ok:false,error:'funds',baseCost};
    return {ok:true,hotel:id,count,kind,free,baseCost,maxCost:free?0:baseCost*2,start:p.buildings,seat:this.active,revision:this.revision};
  }
  constructionOffers() {
    if(this.phase!=='arrived'||this.buildAttempted) return [];
    const type=FIELDS[this.cars[this.active].field].type;
    if(!['build','freeBuild'].includes(type)) return [];
    return this.ownedHotels(this.active).map(h=>({hotel:h.id,quote:this.quoteBuild(h.id),remaining:BUILD_RULES[h.id].buildings.length-this.properties[h.id].buildings}));
  }
  declareBuild(id,count=1,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision) return {ok:false,error:'stale'};
    const quote=this.quoteBuild(id,count);if(!quote.ok) return quote;
    this.pendingPlan={...quote};this.buildAttempted=true;this.buildResolution=null;
    this.phase='planning';this.revision++;
    if(quote.free) return this.applyConstruction(0,'freeField');
    this.lastEvent=`Bauplan für ${HOTEL_BY_ID[id].name} festgelegt. Jetzt entscheidet der Bauwürfel.`;
    return {ok:true,needsRoll:true};
  }
  resolveBuild(faceIndex) {
    if(this.phase!=='planning'||!this.pendingPlan) return {ok:false,error:'phase'};
    if(!Number.isInteger(faceIndex)||faceIndex<0||faceIndex>5) return {ok:false,error:'face'};
    const face=PLANNING_FACES[faceIndex],plan=this.pendingPlan;
    if(face==='red') {
      this.phase='arrived';this.pendingPlan=null;
      this.buildResolution={hotel:plan.hotel,face,count:0,cost:0,success:false};
      this.lastEvent=`Bauantrag für ${HOTEL_BY_ID[plan.hotel].name} abgelehnt. Keine Baukosten. Ein neuer Antrag ist erst auf einem weiteren Baufeld möglich.`;
      this.ledger.push({kind:'buildDenied',hotel:plan.hotel,seat:this.active,turn:this.turnNumber,amount:0});
      this.revision++;return {ok:true,denied:true};
    }
    const cost=face==='free'?0:plan.baseCost*(face==='double'?2:1);
    if(cost>this.cash[this.active]) {
      this.phase='funding';this.pendingPlan={...plan,cost,face};
      this.buildResolution={hotel:plan.hotel,face,count:plan.count,cost,success:false,funding:true};
      this.lastEvent=`Doppelter Baupreis: ${cost.toLocaleString('de-DE')}. Es fehlen ${(cost-this.cash[this.active]).toLocaleString('de-DE')} Spielgeld. Versteigere ein Hotel zur Finanzierung oder das betroffene Grundstück.`;
      this.revision++;return {ok:true,funding:true};
    }
    return this.applyConstruction(cost,face);
  }
  applyConstruction(cost,face) {
    const plan=this.pendingPlan;
    if(!plan||cost>this.cash[this.active]) return {ok:false,error:'funds'};
    const before=[...this.cash],p=this.properties[plan.hotel];
    this.cash[this.active]-=cost;
    if(plan.kind==='facilities') p.facilities=true;
    else {p.buildings+=plan.count;p.lastBuiltTurn=this.turnNumber;}
    this.buildResolution={hotel:plan.hotel,face,count:plan.count,kind:plan.kind,cost,success:true};
    this.ledger.push({kind:plan.kind==='facilities'?'facilities':'build',hotel:plan.hotel,seat:this.active,turn:this.turnNumber,amount:cost,count:plan.count,face,before,after:[...this.cash]});
    this.lastEvent=`${HOTEL_BY_ID[plan.hotel].name}: ${plan.kind==='facilities'?'Freizeitanlage':buildingRangeName(plan.start,plan.count)} gebaut. ${cost===0?'Kostenlos.':`${cost.toLocaleString('de-DE')} Spielgeld bezahlt.`}`;
    this.phase='arrived';this.pendingPlan=null;this.revision++;return {ok:true,built:true};
  }
  facilityOffers() {
    if(this.phase!=='arrived'||this.busy) return [];
    return this.ownedHotels(this.active).filter(h=>{
      const p=this.properties[h.id];return !p.facilities&&p.buildings===BUILD_RULES[h.id].buildings.length&&p.lastBuiltTurn<this.turnNumber&&p.acquiredTurn<this.turnNumber;
    }).map(h=>({hotel:h.id,cost:BUILD_RULES[h.id].facilities,available:this.cash[this.active]>=BUILD_RULES[h.id].facilities,revision:this.revision}));
  }
  buyFacilities(id,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision) return {ok:false,error:'stale'};
    const offer=this.facilityOffers().find(o=>o.hotel===id);if(!offer) return {ok:false,error:'facility'};
    if(!offer.available) return {ok:false,error:'funds'};
    const before=[...this.cash];this.cash[this.active]-=offer.cost;this.properties[id].facilities=true;
    this.ledger.push({kind:'facilities',hotel:id,seat:this.active,turn:this.turnNumber,amount:offer.cost,before,after:[...this.cash]});
    this.lastEvent=`Freizeitanlage für ${HOTEL_BY_ID[id].name} gebaut. ${offer.cost.toLocaleString('de-DE')} Spielgeld bezahlt.`;
    this.buildResolution={hotel:id,face:'paid',kind:'facilities',cost:offer.cost,success:true};
    this.revision++;return {ok:true};
  }
  auctionForFunding(id,bid,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision) return {ok:false,error:'stale'};
    if(this.phase!=='funding'||!this.pendingPlan) return {ok:false,error:'phase'};
    const p=HOTELS.some(h=>h.id===id)&&this.properties[id];if(!p||p.owner!==this.active) return {ok:false,error:'owner'};
    const buyer=1-this.active;
    if(bid!==null&&(!Number.isInteger(bid)||bid<0||bid>this.cash[buyer])) return {ok:false,error:'bid'};
    const before=[...this.cash],plan=this.pendingPlan;
    if(bid===null) Object.assign(p,{owner:null,buildings:0,facilities:false,acquiredTurn:null,lastBuiltTurn:null});
    else {this.cash[buyer]-=bid;this.cash[this.active]+=bid;p.owner=buyer;p.acquiredTurn=this.turnNumber;}
    this.ledger.push({kind:'auction',hotel:id,seat:this.active,buyer:bid===null?null:buyer,amount:bid??0,turn:this.turnNumber,before,after:[...this.cash]});
    this.revision++;
    if(id===plan.hotel) {
      this.pendingPlan=null;this.phase='arrived';this.buildResolution={hotel:id,face:plan.face,success:false,sold:true,cost:0};
      this.lastEvent=`${HOTEL_BY_ID[id].name} ${bid===null?'ohne Gebot freigegeben':'versteigert'}. Der Bauplan für dieses Grundstück entfällt; keine Baukosten.`;
    } else if(this.cash[this.active]>=plan.cost) return this.applyConstruction(plan.cost,plan.face);
    else this.lastEvent=`${HOTEL_BY_ID[id].name} ${bid===null?'ohne Gebot freigegeben':'versteigert'}. Für den verbindlichen Bau fehlen noch ${(plan.cost-this.cash[this.active]).toLocaleString('de-DE')} Spielgeld.`;
    return {ok:true};
  }
}


// Classic EU title-deed values (1988 reprint), not additive building rents.
// Source: hotelboardgame.com/images/PDF/Hotel-Deeds-EN-www.hotelboardgame.com.pdf
export const STAY_RULES=Object.freeze({
  fujiyama:{bay:100,rates:[100,100,200],facilities:400},
  boomerang:{bay:100,rates:[400],facilities:600},
  president:{bay:250,rates:[200,400,600,800],facilities:1100},
  royal:{bay:200,rates:[150,300,300,450],facilities:600},
  waikiki:{bay:200,rates:[200,350,500,500,650],facilities:1000},
  tajMahal:{bay:100,rates:[100,100,200],facilities:300},
  safari:{bay:150,rates:[100,100,250],facilities:500},
  etoile:{bay:250,rates:[150,300,300,300,450],facilities:750},
});
export const PARKING_MS=1200;
export function nightRate(id,property) {
  const rule=STAY_RULES[id];
  if(!rule||!property||property.buildings<1)return 0;
  return property.facilities?rule.facilities:rule.rates[property.buildings-1]??0;
}

/** Parking and mandatory stays use the same local two-seat game state. */
export class HotelArrivalGame extends HotelBuildGame {
  reset() {
    super.reset();this.bays={};this.parked=[null,null];this.departing=[null,null];
    this.townHallRights=[];this.townHallGranted=false;this.freeBayUsed=false;
    this.stay=null;this.parkingAt=0;this.winner=null;this.exampleKind=null;
  }
  startBuildingExample() {super.startBuildingExample();this.exampleKind='building';}
  startReceptionExample(guest=0) {
    this.reset();this.example=true;this.exampleKind='reception';this.turnNumber=4;
    this.active=guest===1?1:0;this.phase='ready';
    this.cars[this.active].field=2;this.cars[1-this.active].field=8;
    this.cars.forEach(car=>{car.departed=true;car.firstTrip=false;});
    Object.assign(this.properties.fujiyama,{owner:1-this.active,buildings:3,acquiredTurn:1,lastBuiltTurn:2});
    this.bays[3]='fujiyama';this.completed=[1,1];
    this.lastEvent='Empfangsprobe: vorgegebenes Hotel und Haltebucht; eine Feldlänge Anfahrt. Die Nächte werden regulär gewürfelt.';
    this.revision++;
  }
  start(steps,now) {
    if(!super.start(steps,now))return false;
    this.departing[this.active]=this.parked[this.active];this.parked[this.active]=null;
    this.townHallRights=[];this.townHallGranted=false;this.freeBayUsed=false;this.stay=null;
    return true;
  }
  endTurn() {
    if(!super.endTurn())return false;
    this.townHallRights=[];this.freeBayUsed=false;this.stay=null;return true;
  }
  sample(now) {
    const before=this.phase,samples=super.sample(now),seat=this.active,car=this.cars[seat];
    if(before==='driving') {
      if(!this.townHallGranted&&crossingLandmarks(car.from,Math.max(0,samples[seat].field-car.from)).some(m=>m.id==='townHall')) {
        this.townHallGranted=true;
        this.townHallRights=this.ownedHotels(seat).filter(h=>this.properties[h.id].buildings>0).map(h=>h.id);
        this.revision++;
      }
      if(this.phase==='arrived') {
        const id=this.bays[car.field],property=id&&this.properties[id];
        if(property?.owner!==null&&property?.buildings>0) {
          this.parked[seat]={field:car.field,hotel:id};this.parkingAt=now;
          this.stay={hotel:id,guest:seat,owner:property.owner,field:car.field,rate:nightRate(id,property),nights:null,amount:0,paid:0,status:property.owner===seat?'own':'awaiting'};
          this.phase='parking';this.lastEvent=`${seat===0?'Du fährst':'Blau fährt'} rechts in die Haltebucht von ${HOTEL_BY_ID[id].name}.`;
          this.revision++;
        } else if(FIELDS[car.field].type==='freeEntrance') {
          const hasMain=this.ownedHotels(seat).some(h=>this.properties[h.id].buildings>0);
          this.lastEvent='Kein Kauffeld. '+(!hasMain?'Eine kostenlose Haltebucht setzt ein eigenes Hotel mit Hauptgebäude voraus.':this.bayOffers('free').length?'Wähle eine kostenlose Haltebucht für ein eigenes Hotel mit Hauptgebäude.':'An deinen bebauten Hotels sind bereits alle Buchtenfelder belegt.');this.revision++;
        }
      }
    }
    if(this.phase==='parking'&&now-this.parkingAt>=PARKING_MS) {
      this.phase='reception';this.lastEvent=`Empfang im ${HOTEL_BY_ID[this.stay.hotel].name}.`;this.revision++;
    }
    return samples;
  }
  // Signed road offset is applied to the right of the driver's direction.
  parkingBlend(seat,sample,now) {
    if(this.parked[seat])return this.phase==='parking'&&seat===this.active?Math.min(1,Math.max(0,(now-this.parkingAt)/PARKING_MS)):1;
    const departure=this.departing[seat];
    if(departure&&sample.moving)return Math.max(0,1-(sample.field-this.cars[seat].from)/.8);
    return 0;
  }
  bayOffers(kind) {
    if(!this.canEndTurn)return [];
    if(kind==='free'&&(FIELDS[this.cars[this.active].field].type!=='freeEntrance'||this.freeBayUsed))return [];
    if(!['free','townHall'].includes(kind))return [];
    return this.ownedHotels(this.active).filter(h=>this.properties[h.id].buildings>0&&(kind==='free'||this.townHallRights.includes(h.id))).map(h=>({
      hotel:h.id,price:kind==='free'?0:STAY_RULES[h.id].bay,
      fields:FIELDS.filter(f=>(f.left===h.id||f.right===h.id)&&!this.bays[f.index]).map(f=>f.index),revision:this.revision,
    })).filter(o=>o.fields.length);
  }
  buyBay(id,field,kind,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision)return {ok:false,error:'stale'};
    const offer=this.bayOffers(kind).find(o=>o.hotel===id);
    if(!offer||!offer.fields.includes(field))return {ok:false,error:'bay'};
    if(this.cash[this.active]<offer.price)return {ok:false,error:'funds'};
    const before=[...this.cash];this.cash[this.active]-=offer.price;this.bays[field]=id;
    if(kind==='free')this.freeBayUsed=true;else this.townHallRights=this.townHallRights.filter(h=>h!==id);
    this.ledger.push({kind:'bay',hotel:id,field,seat:this.active,amount:offer.price,turn:this.turnNumber,before,after:[...this.cash]});
    this.lastEvent=`Haltebucht auf Feld ${field} für ${HOTEL_BY_ID[id].name} eingerichtet. ${offer.price?offer.price.toLocaleString('de-DE')+' Spielgeld bezahlt.':'Kostenlos.'}`;
    this.revision++;return {ok:true};
  }
  rollNights(nights,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision)return {ok:false,error:'stale'};
    if(this.phase!=='reception'||this.stay?.status!=='awaiting')return {ok:false,error:'phase'};
    if(!Number.isInteger(nights)||nights<1||nights>6)return {ok:false,error:'nights'};
    this.stay.nights=nights;this.stay.amount=nights*this.stay.rate;
    this.settleStay();return {ok:true};
  }
  settleStay() {
    const stay=this.stay;if(!stay||['paid','own','insolvent'].includes(stay.status))return;
    const available=this.cash[stay.guest];
    if(available<stay.amount&&this.ownedHotels(stay.guest).length) {
      stay.status='funding';this.lastEvent='Für den Aufenthalt fehlt Spielgeld. Versteigere ein ganzes Hotel zur Finanzierung.';this.revision++;return;
    }
    const before=[...this.cash],payment=Math.min(available,stay.amount);
    this.cash[stay.guest]-=payment;this.cash[stay.owner]+=payment;stay.paid=payment;
    stay.status=payment===stay.amount?'paid':'insolvent';
    if(this.cash[stay.guest]===0&&!this.ownedHotels(stay.guest).length)this.winner=1-stay.guest;
    this.ledger.push({kind:'stay',hotel:stay.hotel,seat:stay.guest,receiver:stay.owner,amount:payment,due:stay.amount,nights:stay.nights,rate:stay.rate,turn:this.turnNumber,before,after:[...this.cash]});
    this.lastEvent=stay.status==='paid'?`${stay.nights} Nächte im ${HOTEL_BY_ID[stay.hotel].name}: ${payment.toLocaleString('de-DE')} Spielgeld an ${stay.owner===0?'Rot':'Blau'} bezahlt.`:`${stay.guest===0?'Rot':'Blau'} ist zahlungsunfähig. ${stay.paid.toLocaleString('de-DE')} Spielgeld wurden noch bezahlt. ${this.winner===0?'Rot':'Blau'} gewinnt.`;
    this.revision++;
  }
  auctionForStay(id,bid,expectedRevision=this.revision) {
    if(expectedRevision!==this.revision)return {ok:false,error:'stale'};
    if(this.phase!=='reception'||this.stay?.status!=='funding')return {ok:false,error:'phase'};
    const property=HOTEL_BY_ID[id]&&this.properties[id],buyer=1-this.active;
    if(!property||property.owner!==this.active)return {ok:false,error:'owner'};
    if(bid!==null&&(!Number.isInteger(bid)||bid<0||bid>this.cash[buyer]))return {ok:false,error:'bid'};
    const before=[...this.cash];
    if(bid===null)Object.assign(property,{owner:null,buildings:0,facilities:false,acquiredTurn:null,lastBuiltTurn:null});
    else {this.cash[buyer]-=bid;this.cash[this.active]+=bid;property.owner=buyer;property.acquiredTurn=this.turnNumber;}
    this.ledger.push({kind:'auction',hotel:id,seat:this.active,buyer:bid===null?null:buyer,amount:bid??0,turn:this.turnNumber,before,after:[...this.cash]});
    this.cleanBays();this.revision++;this.settleStay();return {ok:true};
  }
  finishReception() {
    if(this.phase!=='reception'||!['paid','own','insolvent'].includes(this.stay?.status))return false;
    this.phase=this.winner===null?'arrived':'gameover';
    if(this.stay.status==='own')this.lastEvent='Willkommen zurück im eigenen Hotel. Keine Übernachtungskosten.';
    this.revision++;return true;
  }
  cleanBays() {
    for(const [field,id] of Object.entries(this.bays))if(this.properties[id].owner===null||this.properties[id].buildings<1)delete this.bays[field];
  }
  auctionForFunding(...args) {const result=super.auctionForFunding(...args);if(result.ok)this.cleanBays();return result;}
}

// Versioned local snapshots. Runtime timestamps are stored as elapsed time.
export const HOTEL_SAVE_VERSION=1;
export const HOTEL_SAVE_PREFIX='hotel3d.offline1.4.v1.';
const SAVE_LIMIT=2_000_000;
const SAVE_FIELDS=['active','completed','cash','properties','phase','turnNumber','boughtThisTurn','lastRoll','bankPaid','revision','ledger','lastEvent','buildAttempted','pendingPlan','buildResolution','example','exampleKind','bays','parked','departing','townHallRights','townHallGranted','freeBayUsed','stay','winner'];
const SAVE_PHASES=['ready','driving','arrived','planning','funding','parking','reception','gameover'];
const SAVE_FACES=['green','red','free','double','freeField','paid'];
export class HotelSaveError extends Error {
  constructor(code,message='Dieser Spielstand ist beschädigt oder unvollständig.') {super(message);this.name='HotelSaveError';this.code=code;}
}
const saveCheck=(condition,code='invalid')=>{if(!condition)throw new HotelSaveError(code);};
const saveObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const saveInt=(n,min=0,max=1e12)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const saveBool=n=>typeof n==='boolean';
const saveSeat=n=>n===0||n===1;
const saveHotel=id=>typeof id==='string'&&Object.hasOwn(HOTEL_BY_ID,id);
const saveField=n=>saveInt(n,0,FIELD_COUNT-1);
const saveMoneyPair=a=>Array.isArray(a)&&a.length===2&&a.every(n=>saveInt(n));
const saveId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(id);
const savePick=(object,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(object,k)).map(k=>[k,object[k]]));

export function readHotelSave(input) {
  let data;
  try {
    const text=typeof input==='string'?input:JSON.stringify(input);
    saveCheck(typeof text==='string'&&text.length<=SAVE_LIMIT,'size');data=JSON.parse(text);
  } catch(error) {if(error instanceof HotelSaveError)throw error;throw new HotelSaveError('json');}
  saveCheck(saveObject(data)&&data.format==='hotel-3d-offline');
  saveCheck(data.version===HOTEL_SAVE_VERSION,'version');
  saveCheck(saveId(data.id)&&saveId(data.token)&&typeof data.savedAt==='string'&&Number.isFinite(Date.parse(data.savedAt)));
  const g=data.game;saveCheck(saveObject(g));
  saveCheck(saveSeat(g.active)&&SAVE_PHASES.includes(g.phase)&&saveInt(g.turnNumber,1,1e9)&&saveInt(g.revision,0,1e12));
  saveCheck(saveMoneyPair(g.cash)&&Array.isArray(g.completed)&&g.completed.length===2&&g.completed.every(n=>saveInt(n,0,1e9)));
  for(const key of ['boughtThisTurn','bankPaid','buildAttempted','example','townHallGranted','freeBayUsed'])saveCheck(saveBool(g[key]));
  saveCheck(saveInt(g.lastRoll,0,6)&&typeof g.lastEvent==='string'&&g.lastEvent.length<=2000);
  saveCheck([null,'building','reception'].includes(g.exampleKind)&&[null,0,1].includes(g.winner));
  saveCheck(saveObject(g.properties));const properties={};
  for(const hotel of HOTELS) {
    const p=g.properties[hotel.id];saveCheck(saveObject(p));
    saveCheck([null,0,1].includes(p.owner)&&saveInt(p.buildings,0,BUILD_RULES[hotel.id].buildings.length)&&saveBool(p.facilities));
    saveCheck(p.acquiredTurn===null||saveInt(p.acquiredTurn,1,g.turnNumber));
    saveCheck(p.lastBuiltTurn===null||saveInt(p.lastBuiltTurn,1,g.turnNumber));
    saveCheck(!p.facilities||p.buildings===BUILD_RULES[hotel.id].buildings.length);
    saveCheck(p.owner!==null||(!p.buildings&&!p.facilities&&p.acquiredTurn===null&&p.lastBuiltTurn===null));
    saveCheck(p.owner===null||p.acquiredTurn!==null);
    saveCheck(!p.buildings||p.lastBuiltTurn!==null);
    properties[hotel.id]=savePick(p,['owner','buildings','facilities','acquiredTurn','lastBuiltTurn']);
  }
  saveCheck(Array.isArray(data.cars)&&data.cars.length===2);
  const cars=data.cars.map(c=>{
    saveCheck(saveObject(c)&&saveField(c.field)&&saveField(c.from)&&saveInt(c.steps,0,7)&&saveInt(c.rolledSteps,0,6));
    saveCheck([c.moving,c.departed,c.firstTrip,c.paused].every(saveBool));
    saveCheck(c.steps===0?c.duration===0:c.duration===1800+c.steps*950);
    saveCheck(c.steps===0||c.rolledSteps>=1&&c.steps>=c.rolledSteps&&c.steps<=c.rolledSteps+1);
    saveCheck(Number.isFinite(c.elapsed)&&c.elapsed>=0&&c.elapsed<=c.duration);
    saveCheck(!c.moving||c.departed&&c.steps>0&&c.elapsed<c.duration);
    return savePick(c,['field','from','steps','rolledSteps','duration','elapsed','moving','departed','firstTrip','paused']);
  });
  const moving=cars.filter(c=>c.moving).length;
  saveCheck(g.phase==='driving'?moving===1&&cars[g.active].moving:moving===0);
  const bayPosition=p=>{
    if(p===null)return null;
    saveCheck(saveObject(p)&&saveField(p.field)&&saveHotel(p.hotel));return {field:p.field,hotel:p.hotel};
  };
  for(const key of ['parked','departing'])saveCheck(Array.isArray(g[key])&&g[key].length===2);
  const parked=g.parked.map(bayPosition),departing=g.departing.map(bayPosition);
  parked.forEach((p,i)=>{if(p)saveCheck(!cars[i].moving&&p.field===cars[i].field);});
  saveCheck(saveObject(g.bays));const bays={};
  for(const [field,id] of Object.entries(g.bays)) {
    saveCheck(/^\d+$/.test(field)&&String(Number(field))===field&&saveField(Number(field))&&saveHotel(id));
    saveCheck([FIELDS[Number(field)].left,FIELDS[Number(field)].right].includes(id)&&properties[id].owner!==null&&properties[id].buildings>0);
    bays[field]=id;
  }
  saveCheck(Array.isArray(g.townHallRights)&&g.townHallRights.length<=HOTELS.length&&g.townHallRights.every(saveHotel)&&new Set(g.townHallRights).size===g.townHallRights.length);
  let plan=null;
  if(g.pendingPlan!==null) {
    const p=g.pendingPlan;saveCheck(saveObject(p)&&saveHotel(p.hotel)&&p.kind==='buildings'&&p.free===false&&p.seat===g.active);
    saveCheck(saveInt(p.start,0,4)&&saveInt(p.count,1,5)&&p.start===properties[p.hotel].buildings&&p.start+p.count<=BUILD_RULES[p.hotel].buildings.length);
    const cost=BUILD_RULES[p.hotel].buildings.slice(p.start,p.start+p.count).reduce((a,b)=>a+b,0);
    saveCheck(p.baseCost===cost&&p.maxCost===cost*2&&properties[p.hotel].owner===g.active&&saveInt(p.revision,0,g.revision));
    if(g.phase==='funding')saveCheck(p.face==='double'&&p.cost===cost*2);
    plan=savePick(p,['hotel','kind','free','seat','start','count','baseCost','maxCost','revision','cost','face']);
  }
  saveCheck(['planning','funding'].includes(g.phase)?plan!==null&&g.buildAttempted:plan===null);
  let resolution=null;
  if(g.buildResolution!==null) {
    const r=g.buildResolution;saveCheck(saveObject(r)&&saveHotel(r.hotel)&&SAVE_FACES.includes(r.face)&&saveBool(r.success)&&saveInt(r.cost));
    if(Object.hasOwn(r,'count'))saveCheck(saveInt(r.count,0,5));
    if(Object.hasOwn(r,'kind'))saveCheck(['buildings','facilities'].includes(r.kind));
    for(const key of ['funding','sold'])if(Object.hasOwn(r,key))saveCheck(saveBool(r[key]));
    resolution=savePick(r,['hotel','face','success','cost','count','kind','funding','sold']);
  }
  let stay=null;
  if(g.stay!==null) {
    const s=g.stay;saveCheck(saveObject(s)&&saveHotel(s.hotel)&&saveSeat(s.guest)&&saveSeat(s.owner)&&saveField(s.field)&&saveInt(s.rate,1));
    saveCheck(['own','awaiting','funding','paid','insolvent'].includes(s.status)&&saveInt(s.amount)&&saveInt(s.paid,0,s.amount));
    saveCheck(s.nights===null||saveInt(s.nights,1,6));saveCheck(s.amount===(s.nights===null?0:s.nights*s.rate));
    if(s.status==='own')saveCheck(s.owner===s.guest&&s.nights===null&&s.paid===0);
    else saveCheck(s.owner!==s.guest);
    if(s.status==='awaiting')saveCheck(s.nights===null&&s.paid===0);
    if(['funding','paid','insolvent'].includes(s.status))saveCheck(s.nights!==null);
    if(s.status==='funding')saveCheck(s.paid===0&&g.cash[s.guest]<s.amount);
    if(s.status==='paid')saveCheck(s.paid===s.amount);
    if(s.status==='insolvent')saveCheck(s.paid<s.amount&&g.winner===1-s.guest);
    stay=savePick(s,['hotel','guest','owner','field','rate','nights','amount','paid','status']);
  }
  if(['parking','reception'].includes(g.phase))saveCheck(stay!==null&&stay.guest===g.active&&parked[g.active]!==null&&stay.field===cars[g.active].field);
  if(g.phase==='parking')saveCheck(['own','awaiting'].includes(stay.status));
  if(g.phase==='gameover')saveCheck(g.winner!==null&&stay!==null&&['paid','insolvent'].includes(stay.status));
  if(g.winner!==null)saveCheck(['reception','gameover'].includes(g.phase)&&g.cash[1-g.winner]===0&&!Object.values(properties).some(p=>p.owner===1-g.winner));
  saveCheck(Array.isArray(g.ledger)&&g.ledger.length<=10000);
  const ledger=g.ledger.map(e=>{
    saveCheck(saveObject(e)&&['bank','purchase','takeover','build','buildDenied','facilities','auction','bay','stay'].includes(e.kind)&&saveSeat(e.seat)&&saveInt(e.turn,1,g.turnNumber)&&saveInt(e.amount));
    if(e.kind!=='bank')saveCheck(saveHotel(e.hotel));
    for(const key of ['before','after'])if(Object.hasOwn(e,key))saveCheck(saveMoneyPair(e[key]));
    for(const key of ['seller','buyer'])if(Object.hasOwn(e,key))saveCheck(e[key]===null||saveSeat(e[key]));
    if(Object.hasOwn(e,'receiver'))saveCheck(saveSeat(e.receiver));
    if(Object.hasOwn(e,'face'))saveCheck(SAVE_FACES.includes(e.face));
    if(Object.hasOwn(e,'field'))saveCheck(saveField(e.field));
    if(Object.hasOwn(e,'count'))saveCheck(saveInt(e.count,1,5));
    for(const key of ['rate','due'])if(Object.hasOwn(e,key))saveCheck(saveInt(e[key]));
    if(Object.hasOwn(e,'nights'))saveCheck(saveInt(e.nights,1,6));
    return savePick(e,['kind','seat','turn','amount','hotel','before','after','seller','buyer','receiver','face','field','count','rate','due','nights']);
  });
  const lastCash=ledger.findLast(e=>e.after)?.after;if(lastCash)saveCheck(lastCash.every((n,i)=>n===g.cash[i]));
  saveCheck(Number.isFinite(data.parkingElapsed)&&data.parkingElapsed>=0&&data.parkingElapsed<=PARKING_MS);
  const pending=data.pending;saveCheck(saveObject(pending));
  saveCheck(pending.move===null||saveInt(pending.move,1,6));
  saveCheck(pending.build===null||saveInt(pending.build,0,5));
  saveCheck(pending.night===null||saveInt(pending.night,1,6));
  if(pending.move!==null)saveCheck(g.phase==='ready');
  saveCheck(g.phase==='planning'?pending.build!==null:pending.build===null);
  if(pending.night!==null)saveCheck(g.phase==='reception'&&stay?.status==='awaiting');
  saveCheck([pending.move,pending.build,pending.night].filter(n=>n!==null).length<=1);
  const players=data.players===undefined?{blueComputer:false}:data.players;
  saveCheck(saveObject(players)&&saveBool(players.blueComputer));
  const v=data.view;saveCheck(saveObject(v));
  for(const key of ['yaw','pitch','blueYaw','bluePitch'])saveCheck(Number.isFinite(v[key])&&Math.abs(v[key])<=Math.PI);
  saveCheck(Math.abs(v.pitch)<Math.PI/2&&Math.abs(v.bluePitch)<Math.PI/2&&Number.isFinite(v.sensitivity)&&v.sensitivity>=.35&&v.sensitivity<=1.6);
  saveCheck(saveBool(v.models)&&saveBool(v.paused)&&saveBool(v.greetingDone));
  saveCheck(v.buildHotel===null||saveHotel(v.buildHotel));saveCheck(saveInt(v.buildCount,1,5));
  const game=savePick(g,SAVE_FIELDS);
  Object.assign(game,{properties,bays,parked,departing,pendingPlan:plan,buildResolution:resolution,stay,ledger});
  return {format:'hotel-3d-offline',version:HOTEL_SAVE_VERSION,id:data.id,token:data.token,savedAt:data.savedAt,game,cars,parkingElapsed:data.parkingElapsed,players:{blueComputer:players.blueComputer},pending:{move:pending.move,build:pending.build,night:pending.night},view:savePick(v,['yaw','pitch','blueYaw','bluePitch','sensitivity','models','paused','greetingDone','buildHotel','buildCount'])};
}

export function captureHotelSave(game,context,now) {
  const cars=game.cars.map(c=>({field:c.field,from:c.from,steps:c.steps,rolledSteps:c.rolledSteps,duration:c.duration,moving:c.moving,departed:c.departed,firstTrip:c.firstTrip,paused:c.pausedAt!==null,elapsed:c.moving?Math.max(0,Math.min(c.duration-.001,(c.pausedAt??now)-c.started)):0}));
  return readHotelSave({format:'hotel-3d-offline',version:HOTEL_SAVE_VERSION,id:context.id,token:context.token,savedAt:context.savedAt,game:savePick(game,SAVE_FIELDS),cars,parkingElapsed:game.phase==='parking'?Math.max(0,Math.min(PARKING_MS,now-game.parkingAt)):0,pending:context.pending,view:context.view,players:context.players??{blueComputer:false}});
}

export function restoreHotelSave(game,input,now) {
  const data=readHotelSave(input); // Validate completely before touching the running game.
  game.reset();for(const key of SAVE_FIELDS)game[key]=data.game[key];
  data.cars.forEach((c,i)=>{
    const drive=game.cars[i];Object.assign(drive,savePick(c,['field','from','steps','rolledSteps','duration','moving','departed','firstTrip']));
    drive.started=now-c.elapsed;drive.pausedAt=c.moving?now:null;
  });
  game.parkingAt=now-data.parkingElapsed;
  return data;
}

/** All writes are restricted to this game's namespace; no Storage.clear(). */
export class HotelSaveStore {
  constructor(storage,prefix=HOTEL_SAVE_PREFIX) {this.storage=storage;this.prefix=prefix;}
  key(id) {saveCheck(saveId(id));return this.prefix+id;}
  read(id) {
    const key=this.key(id),raw=this.storage.getItem(key);
    try {saveCheck(raw!==null,'missing');const snapshot=readHotelSave(raw);saveCheck(snapshot.id===id);return {snapshot,recovered:false};}
    catch(error) {
      if(error.code==='version')throw error;
      const previous=this.storage.getItem(key+'.previous');if(previous===null)throw error;
      const snapshot=readHotelSave(previous);saveCheck(snapshot.id===id);return {snapshot,recovered:true};
    }
  }
  list() {
    const ids=new Set();
    for(let i=0;i<this.storage.length;i++) {
      const key=this.storage.key(i);if(!key?.startsWith(this.prefix))continue;
      const id=key.slice(this.prefix.length).replace(/\.previous$/,'');if(saveId(id))ids.add(id);
    }
    return [...ids].map(id=>{try{return {id,...this.read(id)};}catch(error){return {id,error:error.code??'storage'};}}).sort((a,b)=>(Date.parse(b.snapshot?.savedAt)||0)-(Date.parse(a.snapshot?.savedAt)||0));
  }
  write(input,expectedToken=null) {
    const snapshot=readHotelSave(input),key=this.key(snapshot.id),old=this.storage.getItem(key);
    if(old!==null) {
      let previous;try{previous=readHotelSave(old);}catch{throw new HotelSaveError('conflict');}
      if(previous.id!==snapshot.id||previous.token!==expectedToken)throw new HotelSaveError('conflict');
      this.storage.setItem(key+'.previous',old);
    } else if(expectedToken!==null)throw new HotelSaveError('conflict');
    this.storage.setItem(key,JSON.stringify(snapshot));return snapshot;
  }
}

// The local view is a schematic in driving direction. Its neighbors always
// come from the occupied field, never from fields ahead along the route.
export function localPlan(game, fieldIndex=game.cars[game.active].field) {
  const field=FIELDS[wrap(fieldIndex)],offers=game.purchaseOffers();
  return {field:field.index,previous:wrap(field.index-1),next:wrap(field.index+1),seat:game.active,
    sides:['left','right'].map(side=>{
      const id=field[side];if(!id)return {side,id:null};
      const p=game.properties[id],offer=offers.find(o=>o.id===id);
      return {side,id,name:HOTEL_BY_ID[id].name,owner:p.owner,buildings:p.buildings,
        price:offer?.price??(p.owner!==null&&p.owner!==game.active?LAND_PRICES[id]/2:LAND_PRICES[id]),
        available:!!offer?.available,reason:offer?.reason??null,takeover:!!offer?.takeover};
    })};
}
export function pointInHotel(id,x,z) {
  const polygon=HOTEL_BY_ID[id].polygon.map(p=>toWorld(p));let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if((a[2]>z)!==(b[2]>z)&&x<(b[0]-a[0])*(z-a[2])/(b[2]-a[2])+a[0])inside=!inside;
  }
  return inside;
}
export function frontageViewTarget(fieldIndex,id,point,tangent) {
  const field=FIELDS[wrap(fieldIndex)],hotel=HOTEL_BY_ID[id];
  if(!hotel)throw new RangeError('Unknown hotel');
  const side=field.left===id?-1:field.right===id?1:0;
  if(side)for(const distance of [8,10,12,16,20,24,32]) {
    const x=point.x-tangent.z*side*distance,z=point.z+tangent.x*side*distance;
    if(pointInHotel(id,x,z))return [x,1.25,z];
  }
  return toWorld(hotel.label,1.25);
}
