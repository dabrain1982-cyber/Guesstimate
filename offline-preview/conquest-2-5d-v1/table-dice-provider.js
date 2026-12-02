// Both modes use the existing local Kniffel/dddice 0.21.8 engine, geometry,
// face atlas and trajectory playback. Only timing/activation differ.
const ASSETS=new URL('../../../static/vendor/dddice-outgunned/',import.meta.url).href;
const PLAIN='65d8ad5d-ed69-4c48-8ac6-8ff0a1636979';
let sdkPromise;
async function sdk(){
  if(!sdkPromise)sdkPromise=(async()=>{
    let source=await (await fetch(new URL('../../../static/vendor/dddice-0.21.8.js',import.meta.url))).text();
    const env='s.setPath(`${oi.CDN_URL}/images/environment/`);const o=s.load(["px.webp","nx.webp","py.webp","ny.webp","pz.webp","nz.webp"]);';
    if(!source.includes(env))throw Error('Die vorhandene Würfelversion passt nicht zum Adapter.');
    source=source.replace(env,'const o=s.load(Array(6).fill('+JSON.stringify(new URL('../../../static/conquest/ui/dice-environment-v1.svg',import.meta.url).href)+'));');
    // The original bundle ends in a CommonJS export after window setup.
    // A local export scope fixes loading without changing the vendor file.
    new Function('exports',source)({});
    return window.ThreeDDice;
  })();
  return sdkPromise;
}
export function rollPayload(values,theme,key){
  if(!values.length||values.some(v=>!Number.isInteger(v)||v<1||v>6))throw Error('Ungültige Würfelwerte.');
  const user={uuid:'conquest-local-presentation',username:'Conquest'};
  return {uuid:key,user,room:{participants:[{user,username:'Conquest',color:'#eed3a1'}]},direction:0,equation:'',
    total_value:values.reduce((sum,v)=>sum+v,0),velocity:10,whisper:[],values:values.map((value,i)=>({
      uuid:key+'-'+i,type:'d6',theme,value,value_to_display:value,is_hidden:false,is_visible:true,
      is_user_value:true,is_cleared:false,is_dropped:false}))};
}
async function referenceTheme(side){
  const raw=(await (await fetch(ASSETS+'theme.json')).json()).data;
  const theme=structuredClone(raw);delete theme.user;delete theme.preview;
  theme.id='conquest-reference-'+side;theme.name='Conquest '+side;
  theme.available_dice=[{id:'d6',type:'d6',notation:'d6'}];theme.values={d6:[1,2,3,4,5,6]};
  theme.meshes={d6:ASSETS+'d6.fbx'};theme.sizes={d6:1};theme.sounds=[];theme.particles=[];
  for(const texture of theme.textures){
    const original=typeof texture.src==='string'?texture.src:texture.src?.[PLAIN];
    texture.src=original?{d6:ASSETS+original.split('/').at(-1)}:{};
  }
  theme.uniforms.number.value='#f8e7c2';
  theme.uniforms.diffuse.value=side==='attack'?'#681524':'#142e51';theme.uniforms.specular.value='#d8b87d';
  theme.uniforms.shininess.value='85';theme.uniforms.bumpScale.value='.30';
  theme.frag_shader=theme.frag_shader.replace('u_numberMapIn.rgb *= number;',
    `vec2 faceCell = abs(fract(vUv * 5.0) - vec2(.5));
     float pipMask = (1.0-u_numberMapIn.a) * (1.0-smoothstep(.20,.23,max(faceCell.x,faceCell.y)));
     u_numberMapIn = vec4(number,pipMask);
     diffuseColor.rgb *= .90 + .10*sin(vUv.x*61.0 + sin(vUv.y*24.0)*2.0);`)
    .replace('totalEmissiveRadiance.rgb = mix(totalEmissiveRadiance.rgb, u_numberEmissiveMapIn.rgb, u_numberEmissiveMapIn.a * (1.0 - hiddenness));','totalEmissiveRadiance.rgb = emissive;');
  return theme;
}
const pauseFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export const MIN_ROLL_SECONDS = {manual:1.6,fast:.95};
const DIE_SIZE=2.2;
export function trajectoryMotion(frames){
  let rotation=0,travel=0;
  const xs=frames.map(f=>f.position.x),zs=frames.map(f=>f.position.z);
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1],b=frames[i];
    travel+=Math.hypot(b.position.x-a.position.x,b.position.z-a.position.z);
    const q=a.quaternion,r=b.quaternion;
    const dot=(q.x*r.x+q.y*r.y+q.z*r.z+q.w*r.w)/(Math.hypot(q.x,q.y,q.z,q.w)*Math.hypot(r.x,r.y,r.z,r.w));
    rotation+=2*Math.acos(Math.min(1,Math.abs(dot)));
  }
  return {rotation,travel,span:frames.length?Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs)):0};
}
export function isRollingMotion(motion,width){
  return motion.rotation>=Math.PI*1.5&&motion.travel>=width*1.2&&motion.span>=width*.9;
}
// Keep the die's screen size independent of the well height. Extra pixels
// expand the physical board instead of zooming in on the same small board.
export function diceCameraForWell(height){
  const scale=Math.max(1,height)/140;
  return {fov:28,distance:18*scale,position:{x:0,y:18*scale,z:4*scale},rotation:null,quaternion:null};
}
export function rollPlaybackRate(frameCount,fast=false){
  if(frameCount<2)return 1;
  return (frameCount-1)/60/MIN_ROLL_SECONDS[fast?'fast':'manual'];
}
const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));

