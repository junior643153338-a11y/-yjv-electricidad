const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function webglSupport(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}}
if(reducedMotion||!webglSupport())document.body.classList.add('no-webgl');
async function bootScenes(){
if(document.body.classList.contains('no-webgl'))return;
const THREE=await import('three');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function webglAvailable(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}}
  if(reduced||!webglAvailable()) document.body.classList.add('no-webgl');

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>t*t*(3-2*t);
  function noiseBump(){
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
    const img=ctx.createImageData(128,128);
    for(let i=0;i<img.data.length;i+=4){const v=112+Math.random()*48;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255}
    ctx.putImageData(img,0,0);ctx.globalAlpha=.22;for(let i=0;i<90;i++){ctx.fillStyle=Math.random()>.5?'#6f6f6f':'#c8c8c8';ctx.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*5,1+Math.random()*3)}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2.5,2.5);return t;
  }
  function surfaceTexture(base,accents,streaky=false){
    const c=document.createElement('canvas');c.width=c.height=192;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,192,192);
    for(let i=0;i<190;i++){ctx.fillStyle=accents[Math.floor(Math.random()*accents.length)];ctx.globalAlpha=.08+Math.random()*.2;
      if(streaky){ctx.save();ctx.translate(Math.random()*192,Math.random()*192);ctx.rotate((Math.random()-.5)*.9);ctx.fillRect(0,0,18+Math.random()*90,1+Math.random()*3);ctx.restore()}
      else ctx.fillRect(Math.random()*192,Math.random()*192,1+Math.random()*7,1+Math.random()*5);
    }
    ctx.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  const hideTexture=surfaceTexture('#5a2d1f',['#2b140e','#7a442d','#3c1d14']);
  const meatTexture=surfaceTexture('#961528',['#c73a43','#5f0714','#e2b9aa','#f0ded2'],true);
  const grassTexture=surfaceTexture('#3f4f27',['#536733','#2c3b1e','#6a6038']);
  const concreteTexture=surfaceTexture('#5d6062',['#45484b','#707375','#393d41']);
  const microBump=noiseBump();
  const concreteFloor=material(0xffffff,.86);concreteFloor.map=concreteTexture;concreteFloor.bumpScale=.032;
  const concreteWall=material(0xffffff,.82);concreteWall.map=concreteTexture;concreteWall.bumpScale=.022;
  const cardboardTexture=surfaceTexture('#8f6b42',['#6f4f30','#aa8255','#5d4129']);
  const cardboardMat=material(0xffffff,.88);cardboardMat.map=cardboardTexture;cardboardMat.bumpScale=.02;
  function material(color,rough=.7,metal=0,extra={}){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,bumpMap:microBump,bumpScale:rough>.75?.018:.008,...extra})}
  function materialOf(color,rough,metal=0){return color&&color.isMaterial?color:material(color,rough,metal)}
  function box(w,h,d,color,x=0,y=0,z=0,rough=.72){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),materialOf(color,rough));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
  function cyl(r,h,color,x=0,y=0,z=0,seg=18){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),materialOf(color));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
  function sphere(r,color,x=0,y=0,z=0,scale=[1,1,1],rough=.65){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),materialOf(color,rough));m.position.set(x,y,z);m.scale.set(...scale);m.castShadow=true;return m}
  function cone(r,h,color,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,10),materialOf(color,.9));m.position.set(x,y,z);m.castShadow=true;return m}
  function setGroupOpacity(group,opacity){group.traverse(o=>{if(o.material){o.material.opacity=opacity;o.visible=opacity>.018}})}
  function addLights(group,warm=false,blue=false){
    group.add(new THREE.HemisphereLight(blue?0x8fcfff:0xffe2bd,0x111111,blue?.82:.68));
    const key=new THREE.DirectionalLight(blue?0x9edcff:warm?0xffb36c:0xfff1d0,2.45);key.position.set(5,8,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;key.shadow.camera.near=1;key.shadow.camera.far=28;group.add(key);
    const spot=new THREE.SpotLight(blue?0x9fdcff:warm?0xffc28a:0xfff4dd,blue?3.8:2.7,18,Math.PI/4,.55,1.2);spot.position.set(-2,7,3);spot.target.position.set(0,.6,0);spot.castShadow=true;spot.shadow.mapSize.set(768,768);group.add(spot,spot.target);
    const red=new THREE.PointLight(0xd20f31,warm?1.6:.75,13);red.position.set(-3,3,2);group.add(red);
  }
  function cattle(x,z,s=1){
    const g=new THREE.Group();
    const tone=[0x4b2418,0x5a2d1f,0x3f2017,0x6a3826,0x2f1a13][Math.floor(Math.random()*5)];
    const hide=material(tone,.9);hide.map=hideTexture;hide.color.set(0x8b7465);hide.bumpScale=.026;
    const body=sphere(.52,hide,0,.76,0,[1.52,.74,.62],.92);g.add(body);
    const shoulder=sphere(.34,hide,.38,.82,0,[1,.92,.9],.92);g.add(shoulder);
    const neck=sphere(.25,hide,.66,.86,0,[.9,1,.78],.9);neck.rotation.z=-.35;g.add(neck);
    const head=sphere(.27,hide,.9,.91,0,[1.02,.9,.82],.9);g.add(head);
    const muzzle=sphere(.13,0x21100c,1.15,.84,0,[1,.62,.72],.95);g.add(muzzle);
    for(const side of[-1,1]){const ear=sphere(.08,hide,.82,.98,side*.19,[1.25,.45,.75],.9);ear.rotation.x=side*.5;g.add(ear)}
    for(const dx of[-.42,.42])for(const dz of[-.18,.18]){
      const upper=cyl(.068,.38,hide,dx,.48,dz,10);g.add(upper);
      const lower=cyl(.046,.34,0x2f1711,dx,.17,dz,9);g.add(lower);
      const hoof=cyl(.048,.055,0x111,dx,.025,dz,9);g.add(hoof);
    }
    for(const side of[-1,1])g.add(sphere(.025,0x070504,1.08,.98,side*.095,[1,.8,.7],.7));
    const tail=cyl(.018,.55,0x2f1711,-.72,.66,0,7);tail.rotation.z=.38;g.add(tail);
    g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=(Math.random()-.5)*.9;return g;
  }
  function tree(x,z,s=1){
    const g=new THREE.Group();
    const trunk=cyl(.085*s,1.18*s,0x342116,0,.55*s,0,9);trunk.rotation.z=(Math.random()-.5)*.12;g.add(trunk);
    for(let i=0;i<5;i++){const leaf=sphere(.48*s,i%2?0x284823:0x1f391c,(Math.random()-.5)*.42*s,1.35*s+(Math.random()-.5)*.28*s,(Math.random()-.5)*.42*s,[1.25,.68,1.05],.95);g.add(leaf)}
    g.position.set(x,0,z);return g;
  }


  const textureLoader=new THREE.TextureLoader();
  function edgeFadeTexture(){
    const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,256,256);
    ctx.globalCompositeOperation='destination-in';
    let grad=ctx.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#000000');grad.addColorStop(.16,'#ffffff');grad.addColorStop(.78,'#ffffff');grad.addColorStop(1,'#000000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
    grad=ctx.createLinearGradient(0,0,256,0);grad.addColorStop(0,'#000000');grad.addColorStop(.045,'#ffffff');grad.addColorStop(.955,'#ffffff');grad.addColorStop(1,'#000000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
    return new THREE.CanvasTexture(c);
  }
  const edgeFade=edgeFadeTexture();
  function photoBackdrop(file,w,h,x,y,z,dim=.72){
    const tex=textureLoader.load('/-yjv-electricidad/frigochaco-v2/assets/'+file,texure=>{const aspect=texure.image.width/texure.image.height,target=w/h;if(target>aspect){const ry=aspect/target;texure.repeat.y=ry;texure.offset.y=(1-ry)/2}else{const rx=target/aspect;texure.repeat.x=rx;texure.offset.x=(1-rx)/2}texure.needsUpdate=true});
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,color:new THREE.Color(dim,dim,dim),fog:true,transparent:true,alphaMap:edgeFade,depthWrite:false}));
    mesh.position.set(x,y,z);mesh.receiveShadow=true;return mesh;
  }
  function photoPanel(file,w,h,x,y,z,dim=1){
    const tex=textureLoader.load('/-yjv-electricidad/frigochaco-v2/assets/'+file);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,color:new THREE.Color(dim,dim,dim),roughness:.68,metalness:.02}));
    mesh.position.set(x,y,z);mesh.receiveShadow=true;return mesh;
  }
  function industrialRoom(g,color=0x23262b,lightColor=0xcfe8ff){
    g.add(box(16,4.4,.22,concreteWall,0,2.1,-5.85,.72));
    g.add(box(.22,4.4,12,concreteWall,-8,2.1,0,.72));
    g.add(box(.22,4.4,12,concreteWall,8,2.1,0,.72));
    for(const x of[-6,-2,2,6])g.add(box(.11,4.2,.11,0x8a9297,x,2.1,-5.65,.38));
    for(const z of[-4,-1.5,1,3.5])g.add(box(16,.14,.14,0x4a4f53,0,3.82,z,.42));
    for(const x of[-6,-3,0,3,6])g.add(box(.018,.012,12,0x191b1d,x,.012,0,.95));
    for(const z of[-4,-2,0,2,4])g.add(box(16,.012,.018,0x191b1d,0,.013,z,.95));
    for(let i=0;i<4;i++){const lamp=box(1.35,.045,.22,lightColor,-4.5+i*3,3.95,-1.2,.18);lamp.material.emissive=new THREE.Color(lightColor);lamp.material.emissiveIntensity=1.6;g.add(lamp)}
  }
  function createField(){
    const g=new THREE.Group();addLights(g);
    g.add(photoBackdrop('hero-chaco.webp',22,9.2,0,3.65,-7,.78));
    const ground=box(18,.18,14,0xffffff,0,-.1,0,.98);ground.material.map=grassTexture;g.add(ground);
    for(let i=0;i<210;i++){const x=(Math.random()-.5)*15,z=(Math.random()-.5)*10;const blade=cone(.007+Math.random()*.009,.1+Math.random()*.3,Math.random()>.45?0x596b32:0x364a25,x,.06,z);blade.rotation.z=(Math.random()-.5)*.24;blade.rotation.x=(Math.random()-.5)*.18;g.add(blade)}
    [[-7,-4,1.2],[6,-3,1],[5,3,.8],[-6,3,.9]].forEach(a=>g.add(tree(...a)));
    const sun=sphere(.62,0xff5f36,-5.8,4.8,-8.5,[1,1,.22]);sun.material.emissive=new THREE.Color(0x9e1624);sun.material.emissiveIntensity=.75;g.add(sun);
    return {group:g,camera:[[0,3.2,9],[0,.15,0]],animated:o=>{g.children.forEach((c,i)=>{if(c.type==='Group')c.rotation.y+=Math.sin(o.time+i)*.0007})}};
  }
  function createPlant(){
    const g=new THREE.Group();addLights(g);
    g.add(photoBackdrop('complejo-aereo.webp',22,9.2,0,3.65,-7,.78));
    g.add(box(18,.18,14,0x2a2c2f,0,-.1,0,.9));
    g.add(box(8,3,4,0xb8bab6,-1,1.5,-1,.55));g.add(photoPanel('planta-fachada.webp',7.75,2.72,-1,1.46,1.035,.95));
    g.add(box(8.4,.35,4.4,0xb9c0c2,-1,3.15,-1,.38));
    g.add(box(8.55,.16,4.55,0xd20f31,-1,3.38,-1,.42));
    g.add(box(6.4,.52,.05,0x263e4e,-1,1.88,1.03,.28));
    for(let i=0;i<9;i++)g.add(box(.035,2.65,.06,0x878d8f,-4.7+i*.93,1.48,1.04,.5));
    g.add(box(1.25,1.65,.08,0x30343a,-3.1,.83,1.06,.5));
    g.add(box(2.5,2.1,3.5,0x9ba0a0,4.4,1.05,-.8,.55));
    for(let i=0;i<3;i++)g.add(cyl(.62,3.7,0xc8cecf,-5+i*1.55,1.85,-1.2,24));
    g.add(box(2.3,1.25,1.4,0xffffff,3.6,.7,2.7,.65));g.add(box(.9,.65,1.45,0x1b1d22,4.35,.7,2.7,.65));
    for(let i=0;i<8;i++)g.add(box(.06,.9,5.5,0x82898d,-7+i*1.7,.45,2.1,.6));
    return {group:g,camera:[[7,4.1,8],[-.5,1.2,0]],animated:o=>{}};
  }
  function createProduction(){
    const g=new THREE.Group();addLights(g,true);
    g.add(box(16,.18,12,concreteFloor,0,-.1,0,.9));industrialRoom(g,0x25272b,0xffe3bd);g.add(photoBackdrop('produccion-faena.webp',15.8,6.2,0,2.75,-5.68,.66));
    g.add(box(10,.22,1.2,0x363a40,0,.55,0,.5));
    for(let i=0;i<8;i++)g.add(cyl(.13,.28,0x7d858c,-4.4+i*1.25,.45,0,16).rotateX(Math.PI/2));
    g.add(box(9,.13,.13,0xbec6c9,0,3.55,-1.5,.35));
    for(let i=0;i<5;i++)g.add(cyl(.025,.8,0xdde4e7,-3.5+i*1.75,3.15,-1.5,8));
    for(let i=0;i<3;i++){g.add(box(1.1,1.05,.8,0x596169,-4.8+i*4.8,.55,2.7,.48));g.add(box(.72,.42,.04,0x263e4e,-4.8+i*4.8,.82,3.11,.25))}
    const arm=new THREE.Group();arm.add(cyl(.18,1.8,0xd8dde0,0,0,0,14));arm.children[0].rotation.z=.65;arm.add(box(.25,1.4,.25,0x8d969d,.85,.55,0,.4));arm.position.set(3.8,1.2,1.8);g.add(arm);g.userData.arm=arm;
    return {group:g,camera:[[5.1,2.5,5.6],[0,1.45,-.65]],animated:o=>{if(g.userData.arm)g.userData.arm.rotation.y=Math.sin(o.time*1.4)*.32}};
  }
  function createCold(){
    const g=new THREE.Group();addLights(g,false,true);
    g.add(box(16,.18,12,concreteFloor,0,-.1,0,.88));industrialRoom(g,0x1b2834,0xa9ddff);g.add(photoBackdrop('refrigeracion-industrial.webp',15.8,6.2,0,2.75,-5.68,.62));
    for(const x of[-4.5,4.5])for(let z=-3;z<=3;z+=2){g.add(box(.12,3.6,.12,0x8a9dad,x,1.8,z,.35));g.add(box(3,.1,.12,0x8a9dad,x,1.2,z,.35));g.add(box(3,.1,.12,0x8a9dad,x,2.45,z,.35))}
    const pts=[];for(let i=0;i<160;i++)pts.push((Math.random()-.5)*10,Math.random()*4,(Math.random()-.5)*8);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    const mist=new THREE.Points(geo,new THREE.PointsMaterial({color:0xa9ddff,size:.045,transparent:true,opacity:.55}));g.add(mist);g.userData.mist=mist;
    return {group:g,camera:[[4.8,2.7,6.8],[0,1.5,0]],animated:o=>{if(g.userData.mist)g.userData.mist.rotation.y=o.time*.08}};
  }
  function createPacking(){
    const g=new THREE.Group();addLights(g,true);
    g.add(box(16,.18,12,concreteFloor,0,-.1,0,.9));industrialRoom(g,0x282520,0xffe0b0);g.add(photoBackdrop('desosado.webp',15.8,6.2,0,2.75,-5.68,.64));
    g.add(box(11,.28,1.5,0x30343a,0,.55,0,.5));
    for(let i=0;i<7;i++){const bx=-4.3+i*1.45;g.add(box(.85,.52,.7,cardboardMat,bx,1.05,0,.82));g.add(box(.9,.06,.74,0x8f1024,bx,1.35,0,.6));g.add(box(.38,.2,.02,0xf1e5ce,bx,1.08,.37,.7))}
    for(let i=0;i<4;i++)g.add(box(.92,.12,.55,0x9b1229,-3.6+i*1.8,.82,-1.1,.72));
    const robot=new THREE.Group();robot.add(cyl(.28,.6,0x333941,0,.3,0,18));robot.add(box(.28,2,.28,0xd7dcdf,0,1.35,0,.42));robot.add(box(1.4,.24,.24,0xb6bec4,.55,2.3,0,.42));robot.add(box(.18,.8,.18,0xd20f31,1.25,1.9,0,.42));robot.position.set(3.7,0,2.2);g.add(robot);g.userData.robot=robot;
    return {group:g,camera:[[5.2,3.1,6.4],[0,1.2,0]],animated:o=>{if(g.userData.robot)g.userData.robot.rotation.y=Math.sin(o.time)*.38}};
  }
  function createExport(){
    const g=new THREE.Group();addLights(g);
    g.add(photoBackdrop('port-containers.webp',32,13,-1.5,4.8,-6.4,.82));
    g.add(box(18,.18,14,0x182632,0,-.1,0,.82));
    const water=box(18,.08,5.2,0x15344a,0,.02,3.9,.28);water.material.metalness=.32;water.material.roughness=.22;g.add(water);
    const colors=[0x9f1628,0x24577e,0x9c6724,0x294f3c];
    for(let r=0;r<2;r++)for(let i=0;i<4;i++){const cx=-3.6+i*1.85,cy=.38+r*.76,cz=1.15+(r%2)*.18;const c=box(1.7,.72,.82,colors[(i+r)%4],cx,cy,cz,.68);g.add(c);for(let k=0;k<5;k++)g.add(box(.035,.68,.84,colors[(i+r)%4],cx-.68+k*.34,cy,cz+.01,.78))}
    const mini=sphere(.75,0xffffff,4.3,3.3,-1.7);const miniTex=textureLoader.load('/-yjv-electricidad/frigochaco-v2/assets/earth-blue-marble.webp');miniTex.colorSpace=THREE.SRGBColorSpace;mini.material.map=miniTex;mini.material.emissive=new THREE.Color(0x07294a);mini.material.emissiveIntensity=.16;g.add(mini);g.userData.mini=mini;
    return {group:g,camera:[[6.6,4.1,8.4],[0,1.1,.4]],animated:o=>{if(g.userData.mini)g.userData.mini.rotation.y=o.time*.35}};
  }

  function initJourney(){
    const canvas=document.getElementById('journeyCanvas');
    if(!canvas||reduced||!webglAvailable())return;
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.25:1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x07080a,.042);
    const camera=new THREE.PerspectiveCamera(46,1,.1,100);
    const defs=[createField(),createPlant(),createProduction(),createCold(),createPacking(),createExport()];
    const spacing=36;
    defs.forEach((d,i)=>{d.group.position.z=-i*spacing;scene.add(d.group);setGroupOpacity(d.group,1)});
    const label=document.getElementById('sceneLabel');
    const holder=document.querySelector('.journey');
    let active=true,progress=0;
    function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?62:46;camera.updateProjectionMatrix()}
    addEventListener('resize',resize,{passive:true});resize();
    new IntersectionObserver(e=>active=e[0].isIntersecting,{threshold:.02}).observe(canvas);
    const stepEls=[...document.querySelectorAll('.journey-step')];
    function updateProgress(){
      const mid=scrollY+innerHeight*.52;
      const centers=stepEls.map(el=>el.getBoundingClientRect().top+scrollY+el.offsetHeight/2);
      if(!centers.length)return;
      if(mid<=centers[0])progress=0;
      else if(mid>=centers[centers.length-1])progress=defs.length-1;
      else{
        let idx=centers.findIndex(c=>mid<c);
        idx=Math.max(1,idx);
        const a=centers[idx-1],b=centers[idx];
        progress=idx-1+clamp((mid-a)/Math.max(1,b-a),0,1);
      }
      if(label)label.textContent=String(Math.round(progress)+1).padStart(2,'0')+' / 06';
    }
    addEventListener('scroll',updateProgress,{passive:true});updateProgress();
    function frame(ms){
      requestAnimationFrame(frame);
      if(!active)return;
      const time=ms/1000;
      const i=clamp(Math.floor(progress),0,defs.length-2),f=smooth(progress-i);
      const a=defs[i],b=defs[Math.min(i+1,defs.length-1)];
      const pa=a.camera[0],pb=b.camera[0],ta=a.camera[1],tb=b.camera[1];
      const za=-i*spacing,zb=-Math.min(i+1,defs.length-1)*spacing;
      const zc=za+(zb-za)*f;
      camera.position.set(pa[0]+(pb[0]-pa[0])*f,pa[1]+(pb[1]-pa[1])*f,pa[2]+za+((pb[2]+zb)-(pa[2]+za))*f);
      const target=new THREE.Vector3(ta[0]+(tb[0]-ta[0])*f,ta[1]+(tb[1]-ta[1])*f,ta[2]+za+((tb[2]+zb)-(ta[2]+za))*f);
      camera.lookAt(target);
      defs.forEach(d=>d.animated({time}));
      renderer.render(scene,camera);
    }
    requestAnimationFrame(frame);
  }

  const MARKET_DATA=[
   {lat:-33,lon:-70,kind:'trade',name:{es:'Chile',en:'Chile',pt:'Chile'},evidence:{es:'Socio estratégico Frigosorno y marca Corral del Chaco; fuente corporativa indica aproximadamente 1.200 toneladas mensuales a Chile en 2024.',en:'Strategic partner Frigosorno and Corral del Chaco; corporate source indicates approximately 1,200 tonnes per month to Chile in 2024.',pt:'Parceiro estratégico Frigosorno e marca Corral del Chaco; fonte corporativa indica aproximadamente 1.200 toneladas mensais ao Chile em 2024.'},url:'https://blogspanish.fernheim.com/2024/05/carne-paraguaya-un-evento-culinario-en.html'},
   {lat:46.8,lon:8.2,kind:'trade',name:{es:'Suiza',en:'Switzerland',pt:'Suíça'},evidence:{es:'GVFI aparece como compradora durante 15 años; la empresa publicó unas 300 toneladas anuales hacia Suiza.',en:'GVFI is identified as a buyer for 15 years; the company published approximately 300 tonnes per year to Switzerland.',pt:'A GVFI aparece como compradora há 15 anos; a empresa publicou cerca de 300 toneladas anuais para a Suíça.'},url:'https://www.frigochaco.com.py/es/news/2024-2-delegation-of-swiss-clients-visits-the-cooperative-fernheim/'},
   {lat:38,lon:-97,kind:'trade',name:{es:'Estados Unidos',en:'United States',pt:'Estados Unidos'},evidence:{es:'La empresa publicó su primer embarque de carne paraguaya hacia Estados Unidos.',en:'The company published its first shipment of Paraguayan beef to the United States.',pt:'A empresa publicou seu primeiro embarque de carne paraguaia para os Estados Unidos.'},url:'https://www.frigochaco.com.py/es/news/2024-1-first-shipment-from-frigochaco-to-the-united-states/'},
   {lat:31,lon:34.8,kind:'trade',name:{es:'Israel',en:'Israel',pt:'Israel'},evidence:{es:'ABC Color informó en 2019 un embarque de 17 toneladas de carne kosher enfriada de Frigochaco hacia Israel.',en:'ABC Color reported in 2019 a shipment of 17 tonnes of chilled kosher beef from Frigochaco to Israel.',pt:'A ABC Color informou em 2019 um embarque de 17 toneladas de carne kosher resfriada da Frigochaco para Israel.'},url:'https://www.abc.com.py/edicion-impresa/economia/auditan-frigorificos-para-exportar-carne-a-israel-1795281.html'},
   {lat:51,lon:10,kind:'access',name:{es:'Alemania',en:'Germany',pt:'Alemanha'},evidence:{es:'Alemania figura entre los mercados habilitados publicados en la web corporativa; Frigochaco participó en Anuga 2023.',en:'Germany appears among enabled markets published on the corporate website; Frigochaco participated in Anuga 2023.',pt:'A Alemanha figura entre os mercados habilitados publicados no site corporativo; a Frigochaco participou da Anuga 2023.'},url:'https://www.frigochaco.com.py/es/'},
   {lat:23.7,lon:121,kind:'access',name:{es:'Taiwán',en:'Taiwan',pt:'Taiwan'},evidence:{es:'Taiwán figura en la lista de mercados habilitados de la versión inglesa de la web corporativa.',en:'Taiwan appears in the enabled markets list on the English version of the corporate website.',pt:'Taiwan figura na lista de mercados habilitados da versão inglesa do site corporativo.'},url:'https://www.frigochaco.com.py/en/'},
   {lat:14,lon:108,kind:'access',name:{es:'Vietnam',en:'Vietnam',pt:'Vietnã'},evidence:{es:'Vietnam figura en la lista de mercados habilitados de la versión inglesa de la web corporativa.',en:'Vietnam appears in the enabled markets list on the English version of the corporate website.',pt:'Vietnã figura na lista de mercados habilitados da versão inglesa do site corporativo.'},url:'https://www.frigochaco.com.py/en/'},
   {lat:34,lon:9,kind:'access',name:{es:'Túnez',en:'Tunisia',pt:'Tunísia'},evidence:{es:'Túnez figura en la lista de mercados habilitados de la versión española de la web corporativa.',en:'Tunisia appears in the enabled markets list on the Spanish version of the corporate website.',pt:'Tunísia figura na lista de mercados habilitados da versão espanhola do site corporativo.'},url:'https://www.frigochaco.com.py/es/'},
   {lat:39,lon:35,kind:'access',name:{es:'Turquía',en:'Türkiye',pt:'Turquia'},evidence:{es:'Medios del Estado informaron en 2026 la habilitación de Frigochaco Nº 10 para exportar carne bovina a Turquía.',en:'State media reported in 2026 that Frigochaco No. 10 was enabled to export bovine meat to Türkiye.',pt:'A mídia estatal informou em 2026 a habilitação da Frigochaco Nº 10 para exportar carne bovina à Turquia.'},url:'https://mediosdelestado.gov.py/ip/2026/09/10/turquia-habilita-a-ocho-frigorificos-paraguayos-para-la-exportacion-de-la-carne-bovina/'},
   {lat:24,lon:45,kind:'access',name:{es:'Arabia Saudita',en:'Saudi Arabia',pt:'Arábia Saudita'},evidence:{es:'La SFDA incluyó a Frigochaco Nº 10 como establecimiento activo aprobado en su listado de 2024.',en:'The SFDA listed Frigochaco No. 10 as an active approved establishment in its 2024 list.',pt:'A SFDA incluiu o Frigochaco Nº 10 como estabelecimento ativo aprovado em sua lista de 2024.'},url:'https://www.sfda.gov.sa/sites/default/files/2024-11/Paraguay-bovine-meat.pdf'}
  ];
  function ll(lat,lon,r){const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta))}
  function arc(a,b,r){
    const va=ll(a[0],a[1],r),vb=ll(b[0],b[1],r);
    const mid=va.clone().add(vb).normalize().multiplyScalar(r*(1.25+va.distanceTo(vb)/r*.14));
    const curve=new THREE.QuadraticBezierCurve3(va,mid,vb);
    return new THREE.Mesh(new THREE.TubeGeometry(curve,42,.012,6,false),new THREE.MeshBasicMaterial({color:0xff3554,transparent:true,opacity:.72}));
  }
  function initGlobe(){
    const canvas=document.getElementById('globeCanvas');
    if(!canvas||reduced||!webglAvailable())return;
    const lang=(document.documentElement.lang||'es').slice(0,2);
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,0,6.25);
    scene.add(new THREE.AmbientLight(0xffffff,.62));const key=new THREE.DirectionalLight(0xffffff,1.7);key.position.set(4,2,5);scene.add(key);
    const world=new THREE.Group();scene.add(world);
    const tex=new THREE.TextureLoader().load('/-yjv-electricidad/frigochaco-v2/assets/earth-blue-marble.webp');tex.colorSpace=THREE.SRGBColorSpace;
    const earth=new THREE.Mesh(new THREE.SphereGeometry(2.15,72,48),new THREE.MeshStandardMaterial({map:tex,roughness:.78,metalness:.02}));world.add(earth);
    const clouds=new THREE.Mesh(new THREE.SphereGeometry(2.18,64,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.055}));world.add(clouds);
    const glow=new THREE.Mesh(new THREE.SphereGeometry(2.28,64,40),new THREE.MeshBasicMaterial({color:0x4185b8,transparent:true,opacity:.08,side:THREE.BackSide}));scene.add(glow);
    const markers=[];
    MARKET_DATA.forEach((m,i)=>{
      const mk=new THREE.Mesh(new THREE.SphereGeometry(m.kind==='trade'?.055:.042,16,10),new THREE.MeshBasicMaterial({color:m.kind==='trade'?0xff3554:0xd9c29b}));
      mk.position.copy(ll(m.lat,m.lon,2.22));mk.userData.index=i;world.add(mk);markers.push(mk);
      if(m.kind==='trade')world.add(arc([-25.3,-57.6],[m.lat,m.lon],2.2));
    });
    const panel=document.getElementById('marketPanel');
    const buttons=[...document.querySelectorAll('.market-item')];
    let selected=-1;
    function select(i){
      selected=i;const m=MARKET_DATA[i];
      buttons.forEach((b,j)=>b.classList.toggle('active',j===i));
      markers.forEach((mk,j)=>mk.scale.setScalar(j===i?2.1:1));
      if(panel)panel.innerHTML=`<b>${m.name[lang]||m.name.es}</b><p>${m.evidence[lang]||m.evidence.es}</p><a href="${m.url}" target="_blank" rel="noopener">Fuente / source</a>`;
    }
    buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
    const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let dragging=false,px=0,py=0,rotY=-.7,rotX=.08,velocity=.0024;
    canvas.addEventListener('pointerdown',e=>{dragging=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId)});
    canvas.addEventListener('pointermove',e=>{
      if(dragging){rotY+=(e.clientX-px)*.006;rotX=clamp(rotX+(e.clientY-py)*.003,-.7,.7);px=e.clientX;py=e.clientY;return}
      const r=canvas.getBoundingClientRect();ptr.x=(e.clientX-r.left)/r.width*2-1;ptr.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,camera);canvas.style.cursor=ray.intersectObjects(markers).length?'pointer':'grab';
    });
    canvas.addEventListener('pointerup',e=>{
      dragging=false;const r=canvas.getBoundingClientRect();ptr.x=(e.clientX-r.left)/r.width*2-1;ptr.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,camera);const hit=ray.intersectObjects(markers)[0];if(hit)select(hit.object.userData.index);
    });
    let visible=true;new IntersectionObserver(e=>visible=e[0].isIntersecting,{threshold:.05}).observe(canvas);
    function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',resize,{passive:true});resize();
    function animate(){requestAnimationFrame(animate);if(!visible)return;if(!dragging)rotY+=velocity;world.rotation.y=rotY;world.rotation.x=rotX;clouds.rotation.y+=.0008;markers.forEach((mk,i)=>{if(i!==selected)mk.scale.setScalar(1+Math.sin(Date.now()*.004+i)*.12)});renderer.render(scene,camera)}
    animate();
  }

  initJourney();
  initGlobe();
}
let scenesStarted=false;
function scheduleScenes(){
  if(scenesStarted||document.body.classList.contains('no-webgl'))return;
  scenesStarted=true;
  const run=()=>bootScenes().catch(err=>{console.error('3D scene failed',err&&(err.stack||err.message||String(err)));document.body.classList.add('no-webgl')});
  if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:1600});else setTimeout(run,250);
}
const journeyTrigger=document.querySelector('.journey');
if(journeyTrigger&&'IntersectionObserver' in window){
  const bootObserver=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting){scheduleScenes();bootObserver.disconnect()}
  },{rootMargin:'900px 0px'});
  bootObserver.observe(journeyTrigger);
}
setTimeout(scheduleScenes,5000);
