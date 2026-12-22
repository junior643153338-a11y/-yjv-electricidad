import './styles.css';

const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function prepareVideo(video:HTMLVideoElement){
 if(reduced)return;
 const start=()=>{const source=video.querySelector<HTMLSourceElement>('source[data-src]');if(source&&!source.src){source.src=source.dataset.src||'';video.load()}video.play().catch(()=>{})};
 if(video.classList.contains('hero-video')){window.setTimeout(()=>video.play().catch(()=>{}),1200);return}
 if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>entries.forEach(entry=>entry.isIntersecting?start():video.pause()),{rootMargin:'520px 0px',threshold:.06});io.observe(video)}else start();
}
document.querySelectorAll<HTMLVideoElement>('video').forEach(prepareVideo);

const header=document.querySelector<HTMLElement>('[data-header]');
const toggle=document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const nav=document.querySelector<HTMLElement>('[data-nav]');
function updateHeader(){header?.classList.toggle('scrolled',window.scrollY>24)}
updateHeader();window.addEventListener('scroll',updateHeader,{passive:true});
toggle?.addEventListener('click',()=>{const open=!header?.classList.contains('open');header?.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);toggle.setAttribute('aria-expanded',String(open))});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{header?.classList.remove('open');document.body.classList.remove('menu-open');toggle?.setAttribute('aria-expanded','false')}));

let islandsStarted=false;
function startIslands(){
 if(islandsStarted)return;islandsStarted=true;
 import('./islands').then(module=>module.mountIslands()).catch(()=>{});
}
if('IntersectionObserver' in window){
 const islandObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){startIslands();islandObserver.disconnect()}},{rootMargin:'800px 0px'});
 ['simulador','mantenimiento','contacto'].forEach(id=>{const el=document.getElementById(id);if(el)islandObserver.observe(el)});
}else window.setTimeout(startIslands,1800);
window.setTimeout(startIslands,4500);

if(!reduced){
 window.setTimeout(()=>{
 Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([gsapModule,triggerModule])=>{
  const gsap=gsapModule.default;const ScrollTrigger=triggerModule.ScrollTrigger;gsap.registerPlugin(ScrollTrigger);
  const heroVideo=document.querySelector<HTMLElement>('.hero-video');
  const heroCopy=document.querySelector<HTMLElement>('[data-hero-copy]');
  if(heroVideo)gsap.to(heroVideo,{yPercent:7,scale:1.045,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  if(heroCopy)gsap.to(heroCopy,{y:-70,opacity:.18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'72% top',scrub:true}});
  document.querySelectorAll<HTMLElement>('.chapter').forEach(chapter=>{
   const media=chapter.querySelector('video');
   const copy=chapter.querySelector('.chapter-copy');
   if(media)gsap.fromTo(media,{scale:1.1,yPercent:-3},{scale:1,yPercent:3,ease:'none',scrollTrigger:{trigger:chapter,start:'top bottom',end:'bottom top',scrub:true}});
   if(copy)gsap.fromTo(copy,{y:88,opacity:0},{y:0,opacity:1,ease:'none',scrollTrigger:{trigger:chapter,start:'top 82%',end:'top 34%',scrub:true}});
  });
  document.querySelectorAll<HTMLElement>('.service-line,.sector-index article,.metric,.panel').forEach(el=>{
   gsap.fromTo(el,{y:26,opacity:0},{y:0,opacity:1,duration:.8,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}});
  });
 }).catch(()=>{});
 },650);
}
