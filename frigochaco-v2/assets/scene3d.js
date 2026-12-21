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
  function material(color,rough=.7,metal=0,extra={}){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,transparent:true,...extra})}
  function box(w,h,d,color,x=0,y=0,z=0,rough=.72){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color,rough));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
  function cyl(r,h,color,x=0,y=0,z=0,seg=18){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),material(color));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
  function sphere(r,color,x=0,y=0,z=0,scale=[1,1,1],rough=.65){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),material(color,rough));m.position.set(x,y,z);m.scale.set(...scale);m.castShadow=true;return m}
  function cone(r,h,color,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,10),material(color,.9));m.position.set(x,y,z);m.castShadow=true;return m}
  function setGroupOpacity(group,opacity){group.traverse(o=>{if(o.material){o.material.opacity=opacity;o.visible=opacity>.018}})}
  function addLights(group,warm=false,blue=false){
    group.add(new THREE.HemisphereLight(blue?0x8fcfff:0xffe2bd,0x111111,blue?1.25:1.0));
    const key=new THREE.DirectionalLight(blue?0x9edcff:warm?0xffb36c:0xfff1d0,2.2);key.position.set(5,8,4);group.add(key);
    const red=new THREE.PointLight(0xd20f31,warm?2.4:1.2,13);red.position.set(-3,3,2);group.add(red);
  }
  function cattle(x,z,s=1){
    const g=new THREE.Group();
    const hide=material(0x5b2d1f,.86);
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.3,.62,.5),hide);body.position.y=.72;g.add(body);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.38,.38),hide);head.position.set(.78,.83,0);g.add(head);
    for(const dx of[-.42,.42])for(const dz of[-.17,.17]){const leg=cyl(.045,.64,0x3a1d15,dx,.34,dz,8);g.add(leg)}
    const hornL=cyl(.025,.32,0xe7d8bd,.98,1.03,.13,7);hornL.rotation.z=Math.PI/2.5;g.add(hornL);
    const hornR=hornL.clone();hornR.position.z=-.13;hornR.rotation.x=Math.PI;g.add(hornR);
    g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=(Math.random()-.5)*.9;return g;
  }
  function tree(x,z,s=1){const g=new THREE.Group();g.add(cyl(.09*s,1.2*s,0x3c2317,x,.55*s,z,8));g.add(cone(.72*s,1.45*s,0x24401e,x,1.5*s,z));return g}
  function createField(){
    const g=new THREE.Group();addLights(g);
    const ground=box(18,.18,14,0x283719,0,-.1,0,.96);g.add(ground);
    for(let i=0;i<48;i++){const x=(Math.random()-.5)*15,z=(Math.random()-.5)*10;g.add(cone(.035,.45+Math.random()*.55,0x50652b,x,.22,z))}
    [[-4,-1,.9],[-2.5,1.4,1.1],[.2,-.6,.95],[2.4,1.1,1.05],[4.1,-1.2,.85],[-.8,2.8,.9]].forEach(a=>g.add(cattle(...a)));
    [[-7,-4,1.2],[6,-3,1],[5,3,.8],[-6,3,.9]].forEach(a=>g.add(tree(...a)));
    const sun=sphere(.62,0xff5f36,-5.8,4.8,-8.5,[1,1,.22]);sun.material.emissive=new THREE.Color(0x9e1624);sun.material.emissiveIntensity=.75;g.add(sun);
    return {group:g,camera:[[0,3.2,9],[0,.15,0]],animated:o=>{g.children.forEach((c,i)=>{if(c.type==='Group')c.rotation.y+=Math.sin(o.time+i)*.0007})}};
  }
  function createPlant(){
    const g=new THREE.Group();addLights(g);
    g.add(box(18,.18,14,0x2a2c2f,0,-.1,0,.9));
    g.add(box(8,3,4,0xb8bab6,-1,1.5,-1,.55));
    g.add(box(8.4,.35,4.4,0xd20f31,-1,3.15,-1,.45));
    g.add(box(2.5,2.1,3.5,0x9ba0a0,4.4,1.05,-.8,.55));
    for(let i=0;i<3;i++)g.add(cyl(.62,3.7,0xc8cecf,-5+i*1.55,1.85,-1.2,24));
    g.add(box(2.3,1.25,1.4,0xffffff,3.6,.7,2.7,.65));g.add(box(.9,.65,1.45,0x1b1d22,4.35,.7,2.7,.65));
    for(let i=0;i<8;i++)g.add(box(.06,.9,5.5,0x82898d,-7+i*1.7,.45,2.1,.6));
    return {group:g,camera:[[7,4.1,8],[-.5,1.2,0]],animated:o=>{}};
  }
  function createProduction(){
    const g=new THREE.Group();addLights(g,true);
    g.add(box(16,.18,12,0x17181b,0,-.1,0,.9));
    g.add(box(10,.22,1.2,0x363a40,0,.55,0,.5));
    for(let i=0;i<8;i++)g.add(cyl(.13,.28,0x7d858c,-4.4+i*1.25,.45,0,16).rotateX(Math.PI/2));
    g.add(box(9,.13,.13,0xbec6c9,0,3.55,-1.5,.35));
    for(let i=0;i<5;i++){
      const hook=cyl(.025,.8,0xdde4e7,-3.5+i*1.75,3.15,-1.5,8);g.add(hook);
      const meat=sphere(.45,0x8e1424,-3.5+i*1.75,2.35,-1.5,[.65,1.35,.35],.82);g.add(meat);
    }
    for(let i=0;i<4;i++)g.add(box(.82,.22,.58,0xa7192d,-3+i*2,.78,0,.74));
    const arm=new THREE.Group();arm.add(cyl(.18,1.8,0xd8dde0,0,0,0,14));arm.children[0].rotation.z=.65;arm.add(box(.25,1.4,.25,0x8d969d,.85,.55,0,.4));arm.position.set(3.8,1.2,1.8);g.add(arm);g.userData.arm=arm;
    return {group:g,camera:[[5.8,3.3,6.4],[0,1.4,-.5]],animated:o=>{if(g.userData.arm)g.userData.arm.rotation.y=Math.sin(o.time*1.4)*.32}};
  }
  function createCold(){
    const g=new THREE.Group();addLights(g,false,true);
    g.add(box(16,.18,12,0x121b24,0,-.1,0,.88));
    for(const x of[-4.5,4.5])for(let z=-3;z<=3;z+=2){g.add(box(.12,3.6,.12,0x8a9dad,x,1.8,z,.35));g.add(box(3,.1,.12,0x8a9dad,x,1.2,z,.35));g.add(box(3,.1,.12,0x8a9dad,x,2.45,z,.35))}
    for(let i=0;i<8;i++){const side=sphere(.42,0xd8d2ca,-2.7+i*.78,2.2,-2.2+(i%2)*1.2,[.62,1.35,.32],.7);side.material.color.offsetHSL(0,.08,0);g.add(side)}
    for(let i=0;i<9;i++)g.add(box(1,.75,.8,0xc7b08b,-3+i*.8,.38,2.7,.82));
    const pts=[];for(let i=0;i<160;i++)pts.push((Math.random()-.5)*10,Math.random()*4,(Math.random()-.5)*8);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    const mist=new THREE.Points(geo,new THREE.PointsMaterial({color:0xa9ddff,size:.045,transparent:true,opacity:.55}));g.add(mist);g.userData.mist=mist;
    return {group:g,camera:[[4.8,2.7,6.8],[0,1.5,0]],animated:o=>{if(g.userData.mist)g.userData.mist.rotation.y=o.time*.08}};
  }
  function createPacking(){
    const g=new THREE.Group();addLights(g,true);
    g.add(box(16,.18,12,0x181615,0,-.1,0,.9));
    g.add(box(11,.28,1.5,0x30343a,0,.55,0,.5));
    for(let i=0;i<7;i++){g.add(box(.85,.52,.7,0xb68954,-4.3+i*1.45,1.05,0,.8));g.add(box(.9,.06,.74,0xd20f31,-4.3+i*1.45,1.35,0,.6))}
    for(let i=0;i<4;i++)g.add(box(.92,.12,.55,0x9b1229,-3.6+i*1.8,.82,-1.1,.72));
    const robot=new THREE.Group();robot.add(cyl(.28,.6,0x333941,0,.3,0,18));robot.add(box(.28,2,.28,0xd7dcdf,0,1.35,0,.42));robot.add(box(1.4,.24,.24,0xb6bec4,.55,2.3,0,.42));robot.add(box(.18,.8,.18,0xd20f31,1.25,1.9,0,.42));robot.position.set(3.7,0,2.2);g.add(robot);g.userData.robot=robot;
    return {group:g,camera:[[5.2,3.1,6.4],[0,1.2,0]],animated:o=>{if(g.userData.robot)g.userData.robot.rotation.y=Math.sin(o.time)*.38}};
  }
  function createExport(){
    const g=new THREE.Group();addLights(g);
    g.add(box(18,.18,14,0x101923,0,-.1,0,.9));
    const colors=[0xd20f31,0x1d5f9f,0xd99232,0x295f43];
    for(let r=0;r<3;r++)for(let i=0;i<5;i++){const c=box(1.7,.72,.82,colors[(i+r)%4],-4+i*1.85,.38+r*.76,-2+(r%2)*.15,.62);g.add(c)}
    g.add(box(7,1.1,2.2,0x26384d,1.8,.55,2.9,.68));
    g.add(box(2.8,1.5,1.7,0xe0e4e7,3.1,1.65,2.75,.55));
    const crane=new THREE.Group();crane.add(box(.22,4,.22,0xd6a329,0,2,0,.5));crane.add(box(4,.22,.22,0xd6a329,1.4,4,0,.5));crane.add(box(.14,1.4,.14,0x333,2.8,3.35,0,.5));crane.position.set(-4.8,0,1.8);g.add(crane);
    const mini=sphere(.75,0x1e6ea8,4.3,3.3,-1.7);mini.material.emissive=new THREE.Color(0x07294a);mini.material.emissiveIntensity=.3;g.add(mini);g.userData.mini=mini;
    return {group:g,camera:[[6.6,4.1,8.4],[0,1.1,.4]],animated:o=>{if(g.userData.mini)g.userData.mini.rotation.y=o.time*.35}};
  }

  function initJourney(){
    const canvas=document.getElementById('journeyCanvas');
    if(!canvas||reduced||!webglAvailable())return;
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.25:1.65));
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
  const run=()=>bootScenes().catch(()=>document.body.classList.add('no-webgl'));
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
