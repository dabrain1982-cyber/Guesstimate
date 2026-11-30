import {readFile} from 'node:fs/promises';
import {physicalMemory} from './defense-wasm.mjs';
import {captureLayout,planLayout} from './defense-layout.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms)),BOOT_MAGIC=Buffer.from('TRDFB001'),MAGIC=Buffer.from('TRDFLAY1');
function far(op,off,seg){const b=Buffer.alloc(5);b[0]=op;b.writeUInt16LE(off,1);b.writeUInt16LE(seg,3);return b;}
export class DefenseBridge{
 static async create(ci){return new DefenseBridge(physicalMemory(ci),await readFile(new URL('./defense-bootstrap.bin',import.meta.url)),await readFile(new URL('./defense-native.bin',import.meta.url)));}
 constructor(memory,bootstrap,native){this.m=memory;this.bootstrap=bootstrap;this.native=native;this.context=null;this.sequence=0;}
 locate(){
  const m=this.m,off=m.word(36),seg=m.word(38),a=seg*16+off;if(a+12>0xa0000)return null;const b=m.read(a,12);
  if(!b.subarray(0,5).equals(Buffer.from('50531e06b8','hex'))||b[7]!==0x8e||b[8]!==0xd8)return null;
  const ds=b.readUInt16LE(5),load=(ds-0x29d2)&65535,base=load*16,psp=load-16;
  if(load<16||base+194336>0xa0000||m.byte(base)!==0xba||m.word(base+1)!==ds||!m.read(base+3,9).equals(Buffer.from('2e89160802b430cd21','hex')))return null;
  return {ds,load,psp,reset:(load+0x619)*16+0x14a,exit:(load+0x619)*16+0x278};
 }
 pulse(){
  const found=this.locate();if(!found){this.context=null;return {available:false,activeSeats:[]};}
  const m=this.m;
  if(!this.context||this.context.ds!==found.ds){
   const originalReset=far(0x9a,0x20,found.load+0xb7a),originalExit=far(0x9a,0x667,found.load+0x22f3),hookReset=far(0x9a,0x80,found.psp),hookExit=far(0x9a,0xd0,found.psp),tail=found.psp*16+0x80;
   const existing=m.read(found.psp*16+0xe0,8).equals(BOOT_MAGIC);
   if(existing&&m.read(found.reset,5).equals(hookReset)&&m.read(found.exit,5).equals(hookExit))this.context={...found,oldTail:null};
   else {
    if(!m.read(found.reset,5).equals(originalReset)||!m.read(found.exit,5).equals(originalExit))throw Error('Die Spielversion passt nicht zur Aufbauhilfe.');
    const oldTail=m.read(tail,128),boot=Buffer.from(this.bootstrap);boot.writeUInt16LE(found.load+0xb7a,0x70);boot.writeUInt16LE(found.load+0x22f3,0x74);boot.writeUInt16LE(found.load+0x1957,0x78);
    m.write(tail,boot);m.write(found.reset,hookReset);m.write(found.exit,hookExit);this.context={...found,oldTail};
   }
  }
  const c=this.context,segment=m.word(c.psp*16+0xe8);
  if(!segment){return {available:m.byte(c.psp*16+0xea)!==2,activeSeats:[],reason:m.byte(c.psp*16+0xea)===2?'Für die Aufbauhilfe ist kein freier Spielspeicher verfügbar.':undefined};}
  const address=segment*16;if(address<found.load*16+194336||address+8192>0xa0000)throw Error('Ungültiger Speicherbereich der Aufbauhilfe.');
  if(!m.read(address,8).equals(MAGIC)){
   if(c.address)throw Error('Die Aufbauhilfe wurde im Spielspeicher verändert. Bitte die Partie erneut öffnen.');
   if(!c.oldTail)throw Error('Die gespeicherte Aufbauhilfe ist unvollständig.');
   const native=Buffer.from(this.native);native[11]=m.byte(c.psp*16+0xec);native.writeUInt16LE(c.ds,20);native.writeUInt16LE(c.load,22);native.writeUInt16LE(c.load+0xb7a,54);native.writeUInt16LE(c.load+0x22f3,58);native.writeUInt16LE(c.load+0x619,62);c.oldTail.copy(native,0x1f00);
   m.write(address,native);m.write(c.psp*16+0x80,far(0xea,0x1200,segment));m.write(c.psp*16+0xd0,far(0xea,0x1600,segment));
  }
  if(m.word(address+20)!==c.ds||m.word(address+22)!==c.load)throw Error('Die Aufbauhilfe gehört zu einer anderen Spielinstanz.');
  c.address=address;const active=m.byte(address+11)===1&&m.byte(c.ds*16+0x3d14)>0;const activeSeats=[];
  if(active)for(let p=0;p<4;p++)if(m.byte(c.ds*16+0x840+p)===0&&[13,14].includes(m.byte(c.ds*16+0x43e0+p)))activeSeats.push(p+1);
  return {available:true,activeSeats};
 }
 async ready(seat){
  for(let i=0;i<15;i++){const s=this.pulse();if(s.activeSeats.includes(seat))return this.context;if(this.context?.address||this.m.byte(this.context?this.context.psp*16+0xec:0)!==1)throw Error(s.reason||'Aufbau speichern und laden ist nur während deines Verteidigungsaufbaus möglich.');await delay(20);}
  throw Error('Die Aufbauhilfe ist noch nicht bereit. Bitte erneut versuchen.');
 }
 async request(op,seat,fill){
  const c=await this.ready(seat),m=this.m,a=c.address;if(m.byte(a+9)!==0)throw Error('Eine Aufbauaktion läuft bereits.');
  const sequence=((m.word(a+12)+1)&65535)||1;m.byte(a+16,seat-1);if(fill)fill(c);m.byte(a+10,0);m.word(a+12,sequence);m.byte(a+9,op);
  const deadline=Date.now()+1800;
  while(Date.now()<deadline){if(m.word(a+14)===sequence&&m.byte(a+9)===0){const status=m.byte(a+10);if(status===1)return c;if(status===2)throw Error('Dein Aufbau hat sich geändert. Bitte erneut laden.');if(status===3)throw Error('Die Verteidigungs-Aufbauphase ist bereits beendet.');throw Error('Der Aufbau konnte nicht sicher übernommen werden.');}await delay(10);}
  if(m.word(a+12)===sequence&&m.byte(a+9)===op)m.byte(a+9,0);
  throw Error('Die Aufbauaktion wurde nicht ausgeführt. Bitte erneut versuchen.');
 }
 async snapshot(seat){const c=await this.request(1,seat),m=this.m,a=c.address;return {grid:m.read(a+352,144),stock:{laser:m.word(a+44),wall:m.word(a+46),mine:m.word(a+48)}};}
 async save(seat,uid,store){const snapshot=await this.snapshot(seat),layout=captureLayout(snapshot.grid,seat);await store.save(uid,layout);return {message:'Dein Verteidigungsaufbau ist gespeichert.',placements:layout.placements.length};}
 async load(seat,uid,store){const layout=await store.load(uid),snapshot=await this.snapshot(seat),plan=planLayout(snapshot,layout,seat);await this.request(2,seat,c=>{const m=this.m,a=c.address;for(const [i,k] of ['laser','wall','mine'].entries()){m.word(a+32+i*2,snapshot.stock[k]);m.word(a+38+i*2,plan.stock[k]);}m.write(a+64,snapshot.grid);m.write(a+208,plan.grid);m.word(a+24,plan.commandCount);m.write(a+496,plan.commands);});await delay(100);return {message:'Dein Verteidigungsaufbau ist geladen.',placements:layout.placements.length};}
}
