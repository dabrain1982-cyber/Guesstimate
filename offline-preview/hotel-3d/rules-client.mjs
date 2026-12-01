import * as T from './vendor/three.module.min.js';
import {BOARD,FIELDS,FIELD_TYPES,FIELD_COUNT,HOTELS,HOTEL_BY_ID,LAND_PRICES,BUILD_RULES,STAY_RULES,nightRate,wrap,ease,easeVelocity,toWorld,fieldName} from './drive-core.mjs';
import {createWorld,createCar} from './world.js?v=60rules';
import {HotelRulesGame} from './rules-core.mjs?v=60rules';
import {chooseComputerAction,computerBid,computerSaleHotel,createComputerPacer} from './computer52.mjs';
import {createHotelAudio} from './hotel-audio.mjs';

const room=window.HOTEL_ROOM;
if(!room||!Number.isInteger(room.capacity))throw new Error('Bitte öffne Hotel über deine Kontolobby.');
const $=selector=>document.querySelector(selector),canvas=$('#scene');
const colours=['#d83d4e','#147fbd','#359251','#c88d23'],carColours=['red','blue','green','gold'];
const name=seat=>room.players.find(player=>player.seat===seat)?.name??`Spieler ${seat+1}`;
const money=value=>Number(value).toLocaleString('de-DE');
const buildingName=index=>index===0?'Gebäude 1 · Hauptgebäude':`Gebäude ${index+1}`;
const buildingRangeName=(start,count)=>count===1?buildingName(start):`Gebäude ${start+1} bis ${start+count}`;
const parkPoints={fujiyama:[457,291],boomerang:[404,402],president:[139,357],royal:[92,191],
  waikiki:[118,77],tajMahal:[257,89],safari:[485,108],etoile:[277,255]};
const game=new HotelRulesGame(room.capacity,room.startSeat??0),audio=createHotelAudio({document,canvas});
let entered=false,connected=false,polling=false,renderKey='',lastFeedback=0,yaw=0,pitch=-.025,drag=null,receptionOpenedAt=0,receptionSkipped=false;
let baySelection=null;
let freeLookPreferred=false;
let serverRevision=0,feedback=[],applied=new Set(),acks=[],botQueued=new Map(),lastError='';
const driver=crypto.randomUUID(),pending=new Map(),drafts=new Map(),pacers=new Map(room.computerSeats.map(seat=>[seat,createComputerPacer()]));
const secureRandom=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new T.Scene(),world=createWorld(scene),rigs=Array.from({length:room.capacity},()=>new T.Group());
rigs.forEach(rig=>scene.add(rig));
const cars=rigs.map((rig,seat)=>createCar(rig,carColours[seat]));
const parking=rigs.map((_,seat)=>world.parking[seat%2].clone().add(new T.Vector3(seat>=2?2.5:0,0,seat>=2?3.5:0)));
const camera=new T.PerspectiveCamera(78,1,.035,230);camera.position.set(-.32,1.5,.62);camera.rotation.order='YXZ';rigs[room.seat].add(camera);
const remoteCamera=new T.PerspectiveCamera(68,1.98/.77,.035,230);remoteCamera.position.copy(camera.position);remoteCamera.rotation.x=-.025;
const target=new T.WebGLRenderTarget(768,Math.round(768/(1.98/.77)));target.texture.colorSpace=T.LinearSRGBColorSpace;
const screenMaterial=new T.MeshBasicMaterial({map:target.texture,side:T.DoubleSide,fog:false});
const point=new T.Vector3(),tangent=new T.Vector3();
try{const saved=JSON.parse(localStorage.getItem(`hotel.view.${room.roomId}.${room.seat}`));if(saved&&Number.isFinite(saved.yaw)&&Number.isFinite(saved.pitch)){yaw=saved.yaw;pitch=Math.max(-1.4,Math.min(1.4,saved.pitch));}}catch{}

