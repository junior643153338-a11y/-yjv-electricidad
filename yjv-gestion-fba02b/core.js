/* YJV Gestión: lógica pura (texto hablado, fechas Europe/Madrid, catálogo, cálculo y diálogo). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YJV = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TZ = 'Europe/Madrid';

  /* ---------- texto ---------- */
  function strip(s) { return (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function norm(s) {
    var t = strip(s).toLowerCase();
    t = t.replace(/(\d),(\d)/g, '$1.$2');
    t = t.replace(/\b(\d{1,3})((?:\.\d{3})+)\b/g, function (m, a, b) { return a + b.replace(/\./g, ''); });
    t = t.replace(/(\d)\s*(?:h|:)\s*(\d{2})\b/g, '$1:$2');
    t = t.replace(/[¿?¡!,;«»"“”()]/g, ' ').replace(/\.(\s|$)/g, ' . ').replace(/\s+/g, ' ').trim();
    return numWords(t);
  }
  var UNITS = { cero: 0, uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
  var TENS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  var HUND = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
  function isNumWord(w) { return w in UNITS || w in TENS || w in HUND || w === 'mil'; }
  function numWords(t) {
    var w = t.split(' '), out = [], i = 0;
    while (i < w.length) {
      var tok = w[i];
      var startsNum = isNumWord(tok) || (/^\d+$/.test(tok) && w[i + 1] === 'mil');
      if ((tok === 'un' || tok === 'una') && !/^(metro|mil|hora|minuto|cuarto)/.test(w[i + 1] || '')) startsNum = false;
      if (!startsNum) { out.push(tok); i++; continue; }
      var total = 0, cur = 0, j = i, lastTen = false;
      while (j < w.length) {
        var x = w[j];
        if (/^\d+$/.test(x) && j === i) { cur += +x; lastTen = false; }
        else if (x in UNITS) { if (j > i && !lastTen && cur % 100 !== 0 && cur % 1000 !== 0) break; cur += UNITS[x]; lastTen = false; }
        else if (x in TENS) { cur += TENS[x]; lastTen = true; }
        else if (x in HUND) { cur += HUND[x]; lastTen = false; }
        else if (x === 'mil') { cur = (cur || 1) * 1000; total += cur; cur = 0; lastTen = false; }
        else if (x === 'y' && lastTen && w[j + 1] in UNITS && UNITS[w[j + 1]] < 10) { j++; continue; }
        else break;
        j++;
      }
      out.push(String(total + cur)); i = j;
    }
    return out.join(' ').replace(/(\d+) coma (\d+)/g, '$1.$2');
  }
  function words(s) { return norm(s).split(' ').filter(Boolean); }
  var STOP = ['a', 'al', 'el', 'la', 'los', 'las', 'de', 'del', 'en', 'y', 'con', 'para', 'por', 'un', 'una', 'que', 'su', 'mi', 'lo', 'le', 'se'];

  /* ---------- dinero ---------- */
  function r2(n) { return Math.round((+n || 0) * 100) / 100; }
  function fmtEUR(n) {
    var s = r2(n).toFixed(2).split('.');
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + s[1] + ' €';
  }
  function sayEUR(n) {
    n = r2(n); var e = Math.floor(n), c = Math.round((n - e) * 100);
    return e + (e === 1 ? ' euro' : ' euros') + (c ? ' con ' + c : '');
  }
  function parseNum(v) {
    if (typeof v === 'number') return v;
    var s = (v || '').toString().trim().replace(/[€\s]/g, '');
    if (!s) return 0;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = parseFloat(s); return isNaN(n) ? 0 : n;
  }

  /* ---------- fechas en Europe/Madrid ---------- */
  var dtf = null;
  function parts(date) {
    dtf = dtf || new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false });
    var o = {}; dtf.formatToParts(date).forEach(function (p) { o[p.type] = p.value; });
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday];
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: wd };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(p) { return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function madridToDate(dateStr, timeStr) {
    var a = dateStr.split('-').map(Number), b = (timeStr || '00:00').split(':').map(Number);
    var guess = Date.UTC(a[0], a[1] - 1, a[2], b[0], b[1]);
    for (var k = 0; k < 2; k++) {
      var p = parts(new Date(guess));
      var diff = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Date.UTC(a[0], a[1] - 1, a[2], b[0], b[1]);
      guess -= diff;
    }
    return new Date(guess);
  }
  function addDays(dateStr, n) {
    var a = dateStr.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function weekday(dateStr) { var a = dateStr.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay(); }
  var DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  var DIAS_TXT = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaTxt(dateStr, now) {
    var today = ymd(parts(now || new Date()));
    var a = dateStr.split('-').map(Number), base = DIAS_TXT[weekday(dateStr)] + ' ' + a[2] + ' de ' + MESES[a[1] - 1];
    if (dateStr === today) return 'hoy, ' + base;
    if (dateStr === addDays(today, 1)) return 'mañana, ' + base;
    return base;
  }
  function horaHablada(t) {
    var b = t.split(':').map(Number), h = b[0], m = b[1];
    var next = false, suf = '';
    if (m === 30) suf = ' y media'; else if (m === 15) suf = ' y cuarto'; else if (m === 45) { suf = ' menos cuarto'; next = true; } else if (m) suf = ' y ' + m;
    var h12 = (h + (next ? 1 : 0)) % 12; if (h12 === 0) h12 = 12;
    var HW = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
    return (h12 === 1 ? 'la una' : 'las ' + HW[h12]) + suf;
  }

  function parseDate(t, now) {
    var today = ymd(parts(now)), m;
    t = t.replace(/(de|por) la manana/g, 'AMX');
    if (/pasado manana/.test(t)) return addDays(today, 2);
    if (/\bmanana\b/.test(t)) return addDays(today, 1);
    if (/\bhoy\b|esta tarde|esta noche|esta manana/.test(t)) return today;
    if ((m = t.match(/dentro de (\d+) dias?/))) return addDays(today, +m[1]);
    if ((m = t.match(/\b(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/))) {
      var mo = m[2] === 'setiembre' ? 9 : MESES.indexOf(m[2]) + 1, y = +today.slice(0, 4);
      var ds = y + '-' + pad(mo) + '-' + pad(+m[1]);
      if (ds < today) ds = (y + 1) + '-' + pad(mo) + '-' + pad(+m[1]);
      return ds;
    }
    if ((m = t.match(/\b(?:el )?dia (\d{1,2})\b/))) {
      var td = today.split('-').map(Number), d = +m[1], yy = td[0], mm = td[1];
      if (d < td[2]) { mm++; if (mm > 12) { mm = 1; yy++; } }
      return yy + '-' + pad(mm) + '-' + pad(d);
    }
    for (var i = 0; i < 7; i++) {
      var re = new RegExp('\\b(proximo |este |el )?' + DIAS[i] + '( que viene| proximo)?\\b');
      if ((m = t.match(re))) {
        var cur = weekday(today), diff = (i - cur + 7) % 7;
        if (diff === 0 && (/proximo|que viene/.test(m[0]))) diff = 7;
        return addDays(today, diff);
      }
    }
    return null;
  }
  // Devuelve "HH:MM" para el primer "a las X" del texto.
  function parseTime(t) {
    var m, h, mi = 0;
    t = t.replace(/(de|por) la manana/g, 'AMX');
    if (/\bmediodia\b/.test(t)) return '12:00';
    m = t.match(/\b(?:a|sobre|hacia|para) (?:las? )?(?:(una)|(\d{1,2})(?::(\d{2}))?)(?: (?:y|con) (media|cuarto|\d{1,2})| menos (cuarto|\d{1,2}))?(?: (?:en punto|horas?))?(?: (AMX|de la tarde|de la noche|pm|am))?/);
    if (!m) m = t.match(/\b()(\d{1,2}):(\d{2})()()(?: (AMX|de la tarde|de la noche|pm|am))?/);
    if (!m) return null;
    h = m[1] ? 1 : +m[2];
    if (m[3]) mi = +m[3];
    if (m[4]) mi = m[4] === 'media' ? 30 : m[4] === 'cuarto' ? 15 : +m[4];
    if (m[5]) { mi = 60 - (m[5] === 'cuarto' ? 15 : +m[5]); h -= 1; }
    var mark = m[6] || '';
    if (h > 23 || mi > 59) return null;
    if (h < 12) {
      if (/tarde|noche|pm/.test(mark)) h += 12;
      else if (!/AMX|am/.test(mark) && h >= 1 && h <= 7) h += 12;
    }
    if (h === 12 && /AMX|am/.test(mark) && /noche/.test(mark)) h = 0;
    return pad(h) + ':' + pad(mi);
  }
  function parseRelBefore(t) {
    var m;
    if ((m = t.match(/(media hora|una hora|\d+ horas?|\d+ minutos?|un cuarto de hora|cuarto de hora) antes/))) {
      var s = m[1];
      if (/media hora/.test(s)) return 30;
      if (/cuarto/.test(s)) return 15;
      if (/una hora/.test(s)) return 60;
      var n = parseInt(s, 10); return /hora/.test(s) ? n * 60 : n;
    }
    return null;
  }
  // Separa la parte "llámame ..." del resto.
  var CALL_RE = /\b(llamame|llamarme|me llamas|avisame|recuerdamelo|recuerdame|dame un toque|haz que me llamen|me avisas|quiero que me llames|llamada)\b/;
  function splitCall(t) {
    var m = t.match(CALL_RE);
    if (!m) return { main: t, call: null };
    return { main: (t.slice(0, m.index) + ' ').trim(), call: t.slice(m.index) };
  }

  /* ---------- correo dictado ---------- */
  function spokenEmail(raw) {
    var t = strip(raw).toLowerCase();
    var direct = t.match(/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+/);
    if (direct) return direct[0];
    if (!/\barroba\b/.test(t)) return null;
    t = t.replace(/[,;:¿?¡!]/g, ' ').replace(/\s+/g, ' ');
    var pre = t.split(/\barroba\b/)[0].trim().split(' '), post = t.split(/\barroba\b/)[1].trim().split(' ');
    var stopPre = ['correo', 'email', 'mail', 'es', 'a', 'al', 'su', 'el', 'e-mail', 'electronico', 'manda', 'envia', 'enviar', 'pon', 'cambia', 'otro'];
    var a = []; for (var i = pre.length - 1; i >= 0; i--) { if (stopPre.indexOf(pre[i]) >= 0 && a.length) break; if (stopPre.indexOf(pre[i]) >= 0) continue; a.unshift(pre[i]); }
    var stopPost = ['y', 'con', 'el', 'la', 'por', 'para', 'envialo', 'gracias'];
    var b = []; for (var j = 0; j < post.length; j++) { if (stopPost.indexOf(post[j]) >= 0) break; b.push(post[j]); }
    function join(arr) {
      return arr.join(' ').replace(/guion bajo|barra baja/g, '_').replace(/\bguion\b/g, '-').replace(/\bpunto\b/g, '.').replace(/\s+/g, '').replace(/\.+$/, '');
    }
    var e = join(a) + '@' + join(b);
    return /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e) ? e : null;
  }

  /* ---------- clientes ---------- */
  function nameTokens(n) { return words(n).filter(function (w) { return STOP.indexOf(w) < 0 && !/^\d/.test(w); }); }
  function findClientsInText(text, clientes) {
    var tw = ' ' + words(text).join(' ') + ' ', best = 0, res = [];
    (clientes || []).forEach(function (c) {
      if (c.deleted) return;
      var toks = nameTokens(c.nombre); if (!toks.length) return;
      if (tw.indexOf(' ' + toks[0] + ' ') < 0) return;
      var score = 1; for (var i = 1; i < toks.length; i++) if (tw.indexOf(' ' + toks[i] + ' ') >= 0) score++;
      if (score > best) { best = score; res = [c]; } else if (score === best) res.push(c);
    });
    return res;
  }
  function matchClient(name, clientes) {
    var q = nameTokens(name); if (!q.length) return [];
    var exact = [], part = [];
    (clientes || []).forEach(function (c) {
      if (c.deleted) return;
      var toks = nameTokens(c.nombre);
      var all = q.every(function (w) { return toks.some(function (t) { return t === w || (w.length > 2 && t.indexOf(w) === 0); }); });
      if (!all) return;
      if (q.length === toks.length) exact.push(c); else part.push(c);
    });
    return exact.length ? exact : part;
  }
  var NAME_STOP = /^(a|al|el|la|las|los|en|hoy|manana|pasado|para|por|y|que|un|una|de|del|con|este|esta|presupuesto|presupuestos|sobre|hacia|si|llamame|avisame|sigue|esta|continua|pendiente|\d.*|lunes|martes|miercoles|jueves|viernes|sabado|domingo)$/;
  function extractNameAfter(rawText, triggerRe) {
    var w = strip(rawText).replace(/[¿?¡!,;.«»"]/g, ' ').split(/\s+/).filter(Boolean), out = [];
    for (var i = 0; i < w.length; i++) {
      if (triggerRe.test(w[i].toLowerCase())) {
        for (var j = i + 1; j < w.length && out.length < 4; j++) {
          var lw = w[j].toLowerCase();
          if (NAME_STOP.test(lw) && !(out.length && /^(de|del)$/.test(lw) && w[j + 1] && /^[A-Z]/.test(w[j + 1]))) break;
          out.push(w[j]);
        }
        if (out.length) break;
      }
    }
    return out.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(' ');
  }

  /* ---------- catálogo ---------- */
  function parseEquipoCrit(t, equipos) {
    var c = {}, m;
    var marcas = {}; (equipos || []).forEach(function (e) { if (e.marca && !e.deleted) marcas[norm(e.marca)] = e.marca; });
    Object.keys(marcas).forEach(function (k) { if ((' ' + t + ' ').indexOf(' ' + k + ' ') >= 0) c.marca = marcas[k]; });
    if ((m = t.match(/\b(\d) ?(?:x|por) ?(\d)\b/))) c.tipo = m[1] + 'x' + m[2];
    else if (/\bmulti ?split\b/.test(t)) c.tipo = 'multisplit';
    else if (/\bconductos?\b/.test(t)) c.tipo = 'conductos';
    else if (/\bcassette|casete\b/.test(t)) c.tipo = 'cassette';
    else if (/\bsplit\b/.test(t)) c.tipo = '1x1';
    if ((m = t.match(/\b(\d{3,5}) ?(?:frigorias|frigorías|frigos|frig|fg)\b/))) c.frigorias = +m[1];
    else if ((m = t.match(/\b(\d+(?:\.\d+)?) ?(?:kw|kilovatios|kilowatios|kilos)\b/))) c.kw = +m[1];
    var toks = {};
    (equipos || []).forEach(function (e) { if (!e.deleted) nameTokens(e.modelo).forEach(function (w) { if (w.length > 2 && !/^\d+$/.test(w)) toks[w] = 1; }); });
    var mt = Object.keys(toks).filter(function (w) { return (' ' + t + ' ').indexOf(' ' + w + ' ') >= 0; });
    if (mt.length) c.modelo = mt;
    var exact = (equipos || []).filter(function (e) { return !e.deleted && (' ' + t + ' ').indexOf(' ' + norm(e.modelo) + ' ') >= 0; })
      .sort(function (a, b) { return b.modelo.length - a.modelo.length; });
    if (exact.length) c.modeloId = exact[0].id;
    return c;
  }
  function hasCrit(c) { return !!(c && (c.marca || c.tipo || c.frigorias || c.kw || c.modelo || c.modeloId)); }
  function matchEquipos(c, equipos) {
    var list = (equipos || []).filter(function (e) { return !e.deleted; });
    if (c.modeloId) { var ex = list.filter(function (e) { return e.id === c.modeloId; }); if (ex.length) return ex; }
    if (c.marca) list = list.filter(function (e) { return norm(e.marca) === norm(c.marca); });
    if (c.tipo) list = list.filter(function (e) { return norm(e.tipo) === norm(c.tipo); });
    if (c.modelo) list = list.filter(function (e) { var mt = nameTokens(e.modelo); return c.modelo.every(function (w) { return mt.indexOf(w) >= 0; }); });
    if (c.frigorias) list = list.filter(function (e) { return e.frigorias && Math.abs(e.frigorias - c.frigorias) <= c.frigorias * 0.15; });
    if (c.kw) list = list.filter(function (e) { return e.kw && Math.abs(e.kw - c.kw) <= 0.3; });
    return list.sort(function (a, b) { return a.precio - b.precio; });
  }
  function equipoTxt(e) { return e.marca + ' ' + e.modelo; }

  /* ---------- cálculo ---------- */
  function metered(cat) { return (cat.extras || []).filter(function (x) { return !x.deleted && x.unidad === 'm'; }); }
  function calcQuote(spec, cat, cfg) {
    var iva = cfg && cfg.iva != null ? +cfg.iva : 21, lines = [];
    var eq = (cat.equipos || []).find(function (e) { return e.id === spec.equipoId; });
    var qty = spec.cantidad || 1;
    if (eq) lines.push({ tipo: 'equipo', ref: eq.id, concepto: equipoTxt(eq) + (eq.frigorias ? ' (' + eq.frigorias + ' frigorías' + (eq.kw ? ', ' + eq.kw + ' kW' : '') + ')' : ''), cantidad: qty, unidad: 'ud', precio: +eq.precio });
    var ins = spec.instalacion ? (cat.instalaciones || []).find(function (i) { return i.id === spec.instalacionId; }) : null;
    if (ins) lines.push({ tipo: 'instalacion', ref: ins.id, concepto: ins.nombre, cantidad: qty, unidad: 'ud', precio: +ins.precio });
    var incluye = []; 
    metered(cat).forEach(function (x) {
      var key = x.clave || x.id, sm = (spec.metros || {})[key];
      var incIns = ins && ins.incluye && ins.incluye[key] ? +ins.incluye[key] * qty : 0;
      var included = incIns, total = incIns;
      if (sm) {
        if (sm.mode === 'incluidos') { included = sm.value; total = sm.value; }
        else if (sm.mode === 'adicionales') total = incIns + sm.value;
        else total = sm.value;
      }
      if (!ins && sm && sm.mode === 'incluidos') included = sm.value;
      var add = r2(Math.max(0, total - included)), inc = Math.min(included, total);
      if (inc > 0) { lines.push({ tipo: 'incluido', ref: x.id, clave: key, concepto: x.nombre + ' incluida (' + fmtM(inc) + ')', cantidad: inc, unidad: 'm', precio: 0 }); incluye.push(fmtM(inc) + ' de ' + x.nombre.toLowerCase()); }
      if (add > 0) lines.push({ tipo: 'adicional', ref: x.id, clave: key, concepto: x.nombre + ' adicional', cantidad: add, unidad: 'm', precio: +x.precio });
    });
    Object.keys(spec.unidades || {}).forEach(function (id) {
      var x = (cat.extras || []).find(function (e) { return e.id === id; }); var q = spec.unidades[id];
      if (x && q > 0) lines.push({ tipo: 'extra', ref: x.id, concepto: x.nombre, cantidad: q, unidad: x.unidad || 'ud', precio: +x.precio });
    });
    lines.forEach(function (l) { l.importe = r2(l.cantidad * l.precio); });
    var bruto = r2(lines.reduce(function (s, l) { return s + l.importe; }, 0)), desc = 0;
    if (spec.descuento) desc = spec.descuento.tipo === '%' ? r2(bruto * spec.descuento.valor / 100) : r2(spec.descuento.valor);
    var base = r2(bruto - desc), cuota = r2(base * iva / 100);
    return { lineas: lines, bruto: bruto, descuento: desc, base: base, iva: iva, cuotaIva: cuota, total: r2(base + cuota), incluye: incluye, equipo: eq || null, instalacion: ins || null };
  }
  function fmtM(n) { return (Math.round(n * 100) / 100).toString().replace('.', ',') + (n === 1 ? ' metro' : ' metros'); }

  /* ---------- análisis de frases de presupuesto ---------- */
  function parseQuoteFrag(t, cat) {
    var f = {}, m;
    var crit = parseEquipoCrit(t, cat.equipos); if (hasCrit(crit)) f.crit = crit;
    if (/\bsin (la )?instalacion\b|quita (la )?instalacion|solo (el )?(equipo|la maquina|el aparato|suministro)/.test(t)) f.instalacion = false;
    else if (/\b(con|y|incluye|anade|pon|mas) (la )?instalacion|\binstalado\b|\binstalacion incluida\b/.test(t)) f.instalacion = true;
    (cat.instalaciones || []).forEach(function (i) {
      if (i.deleted) return; var toks = nameTokens(i.nombre).filter(function (w) { return w !== 'instalacion'; });
      if (toks.length && /instalacion/.test(t) && toks.every(function (w) { return (' ' + t + ' ').indexOf(' ' + w + ' ') >= 0; })) { f.instalacion = true; f.instalacionId = i.id; }
    });
    if ((m = t.match(/\b(\d+) (?:equipos|maquinas|aparatos|unidades|splits)\b/)) || (m = t.match(/\bque sean (\d+)\b/))) f.cantidad = +m[1];
    var met = metered(cat), mm = {};
    met.forEach(function (x) {
      var key = x.clave || x.id;
      var syn = [norm(x.nombre)].concat((x.sinonimos || '').split('|').map(norm).filter(Boolean));
      syn = syn.concat(syn.map(function (s) { return s.split(' ')[0]; }));
      var alt = syn.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
      var re1 = new RegExp('(\\d+(?:\\.\\d+)?) (?:m|mts|metros?)( y medio)? (?:de |mas de )?(?:' + alt + ')s?((?: (?:incluidos?|incluidas?|adicionales?|extras?|de mas|mas))*)');
      var re2 = new RegExp('(?:' + alt + ')s? (?:de )?(\\d+(?:\\.\\d+)?) (?:m|mts|metros?)( y medio)?((?: (?:incluidos?|incluidas?|adicionales?|extras?|de mas|mas))*)');
      var re0 = new RegExp('\\b(?:sin|quita(?: la| el)?) (?:' + alt + ')s?\\b');
      var r = t.match(re1) || t.match(re2);
      if (r) {
        var v = +r[1] + (r[2] ? 0.5 : 0), flag = r[3] || '';
        mm[key] = { value: v, mode: /inclu/.test(flag) ? 'incluidos' : /adicional|extra|de mas|mas/.test(flag) ? 'adicionales' : 'total' };
      } else if (re0.test(t)) mm[key] = { value: 0, mode: 'total' };
    });
    if (!Object.keys(mm).length && met.length && (m = t.match(/\b(\d+(?:\.\d+)?) (?:m|mts|metros?)( y medio)?((?: (?:incluidos?|adicionales?|extras?|de mas|mas))*)/))) {
      var def = met.find(function (x) { return (x.clave || x.id) === 'tuberia'; }) || met[0];
      mm[def.clave || def.id] = { value: +m[1] + (m[2] ? 0.5 : 0), mode: /inclu/.test(m[3]) ? 'incluidos' : /adicional|extra|mas/.test(m[3] || '') ? 'adicionales' : 'total' };
    }
    if (Object.keys(mm).length) f.metros = mm;
    (cat.extras || []).forEach(function (x) {
      if (x.deleted || x.unidad === 'm') return;
      var toks = nameTokens(x.nombre); if (!toks.length) return;
      var hit = toks.slice(0, 2).every(function (w) { return (' ' + t + ' ').indexOf(' ' + w + ' ') >= 0; });
      if (!hit) return;
      f.unidades = f.unidades || {};
      var neg = new RegExp('(sin|quita|quitale|elimina)( la| el| las| los)? ' + toks[0]).test(t);
      var q = t.match(new RegExp('(\\d+) ' + toks[0]));
      f.unidades[x.id] = neg ? 0 : (q ? +q[1] : 1);
    });
    if ((m = t.match(/descuento (?:de |del )?(\d+(?:\.\d+)?) ?(%|por ?ciento)/)) || (m = t.match(/(\d+(?:\.\d+)?) ?(%|por ?ciento) de descuento/))) f.descuento = { tipo: '%', valor: +m[1] };
    else if ((m = t.match(/descuento (?:de )?(\d+(?:\.\d+)?) euros?/)) || (m = t.match(/(\d+(?:\.\d+)?) euros? de descuento/))) f.descuento = { tipo: '€', valor: +m[1] };
    else if (/sin descuento|quita el descuento/.test(t)) f.descuento = null;
    if (/por correo|por email|por mail|al correo|mandale|enviale|envia/.test(t)) f.porCorreo = true;
    return f;
  }

  /* ---------- diálogo ---------- */
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var YES = /^(si|vale|claro|correcto|ok|okey|de acuerdo|perfecto|eso|exacto|afirmativo|con instalacion)\b/;
  var NO = /^(no|nada|sin instalacion|ninguno)\b/;
  function pickOption(t, opts, label) {
    var ord = { primero: 0, primera: 0, '1': 0, segundo: 1, segunda: 1, '2': 1, tercero: 2, tercera: 2, '3': 2, cuarto: 3, cuarta: 3, '4': 3 };
    var m = t.match(/\b(?:el|la|opcion|numero) (primero|primera|segundo|segunda|tercero|tercera|cuarto|cuarta|1|2|3|4)\b/) || t.match(/^(primero|primera|segundo|segunda|tercero|tercera|cuarto|cuarta|1|2|3|4)\b/);
    if (m && opts[ord[m[1]]]) return opts[ord[m[1]]];
    if (/ultimo|ultima/.test(t)) return opts[opts.length - 1];
    if (/mas barato|mas economico/.test(t)) return opts.slice().sort(function (a, b) { return a.precio - b.precio; })[0];
    if (/mas caro/.test(t)) return opts.slice().sort(function (a, b) { return b.precio - a.precio; })[0];
    var best = null, bs = 0, tw = ' ' + t + ' ';
    opts.forEach(function (o) {
      var s = 0; nameTokens(label(o)).forEach(function (w) { if (w.length > 1 && tw.indexOf(' ' + w + ' ') >= 0) s++; });
      if (s > bs) { bs = s; best = o; } else if (s === bs && s > 0) best = best && best !== o ? null : best;
    });
    return best;
  }
  function listTxt(arr, y) { return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + (y ? ' y ' : ' o ') + arr[arr.length - 1]; }

  function newQuoteDraft() { return { id: uid('pre'), version: 0, crit: {}, metros: {}, unidades: {}, cantidad: 1 }; }
  function mergeFrag(d, f) {
    if (f.crit) {
      var c = Object.assign({}, d.crit || {});
      if (f.crit.marca && c.marca !== f.crit.marca) { delete c.modelo; }
      if (f.crit.frigorias || f.crit.kw || f.crit.modelo) { delete c.frigorias; delete c.kw; delete c.modelo; delete c.modeloId; }
      d.crit = Object.assign(c, f.crit); d.equipoId = null;
    }
    if (f.instalacion !== undefined) { d.instalacion = f.instalacion; if (!f.instalacion) d.instalacionId = null; }
    if (f.instalacionId) d.instalacionId = f.instalacionId;
    if (f.cantidad) d.cantidad = f.cantidad;
    if (f.metros) d.metros = Object.assign({}, d.metros, f.metros);
    if (f.unidades) d.unidades = Object.assign({}, d.unidades, f.unidades);
    if (f.descuento !== undefined) d.descuento = f.descuento;
    if (f.porCorreo) d.porCorreo = true;
    return d;
  }

  function nextMissing(d, data) {
    var cat = data.catalogo;
    if (!d.clienteId && !d.nuevoNombre) {
      if (d.clienteOpts && d.clienteOpts.length) return { slot: 'cliente', opts: d.clienteOpts, say: 'Tengo ' + d.clienteOpts.length + ' clientes con ese nombre: ' + listTxt(d.clienteOpts.map(function (c) { return c.nombre; })) + '. ¿Cuál?' };
      return { slot: 'cliente', say: '¿Para qué cliente es el presupuesto?' };
    }
    var cli = d.clienteId ? data.clientes.find(function (c) { return c.id === d.clienteId; }) : null;
    var email = d.email || (cli && cli.email);
    if (!email) return { slot: 'email', say: (d.nuevoNombre ? 'No tengo a ' + d.nuevoNombre + ' en tus clientes. Lo doy de alta. ' : (cli.nombre + ' no tiene correo. ')) + 'Dime su correo, por ejemplo: juan punto perez arroba gmail punto com.' };
    if (!d.equipoId) {
      if (!hasCrit(d.crit)) return { slot: 'equipo', say: '¿Qué equipo quieres presupuestar? Dime marca, tipo y frigorías.' };
      var c = matchEquipos(d.crit, cat.equipos);
      if (c.length === 1) d.equipoId = c[0].id;
      else if (c.length > 1) return { slot: 'equipo', opts: c.slice(0, 4), say: 'Tengo ' + c.length + ' modelos posibles: ' + listTxt(c.slice(0, 4).map(function (e) { return e.modelo + ' a ' + sayEUR(e.precio); })) + ', sin IVA. ¿Cuál pongo?' };
      else {
        var near = matchEquipos({ marca: d.crit.marca, tipo: d.crit.tipo }, cat.equipos);
        if (!near.length) near = matchEquipos({ marca: d.crit.marca }, cat.equipos);
        if (!near.length) near = matchEquipos({ tipo: d.crit.tipo }, cat.equipos);
        var desc = [d.crit.marca, d.crit.tipo, d.crit.frigorias ? 'de ' + d.crit.frigorias + ' frigorías' : '', d.crit.kw ? 'de ' + d.crit.kw + ' kilovatios' : ''].filter(Boolean).join(' ');
        return { slot: 'equipo', opts: near.slice(0, 4), say: 'No tengo ningún ' + desc + ' en el catálogo.' + (near.length ? ' Tengo ' + listTxt(near.slice(0, 4).map(function (e) { return e.modelo + (e.frigorias ? ' de ' + e.frigorias + ' frigorías' : ''); })) + '. ¿Cuál pongo?' : ' ¿Qué equipo pongo?') };
      }
    }
    if (d.instalacion === undefined) return { slot: 'instalacion', say: '¿Lo incluyo con instalación?' };
    if (d.instalacion && !d.instalacionId) {
      var eq = cat.equipos.find(function (e) { return e.id === d.equipoId; });
      var ins = (cat.instalaciones || []).filter(function (i) { return !i.deleted && (!i.tipo || !eq || norm(i.tipo) === norm(eq.tipo)); });
      if (!ins.length) ins = (cat.instalaciones || []).filter(function (i) { return !i.deleted; });
      if (ins.length === 1) d.instalacionId = ins[0].id;
      else if (ins.length > 1) return { slot: 'instalacionTipo', opts: ins, say: '¿Qué instalación pongo: ' + listTxt(ins.map(function (i) { return i.nombre + ' a ' + sayEUR(i.precio); })) + '?' };
      else return { slot: 'none', say: 'No tienes ninguna instalación en el catálogo. Añádela en Catálogo.' };
    }
    return null;
  }

  function quoteSummary(q, cli, email) {
    var r = q.calc, eq = r.equipo, parts2 = [];
    parts2.push('Presupuesto para ' + cli + '.');
    parts2.push('Modelo: ' + (q.spec.cantidad > 1 ? q.spec.cantidad + ' unidades de ' : '') + equipoTxt(eq) + (eq.frigorias ? ', de ' + eq.frigorias + ' frigorías' : '') + '.');
    var inc = [];
    if (r.instalacion) inc.push(r.instalacion.nombre.toLowerCase());
    r.lineas.forEach(function (l) {
      if (l.tipo === 'incluido') inc.push(fmtM(l.cantidad) + ' de ' + (l.concepto.split(' incluida')[0]).toLowerCase() + ' incluidos');
      if (l.tipo === 'adicional') inc.push(fmtM(l.cantidad) + ' de ' + l.concepto.replace(/ adicional$/, '').toLowerCase() + ' adicionales a ' + sayEUR(l.precio) + ' el metro');
      if (l.tipo === 'extra') inc.push((l.cantidad > 1 ? l.cantidad + ' ' : '') + l.concepto.toLowerCase());
    });
    parts2.push(inc.length ? 'Incluye ' + listTxt(inc, true) + '.' : 'Solo el equipo, sin instalación.');
    if (r.descuento) parts2.push('Descuento de ' + sayEUR(r.descuento) + '.');
    parts2.push('Total ' + sayEUR(r.total) + ', IVA del ' + r.iva + ' por ciento incluido.');
    parts2.push('Se enviará a ' + email + '.');
    return parts2.join(' ');
  }

  function buildQuote(d, data) {
    var cli = d.clienteId ? data.clientes.find(function (c) { return c.id === d.clienteId; }) : null;
    var spec = { equipoId: d.equipoId, cantidad: d.cantidad || 1, instalacion: !!d.instalacion, instalacionId: d.instalacionId, metros: d.metros, unidades: d.unidades, descuento: d.descuento || null };
    d.version++;
    return {
      id: d.id, version: d.version, clienteId: d.clienteId, clienteNombre: cli ? cli.nombre : d.nuevoNombre,
      email: d.email || (cli && cli.email), spec: spec, calc: calcQuote(spec, data.catalogo, data.config), estado: 'borrador'
    };
  }

  function detectIntent(t, session) {
    if (/^(cancela|olvidalo|dejalo|para|stop|nada|olvida)\b.{0,20}$/.test(t) && !/\b(cita|visita|reunion|llamada|aviso|seguimiento|revision|mantenimiento)\b/.test(t) && session && session.mode) return 'abort';
    if (/\b(envialo|enviala|mandalo|mandala|envialo ya|si envialo|adelante|confirmo el envio|envia el presupuesto|manda el presupuesto)\b/.test(t) && !/presupuesto de /.test(t) && session && session.mode === 'quote' && session.ready) return 'send';
    if (/\b(ha aceptado|acepta|aceptado|ha rechazado|rechaza|rechazado|no lo quiere)\b/.test(t) && /presupuesto/.test(t) && !/^si /.test(t)) return 'estado';
    if (/^si\b.*\b(sigue|esta|continua)( todavia| aun)? pendiente|^si\b.*no (ha )?(contestado|aceptado|respondido)/.test(t)) return 'seguimiento';
    if (/\b(cancela|anula|borra|elimina|quita)\b/.test(t) && /\b(cita|visita|reunion|llamada|aviso|seguimiento|instalacion con|revision|mantenimiento)\b/.test(t)) return 'cancelar';
    if (/\bno me llames\b/.test(t)) return 'cancelar';
    if (/\b(cambia|cambiala|mueve|muevela|pasa|pasala|retrasa|retrasala|adelanta|adelantala|mejor)\b/.test(t) && /\b(cita|visita|reunion|la de|revision|mantenimiento)\b|\bla\b.*\b(a las|al|para el)\b|\ben vez de\b/.test(t) && (!session || session.mode !== 'quote' || /cita|visita|reunion/.test(t))) return 'cambiar';
    if (/\bllamame\b.*\ben vez de\b|\ben vez de\b.*\bllamame\b/.test(t)) return 'cambiar';
    if (/\b(visita|cita|reunion|revision|mantenimiento|instalacion) con\b|\btengo (una )?(visita|cita|reunion|instalacion|revision)\b|\b(apunta|anota|agenda|pon)( una)? (visita|cita|reunion)/.test(t) && !/presupuesto/.test(t)) return 'cita';
    if (/presupuesto/.test(t)) return 'quote';
    if (CALL_RE.test(t) && /\b(a las|a la una|antes)\b/.test(t)) return 'recordatorio';
    return null;
  }

  function citaFromText(raw, t, data, now) {
    var sp = splitCall(t), c = {};
    var m = sp.main.match(/\b(visita|cita|reunion|revision|mantenimiento|instalacion)\b/);
    c.tipo = m ? { reunion: 'reunión', revision: 'revisión', instalacion: 'instalación' }[m[1]] || m[1] : 'cita';
    var nm = extractNameAfter(raw.split(/ll[aá]mame|av[ií]same|recu[eé]rda/i)[0], /^con$/);
    if (nm) {
      c.persona = nm;
      var mc = matchClient(nm, data.clientes);
      if (mc.length === 1) { c.clienteId = mc[0].id; }
    }
    var fecha = parseDate(sp.main, now) || (sp.call && parseDate(sp.call, now)); if (fecha) c.fecha = fecha;
    var hora = parseTime(sp.main); if (hora) c.hora = hora;
    if (sp.call) {
      c.quiereLlamada = true;
      var rel = parseRelBefore(sp.call); if (rel != null) c.llamadaAntes = rel;
      var ht = parseTime(sp.call); if (ht) c.llamadaHora = ht;
    }
    return c;
  }
  function citaMissing(c) {
    if (!c.fecha) return { slot: 'fecha', say: '¿Qué día es la ' + c.tipo + '?' };
    if (!c.hora) return { slot: 'hora', say: '¿A qué hora es la ' + c.tipo + '?' };
    if (c.quiereLlamada && !c.llamadaHora && c.llamadaAntes == null) return { slot: 'llamadaHora', say: '¿A qué hora te llamo?' };
    return null;
  }
  function finalizeCita(c, now) {
    c.inicio = madridToDate(c.fecha, c.hora).toISOString();
    if (c.quiereLlamada) {
      if (c.llamadaAntes != null && !c.llamadaHora) {
        var d = new Date(new Date(c.inicio).getTime() - c.llamadaAntes * 60000), p = parts(d);
        c.llamadaFecha = ymd(p); c.llamadaHora = pad(p.h) + ':' + pad(p.mi);
      }
      c.llamadaFecha = c.llamadaFecha || c.fecha;
      c.llamada = madridToDate(c.llamadaFecha, c.llamadaHora).toISOString();
      c.llamadaAntes = Math.round((new Date(c.inicio) - new Date(c.llamada)) / 60000);
      var pre = c.llamadaFecha !== c.fecha ? (c.fecha === addDays(c.llamadaFecha, 1) ? 'Mañana ' : 'El ' + fechaTxt(c.fecha, now) + ', ') : '';
      c.mensaje = (pre ? pre + 'a ' : 'A ') + horaHablada(c.hora) + ' tienes ' + c.tipo + (c.persona ? ' con ' + c.persona : '') + '.';
    } else { c.llamada = null; c.mensaje = null; }
    return c;
  }
  function citaSay(c, now, verb) {
    var s = (verb || 'Apuntada') + ' la ' + c.tipo + (c.persona ? ' con ' + c.persona : '') + ' ' + fechaTxt(c.fecha, now) + ', a ' + horaHablada(c.hora) + ' (' + c.hora + ').';
    if (c.llamada) s += ' Te llamo a tu número habitual a ' + horaHablada(c.llamadaHora) + (c.llamadaFecha !== c.fecha ? ' del ' + fechaTxt(c.llamadaFecha, now) : '') + ' y oirás: «' + c.mensaje + '»';
    else s += ' Sin llamada.';
    if (c.llamada && new Date(c.llamada) < now) s += ' Ojo: esa hora de llamada ya ha pasado.';
    return s;
  }

  function pendingQuoteOf(data, clienteId) {
    return (data.presupuestos || []).filter(function (p) { return !p.deleted && p.clienteId === clienteId && (p.estado === 'borrador' || p.estado === 'enviado'); })
      .sort(function (a, b) { return (b.creado || '').localeCompare(a.creado || ''); })[0] || null;
  }

  function process(raw, session, data, now) {
    now = now || new Date();
    session = session || {};
    var t = norm(raw), out = { say: '', effects: [], session: session };
    if (!t) { out.say = 'No te he oído. Pulsa Hablar y repite.'; return out; }
    var intent = detectIntent(t, session);
    if (session.ask && ['abort', 'send', 'cancelar', 'cambiar', 'cita', 'seguimiento', 'estado'].indexOf(intent) < 0 && !(intent === 'quote' && /\bnuevo presupuesto|otro presupuesto\b/.test(t))) intent = 'answer';
    if (!intent && session.mode === 'quote' && session.ready) intent = 'correct';
    if (!intent && session.mode === 'cita' && session.lastCitaId) intent = 'cambiar';
    if (intent === 'abort') { out.session = {}; out.say = 'Vale, lo dejo.'; return out; }

    if (intent === 'quote' || ((intent === 'answer' || intent === 'correct') && session.mode === 'quote')) return quoteFlow(raw, t, intent, session, data, now, out);
    if (intent === 'send') {
      out.effects.push({ type: 'sendQuote', quoteId: session.draft.id, version: session.draft.version });
      out.session = { mode: 'quote', draft: session.draft, ready: true, sent: true };
      out.say = '';
      return out;
    }
    if (intent === 'cita' || intent === 'recordatorio' || (intent === 'answer' && session.mode === 'cita')) return citaFlow(raw, t, intent, session, data, now, out);
    if (intent === 'seguimiento' || (intent === 'answer' && session.mode === 'seg')) return segFlow(raw, t, intent, session, data, now, out);
    if (intent === 'cancelar' || intent === 'cambiar' || (intent === 'answer' && session.mode === 'pick')) return editFlow(raw, t, intent, session, data, now, out);
    if (intent === 'estado') {
      var cl = findClientsInText(raw, data.clientes);
      var target = cl.length === 1 ? pendingQuoteOf(data, cl[0].id) : (session.draft && (data.presupuestos || []).find(function (p) { return p.id === session.draft.id; }));
      if (!target) { out.say = 'No encuentro ese presupuesto pendiente. Dime el nombre del cliente.'; return out; }
      var est = /rechaz|no lo quiere/.test(t) ? 'rechazado' : 'aceptado';
      out.effects.push({ type: 'setQuoteEstado', quoteId: target.id, estado: est });
      out.say = 'Marcado como ' + est + ' el presupuesto de ' + target.clienteNombre + '.';
      return out;
    }
    out.say = 'No te he entendido. Puedes decir, por ejemplo: «Presupuesto para Juan Pérez de un Haier 1x1 de 3.500 frigorías con instalación», o «Mañana tengo visita con Laura a las tres, llámame a las dos».';
    return out;
  }

  function quoteFlow(raw, t, intent, session, data, now, out) {
    var d, cat = data.catalogo;
    if (intent === 'quote' && !(session.mode === 'quote' && !session.ready && !session.sent && !/nuevo|otro/.test(t))) d = newQuoteDraft();
    else d = JSON.parse(JSON.stringify(session.draft || newQuoteDraft()));
    if (intent === 'quote' && session.mode === 'quote' && session.sent) d = newQuoteDraft();
    var ask = intent === 'answer' ? session.ask : null, handled = false;
    var frag = parseQuoteFrag(t, cat);
    if (ask) {
      if (ask.slot === 'cliente') {
        var pick = ask.opts && ask.opts.length ? pickOption(t, ask.opts, function (c) { return c.nombre; }) : null;
        var mc = pick ? [pick] : matchClient(raw, data.clientes);
        if (mc.length === 1) { d.clienteId = mc[0].id; d.clienteOpts = null; }
        else if (mc.length > 1) d.clienteOpts = mc.map(function (c) { return { id: c.id, nombre: c.nombre }; });
        else { var nn = nameTokens(raw).length ? raw.trim().replace(/^(es |para |a )/i, '').replace(/[.]+$/, '') : ''; if (nn) { d.nuevoNombre = nn.replace(/\b\w/g, function (x) { return x.toUpperCase(); }); d.clienteOpts = null; } }
        handled = true;
      } else if (ask.slot === 'email') {
        var em = spokenEmail(raw);
        if (!em) { out.say = 'No he entendido el correo. Dímelo así: juan punto perez arroba gmail punto com.'; out.session = Object.assign({}, session); return out; }
        d.email = em; handled = true;
      } else if (ask.slot === 'equipo') {
        var p = ask.opts && ask.opts.length ? pickOption(t, ask.opts.map(function (o) { return cat.equipos.find(function (e) { return e.id === o.id; }) || o; }), function (e) { return e.modelo; }) : null;
        if (p) { d.equipoId = p.id; handled = true; }
      } else if (ask.slot === 'instalacion') {
        if (frag.instalacion !== undefined) d.instalacion = frag.instalacion;
        else if (YES.test(t)) d.instalacion = true; else if (NO.test(t)) d.instalacion = false;
        handled = d.instalacion !== undefined;
      } else if (ask.slot === 'instalacionTipo') {
        var pi = pickOption(t, ask.opts.map(function (o) { return cat.instalaciones.find(function (i) { return i.id === o.id; }) || o; }), function (i) { return i.nombre; });
        if (pi) { d.instalacionId = pi.id; d.instalacion = true; handled = true; }
      }
    }
    if (ask && ask.slot === 'cliente') frag.crit = hasCrit(frag.crit) ? frag.crit : undefined;
    if (!(ask && ask.slot === 'equipo' && handled)) mergeFrag(d, frag);
    else { var f2 = Object.assign({}, frag); delete f2.crit; mergeFrag(d, f2); }
    if (!ask || ask.slot !== 'email') { var em2 = spokenEmail(raw); if (em2) d.email = em2; }
    if (intent === 'quote' || intent === 'correct') {
      var found = findClientsInText(raw, data.clientes);
      var nameRaw = extractNameAfter(raw.replace(/presupuesto.*$/i, function (s) { return s.replace(/(de|del) .*/i, ''); }), /^(a|para|al)$/);
      if (found.length === 1) { d.clienteId = found[0].id; d.nuevoNombre = null; d.clienteOpts = null; }
      else if (found.length > 1) {
        var nm2 = nameRaw ? matchClient(nameRaw, found) : [];
        if (nm2.length === 1) { d.clienteId = nm2[0].id; d.clienteOpts = null; } else { d.clienteId = null; d.clienteOpts = found.map(function (c) { return { id: c.id, nombre: c.nombre }; }); }
      } else if (nameRaw && intent === 'quote' && !/^(un|una|el|la)$/i.test(nameRaw)) { d.nuevoNombre = nameRaw; d.clienteId = null; }
      if (intent === 'correct' && !handled && !Object.keys(frag).filter(function (k) { return k !== 'porCorreo'; }).length && !found.length && !spokenEmail(raw)) {
        var pe = cat.equipos.length ? pickOption(t, matchEquipos(d.crit || {}, cat.equipos), function (e) { return e.modelo; }) : null;
        if (pe && pe.id !== d.equipoId) d.equipoId = pe.id;
        else { out.say = 'No he entendido el cambio. Puedes decir: «pon 5 metros de tubería», «sin instalación», «cambia al Flexis» o «envíalo».'; out.session = session; return out; }
      }
    }
    if (d.crit && d.crit.modelo && !d.equipoId) { var em3 = matchEquipos(d.crit, cat.equipos); if (em3.length === 1) d.equipoId = em3[0].id; }
    var miss = nextMissing(d, data);
    if (miss) {
      out.session = { mode: 'quote', draft: d, ask: { slot: miss.slot, opts: (miss.opts || []).map(function (o) { return { id: o.id, nombre: o.nombre || o.modelo, precio: o.precio }; }) } };
      out.say = miss.say; return out;
    }
    if (d.nuevoNombre && !d.clienteId) {
      var nc = { id: uid('cli'), nombre: d.nuevoNombre, email: d.email || '', telefono: '', notas: 'Alta por voz' };
      out.effects.push({ type: 'saveCliente', cliente: nc });
      data.clientes = data.clientes.concat([nc]);
      d.clienteId = nc.id; d.nuevoNombre = null;
    } else if (d.email) {
      var c0 = data.clientes.find(function (c) { return c.id === d.clienteId; });
      if (c0 && !c0.email) out.effects.push({ type: 'saveCliente', cliente: Object.assign({}, c0, { email: d.email }) });
    }
    var q = buildQuote(d, data);
    out.effects.push({ type: 'saveQuote', quote: q });
    out.session = { mode: 'quote', draft: d, ready: true };
    out.say = (intent === 'correct' || session.ready ? 'Actualizado. ' : '') + quoteSummary(q, q.clienteNombre, q.email) + ' ¿Lo envío? Di «envíalo» o dime qué cambio.';
    return out;
  }

  function citaFlow(raw, t, intent, session, data, now, out) {
    var c;
    if (intent === 'answer' && session.draft) {
      c = JSON.parse(JSON.stringify(session.draft));
      var slot = session.ask.slot, sp = splitCall(t);
      if (slot === 'fecha') { var f = parseDate(t, now); if (f) c.fecha = f; var h0 = parseTime(sp.main); if (h0) c.hora = h0; }
      else if (slot === 'hora') { var h = parseTime(/a las|a la una/.test(t) ? t : 'a las ' + t); if (h) c.hora = h; }
      else if (slot === 'llamadaHora') { var r = parseRelBefore(t); if (r != null) c.llamadaAntes = r; else { var h2 = parseTime(/a las|a la una/.test(t) ? t : 'a las ' + t); if (h2) c.llamadaHora = h2; } }
      if (sp.call && slot !== 'llamadaHora') { c.quiereLlamada = true; var r2_ = parseRelBefore(sp.call); if (r2_ != null) c.llamadaAntes = r2_; var h3 = parseTime(sp.call); if (h3) c.llamadaHora = h3; }
    } else if (intent === 'recordatorio') {
      var last = session.lastCitaId && (data.citas || []).find(function (x) { return x.id === session.lastCitaId; });
      if (!last) { out.say = '¿Para qué cita es la llamada? Dime, por ejemplo: «Mañana tengo visita con Laura a las tres, llámame a las dos».'; return out; }
      c = JSON.parse(JSON.stringify(last)); c.quiereLlamada = true;
      var rr = parseRelBefore(t); if (rr != null) { c.llamadaAntes = rr; c.llamadaHora = null; c.llamadaFecha = null; } else { c.llamadaHora = parseTime(t); c.llamadaAntes = null; c.llamadaFecha = null; }
    } else {
      c = citaFromText(raw, t, data, now); c.id = uid('cita');
    }
    var miss = citaMissing(c);
    if (miss) { out.session = { mode: 'cita', draft: c, ask: { slot: miss.slot } }; out.say = miss.say; return out; }
    if (c.llamadaAntes != null && c.llamadaHora && intent !== 'recordatorio' && !(session.ask && session.ask.slot === 'llamadaHora' && parseRelBefore(t) == null)) {
      if (c.llamadaHora && parseRelBefore(t) != null) c.llamadaHora = null;
    }
    finalizeCita(c, now);
    out.effects.push({ type: 'saveCita', cita: c });
    out.session = { mode: 'cita', lastCitaId: c.id };
    out.say = citaSay(c, now, intent === 'recordatorio' ? 'Actualizada' : 'Apuntada');
    return out;
  }

  function segFlow(raw, t, intent, session, data, now, out) {
    var s;
    if (intent === 'answer' && session.draft) {
      s = JSON.parse(JSON.stringify(session.draft));
      if (session.ask.slot === 'cliente') {
        var mc = session.ask.opts && session.ask.opts.length ? [pickOption(t, session.ask.opts, function (c) { return c.nombre; })].filter(Boolean) : matchClient(raw, data.clientes);
        if (mc.length === 1) { s.clienteId = mc[0].id; s.opts = null; } else if (mc.length > 1) s.opts = mc.map(function (c) { return { id: c.id, nombre: c.nombre }; });
      } else if (session.ask.slot === 'fecha') { var f = parseDate(t, now); if (f) s.fecha = f; var hh = parseTime(t); if (hh) s.hora = hh; }
      else if (session.ask.slot === 'hora') { var h = parseTime(/a las|a la una/.test(t) ? t : 'a las ' + t); if (h) s.hora = h; }
    } else {
      s = { id: uid('seg') };
      var cond = t.split(CALL_RE)[0];
      var fc = findClientsInText(cond, data.clientes);
      if (fc.length === 1) s.clienteId = fc[0].id; else if (fc.length > 1) s.opts = fc.map(function (c) { return { id: c.id, nombre: c.nombre }; });
      else s.nombre = extractNameAfter(raw, /^(de|del)$/);
      s.fecha = parseDate(t, now);
      var sp = splitCall(t); s.hora = sp.call ? parseTime(sp.call) : parseTime(t);
    }
    if (!s.clienteId) {
      out.session = { mode: 'seg', draft: s, ask: { slot: 'cliente', opts: s.opts || [] } };
      out.say = s.opts && s.opts.length ? 'Tengo ' + listTxt(s.opts.map(function (c) { return c.nombre; })) + '. ¿Cuál?' : (s.nombre ? 'No encuentro a ' + s.nombre + ' en tus clientes. ¿De qué cliente es el presupuesto?' : '¿De qué cliente es el presupuesto?');
      return out;
    }
    if (!s.fecha) { out.session = { mode: 'seg', draft: s, ask: { slot: 'fecha' } }; out.say = '¿Qué día lo compruebo?'; return out; }
    if (!s.hora) { out.session = { mode: 'seg', draft: s, ask: { slot: 'hora' } }; out.say = '¿A qué hora te llamo si sigue pendiente?'; return out; }
    var cli = data.clientes.find(function (c) { return c.id === s.clienteId; });
    var pq = pendingQuoteOf(data, s.clienteId);
    if (!pq) { out.session = {}; out.say = cli.nombre + ' no tiene ningún presupuesto pendiente. No programo la llamada.'; return out; }
    var eqn = pq.calc && pq.calc.equipo ? ' del ' + equipoTxt(pq.calc.equipo) : '';
    var seg = {
      id: s.id, tipo: 'seguimiento', clienteId: s.clienteId, persona: cli.nombre, presupuestoId: pq.id, fecha: s.fecha, hora: s.hora,
      llamadaFecha: s.fecha, llamadaHora: s.hora, quiereLlamada: true, condicion: 'presupuesto_pendiente',
      inicio: madridToDate(s.fecha, s.hora).toISOString(), llamada: madridToDate(s.fecha, s.hora).toISOString(),
      mensaje: 'Sigue pendiente el presupuesto de ' + cli.nombre + eqn + ', de ' + sayEUR(pq.calc ? pq.calc.total : 0) + '. Llámale para cerrarlo.'
    };
    out.effects.push({ type: 'saveCita', cita: seg });
    out.session = { mode: 'cita', lastCitaId: seg.id };
    out.say = 'Hecho. El ' + fechaTxt(seg.fecha, now) + ' a ' + horaHablada(seg.hora) + ' compruebo el presupuesto de ' + cli.nombre + '. Si sigue pendiente, te llamo y oirás: «' + seg.mensaje + '»';
    return out;
  }

  function editFlow(raw, t, intent, session, data, now, out) {
    var list = (data.citas || []).filter(function (c) { return !c.deleted && c.estado !== 'cancelada' && new Date(c.inicio) > new Date(now.getTime() - 3600000); });
    var target = null, cands;
    if (intent === 'answer' && session.mode === 'pick') {
      cands = session.ask.opts.map(function (o) { return list.find(function (c) { return c.id === o.id; }); }).filter(Boolean);
      target = pickOption(t, cands, function (c) { return (c.persona || '') + ' ' + DIAS[weekday(c.fecha)] + ' ' + c.hora; });
      if (!target) { out.say = 'No te he entendido. ¿Cuál: ' + listTxt(cands.map(function (c) { return c.tipo + ' con ' + c.persona + ' el ' + fechaTxt(c.fecha, now); })) + '?'; return out; }
      intent = session.pendingIntent; raw = session.pendingRaw; t = norm(raw);
    } else {
      var pn = extractNameAfter(raw, /^(con|de|del)$/);
      var seg = /seguimiento/.test(t);
      cands = list.filter(function (c) { return seg ? c.tipo === 'seguimiento' : true; });
      if (pn) { var byName = cands.filter(function (c) { return c.persona && matchClient(pn, [{ nombre: c.persona }]).length; }); if (byName.length) cands = byName; else cands = []; }
      else if (session.lastCitaId) cands = cands.filter(function (c) { return c.id === session.lastCitaId; });
      var tipoM = t.match(/\b(visita|cita|reunion|revision|mantenimiento)\b/);
      if (tipoM && cands.length > 1 && tipoM[1] !== 'cita') { var bt = cands.filter(function (c) { return norm(c.tipo) === tipoM[1]; }); if (bt.length) cands = bt; }
      if (!cands.length) { out.say = 'No encuentro esa cita' + (pn ? ' con ' + pn : '') + '. Mira la Agenda.'; return out; }
      if (cands.length > 1) {
        out.session = { mode: 'pick', ask: { slot: 'cita', opts: cands.map(function (c) { return { id: c.id }; }) }, pendingIntent: intent, pendingRaw: raw };
        out.say = 'Tengo ' + cands.length + ': ' + listTxt(cands.map(function (c, i) { return (i + 1) + ', ' + c.tipo + ' con ' + c.persona + ' el ' + fechaTxt(c.fecha, now) + ' a ' + horaHablada(c.hora); })) + '. ¿Cuál?';
        return out;
      }
      target = cands[0];
    }
    var c = JSON.parse(JSON.stringify(target));
    if (intent === 'cancelar') {
      var onlyCall = (/\b(llamada|aviso)\b|no me llames/.test(t)) && !/\b(cita|visita|reunion|seguimiento)\b/.test(t);
      if (onlyCall || (c.tipo !== 'seguimiento' && /no me llames/.test(t))) {
        c.quiereLlamada = false; finalizeCita(c, now);
        out.effects.push({ type: 'saveCita', cita: c }); out.session = { mode: 'cita', lastCitaId: c.id };
        out.say = 'Quitada la llamada de la ' + c.tipo + ' con ' + c.persona + '. La cita sigue en la agenda.'; return out;
      }
      out.effects.push({ type: 'cancelCita', citaId: c.id }); out.session = {};
      out.say = 'Cancelada la ' + c.tipo + ' con ' + c.persona + ' del ' + fechaTxt(c.fecha, now) + '. También quito su llamada y el aviso de Calendar.'; return out;
    }
    var sp = splitCall(t.replace(/en vez de .*?(?= llamame|$)/, ''));
    var main = sp.main.replace(/\ben vez de\b.*/, '');
    var nf = parseDate(main, now), nh = parseTime(main);
    if (c.tipo === 'seguimiento') { if (nf) c.fecha = c.llamadaFecha = nf; var hs = nh || (sp.call && parseTime(sp.call)); if (hs) c.hora = c.llamadaHora = hs; c.inicio = c.llamada = madridToDate(c.fecha, c.hora).toISOString(); }
    else {
      var keepBefore = c.quiereLlamada ? c.llamadaAntes : null;
      var callOnly = /^(.*\b)?(llamame|avisame)\b/.test(t) && !nf && !nh;
      if (nf) c.fecha = nf; if (nh) c.hora = nh;
      if (sp.call) {
        c.quiereLlamada = true;
        var rel = parseRelBefore(sp.call), ch = parseTime(sp.call.replace(/en vez de.*/, ''));
        if (rel != null) { c.llamadaAntes = rel; c.llamadaHora = null; c.llamadaFecha = null; }
        else if (ch) { c.llamadaHora = ch; c.llamadaAntes = null; c.llamadaFecha = null; }
      } else if (keepBefore != null && (nf || nh)) { c.llamadaAntes = keepBefore; c.llamadaHora = null; c.llamadaFecha = null; }
      if (!nf && !nh && !sp.call && !callOnly) { out.say = 'No he entendido el cambio. Dime, por ejemplo: «pasa la visita con Laura al jueves a las cuatro».'; return out; }
      finalizeCita(c, now);
    }
    out.effects.push({ type: 'saveCita', cita: c }); out.session = { mode: 'cita', lastCitaId: c.id };
    out.say = c.tipo === 'seguimiento' ? 'Cambiado. El ' + fechaTxt(c.fecha, now) + ' a ' + horaHablada(c.hora) + ' compruebo el presupuesto de ' + c.persona + '.' : citaSay(c, now, 'Cambiada');
    return out;
  }

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    var first = text.split(/\r?\n/)[0] || '', sep = (first.split(';').length > first.split(',').length) ? ';' : (first.indexOf('\t') >= 0 ? '\t' : ',');
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return norm(h).replace(/ /g, '_'); });
    return rows.slice(1).map(function (r) { var o = {}; head.forEach(function (h, i) { o[h] = (r[i] || '').trim(); }); return o; });
  }
  function importCatalogCSV(text, cat) {
    var rows = parseCSV(text), res = { equipos: 0, instalaciones: 0, extras: 0, errores: [] };
    rows.forEach(function (r, i) {
      var tipoFila = norm(r.categoria || r.tipo_fila || r.clase || '');
      var precio = parseNum(r.precio || r.precio_sin_iva || r.pvp);
      if (/^equipo|^maquina/.test(tipoFila)) {
        if (!r.marca || !r.modelo) { res.errores.push('Fila ' + (i + 2) + ': falta marca o modelo'); return; }
        upsertBy(cat.equipos, function (e) { return norm(e.marca) === norm(r.marca) && norm(e.modelo) === norm(r.modelo); },
          { marca: r.marca, modelo: r.modelo, tipo: (r.tipo || '1x1').toLowerCase(), frigorias: parseNum(r.frigorias) || null, kw: parseNum(r.kw) || null, precio: precio }, 'eq');
        res.equipos++;
      } else if (/^instal/.test(tipoFila)) {
        var inc = {}; (r.incluye || '').split('|').forEach(function (p) { var kv = p.split(':'); if (kv[0] && kv[1]) inc[norm(kv[0])] = parseNum(kv[1]); });
        if (r.metros_tuberia_incluidos) inc.tuberia = parseNum(r.metros_tuberia_incluidos);
        upsertBy(cat.instalaciones, function (x) { return norm(x.nombre) === norm(r.nombre || r.modelo); }, { nombre: r.nombre || r.modelo, tipo: (r.tipo || '').toLowerCase(), precio: precio, incluye: inc }, 'ins');
        res.instalaciones++;
      } else if (/^extra|^material|^accesorio/.test(tipoFila)) {
        var nombre = r.nombre || r.modelo; if (!nombre) { res.errores.push('Fila ' + (i + 2) + ': falta nombre'); return; }
        var unidad = /^m/.test(norm(r.unidad || '')) ? 'm' : 'ud';
        upsertBy(cat.extras, function (x) { return norm(x.nombre) === norm(nombre); }, { nombre: nombre, unidad: unidad, precio: precio, clave: r.clave ? norm(r.clave) : norm(nombre).split(' ')[0], sinonimos: r.sinonimos || '' }, 'ext');
        res.extras++;
      } else res.errores.push('Fila ' + (i + 2) + ': categoría «' + (r.categoria || '') + '» desconocida (usa equipo, instalacion o extra)');
    });
    return res;
  }
  function upsertBy(arr, pred, vals, p) {
    var ex = arr.find(function (x) { return !x.deleted && pred(x); });
    var now = Date.now();
    if (ex) Object.assign(ex, vals, { updatedAt: now }); else arr.push(Object.assign({ id: uid(p), updatedAt: now }, vals));
  }
  function catalogToCSV(cat) {
    var L = ['categoria;marca;modelo;nombre;tipo;frigorias;kw;precio;unidad;incluye;clave;sinonimos'];
    function q(v) { v = v == null ? '' : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    function n(v) { return v == null || v === '' ? '' : String(v).replace('.', ','); }
    cat.equipos.filter(function (x) { return !x.deleted; }).forEach(function (e) { L.push(['equipo', e.marca, e.modelo, '', e.tipo, e.frigorias || '', n(e.kw), n(e.precio), 'ud', '', '', ''].map(q).join(';')); });
    cat.instalaciones.filter(function (x) { return !x.deleted; }).forEach(function (i) { L.push(['instalacion', '', '', i.nombre, i.tipo || '', '', '', n(i.precio), 'ud', Object.keys(i.incluye || {}).map(function (k) { return k + ':' + i.incluye[k]; }).join('|'), '', ''].map(q).join(';')); });
    cat.extras.filter(function (x) { return !x.deleted; }).forEach(function (x) { L.push(['extra', '', '', x.nombre, '', '', '', n(x.precio), x.unidad, '', x.clave || '', x.sinonimos || ''].map(q).join(';')); });
    return L.join('\n');
  }

  /* ---------- fusión de datos (sincronización) ---------- */
  var COLS = ['clientes', 'equipos', 'instalaciones', 'extras', 'presupuestos', 'citas', 'envios'];
  function mergeCol(a, b) {
    var map = {}; (a || []).forEach(function (x) { map[x.id] = x; });
    (b || []).forEach(function (x) { var o = map[x.id]; if (!o || (x.updatedAt || 0) >= (o.updatedAt || 0)) map[x.id] = x; });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  return {
    TZ: TZ, norm: norm, strip: strip, numWords: numWords, fmtEUR: fmtEUR, sayEUR: sayEUR, parseNum: parseNum, r2: r2,
    parts: parts, ymd: ymd, madridToDate: madridToDate, addDays: addDays, parseDate: parseDate, parseTime: parseTime, horaHablada: horaHablada, fechaTxt: fechaTxt,
    spokenEmail: spokenEmail, matchClient: matchClient, findClientsInText: findClientsInText, extractNameAfter: extractNameAfter,
    parseEquipoCrit: parseEquipoCrit, matchEquipos: matchEquipos, equipoTxt: equipoTxt, calcQuote: calcQuote, parseQuoteFrag: parseQuoteFrag,
    process: process, quoteSummary: quoteSummary, detectIntent: detectIntent, finalizeCita: finalizeCita, citaSay: citaSay, pendingQuoteOf: pendingQuoteOf,
    parseCSV: parseCSV, importCatalogCSV: importCatalogCSV, catalogToCSV: catalogToCSV, mergeCol: mergeCol, COLS: COLS, uid: uid, fmtM: fmtM
  };
});
