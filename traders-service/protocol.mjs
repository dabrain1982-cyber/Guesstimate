import {createHmac, timingSafeEqual} from 'node:crypto';

export const BANKS = [
  {right:262,left:263,up:265,down:264,fire:320},
  {right:88,left:90,up:81,down:65,fire:32},
  {right:76,left:74,up:73,down:75,fire:85},
  {right:71,left:68,up:82,down:70,fire:84},
];
export const MENU = {enter:257,esc:256,f1:290,f2:291,f3:292,f4:293,f5:294,f6:295,f7:296,f8:297,f9:298,f10:299,s:83,l:76,o:79,n:78,'1':49,up:265,down:264,left:263,right:262};

export function verifyToken(token, secret, now=Date.now()/1000) {
  if(typeof token!=='string'||token.length>2048)throw Error('Ungültiges Ticket');
  const parts=token.split('.');
  if(parts.length!==2)throw Error('Ungültiges Ticket');
  const expected=createHmac('sha256',secret).update(parts[0]).digest();
  const supplied=Buffer.from(parts[1],'base64url');
  if(supplied.length!==expected.length||!timingSafeEqual(expected,supplied))throw Error('Ungültiges Ticket');
  const c=JSON.parse(Buffer.from(parts[0],'base64url'));
  if(!Number.isSafeInteger(c.room)||c.room<1||!Number.isSafeInteger(c.uid)||c.uid<1||!Number.isInteger(c.seat)||c.seat<1||c.seat>4||typeof c.host!=='boolean'||!Number.isFinite(c.exp)||c.exp<=now||c.exp>now+310)throw Error('Abgelaufenes oder ungültiges Ticket');
  return c;
}

export class InputLease {
  constructor(send, now=()=>Date.now()) {this.send=send;this.now=now;this.clients=new Map();}
  attach(id,seat) {this.releaseSeat(seat);this.clients.set(id,{seat,keys:new Set(),at:this.now()});}
  key(id,key,down) {const c=this.clients.get(id);if(!c||!Object.hasOwn(BANKS[c.seat-1],key)||typeof down!=='boolean')return false;c.at=this.now();if(down!==c.keys.has(key)){down?c.keys.add(key):c.keys.delete(key);this.send(BANKS[c.seat-1][key],down);}return true;}
  heartbeat(id) {const c=this.clients.get(id);if(c)c.at=this.now();}
  release(id,remove=false) {const c=this.clients.get(id);if(!c)return;for(const k of c.keys)this.send(BANKS[c.seat-1][k],false);c.keys.clear();if(remove)this.clients.delete(id);}
  releaseSeat(seat) {for(const [id,c]of this.clients)if(c.seat===seat)this.release(id,true);}
  releaseAll() {for(const id of this.clients.keys())this.release(id);}
  expire() {for(const [id,c]of this.clients)if(this.now()-c.at>2000)this.release(id);}
}