// Same 60 Hz physics and ten quiet frames as the SDK, but yield to networking
// and input every few milliseconds instead of doing 500 steps in one task.
export async function simulateInSlices(rows,world,{now=()=>performance.now(),pause=yieldTask,sliceMs=6,deadline=Infinity}={}){
  const collisions=rows.map(row=>()=>{const frame=row.keyframes.at(-1);if(frame)frame.isCollision=true;});
  const allowSleep=world.allowSleep;
  for(const [i,{dice}] of rows.entries()){
    dice.simulationRunning=true;dice.saveState();dice.getPhysicsBody().addEventListener('collide',collisions[i]);
  }
  world.allowSleep=false;
  let sliceStart=now();
  try {
    for(let step=0;step<500;step++){
      let settled=true;
      for(const row of rows){
        row.stableCount=row.dice.isFinished()?row.stableCount+1:0;
        if(row.stableCount<10)settled=false;
        row.keyframes.push(row.dice.getState());
      }
      if(settled){for(const row of rows)row.dice.shiftUpsideValue(row.value);return true;}
      if(now()>=deadline)return false;
      if(step<499)world.step(1/60);
      if(now()-sliceStart>=sliceMs){await pause();sliceStart=now();}
    }
    return false;
  } finally {
    world.allowSleep=allowSleep;
    for(const [i,{dice}] of rows.entries()){
      dice.loadState();dice.simulationRunning=false;dice.getPhysicsBody().removeEventListener('collide',collisions[i]);
    }
  }
}
function seededRandom(key){
  let seed=2166136261;for(const letter of key)seed=Math.imul(seed^letter.charCodeAt(0),16777619);
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function restingBounds(die,engine){
  const body=die.getPhysicsBody();body.updateAABB();
  const a=body.aabb.lowerBound,b=body.aabb.upperBound,point=die.getObject().position.clone();
  const screen=[];
  for(const x of [a.x,b.x])for(const y of [a.y,b.y])for(const z of [a.z,b.z]){
    point.set(x,y,z).project(engine.camera);screen.push([point.x,point.y]);
  }
  return {floor:a.y,inside:screen.every(([x,y])=>Math.abs(x)<.96&&Math.abs(y)<.94),
    position:[body.position.x,body.position.y,body.position.z]};
}
function renderEngine(engine){
  if(engine.composer)engine.composer.render();else engine.renderer.render(engine.scene,engine.camera);
}

// The SDK simulation already maps the authoritative face before frame one.
// Replay its complete poses on the browser clock, without restarting its
// physics accumulator, auto-rotation, frame dropping or a final layout tween.
async function playTrajectory(engine,rows,view){
  if(view.instant){
    for(const {dice,keyframes} of rows){dice.loadState(keyframes.at(-1));dice.updateMeshFromBody();dice.updateShader({opacity:1,dissolve:0,hiddenness:0});}
    renderEngine(engine);return;
  }
  const animationStart=performance.now();
  const count=rows[0].keyframes.length;
  const duration=(count-1)/60/view.playbackRate*1000;
  const launch=rows.map(({dice})=>({object:dice.getObject(),position:dice.getObject().position.clone(),quaternion:dice.getObject().quaternion.clone()}));
  const launchStart=performance.now(),launchDuration=180;
  let launchProgress=0;
  do {
    launchProgress=document.visibilityState==='visible'?Math.min(1,(performance.now()-launchStart)/launchDuration):1;
    const t=launchProgress*launchProgress*(3-2*launchProgress);
    for(const [i,pose] of launch.entries()){
      const origin=view.origins[i]||{position:{...pose.position,y:Math.min(pose.position.y,1.5)},quaternion:pose.quaternion};
      pose.object.position.set(origin.position.x+(pose.position.x-origin.position.x)*t,origin.position.y+(pose.position.y-origin.position.y)*t,origin.position.z+(pose.position.z-origin.position.z)*t);
      pose.object.quaternion.copy(origin.quaternion).slerp(pose.quaternion,t);
      rows[i].dice.updateShader({opacity:view.origins[i]?1:t,dissolve:0,hiddenness:0});
    }
    renderEngine(engine);
    if(launchProgress<1)await pauseFrame();
  }while(launchProgress<1);
  view.host.dataset.launch=JSON.stringify({durationMs:launchDuration,from:view.origins.map(p=>p.position),to:launch.map(p=>p.position),continuous:true});
  const start=performance.now();let progress=0;
  do {
    progress=duration&&document.visibilityState==='visible'?Math.min(1,(performance.now()-start)/duration):1;
    const frame=progress*(count-1),index=Math.floor(frame),fraction=frame-index;
    for(const {dice,keyframes} of rows){
      const a=keyframes[index],b=keyframes[Math.min(index+1,count-1)],body=dice.getPhysicsBody();
      dice.loadState(a);
      body.position.set(a.position.x+(b.position.x-a.position.x)*fraction,a.position.y+(b.position.y-a.position.y)*fraction,a.position.z+(b.position.z-a.position.z)*fraction);
      const q=a.quaternion,r=b.quaternion,sign=q.x*r.x+q.y*r.y+q.z*r.z+q.w*r.w<0?-1:1;
      body.quaternion.set(q.x+(r.x*sign-q.x)*fraction,q.y+(r.y*sign-q.y)*fraction,q.z+(r.z*sign-q.z)*fraction,q.w+(r.w*sign-q.w)*fraction);
      body.quaternion.normalize();dice.updateMeshFromBody();dice.updateShader({opacity:1,dissolve:0,hiddenness:0});
    }
    if(progress===0||progress===1)view.host.dataset.frame=JSON.stringify({progress:Number(progress.toFixed(3)),positions:rows.map(({dice})=>{
      const p=dice.getObject().position;return [p.x,p.y,p.z].map(v=>Number(v.toFixed(3)));})});
    renderEngine(engine);
    if(progress<1)await pauseFrame();
  }while(progress<1);
  view.host.dataset.animationTiming=JSON.stringify({launchMs:Math.round(start-animationStart),rollMs:Math.round(performance.now()-start),totalMs:Math.round(performance.now()-animationStart)});
}

// Keep the original SDK's collision simulation and face mapping. Its default
// cubic spawn grid stacks the third die. Supply a separated row before the
// offscreen simulation, then replay every frame and retain the real final poses.
async function naturalSimulation(engine,rows,view){
  const random=seededRandom(rows.map(r=>r.dice.uuid).join(':'));
  const world=engine.physics.physics;
  const deadline=performance.now()+500;
  view.instant=false;delete view.host.dataset.animationFallback;
  for(const contact of world.contactmaterials){contact.friction=.28;contact.restitution=.44;}
  for(let attempt=0;attempt<24;attempt++){
    if(performance.now()>=deadline)break;
    const widths=rows.map(({dice})=>{
      const body=dice.getPhysicsBody();body.quaternion.set(0,0,0,1);body.updateAABB();
      return body.aabb.upperBound.x-body.aabb.lowerBound.x;
    });
    const width=Math.max(...widths),spacing=Math.min(width*1.7,(engine.boardWidth()-width*2)/Math.max(1,rows.length-1));
    for(const [i,row] of rows.entries()){
      const die=row.dice,body=die.getPhysicsBody();
      die.shiftRot.set(0,0,0,1);die.valueShiftedTo=undefined;
      const axis=body.position.clone();axis.set(0,1,0);
      body.quaternion.setFromAxisAngle(axis,(random()-.5)*.16);
      const speed=6+random()*1.5;
      body.position.set((i-(rows.length-1)/2)*spacing-engine.boardWidth()*.1,width*.5+.8+random()*.2,(random()-.5)*width*.2);
      body.velocity.set(speed,5.5+random(),(random()-.5)*1.2);
      // Translation and spin roll in the same direction along the long axis.
      body.angularVelocity.set((random()-.5)*3,(random()-.5)*4,-speed/(width*.5)*2.1);
      body.linearDamping=.17;body.angularDamping=.18;body.wakeUp();
      // The vendor's threshold of 1 rad/s can stop a die while it still tips
      // against a wall. Wait for an actually quiet body before accepting it.
      die.isFinished=()=>[body.velocity.x,body.velocity.y,body.velocity.z].every(v=>Math.abs(v)<.45)
        &&[body.angularVelocity.x,body.angularVelocity.y,body.angularVelocity.z].every(v=>Math.abs(v)<.55);
      row.keyframes=[];row.stableCount=0;die.updateMeshFromBody();
    }
    const starts=rows.map(({dice})=>{const p=dice.getPhysicsBody().position;return [p.x,p.y,p.z];});
    const finished=await simulateInSlices(rows,world,{deadline});
    if(!finished&&performance.now()>=deadline)break;
    const finals=rows.map(row=>{
      row.dice.loadState(row.keyframes.at(-1));row.dice.updateMeshFromBody();
      return {...restingBounds(row.dice,engine),upper:row.dice.getShiftedUpsideValue(),value:row.value};
    });
    const settled=finished&&finals.every(p=>Math.abs(p.floor)<.12&&p.position[1]<width/2+.08&&p.inside&&p.upper===p.value);
    const pathInside=settled&&rows.every(({dice,keyframes})=>keyframes.every(frame=>{
      dice.loadState(frame);return restingBounds(dice,engine).inside;
    }));
    const motion=rows.map(row=>trajectoryMotion(row.keyframes));
    const rolling=motion.every(m=>isRollingMotion(m,width));
    const valid=settled&&pathInside&&rolling;
    if(!valid)view.host.dataset.rejectedTrajectory=JSON.stringify({attempt:attempt+1,starts,width,spacing,finals,pathInside,motion,rolling});
    for(const row of rows){row.dice.loadState();row.dice.updateMeshFromBody();}
    if(!valid){await yieldTask();continue;}
    view.playbackRate=rollPlaybackRate(rows[0].keyframes.length,view.fast);
    world.accumulator=0;
    view.host.dataset.trajectory=JSON.stringify({attempts:attempt+1,frames:rows[0].keyframes.length,
      playbackRate:view.playbackRate,seconds:(rows[0].keyframes.length-1)/60/view.playbackRate,
      starts,width,spacing,finals,pathInside,motion,rolling,postRollReposition:false});
    return;
  }
  // A slow device must still display the server result promptly. Use a quiet
  // correct pose if the animation budget runs out; never hold up a game move.
  for(const [i,row] of rows.entries()){
    const die=row.dice,body=die.getPhysicsBody();die.shiftRot.set(0,0,0,1);
    die.setUpsideValue(row.value);body.position.set(0,0,0);body.updateAABB();
    body.position.set((i-(rows.length-1)/2)*6.5,-body.aabb.lowerBound.y+.01,0);
    body.velocity.set(0,0,0);body.angularVelocity.set(0,0,0);body.sleep();
    die.updateMeshFromBody();row.keyframes=[die.getState()];
  }
  world.accumulator=0;view.instant=true;view.playbackRate=1;
  view.host.dataset.animationFallback='time-budget';
}
function removeDice(engine){
  for(const die of engine.dice.values())die.removeFromScene(engine.scene,engine.physics);
  engine.dice.clear();
}
async function restDice(engine,values,theme,key){
  engine.stop();
  removeDice(engine);
  values.forEach((value,i)=>{
    const die=engine.createDie('d6','#eed3a1',engine.getThemeOptions(theme.id),false,key+'-'+i,{},theme.id);
    if(!die)throw Error('Das vorhandene Würfelmodell fehlt.');
    die.addToScene(engine.scene,engine.physics);
    die.setUpsideValue(value);
    const body=die.getPhysicsBody(),yaw=body.quaternion.clone(),axis=body.position.clone();
    axis.set(0,1,0);yaw.setFromAxisAngle(axis,[-.25,.24,-.38][i%3]);
    body.quaternion=yaw.mult(body.quaternion);body.position.set(0,0,0);body.updateAABB();
    body.position.set((i-(values.length-1)/2)*6.5,-body.aabb.lowerBound.y+.01,0);
    body.velocity.set(0,0,0);body.angularVelocity.set(0,0,0);body.sleep();
    die.updateMeshFromBody();
    die.shouldFadeOut=false;die.updateShader({opacity:1,dissolve:0,hiddenness:0});
    engine.dice.set(key+'-'+i,die);
    if(die.getShiftedUpsideValue()!==value)throw Error('Würfeloberseite stimmt nicht mit dem Spielwert überein.');
  });
  renderEngine(engine);
}

// An empty side is waiting, never a new throw. Retain its exact current poses.
// On reload, restore the last recorded throw without replaying it.
export function dicePresentationUpdate(side, entries, rollKey, previousKey, lastBattle) {
  if (entries.length) return {values:entries, key:rollKey+':'+side+':'+entries.join(','), animate:previousKey!==null};
  if (previousKey!==null) return null;
  const values=side==='attack'?lastBattle?.attackRolls:lastBattle?.defenseRolls;
  return values?.length ? {values, key:'battle:'+lastBattle.sequence+':'+side+':'+values.join(','), animate:false} : null;
}

export function createDicePresentation(_renderer,remote=null){
  const views=['attacker-rolls','defender-rolls'].map((id,index)=>({host:document.getElementById(id),side:index?'defense':'attack',engine:null,promise:null,key:null,queue:Promise.resolve()}));
  let closed=false;
  let seenSequence=null;
  let acknowledgedKey=null;
  const announced=new Set();
  async function ensure(view){
    if(!view.promise)view.promise=(async()=>{
      const [Constructor,theme]=await Promise.all([sdk(),referenceTheme(view.side)]);
      if(closed)return null;
      const canvas=document.createElement('canvas');canvas.className='dice-presentation';canvas.setAttribute('aria-hidden','true');
      view.host.classList.add('has-three-dice');view.host.append(canvas);
      const engine=new Constructor(canvas,undefined,{audio:false,bgColor:0,bgOpacity:0,persistRolls:true,autoClear:null,
        camera:diceCameraForWell(view.host.getBoundingClientRect().height),
        dice:{size:DIE_SIZE,drawOutlines:false,allowPlayerMoveDice:false,defaultClickBehavior:'nothing'},
        light:{castShadows:true,ambientColor:0xffefd8,ambientIntensity:.85,directionalColor:0xffebbf,directionalIntensity:1.05,direction:{x:-8,y:35,z:18}}});
      engine.physics.runOffscreenSimulation=rows=>naturalSimulation(engine,rows,view);
      engine.physics.attachKeyframeApplier=rows=>playTrajectory(engine,rows,view);
      engine.previewMode=false;engine._autoRotateEnabled=false;
      const light=engine.scene.children.find(node=>node.name==='light');
      if(light?.shadow){light.shadow.mapSize.set(1024,1024);light.shadow.radius=2;}
      engine.controlsEnabled=false;engine.loadTheme(theme,false,false);engine.loadThemeResources(theme.id);
      const deadline=performance.now()+20000;
      while(engine.loadThemeResources(theme.id,false).length>0||Object.values(engine.loaderQueue).some(queue=>queue.size>0)){
        if(performance.now()>deadline)throw Error('Die lokalen Würfelmaterialien konnten nicht geladen werden.');
        await pauseFrame();
      }
      view.engine=engine;view.canvas=canvas;view.theme=theme;
      view.resize=()=>{const rect=view.host.getBoundingClientRect(),size=`${rect.width}:${rect.height}:${devicePixelRatio}`;if(rect.width&&rect.height&&size!==view.size){
        view.size=size;
        const camera=diceCameraForWell(rect.height);
        engine.setConfig({...engine.config,camera});engine.resetCamera();
        engine.resize(rect.width,rect.height);
        // Update walls synchronously before a possible new offscreen roll.
        engine.physics.resize(engine.boardWidth(),engine.boardHeight());
        engine.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
        view.canvas.style.width=view.canvas.style.height='100%';renderEngine(engine);
        view.host.dataset.well=JSON.stringify({width:rect.width,height:rect.height,boardWidth:engine.boardWidth(),boardHeight:engine.boardHeight(),dieSize:DIE_SIZE});
      }};
      new ResizeObserver(view.resize).observe(view.host);view.resize();
      return engine;
    })();
    return view.promise;
  }
  async function show(view,values,key,animate){
    const engine=await ensure(view);if(!engine||closed)return;
    engine.stop();
    view.resize();
    delete view.host.dataset.error;
    const started=performance.now();
    const mode=document.querySelector('#turn-bar')?.dataset.diceMode||'fast';
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      await restDice(engine,values,view.theme,key);view.canvas.dataset.motion='settled';
      view.host.dataset.upperValues=[...engine.dice.values()].map(die=>die.getShiftedUpsideValue()).join(',');return;
    }
    const previousDice=[...engine.dice.values()];
    view.origins=previousDice.map(die=>({position:die.getObject().position.clone(),quaternion:die.getObject().quaternion.clone()}));
    removeDice(engine);view.canvas.dataset.motion='rolling';
    document.dispatchEvent(new CustomEvent('conquest:dice-motion',{detail:{side:view.side,rolling:true}}));
    const fast=mode==='fast';
    view.fast=fast;view.playbackRate=1;
    engine.setConfig({...engine.config,physics:{...engine.config.physics,gravity:{x:0,y:-2.5,z:0}},dice:{...engine.config.dice,size:DIE_SIZE,drawOutlines:false,allowPlayerMoveDice:false,
      throw:{directionCone:16,distance:.38,height:1.7,maxSpin:650,posRandom:.07,speedHor:14,speedRandom:.3,speedVert:12}}});
    const start=engine.start,createDie=engine.createDie;let reused=0,index=0;
    engine.start=()=>engine;
    engine.createDie=(...args)=>{
      const die=createDie(...args),previous=previousDice[index++];
      if(die&&previous){die.object=previous.getObject();reused++;}
      return die;
    };
    try { await engine.executeRoll(rollPayload(values,view.theme.id,key)); }
    finally { engine.start=start;engine.createDie=createDie;view.host.dataset.reusedModels=String(reused); }
    const deadline=performance.now()+12000;
    while(engine.isDiceThrowing){if(performance.now()>deadline)throw Error('Der Würfelwurf hat das Zeitlimit erreicht.');await pauseFrame();}
    for(const [i,die] of [...engine.dice.values()].entries())if(die.getShiftedUpsideValue()!==values[i])throw Error('Würfelergebnis konnte nicht eindeutig angezeigt werden.');
    for(const die of engine.dice.values())die.updateMeshFromBody();
    view.canvas.dataset.motion='settled';view.canvas.dataset.durationMs=String(Math.round(performance.now()-started));engine.stop();
    view.host.dataset.upperValues=[...engine.dice.values()].map(die=>die.getShiftedUpsideValue()).join(',');
  }
  window.addEventListener('pagehide',()=>{closed=true;for(const view of views)view.engine?.stop();},{once:true});
  function enqueue(view,values,key,animate){
    if(key===view.key)return;
    view.key=key;
    view.host.dataset.values=values.join(',');
    view.host.setAttribute('aria-label',values.join(' · '));
    // Superseded frames are presentation history, not pending game actions.
    view.queue=view.queue.then(()=>key===view.key?show(view,values,key,animate):undefined).catch(error=>{
      view.host.dataset.error=error.message;document.querySelector('#turn-status').textContent=error.message;console.error('Conquest Würfel:',error);
    }).finally(()=>document.dispatchEvent(new CustomEvent('conquest:dice-motion',{detail:{side:view.side,rolling:false}})));
  }
  function announce(sequence){
    if(announced.has(sequence))return;announced.add(sequence);
    Promise.all(views.map(v=>v.queue)).then(()=>document.dispatchEvent(new CustomEvent('conquest:dice-settled',{detail:{sequence}})));
  }
  return {render(){
    const events=remote?.battleEvents||[];
    if(seenSequence===null)seenSequence=Math.max(remote?.lastBattle?.sequence||0,...events.map(e=>e.sequence));
    else {
      const fresh=events.filter(event=>event.sequence>seenSequence);
      const gap=fresh.length&&fresh[0].sequence>seenSequence+1;
      for(const battle of fresh.slice(-1)){
        views.forEach((view,index)=>enqueue(view,index?battle.defenseRolls:battle.attackRolls,'battle:'+battle.sequence+':'+view.side+':'+(index?battle.defenseRolls:battle.attackRolls).join(','),!gap&&fresh.length===1));
        seenSequence=battle.sequence;announce(battle.sequence);
      }
    }
    for(const view of views){
      if(!view.host.getClientRects().length)continue;
      const entries=[...view.host.querySelectorAll('.battle-die')].map(e=>Number(e.textContent));
      const update=dicePresentationUpdate(view.side,entries,document.querySelector('#battle-result').dataset.rollKey||'ready',view.key,remote?.lastBattle||events.at(-1));
      if(update)enqueue(view,update.values,update.key,update.animate);
      else if(view.key===null)view.host.setAttribute('aria-label','Noch kein Wurf');
    }
    const result=document.querySelector('#battle-result');
    if(result.dataset.rollKey?.startsWith('battle:')&&!result.dataset.pendingSequence)announce(Number(result.dataset.rollKey.split(':')[1]));
    // Queueing happens before the acknowledgement, including model loading and
    // fallback results. Bots may only advance after this exact throw is shown.
    const key=remote?.dicePresentationKey;
    if(key!==undefined&&key!==acknowledgedKey){
      acknowledgedKey=key;
      Promise.all(views.map(view=>view.queue)).then(()=>remote.acknowledgeDice(key));
    }
    return false;
  }};
}
