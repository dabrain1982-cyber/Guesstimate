// Uncompressed dirty rectangles keep image encoding out of the DOS CPU loop.
// Header: type(1), screen width/height, rectangle x/y/width/height (6*uint16),
// capture timestamp (float64). Pixels are RGBA, row-major.
export const FRAME_HEADER=21;
export function packet(width,height,x,y,w,h,rgba,at=Date.now()) {
  const data=Buffer.allocUnsafe(FRAME_HEADER+rgba.length);data[0]=3;
  [width,height,x,y,w,h].forEach((v,i)=>data.writeUInt16LE(v,1+i*2));
  data.writeDoubleLE(at,13);Buffer.from(rgba.buffer,rgba.byteOffset,rgba.byteLength).copy(data,FRAME_HEADER);return data;
}
export function delta(previous,current,width,height,at=Date.now()) {
  if(!previous||previous.length!==current.length)return packet(width,height,0,0,width,height,current,at);
  let left=width,top=height,right=-1,bottom=-1;
  const before=new Uint32Array(previous.buffer,previous.byteOffset,previous.length/4);
  const after=new Uint32Array(current.buffer,current.byteOffset,current.length/4);
  for(let y=0;y<height;y++)for(let x=0,i=y*width;x<width;x++,i++)if(before[i]!==after[i]) {
    if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
  }
  if(right<0)return null;
  const w=right-left+1,h=bottom-top+1,pixels=Buffer.allocUnsafe(w*h*4);
  for(let y=0;y<h;y++)current.copy(pixels,y*w*4,((top+y)*width+left)*4,((top+y)*width+left+w)*4);
  return packet(width,height,left,top,w,h,pixels,at);
}
export function applyFrame(previous,data) {
  const [width,height,x,y,w,h]=Array.from({length:6},(_,i)=>data.readUInt16LE(1+i*2));
  if(!width||!height||x+w>width||y+h>height||data.length!==FRAME_HEADER+w*h*4)throw Error('Ungültiger Bildausschnitt');
  if(!previous||previous.width!==width||previous.height!==height)previous={width,height,pixels:Buffer.alloc(width*height*4)};
  for(let row=0;row<h;row++)data.copy(previous.pixels,((y+row)*width+x)*4,FRAME_HEADER+row*w*4,FRAME_HEADER+(row+1)*w*4);
  return previous;
}
export function fullFrame(frame) {return packet(frame.width,frame.height,0,0,frame.width,frame.height,frame.pixels);}
