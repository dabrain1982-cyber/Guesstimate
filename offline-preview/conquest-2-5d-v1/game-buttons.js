
const views=new WeakMap();
export function setActionLabel(element,label){
  const view=views.get(element);
  if(view)view.label(label);else element.textContent=label;
}
export function finishActionPress(element,action){
  const duration=views.get(element)?.duration||0;
  if(duration)setTimeout(action,globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?120:duration);
  else action();
}
export async function mountConquestButtons(){
  const [{renderButton},{createSound}]=await Promise.all([import('./button-renderer.js'),import('./button-sound.js')]);
  const read=async path=>{const response=await fetch(new URL(path,import.meta.url));if(!response.ok)throw new Error('Der gespeicherte Buttonentwurf konnte nicht geladen werden.');return response.json();};
  const [recipe,catalog]=await Promise.all([read('./button-profile.json'),read('./button-assets/audio/catalog.json')]);
  recipe.settings.font_scale=170;
  if(recipe.base?.image)recipe.base.image=new URL(recipe.base.image,import.meta.url).href;
  const secondary=structuredClone(recipe);
  secondary.source_id='conquest-walnut-secondary-20261104';
  Object.assign(secondary.settings,{accent:'#4c2c14',gradient_to:'#2b1609',opacity:100,depth:0,font_scale:210});
  Object.assign(secondary.base,{height:150,image:null,surface:'#4c2c14',opacity:100,border_color:'#b68c4f',background:'linear-gradient(#674624,#2e190b)'});
  Object.assign(secondary.base.initial,{accent:'#4c2c14',gradient_to:'#2b1609',opacity:100});
  const sound=createSound(()=>{},()=>{},new URL('./button-assets/audio/',import.meta.url).href);sound.configure(catalog.sounds);
  const textureUrl=new URL('./button-assets/slate-v1.png',import.meta.url).href;
  for(const id of ['next-phase','confirm-deployment','roll-attack','roll-defense','notice-open-cards','trade-cards','play-again','accept-mission']){
    const old=document.getElementById(id),host=document.createElement('div');
    const profile=id==='next-phase'?secondary:recipe;
    const view=renderButton(host,profile,{label:old.textContent,size:16,sound,textureUrl,state:old.disabled?'disabled':'normal'});
    if(id==='next-phase'||id==='roll-attack'||id==='roll-defense'||id==='confirm-deployment'||id==='trade-cards')view.element.style.fontSize='1em';
    for(const attribute of old.attributes)if(attribute.name!=='class')view.element.setAttribute(attribute.name,attribute.value);
    view.element.dataset.recipe=profile.source_id;
    old.replaceWith(view.element);views.set(view.element,{...view,duration:profile.settings.duration});
  }
}
