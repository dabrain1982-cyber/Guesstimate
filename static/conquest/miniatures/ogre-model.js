// A sculpted tabletop miniature based on the project's existing ogre.png:
// ochre skin, topknot, tusks, leather vest, bronze pauldrons and studded club.
// Geometry is baked once into two vertex-coloured meshes and shared by copies.
let template;
const C={skin:'#7c7954',light:'#a49a70',shade:'#4f5235',leather:'#493324',edge:'#795237',
  dark:'#201b16',bronze:'#7e6648',gold:'#aa8d5b',fur:'#8c7c62',bone:'#c5b999',mouth:'#20150f',eye:'#b6ad89'};

function buildTemplate(THREE){
  const buckets={matte:[],metal:[]};
  function add(geometry,color,position=[0,0,0],scale=[1,1,1],rotation=[0,0,0],metal=false){
    const transform=new THREE.Matrix4().compose(new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale));
    let g=geometry.clone();g.applyMatrix4(transform);
    // Longer legs, deep chest and heavy shoulders give an adult warrior's
    // silhouette. Deform the assembled parts together so joins stay aligned.
    const raw=g.attributes.position;
    for(let i=0;i<raw.count;i++){
      const x=raw.getX(i),y=raw.getY(i),z=raw.getZ(i),bulk=1+.12*Math.exp(-(((y-1.55)/.50)**2));
      raw.setXYZ(i,x*bulk,y<1?y*1.12:y+.12,z*1.12);
    }
    g.computeVertexNormals();if(g.index)g=g.toNonIndexed();
    const rgb=new THREE.Color(color),colors=[];
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const grain=.96+.065*Math.sin(p.getX(i)*31+p.getY(i)*17+p.getZ(i)*43);
      colors.push(rgb.r*grain,rgb.g*grain,rgb.b*grain);
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    buckets[metal?'metal':'matte'].push(g);geometry.dispose();
  }
  function ell(color,p,s,r=[0,0,0],metal=false){add(new THREE.SphereGeometry(1,12,8),color,p,s,r,metal);}
  function bar(color,a,b,r1,r2=r1,metal=false,segments=12){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    const rot=new THREE.Euler().setFromQuaternion(q);
    add(new THREE.CylinderGeometry(r2,r1,delta.length(),segments),color,av.add(bv).multiplyScalar(.5).toArray(),[1,1,1],[rot.x,rot.y,rot.z],metal);
  }
  function curve(color,points,radius=.025,metal=false){
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(10,points.length*5),radius,6,false),color,[0,0,0],[1,1,1],[0,0,0],metal);
  }
  function ring(color,p,r,t,rotation=[0,0,0],metal=false){add(new THREE.TorusGeometry(r,t,6,20),color,p,[1,1,1],rotation,metal);}
  function panel(points,depth,color,metal=false){
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],p[1])));
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.018});
    add(g,color,[0,0,points[0][2]||0],[1,1,1],[0,0,0],metal);
  }
  function loft(color,rings,segments=20){
    const pos=[],indices=[];
    for(const [y,rx,rz,cx=0,cz=0] of rings)for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2;pos.push(cx+rx*Math.cos(a),y,cz+rz*Math.sin(a));
    }
    for(let row=0;row<rings.length-1;row++)for(let i=0;i<segments;i++){
      const a=row*segments+i,b=row*segments+(i+1)%segments,c=a+segments,d=b+segments;
      indices.push(a,c,b,b,c,d);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();add(g,color);
  }
  function limb(color,points,radii){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),steps=24,sides=16;
    const frames=path.computeFrenetFrames(steps,false),positions=[],indices=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps,k=Math.min(radii.length-2,Math.floor(t*(radii.length-1))),f=t*(radii.length-1)-k;
      const radius=radii[k]+(radii[k+1]-radii[k])*f,center=path.getPointAt(t);
      for(let j=0;j<sides;j++){
        const a=j/sides*Math.PI*2,p=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius*.93);
        positions.push(...p.toArray());
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
      const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;indices.push(a,b,c,b,d,c);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);add(g,color);
  }
  function pauldron(side){
    const outline=[[-.29,-.25],[.10,-.35],[.38,-.16],[.38,.14],[.16,.33],[-.26,.27]];
    const center=[side*.65,2.215,-.035],positions=[...center],indices=[];
    for(const [x,z] of outline)positions.push(center[0]+side*x,2.05-.07*x,center[2]+z);
    for(let i=0;i<outline.length;i++){
      const a=i+1,b=(i+1)%outline.length+1;indices.push(...(side>0?[0,b,a]:[0,a,b]));
      const p=positions.slice(a*3,a*3+3),q=positions.slice(b*3,b*3+3);bar(C.gold,p,q,.022,.022,true,6);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);add(g,C.bronze,[0,0,0],[1,1,1],[0,0,0],true);
    for(const x of [-.13,.14])ell(C.gold,[center[0]+x,2.12,.20],[.045,.032,.04],[0,0,0],true);
    // A ridge and short battered studs instead of a polished round shoulder.
    bar(C.bronze,[center[0],2.195,-.03],[center[0],2.30,-.03],.070,.025,true,5);
    bar(C.bronze,[center[0]+side*.25,2.11,-.03],[center[0]+side*.30,2.22,-.03],.055,.015,true,5);
  }
  // Wide stance, worn soles and layered leather boots.
  for(const side of [-1,1]){
    const x=side*.37;
    ell(C.dark,[x,.09,.11],[.31,.10,.39]);
    ell(C.leather,[x,.22,.12],[.29,.22,.36]);
    bar(C.leather,[x,.16,-.02],[x,.48,-.03],.23,.20);
    ring(C.edge,[x,.43,-.03],.205,.035,[Math.PI/2,0,0]);
    ell(C.skin,[side*.34,.67,-.035],[.235,.32,.23],[0,0,side*.1]);
    curve(C.edge,[[x-.23,.24,.31],[x,.31,.40],[x+.23,.24,.31]],.035);
    for(const dx of [-.12,.12])ell(C.gold,[x+dx,.30,.385],[.035,.035,.02],[0,0,0],true);
  }
  ell(C.leather,[0,.99,-.04],[.58,.40,.34]);
  // Uneven hanging leather panels with pale stitches, not rigid square blocks.
  for(let i=-2;i<=2;i++){
    const x=i*.215,z=.27+(.06*(1-Math.abs(i)/2));
    panel([[x-.14,1.05,z],[x+.13,1.05,z],[x+.12,.73,z],[x+.02,.63-.05*(i%2===0),z],[x-.12,.74,z]],.06,i%2?C.edge:C.leather);
    for(let k=0;k<3;k++)bar(C.fur,[x+.10,.80+k*.075,z+.08],[x+.15,.81+k*.075,z+.08],.012);
  }
  loft(C.leather,[[.92,.47,.29],[1.12,.57,.36],[1.38,.64,.41],[1.64,.67,.40],[1.84,.57,.33],[1.94,.37,.24]]);
  // Visible chest and neck beneath the laced V-neck.
  ell(C.skin,[0,1.87,.08],[.38,.28,.29]);
  ell(C.light,[-.20,1.79,.255],[.24,.14,.12],[0,0,-.25]);
  ell(C.light,[.20,1.79,.255],[.24,.14,.12],[0,0,.25]);
  curve(C.edge,[[-.38,1.96,.21],[-.25,1.72,.35],[0,1.52,.38],[.25,1.72,.35],[.38,1.96,.21]],.065);
  for(let i=0;i<3;i++){
    const y=1.57+i*.10,w=.08+i*.045;
    bar(C.fur,[-w,y+.05,.405],[w,y-.035,.405],.018);
    bar(C.fur,[w,y+.05,.415],[-w,y-.035,.415],.018);
  }
  // Cross-body strap and heavy central belt.
  curve(C.dark,[[-.40,1.92,.29],[-.30,1.65,.42],[-.10,1.36,.44],[.26,1.11,.38]],.095);
  curve(C.edge,[[-.40,1.92,.32],[-.30,1.65,.45],[-.10,1.36,.47],[.26,1.11,.41]],.057);
  loft(C.dark,[[1.00,.535,.347],[1.16,.55,.35]]);
  ring(C.gold,[0,1.09,.39],.155,.035,[0,0,0],true);
  ell(C.bronze,[0,1.09,.385],[.15,.15,.035],[0,0,0],true);
  for(const x of [-.36,-.22,.25,.40])ell(C.gold,[x,1.08,.32],[.03,.03,.025],[0,0,0],true);
  // Arms: left hand raised with club, right fist lowered in the original pose.
  limb(C.skin,[[-.62,1.80,-.025],[-.86,1.55,.015],[-1.01,1.52,.08],[-1.03,1.98,.16]],[.32,.30,.255,.225]);
  limb(C.skin,[[.66,1.80,-.02],[.90,1.56,.04],[.99,1.28,.12],[1.03,1.09,.18]],[.33,.31,.26,.23]);
  curve(C.shade,[[.80,1.63,.285],[.93,1.45,.31],[.92,1.33,.32]],.011);
  curve(C.light,[[-.83,1.59,.26],[-.94,1.64,.31],[-.96,1.82,.33]],.012);
  // Bracers with contrasting rims and bronze rivets.
  for(const [a,b] of [[[-1.01,1.72,.13],[-1.03,1.99,.16]],[[.93,1.24,.12],[1.00,1.04,.18]]]){
    bar(C.leather,a,b,.25,.23);bar(C.edge,a,a.map((v,i)=>v+(b[i]-v)*.14),.265,.26);
    bar(C.edge,b,b.map((v,i)=>v+(a[i]-v)*.14),.25,.25);
    for(let k=0;k<3;k++){const t=k/3;ell(C.gold,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+.235],[.04,.035,.02],[0,0,0],true);}
  }
  ell(C.skin,[1.02,.96,.20],[.245,.23,.245]);
  for(let i=0;i<4;i++)ell(C.light,[.87+i*.09,.99,.405],[.066,.09,.075]);
  ell(C.light,[.82,1.04,.26],[.09,.15,.12],[0,0,.6]);
  // Fur beneath shaped pauldrons, raised metal lip and studs.
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const a=i/8*Math.PI*2;
      bar(C.fur,[side*.63+Math.cos(a)*.29,1.82+Math.sin(a)*.08,.04+Math.sin(a)*.24],[side*.63+Math.cos(a)*.32,1.65+Math.sin(a)*.08,.04+Math.sin(a)*.29],.065,.015,false,5);
    }
    pauldron(side);
  }
  // Massive chin and brow with separate muzzle planes, pointed ears and tusks.
  loft(C.skin,[[1.90,.22,.21,0,.025],[1.98,.35,.29,0,.04],[2.12,.43,.33,0,.04],
    [2.30,.43,.32,0,.035],[2.48,.36,.29,0,.025],[2.62,.30,.24,0,0],[2.68,.08,.08]],24);
  panel([[-.30,2.13,.28],[-.24,1.99,.28],[.20,1.97,.28],[.32,2.12,.28]],.135,C.skin);
  ell(C.shade,[-.30,2.29,.245],[.12,.17,.10]);ell(C.shade,[.29,2.28,.25],[.13,.16,.10]);
  ell(C.mouth,[0,2.225,.362],[.275,.055,.055],[0,0,-.08]);
  curve(C.light,[[-.28,2.235,.35],[-.28,2.14,.38],[-.06,2.125,.435],[.22,2.14,.40],[.28,2.27,.34]],.029);
  curve(C.shade,[[-.26,2.30,.34],[-.10,2.29,.405],[.12,2.285,.41],[.26,2.32,.33]],.026);
  for(const [x,y] of [[-.12,2.27],[.12,2.28]])bar(C.bone,[x,y,.405],[x+.008,y-.028,.415],.023,.014,false,5);
  for(const side of [-1,1]){
    curve(C.bone,[[side*.23,2.14,.42],[side*.25,2.23,.46],[side*.22,2.35,.43]],.036);
    bar(C.bone,[side*.22,2.33,.435],[side*.205,2.42,.40],.027,0);
    ell(C.shade,[side*.17,2.49,.29],[.15,.095,.075],[0,0,side*.22]);
    ell(C.eye,[side*.17,2.477,.351],[.063,.022,.020],[0,0,side*.22]);
    ell('#74502a',[side*.16,2.476,.367],[.022,.021,.010]);
    ell('#110e09',[side*.16,2.476,.376],[.009,.017,.006]);
    panel([[side*.045,2.49,.32],[side*.07,2.55,.32],[side*.28,2.60,.32],[side*.32,2.54,.32],[side*.17,2.50,.32]],.055,C.shade);
    curve(C.light,[[side*.075,2.55,.345],[side*.18,2.59,.35],[side*.28,2.58,.30]],.014);
    curve(C.shade,[[side*.30,2.39,.32],[side*.34,2.32,.32],[side*.31,2.27,.36]],.013);
    panel([[side*.32,2.48,.0],[side*.58,2.53,.0],[side*.49,2.25,.0],[side*.34,2.29,.0]],.09,C.skin);
    panel([[side*.39,2.44,.095],[side*.52,2.48,.095],[side*.46,2.31,.095]],.015,'#9b6441');
  }
  ell(C.skin,[0,2.43,.31],[.11,.14,.12]);ell(C.shade,[0,2.37,.397],[.14,.065,.09]);
  for(const x of [-.071,.071])ell(C.dark,[x,2.35,.453],[.035,.018,.012]);
  ring(C.gold,[-.47,2.24,.10],.09,.025,[0,.2,0],true);
  curve(C.shade,[[-.018,2.66,.25],[-.025,2.58,.31],[.005,2.54,.36]],.013);
  curve('#ad9270',[[.30,2.58,.29],[.27,2.49,.365],[.29,2.40,.32],[.34,2.34,.31]],.010);
  for(const [x,y,z,s] of [[-.12,2.0,.37,.034],[.08,2.01,.40,.03],[.18,2.07,.38,.023]])ell(C.light,[x,y,z],[s,s,s]);
  // Gathered topknot, raised tufts and a bronze hair tie.
  ell(C.dark,[0,2.65,-.055],[.14,.13,.14]);
  ring(C.gold,[0,2.72,-.06],.115,.035,[Math.PI/2,0,0],true);
  for(let i=0;i<7;i++){
    const x=(i-3)*.035;
    curve(i%2?C.leather:C.dark,[[x,2.73,-.06],[x-.025,2.91,-.12],[x-.15,2.99,-.18],[x-.22,2.94,-.22]],.045);
  }
  // Hand wraps around the diagonal club shaft; head is cut wood with ridges.
  const ca=[-1.10,1.89,.18],cb=[-.71,3.12,.02];
  bar(C.leather,ca,cb,.10,.12);
  bar(C.leather,[-.86,2.64,.085],[-.63,3.33,-.01],.22,.28,false,10);
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2;
    curve(i%2?C.edge:C.dark,[[-.86+Math.cos(a)*.20,2.65,.085+Math.sin(a)*.20],[-.75+Math.cos(a)*.24,2.99,.04+Math.sin(a)*.24],[-.63+Math.cos(a)*.25,3.32,-.01+Math.sin(a)*.25]],.017);
  }
  bar(C.bronze,[-.89,2.57,.09],[-.85,2.69,.075],.235,.245,true);
  for(let k=0;k<2;k++)for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2+k*.3,y=2.85+k*.32,cx=-.81+k*.11,cz=.06-k*.04;
    const a1=[cx+Math.cos(a)*.23,y,cz+Math.sin(a)*.23],b=[cx+Math.cos(a)*.34,y+.015,cz+Math.sin(a)*.34];
    bar(C.gold,a1,b,.075,.025,true,5);
  }
  ell(C.skin,[-1.025,2.14,.21],[.23,.23,.23]);
  for(let i=0;i<4;i++)ell(C.light,[-1.17+i*.085,2.18,.40],[.058,.12,.08],[0,0,-.15]);
  ell(C.light,[-.84,2.09,.28],[.10,.12,.12],[0,0,.4]);
  // Hip pouch, clasp and strap stitching.
  ell(C.leather,[-.49,.95,.27],[.18,.23,.14]);
  curve(C.edge,[[-.62,1.08,.36],[-.47,.99,.42],[-.34,1.09,.35]],.025);
  ell(C.gold,[-.48,1.04,.415],[.035,.035,.018],[0,0,0],true);
  const group=new THREE.Group();group.name='Oger · modellierte Miniatur';
  for(const [kind,parts] of Object.entries(buckets)){
    const arrays={position:[],normal:[],color:[]};
    for(const part of parts)for(const key of Object.keys(arrays))arrays[key].push(...part.attributes[key].array);
    const geometry=new THREE.BufferGeometry();
    for(const [key,values] of Object.entries(arrays))geometry.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
    geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:kind==='metal'?.64:.91,metalness:kind==='metal'?.58:0});
  // Fine stable surface relief makes the miniature read as painted, worn
  // material rather than smooth plastic. Uses the shared mesh coordinates.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSculptPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSculptPosition = position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vSculptPosition;
      float sculptNoise(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float sculptGrain(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(sculptNoise(i),sculptNoise(i+vec3(1,0,0)),f.x),mix(sculptNoise(i+vec3(0,1,0)),sculptNoise(i+vec3(1,1,0)),f.x),f.y),mix(mix(sculptNoise(i+vec3(0,0,1)),sculptNoise(i+vec3(1,0,1)),f.x),mix(sculptNoise(i+vec3(0,1,1)),sculptNoise(i+vec3(1,1,1)),f.x),f.y),f.z); }
    `).replace('#include <color_fragment>',`#include <color_fragment>
      float grain=sculptGrain(vSculptPosition*72.0),wear=sculptGrain(vSculptPosition*17.0);
      diffuseColor.rgb *= .82 + .25*grain + .10*wear;
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 grainDx=dFdx(-vViewPosition),grainDy=dFdy(-vViewPosition);
      vec3 surfX=cross(grainDy,normal),surfY=cross(normal,grainDx);
      float det=dot(grainDx,surfX);
      if(abs(det)>0.00000001) normal=normalize(abs(det)*normal-sign(det)*.00022*(dFdx(grain)*surfX+dFdy(grain)*surfY));
    `);
  };
  material.customProgramCacheKey=()=>`conquest-ogre-worn-${kind}-3`;
  const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    for(const part of parts)part.dispose();
  }
  group.userData.kind='infantry';group.userData.value=1;
  return group;
}

export function createOgreModel(THREE){
  template??=buildTemplate(THREE);
  return template.clone(true);
}
