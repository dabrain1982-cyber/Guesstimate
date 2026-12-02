import {createMiniatureFactory} from './army-miniatures.js';
import {armyDescription} from './army-composition.js';

export function bootReview(THREE){
const canvas=document.querySelector('#stage'),scene=new THREE.Scene();
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const camera=new THREE.PerspectiveCamera(36,1,.01,20);camera.position.set(.72,.67,1.22);camera.lookAt(0,.26,0);
const floor=new THREE.Mesh(new THREE.CircleGeometry(1.4,64),new THREE.ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.receiveShadow=true;scene.add(floor);
scene.add(new THREE.HemisphereLight('#d9e3eb','#322b22',1.5));
const key=new THREE.DirectionalLight('#fff0d4',3.5);key.position.set(-2,4,3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:10});key.shadow.normalBias=.003;key.shadow.bias=-.0001;scene.add(key);
const fill=new THREE.DirectionalLight('#b7c9e2',.85);fill.position.set(2,2,-2);scene.add(fill);
function render(){renderer.render(scene,camera);}
const factories={klassisch:createMiniatureFactory(THREE,render,{style:'klassisch'}),fantasy:createMiniatureFactory(THREE,render)};
let style=new URLSearchParams(location.search).get('set')==='fantasy'?'fantasy':'klassisch';
document.querySelector('#figure-style').value=style;
let army=factories[style](1,'#b94435');scene.add(army.root);
document.querySelector('#description').textContent=armyDescription(1,style);
function resize(){const {width,height}=canvas.getBoundingClientRect();renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();render();}
new ResizeObserver(resize).observe(canvas);
document.querySelector('#strength').addEventListener('change',event=>{const n=Number(event.target.value);army.setCount(n);document.querySelector('#description').textContent=armyDescription(n,style);render();});
document.querySelector('#front').addEventListener('click',()=>{army.root.rotation.y=.55;render();});
document.querySelector('#back').addEventListener('click',()=>{army.root.rotation.y=Math.PI+.55;render();});
const colors=['#b94435','#3c75b6','#d6ae46','#4d8053'];let color=0;
 document.querySelector('#figure-style').addEventListener('change',event=>{
   const angle=army.root.rotation.y;army.dispose();style=event.target.value;
   const n=Number(document.querySelector('#strength').value);army=factories[style](n,colors[color%colors.length]);
   army.root.rotation.y=angle;scene.add(army.root);document.querySelector('#description').textContent=armyDescription(n,style);render();
 });
document.querySelector('#color').addEventListener('click',()=>{army.setColor(colors[++color%colors.length]);render();});
let start=null;
canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,angle:army.root.rotation.y};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!start)return;army.root.rotation.y=start.angle+(e.clientX-start.x)*.012;render();});
canvas.addEventListener('pointerup',()=>start=null);canvas.addEventListener('pointercancel',()=>start=null);
window.addEventListener('error',e=>document.querySelector('#error').textContent=e.message);
document.body.dataset.ready='true';resize();
}
