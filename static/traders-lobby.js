import {confirmAction, postAction} from './traders-actions.js';
(() => {
  const room=document.querySelector('[data-traders-lobby]');
  if(!room)return;
  let revision=null,busy=false,acting=false;
  room.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',async()=>{
    const command=button.dataset.command;
    if(acting||!confirmAction(command))return;
    acting=true;
    const controls=[...room.querySelectorAll('[data-command]')];
    controls.forEach(control=>control.disabled=true);
    const message=room.querySelector('[data-management-message]');
    try{const result=await postAction(room,command);if(result.redirect)location.assign(result.redirect);}
    catch(error){message.textContent=error.message;message.hidden=false;}
    finally{acting=false;controls.forEach(control=>control.disabled=false);}
  }));
  const wasWaiting=['waiting','countdown'].includes(room.dataset.lobbyState);
  const poll=async()=>{if(busy||acting||document.hidden)return;busy=true;try{const r=await fetch(room.dataset.statusUrl,{cache:'no-store',headers:{Accept:'application/json'}});if(!r.ok)return;const s=await r.json();if(wasWaiting&&(s.status==='playing'||s.status==='paused')){location.assign(room.dataset.roomUrl);return;}if(revision!==null&&s.revision!==revision){location.reload();return;}revision=s.revision;}catch{}finally{busy=false;}};
  poll();setInterval(poll,2000);
})();
