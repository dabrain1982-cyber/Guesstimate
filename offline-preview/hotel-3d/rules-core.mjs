import {FIELDS,FIELD_COUNT,HOTELS,HOTEL_BY_ID,LAND_PRICES,BUILD_RULES,STAY_RULES,PLANNING_FACES,nightRate,crossingLandmarks,wrap,ease,readHotelSave} from './drive-core.mjs';

const clone=value=>JSON.parse(JSON.stringify(value));
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const fail=error=>({ok:false,error});
const stateKeys=['count','initialCount','active','out','cash','cars','completed','properties','phase','turnNumber','lastRoll','boughtThisTurn','buildAttempted','pendingPlan','buildResolution','bays','freeBayUsed','rights','claims','deferredStays','claimSequence','rollSerial','move','stay','auction','interruption','winner','bankStopped','ledger','lastEvent'];

/** Classic MB rules. The unchanged computer52 policy consumes the same public offers. */
export class HotelRulesGame {
  constructor(count=2,startSeat=0){this.reset(count,startSeat);}
  reset(count=this.count??2,startSeat=0){
    if(!integer(count,2,4))throw new Error('Es sind zwei bis vier Spieler möglich.');
    if(!integer(startSeat,0,count-1))throw new Error('Ungültiger Startspieler.');
    this.count=count;this.initialCount=count;this.active=startSeat;this.out=Array(count).fill(false);
    this.cash=Array(count).fill(12000);this.cars=Array.from({length:count},()=>({field:0,departed:false}));this.completed=Array(count).fill(0);
    this.properties=Object.fromEntries(HOTELS.map(h=>[h.id,{owner:null,buildings:0,facilities:false,acquiredTurn:null,lastBuiltTurn:null}]));
    this.phase='ready';this.turnNumber=1;this.lastRoll=0;this.boughtThisTurn=false;this.buildAttempted=false;
    this.pendingPlan=null;this.buildResolution=null;this.bays={};this.freeBayUsed=false;this.rights={};this.claims=[];this.deferredStays=[];this.claimSequence=0;this.rollSerial=0;
    this.move=null;this.stay=null;this.auction=null;this.interruption=null;this.winner=null;this.bankStopped=false;this.ledger=[];this.lastEvent='Alle beginnen mit 12.000 Spielgeld.';
    this.revision=0;
  }
  get canRoll(){return this.phase==='ready'&&this.winner===null&&!this.out[this.active]&&!this.deferredStays.length;}
  get canEndTurn(){return ['arrived','rights'].includes(this.phase)&&this.winner===null;}
  get busy(){return this.phase==='driving';}
  get townHallRights(){return this.rights[this.active]??[];}
  get ownership(){return Object.fromEntries(HOTELS.map(h=>[h.id,this.properties[h.id].owner]));}
  ownedHotels(seat){return HOTELS.filter(h=>this.properties[h.id].owner===seat);}
  alive(){return this.out.map((out,seat)=>out?null:seat).filter(seat=>seat!==null);}
  nextSeat(seat){for(let i=1;i<=this.count;i++){const next=(seat+i)%this.count;if(!this.out[next])return next;}return seat;}
  changed(message){this.revision++;if(message)this.lastEvent=message;return {ok:true};}
  record(entry){this.ledger.push({turn:this.turnNumber,...entry});if(this.ledger.length>2000)this.ledger.shift();}
  addClaim(kind,seat,details={}){
    const claim={id:++this.claimSequence,kind,seat,roll:this.rollSerial,...details};
    this.claims.push(claim);this.revision++;return claim;
  }
  expireClaims(){
    if(this.claims.length)this.lastEvent='Nicht rechtzeitig eingeforderte Ansprüche sind mit dem nächsten Wurf verfallen.';
    this.claims=[];this.rights={};
  }
  roll(value,now=Date.now()){
    if(!this.canRoll||!integer(value,1,6))return fail('roll');
    this.expireClaims();this.rollSerial++;this.lastRoll=value;
    this.boughtThisTurn=false;this.buildAttempted=false;this.freeBayUsed=false;this.buildResolution=null;this.stay=null;
    const car=this.cars[this.active];let steps=value;
    const occupied=this.cars.filter((other,seat)=>seat!==this.active&&!this.out[seat]&&other.departed).map(other=>other.field);
    while(occupied.includes(wrap(car.field+steps)))steps++;
    this.move={seat:this.active,from:car.field,steps,rolled:value,started:now,duration:1800+steps*950,bank:false,hall:false,firstTrip:!car.departed};
    car.departed=true;this.phase='driving';return this.changed(`Gewürfelt: ${value}. Das Cabrio fährt zum Haltefeld.`);
  }
  moveProgress(now=Date.now()){
    if(!this.move)return 1;
    return Math.min(1,Math.max(0,((this.move.pausedAt??now)-this.move.started)/this.move.duration));
  }
  tick(now=Date.now()){
    if(this.phase!=='driving'||!this.move)return;
    const move=this.move,progress=this.moveProgress(now),marks=crossingLandmarks(move.from,move.steps*ease(progress));
    if(!move.bank&&marks.some(mark=>mark.id==='bank')){
      move.bank=true;if(!this.bankStopped)this.addClaim('bank',move.seat,{amount:2000});
    }
    if(!move.hall&&marks.some(mark=>mark.id==='townHall')){
      move.hall=true;const hotels=this.ownedHotels(move.seat).filter(h=>this.properties[h.id].buildings>0).map(h=>h.id);
      if(hotels.length)this.addClaim('townHall',move.seat,{hotels});
    }
    if(progress<1)return;
    const car=this.cars[move.seat];car.field=wrap(move.from+move.steps);this.completed[move.seat]++;
    this.move=null;this.phase='arrived';
    const hotel=this.bays[car.field],property=this.properties[hotel];
    if(property&&property.owner!==null&&property.owner!==move.seat&&property.buildings>0&&!this.out[property.owner])
      this.addClaim('stay',property.owner,{guest:move.seat,hotel,rate:nightRate(hotel,property),field:car.field});
    this.changed('Angekommen. Die Feldaktion und offene Ansprüche können jetzt genutzt werden.');
  }
  endTurn(){
    if(!this.canEndTurn)return false;
    if(this.phase==='rights'){this.restoreTurn();this.drainStays();return true;}
    if(this.deferredStays.length){this.drainStays();return false;}
    this.active=this.lastRoll===6?this.active:this.nextSeat(this.active);
    this.turnNumber++;this.phase='ready';this.boughtThisTurn=false;this.buildAttempted=false;this.freeBayUsed=false;this.stay=null;
    this.changed(this.lastRoll===6?'Sechs: Noch einmal würfeln oder freiwillig auf den Zusatzwurf verzichten.':'Der nächste Spieler ist an der Reihe.');return true;
  }
  skipBonus(){
    if(!this.canRoll||this.lastRoll!==6)return fail('bonus');
    this.active=this.nextSeat(this.active);this.lastRoll=0;this.changed('Auf den Zusatzwurf verzichtet. Offene Ansprüche bleiben bis zum nächsten Wurf bestehen.');return {ok:true};
  }
  suspendTurn(){
    if(this.interruption)return false;
    this.interruption={active:this.active,phase:this.phase,boughtThisTurn:this.boughtThisTurn,buildAttempted:this.buildAttempted,freeBayUsed:this.freeBayUsed,stay:this.stay};return true;
  }
  restoreTurn(){
    if(this.interruption){Object.assign(this,this.interruption);this.interruption=null;}
    else this.phase='arrived';
    if(this.out[this.active]){this.active=this.nextSeat(this.active);this.phase='ready';this.lastRoll=0;this.turnNumber++;}
    if(this.winner!==null)this.phase='gameover';
    this.changed();
  }
  collect(id,seat){
    const claim=this.claims.find(item=>item.id===id&&item.seat===seat);
    if(!claim||claim.roll!==this.rollSerial||this.out[seat]||this.phase==='gameover')return fail('claim');
    this.claims=this.claims.filter(item=>item!==claim);
    if(claim.kind==='bank'){
      this.cash[seat]+=claim.amount;this.record({kind:'bank',seat,amount:claim.amount});
      this.changed('2.000 Spielgeld rechtzeitig von der Bank eingefordert.');
      if(this.phase==='reception'&&this.stay?.guest===seat&&this.stay.status==='funding')this.settleStay();
      if(this.phase==='funding'&&this.active===seat&&this.cash[seat]>=this.pendingPlan.cost)this.applyConstruction(this.pendingPlan.cost,this.pendingPlan.face);
      return {ok:true};
    }
    if(claim.kind==='townHall'){
      this.rights[seat]=claim.hotels.filter(id=>this.properties[id].owner===seat&&this.properties[id].buildings>0);
      if(['ready','arrived'].includes(this.phase)&&!this.interruption)this.useRights(seat);
      return this.changed('Rathausrecht eingefordert: ein Eingang je bereits gebautem Hotel.');
    }
    if(!['ready','arrived'].includes(this.phase)||this.interruption){this.deferredStays.push(claim);return this.changed('Übernachtung rechtzeitig eingefordert. Der laufende Vorgang wird zuerst abgeschlossen.');}
    return this.startStay(claim);
  }
  startStay(claim){
    if(this.active!==claim.guest||this.phase!=='arrived')this.suspendTurn();
    this.active=claim.guest;this.phase='reception';
    this.stay={...claim,owner:claim.seat,nights:null,amount:0,paid:0,status:'awaiting'};
    return this.changed('Übernachtung rechtzeitig eingefordert. Der Gast würfelt die Nächte.');
  }
  drainStays(){if(this.deferredStays.length&&['ready','arrived'].includes(this.phase)&&!this.interruption)this.startStay(this.deferredStays.shift());}
  useRights(seat){
    if(!(this.rights[seat]?.length)||!['ready','arrived'].includes(this.phase)||this.interruption)return fail('rights');
    if(seat!==this.active||this.phase==='ready'){
      this.suspendTurn();this.active=seat;this.phase='rights';
    }
    return this.changed();
  }
  purchaseOffers(){
    if(this.phase!=='arrived'||this.boughtThisTurn)return [];
    const field=FIELDS[this.cars[this.active].field];if(field.type!=='buy')return [];
    return ['left','right'].filter(side=>field[side]).map(side=>{
      const id=field[side],p=this.properties[id],takeover=p.owner!==null&&p.owner!==this.active,price=LAND_PRICES[id]*(takeover?.5:1);
      const reason=p.owner===this.active?'owned':p.buildings?'built':price>this.cash[this.active]?'funds':null;
      return {id,side,owner:p.owner,takeover,price,reason,available:reason===null,revision:this.revision};
    });
  }
  buy(id,expected=this.revision){
    if(expected!==this.revision)return fail('stale');
    const offer=this.purchaseOffers().find(row=>row.id===id&&row.available);if(!offer)return fail('purchase');
    this.cash[this.active]-=offer.price;if(offer.owner!==null)this.cash[offer.owner]+=offer.price;
    Object.assign(this.properties[id],{owner:this.active,acquiredTurn:this.turnNumber});this.boughtThisTurn=true;
    this.record({kind:offer.takeover?'takeover':'purchase',seat:this.active,hotel:id,amount:offer.price,seller:offer.owner});
    return this.changed(`${HOTEL_BY_ID[id].name} gekauft: ${offer.price} Spielgeld.`);
  }
  quoteBuild(id,count=1){
    const p=this.properties[id],rule=BUILD_RULES[id],field=FIELDS[this.cars[this.active].field];
    if(this.phase!=='arrived'||this.buildAttempted||!['build','freeBuild'].includes(field.type)||!p||p.owner!==this.active)return fail('build');
    if(p.acquiredTurn>=this.turnNumber)return fail('purchaseTurn');
    const free=field.type==='freeBuild',kind=p.buildings===rule.buildings.length?'facilities':'buildings';
    if(!integer(count,1,free?1:rule.buildings.length-p.buildings))return fail('count');
    if(kind==='facilities'&&(!free||p.facilities||p.lastBuiltTurn>=this.turnNumber))return fail('complete');
    const baseCost=kind==='facilities'?rule.facilities:rule.buildings.slice(p.buildings,p.buildings+count).reduce((a,b)=>a+b,0);
    if(!free&&this.cash[this.active]<baseCost)return fail('funds');
    return {ok:true,hotel:id,count,kind,free,baseCost,maxCost:free?0:baseCost*2,start:p.buildings,seat:this.active,revision:this.revision};
  }
  constructionOffers(){
    return this.ownedHotels(this.active).map(h=>({hotel:h.id,quote:this.quoteBuild(h.id),remaining:BUILD_RULES[h.id].buildings.length-this.properties[h.id].buildings}));
  }
  declareBuild(id,count=1,expected=this.revision){
    if(expected!==this.revision)return fail('stale');const quote=this.quoteBuild(id,count);if(!quote.ok)return quote;
    this.pendingPlan=quote;this.buildAttempted=true;this.phase='planning';
    if(quote.free)return this.applyConstruction(0,'freeField');return this.changed('Bauauftrag festgelegt. Jetzt mit dem Bauwürfel entscheiden.');
  }
  resolveBuild(faceIndex){
    if(this.phase!=='planning'||!this.pendingPlan||!integer(faceIndex,0,5))return fail('planning');
    const face=PLANNING_FACES[faceIndex],plan=this.pendingPlan;
    if(face==='red'){
      this.pendingPlan=null;this.buildResolution={hotel:plan.hotel,face,success:false};this.phase='arrived';
      this.record({kind:'buildDenied',seat:this.active,hotel:plan.hotel,amount:0});this.changed('Baugenehmigung abgelehnt.');this.drainStays();return {ok:true};
    }
    const cost=face==='free'?0:plan.baseCost*(face==='double'?2:1);
    if(cost>this.cash[this.active]){Object.assign(plan,{cost,face});this.phase='funding';return this.changed('Bau ist verbindlich. Zur Finanzierung ein ganzes Hotel versteigern.');}
    return this.applyConstruction(cost,face);
  }
  applyConstruction(cost,face){
    const plan=this.pendingPlan,p=this.properties[plan.hotel];this.cash[this.active]-=cost;
    if(plan.kind==='facilities')p.facilities=true;else p.buildings+=plan.count;
    p.lastBuiltTurn=this.turnNumber;this.pendingPlan=null;this.phase='arrived';this.buildResolution={...plan,cost,face,success:true};
    this.record({kind:plan.kind==='facilities'?'facilities':'build',seat:this.active,hotel:plan.hotel,count:plan.count,amount:cost});this.changed('Bauauftrag ausgeführt.');this.drainStays();return {ok:true};
  }
  facilityOffers(){
    if(this.phase!=='arrived')return [];
    return this.ownedHotels(this.active).filter(h=>{const p=this.properties[h.id];return !p.facilities&&p.buildings===BUILD_RULES[h.id].buildings.length&&p.lastBuiltTurn<this.turnNumber&&p.acquiredTurn<this.turnNumber;})
      .map(h=>({hotel:h.id,cost:BUILD_RULES[h.id].facilities,available:this.cash[this.active]>=BUILD_RULES[h.id].facilities,revision:this.revision}));
  }
  buyFacilities(id,expected=this.revision){
    if(expected!==this.revision)return fail('stale');const row=this.facilityOffers().find(item=>item.hotel===id&&item.available);if(!row)return fail('facilities');
    this.cash[this.active]-=row.cost;this.properties[id].facilities=true;this.record({kind:'facilities',seat:this.active,hotel:id,amount:row.cost});return this.changed('Freizeitanlage gebaut.');
  }
  bayOffers(kind){
    if(!this.canEndTurn||!['free','townHall'].includes(kind))return [];
    if(Object.keys(this.bays).length>=30)return [];
    if(kind==='free'&&(this.phase!=='arrived'||FIELDS[this.cars[this.active].field].type!=='freeEntrance'||this.freeBayUsed))return [];
    return this.ownedHotels(this.active).filter(h=>this.properties[h.id].buildings>0&&(kind==='free'||this.townHallRights.includes(h.id)))
      .map(h=>({hotel:h.id,price:kind==='free'?0:STAY_RULES[h.id].bay,fields:FIELDS.filter(f=>(f.left===h.id||f.right===h.id)&&!this.bays[f.index]).map(f=>f.index),revision:this.revision}))
      .filter(row=>row.fields.length);
  }
  buyBay(id,field,kind,expected=this.revision){
    if(expected!==this.revision)return fail('stale');const row=this.bayOffers(kind).find(item=>item.hotel===id&&item.fields.includes(field));
    if(!row||this.cash[this.active]<row.price)return fail('bay');
    this.cash[this.active]-=row.price;this.bays[field]=id;
    if(kind==='free')this.freeBayUsed=true;else this.rights[this.active]=this.townHallRights.filter(hotel=>hotel!==id);
    this.record({kind:'bay',seat:this.active,hotel:id,field,amount:row.price});return this.changed('Hoteleingang eingerichtet. Gegenüber ist kein zweiter Eingang mehr möglich.');
  }
  rollNights(value){
    if(this.phase!=='reception'||this.stay?.status!=='awaiting'||!integer(value,1,6))return fail('nights');
    this.stay.nights=value;this.stay.amount=value*this.stay.rate;this.settleStay();return this.changed();
  }
  settleStay(){
    const stay=this.stay;if(!stay||stay.nights===null||['paid','insolvent','own'].includes(stay.status))return;
    if(this.cash[stay.guest]<stay.amount&&(this.ownedHotels(stay.guest).length||this.claims.some(claim=>claim.seat===stay.guest&&claim.kind==='bank'))){stay.status='funding';return;}
    const payment=Math.min(this.cash[stay.guest],stay.amount);this.cash[stay.guest]-=payment;this.cash[stay.owner]+=payment;stay.paid=payment;stay.status=payment===stay.amount?'paid':'insolvent';
    this.record({kind:'stay',seat:stay.guest,receiver:stay.owner,hotel:stay.hotel,amount:payment,due:stay.amount,nights:stay.nights});
    if(this.cash[stay.guest]===0&&!this.ownedHotels(stay.guest).length)this.eliminate(stay.guest);
    this.lastEvent=`${stay.nights} Nächte: ${payment} Spielgeld bezahlt.`;
  }
  finishReception(){
    if(this.phase!=='reception'||!['paid','insolvent','own'].includes(this.stay?.status))return false;
    this.stay=null;this.restoreTurn();this.drainStays();return true;
  }
  eliminate(seat){
    this.out[seat]=true;this.claims=this.claims.filter(item=>item.seat!==seat);delete this.rights[seat];
    const alive=this.alive();if(this.initialCount>2&&alive.length<=2)this.bankStopped=true;
    if(alive.length===1)this.winner=alive[0];
  }
  openAuction(id){
    if(!(this.phase==='funding'||this.phase==='reception'&&this.stay?.status==='funding')||this.properties[id]?.owner!==this.active)return fail('auction');
    this.auction={hotel:id,seller:this.active,origin:this.phase,highest:null,amount:null,passed:[],eligible:this.alive().filter(seat=>seat!==this.active)};
    this.phase='auction';return this.changed('Ganzes Hotel wird versteigert. Alle übrigen Spieler dürfen bieten.');
  }
  bid(seat,amount){
    const auction=this.auction;
    if(this.phase!=='auction'||!auction.eligible.includes(seat)||!integer(amount,0,this.cash[seat])||(auction.amount!==null&&amount<=auction.amount))return fail('bid');
    auction.highest=seat;auction.amount=amount;auction.passed=auction.passed.filter(other=>other!==seat);this.changed('Neues Höchstgebot.');this.finishAuctionIfReady();return {ok:true};
  }
  passBid(seat){
    const auction=this.auction;
    if(this.phase!=='auction'||!auction.eligible.includes(seat)||auction.highest===seat)return fail('pass');
    if(!auction.passed.includes(seat))auction.passed.push(seat);this.changed();this.finishAuctionIfReady();return {ok:true};
  }
  finishAuctionIfReady(){
    const auction=this.auction;
    if(!auction||!auction.eligible.filter(seat=>seat!==auction.highest).every(seat=>auction.passed.includes(seat)))return;
    const p=this.properties[auction.hotel];
    if(auction.highest===null){Object.assign(p,{owner:null,buildings:0,facilities:false,acquiredTurn:null,lastBuiltTurn:null});for(const [field,id] of Object.entries(this.bays))if(id===auction.hotel)delete this.bays[field];}
    else {this.cash[auction.highest]-=auction.amount;this.cash[auction.seller]+=auction.amount;p.owner=auction.highest;p.acquiredTurn=this.turnNumber;}
    this.record({kind:'auction',seat:auction.seller,hotel:auction.hotel,buyer:auction.highest,amount:auction.amount??0});
    this.auction=null;this.phase=auction.origin;
    if(this.phase==='funding'){
      if(this.pendingPlan.hotel===auction.hotel){this.pendingPlan=null;this.phase='arrived';this.lastEvent='Geplante Baustelle verkauft: Bauauftrag entfällt ohne Baukosten.';}
      else if(this.cash[this.active]>=this.pendingPlan.cost)this.applyConstruction(this.pendingPlan.cost,this.pendingPlan.face);
    }else this.settleStay();
    this.changed();this.drainStays();
  }
  execute(action,seat,random=Math.random,now=Date.now()){
    if(!action||typeof action.type!=='string'||!integer(seat,0,this.count-1)||(this.out[seat]&&!(action.type==='finishStay'&&this.stay?.guest===seat)))return fail('actor');
    if(action.type==='claim')return this.collect(action.id,seat);
    if(action.type==='rights')return this.useRights(seat);
    if(action.type==='bid')return this.bid(seat,action.amount);
    if(action.type==='passBid')return this.passBid(seat);
    if(this.active!==seat)return fail('turn');
    const die=()=>Math.min(6,Math.max(1,Math.floor(random()*6)+1));
    switch(action.type){
      case 'roll':return this.roll(die(),now);
      case 'pause':{
        if(!this.move||this.phase!=='driving')return fail('move');
        if(this.move.pausedAt!==undefined&&this.move.pausedAt!==null){this.move.started+=now-this.move.pausedAt;this.move.pausedAt=null;}
        else this.move.pausedAt=now;
        return this.changed();
      }
      case 'end':return {ok:this.endTurn()};
      case 'skipBonus':return this.skipBonus();
      case 'buy':return this.buy(action.hotel);
      case 'build':return this.declareBuild(action.hotel,action.count);
      case 'buildDie':return this.resolveBuild(die()-1);
      case 'facility':return this.buyFacilities(action.hotel);
      case 'bay':return this.buyBay(action.hotel,action.field,action.kind);
      case 'nights':return this.rollNights(die());
      case 'finishStay':return {ok:this.finishReception()};
      case 'auction':return this.openAuction(action.hotel);
      case 'forfeitClaims':{
        if(this.phase!=='reception'||this.stay?.status!=='funding'||this.ownedHotels(seat).length)return fail('claims');
        this.claims=this.claims.filter(claim=>claim.seat!==seat);delete this.rights[seat];this.settleStay();return this.changed('Verbleibende Ansprüche nicht genutzt.');
      }
      default:return fail('action');
    }
  }
  snapshot(now=Date.now()){
    return {format:'hotel-3d-rules',version:2,savedAt:now,revision:this.revision,state:clone(Object.fromEntries(stateKeys.map(key=>[key,this[key]])))};
  }
  restore(input,now=Date.now()){
    if(input?.format==='hotel-3d-offline')return this.restoreLegacy(input,now);
    if(input?.format!=='hotel-3d-rules'||input.version!==2||!integer(input.revision,0,1e12)||!Number.isFinite(input.savedAt)||!validateRulesState(input.state))throw new Error('Ungültiger Hotel-Spielstand.');
    const state=clone(input.state);if(state.move){state.move.started=now-Math.max(0,Math.min(state.move.duration,(state.move.pausedAt??input.savedAt)-state.move.started));if(state.move.pausedAt!==undefined&&state.move.pausedAt!==null)state.move.pausedAt=now;}
    Object.assign(this,state);this.revision=input.revision;return this;
  }
  restoreLegacy(input,now=Date.now()){
    input=readHotelSave(input);
    const old=input.game;if(!old||!Array.isArray(old.cash)||old.cash.length!==2)throw new Error('Ungültiger alter Spielstand.');
    this.reset(2);
    for(const key of ['active','cash','completed','properties','phase','turnNumber','lastRoll','boughtThisTurn','buildAttempted','pendingPlan','buildResolution','bays','freeBayUsed','stay','winner','ledger','lastEvent'])if(old[key]!==undefined)this[key]=clone(old[key]);
    this.cars=input.cars.map(car=>({field:car.field,departed:car.departed}));this.revision=old.revision??0;
    if(this.phase==='parking')this.phase='reception';
    if(this.phase==='driving'){
      const drive=input.cars[this.active];this.move={seat:this.active,from:drive.from,steps:drive.steps,rolled:drive.rolledSteps,started:now-drive.elapsed,duration:drive.duration,bank:true,hall:true};
    }else if(input.pending?.move!==null&&input.pending?.move!==undefined){this.phase='ready';this.roll(input.pending.move,now);}
    if(old.townHallRights?.length)this.rights[this.active]=clone(old.townHallRights);
    if(this.winner!==null)this.out[this.nextSeat(this.winner)]=true;
    if(this.phase==='planning'&&input.pending?.build!==null&&input.pending?.build!==undefined)this.resolveBuild(input.pending.build);
    if(this.phase==='reception'&&this.stay?.status==='awaiting'&&input.pending?.night!==null&&input.pending?.night!==undefined)this.rollNights(input.pending.night);
    if(!validateRulesState(this.snapshot().state))throw new Error('Alter Spielstand konnte nicht vollständig übernommen werden.');
    return this;
  }
}

