export function bindManagement(root,changed=()=>{}){
  const message=root.querySelector('[data-fugger-message]');
  for(const button of root.querySelectorAll('[data-fugger-command]'))button.addEventListener('click',async()=>{
    const buttons=[...root.querySelectorAll('[data-fugger-command]')];buttons.forEach(b=>b.disabled=true);
    try{
      const body=new URLSearchParams({csrf_token:root.dataset.csrf,command:button.dataset.fuggerCommand});
      const response=await fetch(root.dataset.actionUrl,{method:'POST',body,credentials:'same-origin'});
      const result=await response.json();if(!response.ok)throw Error(result.error||'Die Aktion konnte nicht ausgeführt werden.');
      if(result.redirect){location.assign(result.redirect);return;}
      if(message)message.textContent=button.dataset.fuggerCommand==='save'?'Die gemeinsame Sitzung ist gesichert und pausiert.':'Spielaktion ausgeführt.';
      changed(result);
    }catch(error){if(message)message.textContent=error.message;}
    finally{buttons.forEach(b=>b.disabled=false);}
  });
}
