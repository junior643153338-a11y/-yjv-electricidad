document.body.classList.add('js');

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const header=document.querySelector('[data-header]');
const menuToggle=document.querySelector('[data-menu-toggle]');

function syncHeader(){header?.classList.toggle('scrolled',scrollY>30)}
syncHeader();addEventListener('scroll',syncHeader,{passive:true});
menuToggle?.addEventListener('click',()=>{
 const open=header.classList.toggle('menu-open');
 menuToggle.setAttribute('aria-expanded',String(open));
});
document.querySelectorAll('.mobile-nav a').forEach(a=>a.addEventListener('click',()=>{
 header.classList.remove('menu-open');menuToggle?.setAttribute('aria-expanded','false');
}));

const revealObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{
 entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');revealObserver.unobserve(entry.target)}})
},{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
document.querySelectorAll('.reveal').forEach(el=>revealObserver?revealObserver.observe(el):el.classList.add('visible'));

function prepareVideo(video){
 if(reducedMotion){video.pause();return}
 const start=()=>{
   const source=video.querySelector('source[data-src]');
   if(source&&!source.src){source.src=source.dataset.src;video.load()}
   video.play().catch(()=>{});
 };
 if(video.classList.contains('hero-video')){setTimeout(()=>video.play().catch(()=>{}),900);return}
 if('IntersectionObserver'in window){
   const io=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
     if(entry.isIntersecting)start();else video.pause();
    });
   },{rootMargin:'500px 0px',threshold:.08});
   io.observe(video);
 }else start();
}
document.querySelectorAll('video').forEach(prepareVideo);

const configForm=document.getElementById('eventConfig');
const composerImage=document.getElementById('composerImage');
const menuOrbit=document.getElementById('menuOrbit');
const summaryTitle=document.getElementById('summaryTitle');
const summaryList=document.getElementById('summaryList');
const guestOutput=document.getElementById('guestOutput');
const orbitGuests=document.getElementById('orbitGuests');
const whatsQuote=document.getElementById('whatsQuote');
const copyButton=document.getElementById('copySummary');
const copyFeedback=document.getElementById('copyFeedback');
const dateInput=document.getElementById('eventDate');
if(dateInput)dateInput.min=new Date().toISOString().slice(0,10);

const groupDefinitions=[
 ['Formato de servicio','format'],
 ['Entrantes','starters'],
 ['Platos principales','mains'],
 ['Buffet y rotisería','buffet'],
 ['Postres y tartas','desserts'],
 ['Bebidas','drinks'],
 ['Servicios a coordinar','services']
];

