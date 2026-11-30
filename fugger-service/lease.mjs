export const KEYS = Object.freeze({
  Escape:256, Enter:257, Tab:258, Backspace:259, Insert:260, Delete:261,
  ArrowRight:262, ArrowLeft:263, ArrowDown:264, ArrowUp:265,
  PageUp:266, PageDown:267, Home:268, End:269, CapsLock:280,
  ShiftLeft:340, ControlLeft:341, AltLeft:342, ShiftRight:344, ControlRight:345, AltRight:346,
  Space:32, Minus:45, Equal:61, BracketLeft:91, BracketRight:93,
  Backslash:92, Semicolon:59, Quote:39, Comma:44, Period:46, Slash:47, Backquote:96,
  ...Object.fromEntries(Array.from({length:26},(_,i)=>['Key'+String.fromCharCode(65+i),65+i])),
  ...Object.fromEntries(Array.from({length:10},(_,i)=>['Digit'+i,48+i])),
  ...Object.fromEntries(Array.from({length:12},(_,i)=>['F'+(i+1),290+i])),
  ...Object.fromEntries(Array.from({length:10},(_,i)=>['Numpad'+i,320+i])),
  NumpadDecimal:330,NumpadDivide:331,NumpadMultiply:332,NumpadSubtract:333,NumpadAdd:334,NumpadEnter:335,
});

export class ControlLease {
  constructor(send, now=()=>Date.now()) {
    this.send=send; this.now=now; this.controller=null; this.epoch=0;
    this.keys=new Set(); this.buttons=new Set(); this.lastInput=0;
  }
  release() {
    for(const code of this.keys)this.send({command:'key',code,down:false});
    for(const button of this.buttons)this.send({command:'button',button,down:false});
    this.keys.clear();this.buttons.clear();
  }
  assign(id) {this.release();this.controller=id;this.epoch++;this.lastInput=this.now();}
  input(id,m) {
    if(id!==this.controller||m.epoch!==this.epoch)return false;
    if(m.type==='key') {
      if(!Object.hasOwn(KEYS,m.key)||typeof m.down!=='boolean')return false;
      const code=KEYS[m.key];
      if(m.down!==this.keys.has(code)) {m.down?this.keys.add(code):this.keys.delete(code);this.send({command:'key',code,down:m.down});}
    } else if(m.type==='button') {
      if(![0,1,2].includes(m.button)||typeof m.down!=='boolean')return false;
      if(m.down!==this.buttons.has(m.button)) {m.down?this.buttons.add(m.button):this.buttons.delete(m.button);this.send({command:'button',button:m.button,down:m.down});}
    } else if(m.type==='move') {
      if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||m.x<0||m.x>1||m.y<0||m.y>1)return false;
      this.send({command:'move',x:m.x,y:m.y});
    } else return false;
    this.lastInput=this.now();return true;
  }
  heartbeat(id) {if(id===this.controller)this.lastInput=this.now();}
  expire() {if(this.now()-this.lastInput>2500)this.release();}
}
