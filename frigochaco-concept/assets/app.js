(() => {
  const ASSET = '/-yjv-electricidad/frigochaco-concept/assets/';
  const dict = {
    es: {
      brandline:'Propuesta digital', brandsub:'Concepto no oficial', navHistory:'Historia', navProcess:'Proceso', navProducts:'Productos', navMarkets:'Mercados', navContact:'Contacto', quote:'Solicitar presupuesto',
      heroKicker:'Desde el corazón de Sudamérica', heroTitleA:'Carne paraguaya', heroTitleB:'de clase mundial', heroCopy:'Una experiencia digital inmersiva para presentar la integración vertical, capacidad industrial y calidad exportadora de Frigochaco con el impacto visual que su operación merece.', heroCta1:'Iniciar recorrido', heroCta2:'Ver productos', proof1:'origen ganadero', proof2:'planta construida', proof3:'control de calidad',
      historyEyebrow:'Historia verificada', historyTitle:'Una cooperativa convertida en industria exportadora', historyLead:'Frigochaco es una dependencia de la Cooperativa Colonizadora Multiactiva Fernheim Ltda. Su origen ganadero se remonta a la década de 1940 y su planta fue adquirida por la cooperativa en julio de 2001.', timeline1:'Comienza la tradición ganadera vinculada a la Cooperativa Fernheim, orientada al desarrollo de sus integrantes y a productos alimenticios de calidad.', timeline2:'La Cooperativa Fernheim adquiere el frigorífico oficial Nº 10, que hasta entonces funcionaba parcialmente.', timeline3:'Tras estudios de factibilidad, comienza la ampliación de infraestructura y producción que posicionó a la planta entre las más modernas e higiénicas de Paraguay y Sudamérica.', historyCaption:'La producción se apoya en la convivencia con el ambiente del Chaco y el trabajo conjunto de productores.',
      capacityEyebrow:'Capacidad industrial', capacityTitle:'Escala real, tecnología y control operativo', capacityLead:'Las cifras publicadas por Frigochaco muestran una operación preparada para mercados exigentes: infraestructura de última generación, operarios profesionales y procesamiento de alto volumen.', metric1:'m² de superficie construida', metric2:'animales de capacidad en corrales', metric3:'animales de capacidad de faena mensual', metric4:'cortes por hora en desosado',
      processEyebrow:'Recorrido productivo', processTitle:'Del Chaco al mundo', processLead:'Una narrativa interactiva sigue las etapas publicadas por la empresa: recepción, faena, maduración, desosado y exportación.',
      productsEyebrow:'Catálogo comercial', productsTitle:'Cortes presentados como una experiencia premium', productsLead:'Catálogo interactivo basado en las familias y fotografías de producto publicadas por Frigochaco. Los perfiles finales pueden adaptarse por cliente, especificación y mercado.',
      qualityEyebrow:'Calidad verificada', qualityTitle:'Trazabilidad y normas internacionales', qualityLead:'La empresa declara supervisar todas las etapas del proceso, respetar la trazabilidad desde el origen del animal hasta el producto final y realizar procedimientos de control que incluyen BRC.', certTitle:'Certificación BRC publicada', certCopy:'La web oficial muestra una declaración de conformidad BRC Global Standard for Food Safety para 2026–2027. En una versión final, cada certificado debería enlazar a su documento validado y vigente.', certNote:'No se han añadido certificaciones, clientes ni cifras no publicadas por fuentes verificables.',
      marketsEyebrow:'Exportación', marketsTitle:'Mercados internacionales habilitados', marketsLead:'La web oficial menciona mercados en América del Sur, Europa, Asia, África y Medio Oriente, con habilitaciones publicadas para varios países.', marketsNote:'Las habilitaciones cambian según idioma y fecha de publicación; antes del uso comercial deben confirmarse con Frigochaco y SENACSA.',
      sustainEyebrow:'Origen y trazabilidad', sustainTitle:'Una cadena que empieza en el campo', sus1t:'Hábitat natural', sus1p:'Frigochaco describe sistemas de manejo extensivo, campos naturales y pasturas de alta calidad donde los animales se desplazan libremente.', sus2t:'Asistencia técnica', sus2p:'Técnicos entrenados asisten a productores para mejorar la materia prima, sanidad del rodeo y rutinas de gestación y cría.', sus3t:'Trazabilidad', sus3p:'La empresa afirma mantener trazabilidad de los cortes desde el origen del animal hasta el producto entregado al cliente.',
      clientsEyebrow:'Referencias verificables', clientsTitle:'Confianza construida con hechos publicados', quoteText:'En 2023, Frigochaco y Frigosorno lanzaron Corral del Chaco, presentada por la propia empresa como la primera marca premium de carne paraguaya en Chile.', quoteSource:'Fuente: noticia corporativa oficial de Frigochaco, 11 de abril de 2023',
      contactEyebrow:'Contacto comercial', contactTitle:'Una puerta de entrada clara para importadores y distribuidores', contactLead:'Este formulario es una simulación de la experiencia final. No envía datos a Frigochaco ni a sistemas reales.', phoneLabel:'Teléfono oficial', addressLabel:'Ubicación', addressValue:'Río Salado, Limpio, Departamento Central, Paraguay', formName:'Nombre y empresa', formEmail:'Correo comercial', formCountry:'País / mercado', formType:'Tipo de consulta', type1:'Importador', type2:'Distribuidor', type3:'Retail / foodservice', type4:'Otra consulta', formMessage:'Producto, volumen estimado y especificación', formSubmit:'Simular solicitud', formSuccess:'Solicitud simulada correctamente. En la versión final se conectaría al canal autorizado por Frigochaco.', formDisclaimer:'Demo conceptual: los datos introducidos no se almacenan ni se envían. El botón de WhatsApp usa el teléfono público oficial publicado; debe confirmarse antes de la versión final.', disclaimerTitle:'Propuesta conceptual no oficial.', disclaimerText:'Diseño de demostración basado en información pública de frigochaco.com.py. No representa una web corporativa activa.', footerConcept:'Concepto digital independiente para presentación comercial', footerData:'Datos e imágenes de referencia: sitio público oficial de Frigochaco',
      all:'Todos', loin:'Lomo', front:'Delantero', rear:'Trasero', rib:'Costilla', market:'Mercado publicado', stage:'Etapa'
    },
    en: {
      brandline:'Digital proposal', brandsub:'Unofficial concept', navHistory:'History', navProcess:'Process', navProducts:'Products', navMarkets:'Markets', navContact:'Contact', quote:'Request a quote',
      heroKicker:'From the heart of South America', heroTitleA:'Paraguayan beef', heroTitleB:'world-class quality', heroCopy:'An immersive digital experience presenting Frigochaco’s vertical integration, industrial capacity and export quality with the visual impact its operation deserves.', heroCta1:'Start the journey', heroCta2:'View products', proof1:'cattle heritage', proof2:'built plant area', proof3:'quality control',
      historyEyebrow:'Verified history', historyTitle:'A cooperative turned export industry', historyLead:'Frigochaco is part of Cooperativa Colonizadora Multiactiva Fernheim Ltda. Its cattle heritage dates back to the 1940s and the plant was acquired by the cooperative in July 2001.', timeline1:'The cattle tradition linked to Cooperativa Fernheim begins, focused on member development and quality food production.', timeline2:'Cooperativa Fernheim acquires official slaughterhouse No. 10, which until then had operated only partially.', timeline3:'After feasibility studies, infrastructure and production expansion begins, positioning the plant among the most modern and hygienic in Paraguay and South America.', historyCaption:'Production relies on coexistence with the Chaco environment and collaboration among producers.',
      capacityEyebrow:'Industrial capacity', capacityTitle:'Real scale, technology and operational control', capacityLead:'Figures published by Frigochaco show an operation prepared for demanding markets: state-of-the-art infrastructure, professional operators and high-volume processing.', metric1:'m² of built surface', metric2:'head of cattle yard capacity', metric3:'head monthly slaughter capacity', metric4:'cuts per hour in deboning',
      processEyebrow:'Production journey', processTitle:'From the Chaco to the world', processLead:'An interactive narrative follows the stages published by the company: reception, slaughter, maturation, deboning and export.',
      productsEyebrow:'Commercial catalogue', productsTitle:'Cuts presented as a premium experience', productsLead:'Interactive catalogue based on the families and product photography published by Frigochaco. Final profiles can be adapted by customer, specification and market.',
      qualityEyebrow:'Verified quality', qualityTitle:'Traceability and international standards', qualityLead:'The company states that it supervises every process stage, preserves traceability from animal origin to final product and performs control procedures including BRC.', certTitle:'Published BRC certification', certCopy:'The official website displays a BRC Global Standard for Food Safety declaration of conformity for 2026–2027. In a final version, every certificate should link to its validated current document.', certNote:'No certifications, customers or figures not published by verifiable sources have been added.',
      marketsEyebrow:'Export', marketsTitle:'Enabled international markets', marketsLead:'The official website mentions markets in South America, Europe, Asia, Africa and the Middle East, with published authorizations for several countries.', marketsNote:'Authorizations vary by language and publication date; they must be confirmed with Frigochaco and SENACSA before commercial use.',
      sustainEyebrow:'Origin and traceability', sustainTitle:'A chain that starts in the field', sus1t:'Natural habitat', sus1p:'Frigochaco describes extensive management systems, natural fields and high-quality pastures where animals move freely.', sus2t:'Technical assistance', sus2p:'Trained technicians assist producers to improve raw material, herd health and breeding routines.', sus3t:'Traceability', sus3p:'The company states that cuts remain traceable from animal origin to the product delivered to the customer.',
      clientsEyebrow:'Verifiable references', clientsTitle:'Trust built on published facts', quoteText:'In 2023, Frigochaco and Frigosorno launched Corral del Chaco, described by the company itself as the first premium Paraguayan beef brand in Chile.', quoteSource:'Source: official Frigochaco corporate news, April 11, 2023',
      contactEyebrow:'Commercial contact', contactTitle:'A clear gateway for importers and distributors', contactLead:'This form simulates the final experience. It does not send data to Frigochaco or real systems.', phoneLabel:'Official phone', addressLabel:'Location', addressValue:'Río Salado, Limpio, Central Department, Paraguay', formName:'Name and company', formEmail:'Business email', formCountry:'Country / market', formType:'Inquiry type', type1:'Importer', type2:'Distributor', type3:'Retail / foodservice', type4:'Other inquiry', formMessage:'Product, estimated volume and specification', formSubmit:'Simulate request', formSuccess:'Request simulated successfully. The final version would connect to the channel authorized by Frigochaco.', formDisclaimer:'Concept demo: entered data is neither stored nor sent. The WhatsApp button uses the published official phone number and must be confirmed before the final version.', disclaimerTitle:'Unofficial concept proposal.', disclaimerText:'Demonstration design based on public information from frigochaco.com.py. It is not an active corporate website.', footerConcept:'Independent digital concept for commercial presentation', footerData:'Reference data and images: Frigochaco public official website',
      all:'All', loin:'Loin', front:'Front', rear:'Rear', rib:'Rib', market:'Published market', stage:'Stage'
    },
    pt: {
      brandline:'Proposta digital', brandsub:'Conceito não oficial', navHistory:'História', navProcess:'Processo', navProducts:'Produtos', navMarkets:'Mercados', navContact:'Contato', quote:'Solicitar orçamento',
      heroKicker:'Do coração da América do Sul', heroTitleA:'Carne paraguaia', heroTitleB:'de classe mundial', heroCopy:'Uma experiência digital imersiva para apresentar a integração vertical, capacidade industrial e qualidade exportadora da Frigochaco com o impacto visual que sua operação merece.', heroCta1:'Iniciar percurso', heroCta2:'Ver produtos', proof1:'origem pecuária', proof2:'área construída', proof3:'controle de qualidade',
      historyEyebrow:'História verificada', historyTitle:'Uma cooperativa transformada em indústria exportadora', historyLead:'A Frigochaco faz parte da Cooperativa Colonizadora Multiactiva Fernheim Ltda. Sua origem pecuária remonta à década de 1940 e a planta foi adquirida pela cooperativa em julho de 2001.', timeline1:'Começa a tradição pecuária ligada à Cooperativa Fernheim, orientada ao desenvolvimento de seus integrantes e a alimentos de qualidade.', timeline2:'A Cooperativa Fernheim adquire o frigorífico oficial Nº 10, que até então funcionava parcialmente.', timeline3:'Após estudos de viabilidade, começa a ampliação de infraestrutura e produção que posicionou a planta entre as mais modernas e higiênicas do Paraguai e da América do Sul.', historyCaption:'A produção apoia-se na convivência com o ambiente do Chaco e no trabalho conjunto dos produtores.',
      capacityEyebrow:'Capacidade industrial', capacityTitle:'Escala real, tecnologia e controle operacional', capacityLead:'Os números publicados pela Frigochaco mostram uma operação preparada para mercados exigentes: infraestrutura moderna, operadores profissionais e processamento de alto volume.', metric1:'m² de superfície construída', metric2:'animais de capacidade nos currais', metric3:'animais de capacidade mensal de abate', metric4:'cortes por hora na desossa',
      processEyebrow:'Percurso produtivo', processTitle:'Do Chaco para o mundo', processLead:'Uma narrativa interativa segue as etapas publicadas pela empresa: recepção, abate, maturação, desossa e exportação.',
      productsEyebrow:'Catálogo comercial', productsTitle:'Cortes apresentados como experiência premium', productsLead:'Catálogo interativo baseado nas famílias e fotografias de produto publicadas pela Frigochaco. Os perfis finais podem ser adaptados por cliente, especificação e mercado.',
      qualityEyebrow:'Qualidade verificada', qualityTitle:'Rastreabilidade e normas internacionais', qualityLead:'A empresa declara supervisionar todas as etapas, respeitar a rastreabilidade da origem animal ao produto final e realizar procedimentos de controle que incluem BRC.', certTitle:'Certificação BRC publicada', certCopy:'O site oficial mostra uma declaração de conformidade BRC Global Standard for Food Safety para 2026–2027. Na versão final, cada certificado deveria ligar ao documento validado e vigente.', certNote:'Não foram adicionadas certificações, clientes ou cifras não publicadas por fontes verificáveis.',
      marketsEyebrow:'Exportação', marketsTitle:'Mercados internacionais habilitados', marketsLead:'O site oficial menciona mercados na América do Sul, Europa, Ásia, África e Oriente Médio, com habilitações publicadas para vários países.', marketsNote:'As habilitações variam por idioma e data de publicação; devem ser confirmadas com Frigochaco e SENACSA antes do uso comercial.',
      sustainEyebrow:'Origem e rastreabilidade', sustainTitle:'Uma cadeia que começa no campo', sus1t:'Habitat natural', sus1p:'A Frigochaco descreve sistemas extensivos de manejo, campos naturais e pastagens de alta qualidade onde os animais se deslocam livremente.', sus2t:'Assistência técnica', sus2p:'Técnicos treinados apoiam produtores para melhorar matéria-prima, sanidade do rebanho e rotinas de cria.', sus3t:'Rastreabilidade', sus3p:'A empresa afirma manter rastreabilidade dos cortes desde a origem do animal até o produto entregue ao cliente.',
      clientsEyebrow:'Referências verificáveis', clientsTitle:'Confiança construída com fatos publicados', quoteText:'Em 2023, Frigochaco e Frigosorno lançaram Corral del Chaco, apresentada pela própria empresa como a primeira marca premium de carne paraguaia no Chile.', quoteSource:'Fonte: notícia corporativa oficial da Frigochaco, 11 de abril de 2023',
      contactEyebrow:'Contato comercial', contactTitle:'Uma porta clara para importadores e distribuidores', contactLead:'Este formulário simula a experiência final. Não envia dados à Frigochaco nem a sistemas reais.', phoneLabel:'Telefone oficial', addressLabel:'Localização', addressValue:'Río Salado, Limpio, Departamento Central, Paraguai', formName:'Nome e empresa', formEmail:'E-mail comercial', formCountry:'País / mercado', formType:'Tipo de consulta', type1:'Importador', type2:'Distribuidor', type3:'Varejo / foodservice', type4:'Outra consulta', formMessage:'Produto, volume estimado e especificação', formSubmit:'Simular solicitação', formSuccess:'Solicitação simulada corretamente. Na versão final seria conectada ao canal autorizado pela Frigochaco.', formDisclaimer:'Demo conceitual: os dados introduzidos não são armazenados nem enviados. O botão de WhatsApp usa o telefone público oficial publicado; deve ser confirmado antes da versão final.', disclaimerTitle:'Proposta conceitual não oficial.', disclaimerText:'Design de demonstração baseado em informação pública de frigochaco.com.py. Não representa um site corporativo ativo.', footerConcept:'Conceito digital independente para apresentação comercial', footerData:'Dados e imagens de referência: site público oficial da Frigochaco',
      all:'Todos', loin:'Lombo', front:'Dianteiro', rear:'Traseiro', rib:'Costela', market:'Mercado publicado', stage:'Etapa'
    }
  };

  const processData = [
    {img:'recepcion.jpg', n:'01', key:'reception', es:['Recepción y descanso','Los animales llegan a la planta y son derivados a corrales amplios para descansar. Después son lavados e inspeccionados por profesionales veterinarios.'], en:['Reception and rest','Animals arrive at the plant and are taken to spacious yards to rest. They are then washed and inspected by veterinary professionals.'], pt:['Recepção e descanso','Os animais chegam à planta e são conduzidos a currais amplos para descansar. Depois são lavados e inspecionados por profissionais veterinários.']},
    {img:'faena.jpg', n:'02', key:'slaughter', es:['Faena de precisión','La playa de faena fue diseñada para un trabajo rápido, limpio y en serie, con maquinaria de última generación y funciones específicas por operario.'], en:['Precision slaughter','The slaughter floor was designed for fast, clean serial work, using state-of-the-art machinery and specific operator functions.'], pt:['Abate de precisão','A linha de abate foi desenhada para trabalho rápido, limpo e em série, com maquinaria moderna e funções específicas por operador.']},
    {img:'hacienda.jpg', n:'03', key:'maturation', es:['Maduración controlada','Las medias reses ingresan a cámaras de refrigeración con capacidad publicada para 2.910 medias reses, preparando el producto para la etapa siguiente.'], en:['Controlled maturation','Beef sides enter refrigeration chambers with a published capacity for 2,910 sides, preparing the product for the next stage.'], pt:['Maturação controlada','As meias carcaças entram em câmaras frias com capacidade publicada para 2.910 meias carcaças, preparando o produto para a etapa seguinte.']},
    {img:'desosado.jpg', n:'04', key:'deboning', es:['Desosado y customización','Tras la maduración, las reses pasan al desosado, donde se producen hasta 3.700 cortes por hora, empaquetados y seleccionados según destino.'], en:['Deboning and customization','After maturation, carcasses move to deboning, where up to 3,700 cuts per hour are produced, packed and selected by destination.'], pt:['Desossa e customização','Após a maturação, as carcaças passam à desossa, onde são produzidos até 3.700 cortes por hora, embalados e selecionados por destino.']},
    {img:'exportacion.jpg', n:'05', key:'export', es:['Exportación y distribución','El producto final se prepara para clientes y mercados internacionales conforme a requerimientos comerciales, documentales y de destino.'], en:['Export and distribution','The final product is prepared for customers and international markets according to commercial, documentary and destination requirements.'], pt:['Exportação e distribuição','O produto final é preparado para clientes e mercados internacionais conforme requisitos comerciais, documentais e de destino.']}
  ];

  const products = [
    {img:'striploin.jpg', cat:'loin', es:['Striploin / Bife angosto','Corte premium de lomo para exportación, retail y foodservice.'], en:['Striploin','Premium loin cut for export, retail and foodservice.'], pt:['Striploin','Corte premium do lombo para exportação, varejo e foodservice.']},
    {img:'centro-paleta.jpg', cat:'front', es:['Centro de paleta','Corte delantero presentado con especificación visual clara para compradores.'], en:['Chuck center','Forequarter cut presented with clear visual specification for buyers.'], pt:['Centro da paleta','Corte dianteiro apresentado com especificação visual clara para compradores.']},
    {img:'bola-lomo.jpg', cat:'rear', es:['Bola de lomo','Corte trasero versátil para programas comerciales y perfiles adaptados.'], en:['Eye round','Versatile hindquarter cut for commercial programs and tailored profiles.'], pt:['Bola de lombo','Corte traseiro versátil para programas comerciais e perfis adaptados.']},
    {img:'vacio.jpg', cat:'rib', es:['Vacío','Corte de referencia regional con presentación apta para catálogo internacional.'], en:['Flank / vacío','Regional reference cut presented for an international catalogue.'], pt:['Vazio','Corte de referência regional apresentado para catálogo internacional.']}
  ];

  const markets = [
    {name:'Alemania', en:'Germany', pt:'Alemanha', lat:51, lon:10, region:'Europa'},
    {name:'Chile', en:'Chile', pt:'Chile', lat:-33, lon:-70, region:'América del Sur'},
    {name:'Estados Unidos', en:'United States', pt:'Estados Unidos', lat:38, lon:-97, region:'Norteamérica'},
    {name:'Israel', en:'Israel', pt:'Israel', lat:31, lon:34.8, region:'Medio Oriente'},
    {name:'Suiza', en:'Switzerland', pt:'Suíça', lat:46.8, lon:8.2, region:'Europa'},
    {name:'Taiwán', en:'Taiwan', pt:'Taiwan', lat:23.7, lon:121, region:'Asia'},
    {name:'Vietnam', en:'Vietnam', pt:'Vietnã', lat:14, lon:108, region:'Asia'},
    {name:'Túnez', en:'Tunisia', pt:'Tunísia', lat:34, lon:9, region:'África'}
  ];

  const pathLang = location.pathname.match(/\/(es|en|pt)(\/|$)/)?.[1];
  let lang = pathLang || localStorage.getItem('frigochaco-lang') || 'es';
  if (!dict[lang]) lang = 'es';
  const T = () => dict[lang];
  const txt = key => T()[key] || dict.es[key] || key;

  function translateStatic() {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = txt(el.dataset.i18n); });
    document.querySelectorAll('[data-lang]').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === lang));
  }

  function renderProcess() {
    const track = document.getElementById('processTrack');
    track.innerHTML = processData.map(item => {
      const [title, copy] = item[lang] || item.es;
      return `<article class="process-card"><img src="${ASSET}${item.img}" alt="${title}" loading="lazy"><div class="process-num">${item.n}</div><div class="process-content"><h3>${title}</h3><p>${copy}</p></div></article>`;
    }).join('');
  }

  function renderProducts(filter = 'all') {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = products.filter(p => filter === 'all' || p.cat === filter).map(p => {
      const [name, desc] = p[lang] || p.es;
      return `<article class="product" data-cat="${p.cat}"><img src="${ASSET}${p.img}" alt="${name}" loading="lazy"><div class="product-body"><span class="tag">${txt(p.cat)}</span><h3>${name}</h3><p>${desc}</p></div></article>`;
    }).join('');
  }

  function renderFilters() {
    const box = document.getElementById('filters');
    const cats = ['all','loin','front','rear','rib'];
    box.innerHTML = cats.map((cat,i) => `<button class="filter${i===0?' active':''}" type="button" data-filter="${cat}">${txt(cat)}</button>`).join('');
    box.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      box.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderProducts(btn.dataset.filter);
      animateVisible(gridChildren());
    }));
  }

  function renderMarkets() {
    const list = document.getElementById('marketList');
    list.innerHTML = markets.map(m => `<div class="market"><b>${lang==='en'?m.en:lang==='pt'?m.pt:m.name}</b><span>${m.region}</span></div>`).join('');
  }

  function gridChildren(){ return Array.from(document.querySelectorAll('.product')); }
  function animateVisible(items) {
    if (!window.gsap) return;
    gsap.fromTo(items, {opacity:0,y:24}, {opacity:1,y:0,duration:.55,stagger:.06,ease:'power2.out',overwrite:true});
  }

  function renderAll() {
    translateStatic();
    renderProcess();
    renderFilters();
    renderProducts();
    renderMarkets();
    document.title = lang === 'en' ? 'Frigochaco — premium digital proposal | Paraguay Meat' : lang === 'pt' ? 'Frigochaco — proposta digital premium | Paraguay Meat' : 'Frigochaco — propuesta digital premium | Paraguay Meat';
  }

  document.querySelectorAll('[data-lang]').forEach(btn => btn.addEventListener('click', () => {
    lang = btn.dataset.lang;
    localStorage.setItem('frigochaco-lang', lang);
    const current = location.pathname;
    let next = current.replace(/\/(es|en|pt)(?=\/|$)/, '/' + lang);
    if (next === current && current.endsWith('/frigochaco-concept/')) next = current + lang + '/';
    if (next !== current) history.replaceState(null, '', next + location.hash);
    renderAll();
  }));

  renderAll();

  const form = document.getElementById('quoteForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    document.getElementById('formSuccess').style.display = 'block';
    form.reset();
  });

  const topbar = document.getElementById('topbar');
  const progress = document.getElementById('progressBar');
  const nav = document.querySelector('.nav');
  const menuToggle = document.getElementById('menuToggle');
  function syncScrollUi(){
    topbar.classList.toggle('scrolled', scrollY > 30);
    document.body.classList.toggle('past-hero', scrollY > innerHeight * .42);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = `${Math.min(100, Math.max(0, scrollY / max * 100))}%`;
  }
  addEventListener('scroll', syncScrollUi, {passive:true});
  syncScrollUi();
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? '×' : '☰';
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded','false');
      menuToggle.textContent='☰';
    }));
  }

  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  }), {threshold:.16});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  const counters = document.querySelectorAll('[data-count]');
  const cio = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const end = +el.dataset.count;
    const start = performance.now();
    const dur = 1300;
    function tick(now){
      const p = Math.min(1,(now-start)/dur);
      const eased = 1 - Math.pow(1-p,3);
      el.textContent = Math.round(end*eased).toLocaleString(lang === 'en' ? 'en-US' : lang === 'pt' ? 'pt-BR' : 'es-PY');
      if(p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    cio.unobserve(el);
  }), {threshold:.35});
  counters.forEach(el => cio.observe(el));

  function setupGsap() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const track = document.getElementById('processTrack');
    const pin = document.getElementById('processPin');
    const distance = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, {x:() => -distance(), ease:'none', scrollTrigger:{trigger:pin,start:'top top',end:() => '+=' + distance(),scrub:1,pin:true,invalidateOnRefresh:true}});
    document.querySelectorAll('.parallax img').forEach(img => {
      gsap.to(img, {yPercent:8, scale:1.03, ease:'none', scrollTrigger:{trigger:img.parentElement,start:'top bottom',end:'bottom top',scrub:1}});
    });
    gsap.from('.hero-content > *', {opacity:0,y:44,duration:1,stagger:.12,ease:'power3.out',delay:.15});
  }
  addEventListener('load', () => setTimeout(setupGsap, 80));

  function heroParticles() {
    const canvas = document.getElementById('heroCanvas');
    const ctx = canvas.getContext('2d');
    let w,h,parts=[],mouse={x:.5,y:.5};
    function resize(){
      const dpr = Math.min(devicePixelRatio||1,2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w*dpr; canvas.height = h*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
      parts = Array.from({length: innerWidth < 700 ? 55 : 105}, () => ({x:Math.random()*w,y:Math.random()*h,z:Math.random()*1+.35,r:Math.random()*1.8+.4,s:Math.random()*.5+.12,o:Math.random()*.5+.15}));
    }
    addEventListener('resize',resize,{passive:true}); resize();
    addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth;mouse.y=e.clientY/innerHeight},{passive:true});
    function draw(){
      ctx.clearRect(0,0,w,h);
      const ox=(mouse.x-.5)*28, oy=(mouse.y-.5)*18;
      for(const p of parts){
        p.y -= p.s; p.x += Math.sin((p.y+p.z*80)*.01)*.16;
        if(p.y < -10) {p.y = h+10; p.x = Math.random()*w;}
        const x=p.x+ox*p.z, y=p.y+oy*p.z;
        ctx.beginPath(); ctx.arc(x,y,p.r*p.z,0,Math.PI*2);
        ctx.fillStyle = p.z>.82 ? `rgba(220,24,52,${p.o})` : `rgba(245,239,231,${p.o*.55})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    draw();
  }
  heroParticles();

  function globe() {
    const canvas = document.getElementById('globeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rot = -1.2, vel = .0035, dragging = false, lastX = 0;
    function resize(){
      const dpr = Math.min(devicePixelRatio||1,2);
      const size = canvas.clientWidth || 500;
      canvas.width = size*dpr; canvas.height = size*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    addEventListener('resize',resize,{passive:true}); resize();
    canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)});
    canvas.addEventListener('pointermove',e=>{if(!dragging)return;rot+=(e.clientX-lastX)*.008;lastX=e.clientX});
    canvas.addEventListener('pointerup',()=>dragging=false);
    function project(lat,lon,r,cx,cy,rotation){
      const la=lat*Math.PI/180, lo=lon*Math.PI/180 + rotation;
      const x=Math.cos(la)*Math.sin(lo), y=Math.sin(la), z=Math.cos(la)*Math.cos(lo);
      return {x:cx+x*r,y:cy-y*r,z};
    }
    function draw(){
      const size=canvas.clientWidth || 500, cx=size/2, cy=size/2, r=size*.39;
      ctx.clearRect(0,0,size,size);
      const grd=ctx.createRadialGradient(cx-r*.25,cy-r*.3,r*.1,cx,cy,r);
      grd.addColorStop(0,'rgba(120,18,32,.55)'); grd.addColorStop(.55,'rgba(16,16,20,.92)'); grd.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.12)'; ctx.lineWidth=1;
      for(let lat=-60;lat<=60;lat+=30){
        ctx.beginPath(); let started=false;
        for(let lon=-180;lon<=180;lon+=4){const p=project(lat,lon,r,cx,cy,rot); if(p.z>-.08){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}}
        ctx.stroke();
      }
      for(let lon=-180;lon<180;lon+=30){
        ctx.beginPath(); let started=false;
        for(let lat=-84;lat<=84;lat+=4){const p=project(lat,lon,r,cx,cy,rot); if(p.z>-.08){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}}
        ctx.stroke();
      }
      for(let i=0;i<420;i++){
        const lat=Math.asin(((i*97)%200)/100-1)*180/Math.PI*.82;
        const lon=((i*223)%360)-180;
        const p=project(lat,lon,r,cx,cy,rot);
        if(p.z>0){ctx.fillStyle=`rgba(245,239,231,${.05+p.z*.18})`;ctx.fillRect(p.x,p.y,1.25,1.25)}
      }
      markets.forEach((m,i)=>{
        const p=project(m.lat,m.lon,r,cx,cy,rot);
        if(p.z>0){
          const pulse=(Math.sin(Date.now()*.004+i)+1)/2;
          ctx.beginPath();ctx.arc(p.x,p.y,4+p.z*2+pulse*1.6,0,Math.PI*2);ctx.fillStyle='rgba(224,25,57,.95)';ctx.fill();
          ctx.beginPath();ctx.arc(p.x,p.y,11+pulse*5,0,Math.PI*2);ctx.strokeStyle=`rgba(224,25,57,${.45*p.z})`;ctx.stroke();
        }
      });
      ctx.strokeStyle='rgba(215,195,164,.42)'; ctx.lineWidth=1.5; ctx.beginPath();ctx.arc(cx,cy,r+2,0,Math.PI*2);ctx.stroke();
      if(!dragging) rot += vel;
      requestAnimationFrame(draw);
    }
    draw();
  }
  globe();
})();
