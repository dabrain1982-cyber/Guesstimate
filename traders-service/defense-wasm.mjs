import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const PIN='8e6bbbee26a70433c3a78d0f3a3152a8d7762d016cd2024f6f13d69e93e9f689';
function leb(data,state){let n=0,s=0,b;do{b=data[state.p++];if(s>28)throw Error('Ungültiges WASM-Format');n|=(b&127)<<s;s+=7;}while(b&128);return n>>>0;}
function uleb(n){const a=[];do{let b=n&127;n>>>=7;if(n)b|=128;a.push(b);}while(n);return Buffer.from(a);}
export function exposeMemoryFunctions(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!==PIN)throw Error('Die Emulatorversion passt nicht zum geprüften Speicheradapter.');
 const sections=[];let p=8,found=false;
 while(p<bytes.length){const id=bytes[p++],v={p};const length=leb(bytes,v),start=v.p,end=start+length;let body=bytes.subarray(start,end);
  if(id===7){const s={p:0},count=leb(body,s),extra=[];
   for(const [name,index] of [['traders_read8',325],['traders_write8',322],['traders_read16',330],['traders_write16',335]]){const str=Buffer.from(name);extra.push(uleb(str.length),str,Buffer.from([0]),uleb(index));}
   body=Buffer.concat([uleb(count+4),body.subarray(s.p),...extra]);found=true;
  }
  sections.push(Buffer.from([id]),uleb(body.length),body);p=end;
 }
 if(!found)throw Error('Der Emulator enthält keine Exporttabelle.');
 return Buffer.concat([bytes.subarray(0,8),...sections]);
}
export async function enableDefenseMemory(emu){
 const wasmPath=require.resolve('emulators').replace(/emulators\.js$/,'wdosbox-x.wasm');
 const compiled=new WebAssembly.Module(exposeMemoryFunctions(await readFile(wasmPath)));
 const modules=await emu.wasmModules(),native=await modules.dosboxx();
 const instantiate=native.instantiate.bind(native);
 native.instantiate=async initial=>{
  initial.instantiateWasm=(imports,receive)=>{const instance=new WebAssembly.Instance(compiled,imports);initial.tradersMemory=instance.exports;receive(instance,compiled);return instance.exports;};
  await instantiate(initial);
 };
}
export function physicalMemory(ci){
 const api=ci?.transport?.module?.tradersMemory;
 if(!api?.traders_read8)throw Error('Der Speicheradapter ist nicht verfügbar.');
 const check=(a,n=1)=>{if(!Number.isInteger(a)||a<0||a+n>0xa0000)throw Error('Ungültiger DOS-Speicherbereich.');};
 return {byte(a,v){check(a);if(v!==undefined)api.traders_write8(a,v&255);return api.traders_read8(a)&255;},word(a,v){check(a,2);if(v!==undefined)api.traders_write16(a,v&65535);return api.traders_read16(a)&65535;},read(a,n){check(a,n);const b=Buffer.alloc(n);for(let i=0;i<n;i++)b[i]=api.traders_read8(a+i);return b;},write(a,b){check(a,b.length);for(let i=0;i<b.length;i++)api.traders_write8(a+i,b[i]);}};
}
