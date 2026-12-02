// Painted tabletop models based on the project's existing classic card art.
// Copies share their baked geometry/materials; each model has only two meshes.
const templates=new Map();
const C={coat:'#33465b',red:'#803629',cloth:'#d6c6a0',skin:'#bd9067',hair:'#483326',
  boot:'#302d29',wood:'#67422b',horse:'#825035',mane:'#3e2d22',gold:'#ae8743',steel:'#777a77',dark:'#181a1b'};

function build(THREE,type){
  const buckets={matte:[],metal:[]};
  function add(g,color,p=[0,0,0],s=[1,1,1],r=[0,0,0],metal=false){
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(...s)));
    if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose();}
    const rgb=new THREE.Color(color),colors=[],pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const grain=.96+.045*Math.sin(pos.getX(i)*37+pos.getY(i)*29+pos.getZ(i)*41);
      colors.push(rgb.r*grain,rgb.g*grain,rgb.b*grain);
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));buckets[metal?'metal':'matte'].push(g);
  }
  const ell=(c,p,s,r=[0,0,0],m=false)=>add(new THREE.SphereGeometry(1,12,8),c,p,s,r,m);
  const box=(c,p,s,r=[0,0,0],m=false)=>add(new THREE.BoxGeometry(1,1,1),c,p,s,r,m);
  function bar(c,a,b,r1,r2=r1,metal=false){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    const rot=new THREE.Euler().setFromQuaternion(q);
    add(new THREE.CylinderGeometry(r2,r1,delta.length(),10),c,av.add(bv).multiplyScalar(.5).toArray(),[1,1,1],[rot.x,rot.y,rot.z],metal);
  }
  function curve(c,points,r=.025,m=false){add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),points.length*5,r,6,false),c,[0,0,0],[1,1,1],[0,0,0],m);}
  const ring=(c,p,r,t,rot=[0,0,0],m=false)=>add(new THREE.TorusGeometry(r,t,6,24),c,p,[1,1,1],rot,m);
  function head(y,z=0,mounted=false){
    ell(C.hair,[0,y+.04,z-.025],[.18,.225,.17]);
    ell(C.skin,[0,y,z+.035],[.157,.205,.15]);
    ell(C.skin,[0,y-.005,z+.182],[.036,.068,.05]);
    for(const x of [-.071,.071]){
      bar(C.hair,[x-.042,y+.075,z+.16],[x+.033,y+.071,z+.172],.015);
      ell(C.dark,[x,y+.045,z+.174],[.018,.012,.008]);
      ell(C.skin,[Math.sign(x)*.163,y,z],[.027,.058,.031]);
    }
    curve(C.hair,[[-.055,y-.092,z+.17],[0,y-.10,z+.18],[.055,y-.092,z+.17]],.012);
    if(mounted){
      add(new THREE.CylinderGeometry(.20,.17,.30,14),C.dark,[0,y+.31,z]);
      add(new THREE.CylinderGeometry(.21,.21,.035,14),C.gold,[0,y+.16,z],[1,1,1],[0,0,0],true);
      ell(C.dark,[0,y+.17,z+.13],[.23,.035,.20]);
      curve(C.red,[[0,y+.47,z],[.04,y+.60,z-.04],[.02,y+.72,z-.10]],.075);
      curve(C.gold,[[-.14,y+.32,z+.15],[0,y+.25,z+.20],[.14,y+.32,z+.15]],.024,true);
    }else{
      ell(C.dark,[0,y+.24,z],[.20,.12,.17]);
      const outline=[[-.34,y+.17,z+.13],[0,y+.31,z+.19],[.34,y+.17,z+.13],[.23,y+.18,z-.24],[-.23,y+.18,z-.24],[-.34,y+.17,z+.13]];
      const shape=new THREE.Shape(outline.slice(0,-1).map(p=>new THREE.Vector2(p[0],p[2]-z)));
      add(new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.02,bevelThickness:.012,bevelSegments:1,steps:1}),C.dark,[0,y+.18,z],[1,1,1],[Math.PI/2,0,0]);
      curve(C.gold,outline,.022,true);
    }
  }
  function torso(y,z=0){
    ell(C.coat,[0,y,z],[.27,.39,.18]);
    box(C.red,[0,y+.29,z+.05],[.30,.105,.25]);
    box(C.cloth,[0,y-.04,z+.175],[.14,.55,.035]);
    for(const side of [-1,1]){
      box(C.coat,[side*.19,y-.38,z-.03],[.18,.42,.18],[side*.12,0,side*.12]);
      bar(C.cloth,[side*.20,y+.29,z+.16],[-side*.15,y-.30,z+.19],.034);
      for(let j=0;j<4;j++)ell(C.gold,[side*.10,y+.17-j*.13,z+.198],[.025,.025,.014],[0,0,0],true);
    }
    box(C.boot,[0,y-.27,z],[.50,.075,.36]);box(C.gold,[0,y-.27,z+.20],[.08,.085,.025],[0,0,0],true);
  }
  if(type==='infantry'){
    for(const side of [-1,1]){
      bar(C.cloth,[side*.15,.54,-side*.035],[side*.14,1.10,0],.10,.14);
      bar(C.boot,[side*.15,.13,-side*.035],[side*.15,.57,-side*.035],.11,.105);
      ell(C.boot,[side*.15,.10,.045-side*.035],[.12,.10,.21]);
    }
    torso(1.38);head(2.02);
    for(const side of [-1,1]){
      const wrist=[side*.28,1.24,side>0?.23:.20];
      bar(C.coat,[side*.25,1.62,0],[side*.40,1.33,.06],.14,.115);
      bar(C.coat,[side*.40,1.33,.06],wrist,.115,.085);
      ell(C.red,wrist,[.10,.07,.095]);ell(C.skin,[wrist[0],wrist[1]-.025,wrist[2]+.06],[.074,.095,.07]);
    }
    // Long wooden stock, steel barrel, bands and lock: unmistakable musket.
    bar(C.wood,[.34,.12,.16],[.48,2.25,.16],.065,.038);
    box(C.wood,[.35,.31,.16],[.14,.39,.075],[0,0,-.065]);
    bar(C.steel,[.395,.86,.20],[.50,2.38,.20],.025,.022,true);
    for(const y of [1.01,1.59,2.09])box(C.gold,[.34+y*.064,y,.18],[.092,.045,.095],[0,0,-.065],true);
    ell(C.steel,[.40,.80,.23],[.065,.06,.025],[0,0,0],true);
    box(C.wood,[0,1.41,-.24],[.35,.43,.18]);
    bar(C.cloth,[-.19,1.72,-.25],[.19,1.72,-.25],.09);
    ring(C.wood,[.20,1.72,-.25],.06,.02,[0,Math.PI/2,0]);
  }else if(type==='cavalry'){
    ell(C.horse,[0,1.12,-.05],[.31,.38,.72]);
    ell(C.horse,[0,1.40,.45],[.25,.49,.30],[-.35,0,0]);
    ell(C.horse,[0,1.85,.66],[.19,.28,.21],[-.30,0,0]);
    ell(C.horse,[0,1.69,.87],[.15,.22,.28],[-.45,0,0]);
    ell(C.mane,[0,1.57,1.04],[.145,.105,.11]);
    for(const side of [-1,1]){
      bar(C.horse,[side*.12,2.02,.62],[side*.14,2.26,.66],.07,.014);
      ell(C.dark,[side*.164,1.89,.78],[.013,.028,.034]);
      // Three planted legs and one bent foreleg retain a tabletop stance.
      for(const front of [false,true]){
        const z=front?.45:-.53,lift=front&&side===1;
        const knee=[side*.23,lift?.68:.49,z+(lift?.23:-.05)],foot=[side*.24,lift?.40:.09,z+(lift?.08:.04)];
        bar(C.horse,[side*.23,1.11,z],knee,.13,.075);bar(C.horse,knee,foot,.075,.05);
        ell(C.boot,foot,[.085,.075,.115]);
      }
      curve(C.wood,[[side*.20,2,.61],[side*.19,1.85,.83],[side*.14,1.62,1.0]],.023);
      ring(C.gold,[side*.16,1.60,.98],.055,.014,[0,Math.PI/2,0],true);
      curve(C.wood,[[side*.16,1.60,.98],[side*.30,1.42,.51],[side*.19,1.94,.27]],.018);
    }
    for(let i=0;i<6;i++)curve(C.mane,[[0,2.04-i*.085,.50-i*.065],[.035,1.91-i*.09,.36-i*.063]],.055);
    curve(C.mane,[[0,1.35,-.67],[0,1.12,-.90],[.10,.63,-.95],[.15,.47,-.84]],.095);
    ell(C.coat,[0,1.43,-.17],[.36,.16,.41]);
    for(const side of [-1,1]){
      box(C.coat,[side*.32,1.23,-.14],[.04,.43,.52]);
      bar(C.gold,[side*.35,1.02,-.40],[side*.35,1.02,.11],.018,.018,true);
      bar(C.cloth,[side*.13,1.58,-.12],[side*.34,1.30,.15],.12,.10);
      bar(C.boot,[side*.34,1.30,.15],[side*.35,.87,.10],.09,.075);
      ell(C.boot,[side*.35,.87,.17],[.085,.07,.14]);
      ring(C.steel,[side*.35,.81,.14],.10,.018,[0,Math.PI/2,0],true);
    }
    torso(1.96,-.12);head(2.58,-.12,true);
    for(const side of [-1,1]){
      bar(C.coat,[side*.26,2.20,-.12],[side*.36,1.92,.02],.12,.09);
      bar(C.coat,[side*.36,1.92,.02],[side*.18,1.94,.27],.09,.07);
      ell(C.skin,[side*.18,1.94,.28],[.07,.07,.075]);
      ell(C.gold,[side*.27,2.23,-.11],[.14,.045,.14],[0,0,0],true);
    }
    bar(C.steel,[-.40,1.77,-.15],[-.43,.97,-.38],.035,.02,true);
    ring(C.gold,[-.40,1.78,-.13],.10,.025,[0,0,0],true);
  }else if(type==='artillery'){
    for(const side of [-1,1]){
      const x=side*.57;
      ring(C.wood,[x,.50,0],.46,.065,[0,Math.PI/2,0]);
      ring(C.steel,[x,.50,0],.51,.026,[0,Math.PI/2,0],true);
      bar(C.wood,[x-side*.06,.50,0],[x+side*.08,.50,0],.10,.10);
      for(let i=0;i<10;i++){
        const angle=i/10*Math.PI*2;
        bar(C.wood,[x,.50,0],[x,.50+Math.sin(angle)*.45,Math.cos(angle)*.45],.036,.025);
        ell(C.gold,[x+side*.065,.50+Math.sin(angle)*.46,Math.cos(angle)*.46],[.018,.024,.024],[0,0,0],true);
      }
      bar(C.wood,[side*.32,.56,.27],[side*.20,.10,-1.03],.085,.08);
      box(C.wood,[side*.28,.69,.08],[.13,.37,.61]);
    }
    bar(C.steel,[-.66,.50,0],[.66,.50,0],.065,.065,true);
    box(C.wood,[0,.15,-.83],[.44,.14,.30]);
    bar(C.gold,[0,.85,-.54],[0,1.02,.80],.20,.145,true);
    ell(C.gold,[0,.83,-.59],[.21,.20,.14],[0,0,0],true);
    ell(C.gold,[0,.82,-.76],[.07,.07,.09],[0,0,0],true);
    for(const [z,r] of [[-.40,.20],[-.02,.185],[.45,.16],[.80,.17]])ring(C.gold,[0,.85+(z+.54)*.127,z],r,.025,[-.127,0,0],true);
    // Dark recessed muzzle framed by a raised brass lip.
    add(new THREE.CircleGeometry(.128,24),C.dark,[0,1.026,.815],[1,1,1],[-.127,0,0]);
    ring(C.gold,[0,1.025,.818],.151,.025,[-.127,0,0],true);
    bar(C.gold,[-.41,.84,.03],[.41,.84,.03],.075,.075,true);
  }else throw new Error('Unbekannte klassische Figur.');
  const root=new THREE.Group();root.name=`Klassische Miniatur · ${type}`;
  for(const [kind,parts] of Object.entries(buckets)){
    const geometry=new THREE.BufferGeometry();
    for(const key of ['position','normal','color']){
      const size=parts.reduce((n,g)=>n+g.attributes[key].array.length,0),values=new Float32Array(size);let offset=0;
      for(const g of parts){values.set(g.attributes[key].array,offset);offset+=g.attributes[key].array.length;}
      geometry.setAttribute(key,new THREE.BufferAttribute(values,3));
    }
    for(const g of parts)g.dispose();geometry.computeBoundingSphere();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:kind==='metal'?.55:.86,metalness:kind==='metal'?.58:0});
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}

export function createClassicModel(THREE,type){
  if(!templates.has(type))templates.set(type,build(THREE,type));
  return templates.get(type).clone(true);
}