function node(tag,text,className){const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;}
function heading(text){return node('h3',text);}
function message(text){return node('p',text);}
function enabledFor(seat=game.active){return connected&&entered&&seat===room.seat&&(!game.out[seat]||game.phase==='reception'&&game.stay?.guest===seat);}
function button(text,action,disabled=false){
  const element=node('button',text);element.type='button';element.disabled=disabled||!connected||!entered;
  if(action)element.addEventListener('click',()=>void send(action));return element;
}
function choice(key,options){
  const select=node('select');for(const [value,label] of options){const option=node('option',label);option.value=String(value);select.append(option);}
  if(drafts.has(key)&&options.some(([value])=>String(value)===drafts.get(key)))select.value=drafts.get(key);
  select.addEventListener('change',()=>drafts.set(key,select.value));return select;
}
function number(key,min,max){
  const input=node('input');input.type='number';input.min=String(min);input.max=String(max);input.step='1';
  input.value=String(Math.min(max,Math.max(min,Number(drafts.get(key)??min))));input.addEventListener('input',()=>drafts.set(key,input.value));return input;
}
function group(title){const div=node('section',undefined,'rules-actions-group');div.append(heading(title));return div;}
function connection(text){$('#connection').textContent=text;}
async function post(url,data){
  const response=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':room.csrf},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
  if(!response.ok){const error=new Error(response.status===409?'Die Partie wird abgeglichen. Ein anderes Hostfenster gegebenenfalls schließen.':'Die Verbindung ist unterbrochen. Bitte erneut versuchen.');error.status=response.status;throw error;}
  return response.json();
}
async function send(action,botSeat=null){
  if(!connected)return;
  const actor=botSeat??room.seat,key=actor+':'+JSON.stringify(action);
  if([...pending.values()].some(item=>item.key===key)||botSeat!==null&&botQueued.has(botSeat))return;
  if(botSeat===null&&action.type==='end'&&enabledFor()&&game.canEndTurn)resumeFreeLook();
  const nonce=crypto.randomUUID();pending.set(nonce,{key,actor,id:null});if(botSeat!==null)botQueued.set(botSeat,nonce);
  try{const response=await post(room.actionUrl,{nonce,action,roll:game.rollSerial,...(botSeat===null?{}:{botSeat})});pending.get(nonce).id=response.id;}
  catch(error){pending.delete(nonce);if(botSeat!==null)botQueued.delete(botSeat);lastError=error.message;connection(lastError);}
  renderKey='';
}
function acceptFeedback(items=[]){
  for(const item of items){
    for(const [nonce,p] of pending)if(p.id===item.id){pending.delete(nonce);botQueued.delete(p.actor);}
    if(item.actor===room.seat&&item.id>lastFeedback){lastFeedback=item.id;if(!item.ok){lastError=item.message;connection(item.message);}else lastError='';}
  }
}
async function poll(){
  if(polling)return;polling=true;
  try{
    const response=await fetch(room.statusUrl,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error('Die Hotelrunde ist nicht erreichbar.');
    const state=await response.json();if(!['playing','completed'].includes(state.status)){location.assign(room.roomUrl);return;}
    serverRevision=state.revision;
    if(room.host){
      if(!connected){if(state.snapshot)game.restore(state.snapshot);applied.clear();acks=[];feedback=[];}
      else{
        game.tick(Date.now());
        for(const command of state.commands??[]){
          if(applied.has(command.id))continue;
          const payload=command.payload;
          let result={ok:false,error:'version'};
          if(payload?.action&&Number.isInteger(payload.actor)&&payload.roll===game.rollSerial)result=game.execute(payload.action,payload.actor,secureRandom,Date.now());
          applied.add(command.id);acks.push(command.id);botQueued.delete(payload?.actor);
          feedback.push({id:command.id,actor:payload?.actor??command.seat,ok:!!result.ok,message:result.ok?'Aktion ausgeführt.':'Diese Aktion ist inzwischen nicht mehr möglich. Bitte die aktuelle Anzeige beachten.'});
        }
        feedback=feedback.slice(-30);
      }
      const snapshot=game.snapshot();snapshot.feedback=feedback;
      const result=await post(room.snapshotUrl,{revision:serverRevision,snapshot,driver,ack:acks.slice(0,60)});
      serverRevision=result.revision;acks=[];connected=true;acceptFeedback(feedback);
    }else if(state.snapshot?.format==='hotel-3d-rules'){
      game.restore(state.snapshot);connected=true;acceptFeedback(state.snapshot.feedback);
    }else connection('Warte, bis der Host die aktualisierte Hotelansicht geöffnet hat.');
    if(connected&&!lastError)connection(`Gemeinsame Partie · ${name(room.seat)}${game.out[room.seat]?' · ausgeschieden, du schaust zu':''}`);
    if(state.snapshot_at&&!room.host&&Date.now()-Date.parse(state.snapshot_at)>10000)connection('Warte auf den Host. Sein Spielfenster muss geöffnet bleiben.');
  }catch(error){connection(error.message);if(room.host&&error.status===409)connected=false;}
  finally{polling=false;}
}
function botAction(seat){
  const claim=game.claims.find(c=>c.seat===seat);
  if(claim)return {type:'claim',id:claim.id};
  if(game.phase==='auction'){
    const auction=game.auction;if(!auction.eligible.includes(seat)||auction.highest===seat||auction.passed.includes(seat))return null;
    const value=computerBid(game,auction.hotel,seat),minimum=auction.amount===null?0:auction.amount+1;
    return value!==null&&value>=minimum?{type:'bid',amount:value}:{type:'passBid'};
  }
  if(game.active!==seat)return null;
  if(game.phase==='funding'||game.phase==='reception'&&game.stay?.status==='funding'){
    const hotel=computerSaleHotel(game,seat);return hotel?{type:'auction',hotel}:null;
  }
  if(game.phase==='planning')return {type:'buildDie'};
  const view=game.phase==='rights'?new Proxy(game,{get:(target,key)=>key==='phase'?'arrived':Reflect.get(target,key,target)}):game;
  const action=chooseComputerAction(view,seat);if(!action)return null;
  switch(action.kind){
    case 'roll':return {type:'roll'};case 'end':return {type:'end'};case 'nights':return {type:'nights'};case 'finish':return {type:'finishStay'};
    case 'buy':return {type:'buy',hotel:action.hotel};case 'build':return {type:'build',hotel:action.hotel,count:action.count};
    case 'facility':return {type:'facility',hotel:action.hotel};case 'bay':return {type:'bay',hotel:action.hotel,field:action.field,kind:action.bayKind};default:return null;
  }
}
function stepComputers(now){
  if(!room.host||!connected||!entered)return;
  for(const seat of room.computerSeats){
    if(game.out[seat]&&!(game.phase==='reception'&&game.stay?.guest===seat))continue;
    const action=botAction(seat),pacer=pacers.get(seat);
    if(!action){pacer.reset();continue;}
    const key=JSON.stringify([game.revision,seat,action]);
    if(pacer.ready(now,key,botQueued.has(seat),action.type==='claim'?650:1250))void send(action,seat);
  }
}
function playerCards(){
  const holder=$('#players');holder.replaceChildren();
  for(const player of room.players){
    const seat=player.seat,card=node('div');card.style.setProperty('--seat-color',colours[seat]);card.dataset.active=String(game.active===seat);card.dataset.out=String(game.out[seat]);
    if(player.portrait){
      const frame=node('span',undefined,'rules-avatar'),image=node('img');image.src=player.portrait.url;image.alt=player.portrait.alt;
      const crop=player.portrait.head_crop??player.portrait.crop;image.style.width=`${crop.scale*100}%`;image.style.left=`${crop.left??(100-crop.scale*100)/2}%`;image.style.top=`${crop.top}%`;frame.append(image);card.append(frame);
    }
    card.append(node('span',player.name,'rules-name'),node('strong',money(game.cash[seat]),'rules-cash'),node('small',game.out[seat]?'Ausgeschieden':`${game.ownedHotels(seat).length} Grundstücke`,'rules-property'));holder.append(card);
  }
}
function claimNodes(){
  const result=[];
  for(const claim of game.claims){
    const label=claim.kind==='bank'?'2.000 von der Bank einfordern':claim.kind==='townHall'?'Rathausrecht: Eingänge einfordern':`Übernachtung von ${name(claim.guest)} einfordern`;
    if(claim.seat===room.seat){const item=button(label,{type:'claim',id:claim.id});item.append(node('small','Vor dem nächsten Bewegungswurf verlangen.'));result.push(item);}
    else result.push(message(`${name(claim.seat)} kann ${claim.kind==='bank'?'Bankgeld':claim.kind==='townHall'?'Rathausrechte':`die Übernachtung von ${name(claim.guest)}`} einfordern.`));
  }
  if(game.rights[room.seat]?.length&&room.seat!==game.active&&['ready','arrived'].includes(game.phase))result.push(button('Meine eingeforderten Eingänge platzieren',{type:'rights'}));
  return result;
}
function renderField(){
  const field=FIELDS[game.cars[game.active].field],holder=$('#field-actions');holder.replaceChildren();
  $('#field-title').textContent=`${name(game.active)} · ${fieldName(field.index)} · ${FIELD_TYPES[field.type].title}`;
  $('#last-event').textContent=game.lastEvent;
  let help=game.phase==='ready'?'Zuerst würfeln. Die Feldaktion gilt nach der Fahrt.':game.phase==='driving'?'Das Cabrio fährt zum Haltefeld. Offene Ansprüche kannst du bereits einfordern.':field.type==='buy'?'Hier darfst du eines der angrenzenden Grundstücke kaufen.':field.type==='build'?'Baufeld: Hier baust du auf einem bereits eigenen Grundstück. Grundstückskäufe sind auf Kauffeldern möglich.':FIELD_TYPES[field.type].title;
  if(game.phase==='rights')help='Dein eingefordertes Rathausrecht: einen Eingang je bereits gebautem Hotel platzieren. Mit „Fertig“ geht die unterbrochene Runde weiter.';
  if(game.winner!==null)help=`${name(game.winner)} gewinnt. Die Partie ist beendet.`;
  $('#field-rule').textContent=help;
  if(!['arrived','rights','planning'].includes(game.phase))return;
  const can=enabledFor();
  if(game.phase==='planning'){holder.append(button('Baugenehmigung würfeln',{type:'buildDie'},!can));return;}
  const purchases=game.purchaseOffers();
  if(purchases.length){const section=group('Grundstück kaufen');for(const offer of purchases){const label=`${offer.takeover?'Übernehmen':'Kaufen'}: ${HOTEL_BY_ID[offer.id].name} · ${money(offer.price)}${offer.reason==='funds'?' · zu wenig Spielgeld':offer.reason==='owned'?' · bereits dein Grundstück':offer.reason==='built'?' · bereits bebaut':''}`;section.append(button(label,{type:'buy',hotel:offer.id},!can||!offer.available));}holder.append(section);}
  if(game.boughtThisTurn)holder.append(message('Kauf abgeschlossen. Dein Besitz ist oben und auf der Faltkarte eingetragen.'));
  const offers=game.constructionOffers().filter(offer=>offer.quote.ok);
  if(offers.length){
    const section=group('Hotel bauen'),hotel=choice('build-hotel',offers.map(offer=>[offer.hotel,HOTEL_BY_ID[offer.hotel].name])),count=node('select'),price=message('');
    const update=()=>{const p=game.properties[hotel.value],free=field.type==='freeBuild',max=free?1:BUILD_RULES[hotel.value].buildings.length-p.buildings;count.replaceChildren();for(let i=1;i<=max;i++){const option=node('option',p.buildings===BUILD_RULES[hotel.value].buildings.length?'Freizeitanlage':buildingRangeName(p.buildings,i));option.value=String(i);count.append(option);}const value=Math.min(max,Number(drafts.get('build-count')??1));count.value=String(value||1);const quote=game.quoteBuild(hotel.value,Number(count.value));price.textContent=quote.free?'Eine Bauphase kostenlos.':`Baupreis ${money(quote.baseCost)} · Doppelpreisrisiko ${money(quote.maxCost)}`;};
    hotel.addEventListener('change',update);count.addEventListener('change',()=>{drafts.set('build-count',count.value);const quote=game.quoteBuild(hotel.value,Number(count.value));price.textContent=quote.free?'Eine Bauphase kostenlos.':`Baupreis ${money(quote.baseCost)} · Doppelpreisrisiko ${money(quote.maxCost)}`;});update();
    const submit=button('Bauauftrag festlegen',null,!can);submit.addEventListener('click',()=>void send({type:'build',hotel:hotel.value,count:Number(count.value)}));section.append(hotel,count,price,submit);holder.append(section);
  }
  if(game.buildResolution?.success){const resolution=game.buildResolution,view=button(HOTEL_BY_ID[resolution.hotel].name+' – Bau ansehen');view.addEventListener('click',()=>lookAtHotel(resolution.hotel,resolution.kind==='facilities'));holder.append(view);}
  const facilities=game.facilityOffers();if(facilities.length){const section=group('Freizeitanlagen');section.append(message('Nach vollständigem Ausbau in späteren Zügen von jedem Standort aus kaufbar.'));for(const offer of facilities)section.append(button(`${HOTEL_BY_ID[offer.hotel].name} · ${money(offer.cost)}`,{type:'facility',hotel:offer.hotel},!can||!offer.available));holder.append(section);}
  for(const kind of ['free','townHall'])for(const offer of game.bayOffers(kind)){
    const section=group(`${kind==='free'?'Gratis-Eingang':'Rathaus-Eingang'} · ${HOTEL_BY_ID[offer.hotel].name}`),fieldSelect=choice('bay-'+kind+'-'+offer.hotel,offer.fields.map(index=>[index,fieldName(index)]));
    const disabled=!can||game.cash[game.active]<offer.price;
    const submit=button(`Eingang platzieren · ${money(offer.price)}`,null,disabled);
    submit.addEventListener('click',()=>void send({type:'bay',hotel:offer.hotel,field:Number(fieldSelect.value),kind}));
    const onMap=button('Eingang auf der Faltkarte setzen',null,disabled);
    onMap.addEventListener('click',()=>openBoard({kind,hotel:offer.hotel,turn:game.turnNumber}));
    section.append(fieldSelect,submit,onMap);holder.append(section);
  }
}
function auctionStarter(holder){
  if(!enabledFor()){holder.append(message(`${name(game.active)} muss ein Hotel zur Finanzierung auswählen.`));return;}
  if(!game.ownedHotels(game.active).length){holder.append(message('Du hast noch einen offenen Bankanspruch. Fordere ihn vor dem nächsten Wurf ein oder verzichte darauf.'),button('Ansprüche nicht nutzen und ausscheiden',{type:'forfeitClaims'}));return;}
  const choices=game.ownedHotels(game.active).map(h=>[h.id,h.name]),select=choice('sell-hotel',choices),submit=button('Ganzes Hotel versteigern');
  submit.addEventListener('click',()=>void send({type:'auction',hotel:select.value}));holder.append(message('Gebäude, Freizeitanlage und Eingänge werden zusammen verkauft.'),select,submit);
}
function renderReception(){
  const modal=$('#reception'),holder=$('#reception-actions');
  const show=['reception','auction','funding'].includes(game.phase);
  if(!show){if(modal.open)modal.close();return;}
  holder.replaceChildren();$('#reception-player').textContent=`${name(game.active)} · ${money(game.cash[game.active])} Spielgeld`;
  const hotel=game.auction?.hotel??game.stay?.hotel??game.pendingPlan?.hotel;
  $('#reception-scene').dataset.hotel=hotel;$('#reception-scene').dataset.guest=game.active===0?'rot':'blau';$('#reception-sign').textContent=HOTEL_BY_ID[hotel]?.name??'';
  if(game.phase==='auction'){
    const auction=game.auction;$('#reception-title').textContent=`Versteigerung · ${HOTEL_BY_ID[auction.hotel].name}`;
    holder.append(message(auction.highest===null?'Noch kein Gebot. Es gibt keinen Mindestpreis.':`Höchstgebot: ${name(auction.highest)} · ${money(auction.amount)}`));
    for(const seat of auction.eligible){const item=node('p',`${name(seat)} · ${money(game.cash[seat])}${auction.highest===seat?' · Höchstbietender':auction.passed.includes(seat)?' · passt':' · darf bieten'}`,'auction-player');item.style.setProperty('--seat-color',colours[seat]);holder.append(item);}
    if(auction.eligible.includes(room.seat)&&auction.highest!==room.seat){
      const minimum=auction.amount===null?0:auction.amount+1,input=number('auction-bid',minimum,game.cash[room.seat]);input.setAttribute('aria-label','Dein Gebot');const submit=button('Gebot abgeben',null,game.cash[room.seat]<minimum);submit.addEventListener('click',()=>void send({type:'bid',amount:Number(input.value)}));holder.append(input,submit,button('Kein höheres Gebot',{type:'passBid'}));
    }
  }else if(game.phase==='funding'){
    $('#reception-title').textContent='Verbindlichen Bau finanzieren';holder.append(message(`Benötigt: ${money(game.pendingPlan.cost)}. Beim Verkauf der geplanten Baustelle entfällt der Bauauftrag.`));auctionStarter(holder);
  }else{
    const stay=game.stay;$('#reception-title').textContent=`Aufenthalt · ${HOTEL_BY_ID[stay.hotel].name}`;
    holder.append(message(`${name(stay.guest)} zahlt an ${name(stay.owner)} · ${money(stay.rate)} je Nacht.`));
    if(stay.status==='awaiting')holder.append(button('Übernachtungen würfeln',{type:'nights'},!enabledFor(stay.guest)));
    else{
      holder.append(heading(`${stay.nights} Nächte · ${money(stay.amount)} Spielgeld`));
      if(stay.status==='funding')auctionStarter(holder);
      else holder.append(message(`Bezahlt: ${money(stay.paid)}${game.out[stay.guest]?' · '+name(stay.guest)+' scheidet aus.':''}`),button('Zurück zur Runde',{type:'finishStay'},!enabledFor(stay.guest)));
    }
  }
  const myClaims=claimNodes().filter(element=>element.tagName==='BUTTON');if(myClaims.length)holder.append(...myClaims);
  if(entered&&!modal.open){receptionOpenedAt=performance.now();receptionSkipped=false;modal.showModal();}
}
function svgElement(tag,attributes,text){const element=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attributes))element.setAttribute(key,String(value));if(text!==undefined)element.textContent=text;return element;}
function currentBayOffer(){
  if(!baySelection||!enabledFor()||baySelection.turn!==game.turnNumber)return null;
  return game.bayOffers(baySelection.kind).find(offer=>offer.hotel===baySelection.hotel&&game.cash[game.active]>=offer.price)??null;
}
function selectBayField(field){
  if(!$('#board-panel').open||!currentBayOffer()?.fields.includes(field))return;
  const {kind,hotel}=baySelection;
  baySelection=null;
  $('#board-panel').close();
  void send({type:'bay',kind,hotel,field});
}
function mapSymbol(svg,x,y,label,text,built,color,building=false){
  const group=svgElement('g',{transform:`translate(${x} ${y})`});
  group.append(svgElement('title',{},label));
  if(building&&built){
    group.append(svgElement('path',{d:'M-8-2 0-9 8-2V7H-8Z',fill:color,stroke:'#26394b','stroke-width':1}));
  }else{
    group.append(svgElement('rect',{x:-8,y:-7,width:16,height:14,rx:2,fill:built?color:'#fff2cf',stroke:'#26394b','stroke-width':1,'stroke-dasharray':built?'none':'2 1'}));
  }
  group.append(svgElement('text',{x:0,y:4,'font-size':8,'text-anchor':'middle','font-weight':700,fill:built?'#fffaf0':'#26394b'},text));
  svg.append(group);
}
const mapPosition=point=>[point.x/BOARD.scale+281,point.z/BOARD.scale+220];
const mapWorldPoint=new T.Vector3();
const mapTangent=new T.Vector3();
function mapRoadside(field,side) {
  world.getPointAt(field.index/FIELD_COUNT,mapWorldPoint);
  world.getTangentAt(field.index/FIELD_COUNT,mapTangent);
  const [x,y]=mapPosition(mapWorldPoint),offset=side==='left'?-16:16;
  return [x-mapTangent.z*offset,y+mapTangent.x*offset];
}
function drawMap(svg,mini=false){
  svg.replaceChildren();const active=FIELDS[game.cars[game.active].field];svg.setAttribute('viewBox',mini?`${active.point[0]-95} ${active.point[1]-75} 190 150`:'0 0 563 440');
  for(const hotel of HOTELS){const p=game.properties[hotel.id],polygon=svgElement('polygon',{points:hotel.polygon.map(point=>point.join(',')).join(' '),fill:p.owner===null?hotel.color:colours[p.owner],'fill-opacity':p.owner===null?.4:.5,stroke:'#654c36','stroke-width':1});svg.append(polygon);if(!mini)svg.append(svgElement('text',{x:hotel.label[0],y:hotel.label[1],'font-size':10,'text-anchor':'middle',fill:'#172b43'},hotel.name));}
  svg.append(svgElement('polyline',{points:[...FIELDS,FIELDS[0]].map(field=>field.point.join(',')).join(' '),fill:'none',stroke:'#ddcfa7','stroke-width':25,'stroke-linejoin':'round'}));
  for(const field of FIELDS){
    const [x,y]=field.point;
    svg.append(svgElement('circle',{cx:x,cy:y,r:field.index===active.index?10:5,fill:FIELD_TYPES[field.type].color,stroke:'#243b50','stroke-width':field.index===active.index?2:1}));
    if(!mini)svg.append(svgElement('text',{x,y:y+3,'font-size':7,'text-anchor':'middle'},field.index));
    const id=game.bays[field.index];
    if(id)mapSymbol(svg,...mapRoadside(field,field.left===id?'left':'right'),HOTEL_BY_ID[id].name+' · Eingang','P',true,colours[game.properties[id].owner]);
  }
  for(const hotel of HOTELS){
    const property=game.properties[hotel.id],color=property.owner===null?'#42556c':colours[property.owner];
    for(const [index,position] of hotel.buildings.entries()){
      const built=index<property.buildings;
      mapSymbol(svg,...position,`${hotel.name} · ${buildingName(index)} · ${built?'gebaut':'Bauplatz frei'}`,String(index+1),built,color,true);
    }
    mapSymbol(svg,...parkPoints[hotel.id],hotel.name+(property.facilities?' · Freizeitanlage gebaut':' · Bauplatz für die Freizeitanlage'),'Park',property.facilities,'#216047');
  }
  parking.forEach((position,seat)=>mapSymbol(svg,...mapPosition(position),'Startparkplatz · '+name(seat),'P',true,'#475b70'));
  game.cars.forEach((car,seat)=>{
    if(game.out[seat])return;
    const [x,y]=car.departed?FIELDS[car.field].point:mapPosition(parking[seat]);
    svg.append(svgElement('circle',{cx:x,cy:y-8,r:5,fill:colours[seat],stroke:'#fff','stroke-width':1.5}));
    if(!mini)svg.append(svgElement('text',{x,y:y-16,'font-size':8,'text-anchor':'middle'},name(seat)));
  });
  if(mini)return;
  const offer=currentBayOffer();
  svg.setAttribute('role',baySelection?'group':'img');
  if(!offer)return;
  for(const index of offer.fields){
    const field=FIELDS[index],side=field.left===offer.hotel?'left':'right';
    const [cx,cy]=mapRoadside(field,side),[x,y]=field.point;
    const marker=svgElement('g',{tabindex:0,role:'button','aria-label':`Eingang auf ${fieldName(index)} setzen`});
    marker.classList.add('rules-bay-target');
    marker.append(svgElement('line',{x1:x,y1:y,x2:cx,y2:cy,stroke:'#255040','stroke-width':3}),
      svgElement('circle',{cx,cy,r:8}),svgElement('circle',{cx:x,cy:y,r:8}),
      svgElement('text',{x,y:y+3,'text-anchor':'middle'},index));
    marker.addEventListener('click',()=>selectBayField(index));
    marker.addEventListener('keydown',event=>{
      if(event.key!=='Enter'&&event.key!==' ')return;
      event.preventDefault();
      if(!event.repeat)selectBayField(index);
    });
    svg.append(marker);
  }
}
function lookAtHotel(id,facilities=false){
  const property=game.properties[id];if(!property)return;
  const model=facilities?world.facilityModels.get(id):world.hotelModels.get(id)?.[Math.max(0,property.buildings-1)];
  if(!model)return;
  model.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);
  const bounds=new T.Box3().setFromObject(model),target=new T.Vector3();
  if(bounds.isEmpty()){model.getWorldPosition(target);target.y+=1.5;}else bounds.getCenter(target);
  const direction=camera.parent.worldToLocal(target).sub(camera.position);
  yaw=Math.atan2(-direction.x,-direction.z);pitch=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
  drag=null;canvas.focus({preventScroll:true});
  $('#hint').textContent=`Blick auf ${HOTEL_BY_ID[id].name}. Dein Cabrio bleibt stehen. R schaut wieder nach vorne.`;
}

