import { setPieceCount } from './piece-figure.js';

export function planPieceMotions(previous,next){
  if(!previous)return [];
  const motions=[];
  const before=previous.board,after=next.board;
  const events=(next.battles||[]).filter(b=>b.sequence>(previous.sequence||0));
  const latest=next.battle;
  if(!events.length&&latest&&latest.sequence>(previous.sequence||0))events.push(latest);
  for(const battle of events)motions.push({type:'battle',battle});
  if(events.length)return motions;
  const losses=[],gains=[];
  for(const [id,value] of Object.entries(after)){
    if(!before[id]||before[id].owner!==value.owner)continue;
    const change=value.armies-before[id].armies;
    if(change<0)losses.push({id,count:-change,owner:value.owner});
    if(change>0)gains.push({id,count:change,owner:value.owner});
  }
  if(losses.length===1&&gains.length===1&&losses[0].count===gains[0].count&&losses[0].owner===gains[0].owner)
    motions.push({type:'move',from:losses[0].id,to:gains[0].id,count:gains[0].count});
  else if(!losses.length&&['setup','reinforce'].includes(previous.phase))
    for(const gain of gains)motions.push({type:'reinforce',to:gain.id,count:gain.count});
  return motions;
}

export function createPieceMotion(layer,entries,{routePoints,miniatures}={}){
  let previous=null;
  const waiting=new Map(),animations=new Set();
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sound=detail=>{if(typeof CustomEvent!=='undefined')document.dispatchEvent?.(new CustomEvent('conquest:piece-sound',{detail}));};
  function animate(node,frames,options){
    if(!node?.animate||reduced())return;
    const action=node.animate(frames,{duration:520,easing:'ease-in-out',...options});
    animations.add(action);action.finished.catch(()=>{}).finally(()=>animations.delete(action));
  }
  function battleMotion(battle){
    sound({type:'battle'});
    miniatures?.battle(battle);
    const source=entries.get(battle.from)?.button,target=entries.get(battle.to)?.button;
    if(!source||!target)return;
    const a=source.getBoundingClientRect(),b=target.getBoundingClientRect(),length=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
    const x=(b.x-a.x)/length*9,y=(b.y-a.y)/length*9;
    animate(source,[{translate:'0 0'},{translate:`${x}px ${y}px`,scale:'1.16'},{translate:'0 0',scale:'1'}],{duration:430});
    if(battle.defenderLoss)animate(target,[{translate:'0 0'},{translate:'-5px 0',filter:'brightness(1.65)'},{translate:'5px 0'},{translate:'0 0',filter:'brightness(1)'}],{delay:180,duration:400});
    if(battle.attackerLoss)animate(source,[{filter:'brightness(1)'},{filter:'brightness(.6)'},{filter:'brightness(1)'}],{delay:300,duration:350});
    if(battle.conquered)animate(target,[{scale:'.65',opacity:.35},{scale:'1.2',opacity:1},{scale:'1',opacity:1}],{delay:430,duration:480});
    layer.dataset.lastPieceEvent='battle:'+battle.sequence;
  }
  function transfer(motion){
    sound(motion);
    if(miniatures){miniatures.transfer(motion);layer.dataset.lastPieceEvent='move:'+motion.from+':'+motion.to;return;}
    const source=entries.get(motion.from)?.button,target=entries.get(motion.to)?.button;
    if(!source||!target||reduced())return;
    const a=source.getBoundingClientRect(),b=target.getBoundingClientRect(),area=layer.getBoundingClientRect();
    const piece=document.createElement('span');piece.className='army-marker piece-flight';piece.setAttribute('aria-hidden','true');
    if(source.classList.contains('figure-marker')) {
      piece.classList.add('figure-marker');piece.dataset.figure=source.dataset.figure;
      for(const child of source.children)piece.append(child.cloneNode(true));
    }
    setPieceCount(piece,motion.count);piece.style.cssText=source.style.cssText;
    const start={left:a.x+a.width/2-area.x,top:a.y+a.height/2-area.y},end={left:b.x+b.width/2-area.x,top:b.y+b.height/2-area.y};
    piece.style.left=start.left+'px';piece.style.top=start.top+'px';layer.append(piece);
    const road=routePoints?.(motion.from,motion.to);
    let frames;
    if(road?.length>=2){
      const points=[start,...road.slice(1,-1),end];
      let total=0;const distances=[0];
      for(let i=1;i<points.length;i++){total+=Math.hypot(points[i].left-points[i-1].left,points[i].top-points[i-1].top);distances.push(total);}
      frames=points.map((point,index)=>({left:point.left+'px',top:point.top+'px',scale:'1',offset:total?distances[index]/total:index/(points.length-1)}));
      piece.dataset.routePoints=String(points.length);
    }else frames=[{left:start.left+'px',top:start.top+'px',scale:'1'},
      {left:(start.left+end.left)/2+'px',top:((start.top+end.top)/2-20)+'px',scale:'1.17',offset:.5},
      {left:end.left+'px',top:end.top+'px',scale:'1'}];
    const action=piece.animate(frames,{duration:road?.length>3?1200:650,easing:'ease-in-out'});
    animations.add(action);action.finished.catch(()=>{}).finally(()=>{piece.remove();animations.delete(action);});
    layer.dataset.lastPieceEvent='move:'+motion.from+':'+motion.to;
  }
  document.addEventListener('conquest:dice-settled',event=>{
    const battle=waiting.get(event.detail.sequence);if(!battle)return;
    waiting.delete(event.detail.sequence);battleMotion(battle);
  });
  window.addEventListener('resize',()=>{for(const animation of animations)animation.cancel();});
  return {update(next){
    const motions=planPieceMotions(previous,next);previous=next;
    for(const motion of motions){
      if(motion.type==='battle')waiting.set(motion.battle.sequence,motion.battle);
      else if(motion.type==='move')transfer(motion);
      else if(motion.type==='reinforce'){
        sound(motion);
        miniatures?.reinforce(motion);
        animate(entries.get(motion.to)?.button,[{scale:'1'},{scale:'1.24',filter:'brightness(1.4)'},{scale:'1',filter:'brightness(1)'}],{});
      }
    }
    if(waiting.size>32)waiting.delete(waiting.keys().next().value);
  }};
}
