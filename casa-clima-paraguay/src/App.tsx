import { useEffect, useMemo, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import logo from './media/logo.png';
import calorParaguay from './media/cinematic-calor-paraguay.webp';
import casaModerna from './media/cinematic-casa-moderna.webp';
import interiorFresco from './media/cinematic-interior-fresco.webp';
import oficinaClima from './media/cinematic-oficina-clima.webp';
import heroSoluciones from './media/hero-soluciones.webp';
import vrfLaCosta from './media/vrf-la-costa.webp';
import splitCassette from './media/split-cassette.webp';
import ductoCentral from './media/ducto-central.webp';
import rooftopShopping from './media/rooftop-shopping.webp';
import ventilacionImg from './media/ventilacion.webp';
import presurizacionImg from './media/presurizacion.webp';
import petraIcon from './media/petra-icon.webp';
import paseoGaleria from './media/paseo-galeria.webp';
import sanClemente from './media/san-clemente.webp';
import electropar from './media/electropar.webp';
import asesoramiento from './media/asesoramiento.webp';
import forvnMolas from './media/forvn-molas.webp';

gsap.registerPlugin(ScrollTrigger);

type SolutionKey = 'split' | 'vrf' | 'ductos' | 'rooftop' | 'ventilacion' | 'presurizacion';

type Solution = {
  key: SolutionKey;
  eyebrow: string;
  name: string;
  short: string;
  image: string;
  alt: string;
  application: string;
  capacity: string;
  scale: string;
  features: string[];
  evidence: string;
};

const solutions: Solution[] = [
  {
    key: 'split',
    eyebrow: 'Unidades independientes y modulares',
    name: 'Split, Cassette 360° y Piso-Techo',
    short: 'Soluciones individuales para residencias, oficinas, salones y locales comerciales donde se busca control por ambiente.',
    image: splitCassette,
    alt: 'Esquema oficial de sistemas Split Cassette y Piso Techo de Casa Clima',
    application: 'Residencial · Comercial · Oficinas',
    capacity: 'Se dimensiona según carga térmica; la web oficial no publica modelos ni precios de equipos.',
    scale: 'Ambientes individuales y zonas modulares',
    features: ['Control independiente por ambiente', 'Cassette 360° para distribución uniforme', 'Instalación modular por etapas', 'Aplicable a viviendas, oficinas y locales'],
    evidence: 'Casa Clima presenta esta categoría como parte de sus sistemas reales de climatización.'
  },
  {
    key: 'vrf',
    eyebrow: 'Máxima eficiencia energética',
    name: 'Sistemas VRF Inverter',
    short: 'Volumen de refrigerante variable para adaptar el consumo a la demanda real de cada zona en edificios corporativos, sanitarios y residenciales.',
    image: vrfLaCosta,
    alt: 'Sistema VRF Inverter instalado en Sanatorio La Costa',
    application: 'Corporativo · Salud · Edificios residenciales',
    capacity: 'Capacidad variable según proyecto; referencia oficial: Sanatorio La Costa con sistema VRF Inverter.',
    scale: 'Plantas completas y control zonificado',
    features: ['Zonificación independiente', 'Múltiples unidades interiores conectadas a una red exterior', 'Tecnología inverter', 'Consumo adaptado a demanda real'],
    evidence: 'Obra publicada: Sanatorio La Costa, clínica/hospital.'
  },
  {
    key: 'ductos',
    eyebrow: 'Climatización oculta centralizada',
    name: 'Ductos centrales',
    short: 'Distribución homogénea mediante rejillas y difusores integrados al diseño arquitectónico de grandes superficies.',
    image: ductoCentral,
    alt: 'Esquema oficial de sistemas por ductos centrales en falso techo',
    application: 'Oficinas · Shoppings · Locales · Instituciones',
    capacity: 'Se calcula por volumen, uso y distribución; no se publican capacidades unitarias de catálogo.',
    scale: 'Grandes superficies y plantas libres',
    features: ['Difusión integrada al techo', 'Temperatura homogénea', 'Estética arquitectónica limpia', 'Apto para zonificación'],
    evidence: 'Categoría publicada dentro de las soluciones técnicas oficiales.'
  },
  {
    key: 'rooftop',
    eyebrow: 'Gran tonelaje comercial',
    name: 'Compactos / Rooftop',
    short: 'Unidades autocontenidas de alta capacidad instaladas exteriormente para climatizar grandes volúmenes comerciales e institucionales.',
    image: rooftopShopping,
    alt: 'Sistema Compacto Rooftop en Shopping del Este',
    application: 'Shoppings · Comercios · Industria · Grandes superficies',
    capacity: 'Referencia verificada: 6.120.000 BTU/h registrados en Shopping del Este.',
    scale: 'Grandes volúmenes y áreas comunes',
    features: ['Equipamiento exterior autocontenido', 'Alta capacidad por sistema', 'Adecuado para áreas comunes', 'Mantenimiento centralizado'],
    evidence: 'Obra publicada: Shopping del Este, Ciudad del Este.'
  },
  {
    key: 'ventilacion',
    eyebrow: 'Aire en movimiento',
    name: 'Ventilación mecánica y extracción',
    short: 'Renovación, extracción e inyección de aire para subsuelos, depósitos, cocinas, plantas industriales y ambientes críticos.',
    image: ventilacionImg,
    alt: 'Esquema oficial de ventilación mecánica y extracción',
    application: 'Subsuelos · Logística · Industria · Cocinas · Salud',
    capacity: 'Se define por renovaciones de aire, volumen y normativa aplicable al proyecto.',
    scale: 'Ambientes donde la ventilación natural no es suficiente',
    features: ['Extracción de aire caliente o contaminado', 'Inyección controlada de aire fresco', 'Aplicación en estacionamientos y subsuelos', 'Filtrado para áreas sensibles'],
    evidence: 'Área técnica publicada por Casa Clima dentro de sus soluciones integrales.'
  },
  {
    key: 'presurizacion',
    eyebrow: 'Protección de vías de evacuación',
    name: 'Presurización de escaleras',
    short: 'Inyección de aire a presión positiva para contribuir al control de humo en escaleras de emergencia de edificios en altura.',
    image: presurizacionImg,
    alt: 'Esquema técnico oficial de presurización de escaleras de emergencia',
    application: 'Edificios en altura · Residencial · Corporativo · Institucional',
    capacity: 'Se calcula según caja de escalera, puertas, fugas y criterios de diseño del proyecto.',
    scale: 'Sistemas de seguridad y evacuación',
    features: ['Activación por detección', 'Sobrepresión continua', 'Control de humo en recintos de emergencia', 'Integración con sistemas de seguridad'],
    evidence: 'Obra publicada: Edificio Petra Icon, Asunción.'
  }
];

const chapters = [
  {
    kicker: '01 · Exterior',
    title: 'El calor paraguayo exige ingeniería',
    text: 'Radiación solar, humedad y grandes superficies vidriadas convierten el confort en un cálculo técnico, no en una improvisación.',
    image: calorParaguay,
    alt: 'Paisaje urbano de Paraguay con vegetación tropical bajo un sol intenso',
    tone: 'warm'
  },
  {
    kicker: '02 · Transición',
    title: 'La arquitectura se prepara para recibirte',
    text: 'Una vivienda contemporánea puede conservar su estética mientras integra climatización eficiente, control por zonas y una envolvente pensada para el clima.',
    image: casaModerna,
    alt: 'Vivienda moderna en Paraguay al atardecer con interior fresco iluminado en azul',
    tone: 'neutral'
  },
  {
    kicker: '03 · Interior residencial',
    title: 'El frescor se siente antes de verse',
    text: 'Cortinas suaves, aire silencioso y temperatura estable. El confort real aparece cuando el sistema trabaja sin imponerse en la escena.',
    image: interiorFresco,
    alt: 'Interior luminoso de vivienda climatizada con cortinas moviéndose suavemente',
    tone: 'cool'
  },
  {
    kicker: '04 · Oficinas y comercios',
    title: 'El confort también sostiene la productividad',
    text: 'En oficinas, locales y áreas comunes, la climatización debe equilibrar personas, iluminación, equipamiento y horarios de uso sin perder eficiencia.',
    image: oficinaClima,
    alt: 'Oficina premium con difusores de climatización integrados en el techo',
    tone: 'cool'
  },
  {
    kicker: '05 · Grandes instalaciones',
    title: 'Cuando la escala crece, la precisión manda',
    text: 'VRF, ductos centrales, rooftop, ventilación y presurización: Casa Clima trabaja sistemas para proyectos residenciales, comerciales, industriales e institucionales.',
    image: heroSoluciones,
    alt: 'Esquema técnico de climatización y ventilación de Casa Clima',
    tone: 'technical'
  },
  {
    kicker: '06 · Eficiencia',
    title: 'Menos consumo visible, más bienestar diario',
    text: 'La selección correcta de capacidad, tecnología y distribución evita sobredimensionar equipos y ayuda a controlar el consumo eléctrico durante toda la vida útil.',
    image: rooftopShopping,
    alt: 'Equipos compactos rooftop en una obra comercial de gran escala',
    tone: 'technical'
  }
];

const projects = [
  { name: 'Shopping del Este', place: 'Ciudad del Este · Alto Paraná', system: 'Compacto Rooftop', capacity: '6.120.000 BTU/h', image: rooftopShopping },
  { name: 'Edificio Petra Icon', place: 'Asunción', system: 'Presurización de escaleras', capacity: 'Obra publicada', image: petraIcon },
  { name: 'Paseo La Galería', place: 'Asunción', system: 'Aire centralizado', capacity: 'Comercial', image: paseoGaleria },
  { name: 'Edificio San Clemente', place: 'Santa Teresa, Asunción', system: 'Split + presurización + ventilación', capacity: '1.800.000 BTU', image: sanClemente },
  { name: 'Electropar', place: 'Planta logística', system: 'Ventilación mecánica / extracción', capacity: 'Industrial', image: electropar },
  { name: 'Sanatorio La Costa', place: 'Clínica / hospital', system: 'VRF Inverter', capacity: 'Obra publicada', image: vrfLaCosta }
];

const btuSteps = [9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000, 72000, 96000, 120000];

function formatNumber(value: number, suffix = '') {
  return `${new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 }).format(value)}${suffix}`;
}

function capacityLabel(btu: number) {
  const standard = btuSteps.find((step) => btu <= step);
  if (standard) return `${formatNumber(standard)} BTU/h aprox.`;
  return `${formatNumber(Math.ceil(btu / 12000) * 12000)} BTU/h aprox.`;
}

function scrollToId(id: string) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

function numericInputValue(value: number) {
  return Number.isFinite(value) ? value : '';
}

function readNumericInput(value: string) {
  return value === '' ? Number.NaN : Number(value);
}

function Header() {
  const [open, setOpen] = useState(false);
  const links = [
    ['Recorrido', 'recorrido'],
    ['Soluciones', 'soluciones'],
    ['Calculadora', 'calculadora'],
    ['Consumo', 'consumo'],
    ['Proyectos', 'proyectos'],
    ['Contacto', 'contacto']
  ];
  return (
    <header className="topbar">
      <a className="brand" href="#inicio" aria-label="Ir al inicio">
        <span className="brand-mark"><img src={logo} alt="Casa Clima E.A.S." /></span>
        <span className="brand-copy"><b>Casa Clima</b><small>Propuesta conceptual</small></span>
      </a>
      <nav className={open ? 'nav open' : 'nav'} aria-label="Principal">
        {links.map(([label, id]) => (
          <button key={id} type="button" onClick={() => { setOpen(false); scrollToId(id); }}>{label}</button>
        ))}
      </nav>
      <div className="header-actions">
        <a className="header-cta" href="#contacto" onClick={(e) => { e.preventDefault(); scrollToId('contacto'); }}>Solicitar asesoramiento</a>
        <button className="menu-button" type="button" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <div className="hero-scroll" id="inicio">
      <section className="hero-sticky" aria-label="Presentación cinematográfica">
        <div className="hero-scene scene-hot"><img src={calorParaguay} alt="" /></div>
        <div className="hero-scene scene-home"><img src={casaModerna} alt="" /></div>
        <div className="hero-scene scene-cool"><img src={interiorFresco} alt="" /></div>
        <div className="thermal-layer" aria-hidden="true" />
        <div className="hero-content">
          <p className="eyebrow">Climatización · Ventilación · Presurización</p>
          <h1>El clima perfecto comienza aquí.</h1>
          <p className="hero-lead">Tecnología y confort para transformar cada espacio.</p>
          <div className="hero-buttons">
            <button className="btn primary" type="button" onClick={() => scrollToId('recorrido')}>Descubre nuestras soluciones</button>
            <button className="btn glass" type="button" onClick={() => scrollToId('calculadora')}>Encuentra tu aire ideal</button>
          </div>
        </div>
        <div className="hero-proof" aria-label="Datos verificados de Casa Clima">
          <div><b>+500</b><span>obras registradas</span></div>
          <div><b>+144 millones</b><span>BTU/h en proyectos</span></div>
          <div><b>Paraguay</b><span>cobertura nacional</span></div>
        </div>
        <div className="scene-caption caption-1">Calor extremo · exterior</div>
        <div className="scene-caption caption-2">Arquitectura preparada</div>
        <div className="scene-caption caption-3">Interior climatizado</div>
        <button className="scroll-cue" type="button" onClick={() => scrollToId('recorrido')} aria-label="Bajar al recorrido"><span /></button>
      </section>
    </div>
  );
}

function Intro() {
  return (
    <section className="intro-section light-section" id="recorrido">
      <div className="intro-grid">
        <div className="reveal">
          <p className="eyebrow blue">Concepto cinematográfico</p>
          <h2>Una experiencia que contrasta calor, aire y bienestar.</h2>
        </div>
        <div className="intro-copy reveal">
          <p>La web actual de Casa Clima ya comunica una empresa técnica con más de 500 obras y sistemas de climatización, ventilación y presurización. Esta propuesta convierte esa evidencia en una narrativa inmersiva: el visitante atraviesa el calor exterior, entra en un espacio climatizado y comprende por qué cada sistema se selecciona mediante ingeniería.</p>
          <p>Los datos comerciales, servicios, capacidades de obra y categorías de sistemas proceden del sitio público de Casa Clima. La presentación es conceptual y no representa una web oficial activa.</p>
        </div>
      </div>
    </section>
  );
}

function Journey() {
  return (
    <section className="journey" aria-label="Narrativa visual interactiva">
      {chapters.map((chapter, index) => (
        <article className={`chapter tone-${chapter.tone}`} key={chapter.title}>
          <figure className="chapter-media">
            <img src={chapter.image} alt={chapter.alt} loading={index < 2 ? 'eager' : 'lazy'} />
          </figure>
          <div className="chapter-shade" />
          <div className="chapter-copy reveal">
            <span>{chapter.kicker}</span>
            <h3>{chapter.title}</h3>
            <p>{chapter.text}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

function Solutions() {
  const [activeKey, setActiveKey] = useState<SolutionKey>('vrf');
  const active = solutions.find((item) => item.key === activeKey) ?? solutions[0];
  return (
    <section className="solutions-section dark-section" id="soluciones">
      <div className="section-heading reveal">
        <p className="eyebrow cyan">Catálogo de soluciones reales</p>
        <h2>No es una tienda de equipos. Es ingeniería aplicada al espacio.</h2>
        <p>La web oficial de Casa Clima no publica un catálogo minorista con marcas, modelos ni precios. Por eso esta propuesta organiza las categorías reales de sistemas que la empresa sí comunica: split, VRF, ductos, rooftop, ventilación y presurización.</p>
      </div>
      <div className="solution-selector reveal" role="tablist" aria-label="Categorías de soluciones">
        {solutions.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={activeKey === item.key} className={activeKey === item.key ? 'active' : ''} onClick={() => setActiveKey(item.key)}>
            {item.name}
          </button>
        ))}
      </div>
      <div className="solution-stage reveal">
        <figure>
          <img src={active.image} alt={active.alt} loading="lazy" />
          <figcaption>{active.evidence}</figcaption>
        </figure>
        <div className="solution-detail">
          <p className="eyebrow cyan">{active.eyebrow}</p>
          <h3>{active.name}</h3>
          <p>{active.short}</p>
          <dl>
            <div><dt>Aplicación</dt><dd>{active.application}</dd></div>
            <div><dt>Capacidad</dt><dd>{active.capacity}</dd></div>
            <div><dt>Escala</dt><dd>{active.scale}</dd></div>
          </dl>
          <ul>
            {active.features.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>
          <div className="detail-actions">
            <button className="btn primary" type="button" onClick={() => scrollToId('calculadora')}>Calcular necesidad</button>
            <a className="btn ghost" href="https://casaclima.com.py/es/soluciones" target="_blank" rel="noreferrer">Fuente oficial</a>
          </div>
        </div>
      </div>
      <div className="comparison-wrap reveal">
        <h3>Comparación orientativa de sistemas</h3>
        <div className="comparison-table" role="table" aria-label="Comparación de sistemas">
          <div role="row" className="table-head"><span>Sistema</span><span>Residencial</span><span>Comercial</span><span>Corporativo</span><span>Industrial</span></div>
          {[
            ['Split / Cassette / Piso-Techo', '●', '●', '○', '—'],
            ['VRF Inverter', '●', '●', '●', '○'],
            ['Ductos centrales', '○', '●', '●', '●'],
            ['Compactos Rooftop', '—', '●', '○', '●'],
            ['Ventilación mecánica', '○', '●', '●', '●'],
            ['Presurización de escaleras', '●', '●', '●', '●']
          ].map((row) => (
            <div role="row" key={row[0]}>{row.map((cell, i) => <span key={`${row[0]}-${i}`} className={cell === '●' ? 'yes' : cell === '○' ? 'maybe' : ''}>{cell}</span>)}</div>
          ))}
        </div>
        <p className="table-note">● altamente indicado · ○ aplicable según diseño · — no habitual. Matriz orientativa basada en la comparativa publicada por Casa Clima.</p>
      </div>
    </section>
  );
}

type ClimateForm = {
  area: number;
  height: number;
  people: number;
  room: string;
  sun: string;
  windows: string;
  insulation: string;
  city: string;
  usage: string;
};

function calculateClimate(form: ClimateForm) {
  const valid = [form.area, form.height, form.people].every(Number.isFinite) && form.area > 0 && form.height > 0 && form.people > 0;
  if (!valid) {
    return { btu: 0, recommended: 'Completa los datos numéricos', systems: ['Introduce superficie, altura y ocupación para calcular.'], valid: false };
  }
  const roomFactor: Record<string, number> = {
    dormitorio: 0.92,
    living: 1,
    oficina: 1.08,
    local: 1.16,
    cocina: 1.25,
    industrial: 1.22
  };
  const sunFactor: Record<string, number> = { baja: 0.92, media: 1, alta: 1.16, directa: 1.28 };
  const windowAdd: Record<string, number> = { pocas: 400, medianas: 1200, grandes: 2400, vidriado: 3800 };
  const insulationFactor: Record<string, number> = { bueno: 0.9, medio: 1, deficiente: 1.18 };
  const usageFactor = form.usage === 'comercial' ? 1.14 : 1;
  const volumeFactor = Math.max(0.9, form.height / 2.6);
  const peopleLoad = Math.max(0, form.people - 2) * 550;
  const raw = (form.area * 560 * volumeFactor + peopleLoad + windowAdd[form.windows]) * roomFactor[form.room] * sunFactor[form.sun] * insulationFactor[form.insulation] * usageFactor;
  const btu = Math.ceil(raw / 500) * 500;
  const recommended = capacityLabel(btu);
  const systems = btu <= 24000 && form.usage === 'residencial'
    ? ['Split de pared inverter', 'Evaluar multisplit si hay varias habitaciones']
    : btu <= 60000
      ? ['Split cassette o piso-techo', 'Multisplit o sistema VRF según distribución']
      : form.usage === 'comercial'
        ? ['Ductos centrales o VRF', 'Compacto Rooftop para grandes volúmenes']
        : ['Sistema VRF Inverter', 'Ductos centrales con zonificación'];
  return { btu, recommended, systems, valid: true };
}

function ClimateCalculator() {
  const [form, setForm] = useState<ClimateForm>({ area: 42, height: 2.7, people: 3, room: 'living', sun: 'media', windows: 'medianas', insulation: 'medio', city: 'Asunción', usage: 'residencial' });
  const result = useMemo(() => calculateClimate(form), [form]);
  const update = (key: keyof ClimateForm, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const whatsappText = encodeURIComponent(`Hola Casa Clima, quisiera una evaluación técnica orientativa. Espacio: ${form.area} m², altura ${form.height} m, ${form.people} personas, uso ${form.usage}, ubicación ${form.city}. Estimación de la demo: ${formatNumber(result.btu)} BTU/h.`);
  return (
    <section className="calculator-section light-section" id="calculadora">
      <div className="section-heading reveal">
        <p className="eyebrow blue">Herramienta interactiva</p>
        <h2>Encuentra el aire acondicionado perfecto para tu espacio.</h2>
        <p>Introduce las condiciones principales y obtén una estimación orientativa de carga térmica en BTU/h. La selección definitiva requiere evaluación técnica profesional.</p>
      </div>
      <div className="calculator-grid reveal">
        <form className="calculator-form" aria-label="Calculadora de climatización">
          <div className="field-row">
            <label>Superficie (m²)<input type="number" min="5" max="5000" value={numericInputValue(form.area)} onChange={(e) => update('area', readNumericInput(e.target.value))} /></label>
            <label>Altura del techo (m)<input type="number" step="0.1" min="2.2" max="8" value={numericInputValue(form.height)} onChange={(e) => update('height', readNumericInput(e.target.value))} /></label>
          </div>
          <div className="field-row">
            <label>Número de personas<input type="number" min="1" max="500" value={numericInputValue(form.people)} onChange={(e) => update('people', readNumericInput(e.target.value))} /></label>
            <label>Tipo de estancia<select value={form.room} onChange={(e) => update('room', e.target.value)}>
              <option value="dormitorio">Dormitorio</option><option value="living">Living / estar</option><option value="oficina">Oficina</option><option value="local">Local comercial</option><option value="cocina">Cocina / alta carga interna</option><option value="industrial">Área industrial</option>
            </select></label>
          </div>
          <div className="field-row">
            <label>Exposición solar<select value={form.sun} onChange={(e) => update('sun', e.target.value)}>
              <option value="baja">Baja / sombreado</option><option value="media">Media</option><option value="alta">Alta</option><option value="directa">Sol directo gran parte del día</option>
            </select></label>
            <label>Ventanas<select value={form.windows} onChange={(e) => update('windows', e.target.value)}>
              <option value="pocas">Pocas o pequeñas</option><option value="medianas">Medianas</option><option value="grandes">Grandes</option><option value="vidriado">Paño vidriado importante</option>
            </select></label>
          </div>
          <div className="field-row">
            <label>Aislamiento<select value={form.insulation} onChange={(e) => update('insulation', e.target.value)}>
              <option value="bueno">Bueno</option><option value="medio">Medio</option><option value="deficiente">Deficiente</option>
            </select></label>
            <label>Ubicación en Paraguay<input value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="Asunción, Ciudad del Este…" /></label>
          </div>
          <div className="usage-toggle" role="radiogroup" aria-label="Tipo de uso">
            {['residencial', 'comercial'].map((usage) => (
              <button
                key={usage}
                type="button"
                role="radio"
                data-usage={usage}
                tabIndex={form.usage === usage ? 0 : -1}
                aria-checked={form.usage === usage}
                className={form.usage === usage ? 'active' : ''}
                onClick={() => update('usage', usage)}
                onKeyDown={(event) => {
                  if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                  event.preventDefault();
                  const options = ['residencial', 'comercial'];
                  const currentIndex = options.indexOf(form.usage);
                  const nextIndex = event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? options.length - 1
                      : (currentIndex + (event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
                  const next = options[nextIndex];
                  update('usage', next);
                  requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-usage="${next}"]`)?.focus());
                }}
              >
                {usage === 'residencial' ? 'Uso residencial' : 'Uso comercial'}
              </button>
            ))}
          </div>
        </form>
        <aside className="calculator-result" aria-live="polite">
          <span>Estimación orientativa</span>
          <strong>{result.valid ? `${formatNumber(result.btu)} BTU/h` : 'Datos incompletos'}</strong>
          <p>{result.valid ? <>Capacidad comercial aproximada de referencia: <b>{result.recommended}</b>.</> : 'Introduce valores numéricos válidos para obtener una estimación.'}</p>
          <div>
            <h3>Soluciones compatibles del catálogo</h3>
            <ul>{result.systems.map((system) => <li key={system}>{system}</li>)}</ul>
          </div>
          <small>La estimación usa factores orientativos por superficie, volumen, ocupación, sol, ventanas, aislamiento y uso. No reemplaza cálculo térmico profesional ni evaluación en sitio.</small>
          {result.valid ? (
            <a className="btn primary full" href={`https://wa.me/595971138553?text=${whatsappText}`} target="_blank" rel="noreferrer">Preparar solicitud por WhatsApp</a>
          ) : (
            <button className="btn primary full" type="button" disabled>Completa los datos para preparar WhatsApp</button>
          )}
          <p className="microcopy">Se abre WhatsApp con el mensaje preparado; nada se envía hasta que el usuario lo confirme.</p>
        </aside>
      </div>
    </section>
  );
}

type EnergyForm = {
  hours: number;
  days: number;
  powerA: number;
  powerB: number;
  tariff: number;
  techA: string;
  techB: string;
};

function EnergySimulator() {
  const [form, setForm] = useState<EnergyForm>({ hours: 8, days: 30, powerA: 1.4, powerB: 1.4, tariff: 730, techA: 'convencional', techB: 'inverter' });
  const factors: Record<string, number> = { convencional: 0.95, inverter: 0.74, vrf: 0.7 };
  const labels: Record<string, string> = { convencional: 'Convencional / velocidad fija', inverter: 'Inverter', vrf: 'VRF / modular' };
  const update = (key: keyof EnergyForm, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const valid = [form.hours, form.days, form.powerA, form.powerB, form.tariff].every(Number.isFinite) && form.hours > 0 && form.days > 0 && form.powerA > 0 && form.powerB > 0 && form.tariff > 0;
  const calc = (power: number, tech: string) => {
    const kwh = power * factors[tech] * form.hours * form.days;
    return { kwh, cost: kwh * form.tariff };
  };
  const a = calc(form.powerA, form.techA);
  const b = calc(form.powerB, form.techB);
  const saving = a.cost - b.cost;
  const savingPct = a.cost > 0 ? (saving / a.cost) * 100 : 0;
  return (
    <section className="energy-section dark-section" id="consumo">
      <div className="section-heading reveal">
        <p className="eyebrow cyan">Simulador de consumo energético</p>
        <h2>Compara escenarios antes de decidir.</h2>
        <p>Los resultados dependen del uso real, carga térmica, temperatura elegida y régimen de funcionamiento. Utilízalo como comparación orientativa configurable, no como garantía de ahorro.</p>
      </div>
      <div className="energy-grid reveal">
        <form className="energy-form">
          <div className="field-row">
            <label>Horas por día<input type="number" min="1" max="24" value={numericInputValue(form.hours)} onChange={(e) => update('hours', readNumericInput(e.target.value))} /></label>
            <label>Días al mes<input type="number" min="1" max="31" value={numericInputValue(form.days)} onChange={(e) => update('days', readNumericInput(e.target.value))} /></label>
          </div>
          <label>Tarifa eléctrica (Gs/kWh)<input type="number" min="1" value={numericInputValue(form.tariff)} onChange={(e) => update('tariff', readNumericInput(e.target.value))} /></label>
          <div className="equipment-compare">
            <fieldset>
              <legend>Equipo A</legend>
              <label>Potencia eléctrica (kW)<input type="number" step="0.1" min="0.2" value={numericInputValue(form.powerA)} onChange={(e) => update('powerA', readNumericInput(e.target.value))} /></label>
              <label>Tecnología<select value={form.techA} onChange={(e) => update('techA', e.target.value)}><option value="convencional">Convencional</option><option value="inverter">Inverter</option><option value="vrf">VRF / modular</option></select></label>
            </fieldset>
            <fieldset>
              <legend>Equipo B</legend>
              <label>Potencia eléctrica (kW)<input type="number" step="0.1" min="0.2" value={numericInputValue(form.powerB)} onChange={(e) => update('powerB', readNumericInput(e.target.value))} /></label>
              <label>Tecnología<select value={form.techB} onChange={(e) => update('techB', e.target.value)}><option value="convencional">Convencional</option><option value="inverter">Inverter</option><option value="vrf">VRF / modular</option></select></label>
            </fieldset>
          </div>
        </form>
        <div className="energy-results" aria-live="polite">
          <div className="energy-card">
            <span>{labels[form.techA]}</span><b>{valid ? `${formatNumber(a.kwh)} kWh/mes` : '—'}</b><strong>{valid ? formatNumber(a.cost, ' Gs') : 'Datos incompletos'}</strong>
          </div>
          <div className="energy-card highlighted">
            <span>{labels[form.techB]}</span><b>{valid ? `${formatNumber(b.kwh)} kWh/mes` : '—'}</b><strong>{valid ? formatNumber(b.cost, ' Gs') : 'Datos incompletos'}</strong>
          </div>
          <div className="saving-panel">
            <span>Diferencia estimada B frente a A</span>
            <strong>{valid ? `${saving >= 0 ? 'Ahorro' : 'Coste adicional'} de ${formatNumber(Math.abs(saving), ' Gs/mes')}` : 'Completa los datos numéricos'}</strong>
            <p>{valid ? `${formatNumber(Math.abs(savingPct))}% ${saving >= 0 ? 'menos' : 'más'} en este escenario simplificado.` : 'Introduce potencia, uso y tarifa válidos para comparar.'}</p>
          </div>
          <small>Factores simplificados: convencional 0,95 · inverter 0,74 · VRF/modular 0,70 sobre potencia nominal. Son parámetros de demostración configurables y no constituyen una promesa de eficiencia.</small>
        </div>
      </div>
    </section>
  );
}

function Services() {
  const services = [
    ['01', 'Asesoramiento técnico y relevamiento', 'Evaluación de planos o inspección en sitio para dimensionar capacidad, trazado y distribución de aire.'],
    ['02', 'Provisión de equipos y selección tecnológica', 'Suministro de sistemas split, VRF inverter, ductos, compactos rooftop, ventilación y presurización.'],
    ['03', 'Instalación y asistencia en obra', 'Montaje de unidades, conductos, cañerías e interconexión bajo supervisión técnica.'],
    ['04', 'Puesta en marcha y balanceo', 'Pruebas operativas, ajuste del sistema y verificación de funcionamiento.'],
    ['05', 'Postventa y mantenimiento', 'Mantenimientos preventivos y correctivos para preservar eficiencia y continuidad operativa.']
  ];
  return (
    <section className="services-section light-section" id="servicios">
      <div className="services-layout">
        <div className="services-copy reveal">
          <p className="eyebrow blue">Servicios e instalaciones</p>
          <h2>Del anteproyecto a la puesta en marcha.</h2>
          <p>Casa Clima comunica una estructura operativa para acompañar a constructoras, arquitectos y desarrolladores: relevamiento, ingeniería, suministro, montaje, pruebas y soporte postventa.</p>
          <figure className="service-photo">
            <img src={asesoramiento} alt="Asesoramiento y relevamiento técnico HVAC de Casa Clima" loading="lazy" />
            <figcaption>Imagen pública de la web oficial · referencia de servicio</figcaption>
          </figure>
        </div>
        <div className="service-timeline reveal">
          {services.map(([number, title, text]) => (
            <article key={number}>
              <span>{number}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </div>
      <div className="installation-strip reveal">
        <img src={forvnMolas} alt="Instalación y supervisión de sistemas HVAC en Edificio Forvn Molas" loading="lazy" />
        <div>
          <span>Obra publicada</span>
          <h3>Edificio Forvn Molas · Supervisión e instalación HVAC</h3>
          <p>La sección utiliza imágenes públicas de obras reales publicadas por Casa Clima, evitando presentar fotografías genéricas como instalaciones propias.</p>
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section className="projects-section dark-section" id="proyectos">
      <div className="section-heading reveal">
        <p className="eyebrow cyan">Evidencia de obra</p>
        <h2>Proyectos que convierten la promesa en referencia técnica.</h2>
      </div>
      <div className="projects-rail reveal">
        {projects.map((project) => (
          <article key={project.name}>
            <img src={project.image} alt={`${project.name} - proyecto de Casa Clima`} loading="lazy" />
            <div>
              <span>{project.place}</span>
              <h3>{project.name}</h3>
              <p>{project.system}</p>
              <b>{project.capacity}</b>
            </div>
          </article>
        ))}
      </div>
      <div className="source-note reveal">
        Datos e imágenes de referencia obtenidos de páginas públicas de casaclima.com.py. La propuesta no modifica ni representa el sitio oficial.
      </div>
    </section>
  );
}

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <section className="contact-section light-section" id="contacto">
      <div className="contact-grid">
        <div className="contact-copy reveal">
          <p className="eyebrow blue">Captación de clientes</p>
          <h2>Hablemos de tu próximo proyecto.</h2>
          <p>La propuesta integra solicitud de presupuesto, consulta de disponibilidad, calculadora de climatización y canales comerciales verificados de Casa Clima.</p>
          <div className="contact-facts">
            <div><b>Dirección</b><span>Avda. Madame Lynch c/ Rio Paraguay, Asunción</span></div>
            <div><b>Teléfono / WhatsApp</b><span>+595 971 138 553</span></div>
            <div><b>Email</b><span>info@casaclima.com.py</span></div>
            <div><b>Web oficial</b><span>casaclima.com.py</span></div>
          </div>
        </div>
        <form className="contact-form reveal" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <h3>Solicitud de presupuesto</h3>
          <div className="field-row">
            <label>Nombre<input required name="nombre" autoComplete="name" /></label>
            <label>Teléfono / WhatsApp<input required name="telefono" autoComplete="tel" /></label>
          </div>
          <label>Tipo de proyecto<select name="tipo"><option>Residencial</option><option>Comercial</option><option>Corporativo</option><option>Industrial</option><option>Salud / institucional</option></select></label>
          <label>Área de interés<select name="interes"><option>Climatización</option><option>Ventilación mecánica</option><option>Presurización de escaleras</option><option>Mantenimiento / postventa</option><option>Consulta técnica general</option></select></label>
          <label>Descripción del proyecto<textarea required name="mensaje" placeholder="Ubicación, superficie, etapa de obra y necesidad principal…" /></label>
          <button className="btn primary full" type="submit">Simular solicitud de presupuesto</button>
          {sent && <output className="form-success">Solicitud simulada. Ningún dato fue enviado ni almacenado.</output>}
          <small>Modo demostración: este formulario no contacta con la empresa. Para contacto real se muestran únicamente los canales públicos oficiales.</small>
        </form>
      </div>
    </section>
  );
}

function FloatingWhatsApp() {
  const text = encodeURIComponent('Hola Casa Clima, vi una propuesta conceptual y quisiera hacer una consulta técnica.');
  return <a className="floating-whatsapp" href={`https://wa.me/595971138553?text=${text}`} target="_blank" rel="noreferrer" aria-label="Abrir WhatsApp de Casa Clima">WhatsApp</a>;
}

export default function App() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const ctx = gsap.context(() => {
      gsap.timeline({
        scrollTrigger: { trigger: '.hero-scroll', start: 'top top', end: 'bottom bottom', scrub: 1 }
      })
        .to('.scene-hot', { opacity: 0, scale: 1.05, duration: 1 }, 0.25)
        .fromTo('.scene-home', { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1 }, 0.25)
        .to('.caption-1', { opacity: 0, y: -20, duration: 0.4 }, 0.35)
        .fromTo('.caption-2', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, 0.55)
        .to('.scene-home', { opacity: 0, scale: 1.04, duration: 1 }, 1.35)
        .fromTo('.scene-cool', { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1 }, 1.35)
        .to('.caption-2', { opacity: 0, y: -20, duration: 0.4 }, 1.45)
        .fromTo('.caption-3', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, 1.72)
        .fromTo('.thermal-layer', { opacity: 0.55 }, { opacity: 0.05, duration: 2 }, 0);

      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.fromTo(el, { y: 54, opacity: 0 }, {
          y: 0,
          opacity: 1,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 82%', once: true }
        });
      });

      gsap.utils.toArray<HTMLElement>('.chapter').forEach((chapter) => {
        const img = chapter.querySelector('img');
        const copy = chapter.querySelector('.chapter-copy');
        if (img) {
          gsap.fromTo(img, { yPercent: -8, scale: 1.1 }, {
            yPercent: 8,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true }
          });
        }
        if (copy) {
          gsap.fromTo(copy, { opacity: 0.2, y: 80 }, {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: chapter, start: 'top 62%', end: 'center center', scrub: true }
          });
        }
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Intro />
        <Journey />
        <Solutions />
        <ClimateCalculator />
        <EnergySimulator />
        <Services />
        <Projects />
        <Contact />
      </main>
      <FloatingWhatsApp />
      <div className="demo-note">Propuesta conceptual no oficial desarrollada por <b>KUARIVO</b>. Basada en información pública de Casa Clima; no contacta ni representa a la empresa.</div>
      <footer>
        <span>© 2026 · Propuesta conceptual Casa Clima Paraguay</span>
        <span>Demo independiente · noindex · datos comerciales verificados en casaclima.com.py</span><span className="seo-line">Aire acondicionado Paraguay · Aire acondicionado Asunción · Aires acondicionados inverter Paraguay · Instalación de aire acondicionado · Climatización residencial y comercial · Calculadora de BTU · Venta de aire acondicionado Paraguay</span>
      </footer>
    </>
  );
}
