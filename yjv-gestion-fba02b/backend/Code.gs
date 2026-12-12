/* YJV Gestión (prueba) · servidor en Google Apps Script de tu propia cuenta.
   Guarda los datos en un archivo de tu Drive, envía los PDF con tu correo, crea los avisos
   en el calendario «YJV Gestión (prueba)» y hace las llamadas a tu número habitual. */
var PROPS = PropertiesService.getScriptProperties();
var COLS = ['clientes', 'equipos', 'instalaciones', 'extras', 'presupuestos', 'citas', 'envios'];
var CAL_NAME = 'YJV Gestión (prueba)';

function setup() {
  if (!PROPS.getProperty('TOKEN')) PROPS.setProperty('TOKEN', Utilities.getUuid());
  var folder = getFolder_();
  if (!PROPS.getProperty('STATE_FILE')) {
    var f = folder.createFile('yjv-gestion-datos.json', JSON.stringify({ rev: 0 }), 'application/json');
    PROPS.setProperty('STATE_FILE', f.getId());
  }
  if (!PROPS.getProperty('CAL_ID')) {
    var cals = CalendarApp.getCalendarsByName(CAL_NAME);
    var cal = cals.length ? cals[0] : CalendarApp.createCalendar(CAL_NAME, { timeZone: 'Europe/Madrid', color: CalendarApp.Color.ORANGE });
    PROPS.setProperty('CAL_ID', cal.getId());
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create();
}

function getFolder_() {
  var id = PROPS.getProperty('FOLDER_ID');
  if (id) try { return DriveApp.getFolderById(id); } catch (e) {}
  var f = DriveApp.createFolder('YJV Gestión (prueba)');
  PROPS.setProperty('FOLDER_ID', f.getId());
  return f;
}
function load_() {
  var s = JSON.parse(DriveApp.getFileById(PROPS.getProperty('STATE_FILE')).getBlob().getDataAsString() || '{}');
  COLS.forEach(function (c) { s[c] = s[c] || []; });
  s.llamadas = s.llamadas || []; s.cal = s.cal || {}; s.rev = s.rev || 0;
  s.enviosPendientes = s.enviosPendientes || {};
  return s;
}
function save_(s) { s.rev++; DriveApp.getFileById(PROPS.getProperty('STATE_FILE')).setContent(JSON.stringify(s)); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function mask_(p) { return p ? p.slice(0, 3) + ' ••• ' + p.slice(-3) : ''; }

function doGet(e) {
  if (e && e.parameter && e.parameter.voice) return voiceReply_(e.parameter);
  return out_({ ok: true, app: 'YJV Gestión (prueba)' });
}
function doPost(e) {
  if (e.parameter && e.parameter.voice) return voiceReply_(e.parameter);
  var req; try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Petición no válida' }); }
  if (!PROPS.getProperty('TOKEN') || req.token !== PROPS.getProperty('TOKEN')) return out_({ ok: false, error: 'Clave incorrecta' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return out_({ ok: false, error: 'Ocupado, reintenta' });
  try { return out_(handle_(req)); }
  catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
  finally { lock.releaseLock(); }
}

function handle_(req) {
  var s = load_();
  if (req.action === 'push') {
    var ch = req.changes || {};
    COLS.forEach(function (c) { if (ch[c]) s[c] = merge_(s[c], ch[c].filter(function (x) { return c !== 'envios'; })); });
    if (ch.config && (!s.config || (ch.config.updatedAt || 0) >= (s.config.updatedAt || 0))) s.config = ch.config;
    reconcile_(s); save_(s);
    return state_(s);
  }
  if (req.action === 'pull') return state_(s);
  if (req.action === 'sendQuote') return sendQuote_(s, req);
  if (req.action === 'setPhone') {
    var p = normPhone_(req.phone);
    if (!p) return { ok: false, error: 'Número no válido. Escríbelo con 9 cifras, por ejemplo 600123456.' };
    PROPS.setProperty('PHONE', p); return Object.assign(state_(s), { mensaje: 'Número guardado: ' + mask_(p) });
  }
  if (req.action === 'testCall') {
    var mins = Math.max(1, Math.min(120, +req.minutos || 2));
    var when = new Date(Date.now() + mins * 60000);
    s.llamadas.push({ id: 'prueba-' + Date.now(), origen: 'prueba', when: when.toISOString(), mensaje: req.mensaje || 'Esto es una llamada de prueba de YJV Gestión.', estado: 'pendiente', creada: new Date().toISOString() });
    save_(s); return Object.assign(state_(s), { mensaje: 'Llamada de prueba programada para las ' + Utilities.formatDate(when, 'Europe/Madrid', 'HH:mm') + '.' });
  }
  return { ok: false, error: 'Acción desconocida' };
}

function state_(s) {
  var o = { ok: true, rev: s.rev, config: s.config || null, llamadas: s.llamadas.slice(-60) };
  COLS.forEach(function (c) { o[c] = s[c]; });
  o.info = { telefono: mask_(PROPS.getProperty('PHONE')), telefonia: telefonia_(), calendario: CAL_NAME, correo: Session.getEffectiveUser().getEmail() };
  return o;
}
function merge_(a, b) {
  var m = {}; (a || []).forEach(function (x) { m[x.id] = x; });
  (b || []).forEach(function (x) { var o = m[x.id]; if (!o || (x.updatedAt || 0) >= (o.updatedAt || 0)) m[x.id] = srvKeep_(o, x); });
  return Object.keys(m).map(function (k) { return m[k]; });
}
// El servidor es quien sabe si un presupuesto se envió: no lo deja volver a «borrador».
function srvKeep_(o, x) {
  if (o && o.enviadoEn && !x.enviadoEn) { x.enviadoEn = o.enviadoEn; x.enviadoA = o.enviadoA; x.enviadoVersion = o.enviadoVersion; if (x.estado === 'borrador') x.estado = 'enviado'; }
  return x;
}
function normPhone_(p) {
  p = String(p || '').replace(/[^\d+]/g, '');
  if (/^\d{9}$/.test(p)) p = '+34' + p;
  if (/^0034\d{9}$/.test(p)) p = '+' + p.slice(2);
  return /^\+\d{8,15}$/.test(p) ? p : null;
}

/* ---------- correo ---------- */
function sendQuote_(s, req) {
  var key = String(req.key || '');
  if (!req.quoteId || !Number.isInteger(req.version) || key !== req.quoteId + '-v' + req.version) {
    return { ok: false, error: 'El identificador del envío no coincide con el presupuesto' };
  }
  var prev = s.envios.filter(function (e) { return e.key === key; })[0];
  if (prev) return Object.assign(state_(s), { duplicado: true, envio: prev });
  if (s.enviosPendientes[key]) {
    return { ok: false, error: 'El envío anterior no se pudo confirmar. Revisa los correos enviados para evitar un duplicado.' };
  }
  var q = s.presupuestos.filter(function (p) { return p.id === req.quoteId; })[0];
  if (!q) return { ok: false, error: 'El presupuesto no está guardado todavía. Reintenta.' };
  if (q.version !== req.version) return { ok: false, error: 'El presupuesto ha cambiado. Confirma el envío de la versión actual.' };
  var to = String(req.to || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { ok: false, error: 'Correo de destino no válido' };
  if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'Se agotó la cuota diaria de correo. Reintenta cuando se restablezca.' };
  var blob = Utilities.newBlob(Utilities.base64Decode(req.pdfBase64), 'application/pdf', req.filename || 'presupuesto.pdf');
  var file = getFolder_().createFile(blob);
  // Si Google interrumpe la ejecución después del envío, un reintento conserva esta reserva.
  s.enviosPendientes[key] = true;
  save_(s);
  MailApp.sendEmail({ to: to, subject: req.subject, body: req.body, name: (s.config && s.config.empresa) || 'YJV Clima y Confort', attachments: [blob] });
  var now = new Date().toISOString();
  var envio = { id: 'env-' + key.replace(/[^\w-]/g, '_'), key: key, quoteId: q.id, version: req.version, clienteId: q.clienteId, to: to, numero: q.numero || '', total: q.calc ? q.calc.total : null, fecha: now, pdfUrl: file.getUrl(), updatedAt: Date.now() };
  s.envios.push(envio);
  delete s.enviosPendientes[key];
  q.estado = q.estado === 'borrador' ? 'enviado' : q.estado; q.enviadoEn = now; q.enviadoA = to; q.enviadoVersion = req.version; q.updatedAt = Date.now();
  save_(s);
  return Object.assign(state_(s), { envio: envio });
}

/* ---------- calendario y llamadas ---------- */
function reconcile_(s) {
  var cal = CalendarApp.getCalendarById(PROPS.getProperty('CAL_ID'));
  s.citas.forEach(function (c) {
    var off = c.deleted || c.estado === 'cancelada';
    var m = s.cal[c.id];
    if (off) {
      if (m && m.eventId) { try { cal.getEventById(m.eventId).deleteEvent(); } catch (e) {} }
      if (m) delete s.cal[c.id];
    } else if (!m || m.upd !== c.updatedAt) {
      var start = new Date(c.inicio), end = new Date(start.getTime() + (c.tipo === 'seguimiento' ? 15 : 60) * 60000);
      var title = c.tipo === 'seguimiento' ? 'Seguimiento: presupuesto de ' + c.persona : cap_(c.tipo) + (c.persona ? ' con ' + c.persona : '');
      var desc = (c.llamada ? 'Llamada a tu número habitual: ' + Utilities.formatDate(new Date(c.llamada), 'Europe/Madrid', 'dd/MM HH:mm') + '\nMensaje: ' + c.mensaje : 'Sin llamada') + '\n(YJV Gestión, prueba)';
      var ev = null;
      if (m && m.eventId) { try { ev = cal.getEventById(m.eventId); } catch (e) { ev = null; } }
      if (ev) { ev.setTime(start, end); ev.setTitle(title); ev.setDescription(desc); }
      else ev = cal.createEvent(title, start, end, { description: desc });
      ev.removeAllReminders();
      if (c.llamada) {
        var reminderMinutes = Math.round((start - new Date(c.llamada)) / 60000);
        ev.addPopupReminder(Math.min(40320, Math.max(5, reminderMinutes)));
      }
      s.cal[c.id] = { eventId: ev.getId(), upd: c.updatedAt };
    }
    var id = 'call-' + c.id, l = s.llamadas.filter(function (x) { return x.id === id; })[0];
    if (off || !c.llamada) { if (l && l.estado === 'pendiente') { l.estado = 'cancelada'; l.upd = c.updatedAt; } return; }
    if (!l) { l = { id: id, citaId: c.id, creada: new Date().toISOString() }; s.llamadas.push(l); }
    else if (l.upd === c.updatedAt) return;
    if (l.estado && l.estado !== 'pendiente' && l.estado !== 'cancelada' && l.when === c.llamada) { l.upd = c.updatedAt; l.mensaje = c.mensaje; return; }
    Object.assign(l, { when: c.llamada, mensaje: c.mensaje, condicion: c.condicion || null, presupuestoId: c.presupuestoId || null, estado: 'pendiente', sid: null, detalle: null, upd: c.updatedAt });
  });
}
function cap_(x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; }

function tick() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  try {
    var s = load_(), now = Date.now(), changed = false;
    s.llamadas.forEach(function (l) {
      if (l.estado === 'pendiente' && new Date(l.when).getTime() <= now) {
        changed = true;
        if (now - new Date(l.when).getTime() > 20 * 60000) { l.estado = 'no hecha'; l.detalle = 'El sistema no pudo llamar a su hora'; return; }
        if (l.condicion === 'presupuesto_pendiente') {
          var q = s.presupuestos.filter(function (p) { return p.id === l.presupuestoId; })[0];
          if (!q || q.deleted || (q.estado !== 'borrador' && q.estado !== 'enviado')) { l.estado = 'omitida'; l.detalle = 'El presupuesto ya no está pendiente (' + (q ? q.estado : 'borrado') + ')'; return; }
        }
        var r = call_(l);
        l.intento = new Date().toISOString();
        if (r.ok) { l.estado = 'llamando'; l.sid = r.sid; } else { l.estado = 'error'; l.detalle = r.error; }
      } else if (l.estado === 'llamando' && l.sid) {
        var st = callStatus_(l.sid);
        if (st && ['completed', 'busy', 'no-answer', 'failed', 'canceled'].indexOf(st.status) >= 0) {
          changed = true;
          l.estado = { completed: 'contestada', busy: 'ocupado', 'no-answer': 'no contestada', failed: 'fallida', canceled: 'cancelada' }[st.status];
          l.duracion = +st.duration || 0; l.detalle = st.status;
        }
      }
    });
    if (changed) save_(s);
  } finally { lock.releaseLock(); }
}

function telefonia_() { return PROPS.getProperty('TWILIO_SID') && PROPS.getProperty('TWILIO_TOKEN') && PROPS.getProperty('TWILIO_FROM') ? 'Twilio' : 'sin configurar'; }
function esc_(x) { return String(x).replace(/[<>&"']/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]; }); }
function voiceSignature_(l) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(JSON.stringify([l.id, l.when, l.upd, l.mensaje]), PROPS.getProperty('TOKEN'))).replace(/=+$/, '');
}
function voiceReply_(params) {
  var l = params.sig && load_().llamadas.find(function (x) { return x.id === params.voice; });
  var age = l ? Date.now() - new Date(l.when).getTime() : NaN;
  var twiml = '<Response><Hangup/></Response>';
  if (l && age >= 0 && age <= 30 * 60000 && (l.estado === 'pendiente' || l.estado === 'llamando') && params.sig === voiceSignature_(l)) {
    var voice = esc_(PROPS.getProperty('TWILIO_VOICE') || 'Polly.Lucia');
    var say = '<Say language="es-ES" voice="' + voice + '">' + esc_(l.mensaje) + '</Say>';
    twiml = '<Response>' + say + '</Response>';
  }
  return ContentService.createTextOutput(twiml).setMimeType(ContentService.MimeType.XML);
}
function call_(l) {
  var phone = PROPS.getProperty('PHONE');
  if (!phone) return { ok: false, error: 'Falta tu número habitual en Ajustes' };
  if (telefonia_() !== 'Twilio') return { ok: false, error: 'Telefonía sin configurar' };
  var webhook = PROPS.getProperty('TWILIO_WEBHOOK_URL') || ScriptApp.getService().getUrl();
  if (!webhook) return { ok: false, error: 'Falta la URL pública del servidor de llamadas' };
  var sid = PROPS.getProperty('TWILIO_SID');
  var r = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Calls.json', {
    method: 'post', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + PROPS.getProperty('TWILIO_TOKEN')) },
    payload: { To: phone, From: PROPS.getProperty('TWILIO_FROM'), Url: webhook + '?voice=' + encodeURIComponent(l.id) + '&sig=' + voiceSignature_(l) }
  });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return r.getResponseCode() < 300 ? { ok: true, sid: j.sid } : { ok: false, error: (j.message || r.getContentText()).slice(0, 300) };
}
function callStatus_(callSid) {
  var sid = PROPS.getProperty('TWILIO_SID');
  var r = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Calls/' + callSid + '.json', {
    muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + PROPS.getProperty('TWILIO_TOKEN')) } });
  try { return JSON.parse(r.getContentText()); } catch (e) { return null; }
}
