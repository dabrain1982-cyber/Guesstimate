import {armyComposition,formationSlots} from './army-composition.js';
import {createOgreModel} from './ogre-model.js';
import {createClassicModel} from './classic-models.js';
import {createFantasyModel} from './fantasy-models.js';

// Board, transfers and review use the same denomination and formation logic.
export function createMiniatureFactory(THREE,render=()=>{},{style='fantasy'}={}){
  const baseGeometry=new THREE.CylinderGeometry(.173,.178,.024,40);
  const footGeometry=new THREE.CylinderGeometry(.178,.183,.013,40);
  const topGeometry=new THREE.CylinderGeometry(.166,.174,.017,40);
  const rimGeometry=new THREE.TorusGeometry(.166,.005,5,40);rimGeometry.rotateX(Math.PI/2);
  const rimMaterial=new THREE.MeshStandardMaterial({color:'#7a684b',metalness:.45,roughness:.67});
  const footMaterial=new THREE.MeshStandardMaterial({color:'#282620',roughness:.86,metalness:.2});
  const groundMaterial=new THREE.MeshStandardMaterial({color:'#585346',roughness:1});
  const rockGeometry=new THREE.DodecahedronGeometry(1,0);
  return function createArmyMiniature(count=0,color='#dab249'){
    const root=new THREE.Group();root.name='Armee aus Truppenwerten';
    const bases=new THREE.MeshStandardMaterial({color,roughness:.88,metalness:.08});
    let previous=-1;
    function setCount(next){
      const composition=armyComposition(next);
      if(previous===next)return false;
      previous=next;root.clear();
      const types=composition.flatMap(({type,quantity})=>Array(quantity).fill(type)),slots=formationSlots(types.length);
      const front=slots.length?Math.max(...slots.map(slot=>slot.z)):0;
      types.forEach((type,index)=>{
        const piece=new THREE.Group(),slot=slots[index];piece.name=type;
        const base=new THREE.Mesh(baseGeometry,bases);base.position.y=.023;base.receiveShadow=true;base.castShadow=true;piece.add(base);
        const foot=new THREE.Mesh(footGeometry,footMaterial);foot.position.y=.0065;foot.castShadow=true;foot.receiveShadow=true;piece.add(foot);
        const top=new THREE.Mesh(topGeometry,groundMaterial);top.position.y=.042;top.castShadow=true;top.receiveShadow=true;piece.add(top);
        const rim=new THREE.Mesh(rimGeometry,rimMaterial);rim.position.y=.051;piece.add(rim);
        for(let i=0;i<6;i++){
          const angle=i/6*Math.PI*2+.28,stone=new THREE.Mesh(rockGeometry,groundMaterial);
          stone.position.set(Math.cos(angle)*.135,.055,Math.sin(angle)*.135);
          stone.scale.set(.014+(i%3)*.005,.009+(i%2)*.007,.012+(i%2)*.006);stone.rotation.y=i*1.7;stone.receiveShadow=true;stone.castShadow=true;piece.add(stone);
        }
        if(style==='klassisch'){
          const model=createClassicModel(THREE,type);
          model.scale.setScalar(type==='infantry'?.184:type==='cavalry'?.143:.215);
          model.position.y=.052;model.rotation.y=-.40+(index%2)*.09;piece.add(model);
        }else if(type==='infantry'){
          const ogre=createOgreModel(THREE);ogre.scale.setScalar(.142);ogre.position.y=.052;ogre.rotation.y=-.40+(index%2)*.09;piece.add(ogre);
        }else{
          const model=createFantasyModel(THREE,type);
          model.scale.setScalar(type==='cavalry'?.175:.200);
          model.position.y=.052;model.rotation.y=-.40+(index%2)*.09;piece.add(model);
        }
        // Front row stays behind the count and country plaque as armies grow.
        piece.position.set(slot.x,0,slot.z-front-.045);piece.scale.setScalar(slot.scale);
        piece.userData={type,value:composition.find(row=>row.type===type).value};root.add(piece);
      });
      root.userData.composition=composition;root.userData.count=next;return true;
    }
    function setColor(next){if(!bases.color.equals(new THREE.Color(next)))bases.color.set(next);}
    setCount(count);
    return {root,setCount,setColor,dispose(){root.removeFromParent();bases.dispose();}};
  };
}

export function createMiniatureMotion({THREE,entries,group,createArmy,routePoints,render}){
  const active=new Set();
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(duration,step,done=()=>{}){
    if(reduced()){done();return;}
    const start=performance.now(),action={cancel:false};active.add(action);
    function frame(now){
      const t=Math.min(1,(now-start)/duration);
      if(!action.cancel)step(t);
      if(t<1&&!action.cancel)requestAnimationFrame(frame);
      else {active.delete(action);done();}
      render();
    }
    requestAnimationFrame(frame);
  }
  function pulse(id){
    const root=entries.get(id)?.miniature?.root;if(!root)return;
    animate(460,t=>root.scale.setScalar(1+Math.sin(t*Math.PI)*.13),()=>root.scale.setScalar(1));
  }
  window.addEventListener('resize',()=>{for(const action of active)action.cancel=true;});
  return {
    reinforce:motion=>pulse(motion.to),
    battle:battle=>{pulse(battle.from);if(battle.defenderLoss)pulse(battle.to);},
    transfer(motion){
      if(reduced())return;
      const source=entries.get(motion.from),target=entries.get(motion.to);
      if(!source?.miniature||!target?.miniature)return;
      const moving=createArmy(motion.count,source.button.style.getPropertyValue('--army-color'));group.add(moving.root);
      const road=routePoints(motion.from,motion.to)||[source.miniature.root.position.clone(),target.miniature.root.position.clone()];
      const points=road.map(p=>new THREE.Vector3(p.x,p.y,p.z));
      const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+points[i].distanceTo(points[i-1]));
      const total=lengths.at(-1);
      animate(1200,t=>{
        const distance=(t*t*(3-2*t))*total;let i=1;while(i<points.length-1&&lengths[i]<distance)i++;
        const local=(distance-lengths[i-1])/Math.max(.00001,lengths[i]-lengths[i-1]);
        moving.root.position.copy(points[i-1]).lerp(points[i],local);moving.root.position.y+=Math.sin(t*Math.PI*10)**2*.012;
      },()=>moving.dispose());
    },
  };
}