function showHotelCard(id){
  const hotel=HOTEL_BY_ID[id],property=game.properties[id],rule=BUILD_RULES[id],stay=STAY_RULES[id],holder=$('#hotel-card-content');holder.replaceChildren();
  $('#hotel-card-title').textContent=hotel.name+' · Eigentümerkarte';
  holder.append(message(property.owner===null?'Grundstück frei':`Besitzer: ${name(property.owner)}`),message(`Grundstück: ${money(LAND_PRICES[id])} · Zwangskauf unbebaut: ${money(LAND_PRICES[id]/2)} · Eingang: ${money(stay.bay)}`));
  const costs=node('ul');rule.buildings.forEach((cost,index)=>costs.append(node('li',`${buildingName(index)}: ${money(cost)}`)));costs.append(node('li',`Freizeitanlage: ${money(rule.facilities)}`));holder.append(heading('Baukosten in vorgeschriebener Reihenfolge'),costs,heading('Übernachtungskosten'));
  const table=node('table'),head=node('tr');head.append(node('th','Ausbau'));for(let nights=1;nights<=6;nights++)head.append(node('th',`${nights} ${nights===1?'Nacht':'Nächte'}`));table.append(head);
  for(const [index,rate] of stay.rates.entries()){const row=node('tr');row.append(node('th',index===0?'Hauptgebäude':`${index} Erweiterungen`));for(let nights=1;nights<=6;nights++)row.append(node('td',money(rate*nights)));table.append(row);}
  const parks=node('tr');parks.append(node('th','Mit Freizeitanlage'));for(let nights=1;nights<=6;nights++)parks.append(node('td',money(stay.facilities*nights)));table.append(parks);holder.append(table);
  $('#hotel-card').showModal();
}
function renderMaps(){
  drawMap($('#local-map'),true);$('#local-field').textContent=`${name(game.active)} · ${fieldName(game.cars[game.active].field)}`;
  const field=FIELDS[game.cars[game.active].field],options=$('#local-options');options.replaceChildren();
  for(const side of ['left','right'])if(field[side]){const id=field[side],p=game.properties[id],item=button(`${side==='left'?'Links':'Rechts'}: ${HOTEL_BY_ID[id].name} · ${p.owner===null?'frei':name(p.owner)} · Ansehen`),card=button('Hotelkarte · '+HOTEL_BY_ID[id].name);item.addEventListener('click',()=>lookAtHotel(id));card.addEventListener('click',()=>showHotelCard(id));options.append(item,card);}
  drawMap($('#board-map'));const hotels=$('#board-hotels');hotels.replaceChildren();
  const note=$('#board-placement'),offer=currentBayOffer();
  note.hidden=!baySelection;
  note.textContent=offer?`${HOTEL_BY_ID[offer.hotel].name} · Markiertes Feld anklicken · ${offer.price?money(offer.price)+' Spielgeld':'kostenlos'}`:'In diesem Zug ist hier kein Eingang mehr verfügbar.';
  hotels.hidden=Boolean(baySelection);
  for(const hotel of HOTELS){const p=game.properties[hotel.id],item=button(`${hotel.name} · ${p.owner===null?'frei · '+money(LAND_PRICES[hotel.id]):name(p.owner)} · ${p.buildings}/${BUILD_RULES[hotel.id].buildings.length}${p.facilities?' · Park':''} · ${money(nightRate(hotel.id,p))}/Nacht · Hotelkarte`);item.style.borderLeft='6px solid '+(p.owner===null?hotel.color:colours[p.owner]);item.addEventListener('click',()=>{$('#board-panel').close();showHotelCard(hotel.id);});hotels.append(item);}
  $('#bank-rule').textContent=game.bankStopped?'Nur noch zwei aus einer größeren Partie: Die Bank zahlt nicht mehr.':'Beim Passieren der Bank: 2.000 rechtzeitig einfordern. Alle Ansprüche verfallen beim nächsten Bewegungswurf.';
}
function render(){
  const key=JSON.stringify([game.revision,connected,entered,pending.size,lastError]);if(key===renderKey)return;renderKey=key;
  playerCards();$('#claims').replaceChildren(...claimNodes());renderField();renderReception();renderMaps();
  world.updateOwnership(game.ownership);world.updateProperties(game.properties);world.updateBays(game.bays,game.properties);renderer.shadowMap.needsUpdate=true;
  $('#turn-number').textContent=`Zug ${game.turnNumber} · ${name(game.active)}`;
  $('#turn-label').textContent=game.winner!==null?`${name(game.winner)} gewinnt!`:`${name(game.active)} ist am Zug`;
  $('#roll').disabled=!enabledFor()||!game.canRoll;$('#pass-turn').disabled=!enabledFor()||!game.canEndTurn;
  $('#pass-turn').innerHTML=game.phase==='rights'?'Fertig':'Zug beenden <kbd>T</kbd>';
  $('#skip-bonus').hidden=!game.canRoll||game.lastRoll!==6;$('#skip-bonus').disabled=!enabledFor();
  $('#pause').disabled=!enabledFor()||!game.move;$('#pause').textContent=game.move?.pausedAt!==undefined&&game.move?.pausedAt!==null?'Weiterfahren':'Fahrt pausieren';
  $('#dice').dataset.face=String(game.lastRoll||1);$('#dice').setAttribute('aria-label',`Gewürfelt: ${game.lastRoll||'noch nicht'}`);
  $('#turn-next').textContent=game.phase==='ready'?(game.lastRoll===6?'Zusatzwurf oder freiwillig auslassen':'Jetzt würfeln'):game.phase==='arrived'?(game.boughtThisTurn?'Kauf abgeschlossen':FIELD_TYPES[FIELDS[game.cars[game.active].field].type].title):game.phase==='rights'?'Eingänge platzieren':game.phase==='auction'?'Versteigerung':game.phase==='reception'?'Übernachtung':game.phase==='funding'?'Bau finanzieren':game.phase==='planning'?'Bauwürfel':'Unterwegs';
  $('#turn-reason').textContent=game.out[room.seat]?'Du bist ausgeschieden und kannst weiter zuschauen.':`Du spielst ${name(room.seat)}. Ansprüche vor dem nächsten Wurf einfordern.`;
  canvas.dataset.phase=game.phase;canvas.dataset.active=String(game.active);canvas.dataset.ruleVersion='2';canvas.dataset.players=String(game.count);canvas.dataset.properties=JSON.stringify(game.properties);
}
function resize(){const width=window.innerWidth,height=window.innerHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
$('#welcome-greeting').textContent=`Schön, dass du da bist, ${name(room.seat)}.`;
$('#enter').addEventListener('click',()=>{if(!connected)return;entered=true;$('#welcome').hidden=true;void audio.prime();canvas.focus();renderKey='';});
$('#roll').addEventListener('click',()=>void send({type:'roll'}));$('#pass-turn').addEventListener('click',()=>void send({type:'end'}));$('#skip-bonus').addEventListener('click',()=>void send({type:'skipBonus'}));$('#pause').addEventListener('click',()=>void send({type:'pause'}));
const boardPanel=$('#board-panel'),gloveboxButton=$('#glovebox'),gloveAnchor=new T.Vector3();
let boardCar=null;
function openBoard(selection=null){
  if(boardPanel.open||$('#reception').open)return;
  baySelection=selection;
  renderMaps();
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  drag=null;
  boardCar=camera.parent===rigs[room.seat]?cars[room.seat]:null;
  boardCar?.setGloveboxOpen(true);
  boardPanel.showModal();
}
function updateGlovebox(){
  const car=cars[room.seat];
  const anchor=car.glovebox.getWorldPosition(gloveAnchor).project(camera);
  const hidden=!entered||game.out[room.seat]||boardPanel.open||$('#reception').open
    ||document.pointerLockElement===canvas||Math.abs(anchor.x)>.92||Math.abs(anchor.y)>.9||Math.abs(anchor.z)>=1;
  gloveboxButton.hidden=hidden;
  if(hidden)return;
  const rect=canvas.getBoundingClientRect();
  gloveboxButton.style.left=`${rect.left+(anchor.x+1)*rect.width/2}px`;
  gloveboxButton.style.top=`${rect.top+(1-anchor.y)*rect.height/2}px`;
}
$('#show-board').addEventListener('click',()=>openBoard());
gloveboxButton.addEventListener('click',()=>openBoard());
$('#board-close').addEventListener('click',()=>boardPanel.close());
boardPanel.addEventListener('close',()=>{
  boardCar?.setGloveboxOpen(false);boardCar=null;baySelection=null;
});
$('#rules-open').addEventListener('click',()=>$('#rules-dialog').showModal());$('#rules-close').addEventListener('click',()=>$('#rules-dialog').close());
$('#hotel-card-close').addEventListener('click',()=>$('#hotel-card').close());
$('#reception').addEventListener('cancel',event=>event.preventDefault());
$('#skip-reception').addEventListener('click',()=>{receptionSkipped=true;});
function look(dx,dy){const factor=Number($('#sensitivity').value)*.0025;yaw-=dx*factor;pitch=Math.max(-1.4,Math.min(1.4,pitch-dy*factor));}
canvas.addEventListener('pointerdown',event=>{if(!entered||event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
canvas.addEventListener('pointermove',event=>{if(document.pointerLockElement===canvas){look(event.movementX,event.movementY);return;}if(!drag)return;look(event.clientX-drag.x,event.clientY-drag.y);drag.x=event.clientX;drag.y=event.clientY;});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
async function requestFreeLook(){
  try{await canvas.requestPointerLock();}catch{$('#hint').textContent='Zum Umsehen die linke Maustaste halten und ziehen.';}
}
function resumeFreeLook(){
  if(freeLookPreferred&&entered&&!document.hidden&&!document.querySelector('dialog[open]')&&document.pointerLockElement!==canvas)void requestFreeLook();
}
document.addEventListener('pointerlockchange',()=>{
  const locked=document.pointerLockElement===canvas;
  if(locked){freeLookPreferred=true;drag=null;canvas.focus({preventScroll:true});}
  $('#free-look').hidden=locked;
});
$('#free-look').addEventListener('click',()=>void requestFreeLook());
window.addEventListener('keydown',event=>{
  if(!entered||document.querySelector('dialog[open]')||event.target.closest('input,select,button,a,textarea')||event.ctrlKey||event.altKey||event.metaKey)return;
  if(event.code==='Space'){event.preventDefault();if(!event.repeat&&enabledFor()&&game.canRoll)void send({type:'roll'});}
  if(event.code==='KeyT'){event.preventDefault();if(!event.repeat&&enabledFor()&&game.canEndTurn)void send({type:'end'});}
  if(event.code==='KeyR'){yaw=0;pitch=-.025;}
});
window.addEventListener('pagehide',()=>{try{localStorage.setItem(`hotel.view.${room.roomId}.${room.seat}`,JSON.stringify({yaw,pitch}));}catch{}});
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();connection('Die 3D-Anzeige wurde unterbrochen. Bitte neu laden.');renderer.setAnimationLoop(null);});

function frame(now){
  if(room.host&&connected)game.tick(Date.now());stepComputers(now);render();
  if($('#reception').open){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;$('#reception-scene').dataset.pose=receptionSkipped||reduced?'2':String(Math.min(2,Math.floor((now-receptionOpenedAt)/1000)));}
  if(connected&&world.artAssetsReady){$('#enter').disabled=false;$('#enter').textContent='Einsteigen';$('#welcome-status').textContent=`${room.players.map(player=>player.name).join(', ')} – eure Partie ist bereit.`;}
  const progress=game.moveProgress(Date.now());let speed=0;
  game.cars.forEach((car,seat)=>{
    const moving=game.move?.seat===seat&&game.phase==='driving',field=moving?game.move.from+game.move.steps*ease(progress):car.field;
    world.getPointAt(wrap(field)/FIELD_COUNT,point);world.getTangentAt(wrap(field)/FIELD_COUNT,tangent);
    const parked=!moving&&car.departed&&game.bays[car.field],lane=parked?5.35:[-1.8,-.6,.6,1.8][seat];point.x-=tangent.z*lane;point.z+=tangent.x*lane;
    rigs[seat].visible=!game.out[seat];
    if(!car.departed){rigs[seat].position.copy(parking[seat]);rigs[seat].rotation.y=Math.PI;}
    else{const merge=moving&&game.move.firstTrip?ease(Math.min(1,game.move.steps*ease(progress))):1;rigs[seat].position.copy(parking[seat]).lerp(point,merge);const heading=Math.atan2(-tangent.x,-tangent.z);rigs[seat].rotation.y=Math.PI+Math.atan2(Math.sin(heading-Math.PI),Math.cos(heading-Math.PI))*merge;}
    rigs[seat].position.y=.06;const kph=moving&&game.move.pausedAt==null?game.move.steps/(game.move.duration/1000)*easeVelocity(progress)*world.metresPerField(field)*3.6:0;cars[seat].setSpeed(kph);if(seat===game.active)speed=kph;
  });
  const viewSeat=game.out[room.seat]?game.active:room.seat;if(camera.parent!==rigs[viewSeat])rigs[viewSeat].add(camera);camera.rotation.set(pitch,yaw,0,'YXZ');
  const remote=entered&&!game.out[room.seat]&&game.active!==room.seat;
  cars[room.seat].windshield.material=cars[room.seat].clearGlassMaterial;
  if(remote){
    rigs[game.active].add(remoteCamera);cars[room.seat].windshield.visible=false;const body=cars[game.active].bodyExceptHood.visible;cars[game.active].bodyExceptHood.visible=false;
    try{renderer.setRenderTarget(target);renderer.render(scene,remoteCamera);}finally{renderer.setRenderTarget(null);cars[room.seat].windshield.visible=true;cars[game.active].bodyExceptHood.visible=body;}
    cars[room.seat].windshield.material=screenMaterial;
  }
  world.environment?.update(now);renderer.render(scene,camera);updateGlovebox();
  const last=game.ledger.at(-1);audio.update({now,entered,phase:game.phase,active:game.active,rolling:game.phase==='driving'&&progress<.05,moving:!!game.move,paused:game.move?.pausedAt!=null,speed,coast:FIELDS[game.cars[game.active].field].left==='waikiki',ledgerLength:game.ledger.length,ledgerKind:last?.kind,buildKey:game.buildResolution?JSON.stringify(game.buildResolution):'',buildSuccess:game.buildResolution?.success});
}
await poll();setInterval(()=>void poll(),400);renderer.setAnimationLoop(frame);
