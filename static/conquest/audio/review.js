import {getConquestSound,mountSoundControls} from './sound.js';
import {BATTLES_BY_SET} from './cues.js';
import {MUSIC_TRACKS} from './music.js';
const sound=getConquestSound(),status=document.querySelector('#status');
mountSoundControls(document.querySelector('#audio-controls'));
let timers=[];
function stop(){for(const t of timers)clearTimeout(t);timers=[];sound.stopAll();}
const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
const labels={
 fantasy:{start:['Spielstart','Räder, Wolfsrudel und Ogerruf'],battle:['Kurze Schlacht','Sechs Varianten von 0,7 bis 2,65 Sekunden · jeder Klick wechselt'],move:[['Nachrücken · Oger','Vier getrennte Einzelschritte, deutlich leiser'],['Nachrücken · Wolfsreiter','Pfoten, Knurren und dumpfere Begleitschritte'],['Nachrücken · Katapult','Holzräder im Schlamm mit Fußtruppen']]},
 klassisch:{start:['Spielstart','Fußtruppen, Pferde und rollende Geschütze'],battle:['Kurze Schlacht','Vier Varianten von 0,75 bis 2,2 Sekunden · Musketen und Kanonen'],move:[['Nachrücken · Musketiere','Vier getrennte Stiefelschritte'],['Nachrücken · Reiter','Pferdehufe auf dem Boden'],['Nachrücken · Kanone','Holzräder und leise Schritte der Mannschaft']]},
 chips:{start:['Spielstart','Kurze Folge von Kunststoff-Klicks'],battle:['Angriff','Kurze, neutrale Chip-Kontakte'],move:[['Spielchips bewegen','Zwei kurze, gedämpfte Kunststoff-Klicks'],['Spielchips bewegen','Zwei kurze, gedämpfte Kunststoff-Klicks'],['Spielchips bewegen','Zwei kurze, gedämpfte Kunststoff-Klicks']]},
};
function selectSet(){
 stop();const selected=document.querySelector('#sound-set').value;sound.setSoundSet(selected);
 for(const button of document.querySelectorAll('[data-cue]')){
   button.hidden=Boolean(button.dataset.only&&button.dataset.only!==selected||button.dataset.without===selected||selected==='chips'&&button.dataset.cue==='move'&&button.dataset.count!=='3');
   const cue=button.dataset.cue;
   const text=cue==='move'?labels[selected].move[button.dataset.count==='10'?2:button.dataset.count==='7'?1:0]:labels[selected][cue];
   if(text){button.querySelector('strong').textContent=text[0];button.querySelector('span').textContent=text[1];}
 }
 status.textContent='Ein Geräusch auswählen.';
}
document.querySelector('#sound-set').addEventListener('change',selectSet);
selectSet();
for(const button of document.querySelectorAll('[data-cue]'))button.addEventListener('click',async()=>{
  stop();sound.configure({enabled:true});if(!await sound.unlock()){status.textContent='Ton konnte nicht gestartet werden.';return;}
  const cue=button.dataset.cue;status.textContent=button.querySelector('strong').textContent;
  if(cue==='dice'){void sound.dice('attack',true);later(()=>void sound.dice('attack',false),1800);}
  else if(cue==='cards'){void sound.play('card-draw');later(()=>void sound.play('card-slide'),650);later(()=>void sound.play('card-trade'),1300);}
  else void sound.play(cue,{count:Number(button.dataset.count)||3});
});
document.querySelector('#stop').addEventListener('click',()=>{stop();status.textContent='Gestoppt.';});
document.addEventListener('conquest:audio-state',e=>{
  if(e.detail.error)status.textContent=e.detail.error;
  else if(e.detail.lastSound==='battle'){
    const variants=BATTLES_BY_SET[e.detail.soundSet||sound.soundSet];
    const index=e.detail.variant%variants.length;
    status.textContent=`Angriff · ${index+1}/${variants.length} · ${variants[index].duration.toLocaleString('de-DE')} Sekunden`;
  }
});
window.addEventListener('pagehide',stop);

for(const button of document.querySelectorAll('[data-music]'))button.addEventListener('click',async()=>{
  stop();const track=button.dataset.music;
  sound.configure({enabled:true,musicSet:track},{persist:false});
  status.textContent=MUSIC_TRACKS[track].title+' · wird geladen …';
  if(await sound.requestMusic())status.textContent=MUSIC_TRACKS[track].title+' · läuft als Hintergrundmusik';
  else status.textContent='Musik konnte nicht gestartet werden.';
});
