// Prueba del servidor (Code.gs) con simulaciones de los servicios de Google y de Twilio.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), { createHmac } = require('crypto');
const src = fs.readFileSync(__dirname + '/../backend/Code.gs', 'utf8');
function env() {
  const props = {}, files = {}, events = {}, mails = [], calls = []; let fid = 0, eid = 0, callStatus = 'completed';
  const file = id => ({ getId: () => id, getBlob: () => ({ getDataAsString: () => files[id] }), setContent: c => { files[id] = c; }, getUrl: () => 'https://drive/' + id });
  const folder = { getId: () => 'fold', createFile: (a, b) => { const id = 'f' + (++fid); files[id] = typeof a === 'string' ? b : 'pdf'; return file(id); } };
  const ev = id => ({ getId: () => id, setTime: (s, e) => Object.assign(events[id], { s, e }), setTitle: t => events[id].t = t, setDescription: d => events[id].d = d,
    removeAllReminders: () => events[id].rem = [], addPopupReminder: m => {
      assert.ok(m >= 5 && m <= 40320);
      events[id].rem.push(m);
    }, deleteEvent: () => { delete events[id]; } });
  const cal = { getId: () => 'cal', createEvent: (t, s, e, o) => { const id = 'e' + (++eid); events[id] = { t, s, e, d: o.description, rem: [] }; return ev(id); }, getEventById: id => events[id] ? ev(id) : null };
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder, getFileById: id => file(id) },
    CalendarApp: { getCalendarsByName: () => [], createCalendar: () => cal, getCalendarById: () => cal, Color: {} },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/test/exec' }), getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => {} }) }) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ContentService: { createTextOutput: s => ({ setMimeType: m => m === 'xml' ? s : JSON.parse(s) }), MimeType: { XML: 'xml' } },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: o => mails.push(o) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'yo@gmail.com' }) },
    Utilities: { getUuid: () => 'abcdefgh-1234', base64Decode: s => Buffer.from(s, 'base64'), base64Encode: s => Buffer.from(s).toString('base64'), newBlob: (b, t, n) => ({ n }),
      computeHmacSha256Signature: (value, key) => createHmac('sha256', key).update(value).digest(), base64EncodeWebSafe: b => b.toString('base64url'),
      formatDate: (d, tz, f) => d.toLocaleTimeString('es-ES', { timeZone: tz, hour: '2-digit', minute: '2-digit' }) },
    UrlFetchApp: { fetch: (url, o) => { if (o && o.method === 'post') { calls.push(o.payload); return { getResponseCode: () => 201, getContentText: () => '{"sid":"CA1"}' }; } return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ status: callStatus, duration: '12' }) }; } },
    Logger: { log: () => {} }, Date, JSON, Math, String, Object, Buffer
  };
  vm.createContext(ctx); vm.runInContext(src, ctx); ctx.setup();
  const post = b => ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ token: props.TOKEN }, b)) } });
  return { ctx, props, events, mails, calls, post, setStatus: s => callStatus = s };
}
let n = 0; function t(name, fn) { try { fn(); n++; } catch (e) { console.error('FALLA: ' + name + '\n', e.stack); process.exitCode = 1; } }
const H = 3600e3, soon = new Date(Date.now() + 2 * H).toISOString(), callAt = new Date(Date.now() + 1 * H).toISOString();
const cita = { id: 'cita1', tipo: 'visita', persona: 'Laura', inicio: soon, llamada: callAt, mensaje: 'A las tres tienes visita con Laura.', updatedAt: 1 };
const quote = { id: 'pre1', numero: 'P-1', version: 1, clienteId: 'cli1', clienteNombre: 'Juan', estado: 'borrador', calc: { total: 992.2 }, updatedAt: 1 };