export function validateRulesState(state){
  if(!state||!integer(state.count,2,4)||state.initialCount!==state.count||!integer(state.active,0,state.count-1))return false;
  if(stateKeys.some(key=>!Object.hasOwn(state,key)))return false;
  for(const key of ['cash','cars','out','completed'])if(!Array.isArray(state[key])||state[key].length!==state.count)return false;
  if(!state.cash.every(value=>integer(value,0,1e12))||!state.out.every(value=>typeof value==='boolean')||!state.cars.every(car=>integer(car.field,0,FIELD_COUNT-1)&&typeof car.departed==='boolean'))return false;
  if(!['ready','driving','arrived','planning','funding','reception','auction','rights','gameover'].includes(state.phase)||!integer(state.turnNumber,1,1e9)||!integer(state.rollSerial,0,1e9)||!integer(state.claimSequence,0,1e9))return false;
  if(state.winner!==null&&(!integer(state.winner,0,state.count-1)||state.out[state.winner]))return false;
  for(const key of ['boughtThisTurn','buildAttempted','freeBayUsed','bankStopped'])if(typeof state[key]!=='boolean')return false;
  if(!integer(state.lastRoll,0,6)||!state.completed.every(value=>integer(value,0,1e9))||typeof state.lastEvent!=='string'||!Array.isArray(state.ledger)||state.ledger.length>2000)return false;
  for(const h of HOTELS){const p=state.properties?.[h.id];if(!p||(p.owner!==null&&!integer(p.owner,0,state.count-1))||!integer(p.buildings,0,BUILD_RULES[h.id].buildings.length)||typeof p.facilities!=='boolean'||p.facilities&&p.buildings!==BUILD_RULES[h.id].buildings.length)return false;}
  if(!Array.isArray(state.claims)||state.claims.some(c=>!integer(c.id,1,state.claimSequence)||!integer(c.seat,0,state.count-1)||c.roll!==state.rollSerial||!['bank','townHall','stay'].includes(c.kind)))return false;
  if(!Array.isArray(state.deferredStays)||state.deferredStays.some(c=>c.kind!=='stay'||!integer(c.guest,0,state.count-1)||!integer(c.seat,0,state.count-1)||!HOTEL_BY_ID[c.hotel]||!integer(c.rate,1,1e9)))return false;
  const claims=state.claims.concat(state.deferredStays);
  if(new Set(claims.map(c=>c.id)).size!==claims.length)return false;
  if(state.claims.some(c=>c.kind==='bank'&&c.amount!==2000||c.kind==='townHall'&&(!Array.isArray(c.hotels)||c.hotels.some(id=>!HOTEL_BY_ID[id]))||c.kind==='stay'&&(!integer(c.guest,0,state.count-1)||!HOTEL_BY_ID[c.hotel]||!integer(c.rate,1,1e9))))return false;
  if(state.phase==='driving'){
    const move=state.move;if(!move||move.seat!==state.active||!integer(move.from,0,FIELD_COUNT-1)||!integer(move.steps,1,9)||!integer(move.rolled,1,6)||!Number.isFinite(move.started)||!Number.isFinite(move.duration)||move.duration<=0)return false;
  }else if(state.move!==null)return false;
  if(!state.rights||Array.isArray(state.rights)||Object.entries(state.rights).some(([seat,ids])=>!integer(Number(seat),0,state.count-1)||!Array.isArray(ids)||ids.some(id=>!HOTEL_BY_ID[id])))return false;
  if(['planning','funding'].includes(state.phase)&&(!state.pendingPlan||!HOTEL_BY_ID[state.pendingPlan.hotel]))return false;
  if(state.phase==='reception'&&(!state.stay||!integer(state.stay.guest,0,state.count-1)||!integer(state.stay.owner,0,state.count-1)||!HOTEL_BY_ID[state.stay.hotel]))return false;
  if(state.phase==='auction'&&(!state.auction||!HOTEL_BY_ID[state.auction.hotel]||!integer(state.auction.seller,0,state.count-1)||!Array.isArray(state.auction.eligible)))return false;
  if(Object.entries(state.bays??{}).some(([field,id])=>!integer(Number(field),0,FIELD_COUNT-1)||!HOTEL_BY_ID[id]||state.properties[id].owner===null||!state.properties[id].buildings))return false;
  return true;
}
