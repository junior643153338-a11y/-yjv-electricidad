import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';

const whatsappNumber='595981987605';

type SimState={
 building:string;area:number;floors:number;ceiling:number;occupants:number;location:string;solar:string;hours:number;ventilation:string;existing:string;budget:string;name:string;email:string;phone:string;
};
const initialSim:SimState={building:'corporativo',area:800,floors:3,ceiling:3.2,occupants:80,location:'Asunción',solar:'media',hours:10,ventilation:'estandar',existing:'ninguna',budget:'a-definir',name:'',email:'',phone:''};
const buildingLabels:Record<string,string>={corporativo:'Edificio corporativo',comercial:'Comercio / retail',industrial:'Industrial / producción',salud:'Salud / laboratorio',educativo:'Educación / institución',hotel:'Hotelería / gastronomía',residencial:'Residencial colectivo'};
const solarLabels:Record<string,string>={baja:'Baja exposición solar',media:'Exposición solar media',alta:'Alta exposición solar'};
const ventilationLabels:Record<string,string>={estandar:'Ventilación estándar',alta:'Alta renovación de aire',critica:'Ventilación crítica / industrial'};
const existingLabels:Record<string,string>={ninguna:'Sin sistema central',split:'Equipos split existentes',vrf:'Sistema VRF/VRV existente',chiller:'Agua helada / chiller existente',ventilacion:'Solo ventilación mecánica'};
const budgetLabels:Record<string,string>={'a-definir':'Presupuesto por definir','faseado':'Inversión faseada','eficiencia':'Prioridad en eficiencia','capacidad':'Prioridad en capacidad y redundancia'};

function calculateHVAC(s:SimState){
 const base:Record<string,number>={corporativo:145,comercial:185,industrial:115,salud:165,educativo:135,hotel:155,residencial:120};
 const solarFactor=s.solar==='alta'?1.13:s.solar==='baja'?0.94:1;
 const heightFactor=Math.min(1.28,Math.max(.9,s.ceiling/2.8));
 const scheduleFactor=s.hours>=18?1.14:s.hours>=12?1.06:.96;
 const ventilationFactor=s.ventilation==='critica'?1.22:s.ventilation==='alta'?1.1:1;
 const envelope=Math.max(60,s.area)*(base[s.building]||140)/1000;
 const people=s.occupants*0.115;
 const kw=(envelope+people)*solarFactor*heightFactor*scheduleFactor*ventilationFactor;
 const low=kw*.82, high=kw*1.22;
 let systems:string[];
 if(kw<28)systems=['Multi-split / comercial ligero','VRF compacto','Ventilación dedicada'];
 else if(kw<85)systems=['Sistema VRF/VRV zonificado','Unidades rooftop puntuales','Ventilación mecánica equilibrada'];
 else if(kw<240)systems=['VRF por zonas o plantas','Agua helada con fan-coils/AHU','Gestión centralizada y ventilación'];
 else systems=['Planta de agua helada / chillers','Unidades de manejo de aire','Ventilación industrial y control centralizado'];
 if(s.building==='industrial'&&systems.indexOf('Ventilación industrial y extracción específica')===-1)systems.push('Ventilación industrial y extracción específica');
 if(s.existing==='chiller'&&!systems.some(x=>x.toLowerCase().includes('agua helada')))systems.unshift('Optimización de planta de agua helada');
 return {kw,low,high,btu:kw*3412.142,btuLow:low*3412.142,btuHigh:high*3412.142,systems};
}

