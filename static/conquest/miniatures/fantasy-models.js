// Tabletop sculptures based on the existing wolf-rider and war-catapult art.
// Two baked meshes per model, shared by every army and the rotating review.
const templates=new Map();
const C={fur:'#747675',light:'#b4b1a3',shade:'#494d4e',skin:'#737c3e',skinLight:'#a3a568',
  leather:'#553322',edge:'#8e5938',wood:'#68452a',grain:'#987047',rope:'#b59a63',
  steel:'#63696c',gold:'#ae8743',dark:'#1d1b18',bone:'#cfbf94',red:'#703128',cloth:'#b28a38',stone:'#74716a'};

function build(THREE,type){
  const buckets={matte:[],metal:[]};
  function add(g,color,p=[0,0,0],s=[1,1,1],r=[0,0,0],metal=false){
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(...s)));
    if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
    const rgb=new THREE.Color(color),colors=[],pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const grain=.94+.055*Math.sin(pos.getX(i)*47+pos.getY(i)*31+pos.getZ(i)*39);
      colors.push(rgb.r*grain,rgb.g*grain,rgb.b*grain);
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));buckets[metal?'metal':'matte'].push(g);
  }
  const ell=(c,p,s,r=[0,0,0],m=false)=>add(new THREE.SphereGeometry(1,12,8),c,p,s,r,m);
  const box=(c,p,s,r=[0,0,0],m=false)=>add(new THREE.BoxGeometry(1,1,1),c,p,s,r,m);
  function bar(c,a,b,r1,r2=r1,m=false,sides=10){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    const e=new THREE.Euler().setFromQuaternion(q);
    add(new THREE.CylinderGeometry(r2,r1,delta.length(),sides),c,av.add(bv).multiplyScalar(.5).toArray(),[1,1,1],[e.x,e.y,e.z],m);
  }
  function beam(c,a,b,w,d=w){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
    const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize()));
    box(c,av.add(bv).multiplyScalar(.5).toArray(),[w,delta.length(),d],[e.x,e.y,e.z]);
  }
  function curve(c,points,r=.025,m=false){add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),points.length*5,r,6,false),c,[0,0,0],[1,1,1],[0,0,0],m);}
  const ring=(c,p,r,t,rot=[0,0,0],m=false)=>add(new THREE.TorusGeometry(r,t,6,24),c,p,[1,1,1],rot,m);
  function plate(c,points,depth=.025,m=false){
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],p[1])));
    add(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:1,steps:1}),c,[0,0,points[0][2]||0],[1,1,1],[0,0,0],m);
  }
  if(type==='cavalry'){
    // Long wolf torso, deep chest, articulated hocks and planted clawed paws.
    ell(C.fur,[0,.86,-.10],[.29,.34,.64]);ell(C.shade,[0,.91,.38],[.34,.40,.34]);
    ell(C.fur,[0,.85,-.54],[.28,.32,.28]);
    for(const side of [-1,1]){
      const x=side*.22;
      for(const front of [true,false]){
        const z=front?.47:-.54,shift=side>0?.06:-.04;
        ell(C.fur,[x,.73,z],[.16,.27,.19],[front?.18:-.35,0,side*.08]);
        const knee=[x,.39,z+(front?.02:.19)+shift],ankle=[x,.15,z+(front?.12:.03)+shift];
        bar(C.fur,[x,.68,z],knee,.115,.084);bar(C.light,knee,ankle,.08,.063);
        ell(C.light,[x,.085,ankle[2]+.06],[.115,.075,.16]);
        for(const dx of [-.067,0,.067]){
          ell(C.light,[x+dx,.07,ankle[2]+.15],[.043,.05,.06]);
          bar(C.dark,[x+dx,.065,ankle[2]+.18],[x+dx,.035,ankle[2]+.23],.023,0,false,6);
        }
      }
    }
    curve(C.fur,[[0,.96,-.62],[.02,.91,-.92],[.07,1.08,-1.13],[.05,1.28,-1.24]],.13);
    for(let i=0;i<7;i++)bar(i%2?C.fur:C.light,[.02,1.00+i*.025,-.80-i*.06],[.04,1.04+i*.04,-1.02-i*.045],.10,.004,false,5);
    // Angular shoulder ruff and layered pointed fur, not a smooth toy animal.
    for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<5;i++){
      const z=.42-i*.20,y=1.04-row*.14,x=side*(.22+row*.025);
      bar((i+row)%3?C.fur:C.light,[x,y,z],[x+side*.07,y-.15,z-.17],.073,.003,false,5);
    }
    ell(C.fur,[0,1.18,.64],[.245,.28,.31],[-.25,0,0]);
    ell(C.light,[0,1.12,.91],[.19,.14,.29]);
    ell(C.dark,[0,1.035,1.02],[.153,.082,.23]);
    ell(C.light,[0,.96,.98],[.16,.063,.24],[-.12,0,0]);
    ell(C.red,[0,.987,1.08],[.085,.024,.13]);
    ell(C.dark,[0,1.16,1.17],[.105,.075,.07]);
    for(const side of [-1,1]){
      plate(C.shade,[[side*.10,1.34,.55],[side*.22,1.68,.54],[side*.27,1.28,.57]],.065);
      plate(C.leather,[[side*.15,1.36,.62],[side*.215,1.56,.60],[side*.235,1.33,.63]],.012);
      ell(C.dark,[side*.178,1.28,.825],[.055,.035,.038]);
      ell('#b18b40',[side*.185,1.28,.85],[.026,.018,.012]);
      ell(C.dark,[side*.186,1.28,.862],[.008,.016,.005]);
      bar(C.shade,[side*.09,1.355,.84],[side*.235,1.33,.78],.045,.032);
      for(let i=0;i<3;i++)bar(C.bone,[side*.135,1.10,1.13-i*.10],[side*.12,1.02-(i===1?.04:0),1.13-i*.10],.024,0,false,6);
      bar(C.bone,[side*.12,.97,1.12],[side*.12,1.035,1.12],.024,0,false,6);
      curve(C.leather,[[side*.22,1.36,.66],[side*.28,1.05,.53],[side*.29,.83,.43]],.037);
      ring(C.gold,[side*.30,1.03,.54],.07,.014,[0,Math.PI/2,0],true);
    }
    // Saddle, girth, stitched blanket and a rolled pack behind the rider.
    ell(C.leather,[0,1.17,-.16],[.31,.11,.34]);
    for(const side of [-1,1]){
      box(C.edge,[side*.28,1.04,-.14],[.04,.27,.46],[0,0,side*.12]);
      for(let i=0;i<5;i++)ell(C.gold,[side*.306,.94,-.32+i*.09],[.015,.02,.02],[0,0,0],true);
      curve(C.dark,[[side*.27,1.14,.12],[side*.31,.89,.12],[side*.18,.63,.12]],.035);
    }
    bar(C.edge,[-.27,1.32,-.46],[.27,1.32,-.46],.12,.12);
    for(const x of [-.17,.17])ring(C.rope,[x,1.32,-.46],.123,.013,[0,Math.PI/2,0]);
    // Lean green rider in dark scale armour, ochre scarf and raised spear.
    ell(C.leather,[0,1.40,-.12],[.21,.20,.22]);
    ell(C.steel,[0,1.67,-.10],[.25,.29,.17],[0,0,0],true);
    for(const side of [-1,1]){
      bar(C.leather,[side*.13,1.39,-.10],[side*.31,1.17,.01],.12,.105);
      bar(C.leather,[side*.31,1.17,.01],[side*.33,.89,.04],.10,.08);
      ell(C.edge,[side*.33,.87,.10],[.10,.09,.16]);
      ring(C.gold,[side*.33,.83,.10],.12,.017,[0,Math.PI/2,0],true);
      ell(C.steel,[side*.26,1.85,-.10],[.17,.105,.19],[0,0,side*.3],true);
      ring(C.gold,[side*.27,1.84,-.09],.13,.019,[0,0,side*.3],true);
    }
    for(let row=0;row<3;row++)for(let i=-2;i<=2;i++)ell(row%2?C.steel:C.shade,[i*.073,1.56+row*.10,.066],[.045,.059,.019],[0,0,0],true);
    curve(C.cloth,[[-.18,1.90,.01],[0,1.78,.12],[.18,1.90,.01]],.055);
    plate(C.cloth,[[-.10,1.91,-.31],[-.22,1.82,-.31],[-.53,1.90,-.31],[-.42,1.99,-.31],[-.30,1.96,-.31]],.035);
    box(C.leather,[0,1.47,.085],[.35,.07,.07]);ring(C.gold,[0,1.47,.13],.045,.014,[0,0,0],true);
    ell(C.skin,[0,2.035,-.08],[.185,.225,.17]);
    ell(C.skinLight,[0,1.96,.065],[.13,.095,.075]);
    ell(C.dark,[0,2.005,.086],[.095,.035,.027]);
    ell(C.skin,[0,2.08,.085],[.065,.07,.085]);
    for(const side of [-1,1]){
      plate(C.skin,[[side*.14,2.13,-.08],[side*.37,2.21,-.08],[side*.24,1.99,-.08]],.045);
      ell(C.dark,[side*.073,2.14,.057],[.048,.026,.024]);
      ell('#b8a54e',[side*.073,2.135,.079],[.018,.011,.007]);
      bar(C.skin,[side*.02,2.17,.07],[side*.125,2.18,.043],.033,.027);
      bar(C.bone,[side*.073,1.985,.105],[side*.069,2.045,.116],.018,0,false,5);
    }
    // Open helmet has an actual rear shell and metal ridge.
    add(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI*.52),C.steel,[0,2.18,-.09],[.205,.18,.19],[0,0,0],true);
    ring(C.gold,[0,2.18,-.09],.197,.02,[Math.PI/2,0,0],true);
    bar(C.gold,[0,2.34,-.09],[0,2.47,-.09],.058,0,true,7);
    bar(C.skin,[-.23,1.83,-.08],[-.40,2.01,-.06],.08,.07);
    bar(C.skin,[-.40,2.01,-.06],[-.42,2.26,.02],.07,.06);
    bar(C.leather,[-.42,2.16,.00],[-.42,2.28,.02],.085,.08);
    ell(C.skinLight,[-.42,2.32,.04],[.09,.09,.075]);
    bar(C.skin,[.23,1.82,-.05],[.32,1.62,.26],.08,.065);
    ell(C.skinLight,[.32,1.61,.29],[.08,.08,.08]);
    for(const side of [-1,1])curve(C.edge,[[.32,1.61,.29],[side*.25,1.37,.47],[side*.26,1.15,.66]],.018);
    const sa=[-.80,2.17,.03],sb=[.52,2.65,.03];
    bar(C.wood,sa,sb,.031,.027);
    bar(C.gold,[.39,2.603,.03],[.52,2.65,.03],.043,.043,true);
    plate(C.steel,[[.48,2.62,.015],[.75,2.84,.015],[.60,2.63,.015],[.52,2.60,.015]],.043,true);
  }else if(type==='artillery'){
    // Four fully spoked wheels; timber chassis, cross-braced A-frame and winch.
    for(const side of [-1,1])for(const z of [-.66,.66]){
      const x=side*.61;
      ring(C.wood,[x,.35,z],.29,.052,[0,Math.PI/2,0]);
      ring(C.steel,[x,.35,z],.338,.022,[0,Math.PI/2,0],true);
      bar(C.wood,[x-side*.07,.35,z],[x+side*.06,.35,z],.085,.085);
      for(let i=0;i<8;i++){
        const a=i/8*Math.PI*2;
        beam(C.wood,[x,.35,z],[x,.35+Math.sin(a)*.29,z+Math.cos(a)*.29],.042);
        ell(C.gold,[x+side*.043,.35+Math.sin(a)*.29,z+Math.cos(a)*.29],[.016,.021,.021],[0,0,0],true);
      }
      ell(C.gold,[x+side*.078,.35,z],[.025,.075,.075],[0,0,0],true);
    }
    for(const z of [-.66,.66])bar(C.dark,[-.70,.35,z],[.70,.35,z],.049,.049,true);
    for(const side of [-1,1]){
      box(C.wood,[side*.40,.48,0],[.17,.19,1.88]);
      for(const z of [-.77,.77])box(C.gold,[side*.40,.485,z],[.184,.20,.11],[0,0,0],true);
      for(const z of [-.64,.64]){
        beam(C.wood,[side*.40,.54,z],[side*.40,1.27,0],.17);
        for(let i=0;i<3;i++)curve(C.grain,[[side*.49,.57+i*.025,z],[side*.49,1.14+i*.025,z*.12]],.007);
        ell(C.gold,[side*.50,.61,z*.92],[.018,.028,.028],[0,0,0],true);
      }
      box(C.gold,[side*.40,1.28,0],[.19,.16,.22],[0,0,0],true);
      ell(C.gold,[side*.515,1.28,0],[.035,.10,.10],[0,0,0],true);
    }
    for(const z of [-.80,0,.80])box(C.wood,[0,.48,z],[.92,.17,.14]);
    beam(C.wood,[-.40,.56,-.56],[.40,.56,.58],.075);
    bar(C.wood,[-.52,1.27,0],[.52,1.27,0],.085,.085);
    // Raised throwing arm points rearward with a leather sling and loaded stone.
    const armA=[0,.74,.66],armB=[0,1.84,-.83];
    beam(C.wood,armA,armB,.16,.20);
    for(const x of [-.065,.045])curve(C.grain,[[x,.80,.65],[x,1.28,.02],[x,1.84,-.82]],.009);
    for(const t of [.22,.64]){
      const p=armA.map((v,i)=>v+(armB[i]-v)*t);
      for(let j=0;j<4;j++)ring(C.rope,[p[0],p[1]+j*.018,p[2]-j*.025],.118,.015,[.635,0,0]);
    }
    ell(C.leather,[0,1.89,-.88],[.25,.13,.27]);
    ring(C.edge,[0,1.97,-.88],.235,.026,[Math.PI/2,0,0]);
    add(new THREE.DodecahedronGeometry(.21,1),C.stone,[0,2.04,-.89],[1,.85,1]);
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2;
      bar(C.rope,[Math.cos(a)*.235,1.90,-.88+Math.sin(a)*.235],[Math.cos(a)*.235,1.95,-.88+Math.sin(a)*.235],.009);
    }
    bar(C.wood,[-.48,.77,.68],[.48,.77,.68],.10,.10);
    for(let i=0;i<14;i++)ring(C.rope,[-.22+i*.034,.77,.68],.116,.016,[0,Math.PI/2,0]);
    for(const side of [-1,1]){
      ring(C.gold,[side*.30,.77,.68],.15,.023,[0,Math.PI/2,0],true);
      curve(C.rope,[[side*.19,.84,.68],[side*.19,1.06,.27],[side*.07,1.31,-.07]],.018);
    }
    bar(C.steel,[.49,.77,.68],[.59,.77,.68],.045,.045,true);
    bar(C.wood,[.59,.77,.68],[.59,1.03,.68],.043,.043);
    bar(C.wood,[.59,1.03,.68],[.77,1.03,.68],.049,.049);
    for(const side of [-1,1])for(let i=0;i<4;i++)curve(C.grain,[[side*.487,.43+i*.035,-.70],[side*.487,.44+i*.035,.70]],.006);
  }else throw new Error('Unbekannte Fantasyfigur.');
  const root=new THREE.Group();root.name=type==='cavalry'?'Wolfsreiter · modellierte Miniatur':'Katapult · modellierte Miniatur';
  root.userData={kind:type,value:type==='cavalry'?5:10,volumetric:true};
  for(const [kind,parts] of Object.entries(buckets)){
    const geometry=new THREE.BufferGeometry();
    for(const key of ['position','normal','color']){
      const values=new Float32Array(parts.reduce((n,g)=>n+g.attributes[key].array.length,0));let offset=0;
      for(const g of parts){values.set(g.attributes[key].array,offset);offset+=g.attributes[key].array.length;}
      geometry.setAttribute(key,new THREE.BufferAttribute(values,3));
    }
    for(const g of parts)g.dispose();geometry.computeBoundingSphere();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:kind==='metal'?.64:.91,metalness:kind==='metal'?.52:0});
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}

export function createFantasyModel(THREE,type){
  if(!templates.has(type))templates.set(type,build(THREE,type));
  return templates.get(type).clone(true);
}
