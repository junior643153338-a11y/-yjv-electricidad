(() => {
  const topbar=document.getElementById('topbar');
  const nav=document.getElementById('mainNav');
  const menu=document.getElementById('menuToggle');
  function syncTop(){topbar?.classList.toggle('scrolled',scrollY>24)}
  addEventListener('scroll',syncTop,{passive:true});syncTop();
  if(menu&&nav){
    menu.addEventListener('click',()=>{
      const open=nav.classList.toggle('open');
      menu.textContent=open?'×':'☰';
      menu.setAttribute('aria-expanded',String(open));
    });
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.textContent='☰';menu.setAttribute('aria-expanded','false')}));
  }

  const cards=[...document.querySelectorAll('.product-card')];
  const filterButtons=[...document.querySelectorAll('.filter')];
  function applyFilter(cat){
    filterButtons.forEach(b=>b.classList.toggle('active',b.dataset.filter===cat));
    document.querySelectorAll('.cut-zone').forEach(z=>z.classList.toggle('active',z.dataset.cat===cat));
    cards.forEach(card=>{
      const show=cat==='all'||card.dataset.cat===cat;
      card.hidden=!show;
      if(show){card.style.animation='none';card.offsetHeight;card.style.animation='cardIn .45s ease both'}
    });
  }
  filterButtons.forEach(btn=>btn.addEventListener('click',()=>applyFilter(btn.dataset.filter)));
  document.querySelectorAll('.cut-zone').forEach(zone=>{
    zone.setAttribute('tabindex','0');
    zone.setAttribute('role','button');
    zone.addEventListener('click',()=>applyFilter(zone.dataset.cat));
    zone.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();applyFilter(zone.dataset.cat)}});
  });
  const style=document.createElement('style');style.textContent='@keyframes cardIn{from{opacity:.25;transform:translateY(14px)}to{opacity:1;transform:none}}';document.head.appendChild(style);

  document.querySelectorAll('form[data-simulated]').forEach(form=>{
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const out=form.querySelector('.form-success');
      if(out){out.hidden=false;out.textContent=out.textContent.trim()}
      form.reset();
    });
  });

  // Reveal editorial blocks only when visible; content remains present in the HTML.
  const items=document.querySelectorAll('.section:not(.hero),.journey-intro,.product-hero');
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    items.forEach(el=>{el.style.opacity='0';el.style.transform='translateY(24px)';el.style.transition='opacity .7s ease,transform .7s ease'});
    const io=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.style.opacity='1';entry.target.style.transform='none';io.unobserve(entry.target)}
    }),{threshold:.08});
    items.forEach(el=>io.observe(el));
  }
})();
