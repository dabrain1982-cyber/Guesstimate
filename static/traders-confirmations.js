export function installConfirmations(page,seat,send){
 const rail=page.querySelector('[data-confirmations]'),buttons=[...page.querySelectorAll('[data-confirm-seat]')],title=page.querySelector('[data-confirm-title]'),hint=page.querySelector('[data-confirm-hint]');
 let state={pendingSeats:[],phase:null},enabled=false,busy=false;
 const item=n=>state.seats?.find(v=>v.seat===n);
 function render(){
  const valid=state.available===true&&typeof state.phase==='string',pending=valid?state.pendingSeats:[];
  rail.classList.toggle('is-empty',!enabled||(!valid&&!state.reason)||(pending.length===0&&!state.label&&!state.reason));
  if(title)title.textContent=state.reason?'Status nicht verfügbar':state.label||'Weiter';
  if(hint)hint.textContent=state.reason||state.hint||'';
  for(const button of buttons){const n=Number(button.dataset.confirmSeat),own=n===seat,entry=item(n);button.hidden=!enabled||!pending.includes(n);button.disabled=!own||busy;button.setAttribute('aria-busy',String(own&&busy));const name=['Rot','Gelb','Braun','Blau'][n-1];button.title=name+': '+(entry?.detail||'Weiter bestätigen')+(own?' – anklicken':'');button.setAttribute('aria-label',button.title);}
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  if(!enabled||busy||Number(button.dataset.confirmSeat)!==seat||!state.pendingSeats.includes(seat)||!state.phase)return;
  const entry=item(seat);
  if(entry?.action==='focus'){
   page.querySelector('canvas')?.focus?.();const message=page.querySelector('[data-game-message]');if(message){message.textContent=entry.detail+'. '+(state.hint||'Bitte verwende die Spielsteuerung.');message.hidden=false;}return;
  }
  busy=true;render();send({type:'confirm',phase:state.phase});
 });
 return {status(next){state=next;render();},enabled(value){enabled=value;if(!value)busy=false;render();},result(){busy=false;render();},reset(){state={pendingSeats:[],phase:null};busy=false;render();}};
}
