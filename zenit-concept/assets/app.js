document.documentElement.classList.add('js');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;

const topbar=document.getElementById('topbar');
const menuToggle=document.getElementById('menuToggle');
const mainNav=document.getElementById('mainNav');
function syncHeader(){topbar?.classList.toggle('scrolled',scrollY>24)}
addEventListener('scroll',syncHeader,{passive:true});syncHeader();
if(menuToggle&&mainNav){
 menuToggle.addEventListener('click',()=>{
  const open=mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded',String(open));
  menuToggle.textContent=open?'×':'☰';
 });
 mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
  mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='☰';
 }));
}

function prepareVideo(video){
 if(reducedMotion)return;
 const start=()=>{
  const source=video.querySelector('source[data-src]');
  if(source&&!source.src){source.src=source.dataset.src;video.load()}
  video.play().catch(()=>{});
 };
 if(video.classList.contains('hero-video')){setTimeout(()=>video.play().catch(()=>{}),1200);return}
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{if(entry.isIntersecting)start();else video.pause()});
  },{rootMargin:'500px 0px',threshold:.08});
  io.observe(video);
 }else start();
}
document.querySelectorAll('video').forEach(prepareVideo);

if('IntersectionObserver' in window){
 const chapterObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>entry.target.classList.toggle('in-view',entry.isIntersecting));
 },{threshold:.32});
 document.querySelectorAll('.chapter').forEach(el=>chapterObserver.observe(el));
 const revealObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');revealObserver.unobserve(entry.target)}});
 },{threshold:.18});
 document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
}else document.querySelectorAll('.reveal,.chapter').forEach(el=>el.classList.add('in-view'));

if(!reducedMotion){
 const heroVideo=document.querySelector('.hero-video');
 const chapterCopies=[...document.querySelectorAll('.chapter-copy')];
 let queued=false;
 function updateScrollVisuals(){
  queued=false;
  if(heroVideo){
   const y=Math.min(scrollY,innerHeight);
   heroVideo.style.transform=`translateY(${y*.055}px) scale(1.06)`;
  }
  chapterCopies.forEach(copy=>{
   const rect=copy.parentElement.getBoundingClientRect();
   if(rect.bottom<0||rect.top>innerHeight)return;
   const progress=(rect.top+rect.height/2-innerHeight/2)/innerHeight;
   copy.style.transform=`translateY(${progress*-34}px)`;
   copy.style.opacity=String(Math.max(.38,1-Math.abs(progress)*.42));
  });
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(updateScrollVisuals)}}
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 updateScrollVisuals();
}

const rates={
 vivienda:{label:'Vivienda nueva',values:{esencial:[420,560],premium:[650,850],autor:[950,1250]},time:.052},
 remodelacion:{label:'Remodelación',values:{esencial:[280,430],premium:[430,650],autor:[700,1000]},time:.038},
 interior:{label:'Interior / mobiliario',values:{esencial:[180,300],premium:[300,520],autor:[550,850]},time:.022},
 comercial:{label:'Espacio comercial',values:{esencial:[500,700],premium:[750,1050],autor:[1100,1500]},time:.048}
};
const levelLabels={esencial:'nivel esencial',premium:'nivel premium',autor:'nivel de autor'};
const budgetForm=document.getElementById('budgetForm');
const areaInput=document.getElementById('areaInput');
const areaOutput=document.getElementById('areaOutput');
const estimateRange=document.getElementById('estimateRange');
const estimateMeta=document.getElementById('estimateMeta');
const summaryList=document.getElementById('summaryList');
const timelineText=document.getElementById('timelineText');
const timelineBar=document.getElementById('timelineBar');
const simWhatsapp=document.getElementById('simWhatsapp');
const planScale=document.getElementById('planScale');
const money=new Intl.NumberFormat('es-PY',{maximumFractionDigits:0});
function roundedThousands(value){return Math.round(value/1000)*1000}
function serviceMultiplier(services){
 let multiplier=1;
 if(services.includes('Fiscalización de obra'))multiplier+=.06;
 if(services.includes('Diseño de interiores'))multiplier+=.08;
 if(services.includes('Muebles proyectados'))multiplier+=.1;
 return multiplier;
}
function updateSimulator(){
 if(!budgetForm)return;
 const data=new FormData(budgetForm);
 const type=data.get('projectType')||'vivienda';
 const level=data.get('level')||'premium';
 const area=Number(data.get('area')||180);
 const services=data.getAll('services');
 const config=rates[type];
 const [lowRate,highRate]=config.values[level];
 const multiplier=serviceMultiplier(services);
 const low=roundedThousands(area*lowRate*multiplier);
 const high=roundedThousands(area*highRate*multiplier);
 areaOutput.textContent=`${area} m²`;
 estimateRange.textContent=`USD ${money.format(low)} – ${money.format(high)}`;
 estimateMeta.textContent=`${config.label} · ${levelLabels[level]} · ${area} m²`;
 const baseMonths=Math.max(2,Math.round(area*config.time));
 const extra=Math.min(3,Math.max(0,services.length-3));
 const lowMonth=Math.max(2,baseMonths+extra-1);
 const highMonth=baseMonths+extra+2;
 timelineText.textContent=`${lowMonth}–${highMonth} meses`;
 timelineBar.style.width=`${Math.min(92,Math.max(18,highMonth*7))}%`;
 summaryList.innerHTML='';
 services.forEach(service=>{
  const li=document.createElement('li');li.textContent=service;summaryList.appendChild(li);
 });
 document.querySelectorAll('#planSvg .layer').forEach(layer=>{
  layer.classList.toggle('active',services.includes(layer.dataset.service));
 });
 if(planScale){
  const scale=.9+((area-40)/380)*.18;
  planScale.style.transform=`scale(${scale})`;
 }
 const lines=[
  'Hola ZENIT, quiero iniciar una conversación sobre un proyecto conceptual.',
  `Tipo de proyecto: ${config.label}`,
  `Superficie estimada: ${area} m²`,
  `Nivel deseado: ${levelLabels[level]}`,
  `Servicios de interés: ${services.join(', ')||'a definir'}`,
  `Rango orientativo mostrado por la demo: USD ${money.format(low)} – ${money.format(high)}`,
  'Entiendo que este rango no es oficial y solicito una evaluación personalizada.'
 ];
 simWhatsapp.href=`https://wa.me/595983853806?text=${encodeURIComponent(lines.join('\n'))}`;
}
budgetForm?.addEventListener('input',updateSimulator);
budgetForm?.addEventListener('change',updateSimulator);
updateSimulator();

document.getElementById('contactForm')?.addEventListener('submit',event=>{
 event.preventDefault();
 const success=document.getElementById('formSuccess');
 success.hidden=false;
 event.target.reset();
 success.scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'nearest'});
});