function summaryLines(s:SimState,r:ReturnType<typeof calculateHVAC>){
 return [
  'RESUMEN TÉCNICO PRELIMINAR HVAC',
  'Propuesta conceptual G&C Climatización — resultado orientativo',
  '',
  `Tipo de edificio: ${buildingLabels[s.building]}`,
  `Superficie total: ${s.area} m² · Plantas: ${s.floors} · Altura de techos: ${s.ceiling} m`,
  `Ocupantes estimados: ${s.occupants} · Ubicación: ${s.location||'No indicada'}`,
  `Exposición solar: ${solarLabels[s.solar]} · Horario: ${s.hours} h/día`,
  `Ventilación: ${ventilationLabels[s.ventilation]} · Sistema existente: ${existingLabels[s.existing]}`,
  `Presupuesto: ${budgetLabels[s.budget]}`,
  '',
  `Carga térmica preliminar: ${r.kw.toFixed(1)} kW aprox.`,
  `Rango prudente de dimensionamiento: ${r.low.toFixed(1)} – ${r.high.toFixed(1)} kW`,
  `Capacidad orientativa: ${Math.round(r.btu).toLocaleString('es-PY')} BTU/h`,
  `Rango BTU/h: ${Math.round(r.btuLow).toLocaleString('es-PY')} – ${Math.round(r.btuHigh).toLocaleString('es-PY')}`,
  `Familias de sistemas posibles: ${r.systems.join('; ')}`,
  '',
  'Este resultado es orientativo y no sustituye un cálculo profesional de ingeniería, una visita técnica ni una oferta oficial de G&C.',
  `Solicitante: ${s.name||'No indicado'} · Email: ${s.email||'No indicado'} · Teléfono: ${s.phone||'No indicado'}`
 ];
}

