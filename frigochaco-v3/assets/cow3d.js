import * as THREE from 'three';
import {GLTFLoader} from './loaders/GLTFLoader.js';
import {KTX2Loader} from './loaders/KTX2Loader.js';
import {MeshoptDecoder} from './libs/meshopt_decoder.module.js';

const canvas=document.getElementById('cowCanvas');
if(canvas){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const supported=(()=>{try{return !!(document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl'))}catch{return false}})();
 if(reduced||!supported)document.body.classList.add('no-webgl');
 let started=false;
 function boot(){
  if(started||document.body.classList.contains('no-webgl'))return;started=true;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,.1,80);camera.position.set(3.05,1.9,3.65);camera.lookAt(0,1.12,0);
  scene.add(new THREE.HemisphereLight(0xfff1dd,0x17120f,.9));
  const key=new THREE.DirectionalLight(0xffe2bd,2.4);key.position.set(4,6,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
  const rim=new THREE.DirectionalLight(0xdbe9ff,1.3);rim.position.set(-4,3,-4);scene.add(rim);
  const red=new THREE.PointLight(0xc8102e,1.2,8);red.position.set(-2.8,1.7,2.8);scene.add(red);
  const root=new THREE.Group();scene.add(root);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.42,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.34,depthWrite:false,depthTest:false}));shadow.rotation.x=-Math.PI/2;shadow.scale.y=.42;shadow.position.y=.012;scene.add(shadow);
  const regions={
   front:{pos:[0,1.48,.53],scale:[.48,.32,.48],color:0xc8102e},
   loin:{pos:[0,1.66,.08],scale:[.5,.25,.58],color:0xc8102e},
   rib:{pos:[0,1.43,.16],scale:[.48,.24,.52],color:0xc8102e},
   rear:{pos:[0,1.46,-.52],scale:[.5,.32,.48],color:0xc8102e}
  };
  const hitMaterial=cat=>new THREE.MeshBasicMaterial({color:regions[cat].color,transparent:true,opacity:0,depthWrite:false});
  const hits=[];
  Object.keys(regions).forEach(cat=>{
   [-1,1].forEach(side=>{
    const h=new THREE.Mesh(new THREE.SphereGeometry(.62,28,18),hitMaterial(cat));
    h.position.set(side*.31,regions[cat].pos[1],regions[cat].pos[2]);h.scale.set(.24,regions[cat].scale[1],regions[cat].scale[2]);h.userData.cat=cat;h.renderOrder=20;root.add(h);hits.push(h);
   });
  });
  let mixer=null,model=null,ready=false;
  const bovineShaders=[];
  function tintBovineMaterial(mat){
   if(!mat||mat.userData.bovineTinted)return;mat.userData.bovineTinted=true;
   mat.onBeforeCompile=shader=>{
    shader.uniforms.uBovineRegion={value:0};bovineShaders.push(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBovinePos;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBovinePos=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBovinePos;\nuniform float uBovineRegion;\nfloat bovineBand(float x,float a,float b,float f){return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}').replace('#include <color_fragment>','#include <color_fragment>\nfloat bovineMask=0.;vec3 bp=vBovinePos;\nif(uBovineRegion>.5&&uBovineRegion<1.5)bovineMask=bovineBand(bp.z,-.04,.2,.07)*smoothstep(.2,.36,bp.y)*(1.-smoothstep(.84,1.,bp.y));\nelse if(uBovineRegion>1.5&&uBovineRegion<2.5)bovineMask=bovineBand(bp.z,-.5,.02,.08)*smoothstep(.38,.52,bp.y)*(1.-smoothstep(.88,1.03,bp.y));\nelse if(uBovineRegion>2.5&&uBovineRegion<3.5)bovineMask=bovineBand(bp.z,-.3,.2,.08)*bovineBand(bp.y,.06,.58,.1);\nelse if(uBovineRegion>3.5)bovineMask=(1.-smoothstep(-.56,-.34,bp.z))*smoothstep(.2,.36,bp.y)*(1.-smoothstep(.9,1.04,bp.y));\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.015,.09),clamp(bovineMask,0.,1.)*.42);');
   };
   mat.customProgramCacheKey=()=>'bovine-region-v1';
  }
  const ktx2=new KTX2Loader().setTranscoderPath('/-yjv-electricidad/frigochaco-v3/assets/libs/basis/').detectSupport(renderer);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
  loader.load('/-yjv-electricidad/frigochaco-v3/assets/dairy-cow.glb',gltf=>{
   model=gltf.scene;
   const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const scale=1.72/(size.y||1);model.scale.setScalar(scale);
   model.position.set(-center.x*scale,-box.min.y*scale+.03,-center.z*scale);
   model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(tintBovineMaterial);o.material.roughness=.72;o.material.metalness=.02}}});
   root.add(model);window.cowDebug={size:size.toArray(),center:center.toArray(),min:box.min.toArray(),max:box.max.toArray()};ready=true;
   if(gltf.animations?.length){mixer=new THREE.AnimationMixer(model);const idle=gltf.animations.find(a=>/idle/i.test(a.name))||gltf.animations[0];mixer.clipAction(idle).play()}
  },undefined,err=>{console.error('Cow model failed',err);document.body.classList.add('no-webgl')});
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
  let selected='loin',dragging=false,px=0,rotY=-Math.PI/2,rotX=0,auto=true;
  window.cowControl={setRot(y){auto=false;rotY=y},hits,root,regions};
  function mark(){
   const ids={front:1,loin:2,rib:3,rear:4};
   bovineShaders.forEach(sh=>{if(sh.uniforms.uBovineRegion)sh.uniforms.uBovineRegion.value=ids[selected]||0});
  }
  function choose(cat){selected=cat;mark();if(window.selectCutFamily)window.selectCutFamily(cat,false)}
  mark();
  window.selectBovineRegion=choose;
  document.querySelectorAll('.region-btn').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.cat)));
  function point(e){const r=canvas.getBoundingClientRect();ptr.x=(e.clientX-r.left)/r.width*2-1;ptr.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,camera)}
  canvas.addEventListener('pointerdown',e=>{dragging=true;auto=false;px=e.clientX;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{
   if(dragging){rotY+=(e.clientX-px)*.008;px=e.clientX;return}
   point(e);canvas.style.cursor=ray.intersectObjects(hits).length?'pointer':'grab';
  });
  canvas.addEventListener('pointerup',e=>{dragging=false;point(e);const hit=ray.intersectObjects(hits)[0];if(hit)choose(hit.object.userData.cat)});
  canvas.addEventListener('pointerleave',()=>dragging=false);
  let visible=true;new IntersectionObserver(e=>visible=e[0].isIntersecting,{threshold:.04}).observe(canvas);
  function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;const fit=camera.aspect<.75?1.78:camera.aspect<1.05?1.45:1;camera.position.set(3.05*fit,1.9,3.65*fit);camera.lookAt(0,1.12,0);camera.updateProjectionMatrix()}
  addEventListener('resize',resize,{passive:true});resize();
  const clock=new THREE.Clock();
  function frame(){
   requestAnimationFrame(frame);if(!visible)return;
   const dt=clock.getDelta();if(mixer)mixer.update(dt);mark();
   if(auto)rotY+=dt*.22;root.rotation.y=rotY;root.rotation.x=rotX;
   root.position.y=ready?Math.sin(clock.elapsedTime*.9)*.018:0;
   renderer.render(scene,camera);
  }
  frame();
 }
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){boot();io.disconnect()}},{rootMargin:'700px 0px'});io.observe(canvas);
 }else boot();
}
