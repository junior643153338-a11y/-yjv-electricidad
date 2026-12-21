document.documentElement.classList.add('js');

function load3DModule(src){
 if(document.querySelector(`script[data-dynamic-module="${src}"]`))return;
 const script=document.createElement('script');script.type='module';script.src=src;script.dataset.dynamicModule=src;document.body.appendChild(script);
}
function lazy3D(id,file){
 const el=document.getElementById(id);if(!el)return;
 if(!('IntersectionObserver' in window)){load3DModule(file);return}
 const io=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){load3DModule(file);io.disconnect()}
 },{rootMargin:'900px 0px'});io.observe(el);
}
lazy3D('cowCanvas','/-yjv-electricidad/frigochaco-v3/assets/cow3d.js');
lazy3D('globeCanvas','/-yjv-electricidad/frigochaco-v3/assets/globe3d.js');

const topbar=document.getElementById('topbar');
const menuToggle=document.getElementById('menuToggle');
const mainNav=document.getElementById('mainNav');
function syncHeader(){if(topbar)topbar.classList.toggle('scrolled',scrollY>24)}
addEventListener('scroll',syncHeader,{passive:true});syncHeader();
if(menuToggle&&mainNav){menuToggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'×':'☰'});mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='☰'}))}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const videos=[...document.querySelectorAll('video')];
if('IntersectionObserver' in window){
 const vo=new IntersectionObserver(entries=>{entries.forEach(e=>{const v=e.target;if(e.isIntersecting){const start=()=>{if(!v.poster&&v.dataset.poster)v.poster=v.dataset.poster;v.preload='auto';if(!reducedMotion)v.play().catch(()=>{})};if(v.classList.contains('hero-video'))setTimeout(start,1600);else start()}else if(!v.classList.contains('hero-video'))v.pause()})},{rootMargin:'260px 0px',threshold:.08});
 videos.forEach(v=>vo.observe(v));
 const co=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('in-view',e.isIntersecting)),{threshold:.35});
 document.querySelectorAll('.cinema-chapter').forEach(x=>co.observe(x));
}else videos.forEach(v=>{v.preload='auto';if(!reducedMotion)v.play().catch(()=>{})});

const regionButtons=[...document.querySelectorAll('.region-btn')];
const panels=[...document.querySelectorAll('.family-panel')];
const note=document.getElementById('regionNote');
function selectCutFamily(cat,scroll=false){
 regionButtons.forEach(b=>b.classList.toggle('active',b.dataset.cat===cat));
 panels.forEach(p=>p.classList.toggle('active',p.dataset.cat===cat));
 const panel=panels.find(p=>p.dataset.cat===cat);
 if(note&&panel){const title=panel.querySelector('h3')?.textContent||'';const count=panel.querySelectorAll('.cut-card').length;note.textContent=`${title} · ${count} referencias comerciales publicadas`}
 if(scroll&&panel)panel.scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'start'});
}
regionButtons.forEach(b=>b.addEventListener('click',()=>selectCutFamily(b.dataset.cat,true)));
window.selectCutFamily=selectCutFamily;
if(panels.length)selectCutFamily(document.querySelector('.region-btn.active')?.dataset.cat||'loin');

document.querySelectorAll('form[data-simulated]').forEach(form=>{
 form.addEventListener('submit',e=>{e.preventDefault();const out=form.querySelector('.form-success');if(out){out.hidden=false;out.textContent=out.textContent.trim()}form.reset()});
});