function checkedValues(name){
 return [...configForm.querySelectorAll(`input[name="${name}"]:checked`)].map(input=>input.value);
}
function selectedEvent(){
 return configForm.querySelector('input[name="eventType"]:checked');
}
function formatDate(value){
 if(!value)return'fecha por definir';
 try{return new Intl.DateTimeFormat('es-PY',{day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00'))}catch{return value}
}
function shortLabel(value){
 return value.replace('Mesa de panes, quesos y jamones','panes y quesos').replace('Bebidas sin alcohol','sin alcohol').replace('Vinos, cocktails y licores','vinos y licores').replace('Bombones Ganache Chocolatier','bombones').replace('Mini postres y mousses','mini postres').replace('Empanadas tradicionales o gourmet','empanadas').replace('Ensaladas y guarniciones','ensaladas').replace('Pastas frescas Doña Rosa','pastas').split(' ').slice(0,3).join(' ');
}
function buildState(){
 const event=selectedEvent();
 const guests=Number(configForm.guests.value||0);
 return{
  event:event?.value||'Evento',
  image:event?.dataset.image||'assets/img/wedding-dessert-table.webp',
  guests,
  date:formatDate(configForm.eventDate.value),
  groups:groupDefinitions.map(([label,name])=>({label,items:checkedValues(name)})).filter(group=>group.items.length)
 }
}
function renderOrbit(state){
 menuOrbit.querySelectorAll('.orbit-token').forEach(token=>token.remove());
 orbitGuests.textContent=state.guests;
 const menu=configForm.querySelectorAll('[data-menu]:checked');
 const items=[...menu].map(input=>input.value);
 const capacity=innerWidth<720?9:14;
 const shown=items.slice(0,capacity);
 const rect=menuOrbit.getBoundingClientRect();
 const cx=rect.width/2,cy=rect.height/2;
 const base=Math.min(rect.width,rect.height);
 shown.forEach((item,index)=>{
  const angle=(index/shown.length)*Math.PI*2-Math.PI/2+(index%2?.12:-.06);
  const radius=base*(index%2?.405:.325);
  const token=document.createElement('span');
  token.className='orbit-token';
  token.textContent=shortLabel(item);
  token.style.left=(cx+Math.cos(angle)*radius)+'px';
  token.style.top=(cy+Math.sin(angle)*radius)+'px';
  token.style.animationDelay=(index*28)+'ms';
  menuOrbit.appendChild(token);
 });
}
function plainSummary(state){
 const lines=[`Hola La Vienesa, quiero solicitar una cotización de catering conceptual.`,`Evento: ${state.event}`,`Fecha estimada: ${state.date}`,`Invitados: ${state.guests}`];
 state.groups.forEach(group=>lines.push(`${group.label}: ${group.items.join(', ')}`));
 lines.push('Solicito confirmación de disponibilidad, alcance del servicio y presupuesto. No estoy realizando un pedido ni pago automático.');
 return lines.join('\n');
}
function updateConfigurator(){
 if(!configForm)return;
 const state=buildState();
 configForm.querySelectorAll('.choice-card').forEach(card=>card.classList.toggle('selected',card.querySelector('input').checked));
 if(composerImage&&composerImage.getAttribute('src')!==state.image){
  composerImage.style.opacity=0;
  const next=new Image();
  next.onload=()=>{composerImage.src=state.image;composerImage.style.opacity=1};
  next.src=state.image;
  composerImage.src=state.image;
 }
 guestOutput.textContent=state.guests;
 summaryTitle.textContent=`${state.event} · ${state.guests} invitados`;
 summaryList.innerHTML='';
 const intro=document.createElement('section');
 intro.innerHTML=`<strong>Fecha estimada</strong><span>${state.date}</span>`;
 summaryList.appendChild(intro);
 state.groups.forEach(group=>{
   const section=document.createElement('section');
   section.innerHTML=`<strong>${group.label}</strong><span>${group.items.join(' · ')}</span>`;
   summaryList.appendChild(section);
 });
 if(!state.groups.length){
   const empty=document.createElement('section');
   empty.innerHTML='<strong>Menú</strong><span>Selecciona al menos una opción para componer la propuesta.</span>';
   summaryList.appendChild(empty);
 }
 renderOrbit(state);
 const text=plainSummary(state);
 whatsQuote.href='https://wa.me/595217290009?text='+encodeURIComponent(text);
 whatsQuote.dataset.summary=text;
}
if(configForm){
 configForm.addEventListener('change',updateConfigurator);
 configForm.addEventListener('input',event=>{if(event.target.matches('input[type="range"],input[type="date"]'))updateConfigurator()});
 addEventListener('resize',()=>renderOrbit(buildState()),{passive:true});
 updateConfigurator();
}
copyButton?.addEventListener('click',async()=>{
 const text=whatsQuote.dataset.summary||'';
 try{
  await navigator.clipboard.writeText(text);
  copyFeedback.textContent='Resumen copiado.';
 }catch{
  copyFeedback.textContent='No se pudo copiar automáticamente.';
 }
 setTimeout(()=>copyFeedback.textContent='',2600);
});
document.querySelectorAll('[data-event-jump]').forEach(button=>button.addEventListener('click',()=>{
 const wanted=button.dataset.eventJump;
 const input=configForm?.querySelector(`input[name="eventType"][value="${wanted}"]`);
 if(input){input.checked=true;updateConfigurator()}
 document.getElementById('catering')?.scrollIntoView({behavior:reducedMotion?'auto':'smooth'});
}));

const tabs=[...document.querySelectorAll('[role=tab][data-tab]')];
function activateTab(tab){
 tabs.forEach(item=>item.setAttribute('aria-selected',String(item===tab)));
 document.querySelectorAll('.catalog-panel').forEach(panel=>panel.hidden=panel.id!==`panel-${tab.dataset.tab}`);
}
tabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>activateTab(tab));
 tab.addEventListener('keydown',event=>{
  if(event.key!=='ArrowRight'&&event.key!=='ArrowLeft')return;
  event.preventDefault();
  const next=tabs[(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
  next.focus();activateTab(next);
 });
});

const branchSearch=document.getElementById('branchSearch');
const branchCards=[...document.querySelectorAll('#branchList article')];
const mapButtons=[...document.querySelectorAll('.branch-map button')];
function normalize(text){return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
branchSearch?.addEventListener('input',()=>{
 const q=normalize(branchSearch.value.trim());
 branchCards.forEach(card=>card.classList.toggle('hidden-branch',q&&!normalize(card.dataset.name).includes(q)));
});
function activateBranch(name){
 mapButtons.forEach(button=>button.classList.toggle('active',button.dataset.branch===name));
 branchCards.forEach(card=>card.classList.toggle('active',card.querySelector('h3')?.textContent===name));
}
mapButtons.forEach(button=>button.addEventListener('click',()=>{
 activateBranch(button.dataset.branch);
 const card=branchCards.find(card=>card.querySelector('h3')?.textContent===button.dataset.branch);
 card?.scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'nearest'});
}));
branchCards.forEach(card=>card.addEventListener('mouseenter',()=>activateBranch(card.querySelector('h3')?.textContent||'')));

document.getElementById('contactForm')?.addEventListener('submit',event=>{
 event.preventDefault();
 const success=document.getElementById('formSuccess');
 success.hidden=false;
 event.target.reset();
 success.scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'nearest'});
});

if(!reducedMotion){
 const heroVideo=document.querySelector('.hero-video');
 const parallaxItems=[...document.querySelectorAll('.chapter-media video,.event-bg')];
 let parallaxQueued=false;
 function updateParallax(){
  parallaxQueued=false;
  if(heroVideo){
   const y=Math.min(scrollY,innerHeight);
   heroVideo.style.transform=`translateY(${y*.07}px) scale(1.06)`;
  }
  parallaxItems.forEach(el=>{
   const rect=el.getBoundingClientRect();
   if(rect.bottom<0||rect.top>innerHeight)return;
   const delta=(rect.top+rect.height/2-innerHeight/2)/innerHeight;
   const amount=el.classList.contains('event-bg')?-18:-24;
   el.style.transform=`translateY(${delta*amount}px) scale(1.06)`;
  });
 }
 function queueParallax(){if(!parallaxQueued){parallaxQueued=true;requestAnimationFrame(updateParallax)}}
 addEventListener('scroll',queueParallax,{passive:true});
 addEventListener('resize',queueParallax,{passive:true});
 updateParallax();
}