t('clave obligatoria', () => { const E = env(); assert.strictEqual(E.ctx.doPost({ postData: { contents: '{"token":"x","action":"pull"}' } }).ok, false); });
t('envío idempotente y registro', () => {
  const E = env();
  E.post({ action: 'push', changes: { presupuestos: [quote] } });
  const req = { action: 'sendQuote', key: 'pre1-v1', quoteId: 'pre1', version: 1, to: 'yo@gmail.com', subject: 's', body: 'b', pdfBase64: 'JVBERg==', filename: 'p.pdf' };
  const r1 = E.post(req), r2 = E.post(req);
  assert.ok(r1.ok && !r1.duplicado); assert.ok(r2.duplicado); assert.strictEqual(E.mails.length, 1);
  assert.strictEqual(r2.envios.length, 1); assert.strictEqual(r2.envios[0].clienteId, 'cli1');
  assert.strictEqual(r2.presupuestos[0].estado, 'enviado');
  // el móvil vuelve a subir la copia antigua en borrador: no se pierde el envío
  const r3 = E.post({ action: 'push', changes: { presupuestos: [Object.assign({}, quote, { updatedAt: 5 })] } });
  assert.strictEqual(r3.presupuestos[0].estado, 'enviado');
});
t('un envío de resultado incierto no vuelve a llamar al servicio de correo', () => {
  const E = env();
  E.post({ action: 'push', changes: { presupuestos: [quote] } });
  const req = { action: 'sendQuote', key: 'pre1-v1', quoteId: 'pre1', version: 1,
    to: 'yo@gmail.com', subject: 's', body: 'b', pdfBase64: 'JVBERg==' };
  E.ctx.MailApp.sendEmail = mail => {
    E.mails.push(mail);
    throw new Error('La ejecución se interrumpió tras aceptar el correo');
  };
  assert.strictEqual(E.post(req).ok, false);
  assert.match(E.post(req).error, /no se pudo confirmar/);
  assert.strictEqual(E.mails.length, 1);
});
t('un envío sin cuota se puede reintentar cuando vuelve a haber cuota', () => {
  const E = env();
  E.post({ action: 'push', changes: { presupuestos: [quote] } });
  const req = { action: 'sendQuote', key: 'pre1-v1', quoteId: 'pre1', version: 1,
    to: 'yo@gmail.com', subject: 's', body: 'b', pdfBase64: 'JVBERg==' };
  E.ctx.MailApp.getRemainingDailyQuota = () => 0;
  assert.match(E.post(req).error, /cuota diaria/);
  assert.strictEqual(E.mails.length, 0);
  E.ctx.MailApp.getRemainingDailyQuota = () => 1;
  assert.ok(E.post(req).ok);
  assert.ok(E.post(req).duplicado);
  assert.strictEqual(E.mails.length, 1);
});
t('cita → Calendar + llamada, cambio y cancelación', () => {
  const E = env();
  E.post({ action: 'setPhone', phone: '600 123 456' });
  Object.assign(E.props, { TWILIO_SID: 'AC1', TWILIO_TOKEN: 'tok', TWILIO_FROM: '+15550000' });
  let r = E.post({ action: 'push', changes: { citas: [cita] } });
  assert.strictEqual(Object.keys(E.events).length, 1);
  const ev = Object.values(E.events)[0]; assert.strictEqual(ev.t, 'Visita con Laura'); assert.deepStrictEqual(ev.rem, [60]);
  assert.strictEqual(r.llamadas[0].estado, 'pendiente');
  const later = new Date(Date.now() + 3 * H).toISOString(), callLater = new Date(Date.now() + 2.5 * H).toISOString();
  r = E.post({ action: 'push', changes: { citas: [Object.assign({}, cita, { inicio: later, llamada: callLater, updatedAt: 2 })] } });
  assert.strictEqual(Object.keys(E.events).length, 1); assert.strictEqual(+Object.values(E.events)[0].s, +new Date(later));
  assert.deepStrictEqual(Object.values(E.events)[0].rem, [30]);
  assert.strictEqual(r.llamadas.length, 1); assert.strictEqual(r.llamadas[0].when, callLater);
  r = E.post({ action: 'push', changes: { citas: [Object.assign({}, cita, { deleted: true, estado: 'cancelada', updatedAt: 3 })] } });
  assert.strictEqual(Object.keys(E.events).length, 0); assert.strictEqual(r.llamadas[0].estado, 'cancelada');
  E.ctx.tick(); assert.strictEqual(E.calls.length, 0);
});
t('tick llama a su hora con el mensaje y registra el resultado', () => {
  const E = env();
  E.post({ action: 'setPhone', phone: '600123456' });
  Object.assign(E.props, { TWILIO_SID: 'AC1', TWILIO_TOKEN: 'tok', TWILIO_FROM: '+15550000' });
  const past = new Date(Date.now() - 30e3).toISOString();
  E.post({ action: 'push', changes: { citas: [Object.assign({}, cita, { llamada: past })] } });
  E.ctx.tick(); assert.strictEqual(E.calls.length, 1);
  assert.strictEqual(E.calls[0].To, '+34600123456');
  assert.deepStrictEqual(Object.keys(E.calls[0]).sort(), ['From', 'To', 'Url']);
  const parameter = Object.fromEntries(new URL(E.calls[0].Url).searchParams);
  assert.match(E.ctx.doPost({ parameter }), /<Say language="es-ES" voice="Polly.Lucia">A las tres tienes visita con Laura\.<\/Say>/);
  assert.match(E.ctx.doGet({ parameter: { ...parameter, sig: 'incorrecta' } }), /<Hangup\/>/);
  E.ctx.tick(); assert.strictEqual(E.calls.length, 1);
  const r = E.post({ action: 'pull' }); assert.strictEqual(r.llamadas[0].estado, 'contestada');
});
t('seguimiento: no llama si el presupuesto ya no está pendiente', () => {
  const E = env();
  E.post({ action: 'setPhone', phone: '600123456' });
  Object.assign(E.props, { TWILIO_SID: 'AC1', TWILIO_TOKEN: 'tok', TWILIO_FROM: '+15550000' });
  const past = new Date(Date.now() - 30e3).toISOString();
  const seg = { id: 'seg1', tipo: 'seguimiento', persona: 'Juan', inicio: past, llamada: past, mensaje: 'Sigue pendiente', condicion: 'presupuesto_pendiente', presupuestoId: 'pre1', updatedAt: 1 };
  E.post({ action: 'push', changes: { presupuestos: [Object.assign({}, quote, { estado: 'aceptado' })], citas: [seg] } });
  assert.deepStrictEqual(Object.values(E.events)[0].rem, [5]);
  E.ctx.tick(); assert.strictEqual(E.calls.length, 0);
  assert.strictEqual(E.post({ action: 'pull' }).llamadas[0].estado, 'omitida');
  const E2 = env(); E2.post({ action: 'setPhone', phone: '600123456' }); Object.assign(E2.props, { TWILIO_SID: 'AC1', TWILIO_TOKEN: 'tok', TWILIO_FROM: '+1' });
  E2.post({ action: 'push', changes: { presupuestos: [quote], citas: [seg] } }); E2.ctx.tick(); assert.strictEqual(E2.calls.length, 1);
});
t('número habitual no válido', () => { const E = env(); assert.strictEqual(E.post({ action: 'setPhone', phone: '12' }).ok, false); });
console.log(n + ' pruebas del servidor OK');
