/* YJV Gestión (prueba): interfaz, voz, datos locales y sincronización con tu servidor de Google. */
(function () {
  var LS = 'yjv-gestion-prueba-v1', COLS = YJV.COLS, $v = document.getElementById('view');
  var S = load(), view = 'hablar', ficha = null, lastPdf = null, rec = null, syncT = null, busy = false;

  function fresh() {
    var s = JSON.parse(JSON.stringify(YJV_SEED));
    s.session = {}; s.chat = []; s.srv = { url: '', token: '' }; s.outbox = []; s.llamadas = []; s.info = null; s.autoListen = true;
    return s;
  }
  function load() { try { var s = JSON.parse(localStorage.getItem(LS)); if (s && s.config) { COLS.forEach(function (c) { s[c] = s[c] || []; }); s.outbox = s.outbox || []; return s; } } catch (e) {} return fresh(); }
  function save() { localStorage.setItem(LS, JSON.stringify(S)); }
  function live(a) { return (a || []).filter(function (x) { return !x.deleted; }); }
  function byId(col, id) { return S[col].find(function (x) { return x.id === id; }); }
  function upsert(col, item) {
    item.updatedAt = Math.max(Date.now(), ((byId(col, item.id) || {}).updatedAt || 0) + 1);
    var i = S[col].findIndex(function (x) { return x.id === item.id; });
    if (i >= 0) S[col][i] = item; else S[col].push(item);
    return item;
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eur(n) { return YJV.fmtEUR(n); }
  function madrid(iso, o) { return new Date(iso).toLocaleString('es-ES', Object.assign({ timeZone: 'Europe/Madrid' }, o || { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })); }
  function data() { return { clientes: live(S.clientes), catalogo: { equipos: live(S.equipos), instalaciones: live(S.instalaciones), extras: live(S.extras) }, config: S.config, presupuestos: live(S.presupuestos), citas: live(S.citas) }; }

  /* ---------- servidor ---------- */
  (function urlParams() {
    var p = new URLSearchParams(location.search);
    if (p.get('srv')) { S.srv.url = p.get('srv'); if (p.get('k')) S.srv.token = p.get('k'); save(); history.replaceState(null, '', location.pathname); }
  })();
  function hasSrv() { return !!(S.srv.url && S.srv.token); }
  function api(action, payload) {
    return fetch(S.srv.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, token: S.srv.token }, payload || {})) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) { var e = new Error(j.error || 'Error del servidor'); e.srv = true; throw e; } return j; });
  }
  function applyServer(j) {
    COLS.forEach(function (c) { if (j[c]) S[c] = YJV.mergeCol(S[c], j[c]); });
    if (j.config && (j.config.updatedAt || 0) > (S.config.updatedAt || 0)) S.config = j.config;
    S.llamadas = j.llamadas || S.llamadas; S.info = j.info || S.info; save();
  }
  function setSync(t) { document.getElementById('sync').textContent = t; }
  function sync() {
    if (!hasSrv()) { setSync('sin servidor'); return Promise.resolve(); }
    setSync('sincronizando…');
    var ch = { config: S.config }; COLS.forEach(function (c) { if (c !== 'envios') ch[c] = S[c]; });
    return api('push', { changes: ch }).then(function (j) { applyServer(j); setSync('✓ sincronizado ' + madrid(new Date(), { hour: '2-digit', minute: '2-digit' })); return flushOutbox(); })
      .then(function () { if (view !== 'hablar') render(); })
      .catch(function (e) { setSync(e.srv ? '⚠ ' + e.message : '⚠ sin conexión'); });
  }
  function later() { save(); clearTimeout(syncT); syncT = setTimeout(sync, 1200); }

  /* ---------- envío por correo (idempotente) ---------- */
  function sendQuote(id) {
    var q = byId('presupuestos', id); if (!q) return say('No encuentro el presupuesto.');
    var key = q.id + '-v' + q.version, prev = S.envios.find(function (e) { return e.key === key; });
    if (prev) return say('Ese presupuesto ya se envió a ' + prev.to + ' el ' + madrid(prev.fecha) + '. No lo mando otra vez.');
    if (S.outbox.find(function (o) { return o.key === key; })) return say('Ya lo estoy enviando. Si falla, lo reintento sin duplicarlo.');
    var pdf = YJVPDF.build(q, byId('clientes', q.clienteId), S.config); lastPdf = pdf;
    if (!hasSrv()) { render(); return say('El PDF está listo, pero para mandarlo por correo falta conectar el servidor en Ajustes. Mientras, puedes compartirlo con el botón «Compartir PDF».'); }
    S.outbox.push({ key: key, quoteId: q.id, version: q.version, to: q.email, filename: pdf.filename, pdfBase64: pdf.base64,
      subject: 'Presupuesto ' + (q.numero || '') + ' · ' + (S.config.empresa || 'YJV Clima y Confort'),
      body: 'Hola ' + (q.clienteNombre || '').split(' ')[0] + ',\n\nTe adjunto el presupuesto ' + (q.numero || '') + ' por un total de ' + eur(q.calc.total) + ' (IVA incluido).\n\nCualquier duda, llámame al ' + (S.config.telefono || '') + '.\n\nUn saludo,\n' + (S.config.empresa || '') });
    save(); say('Enviando el presupuesto a ' + q.email + '…', true);
    sync();
  }
  function flushOutbox() {
    var p = Promise.resolve();
    S.outbox.slice().forEach(function (o) {
      p = p.then(function () {
        if (busy) return; busy = true;
        return api('sendQuote', o).then(function (j) {
          S.outbox = S.outbox.filter(function (x) { return x.key !== o.key; }); applyServer(j);
          var q = byId('presupuestos', o.quoteId);
          say(j.duplicado ? 'Ya estaba enviado a ' + o.to + '; no lo he mandado otra vez.' : 'Enviado a ' + o.to + '. Lo he apuntado en la ficha de ' + (q ? q.clienteNombre : 'el cliente') + '.');
        }).catch(function (e) {
          if (e.srv) { S.outbox = S.outbox.filter(function (x) { return x.key !== o.key; }); save(); say('No se ha podido enviar: ' + e.message); }
          else setSync('⚠ envío pendiente, reintento');
        }).then(function () { busy = false; });
      });
    });
    return p;
  }

  /* ---------- voz ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function speak(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, '')); u.lang = 'es-ES'; u.rate = 1.02;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^es(-|_)ES/i.test(x.lang); });
    if (v.length) u.voice = v.find(function (x) { return /m[oó]nica|paulina|lucia|marisol/i.test(x.name); }) || v[0];
    u.onend = function () { if (S.autoListen && S.session && S.session.ask && view === 'hablar') listen(); };
    speechSynthesis.speak(u);
  }
  function say(text, quiet) { S.chat.push({ a: text }); save(); if (view === 'hablar') render(); if (!quiet) speak(text); }
  function listen() {
    if (!SR) { var i = document.getElementById('txt'); if (i) i.focus(); return; }
    if (rec) { rec.stop(); return; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    var r = new SR(), final = '', box = document.getElementById('interim');
    r.lang = 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = function (ev) { var t = ''; for (var k = 0; k < ev.results.length; k++) t += ev.results[k][0].transcript; final = t; if (box) box.textContent = t; };
    r.onerror = function (ev) { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') say('Safari no deja usar el micrófono. Ve a Ajustes del iPhone › Safari › Micrófono y elige «Permitir». Mientras, usa el micro del teclado.', true); };
    r.onend = function () { rec = null; mic(false); if (box) box.textContent = ''; if (final.trim()) handle(final.trim()); };
    rec = r; mic(true);
    try { r.start(); } catch (e) { rec = null; mic(false); }
  }
  function mic(on) { var b = document.getElementById('mic'); if (b) { b.classList.toggle('rec', on); b.textContent = on ? '■ Escuchando… (toca para parar)' : '🎙️ Hablar'; } }

  function handle(text) {
    S.chat.push({ u: text });
    var out = YJV.process(text, S.session, data(), new Date());
    S.session = out.session || {};
    var sends = [];
    out.effects.forEach(function (e) {
      if (e.type === 'saveQuote') {
        var ex = byId('presupuestos', e.quote.id) || {};
        var q = upsert('presupuestos', Object.assign({}, ex, e.quote, { creado: ex.creado || new Date().toISOString(), numero: ex.numero || nextNumero() }));
        lastPdf = YJVPDF.build(q, byId('clientes', q.clienteId), S.config);
      } else if (e.type === 'saveCliente') upsert('clientes', Object.assign({}, byId('clientes', e.cliente.id) || {}, e.cliente));
      else if (e.type === 'saveCita') upsert('citas', Object.assign({ creado: new Date().toISOString() }, e.cita, { estado: 'activa' }));
      else if (e.type === 'cancelCita') { var c = byId('citas', e.citaId); if (c) upsert('citas', Object.assign({}, c, { estado: 'cancelada', deleted: true })); }
      else if (e.type === 'setQuoteEstado') { var p = byId('presupuestos', e.quoteId); if (p) upsert('presupuestos', Object.assign({}, p, { estado: e.estado })); }
      else if (e.type === 'sendQuote') sends.push(e.quoteId);
    });
    if (out.say) say(out.say); else { save(); render(); }
    sends.forEach(sendQuote);
    later();
  }
  function nextNumero() {
    var y = new Date().getFullYear(), n = 0;
    S.presupuestos.forEach(function (p) { var m = /^P-(\d{4})-(\d+)$/.exec(p.numero || ''); if (m && +m[1] === y) n = Math.max(n, +m[2]); });
    return 'P-' + y + '-' + String(n + 1).padStart(3, '0');
  }

  /* ---------- pantallas ---------- */
  var V = {};
  V.hablar = function () {
    var q = S.session && S.session.draft && byId('presupuestos', S.session.draft.id), h = '';
    h += '<div class="card"><button id="mic" class="mic" data-act="listen">🎙️ Hablar</button><div id="interim" class="small" style="min-height:20px;margin-top:6px"></div>';
    h += '<div class="row"><input id="txt" placeholder="…o escribe / dicta con el teclado" enterkeyhint="send"><button class="b p" data-act="txt" style="flex:0">➤</button></div>';
    if (!SR) h += '<p class="small">Este navegador no tiene reconocimiento de voz: usa el micrófono del teclado del iPhone en la casilla.</p>';
    if (S.session && S.session.ask && S.session.ask.opts && S.session.ask.opts.length) h += '<div class="chips">' + S.session.ask.opts.map(function (o) { return '<button data-say="' + esc(o.nombre) + '">' + esc(o.nombre) + (o.precio != null ? ' · ' + eur(o.precio) : '') + '</button>'; }).join('') + '</div>';
    h += '</div>';
    if (q) h += quoteCard(q, true);
    h += '<div class="msgs">' + S.chat.slice(-12).map(function (m) { return m.u ? '<div class="m u">' + esc(m.u) + '</div>' : '<div class="m a">' + esc(m.a) + '</div>'; }).join('') + '</div>';
    if (!S.chat.length) h += '<div class="card small"><b>Prueba a decir:</b><div class="chips">' + ['Envía por correo a Juan Pérez un presupuesto de un Haier 1x1 de 3.500 frigorías, con instalación y tres metros de tubería incluidos', 'Mañana tengo visita con Laura a las tres. Llámame a las dos', 'Si el viernes sigue pendiente el presupuesto de Juan, llámame a las diez'].map(function (t) { return '<button data-say="' + esc(t) + '">«' + esc(t) + '»</button>'; }).join('') + '</div></div>';
    else h += '<button class="b" data-act="clearchat">Nueva conversación</button>';
    return h;
  };
  function quoteCard(q, actions) {
    var c = q.calc, env = S.envios.filter(function (e) { return e.quoteId === q.id; });
    var h = '<div class="card"><div class="row"><h2 style="flex:3">' + esc(q.numero || '') + ' · ' + esc(q.clienteNombre) + '</h2><span class="st ' + esc(q.estado) + '" style="flex:0;white-space:nowrap">' + esc(q.estado) + '</span></div>';
    h += '<table>' + c.lineas.map(function (l) { return '<tr><td>' + esc(l.concepto) + '</td><td class="n">' + String(l.cantidad).replace('.', ',') + ' ' + l.unidad + '</td><td class="n">' + (l.tipo === 'incluido' ? 'incluido' : eur(l.importe)) + '</td></tr>'; }).join('');
    h += '<tr><td colspan="2" class="n">Base</td><td class="n">' + eur(c.base) + '</td></tr><tr><td colspan="2" class="n">IVA ' + c.iva + ' %</td><td class="n">' + eur(c.cuotaIva) + '</td></tr><tr><th colspan="2" class="n">TOTAL</th><th class="n">' + eur(c.total) + '</th></tr></table>';
    h += '<p class="small">Para: ' + esc(q.email || '—') + (env.length ? '<br>Enviado: ' + env.map(function (e) { return madrid(e.fecha) + ' (v' + e.version + ')'; }).join(', ') : '') + '</p>';
    h += '<div class="row"><button class="b" data-pdf="' + q.id + '">Ver PDF</button><button class="b" data-share="' + q.id + '">Compartir PDF</button>' + (actions ? '<button class="b g" data-send="' + q.id + '">Envíalo</button>' : '') + '</div>';
    return h + '</div>';
  }
  V.presupuestos = function () {
    var l = live(S.presupuestos).sort(function (a, b) { return (b.creado || '').localeCompare(a.creado || ''); });
    if (!l.length) return '<div class="card">Aún no hay presupuestos. Ve a «Hablar» y dicta uno.</div>';
    return l.map(function (q) { return quoteCard(q, true).replace('</div></div>', '</div><div class="row" style="margin-top:6px"><button class="b" data-est="aceptado:' + q.id + '">Aceptado</button><button class="b" data-est="rechazado:' + q.id + '">Rechazado</button><button class="b d" data-delq="' + q.id + '">Borrar</button></div></div>'); }).join('');
  };
  function callOf(id) { return (S.llamadas || []).find(function (l) { return l.id === 'call-' + id; }); }
  V.agenda = function () {
    var now = Date.now() - 3 * 3600e3, l = live(S.citas).sort(function (a, b) { return a.inicio.localeCompare(b.inicio); });
    var fut = l.filter(function (c) { return new Date(c.inicio) >= now; }), past = l.filter(function (c) { return new Date(c.inicio) < now; });
    function item(c) {
      var cl = callOf(c.id);
      return '<div class="item"><b>' + esc(c.tipo === 'seguimiento' ? 'Seguimiento · presupuesto de ' + c.persona : (c.tipo.charAt(0).toUpperCase() + c.tipo.slice(1)) + (c.persona ? ' con ' + c.persona : '')) + '</b><br><span class="small">' + madrid(c.inicio) + '</span>' +
        (c.llamada ? '<br><span class="small">📞 ' + madrid(c.llamada, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) + ' · «' + esc(c.mensaje) + '»' + (c.condicion ? ' · solo si sigue pendiente' : '') + '</span> <span class="st ' + esc(cl ? cl.estado : '') + '">' + esc(cl ? cl.estado + (cl.detalle && cl.estado !== 'contestada' ? ': ' + cl.detalle : '') : hasSrv() ? 'sin sincronizar' : 'falta servidor') + '</span>' : '') +
        '<div style="margin-top:4px"><button class="b d" data-delc="' + c.id + '">Cancelar</button></div></div>';
    }
    var h = '<div class="card"><h2>Próximas</h2>' + (fut.length ? fut.map(item).join('') : '<p class="muted">Nada apuntado. Di, por ejemplo: «Mañana tengo visita con Laura a las tres. Llámame a las dos».</p>') + '<p class="small">Para cambiar algo, dilo en «Hablar»: «Pasa la visita con Laura a las cinco», «Cancela la visita con Laura».</p></div>';
    var pr = (S.llamadas || []).filter(function (x) { return x.origen === 'prueba'; }).slice(-5).reverse();
    if (pr.length) h += '<div class="card"><h2>Llamadas de prueba</h2>' + pr.map(function (x) { return '<div class="item small">' + madrid(x.when) + ' <span class="st ' + esc(x.estado) + '">' + esc(x.estado) + '</span> ' + esc(x.detalle || '') + '</div>'; }).join('') + '</div>';
    if (past.length) h += '<div class="card"><h2>Pasadas</h2>' + past.slice(-10).reverse().map(item).join('') + '</div>';
    return h;
  };
  V.clientes = function () {
    if (ficha) {
      var c = byId('clientes', ficha); if (!c) { ficha = null; return V.clientes(); }
      var qs = live(S.presupuestos).filter(function (q) { return q.clienteId === c.id; }), env = S.envios.filter(function (e) { return e.clienteId === c.id; });
      return '<div class="card"><button class="b" data-act="back">‹ Clientes</button><h2>' + esc(c.nombre) + '</h2>' + ['nombre', 'email', 'telefono', 'direccion', 'notas'].map(function (k) { return '<label>' + k + '</label><input data-cf="' + k + '" value="' + esc(c[k]) + '">'; }).join('') +
        '<h3>Envíos registrados</h3>' + (env.length ? env.map(function (e) { return '<div class="item small">📧 ' + madrid(e.fecha) + ' · ' + esc(e.numero) + ' v' + e.version + ' · ' + eur(e.total) + ' → ' + esc(e.to) + (e.pdfUrl ? ' · <a href="' + esc(e.pdfUrl) + '" target="_blank">PDF en Drive</a>' : '') + '</div>'; }).join('') : '<p class="muted">Ninguno.</p>') +
        '<h3>Presupuestos</h3>' + (qs.length ? qs.map(function (q) { return '<div class="item small">' + esc(q.numero) + ' · ' + eur(q.calc.total) + ' <span class="st ' + esc(q.estado) + '">' + esc(q.estado) + '</span></div>'; }).join('') : '<p class="muted">Ninguno.</p>') +
        '<p><button class="b d" data-delcli="' + c.id + '">Borrar cliente</button></p></div>';
    }
    return '<div class="card"><h2>Clientes</h2>' + live(S.clientes).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); }).map(function (c) { return '<div class="item" data-ficha="' + c.id + '"><b>' + esc(c.nombre) + '</b><br><span class="small">' + esc(c.email || 'sin correo') + ' · ' + esc(c.telefono || '') + '</span></div>'; }).join('') +
      '<h3>Nuevo cliente</h3><input id="nc-nombre" placeholder="Nombre"><input id="nc-email" placeholder="Correo" type="email" style="margin-top:6px"><input id="nc-tel" placeholder="Teléfono" type="tel" style="margin-top:6px"><p><button class="b p" data-act="addcli">Añadir</button></p></div>';
  };
  function inp(col, it, k, type) { return '<input data-col="' + col + '" data-id="' + it.id + '" data-k="' + k + '" value="' + esc(k === 'incluye' ? (it.incluye || {}).tuberia || 0 : it[k]) + '"' + (type ? ' inputmode="decimal"' : '') + '>'; }
  function lab(l, html, w) { w = w || 1; return '<div style="flex:' + w + ' 1 ' + Math.round(w * 38) + 'px"><label>' + l + '</label>' + html + '</div>'; }
  function block(col, title, fields, addTxt) {
    return '<div class="card"><h2>' + title + '</h2>' + live(S[col]).map(function (e) {
      return '<div class="item"><div class="row" style="align-items:flex-end">' + fields.map(function (f) { return lab(f[1], inp(col, e, f[0], f[2]), f[3]); }).join('') + '<button class="b d" style="flex:0" data-del="' + col + ':' + e.id + '">✕</button></div></div>';
    }).join('') + '<p><button class="b" data-add="' + col + '">' + addTxt + '</button></p></div>';
  }
  V.catalogo = function () {
    var h = block('equipos', 'Equipos', [['marca', 'Marca', 0, 2], ['modelo', 'Modelo', 0, 3], ['tipo', 'Tipo', 0, 1.3], ['frigorias', 'Frig.', 1, 1.6], ['precio', '€ sin IVA', 1, 1.8]], '+ Equipo');
    h += block('instalaciones', 'Instalaciones', [['nombre', 'Nombre', 0, 4], ['precio', '€ sin IVA', 1, 1.6], ['incluye', 'm tubería incluidos', 1, 1.6]], '+ Instalación');
    h += block('extras', 'Extras (tubería, canaleta…)', [['nombre', 'Nombre', 0, 4], ['unidad', 'm / ud', 0, 1.2], ['precio', '€ sin IVA', 1, 1.6]], '+ Extra');
    h += '<div class="card"><h2>CSV</h2><p class="small">Columnas (separador ; o ,): categoria (equipo / instalacion / extra), marca, modelo, nombre, tipo, frigorias, kw, precio, unidad (m o ud), incluye (p. ej. tuberia:3). Si ya existe, se actualiza el precio.</p>' +
      '<div class="row"><label class="b" style="text-align:center;margin:0;color:#0b5cab;font-size:16px">Importar CSV<input type="file" id="csv" accept=".csv,text/csv,text/plain" style="display:none"></label><button class="b" data-act="export">Exportar CSV</button></div><div id="csvres" class="small"></div></div>';
    return h;
  };
  V.ajustes = function () {
    var c = S.config, i = S.info || {};
    function f(k, l, t) { return '<label>' + l + '</label><input data-cfg="' + k + '" value="' + esc(c[k]) + '"' + (t ? ' inputmode="decimal"' : '') + '>'; }
    return '<div class="card"><h2>Presupuestos</h2>' + f('iva', 'IVA (%)', 1) + f('validezDias', 'Validez (días)', 1) + f('empresa', 'Empresa') + f('direccion', 'Dirección') + f('telefono', 'Teléfono que sale en el PDF') + f('email', 'Correo que sale en el PDF') + f('cif', 'CIF/NIF') + f('garantia', 'Texto de garantía') + '</div>' +
      '<div class="card"><h2>Servidor privado (Google)</h2><p class="small">Envía los correos, crea los avisos en Calendar y hace las llamadas aunque la app esté cerrada.</p><label>Dirección del servidor</label><input id="srv-url" value="' + esc(S.srv.url) + '" placeholder="https://script.google.com/macros/s/…/exec"><label>Clave</label><input id="srv-tok" value="' + esc(S.srv.token) + '" type="password"><p><button class="b p" data-act="srv">Guardar y probar</button></p>' +
      (hasSrv() ? '<p class="small">Correo: ' + esc(i.correo || '?') + ' · Calendario: ' + esc(i.calendario || '?') + ' · Telefonía: ' + esc(i.telefonia || '?') + '</p>' : '') + '</div>' +
      '<div class="card"><h2>Llamadas a mi número habitual</h2><p class="small">El número se guarda solo en tu servidor privado, no en esta página. Guardado: <b>' + esc(i.telefono || 'ninguno') + '</b></p><div class="row"><input id="phone" type="tel" placeholder="6XX XXX XXX"><button class="b p" data-act="phone" style="flex:0">Guardar</button></div>' +
      '<h3>Llamada de prueba</h3><div class="row"><select id="tc-min"><option value="2">dentro de 2 min</option><option value="5">dentro de 5 min</option><option value="10">dentro de 10 min</option></select><button class="b" data-act="testcall">Programar</button></div><p class="small">Cierra la app después de programarla.</p></div>' +
      '<div class="card"><h2>Voz</h2><label><input type="checkbox" id="autol" style="width:auto"' + (S.autoListen ? ' checked' : '') + '> Escuchar la respuesta automáticamente cuando te pregunte algo</label></div>' +
      '<div class="card"><button class="b d" data-act="reset">Restablecer datos de prueba</button><p class="small">Borra lo de este iPhone y vuelve al cliente ficticio y los precios de ejemplo.</p></div>';
  };
  function render() {
    $v.innerHTML = V[view]();
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === view); });
    if (view === 'hablar') window.scrollTo(0, document.body.scrollHeight);
  }

  /* ---------- eventos ---------- */
  document.getElementById('tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; view = b.dataset.v; ficha = null; render(); window.scrollTo(0, 0); if (view !== 'hablar') sync(); });
  function openPdf(id, share) {
    var q = byId('presupuestos', id), pdf = YJVPDF.build(q, byId('clientes', q.clienteId), S.config);
    if (share && navigator.canShare) { var file = new File([pdf.blob], pdf.filename, { type: 'application/pdf' }); if (navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: pdf.filename }).catch(function () {}); }
    window.open(URL.createObjectURL(pdf.blob), '_blank');
  }
  $v.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-say],[data-pdf],[data-share],[data-send],[data-est],[data-delq],[data-delc],[data-ficha],[data-del],[data-add],[data-delcli]'); if (!t) return;
    var d = t.dataset, a = d.act;
    if (a === 'listen') return listen();
    if (a === 'txt') { var i = document.getElementById('txt'); if (i.value.trim()) handle(i.value.trim()); return; }
    if (d.say) return handle(d.say);
    if (d.pdf) return openPdf(d.pdf);
    if (d.share) return openPdf(d.share, true);
    if (d.send) { if (view !== 'hablar') { view = 'hablar'; } return sendQuote(d.send); }
    if (d.est) { var p = d.est.split(':'), q = byId('presupuestos', p[1]); upsert('presupuestos', Object.assign({}, q, { estado: p[0] })); later(); return render(); }
    if (d.delq) { if (!confirm('¿Borrar este presupuesto?')) return; upsert('presupuestos', Object.assign({}, byId('presupuestos', d.delq), { deleted: true })); later(); return render(); }
    if (d.delc) { if (!confirm('¿Cancelar la cita y su llamada?')) return; upsert('citas', Object.assign({}, byId('citas', d.delc), { deleted: true, estado: 'cancelada' })); later(); return render(); }
    if (d.ficha) { ficha = d.ficha; return render(); }
    if (d.delcli) { if (!confirm('¿Borrar este cliente?')) return; upsert('clientes', Object.assign({}, byId('clientes', d.delcli), { deleted: true })); ficha = null; later(); return render(); }
    if (d.del) { var x = d.del.split(':'); upsert(x[0], Object.assign({}, byId(x[0], x[1]), { deleted: true })); later(); return render(); }
    if (d.add) { var base = { equipos: { marca: '', modelo: '', tipo: '1x1', precio: 0 }, instalaciones: { nombre: 'Nueva instalación', tipo: '1x1', precio: 0, incluye: { tuberia: 0 } }, extras: { nombre: '', unidad: 'ud', precio: 0, clave: '' } }[d.add]; upsert(d.add, Object.assign({ id: YJV.uid(d.add.slice(0, 3)) }, base)); later(); return render(); }
    if (a === 'clearchat') { S.chat = []; S.session = {}; lastPdf = null; save(); return render(); }
    if (a === 'back') { ficha = null; return render(); }
    if (a === 'addcli') { var n = document.getElementById('nc-nombre').value.trim(); if (!n) return; upsert('clientes', { id: YJV.uid('cli'), nombre: n, email: document.getElementById('nc-email').value.trim(), telefono: document.getElementById('nc-tel').value.trim() }); later(); return render(); }
    if (a === 'export') { var blob = new Blob(['\ufeff' + YJV.catalogToCSV({ equipos: S.equipos, instalaciones: S.instalaciones, extras: S.extras })], { type: 'text/csv' }), l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'catalogo-yjv.csv'; document.body.appendChild(l); l.click(); l.remove(); return; }
    if (a === 'srv') { S.srv.url = document.getElementById('srv-url').value.trim(); S.srv.token = document.getElementById('srv-tok').value.trim(); save(); return sync().then(function () { render(); alert(document.getElementById('sync').textContent); }); }
    if (a === 'phone') { if (!hasSrv()) return alert('Primero conecta el servidor.'); return api('setPhone', { phone: document.getElementById('phone').value }).then(function (j) { applyServer(j); render(); alert(j.mensaje); }).catch(function (e) { alert(e.message); }); }
    if (a === 'testcall') { if (!hasSrv()) return alert('Primero conecta el servidor.'); return api('testCall', { minutos: +document.getElementById('tc-min').value, mensaje: 'Hola, soy YJV Gestión. Esta es la llamada de prueba. Si me oyes, funciona.' }).then(function (j) { applyServer(j); render(); alert(j.mensaje + ' Ya puedes cerrar la app.'); }).catch(function (e) { alert(e.message); }); }
    if (a === 'reset') { if (!confirm('¿Restablecer los datos de prueba de este iPhone?')) return; var srv = S.srv; S = fresh(); S.srv = srv; save(); later(); return render(); }
  });
  $v.addEventListener('keydown', function (e) { if (e.target.id === 'txt' && e.key === 'Enter' && e.target.value.trim()) handle(e.target.value.trim()); });
  $v.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset;
    if (d.col) {
      var it = Object.assign({}, byId(d.col, d.id)), v = t.value;
      if (d.k === 'incluye') it.incluye = Object.assign({}, it.incluye, { tuberia: YJV.parseNum(v) || 0 });
      else it[d.k] = ['precio', 'frigorias', 'kw'].indexOf(d.k) >= 0 ? YJV.parseNum(v) : d.k === 'unidad' ? (/^m/i.test(v) ? 'm' : 'ud') : v;
      if (d.col === 'extras' && d.k === 'nombre' && !it.clave) it.clave = YJV.norm(v).split(' ')[0];
      upsert(d.col, it); later();
    } else if (d.cfg) { S.config = Object.assign({}, S.config, (function (o) { o[d.cfg] = ['iva', 'validezDias'].indexOf(d.cfg) >= 0 ? YJV.parseNum(t.value) : t.value; return o; })({}), { updatedAt: Date.now() }); later(); }
    else if (d.cf) { var c = Object.assign({}, byId('clientes', ficha)); c[d.cf] = t.value; upsert('clientes', c); later(); }
    else if (t.id === 'autol') { S.autoListen = t.checked; save(); }
    else if (t.id === 'csv' && t.files[0]) {
      var r = new FileReader();
      r.onload = function () {
        var cat = { equipos: S.equipos, instalaciones: S.instalaciones, extras: S.extras }, res = YJV.importCatalogCSV(String(r.result).replace(/^\ufeff/, ''), cat);
        later(); render();
        document.getElementById('csvres').textContent = 'Importados: ' + res.equipos + ' equipos, ' + res.instalaciones + ' instalaciones, ' + res.extras + ' extras.' + (res.errores.length ? ' Avisos: ' + res.errores.join(' · ') : '');
      };
      r.readAsText(t.files[0], 'utf-8');
    }
  });
  if (window.speechSynthesis) speechSynthesis.getVoices();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
  setInterval(function () { if (!document.hidden) sync(); }, 60000);
  render(); sync();
  window.__yjv = { S: function () { return S; }, handle: handle };
})();
