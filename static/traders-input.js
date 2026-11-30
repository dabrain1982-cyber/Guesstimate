// Multiple physical keys and pointers may hold one game action together.
export class TradersInput {
  constructor(send, changed, enabled) {
    this.send=send;
    this.changed=changed;
    this.enabled=enabled;
    this.sources=new Map();
  }
  press(source, action) {
    if(!this.enabled())return false;
    if(this.sources.get(source)===action)return true;
    this.release(source);
    const held=[...this.sources.values()].includes(action);
    this.sources.set(source,action);
    if(!held){this.send({type:'key',key:action,down:true});this.changed(action,true);}
    return true;
  }
  release(source) {
    const action=this.sources.get(source);
    if(!action)return;
    this.sources.delete(source);
    if(![...this.sources.values()].includes(action)){
      this.send({type:'key',key:action,down:false});this.changed(action,false);
    }
  }
  releaseAll() {
    for(const action of new Set(this.sources.values()))this.changed(action,false);
    this.sources.clear();
    this.send({type:'release'});
  }
}