function HVACSimulator(){
 const [state,setState]=useState<SimState>(initialSim);
 const [submitted,setSubmitted]=useState(false);
 const [pdfStatus,setPdfStatus]=useState('');
 const result=useMemo(()=>calculateHVAC(state),[state]);
 const set=<K extends keyof SimState>(key:K,value:SimState[K])=>setState(prev=>({...prev,[key]:value}));
 const lines=summaryLines(state,result);
 const waText=encodeURIComponent([...lines.slice(2,15),lines[lines.length-1]].join('\n'));
 async function downloadPdf(){
  setPdfStatus('Generando PDF…');
  const {jsPDF}=await import('jspdf');
  const doc=new jsPDF({unit:'pt',format:'a4'});
  const margin=48; let y=56;
  doc.setFillColor(7,11,26);doc.rect(0,0,595,112,'F');
  doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text('G&C Climatización — Estudio HVAC preliminar',margin,48);
  doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text('Documento orientativo generado por la demostración conceptual. No es una oferta oficial.',margin,72);
  y=142;doc.setTextColor(18,23,39);
  lines.slice(2).forEach(line=>{
   if(!line){y+=9;return}
   const isHeading=line.includes('RESUMEN')||line.includes('Carga')||line.includes('Familias');
   doc.setFont('helvetica',isHeading?'bold':'normal');doc.setFontSize(isHeading?11:9);
   const wrapped=doc.splitTextToSize(line,500);
   wrapped.forEach((part:string)=>{if(y>790){doc.addPage();y=56}doc.text(part,margin,y);y+=15});
  });
  doc.setFontSize(8);doc.setTextColor(100,110,130);doc.text('Concepto digital independiente desarrollado por KUARIVO. Contacto público G&C: +595 981 987 605 · gyc.srl@gmail.com',margin,820);
  doc.save('estudio-tecnico-hvac-gyc-concepto.pdf');
  setPdfStatus('PDF descargado.');
 }
 return <div className="sim-shell">
  <form className="panel sim-form" onSubmit={e=>{e.preventDefault();setSubmitted(true)}}>
   <div className="form-grid">
    <div className="field"><label htmlFor="building">Tipo de edificio</label><select id="building" value={state.building} onChange={e=>set('building',e.target.value)}>{Object.entries(buildingLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="field"><label htmlFor="location">Ubicación del proyecto</label><input id="location" value={state.location} onChange={e=>set('location',e.target.value)} placeholder="Ciudad / zona"/></div>
    <div className="field full"><label htmlFor="area">Superficie total</label><div className="range-row"><input id="area" type="range" min="80" max="10000" step="20" value={state.area} onChange={e=>set('area',Number(e.target.value))}/><span className="range-value">{state.area} m²</span></div></div>
    <div className="field"><label htmlFor="floors">Número de plantas</label><input id="floors" type="number" min="1" max="60" value={state.floors} onChange={e=>set('floors',Number(e.target.value))}/></div>
    <div className="field"><label htmlFor="ceiling">Altura de techos</label><input id="ceiling" type="number" min="2.4" max="12" step="0.1" value={state.ceiling} onChange={e=>set('ceiling',Number(e.target.value))}/></div>
    <div className="field"><label htmlFor="occupants">Número de ocupantes</label><input id="occupants" type="number" min="1" max="5000" value={state.occupants} onChange={e=>set('occupants',Number(e.target.value))}/></div>
    <div className="field"><label htmlFor="hours">Horario de funcionamiento</label><input id="hours" type="number" min="1" max="24" value={state.hours} onChange={e=>set('hours',Number(e.target.value))}/></div>
   </div>
   <div><span className="group-label">Exposición solar</span><div className="segmented">{['baja','media','alta'].map(v=><label key={v}><input type="radio" name="solar" checked={state.solar===v} onChange={()=>set('solar',v)}/><span>{v}</span></label>)}</div></div>
   <div className="form-grid">
    <div className="field"><label htmlFor="ventilation">Necesidades de ventilación</label><select id="ventilation" value={state.ventilation} onChange={e=>set('ventilation',e.target.value)}>{Object.entries(ventilationLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="field"><label htmlFor="existing">Climatización existente</label><select id="existing" value={state.existing} onChange={e=>set('existing',e.target.value)}>{Object.entries(existingLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="field full"><label htmlFor="budget">Presupuesto disponible</label><select id="budget" value={state.budget} onChange={e=>set('budget',e.target.value)}>{Object.entries(budgetLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="field"><label htmlFor="sim-name">Nombre / empresa</label><input id="sim-name" value={state.name} onChange={e=>set('name',e.target.value)} autoComplete="name"/></div>
    <div className="field"><label htmlFor="sim-phone">Teléfono</label><input id="sim-phone" value={state.phone} onChange={e=>set('phone',e.target.value)} autoComplete="tel"/></div>
    <div className="field full"><label htmlFor="sim-email">Correo electrónico</label><input id="sim-email" type="email" value={state.email} onChange={e=>set('email',e.target.value)} autoComplete="email"/></div>
   </div>
   <div className="sim-actions"><button className="calculate" type="submit">Generar estimación preliminar</button><button className="secondary" type="button" onClick={()=>{setState(initialSim);setSubmitted(false);setPdfStatus('')}}>Restablecer</button></div>
  </form>
  <aside className="panel results-panel" aria-live="polite">
   <p className="eyebrow">Resultado orientativo</p><h3>Resumen técnico del proyecto</h3>
   {!submitted?<div className="empty-result">Completa los datos y genera la estimación para ver la carga térmica, capacidad y familias de sistemas posibles.</div>:<>
    <div className="metric-grid"><div className="metric"><strong>{result.kw.toFixed(1)}</strong><span>kW térmicos estimados</span></div><div className="metric"><strong>{Math.round(result.btu).toLocaleString('es-PY')}</strong><span>BTU/h orientativos</span></div><div className="metric"><strong>{result.low.toFixed(0)}–{result.high.toFixed(0)}</strong><span>rango prudente en kW</span></div><div className="metric"><strong>±22%</strong><span>margen orientativo de cálculo</span></div></div>
    <span className="group-label">Familias de sistemas posibles</span><div className="system-tags">{result.systems.map(x=><span key={x}>{x}</span>)}</div>
    <div className="summary-box"><strong>Resumen técnico</strong><ul><li>{buildingLabels[state.building]} en {state.location||'ubicación por definir'}</li><li>{state.area} m² · {state.floors} plantas · {state.occupants} ocupantes</li><li>{solarLabels[state.solar].toLowerCase()} · {state.hours} h/día · {ventilationLabels[state.ventilation].toLowerCase()}</li></ul></div>
    <div className="sim-actions"><button className="calculate" type="button" onClick={downloadPdf}>Descargar resumen en PDF</button><a className="secondary" href={`https://wa.me/${whatsappNumber}?text=${waText}`} target="_blank" rel="noopener">Consultar estudio personalizado</a></div><div className="pdf-status">{pdfStatus}</div>
   </>}
   <p className="disclaimer">Resultado orientativo. No sustituye un cálculo profesional de ingeniería, visita técnica ni presupuesto oficial.</p>
  </aside>
 </div>
}

function MaintenanceForm(){
 const systems=['VRF/VRV','Splits','Chillers / agua helada','Ventilación mecánica','Extracción','Ductos','Otro'];
 const [form,setForm]=useState({equipment:'',location:'',frequency:'preventivo-trimestral',characteristics:'',name:'',company:'',phone:'',email:''});
 const [selected,setSelected]=useState<string[]>(['VRF/VRV']);
 const [done,setDone]=useState(false);
 const [copied,setCopied]=useState(false);
 const lines=[
  'SOLICITUD DE MANTENIMIENTO — ORGANIZADA',
  `Número de equipos: ${form.equipment||'No indicado'}`,
  `Tipos de sistemas: ${selected.join(', ')||'No indicados'}`,
  `Ubicación: ${form.location||'No indicada'}`,
  `Frecuencia deseada: ${form.frequency}`,
  `Características de la instalación: ${form.characteristics||'No indicadas'}`,
  `Contacto: ${form.name||'No indicado'} · ${form.company||'Empresa no indicada'} · ${form.phone||'Teléfono no indicado'} · ${form.email||'Email no indicado'}`
 ];
 function toggle(system:string){setSelected(prev=>prev.includes(system)?prev.filter(x=>x!==system):[...prev,system])}
 async function copy(){await navigator.clipboard.writeText(lines.join('\n'));setCopied(true);setTimeout(()=>setCopied(false),1800)}
 return <div className="light-form">
  <form className="light-panel" onSubmit={e=>{e.preventDefault();setDone(true)}}>
   <h3>Datos de la instalación</h3>
   <div className="form-grid">
    <div className="field"><label htmlFor="m-equipment">Número de equipos</label><input id="m-equipment" type="number" min="1" value={form.equipment} onChange={e=>setForm({...form,equipment:e.target.value})} required/></div>
    <div className="field"><label htmlFor="m-location">Ubicación</label><input id="m-location" value={form.location} onChange={e=>setForm({...form,location:e.target.value})} required/></div>
    <div className="field full"><span className="group-label">Tipo de sistemas</span><div className="checkbox-grid">{systems.map(system=><label key={system}><input type="checkbox" checked={selected.includes(system)} onChange={()=>toggle(system)}/>{system}</label>)}</div></div>
    <div className="field full"><label htmlFor="m-frequency">Frecuencia de mantenimiento</label><select id="m-frequency" value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}><option value="preventivo mensual">Preventivo mensual</option><option value="preventivo-trimestral">Preventivo trimestral</option><option value="preventivo semestral">Preventivo semestral</option><option value="correctivo puntual">Correctivo puntual</option><option value="plan integral anual">Plan integral anual</option></select></div>
    <div className="field full"><label htmlFor="m-characteristics">Características de la instalación</label><textarea id="m-characteristics" value={form.characteristics} onChange={e=>setForm({...form,characteristics:e.target.value})} placeholder="Acceso, antigüedad, fallas observadas, horarios permitidos, criticidad…"/></div>
    <div className="field"><label htmlFor="m-name">Nombre y apellido</label><input id="m-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} autoComplete="name" required/></div>
    <div className="field"><label htmlFor="m-company">Empresa</label><input id="m-company" value={form.company} onChange={e=>setForm({...form,company:e.target.value})} autoComplete="organization"/></div>
    <div className="field"><label htmlFor="m-phone">Teléfono</label><input id="m-phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} autoComplete="tel" required/></div>
    <div className="field"><label htmlFor="m-email">Correo electrónico</label><input id="m-email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoComplete="email"/></div>
   </div>
   <div className="light-actions"><button type="submit">Organizar solicitud</button><button className="soft" type="button" onClick={()=>setDone(false)}>Limpiar resultado</button></div>
  </form>
  <aside className="light-panel request-output" aria-live="polite">
   <h3>Solicitud comercial</h3>
   {!done?<p className="output-note">Al completar el formulario se generará un resumen ordenado para facilitar una cotización. No se envía nada automáticamente.</p>:<>
    <div className="output-card"><strong>{form.company||form.name}</strong><ul>{lines.slice(1,6).map(line=><li key={line}>{line}</li>)}</ul></div>
    <div className="light-actions"><button type="button" onClick={copy}>Copiar resumen</button><a href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`} target="_blank" rel="noopener">Enviar por WhatsApp</a></div>
    {copied&&<span className="copy-success">Resumen copiado.</span>}<p className="output-note">WhatsApp solo abre si el usuario decide pulsar el botón; la demostración no transmite datos por sí misma.</p>
   </>}
  </aside>
 </div>
}

function ConceptContactForm(){
 const [form,setForm]=useState({name:'',email:'',phone:'',service:'Estudio técnico HVAC',message:''});
 const [sent,setSent]=useState(false);
 return <form className="light-panel" onSubmit={e=>{e.preventDefault();setSent(true)}}>
  <h3>Consulta comercial</h3>
  <div className="form-grid">
   <div className="field"><label htmlFor="c-name">Nombre</label><input id="c-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} autoComplete="name" required/></div>
   <div className="field"><label htmlFor="c-phone">Teléfono</label><input id="c-phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} autoComplete="tel"/></div>
   <div className="field full"><label htmlFor="c-email">Correo electrónico</label><input id="c-email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoComplete="email" required/></div>
   <div className="field full"><label htmlFor="c-service">Motivo</label><select id="c-service" value={form.service} onChange={e=>setForm({...form,service:e.target.value})}><option>Estudio técnico HVAC</option><option>Proyecto de climatización industrial</option><option>Instalación VRF/VRV</option><option>Ventilación o extracción</option><option>Mantenimiento</option><option>Otra consulta</option></select></div>
   <div className="field full"><label htmlFor="c-message">Mensaje</label><textarea id="c-message" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder="Describe brevemente el proyecto o necesidad"/></div>
  </div>
  <div className="light-actions"><button type="submit">Preparar consulta</button><a href={`mailto:gyc.srl@gmail.com?subject=${encodeURIComponent('Consulta desde concepto digital G&C')}&body=${encodeURIComponent(`Nombre: ${form.name}\nTeléfono: ${form.phone}\nMotivo: ${form.service}\n\n${form.message}`)}`}>Abrir en correo</a></div>
  {sent&&<div className="output-card"><strong>Consulta preparada en modo demostración.</strong><p className="output-note">No se envió información automáticamente. Puedes abrir el correo o usar el teléfono oficial verificado.</p></div>}
 </form>
}

function mount(id:string,component:React.ReactNode){
 const el=document.getElementById(id);
 if(el&&!el.dataset.mounted){el.dataset.mounted='true';createRoot(el).render(component)}
}
export function mountIslands(){
 mount('hvac-simulator',<HVACSimulator/>);
 mount('maintenance-form',<MaintenanceForm/>);
 mount('contact-form',<ConceptContactForm/>);
}

