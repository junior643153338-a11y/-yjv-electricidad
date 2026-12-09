const assert = require('assert');
const Y = require('../core.js');
const SEED = require('../seed.js');
const NOW = Y.madridToDate('2026-12-01', '12:00'); // martes
function data() { const s = JSON.parse(JSON.stringify(SEED)); return { clientes: s.clientes, catalogo: { equipos: s.equipos, instalaciones: s.instalaciones, extras: s.extras }, config: s.config, presupuestos: [], citas: [] }; }
function apply(d, out) { out.effects.forEach(e => {
  if (e.type === 'saveQuote') { d.presupuestos = d.presupuestos.filter(p => p.id !== e.quote.id).concat([Object.assign({ creado: new Date().toISOString() }, e.quote)]); }
  if (e.type === 'saveCita') { d.citas = d.citas.filter(c => c.id !== e.cita.id).concat([e.cita]); }
  if (e.type === 'cancelCita') { d.citas = d.citas.filter(c => c.id !== e.citaId); }
  if (e.type === 'saveCliente') { d.clientes = d.clientes.filter(c => c.id !== e.cliente.id).concat([e.cliente]); }
}); return out; }
let n = 0; function t(name, fn) { try { fn(); n++; } catch (e) { console.error('FALLA: ' + name + '\n', e.message); process.exitCode = 1; } }

