const tag=document.querySelector('[data-game-presence]');
if(tag){
  const client=crypto.randomUUID();let timer,stopped=false;
  const body=leaving=>new URLSearchParams({csrf_token:tag.dataset.csrf,game:tag.dataset.game,room:tag.dataset.room,client,...(leaving?{leaving:'1'}:{})});
  async function beat(){
    clearTimeout(timer);if(stopped)return;
    try{await fetch(tag.dataset.url,{method:'POST',credentials:'same-origin',body:body(false),keepalive:true});}catch{}
    if(!stopped)timer=setTimeout(beat,20000);
  }
  window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(timer);navigator.sendBeacon(tag.dataset.url,body(true));});
  window.addEventListener('pageshow',()=>{stopped=false;beat();});
  beat();
}
