import {classifyWait} from './confirmation-states.mjs';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const MAGIC=Buffer.from('TRDWAIT1'),EXIT=Buffer.from('5f5e8be55dcb','hex'),BOOT=Buffer.from('TRDWB001');
const far=(op,off,seg)=>{const b=Buffer.alloc(5);b[0]=op;b.writeUInt16LE(off,1);b.writeUInt16LE(seg,3);return b;};
class CentralConfirmationBridge {
 static async create(defense){return new ConfirmationBridge(defense,await readFile(new URL('./confirmation-native.bin',import.meta.url)));}
 constructor(defense,native){this.defense=defense;this.m=defense.m;this.native=native;this.phase=null;this.observed=null;this.backup=null;}
 invalidate(){this.phase=null;this.observed=null;}
 pulse(){
  const c=this.defense.context,m=this.m;if(!c)return {available:false,pendingSeats:[],phase:null};
  const loop=(c.load+0x22f3)*16+0x2d,exit=(c.load+0x22f3)*16+0x179;
  const original=far(0x9a,0x521,c.load+0x22f3),bootHook=far(0x9a,0x40,c.psp),resident=c.address;
  const observer=resident?far(0x9a,0x1820,resident/16):null,finish=resident?Buffer.concat([far(0xea,0x1880,resident/16),Buffer.from([0x90])]):null;
  const installed=resident&&m.read(resident+0x1800,8).equals(MAGIC)&&m.read(loop,5).equals(observer)&&m.read(exit,6).equals(finish);
  if(!installed){
   if(m.read(loop,5).equals(original)&&m.read(exit,6).equals(EXIT)){
    this.backup=m.read(c.psp*16+0x40,64);
    // Reuse the existing verified allocator bootstrap after its draw-call prefix.
    // Its PSP85 entry preserves registers and allocates the same permanent helper.
    const boot=Buffer.alloc(64,0x90);far(0x9a,0x85,c.psp).copy(boot);Buffer.from([0x2e,0xc6,0x06,0xec,0x00,0x00]).copy(boot,5);far(0xea,0x521,c.load+0x22f3).copy(boot,11);BOOT.copy(boot,48);
    m.write(c.psp*16+0x40,boot);m.write(loop,bootHook);
   }
   if(!m.read(loop,5).equals(bootHook)||!m.read(exit,6).equals(EXIT)||!m.read(c.psp*16+0x70,8).equals(BOOT))throw Error('Die Spielversion passt nicht zur Bestätigungsanzeige.');
   if(!resident)return {available:true,pendingSeats:[],phase:null};
   const code=Buffer.from(this.native);code.writeUInt16LE(c.load+0x22f3,18);(this.backup||m.read(c.psp*16+0x40,64)).copy(code,0xc0);
   m.write(resident+0x1800,code);m.write(loop,observer);m.write(exit,finish);
  }
  if(m.byte(resident+0x1808)!==1){this.observed=null;this.phase=null;return {available:true,pendingSeats:[],phase:null};}
  const key=String(c.load)+':'+m.word(resident+0x180a);
  if(key!==this.observed){this.observed=key;this.phase=randomUUID();}
  const mask=m.byte(resident+0x1809),d=c.ds*16,pendingSeats=[];
  for(let p=0;p<4;p++)if((mask&(1<<p))&&m.byte(d+0x840+p)===0)pendingSeats.push(p+1);
  return {available:true,pendingSeats,phase:this.phase};
 }
 require(seat,phase){const s=this.pulse();if(!Number.isInteger(seat)||seat<1||seat>4||!phase||s.phase!==phase||!s.pendingSeats.includes(seat))throw Error('Diese Bestätigung ist bereits erledigt.');const c=this.defense.context;if(this.m.byte(c.ds*16+0x83c+seat-1)!==4)throw Error('Bitte bestätige mit deiner bisherigen Aktionstaste.');return s;}
}