t('numeros hablados', () => {
  assert.strictEqual(Y.norm('tres mil quinientas frigorías'), '3500 frigorias');
  assert.strictEqual(Y.norm('3.500 frigorías'), '3500 frigorias');
  assert.strictEqual(Y.norm('tres metros'), '3 metros');
  assert.strictEqual(Y.norm('veinticinco'), '25');
  assert.strictEqual(Y.norm('treinta y cinco'), '35');
  assert.strictEqual(Y.norm('dos coma cinco kilovatios'), '2.5 kilovatios');
  assert.strictEqual(Y.norm('un Haier'), 'un haier');
});
t('horas', () => {
  assert.strictEqual(Y.parseTime('a las 3'), '15:00');
  assert.strictEqual(Y.parseTime('a las 10'), '10:00');
  assert.strictEqual(Y.parseTime('a las 2 y media'), '14:30');
  assert.strictEqual(Y.parseTime('a la una'), '13:00');
  assert.strictEqual(Y.parseTime('a las 7 de la manana'), '07:00');
  assert.strictEqual(Y.parseTime('a las 9 de la noche'), '21:00');
  assert.strictEqual(Y.parseTime('a las 16:30'), '16:30');
  assert.strictEqual(Y.parseTime('a las 4 menos cuarto'), '15:45');
  assert.strictEqual(Y.horaHablada('15:00'), 'las tres');
  assert.strictEqual(Y.horaHablada('13:30'), 'la una y media');
});
t('fechas Madrid', () => {
  assert.strictEqual(Y.parseDate('manana', NOW), '2026-12-02');
  assert.strictEqual(Y.parseDate('el viernes', NOW), '2026-12-04');
  assert.strictEqual(Y.parseDate('el martes', NOW), '2026-12-01');
  assert.strictEqual(Y.parseDate('el proximo martes', NOW), '2026-12-08');
  assert.strictEqual(Y.parseDate('el 5 de enero', NOW), '2027-01-05');
  assert.strictEqual(Y.madridToDate('2026-12-02', '15:00').toISOString(), '2026-12-02T14:00:00.000Z');
  assert.strictEqual(Y.madridToDate('2026-07-02', '15:00').toISOString(), '2026-07-02T13:00:00.000Z');
});
t('correo dictado', () => {
  assert.strictEqual(Y.spokenEmail('su correo es juan punto perez arroba gmail punto com'), 'juan.perez@gmail.com');
  assert.strictEqual(Y.spokenEmail('pepe guion bajo 33 arroba hotmail punto es'), 'pepe_33@hotmail.es');
});
t('calculo metros incluidos y adicionales', () => {
  const d = data();
  const base = { equipoId: 'eq-haier-rp35', instalacion: true, instalacionId: 'ins-basica-1x1' };
  let r = Y.calcQuote(Object.assign({}, base, { metros: { tuberia: { value: 3, mode: 'incluidos' } } }), d.catalogo, d.config);
  assert.strictEqual(r.base, 770); assert.strictEqual(r.cuotaIva, 161.7); assert.strictEqual(r.total, 931.7);
  r = Y.calcQuote(Object.assign({}, base, { metros: { tuberia: { value: 5, mode: 'total' } } }), d.catalogo, d.config);
  assert.strictEqual(r.base, 820); // 2 m adicionales x 25
  r = Y.calcQuote(Object.assign({}, base, { metros: { tuberia: { value: 2, mode: 'adicionales' }, canaleta: { value: 3, mode: 'total' } } }), d.catalogo, d.config);
  assert.strictEqual(r.base, 770 + 50 + 36);
  r = Y.calcQuote(Object.assign({}, base, { metros: {} }), d.catalogo, Object.assign({}, d.config, { iva: 10 }));
  assert.strictEqual(r.total, 847);
});
t('presupuesto por voz: pregunta modelo, corrige y envía', () => {
  const d = data();
  let o = apply(d, Y.process('Envía por correo a Juan Pérez un presupuesto de un Haier 1x1 de 3.500 frigorías, con instalación y tres metros de tubería incluidos', {}, d, NOW));
  assert.strictEqual(o.session.ask.slot, 'equipo', o.say);
  assert.ok(/Revive Plus 35/.test(o.say) && /Flexis Plus 35/.test(o.say), o.say);
  o = apply(d, Y.process('el Revive', o.session, d, NOW));
  assert.ok(o.session.ready, o.say);
  assert.ok(/Juan Pérez/.test(o.say) && /931 euros con 70/.test(o.say) && /junior643153338@gmail.com/.test(o.say) && /3 metros de tubería frigorífica incluidos/.test(o.say), o.say);
  const q1 = o.effects.find(e => e.type === 'saveQuote').quote; assert.strictEqual(q1.calc.total, 931.7);
  o = apply(d, Y.process('pon cinco metros de tubería', o.session, d, NOW));
  const q2 = o.effects.find(e => e.type === 'saveQuote').quote;
  assert.strictEqual(q2.id, q1.id); assert.strictEqual(q2.version, 2);
  assert.strictEqual(q2.calc.base, 820, o.say); assert.ok(/^Actualizado/.test(o.say));
  o = apply(d, Y.process('mejor el Flexis', o.session, d, NOW));
  assert.strictEqual(o.effects.find(e => e.type === 'saveQuote').quote.spec.equipoId, 'eq-haier-fp35', o.say);
  o = apply(d, Y.process('añade dos metros de canaleta y la bomba de condensados', o.session, d, NOW));
  const q4 = o.effects.find(e => e.type === 'saveQuote').quote; assert.strictEqual(q4.calc.base, 690 + 250 + 50 + 24 + 85, o.say);
  for (const text of ['No digas «envíalo»', 'De momento no, envíalo solo mañana', 'Cambia la tubería y luego envíalo']) {
    assert.ok(!Y.process(text, o.session, d, NOW).effects.some(e => e.type === 'sendQuote'), text);
  }
  for (const text of ['envíalo', 'Sí, envíalo.', 'Por favor, envía el presupuesto']) {
    const result = Y.process(text, o.session, d, NOW);
    assert.deepStrictEqual(result.effects[0], { type: 'sendQuote', quoteId: q1.id, version: q4.version });
  }
});
t('presupuesto: falta instalación y cliente nuevo con correo', () => {
  const d = data();
  let o = apply(d, Y.process('Hazme un presupuesto para Pedro Ruiz de un Daikin de 3.500 frigorías', {}, d, NOW));
  assert.strictEqual(o.session.ask.slot, 'email', o.say); assert.ok(/Pedro Ruiz/.test(o.say));
  o = apply(d, Y.process('pedro punto ruiz arroba gmail punto com', o.session, d, NOW));
  assert.strictEqual(o.session.ask.slot, 'instalacion', o.say);
  o = apply(d, Y.process('sí', o.session, d, NOW));
  assert.ok(o.session.ready, o.say);
  assert.ok(o.effects.some(e => e.type === 'saveCliente' && e.cliente.email === 'pedro.ruiz@gmail.com'));
  assert.strictEqual(o.effects.find(e => e.type === 'saveQuote').quote.calc.base, 640 + 250);
});
t('cita con llamada', () => {
  const d = data();
  let o = apply(d, Y.process('Mañana tengo visita con Laura a las tres. Llámame a las dos', {}, d, NOW));
  const c = o.effects[0].cita;
  assert.strictEqual(c.fecha, '2026-12-02'); assert.strictEqual(c.hora, '15:00'); assert.strictEqual(c.llamadaHora, '14:00');
  assert.strictEqual(c.llamada, '2026-12-02T13:00:00.000Z'); assert.strictEqual(c.mensaje, 'A las tres tienes visita con Laura.');
  assert.strictEqual(c.clienteId, 'cli-demo-laura');
  o = apply(d, Y.process('Cambia la visita con Laura a las cinco', o.session, d, NOW));
  const c2 = o.effects[0].cita; assert.strictEqual(c2.id, c.id); assert.strictEqual(c2.hora, '17:00'); assert.strictEqual(c2.llamadaHora, '16:00', o.say);
  assert.strictEqual(c2.mensaje, 'A las cinco tienes visita con Laura.');
  o = apply(d, Y.process('llámame a la una en vez de a las cuatro', o.session, d, NOW));
  assert.strictEqual(o.effects[0].cita.llamadaHora, '13:00', o.say);
  o = apply(d, Y.process('Cancela la visita con Laura', o.session, d, NOW));
  assert.deepStrictEqual(o.effects[0], { type: 'cancelCita', citaId: c.id });
});
t('cita: pide la hora que falta', () => {
  const d = data();
  let o = Y.process('El jueves tengo revisión con Laura, avísame una hora antes', {}, d, NOW);
  assert.strictEqual(o.session.ask.slot, 'hora', o.say);
  o = Y.process('a las once', o.session, d, NOW);
  const c = o.effects[0].cita; assert.strictEqual(c.fecha, '2026-12-03'); assert.strictEqual(c.hora, '11:00'); assert.strictEqual(c.llamadaHora, '10:00');
});
t('seguimiento condicionado', () => {
  const d = data();
  let o = apply(d, Y.process('Presupuesto para Juan Pérez de un Haier Revive Plus 35 con instalación', {}, d, NOW));
  assert.ok(o.session.ready, o.say);
  o = apply(d, Y.process('Si el viernes sigue pendiente el presupuesto de Juan, llámame a las diez', o.session, d, NOW));
  const s = o.effects[0].cita;
  assert.strictEqual(s.tipo, 'seguimiento'); assert.strictEqual(s.fecha, '2026-12-04'); assert.strictEqual(s.hora, '10:00');
  assert.strictEqual(s.condicion, 'presupuesto_pendiente'); assert.ok(s.presupuestoId);
  assert.ok(/Juan Pérez/.test(s.mensaje), s.mensaje);
});
t('CSV', () => {
  const d = data();
  const csv = 'categoria;marca;modelo;nombre;tipo;frigorias;kw;precio;unidad;incluye\nequipo;Haier;Revive Plus 35;;1x1;3010;3,5;499,90;ud;\nequipo;LG;Confort 35;;1x1;3010;3,5;555;ud;\nextra;;;Canaleta;;;;14;m;\ninstalacion;;;Instalación básica split 1x1;1x1;;;260;ud;tuberia:4';
  const r = Y.importCatalogCSV(csv, d.catalogo);
  assert.deepStrictEqual([r.equipos, r.instalaciones, r.extras, r.errores.length], [2, 1, 1, 0]);
  assert.strictEqual(d.catalogo.equipos.find(e => e.id === 'eq-haier-rp35').precio, 499.9);
  assert.ok(d.catalogo.equipos.some(e => e.marca === 'LG'));
  assert.strictEqual(d.catalogo.extras.find(e => e.id === 'ext-canaleta').precio, 14);
  assert.strictEqual(d.catalogo.instalaciones.find(e => e.id === 'ins-basica-1x1').incluye.tuberia, 4);
  const back = Y.importCatalogCSV(Y.catalogToCSV(d.catalogo), JSON.parse(JSON.stringify(d.catalogo)));
  assert.strictEqual(back.errores.length, 0);
});
console.log(n + ' bloques de pruebas OK');
