import {playerName} from './players.mjs?v=58';

// The host runs the unchanged Hotel rules. Members share persisted snapshots;
// the second player's actions are authenticated and relayed to that host.
const buttons=new Set(['roll','pass-turn','pause','local-buy','declare-build','roll-nights',
  'skip-reception','finish-reception','stay-no-bid','auction-sell','auction-no-bid','facility','bay','purchase']);
const fields=['build-hotel','build-count','auction-hotel','auction-bid','stay-hotel','stay-bid'];

export async function connectHotelRoom(bridge,room){
  let revision=-1,busy=false,replaying=false,lastApplied=-1,initialized=false;
  let acknowledgements=[],lastSignature='';
  const driver=crypto.randomUUID();
  const status=document.createElement('p');status.className='room-connection';status.role='status';
  status.textContent='Gemeinsame Partie wird verbunden …';document.body.append(status);
  document.querySelector('#hotel-back').href=room.roomUrl;
  document.querySelector('#hotel-back').textContent='Zur Lobby';
  for(const id of ['game-storage','reception-save','result-save','start-again','result-new','blue-computer']){
    const el=document.getElementById(id);if(el){if(id==='blue-computer')el.disabled=true;else el.hidden=true;}
  }
  const post=async(url,data)=>{
    const response=await fetch(url,{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json','X-CSRF-Token':room.csrf},body:JSON.stringify(data)});
    if(!response.ok)throw new Error(response.status===409?'Spielstand wird abgeglichen.':'Verbindung unterbrochen.');
    return response.json();
  };
  function allowed(seat,id){
    const game=bridge.game();
    if(game.active===seat)return true;
    return (game.phase==='funding'||game.phase==='reception')&&
      ['auction-sell','auction-no-bid','stay-no-bid','stay-auction'].includes(id);
  }
  function actionFor(target,kind='click'){
    const values={};for(const id of fields){const el=document.getElementById(id);if(el)values[id]=el.value;}
    const id=target.dataset.facility?'facility':target.dataset.buyBay?'bay':target.dataset.hotel?'purchase':target.id;
    const bayKind=target.dataset.buyBay??null;
    const bay=bayKind?{kind:bayKind,hotel:document.querySelector(`select[data-kind="${bayKind}"][data-choice="hotel"]`)?.value,
      field:document.querySelector(`select[data-kind="${bayKind}"][data-choice="field"]`)?.value}:null;
    return {kind,id,fields:values,hotel:target.dataset.facility??target.dataset.hotel??bridge.selection(),bay,turn:bridge.game().turnNumber};
  }
  async function send(action){
    if(!initialized){status.textContent='Warte auf den Host.';return;}
    try{
      await post(room.actionUrl,{nonce:crypto.randomUUID(),action});
      status.textContent='Aktion gesendet …';
    }catch(error){status.textContent=error.message+' Bitte erneut versuchen.';}
  }
  function intercept(event){
    if(replaying)return;
    let target=event.type==='submit'?event.target:event.target.closest?.('button');
    if(!target||!(buttons.has(target.id)||target.id==='stay-auction'||target.dataset.facility||target.dataset.buyBay||target.dataset.hotel))return;
    const action=actionFor(target,event.type==='submit'?'submit':'click');
    if(!initialized||!allowed(room.seat,action.id)){
      event.preventDefault();event.stopImmediatePropagation();status.textContent='Der andere Spieler ist am Zug.';return;
    }
    if(!room.host){
      event.preventDefault();event.stopImmediatePropagation();
      if(action.id==='pass-turn'&&bridge.game().canEndTurn)bridge.resumeLook?.();
      void send(action);
    }
  }
  document.addEventListener('click',intercept,true);
  document.addEventListener('submit',intercept,true);
  document.addEventListener('keydown',event=>{
    if(!document.getElementById('welcome').hidden||document.getElementById('board-panel').open)return;
    if(replaying||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(event.target.tagName))return;
    const id=event.code==='Space'?'roll':event.code==='KeyT'?'pass-turn':null;if(!id)return;
    if(!initialized||!allowed(room.seat,id)||!room.host){
      event.preventDefault();event.stopImmediatePropagation();
      if(initialized&&allowed(room.seat,id)){
        if(id==='pass-turn'&&bridge.game().canEndTurn)bridge.resumeLook?.();
        void send(actionFor(document.getElementById(id)));
      }
    }
  },true);
  function applyCommand(command){
    if(acknowledgements.includes(command.id))return;
    const action=command.payload;acknowledgements.push(command.id);
    if(!allowed(command.seat,action.id)||action.turn!==bridge.game().turnNumber)return;
    replaying=true;
    try{
      bridge.select(action.hotel);
      for(const id of fields){
        const el=document.getElementById(id);if(el&&action.fields[id]!==undefined){el.value=action.fields[id];el.dispatchEvent(new Event('change',{bubbles:true}));}
      }
      let el=document.getElementById(action.id);
      if(action.id==='facility'||action.id==='purchase')el=document.querySelector(`button[data-${action.id==='facility'?'facility':'hotel'}="${CSS.escape(action.hotel)}"]`);
      if(action.id==='bay'){
        const bay=action.bay;
        if(!bay||!['free','townHall'].includes(bay.kind))return;
        const offer=bridge.game().bayOffers(bay.kind).find(item=>item.hotel===bay.hotel);
        if(!offer?.fields.some(field=>String(field)===bay.field))return;
        for(const choice of ['hotel','field']){
          const input=document.querySelector(`select[data-kind="${action.bay.kind}"][data-choice="${choice}"]`);
          if(input){input.value=action.bay[choice];input.dispatchEvent(new Event('change',{bubbles:true}));}
        }
        el=document.querySelector(`button[data-buy-bay="${action.bay.kind}"]`);
      }
      if(!el||el.disabled)return;
      if(action.kind==='submit')el.requestSubmit();else el.click();
    }finally{replaying=false;}
  }
  async function tick(){
    if(busy)return;busy=true;
    try{
      const response=await fetch(room.statusUrl,{credentials:'same-origin',cache:'no-store'});
      if(!response.ok)throw new Error('Die Hotelrunde ist nicht erreichbar.');
      const state=await response.json();
      if(state.status!=='playing'){location.assign(room.roomUrl);return;}
      revision=state.revision;
      if(room.host){
        if(!initialized){bridge.start(state.snapshot,room.computer);initialized=true;}
        for(const command of state.commands??[])applyCommand(command);
        bridge.advance();
        const result=await post(room.snapshotUrl,{revision,snapshot:bridge.capture(),ack:acknowledgements,driver});
        revision=result.revision;acknowledgements=[];
        status.textContent=`Gemeinsame Partie · ${playerName(room.seat)}`;
      }else{
        const signature=state.snapshot?JSON.stringify([state.snapshot.game.revision,state.snapshot.pending,state.snapshot.game.phase,state.snapshot.view.paused]):'';
        if(state.snapshot&&signature!==lastSignature){bridge.apply(state.snapshot);lastSignature=signature;lastApplied=state.revision;initialized=true;}
        status.textContent=state.snapshot?`Gemeinsame Partie · ${playerName(room.seat)}`:'Warte, bis der Host die Partie öffnet …';
        if(state.snapshot_at&&Date.now()-Date.parse(state.snapshot_at)>8000)status.textContent='Warte auf den Host. Sein Spielfenster muss geöffnet bleiben.';
      }
      if(initialized)bridge.ready?.();
    }catch(error){if(!initialized){const message=document.getElementById('welcome-status');if(message)message.textContent=error.message+' Die Verbindung wird erneut versucht.';}status.textContent=error.message+' Deine Partie bleibt gespeichert.';}
    finally{busy=false;}
  }
  await tick();setInterval(tick,500);
}
