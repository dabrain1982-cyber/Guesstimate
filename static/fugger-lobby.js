import {bindManagement} from './fugger-controls.js';
const root=document.querySelector('[data-fugger-lobby]');
if(root){
  bindManagement(root,()=>location.reload());
  let busy=false;
  setInterval(async()=>{
    if(busy||document.hidden)return;busy=true;
    try{const response=await fetch(root.dataset.statusUrl,{cache:'no-store'});if(!response.ok)return;const state=await response.json();
      if(state.revision!==Number(root.dataset.revision))location.reload();
    }catch{}finally{busy=false;}
  },2200);
}
