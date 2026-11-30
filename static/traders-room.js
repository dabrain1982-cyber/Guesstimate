import {installConfirmations} from './traders-confirmations.js?v=2';
import {TradersInput} from './traders-input.js';
import {confirmAction, postAction} from './traders-actions.js';

const page=document.querySelector('[data-traders-game]');
if(page){
  const config=JSON.parse(page.dataset.connection);
  const canvas=page.querySelector('canvas'),context=canvas.getContext('2d',{alpha:false});
  const status=page.querySelector('[data-stream-status]'),message=page.querySelector('[data-game-message]');
  const buttons=[...page.querySelectorAll('[data-game-key]')],panel=page.querySelector('[data-system-panel]');
  const mapping={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Space:'fire'};
  let socket,closed=false,retry,ready=false,paused=false,menu=false,busy=false,focusedInitially=false,setup=false,setupSeen=false,menuPending=false;
  let defenseActive=false,defenseAvailable=false,defenseBusy=false;
  let audio,audioEnabled=false,audioAt=0,framePending=null,drawing=false;

  const show=text=>{message.textContent=text;message.hidden=!text;};
  const send=data=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data));};
  const confirmations=installConfirmations(page,config.seat,data=>{input.releaseAll();send(data);});
  const input=new TradersInput(send,(action,down)=>{
    for(const button of buttons.filter(b=>b.dataset.gameKey===action)){
      button.classList.toggle('is-pressed',down);
      button.setAttribute('aria-pressed',String(down));
    }
  },()=>ready&&!paused&&!menu&&!busy&&!closed);

  function sendMenuKey(key){if(menuPending||!ready||closed)return;menuPending=true;renderStatus();send({type:'menu-key',key});}

  function defenseAction(action){
    if(defenseBusy)return;
    if(!ready||paused||menu||setup||busy||closed||!defenseActive){show('F5 und F9 sind nur während deines Verteidigungsaufbaus verfügbar.');return;}
    if(!defenseAvailable){show('Die Aufbauhilfe ist nicht verfügbar.');return;}
    input.releaseAll();defenseBusy=true;renderStatus();show(action==='save'?'Dein Aufbau wird gespeichert …':'Dein Aufbau wird geladen …');send({type:'defense-'+action});
  }
  page.querySelectorAll('[data-defense-action]').forEach(button=>button.addEventListener('click',()=>defenseAction(button.dataset.defenseAction)));

  function renderStatus(){
    const enabled=ready&&!paused&&!menu&&!setup&&!busy&&!closed;
    confirmations.enabled(enabled);
    const startButton=page.querySelector('[data-configured-start]');
    if(startButton){startButton.hidden=!setup;startButton.disabled=!ready||busy||closed||menuPending;}
    page.querySelectorAll('[data-defense-action]').forEach(button=>button.disabled=!enabled||!defenseAvailable||!defenseActive||defenseBusy);
    buttons.forEach(button=>button.disabled=!enabled);
    page.querySelectorAll('[data-menu-key]').forEach(button=>button.disabled=!ready||closed||menuPending);
    page.classList.toggle('is-ready',ready);
    page.classList.toggle('is-paused',paused);
    page.querySelector('[data-power-light]').classList.toggle('is-on',ready&&!closed);
    const pauseButton=page.querySelector('[data-pause-toggle]');
    if(pauseButton){
      pauseButton.disabled=!ready||busy||closed;
      pauseButton.setAttribute('aria-label',paused?'partie fortsetzen':'partie pausieren');
      page.querySelector('[data-pause-label]').textContent=paused?'weiter':'pause';
      page.querySelector('[data-pause-icon]').textContent=paused?'▶':'Ⅱ';
    }
    page.querySelectorAll('[data-command]').forEach(button=>button.disabled=busy||!ready||closed);
    if(!enabled)input.releaseAll();
  }

  async function draw(){
    if(drawing)return;
    drawing=true;
    while(framePending){
      const data=framePending;framePending=null;
      try{
        const bitmap=await createImageBitmap(new Blob([data],{type:'image/png'}));
        if(canvas.width!==bitmap.width||canvas.height!==bitmap.height){canvas.width=bitmap.width;canvas.height=bitmap.height;}
        context.drawImage(bitmap,0,0);bitmap.close();
        page.querySelector('[data-boot-screen]').hidden=true;
      }catch{}
    }
    drawing=false;
  }

  function sound(data){
    if(!audioEnabled||!audio||audio.state!=='running')return;
    const view=new DataView(data),rate=view.getUint32(1,true),channels=view.getUint8(5),length=(data.byteLength-6)/2;
    if(!rate||channels!==2||length%2)return;
    const buffer=audio.createBuffer(channels,length/channels,rate);
    for(let c=0;c<channels;c++){
      const out=buffer.getChannelData(c);
      for(let i=0;i<out.length;i++)out[i]=view.getInt16(6+(i*channels+c)*2,true)/32768;
    }
    if(audioAt<audio.currentTime||audioAt>audio.currentTime+.3)audioAt=audio.currentTime+.035;
    const source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);source.start(audioAt);audioAt+=buffer.duration;
  }

  async function ticket(){
    const form=new FormData();form.set('csrf_token',page.dataset.csrf);
    const response=await fetch(page.dataset.ticketUrl,{method:'POST',body:form});
    if(!response.ok)throw Error('Bitte kehre zur Lobby zurück und melde dich erneut an.');
    config.token=(await response.json()).token;
  }

  async function connect(refresh=false){
    clearTimeout(retry);
    if(closed)return;
    try{
      if(refresh)await ticket();
      if(socket){socket.onclose=null;socket.close();}
      input.releaseAll();ready=false;renderStatus();
      status.textContent='Verbindung wird hergestellt …';
      const current=new WebSocket(config.url+'?token='+encodeURIComponent(config.token));
      socket=current;current.binaryType='arraybuffer';
      current.onopen=()=>{
        send({type:'audio',enabled:audioEnabled});
        if(panel?.open)send({type:'menu-mode',enabled:true});
      };
      current.onmessage=event=>{
        if(current!==socket)return;
        if(typeof event.data!=='string'){
          const type=new Uint8Array(event.data)[0];
          if(type===1){framePending=event.data.slice(1);draw();}
          else if(type===2)sound(event.data);
          return;
        }
        const data=JSON.parse(event.data);
        if(data.type==='status'){
          menuPending=false;
          const wasSetup=setup;
          ready=data.ready;paused=data.paused;menu=data.menu;setup=data.setup===true;
          if(setup&&!setupSeen&&panel){panel.show();send({type:'menu-mode',enabled:true});setupSeen=true;}
          if(wasSetup&&!setup&&panel?.open)panel.close();
          status.textContent=!ready?'Traders startet …':paused?'Partie pausiert':setup?'Optionen einstellen · der Host startet anschließend':menu?'Originalmenü wird bedient':'Verbunden · deine Farbe ist bereit';
          renderStatus();
          if(ready&&!focusedInitially&&!panel?.open){canvas.focus({preventScroll:true});focusedInitially=true;}
        }else if(data.type==='confirmation-status'){
          confirmations.status(data);
        }else if(data.type==='confirmation-result'){confirmations.result();canvas.focus({preventScroll:true});
        }else if(data.type==='defense-status'){
          defenseActive=data.active===true;defenseAvailable=data.available===true;renderStatus();
        }else if(data.type==='defense-result'){
          defenseBusy=false;renderStatus();show(data.message);canvas.focus({preventScroll:true});
        }else if(data.type==='restarted'){
          closed=true;input.releaseAll();location.assign(page.dataset.lobbyUrl);
        }else if(data.type==='closed'){
          closed=true;ready=false;input.releaseAll();renderStatus();current.close();
          status.textContent='Lobby beendet';location.assign(page.dataset.overviewUrl);
        }else if(data.type==='error'){confirmations.result();menuPending=false;defenseBusy=false;renderStatus();show(data.message);}
      };
      current.onclose=event=>{
        input.releaseAll();confirmations.reset();ready=false;defenseBusy=false;defenseActive=false;renderStatus();
        if(closed)return;
        status.textContent='Verbindung unterbrochen';
        if([4001,4003].includes(event.code)){
          show(event.code===4001?'Dieser Spielerplatz ist in einem anderen Tab geöffnet.':'Du hast den Spielraum verlassen.');return;
        }
        retry=setTimeout(()=>connect(true),1800);
      };
      current.onerror=()=>{status.textContent='Spielumgebung wird verbunden …';};
    }catch(error){show(error.message);retry=setTimeout(()=>connect(true),4000);}
  }

  page.addEventListener('keydown',event=>{
    if((setup||panel?.open)&&page.dataset.host==='true'&&!event.target.closest('input,textarea,select')){
      const menuKey={F1:'f1',F2:'f2',F3:'f3',F4:'f4',F5:'f5',F6:'f6',F7:'f7',F8:'f8',F9:'f9',F10:'f10',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'enter'}[event.code];
      if(menuKey&&!(event.code==='Enter'&&event.target.closest('button,a'))){event.preventDefault();if(!event.repeat)sendMenuKey(menuKey);return;}
    }
    if(event.target.closest('input,textarea,select,dialog'))return;
    if(event.code==='F5'||event.code==='F9'){event.preventDefault();if(!event.repeat)defenseAction(event.code==='F5'?'save':'load');return;}
    const action=mapping[event.code];
    if(!action)return;
        event.preventDefault();
    if(!event.repeat)input.press('keyboard:'+event.code,action);
  });
  window.addEventListener('keyup',event=>{
    if(mapping[event.code])input.release('keyboard:'+event.code);
    if(event.code==='Enter')input.release('button:Enter');
  });
  window.addEventListener('blur',()=>input.releaseAll());
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){input.releaseAll();send({type:'audio',enabled:false});}
    else send({type:'audio',enabled:audioEnabled});
  });
  canvas.addEventListener('pointerdown',()=>canvas.focus());
  for(const button of buttons){
    button.addEventListener('pointerdown',event=>{
      event.preventDefault();canvas.focus();button.setPointerCapture(event.pointerId);
      input.press('pointer:'+event.pointerId,button.dataset.gameKey);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,event=>input.release('pointer:'+event.pointerId));
    button.addEventListener('keydown',event=>{
      if(event.code==='Enter'){event.preventDefault();input.press('button:Enter',button.dataset.gameKey);}
    });
  }

  page.querySelector('[data-audio]').addEventListener('click',async event=>{
    const button=event.currentTarget;
    input.releaseAll();
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)();audioEnabled=!audioEnabled;
      if(audioEnabled)await audio.resume();else await audio.suspend();
      audioAt=0;send({type:'audio',enabled:audioEnabled});
      button.setAttribute('aria-label',audioEnabled?'ton ausschalten':'ton einschalten');
      button.setAttribute('aria-pressed',String(audioEnabled));
      page.querySelector('[data-audio-label]').textContent=audioEnabled?'ton an':'ton aus';
      canvas.focus({preventScroll:true});
    }catch{audioEnabled=false;show('Der Browser konnte den Ton nicht einschalten. Bitte erneut versuchen.');}
  });
  page.querySelector('[data-fullscreen]').addEventListener('click',async()=>{
    input.releaseAll();
    try{if(!document.fullscreenElement)await page.requestFullscreen?.();else await document.exitFullscreen?.();canvas.focus({preventScroll:true});}
    catch{show('Vollbild ist in diesem Browserfenster nicht verfügbar. Die große Spielansicht bleibt geöffnet.');}
  });
  page.querySelector('[data-room-view]').addEventListener('click',event=>{
    input.releaseAll();const roomView=page.classList.toggle('is-room-view');
    event.currentTarget.textContent=roomView?'spielansicht':'raumblick';
    event.currentTarget.setAttribute('aria-pressed',String(roomView));
    canvas.focus({preventScroll:true});
  });
  page.querySelector('[data-reconnect]').addEventListener('click',()=>{input.releaseAll();show('');connect(true);});
  page.querySelector('[data-system-open]')?.addEventListener('click',()=>{
    input.releaseAll();panel.show();send({type:'menu-mode',enabled:true});
  });
  page.querySelector('[data-system-close]')?.addEventListener('click',()=>panel.close());
  panel?.addEventListener('close',()=>{input.releaseAll();send({type:'menu-mode',enabled:false});canvas.focus();});
  page.querySelectorAll('[data-menu-key]').forEach(button=>button.addEventListener('click',()=>sendMenuKey(button.dataset.menuKey)));

  async function command(name){
    if(busy)return;
    input.releaseAll();
    if(!confirmAction(name))return;
    busy=true;renderStatus();show('Bitte warten …');
    try{
      const result=await postAction(page,name);
      if(result.redirect){closed=true;location.assign(result.redirect);return;}
      show(({save:'Spielstand gesichert. Die Partie ist pausiert.',restore:'Sicherung geladen. Mit „weiter“ geht es weiter.',pause:'Partie pausiert.',resume:''})[name]||'');
      canvas.focus({preventScroll:true});
    }catch(error){show(error.message);}
    finally{busy=false;renderStatus();}
  }
  page.querySelector('[data-pause-toggle]')?.addEventListener('click',()=>command(paused?'resume':'pause'));
  page.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>command(button.dataset.command)));
  const heartbeat=setInterval(()=>{if(!document.hidden)send({type:'heartbeat'});},600);
  window.addEventListener('pagehide',()=>{closed=true;input.releaseAll();socket?.close();clearTimeout(retry);clearInterval(heartbeat);});
  renderStatus();connect();
}
