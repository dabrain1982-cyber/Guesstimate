// Every shared player-input caller in the corrected original binary is listed here.
// Actions that still require a choice focus the game; they never choose for a player.
export const WAIT_CALLERS=Object.freeze({
 '0619:015e':'defense','06ed:041a':'build','09b3:01f1':'market',
 '0c83:010b':'roles','0d0d:026b':'bidding','0fc2:0096':'combat',
 '1bf9:0322':'source','1d5e:0133':'shop','1ee5:04dd':'collect',
 '205a:04e9':'contribution','22f3:0069':'central','2399:0459':'harvest',
});
const names=['Rot','Gelb','Braun','Blau'];
export function classifyWait(m,c,snapshot){
 const d=c.ds*16,b=o=>m.byte(d+o),w=o=>m.word(d+o),signed=v=>v>32767?v-65536:v;
 const key=snapshot.caller,kind=WAIT_CALLERS[key];
 const result={available:true,pendingSeats:[],seats:[],kind:kind||'none',label:'',hint:'',stage:''};
 if(!kind||kind==='central')return result;
 const humans=[0,1,2,3].filter(p=>b(0x840+p)===0);
 const add=(p,detail,action='focus')=>{result.pendingSeats.push(p+1);result.seats.push({seat:p+1,name:names[p],detail,action});};
 if(kind==='build'){
  result.label='Aufbau';result.hint='Angezeigte Spieler sind noch nicht fertig.';
  for(const p of humans){const mode=b(0x43e0+p);if(![2,3,4,5].includes(mode))continue;
   const home=b(0x307c+p)===b(0x412c+p)&&b(0x3088+p)===b(0x4130+p);
   add(p,mode===2?'Basis wählen':mode===4?'Bauauswahl offen':home?'Aufbau beenden':'Aufbau noch offen',home&&[3,5].includes(mode)&&w(0x3050+2*p)===0?'fire':'focus');
  }
 }else if(kind==='defense'){
  result.label='Verteidigung';result.hint='Eigene Figur: Aufbau oder Fertig-Auswahl.';
  for(const p of humans){const mode=b(0x43e0+p);if(![13,14].includes(mode))continue;const done=mode===13&&b(0x2ebe+p)===3;add(p,done?'Fertig bestätigen':'Verteidigung noch offen',done?'fire':'focus');}
 }else if(kind==='harvest'){
  result.label='Ernte';result.hint='Eigene Figur anklicken, um die Ernte fortzusetzen.';
  for(const p of humans)if([7,8].includes(b(0x43e0+p))&&b(0x5822+p)!==1)add(p,'Ernte fortsetzen','fire');
 }else if(kind==='source'){
  result.label='Herkunft';result.hint='Reserviertes Ziel bestätigen oder im Spiel auswählen.';
  for(const p of humans)if(snapshot.locals[26+p]){const assigned=signed(w(0x453c+2*p));add(p,assigned<0?'Herkunft auswählen':'Herkunft bestätigen',assigned<0?'focus':'fire');}
 }else if(kind==='shop'){
  result.label='Roboter';result.hint='Diese Spieler haben ihren Einkauf noch nicht beendet.';
  for(const p of humans)if([11,12].includes(b(0x43e0+p))&&!(b(0x43e0+p)===12&&b(0x3ce5+p)===0))add(p,'Robotereinkauf abschließen');
 }else if(kind==='contribution'){
  result.label='Abgabe';result.hint='Entscheidung im Spiel; die Frist läuft automatisch ab.';result.stage=String(w(0x54fa));
  for(const p of humans)if(w(0x54e8+2*p)!==1)add(p,'Abgabe entscheiden');
 }else if(kind==='roles'){
  result.label='Handelsrolle';result.hint='Kaufen oder Verkaufen im Spiel wählen. Die Frist läuft; keine Weiter-Bestätigung nötig.';
 }else if(kind==='market'){
  result.label='Handel / Lotto';result.hint='Aktionen im Spiel; die verbleibende Zeit läuft automatisch. Keine Weiter-Bestätigung nötig.';
 }else if(kind==='collect'){
  result.label='Sammelrunde';result.hint='Mit der Spielsteuerung sammeln: '+Math.min(w(0x54ae),25)+'/25 Funde. Kein einzelner Weiter-Klick erforderlich.';
 }else if(kind==='bidding'){
  result.label='Warenauktion';result.hint='Läuft automatisch weiter. Keine Weiter-Bestätigung nötig.';
 }else if(kind==='combat'){
  result.label='Kampf läuft';result.hint='Läuft mit der Spielsteuerung. Keine Weiter-Bestätigung nötig.';
 }
 return result;
}
