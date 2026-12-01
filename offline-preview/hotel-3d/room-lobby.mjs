const waiting=document.getElementById('hotel-wait');
if(waiting){let pending=false;setInterval(async()=>{if(pending||document.hidden)return;pending=true;
try{const response=await fetch(waiting.dataset.status,{credentials:'same-origin',cache:'no-store'});if(!response.ok)return;
const state=await response.json();if(state.status==='playing')location.assign(state.playUrl);else if(state.status!=='waiting'||state.revision!==Number(waiting.dataset.revision))location.reload();
}catch{}finally{pending=false;}},1200);}
