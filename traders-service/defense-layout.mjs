import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
export const LIMIT=12;
export function bounds(seat){if(!Number.isInteger(seat)||seat<1||seat>4)throw Error('Ungültiger Spielerplatz.');return [[1,1],[13,1],[13,13],[1,13]][seat-1];}
function flip(seat,x,y){return [(seat===2||seat===3)?11-x:x,(seat===3||seat===4)?11-y:y];}
export function kindOf(value){const type=value>>>3;return type===3?'mine':type===4?'laser':type>=7&&type<=12?'wall':null;}
export function counts(grid){const stock={laser:0,wall:0,mine:0};for(const v of grid){const k=kindOf(v);if(k)stock[k]+=k==='wall'?(v>>>3)-6:1;}return stock;}
export function captureLayout(grid,seat){
 bounds(seat);if(grid.length!==144)throw Error('Unvollständiger Aufbau.');const placements=[];
 for(let x=0;x<12;x++)for(let y=0;y<12;y++){const v=grid[x*12+y],kind=kindOf(v);if(kind){const [u,w]=flip(seat,x,y);placements.push({x:u,y:w,kind,...(kind==='wall'?{layers:(v>>>3)-6}:{})});}}
 placements.sort((a,b)=>a.x-b.x||a.y-b.y);return validateLayout({schema:1,coordinates:'inward-quarter',placements});
}
export function validateLayout(raw){
 if(!raw||raw.schema!==1||raw.coordinates!=='inward-quarter'||!Array.isArray(raw.placements)||raw.placements.length>144)throw Error('Die gespeicherte Aufbauvorlage ist ungültig.');
 const seen=new Set(),placements=[];let lasers=0;
 for(const p of raw.placements){
  if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>11||p.y<0||p.y>11||!['laser','wall','mine'].includes(p.kind))throw Error('Die gespeicherte Aufbauvorlage enthält ein ungültiges Feld.');
  const key=p.x*12+p.y;if(seen.has(key))throw Error('Die gespeicherte Aufbauvorlage enthält doppelte Felder.');seen.add(key);
  if(p.kind==='wall'&&(!Number.isInteger(p.layers)||p.layers<1||p.layers>6))throw Error('Eine gespeicherte Mauerhöhe ist ungültig.');
  if(p.kind==='laser'&&++lasers>7)throw Error('Die Vorlage enthält mehr als sieben Laserwerfer.');
  placements.push({x:p.x,y:p.y,kind:p.kind,...(p.kind==='wall'?{layers:p.layers}:{})});
 }
 return {schema:1,coordinates:'inward-quarter',placements};
}
export function planLayout(snapshot,raw,seat){
 const layout=validateLayout(raw),origin=bounds(seat),grid=Buffer.from(snapshot.grid),current=counts(grid),needed={laser:0,wall:0,mine:0},target=Buffer.from(grid),desired=new Map();
 if(grid.length!==144)throw Error('Unvollständiger Aufbau.');
 for(const p of layout.placements){const [x,y]=flip(seat,p.x,p.y),index=x*12+y,type=grid[index]>>>3;if(type===1||type===5||type===6||type>=13)throw Error(`Aufbau nicht geladen: Ein gespeichertes Feld ist inzwischen blockiert (${x+origin[0]}, ${y+origin[1]}).`);desired.set(index,p);needed[p.kind]+=p.kind==='wall'?p.layers:1;}
 const after={};for(const key of ['laser','wall','mine']){if(!Number.isInteger(snapshot.stock[key])||snapshot.stock[key]<0||snapshot.stock[key]>65535)throw Error('Die Vorräte sind ungültig.');after[key]=snapshot.stock[key]+current[key]-needed[key];if(after[key]<0)throw Error('Aufbau nicht geladen: Es fehlen '+({laser:'Laserwerfer',wall:'Mauerlagen',mine:'Robo-Sperren'})[key]+'.');if(after[key]>65535)throw Error('Aufbau nicht geladen: Der Vorrat wäre zu groß.');}
 for(let i=0;i<144;i++){
  const p=desired.get(i);if(p){const oldKind=kindOf(grid[i]),oldLayers=(grid[i]>>>3)-6;if(oldKind===p.kind&&(p.kind!=='wall'||oldLayers===p.layers))continue;target[i]=p.kind==='laser'?0x23:p.kind==='mine'?0x1a:((p.layers+6)<<3)|3;}
  else if(kindOf(grid[i]))target[i]=0;
 }
 const commands=[];
 for(let i=0;i<144;i++)if(target[i]!==grid[i]){
  const x=Math.floor(i/12)+origin[0],y=i%12+origin[1],k=kindOf(target[i]);let sx=0,sy=0;
  if(k==='laser'){sx=(seat-1)*8+32;sy=48;}else if(k==='mine')sx=32;else if(k==='wall')sx=((target[i]>>>3)-7)*8+80;
  const b=Buffer.alloc(28);b.writeUInt16LE(sx,0);b.writeUInt16LE(sy,2);b.writeUInt16LE(x*8+56,4);b.writeUInt16LE(y*8-4,6);b.writeUInt16LE(8,14);b.writeUInt16LE(7,26);commands.push(b);
 }
 return {grid:target,stock:after,commands:Buffer.concat(commands),commandCount:commands.length};
}
export class DefenseStore{
 constructor(directory){this.directory=resolve(directory);}
 path(uid){if(!Number.isSafeInteger(uid)||uid<1)throw Error('Ungültige Spielerkennung.');return resolve(this.directory,`user-${uid}.json`);}
 async load(uid){let text;try{text=await readFile(this.path(uid),'utf8');}catch(e){if(e.code==='ENOENT')throw Error('Für dich ist noch kein Verteidigungsaufbau gespeichert.');throw e;}if(text.length>20000)throw Error('Die gespeicherte Aufbauvorlage ist ungültig.');let parsed;try{parsed=JSON.parse(text);}catch{throw Error('Die gespeicherte Aufbauvorlage ist beschädigt. Bitte den Aufbau erneut speichern.');}return validateLayout(parsed);}
 async save(uid,layout){const clean=validateLayout(layout),target=this.path(uid);await mkdir(this.directory,{recursive:true});const temp=target+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify({...clean,savedAt:new Date().toISOString()}),'utf8');await rename(temp,target);return clean;}
}