const WAIT_MAGIC=Buffer.from('TRDWAIT2'),FRAME_ORIGINAL=Buffer.from('558bec0ee8b3fe','hex');
export class ConfirmationBridge extends CentralConfirmationBridge {
 static async create(defense){const [native,waiting]=await Promise.all(['confirmation-native.bin','waiting-native.bin'].map(name=>readFile(new URL('./'+name,import.meta.url))));return new ConfirmationBridge(defense,native,waiting);}
 constructor(defense,native,waiting){super(defense,native);this.waiting=waiting;this.waitKey=null;this.waitPhase=null;}
 invalidate(){super.invalidate();this.waitKey=null;this.waitPhase=null;}
 pulse(){
  const central=super.pulse(),c=this.defense.context,m=this.m;if(!c)return central;
  const input=(c.load+0xf83)*16+6,originalInput=far(0x9a,0x2a,c.load+0xf83),inputBoot=far(0x9a,0x50,c.psp);
  if(!c.address){
   // Reuse the existing allocated helper even when an old save resumes outside central0006.
   if(!m.read(input,5).equals(originalInput)&&!m.read(input,5).equals(inputBoot))throw Error('Die Eingabeversion passt nicht zur Warteanzeige.');
   const boot=Buffer.alloc(16,0x90);far(0x9a,0x85,c.psp).copy(boot);Buffer.from([0x2e,0xc6,0x06,0xec,0,0]).copy(boot,5);far(0xea,0x2a,c.load+0xf83).copy(boot,11);m.write(c.psp*16+0x50,boot);m.write(input,inputBoot);return central;
  }
  const a=c.address,end=(c.load+0x22f3)*16+0x667,contribution=(c.load+0x205a)*16+0x131;
  const inputHook=far(0x9a,0x1980,a/16),endHook=Buffer.concat([far(0xea,0x1a80,a/16),Buffer.from([0x90,0x90])]),contributionHook=far(0x9a,0x1ab0,a/16),contributionOriginal=far(0x9a,0x4ca,c.load+0x205a);
  const installed=m.read(a+0x1900,8).equals(WAIT_MAGIC)&&m.read(input,5).equals(inputHook)&&m.read(end,7).equals(endHook)&&m.read(contribution,5).equals(contributionHook);
  if(!installed){
   if(!this.waiting||![originalInput,inputBoot].some(bytes=>m.read(input,5).equals(bytes))||!m.read(end,7).equals(FRAME_ORIGINAL)||!m.read(contribution,5).equals(contributionOriginal))throw Error('Die Spielversion passt nicht zur vollständigen Warteanzeige.');
   const code=Buffer.from(this.waiting);code.writeUInt16LE(c.load+0xf83,0x1a);code.writeUInt16LE(c.load+0x22f3,0x1e);code.writeUInt16LE(c.load+0x205a,0x22);code.writeUInt16LE(c.load+0x22f3,0x1c2);
   m.write(a+0x1900,code);m.write(input,inputHook);m.write(end,endHook);m.write(contribution,contributionHook);
  }
  if(central.phase){return {...central,kind:'central',label:'Weiter',hint:'Diese Spieler müssen noch bestätigen.',seats:central.pendingSeats.map(seat=>({seat,detail:'Weiter bestätigen',action:'fire'}))};}
  const header=m.read(a+0x1900,0x50);
  if(header[8]!==1){this.waitKey=null;this.waitPhase=null;return {...central,kind:'none',label:'',hint:'',seats:[]};}
  const relative=(header.readUInt16LE(14)-c.load)&65535,ip=header.readUInt16LE(12),caller=relative.toString(16).padStart(4,'0')+':'+ip.toString(16).padStart(4,'0');
  const result=classifyWait(m,c,{caller,locals:header.subarray(0x30,0x50)});
  const key=caller+':'+header.readUInt16LE(10)+':'+result.stage;
  if(key!==this.waitKey){this.waitKey=key;this.waitPhase=randomUUID();}
  return {...result,phase:result.label?this.waitPhase:null};
 }
 require(seat,phase){
  const state=this.pulse();if(!Number.isInteger(seat)||seat<1||seat>4||!phase||state.phase!==phase||!state.pendingSeats.includes(seat))throw Error('Diese Bestätigung ist bereits erledigt.');
  const item=state.seats?.find(v=>v.seat===seat);if(item?.action!=='fire')throw Error(item?.detail||'Bitte triff deine Auswahl im Spiel.');
  const c=this.defense.context;if(this.m.byte(c.ds*16+0x83c+seat-1)!==4)throw Error('Bitte bestätige mit deiner bisherigen Aktionstaste.');return {...state,key:'fire'};
 }
}
