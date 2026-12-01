// One chip selector for placing the first bet and changing the next bet.
export function createBetPicker(root,{recipe,renderButton,sound,prepareAction,onConfirm,onClose}){
  const q=selector=>root.querySelector(selector),overlay=q('[data-stake-picker]');
  const storageKey='guesstimate:blackjack:stake:'+root.dataset.playerKey;
  let preferred=null,mode=null,selected=null,snapshot=null,connected=true,busy=false,trigger=null,optionsKey='';
  try{const saved=Number(localStorage.getItem(storageKey));if([100,200,300,400,500].includes(saved))preferred=saved;}catch{}
  const buttons={};
  const choices=()=>snapshot?.game.bet_choices||[];
  const canConfirm=()=>mode&&!busy&&connected&&selected!==null&&choices().includes(selected)
    &&snapshot.viewer_seat&&!snapshot.game.leaving
    &&(mode==='change'||(snapshot.game.can_bet&&selected<=snapshot.game.bankroll));
  function close(restoreFocus=true){
    mode=null;overlay.hidden=true;onClose();
    if(restoreFocus)(trigger?.isConnected?trigger:q('[data-game-action="bet"]')||q('[data-change-stake]'))?.focus();
  }
  function paint(){
    if(!mode)return;
    q('#bj-stake-heading').textContent=mode==='place'?'Einsatz wählen':'Einsatz ändern';
    q('#bj-stake-description').textContent=mode==='place'?
      'Wähle die Chips, die du für diese Runde auf den Tisch legen möchtest.':
      'Wähle deinen nächsten Einsatz. Bereits gesetzte Chips bleiben für ihre Runde liegen.';
    const key=choices().join(',');
    if(key!==optionsKey){
      optionsKey=key;q('[data-stake-options]').replaceChildren();
      choices().forEach(amount=>{
        const chip=document.createElement('button');chip.type='button';chip.className='bj-stake-chip';
        chip.dataset.stake=String(amount);chip.setAttribute('role','radio');chip.setAttribute('aria-label',amount+' iKühe');
        const value=document.createElement('strong'),unit=document.createElement('small');
        value.textContent=amount;unit.textContent='iKühe';chip.append(value,unit);
        chip.addEventListener('click',()=>{selected=amount;paint();});
        chip.addEventListener('keydown',event=>{
          if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
          event.preventDefault();
          const enabled=[...q('[data-stake-options]').children].filter(button=>!button.disabled);
          const index=enabled.indexOf(chip),step=['ArrowLeft','ArrowUp'].includes(event.key)?-1:1;
          const next=enabled[(index+step+enabled.length)%enabled.length];next?.click();next?.focus();
        });
        q('[data-stake-options]').append(chip);
      });
    }
    for(const chip of q('[data-stake-options]').children){
      const amount=Number(chip.dataset.stake),active=selected===amount;
      chip.disabled=busy||(mode==='place'&&amount>snapshot.game.bankroll);
      chip.setAttribute('aria-checked',String(active));chip.tabIndex=active?0:-1;
      chip.title=chip.disabled&&!busy?'Dafür reicht dein aktueller Kontostand nicht.':amount+' iKühe';
    }
    const activeChip=[...q('[data-stake-options]').children].find(chip=>!chip.disabled&&Number(chip.dataset.stake)===selected)||[...q('[data-stake-options]').children].find(chip=>!chip.disabled);
    for(const chip of q('[data-stake-options]').children)chip.tabIndex=chip===activeChip?0:-1;
    q('[data-stake-note]').textContent=mode==='change'?'Die Auswahl legt noch keine Chips auf den Tisch.':
      !snapshot.game.can_bet?'Ein Einsatz ist jetzt nicht möglich. Der Tisch wurde aktualisiert.':
      'Verfügbar: '+Number(snapshot.game.bankroll).toLocaleString('de-DE')+' iKühe · gilt für genau eine Runde';
    buttons.confirm.disabled=!canConfirm();buttons.confirm.setAttribute('aria-disabled',String(!canConfirm()));
    buttons.cancel.disabled=busy;
  }
  for(const [key,label] of [['cancel','Abbrechen'],['confirm','Einsatz bestätigen']]){
    const host=document.createElement('div');q('[data-stake-actions]').append(host);
    let acceptsPress;
    const view=renderButton(host,structuredClone(recipe),{label,sound,size:recipe.settings.size,state:'normal',action:async event=>{
      if(!acceptsPress(event))return;
      busy=true;
      await Promise.all((view.element.querySelector('.comic-button-face')?.getAnimations()||[]).map(animation=>animation.finished.catch(()=>{})));
      if(key==='cancel'){busy=false;close();return;}
      // Recheck the latest snapshot after the button animation.
      busy=false;if(!canConfirm()){paint();return;}
      const amount=selected,kind=mode;
      preferred=amount;try{localStorage.setItem(storageKey,String(amount));}catch{}
      close(false);onConfirm(amount,kind,view.element);
    }});
    acceptsPress=prepareAction(view.element,'stake-'+key,()=>key==='cancel'?Boolean(mode)&&!busy:canConfirm());
    buttons[key]=view.element;
  }
  root.addEventListener('keydown',event=>{
    if(!mode)return;
    if(event.key==='Escape'){event.preventDefault();if(!busy)close();}
    if(event.key==='Tab'){
      const focusable=[...overlay.querySelectorAll('button')].filter(button=>!button.disabled&&button.tabIndex>=0);
      const index=focusable.indexOf(document.activeElement),step=event.shiftKey?-1:1;
      event.preventDefault();focusable[(index+step+focusable.length)%focusable.length]?.focus();
    }
    event.stopImmediatePropagation();
  });
  return {
    sync(next,available){snapshot=next;connected=available;if(!choices().includes(preferred))preferred=null;
      if(preferred===null&&choices().includes(next.game.own_bet))preferred=next.game.own_bet;paint();},
    open(kind,element){if(!snapshot?.viewer_seat||!choices().length)return;
      mode=kind;trigger=element;
      selected=choices().includes(preferred)&&(kind==='change'||preferred<=snapshot.game.bankroll)?preferred:choices().find(amount=>kind==='change'||amount<=snapshot.game.bankroll)??null;
      overlay.hidden=false;paint();q('#bj-stake-heading').focus({preventScroll:true});},
    reset(){preferred=null;try{localStorage.removeItem(storageKey);}catch{}},
    get amount(){return preferred;},
    get isOpen(){return mode!==null;},
  };
}
