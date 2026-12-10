(function () {
  'use strict';

  const STORAGE_KEY = 'obracontrol_demo_v1';
  const Core = window.ObraCore;
  const Seed = window.ObraSeed;

  let state = loadState();
  let ui = {
    activeTab: 'recibir',
    obraFilter: 'all',
    pendFilter: 'pendiente_comprar',
    bossObraFilter: '',
    bossDateFrom: '',
    bossDateTo: ''
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.users)) {
          // Ensure dedicated pure buyer user & sample preview photos exist in existing saved sessions
          const fresh = Seed.createInitialState();
          const elena = fresh.users.find(function (u) { return u.id === 'usr-elena'; });
          if (elena && !parsed.users.some(function (u) { return u.id === 'usr-elena'; })) {
            parsed.users.splice(1, 0, elena);
          }
          (parsed.documentos || []).forEach(function (d) {
            if (!d.fileDataUrl && (!d.fotos || !d.fotos.length)) {
              const fd = fresh.documentos.find(function (x) { return x.id === d.id; });
              if (fd && fd.fileDataUrl) {
                d.fileDataUrl = fd.fileDataUrl;
                d.fotos = fd.fotos ? fd.fotos.slice() : [fd.fileDataUrl];
              }
            }
          });
          (parsed.recepciones || []).forEach(function (r) {
            if (!r.fotoDataUrl && (!r.fotos || !r.fotos.length)) {
              const fr = fresh.recepciones.find(function (x) { return x.id === r.id; });
              if (fr && fr.fotoDataUrl) {
                r.fotoDataUrl = fr.fotoDataUrl;
                r.fotos = fr.fotos ? fr.fotos.slice() : [fr.fotoDataUrl];
              }
            }
          });
          return parsed;
        }
      }
    } catch (e) { /* ignore storage errors */ }
    return Seed.createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota errors */ }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function eur(n) {
    if (n === null || n === undefined || isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = iso.slice(0, 10).split('-');
    if (d.length !== 3) return iso;
    return d[2] + '/' + d[1] + '/' + d[0];
  }

  function fmtDateTime(iso) {
    if (!iso) return '—';
    const dt = new Date(iso);
    if (isNaN(dt.getTime())) return iso;
    return dt.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function getObraName(obraId) {
    if (!obraId) return 'Sin obra asignada';
    const o = state.obras.find(function (x) { return x.id === obraId; });
    return o ? o.nombre : 'Obra desconocida';
  }

  function getUserName(userId) {
    const u = state.users.find(function (x) { return x.id === userId; });
    return u ? u.name : 'Usuario';
  }

  function currentUser() {
    return Core.getUser(state, state.currentUserId) || state.users[0];
  }

  function toast(msg, type) {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 3400);
  }

  function openModal(title, html, onReady) {
    document.getElementById('modal-title').textContent = title;
    const body = document.getElementById('modal-body');
    body.innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    if (onReady) onReady(body);
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  const CAM_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';

  function readFileAsDataUrl(file, cb) {
    if (!file) return cb(null);
    if (file.type && file.type.indexOf('image/') === 0) {
      return compressImageFile(file, 1000, 0.72, cb);
    }
    const reader = new FileReader();
    reader.onload = function () { cb(reader.result); };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  function compressImageFile(file, maxSide, quality, cb) {
    const reader = new FileReader();
    reader.onerror = function () { cb(null); };
    reader.onload = function () {
      const rawUrl = reader.result;
      const img = new Image();
      img.onerror = function () { cb(rawUrl); };
      img.onload = function () {
        var w = img.width;
        var h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
          else { w = Math.round((w * maxSide) / h); h = maxSide; }
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          cb(canvas.toDataURL('image/jpeg', quality));
        } catch (e) {
          cb(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  function openLightbox(dataUrl) {
    if (!dataUrl) return;
    const lb = document.createElement('div');
    lb.className = 'lightbox-backdrop';
    lb.innerHTML = '<img class="lightbox-img" src="' + esc(dataUrl) + '" alt="Foto ampliada">' +
      '<button type="button" class="lightbox-close">Cerrar foto</button>';
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lightbox-close')) lb.remove();
    });
    document.body.appendChild(lb);
  }

  function renderPhotoGridHtml(fotos, removable) {
    const list = (fotos || []).filter(function (f) { return f && f.indexOf('data:image') === 0; });
    if (list.length === 0) return '';
    return '<div class="photo-grid">' + list.map(function (src, idx) {
      return '<div class="photo-thumb-wrap">' +
        '<img src="' + esc(src) + '" alt="Foto ' + (idx + 1) + '" data-lightbox-src="' + esc(src) + '">' +
        (removable ? '<button type="button" class="photo-del-btn" data-del-photo="' + idx + '" aria-label="Quitar foto">&times;</button>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  function wireLightboxClicks(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-lightbox-src]').forEach(function (img) {
      img.addEventListener('click', function () {
        openLightbox(img.getAttribute('data-lightbox-src'));
      });
    });
  }

  function loadTesseract(cb) {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') return cb(null, window.Tesseract);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.async = true;
    s.onload = function () {
      if (window.Tesseract) cb(null, window.Tesseract);
      else cb(new Error('OCR no disponible'));
    };
    s.onerror = function () { cb(new Error('Sin conexión para OCR automático')); };
    document.head.appendChild(s);
  }

  function processFacturaPhotoWithOcr(user, file, defaultObraId) {
    readFileAsDataUrl(file, function (dataUrl) {
      if (!dataUrl) {
        toast('No se pudo leer la foto.', 'error');
        return;
      }
      openModal('Leyendo foto con OCR...',
        '<div class="ocr-progress-box" id="ocr-status-msg">Preparando lectura automática del texto de la foto...</div>' +
        '<img class="photo-thumb" src="' + esc(dataUrl) + '" alt="Foto capturada">' +
        '<button type="button" class="btn btn-outline btn-block mt-12" id="btn-skip-ocr">Saltar OCR y rellenar a mano</button>',
        function (body) {
          var cancelled = false;
          const statusEl = body.querySelector('#ocr-status-msg');
          body.querySelector('#btn-skip-ocr').addEventListener('click', function () {
            cancelled = true;
            const fallback = Core.parseOcrFromFile(file.name || 'foto_factura.jpg', defaultObraId, state.oficios);
            openOcrReviewModal(user, fallback, [dataUrl]);
          });

          loadTesseract(function (err, Tesseract) {
            if (cancelled) return;
            if (err) {
              const fallback = Core.parseOcrFromFile(file.name || 'foto_factura.jpg', defaultObraId, state.oficios);
              openOcrReviewModal(user, fallback, [dataUrl]);
              return;
            }
            if (statusEl) statusEl.textContent = 'Analizando texto de la factura (español)...';
            Tesseract.recognize(dataUrl, 'spa', {
              logger: function (m) {
                if (!cancelled && statusEl && m && m.status === 'recognizing text') {
                  statusEl.textContent = 'Leyendo factura... ' + Math.round((m.progress || 0) * 100) + '%';
                }
              }
            }).then(function (res) {
              if (cancelled) return;
              const rawText = res && res.data && res.data.text ? res.data.text : '';
              const draft = Core.parseOcrText(rawText, file.name || 'foto_factura.jpg', defaultObraId, state.oficios);
              openOcrReviewModal(user, draft, [dataUrl]);
            }).catch(function () {
              if (cancelled) return;
              const fallback = Core.parseOcrFromFile(file.name || 'foto_factura.jpg', defaultObraId, state.oficios);
              openOcrReviewModal(user, fallback, [dataUrl]);
            });
          });
        }
      );
    });
  }

  // ---- NAVIGATION & HEADER ----

  function getAllowedTabs(user) {
    const tabs = [];
    if (user.permissions.canAdmin) {
      tabs.push({ id: 'jefe', label: 'Panel Jefe', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>' });
    }
    if (user.permissions.canReceive || user.permissions.canAdmin) {
      tabs.push({ id: 'recibir', label: 'Recibir', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>' });
    }
    tabs.push({ id: 'pendientes', label: 'Pendientes', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>' });
    if (user.permissions.canBuy || user.permissions.canAdmin) {
      tabs.push({ id: 'compras', label: 'Compras', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' });
    }
    tabs.push({ id: 'gestion', label: user.permissions.canAdmin ? 'Gestión' : 'Historial', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' });
    const pureBuyer = user.permissions.canBuy && !user.permissions.canReceive && !user.permissions.canAdmin;
    if (pureBuyer) {
      const order = ['compras', 'pendientes', 'gestion'];
      return order.map(function (id) { return tabs.find(function (t) { return t.id === id; }); }).filter(Boolean);
    }
    return tabs;
  }

  function applyAppMode(mode, silent) {
    ui.obraFilter = 'all';
    if (mode === 'trabajador') {
      state.currentUserId = 'usr-miguel';
      ui.activeTab = 'recibir';
      ui.pendFilter = 'pendiente_recibir';
    } else if (mode === 'compras') {
      state.currentUserId = 'usr-elena';
      ui.activeTab = 'compras';
      ui.pendFilter = 'pendiente_comprar';
    } else if (mode === 'jefe') {
      state.currentUserId = 'usr-carlos';
      ui.activeTab = 'jefe';
    } else if (mode === 'mixto') {
      state.currentUserId = 'usr-david';
      ui.activeTab = 'recibir';
    }
    saveState();
    const gate = document.getElementById('role-gate');
    if (gate) gate.classList.add('hidden');
    render();
    if (!silent) {
      const u = currentUser();
      toast('Modo: ' + u.roleLabel + ' (' + u.name + ')');
    }
  }

  function renderHeader() {
    const user = currentUser();
    const sel = document.getElementById('user-switcher');
    sel.innerHTML = state.users.map(function (u) {
      return '<option value="' + esc(u.id) + '"' + (u.id === user.id ? ' selected' : '') + '>' + esc(u.name) + ' · ' + esc(u.roleLabel) + '</option>';
    }).join('');

    const visibleObras = Core.getVisibleObras(state, user);
    const perms = [];
    if (user.permissions.canAdmin) perms.push('Admin');
    if (user.permissions.canBuy) perms.push('Compras');
    if (user.permissions.canReceive) perms.push('Recepción');

    document.getElementById('topbar-subtitle').textContent = user.roleLabel + ' · ' + perms.join(' · ');
    document.querySelectorAll('.mode-btn').forEach(function (btn) {
      btn.classList.remove('active-worker', 'active-buyer', 'active-boss');
      const m = btn.getAttribute('data-mode');
      if (m === 'jefe' && user.permissions.canAdmin) btn.classList.add('active-boss');
      else if (m === 'compras' && user.permissions.canBuy && !user.permissions.canAdmin && !user.permissions.canReceive) btn.classList.add('active-buyer');
      else if (m === 'trabajador' && user.permissions.canReceive && !user.permissions.canBuy && !user.permissions.canAdmin) btn.classList.add('active-worker');
    });
    document.getElementById('user-scope-line').innerHTML =
      '<span>Obras con acceso (' + visibleObras.length + '): <strong>' +
      esc(visibleObras.map(function (o) { return o.nombre; }).join(', ') || 'Ninguna') +
      '</strong></span>';

    const unread = state.notificaciones.filter(function (n) {
      if (n.leida) return false;
      if (!user.permissions.canBuy && !user.permissions.canAdmin) return false;
      return Core.canAccessObra(user, n.obraId);
    });
    const badge = document.getElementById('notif-badge');
    if (unread.length > 0) {
      badge.textContent = String(unread.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderNav() {
    const user = currentUser();
    const tabs = getAllowedTabs(user);
    if (!tabs.some(function (t) { return t.id === ui.activeTab; })) {
      ui.activeTab = tabs[0].id;
    }

    const openPends = Core.getVisiblePendientes(state, user).filter(function (p) { return p.estado === 'abierto'; }).length;

    const nav = document.getElementById('bottom-nav');
    nav.innerHTML = tabs.map(function (t) {
      const badgeHtml = (t.id === 'pendientes' && openPends > 0)
        ? '<span class="nav-badge">' + openPends + '</span>'
        : '';
      return '<button type="button" class="nav-item' + (t.id === ui.activeTab ? ' active' : '') + '" data-tab="' + t.id + '">' +
        t.icon + '<span>' + esc(t.label) + '</span>' + badgeHtml + '</button>';
    }).join('');

    nav.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.activeTab = btn.getAttribute('data-tab');
        render();
      });
    });
  }

  // ---- TAB 1: RECEPCIÓN DE MATERIALES ----

  function renderRecibir(container, user) {
    const obras = Core.getVisibleObras(state, user);
    if (ui.obraFilter !== 'all' && !obras.some(function (o) { return o.id === ui.obraFilter; })) {
      ui.obraFilter = 'all';
    }

    const compras = Core.getVisibleCompras(state, user).filter(function (c) {
      if (ui.obraFilter === 'all') return true;
      return c.lines.some(function (l) { return l.obraId === ui.obraFilter; });
    });

    const pendingCompras = compras.filter(function (c) { return c.estado !== 'recibido'; });
    const doneCompras = compras.filter(function (c) { return c.estado === 'recibido'; });

    let html = '<div class="section-header"><h1 class="section-title">Recepción en obra</h1></div>';

    // Obra filter pills
    html += '<div class="pill-row">';
    html += '<button type="button" class="pill' + (ui.obraFilter === 'all' ? ' active' : '') + '" data-obra="all">Todas mis obras</button>';
    obras.forEach(function (o) {
      html += '<button type="button" class="pill' + (ui.obraFilter === o.id ? ' active' : '') + '" data-obra="' + esc(o.id) + '">' + esc(o.nombre) + '</button>';
    });
    html += '</div>';

    // Worker camera bar: request material + material photos (invoices are handled in Compras)
    html += '<div class="quick-actions-grid">';
    html += '<button type="button" class="btn btn-amber" id="btn-adhoc-shortage">+ Pedir material</button>';
    html += '<label class="cam-trigger-label">' + CAM_ICON + '<span>Foto de material</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="home-cam-material"></label>';
    html += '</div>';

    html += '<div class="quick-actions-grid">';
    html += '<button type="button" class="btn btn-outline btn-sm" id="btn-scan-barcode">Escanear código / etiqueta</button>';
    html += '<button type="button" class="btn btn-outline btn-sm" id="btn-view-guide-inline">Cómo probar</button>';
    html += '</div>';

    if (pendingCompras.length === 0) {
      html += '<div class="empty-state">No hay entregas pendientes en estas obras.<br><span class="small">Si falta material no pedido, pulsa «Comunicar falta».</span></div>';
    } else {
      pendingCompras.forEach(function (c) {
        const albDoc = state.documentos.find(function (d) { return d.id === c.albaranDocId; });
        const facDoc = state.documentos.find(function (d) { return d.id === c.facturaDocId; });
        const docLabel = [albDoc ? albDoc.numero : null, facDoc ? facDoc.numero : null].filter(Boolean).join(' · ') || 'Sin documento';
        const statusBadge = c.estado === 'parcial'
          ? '<span class="badge badge-amber">Entrega parcial</span>'
          : '<span class="badge badge-blue">Pendiente de recibir</span>';

        html += '<div class="card">';
        html += '<div class="card-header"><div><h3 class="card-title">' + esc(c.proveedor) + '</h3>' +
          '<div class="card-meta">' + esc(docLabel) + ' · ' + fmtDate(c.fecha) + '</div></div>' + statusBadge + '</div>';

        c.lines.forEach(function (l) {
          if (ui.obraFilter !== 'all' && l.obraId !== ui.obraFilter) return;
          const pending = Math.max(0, Core.round2(l.cantidadEsperada - l.cantidadRecibida));
          const pct = l.cantidadEsperada > 0 ? Math.min(100, Math.round((l.cantidadRecibida / l.cantidadEsperada) * 100)) : 0;

          html += '<div class="material-line">';
          html += '<div class="material-line-top"><div><div class="material-name">' + esc(l.descripcion) + '</div>' +
            '<div class="card-meta">' + esc(getObraName(l.obraId)) + ' · ' + esc(l.oficio || 'Sin oficio') +
            (l.barcode ? ' · EAN ' + esc(l.barcode) : '') + '</div></div></div>';
          html += '<div class="qty-strip">' +
            '<div class="qty-box"><div class="qty-box-label">Esperado</div><div class="qty-box-val">' + l.cantidadEsperada + ' ' + esc(l.unidad) + '</div></div>' +
            '<div class="qty-box"><div class="qty-box-label">Recibido</div><div class="qty-box-val" style="color:var(--green)">' + l.cantidadRecibida + '</div></div>' +
            '<div class="qty-box"><div class="qty-box-label">Falta</div><div class="qty-box-val" style="color:' + (pending > 0 ? 'var(--amber)' : 'var(--green)') + '">' + pending + '</div></div>' +
            '</div>';
          html += '<div class="progress-track"><div class="progress-fill' + (pct < 100 ? ' amber' : '') + '" style="width:' + pct + '%"></div></div>';
          html += '</div>';
        });

        html += '<div class="big-action-pair">';
        html += '<button type="button" class="btn btn-green btn-lg" data-receive-all="' + esc(c.id) + '">Todo recibido</button>';
        html += '<button type="button" class="btn btn-red btn-lg" data-receive-partial="' + esc(c.id) + '">Falta material</button>';
        html += '</div>';
        html += '</div>';
      });
    }

    if (doneCompras.length > 0) {
      html += '<div class="section-header mt-12"><h2 class="section-title" style="font-size:15px;color:var(--text-muted)">Entregas completadas (' + doneCompras.length + ')</h2></div>';
      doneCompras.forEach(function (c) {
        const recs = state.recepciones.filter(function (r) { return r.compraId === c.id; });
        const fotos = [];
        recs.forEach(function (r) {
          if (Array.isArray(r.fotos) && r.fotos.length) r.fotos.forEach(function (f) { fotos.push(f); });
          else if (r.fotoDataUrl) fotos.push(r.fotoDataUrl);
        });
        html += '<div class="card" style="opacity:0.92">';
        html += '<div class="card-header"><div><h3 class="card-title">' + esc(c.proveedor) + '</h3>' +
          '<div class="card-meta">' + fmtDate(c.fecha) + ' · ' + c.lines.length + ' línea(s)' +
          (fotos.length ? ' · ' + fotos.length + ' foto(s)' : '') + '</div></div>' +
          '<span class="badge badge-green">Recibido completo</span></div>';
        if (fotos.length > 0) html += renderPhotoGridHtml(fotos, false);
        html += '</div>';
      });
    }

    container.innerHTML = html;
    wireLightboxClicks(container);

    container.querySelectorAll('[data-obra]').forEach(function (el) {
      el.addEventListener('click', function () {
        ui.obraFilter = el.getAttribute('data-obra');
        render();
      });
    });

    const defObraHome = obras[0] ? obras[0].id : '';
    const homeCamFac = document.getElementById('home-cam-factura');
    if (homeCamFac) {
      homeCamFac.addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (f) processFacturaPhotoWithOcr(user, f, defObraHome);
      });
    }

    const homeCamMat = document.getElementById('home-cam-material');
    if (homeCamMat) {
      homeCamMat.addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        readFileAsDataUrl(f, function (url) {
          if (url) openQuickMaterialPhotoModal(user, url, pendingCompras);
        });
      });
    }

    const btnGuideInline = document.getElementById('btn-view-guide-inline');
    if (btnGuideInline) btnGuideInline.addEventListener('click', openGuideModal);

    const btnScan = document.getElementById('btn-scan-barcode');
    if (btnScan) btnScan.addEventListener('click', function () { openBarcodeScannerModal(user); });

    const btnAdHoc = document.getElementById('btn-adhoc-shortage');
    if (btnAdHoc) btnAdHoc.addEventListener('click', function () { openAdHocShortageModal(user); });

    container.querySelectorAll('[data-receive-all]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openFullReceptionModal(user, btn.getAttribute('data-receive-all'));
      });
    });

    container.querySelectorAll('[data-receive-partial]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPartialReceptionModal(user, btn.getAttribute('data-receive-partial'));
      });
    });
  }

  function openQuickMaterialPhotoModal(user, photoUrl, pendingCompras) {
    let html = '<img class="photo-thumb" src="' + esc(photoUrl) + '" alt="Foto de material" data-lightbox-src="' + esc(photoUrl) + '">';
    html += '<p class="muted mt-8">¿Qué quieres hacer con esta foto del material?</p>';
    if (pendingCompras && pendingCompras.length > 0) {
      html += '<div class="form-group"><label class="form-label">Guardar en una entrega pendiente:</label><div class="sample-chip-list">';
      pendingCompras.forEach(function (c) {
        html += '<button type="button" class="sample-chip" data-attach-full="' + esc(c.id) + '">Todo recibido · ' + esc(c.proveedor) + ' (' + c.lines.length + ' lín.)</button>';
        html += '<button type="button" class="sample-chip" data-attach-partial="' + esc(c.id) + '">Falta material · ' + esc(c.proveedor) + '</button>';
      });
      html += '</div></div>';
    }
    html += '<button type="button" class="btn btn-amber btn-block mt-8" id="btn-photo-to-shortage">Pedir material con esta foto</button>';

    openModal('Foto del material capturada', html, function (body) {
      wireLightboxClicks(body);
      body.querySelectorAll('[data-attach-full]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openFullReceptionModal(user, btn.getAttribute('data-attach-full'), [photoUrl]);
        });
      });
      body.querySelectorAll('[data-attach-partial]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openPartialReceptionModal(user, btn.getAttribute('data-attach-partial'), [photoUrl]);
        });
      });
      body.querySelector('#btn-photo-to-shortage').addEventListener('click', function () {
        openAdHocShortageModal(user, [photoUrl]);
      });
    });
  }

  function openFullReceptionModal(user, compraId, initialFotos) {
    const compra = state.compras.find(function (x) { return x.id === compraId; });
    if (!compra) return;
    const pendingLines = compra.lines.filter(function (l) {
      return Core.canAccessObra(user, l.obraId) && l.cantidadEsperada > l.cantidadRecibida;
    });
    const fotos = Array.isArray(initialFotos) ? initialFotos.slice() : [];

    let html = '<p class="muted" style="margin-top:0">Vas a confirmar la llegada completa de:</p>';
    pendingLines.forEach(function (l) {
      const rem = Core.round2(l.cantidadEsperada - l.cantidadRecibida);
      html += '<div class="material-line"><strong>' + esc(l.descripcion) + '</strong>' +
        '<div class="card-meta">' + rem + ' ' + esc(l.unidad) + ' · ' + esc(getObraName(l.obraId)) + '</div></div>';
    });

    html += '<form id="form-full-rec" class="mt-12">';
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label">' + CAM_ICON + '<span>Hacer foto del material recibido</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="full-rec-cam"></label>' +
      '<div id="full-rec-photos"></div></div>';
    html += '<div class="form-group"><label class="form-label">Nota (opcional)</label>' +
      '<input type="text" class="form-control" id="full-rec-notas" placeholder="Ej. Descargado en planta baja en buen estado"></div>';
    html += '<button type="submit" class="btn btn-green btn-block btn-lg">Confirmar todo recibido</button>';
    html += '</form>';

    openModal('Todo recibido — ' + compra.proveedor, html, function (body) {
      const photosBox = body.querySelector('#full-rec-photos');
      function refreshPhotos() {
        photosBox.innerHTML = renderPhotoGridHtml(fotos, true);
        wireLightboxClicks(photosBox);
        photosBox.querySelectorAll('[data-del-photo]').forEach(function (b) {
          b.addEventListener('click', function () {
            fotos.splice(Number(b.getAttribute('data-del-photo')), 1);
            refreshPhotos();
          });
        });
      }

      body.querySelector('#full-rec-cam').addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        readFileAsDataUrl(f, function (url) {
          if (url) { fotos.push(url); refreshPhotos(); toast('Foto del material añadida.', 'success'); }
        });
      });
      refreshPhotos();

      body.querySelector('#form-full-rec').addEventListener('submit', function (ev) {
        ev.preventDefault();
        const entries = pendingLines.map(function (l) {
          return { lineId: l.id, cantidadRecibidaAhora: Core.round2(l.cantidadEsperada - l.cantidadRecibida) };
        });
        try {
          Core.registerReception(state, user, compraId, entries, {
            notas: body.querySelector('#full-rec-notas').value || 'Confirmado «Todo recibido»',
            fotos: fotos,
            fotoDataUrl: fotos[0] || null
          });
          saveState();
          closeModal();
          toast('Recepción confirmada' + (fotos.length ? ' con ' + fotos.length + ' foto(s).' : '.'), 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openPartialReceptionModal(user, compraId, initialFotos) {
    const compra = state.compras.find(function (x) { return x.id === compraId; });
    if (!compra) return;
    const accessibleLines = compra.lines.filter(function (l) { return Core.canAccessObra(user, l.obraId); });

    let html = '<p class="muted" style="margin-top:0">Cambia solo las cantidades que han llegado hoy. Lo que falte quedará como <strong>Pendiente de recibir</strong> para que compras no lo pida dos veces.</p>';
    html += '<form id="form-partial-rec">';

    accessibleLines.forEach(function (l) {
      const remaining = Math.max(0, Core.round2(l.cantidadEsperada - l.cantidadRecibida));
      html += '<div class="ocr-line-card">';
      html += '<div class="material-name">' + esc(l.descripcion) + '</div>';
      html += '<div class="card-meta">Esperado: ' + l.cantidadEsperada + ' · Ya recibido: ' + l.cantidadRecibida + ' · Pendiente ahora: <strong>' + remaining + ' ' + esc(l.unidad) + '</strong></div>';
      html += '<div class="form-group mt-8" style="margin-bottom:0">';
      html += '<label class="form-label">¿Cuánto llega hoy? (' + esc(l.unidad) + ')</label>';
      html += '<input type="number" step="any" min="0" max="' + remaining + '" class="form-control" name="qty_' + esc(l.id) + '" value="' + remaining + '">';
      html += '</div></div>';
    });

    html += '<div class="form-group"><label class="form-label">Nota / incidencia (opcional)</label>' +
      '<input type="text" class="form-control" id="rec-notas" placeholder="Ej. Faltan 2 sacos rotos o sin descargar"></div>';

    const partialFotos = Array.isArray(initialFotos) ? initialFotos.slice() : [];
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label">' + CAM_ICON + '<span>Hacer foto de los materiales / incidencia</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="rec-foto"></label>' +
      '<div id="partial-rec-photos"></div></div>';

    html += '<hr style="border:none;border-top:1px solid var(--border);margin:14px 0">';
    html += '<div class="form-group"><label class="form-label">¿Falta algún material que NO estaba en esta lista? (opcional)</label>' +
      '<input type="text" class="form-control" id="rec-extra-mat" placeholder="Ej. 10 enchufes Schuko blancos"></div>';
    html += '<div class="form-row-2"><div class="form-group"><label class="form-label">Cantidad extra</label>' +
      '<input type="number" step="any" min="1" class="form-control" id="rec-extra-qty" placeholder="10"></div>' +
      '<div class="form-group"><label class="form-label">Unidad</label>' +
      '<input type="text" class="form-control" id="rec-extra-unit" value="uds"></div></div>';

    html += '<button type="submit" class="btn btn-red btn-block btn-lg">Guardar recepción parcial</button>';
    html += '</form>';

    openModal('Falta material — ' + compra.proveedor, html, function (body) {
      const photosBox = body.querySelector('#partial-rec-photos');
      function refreshPartialPhotos() {
        photosBox.innerHTML = renderPhotoGridHtml(partialFotos, true);
        wireLightboxClicks(photosBox);
        photosBox.querySelectorAll('[data-del-photo]').forEach(function (b) {
          b.addEventListener('click', function () {
            partialFotos.splice(Number(b.getAttribute('data-del-photo')), 1);
            refreshPartialPhotos();
          });
        });
      }

      body.querySelector('#rec-foto').addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        readFileAsDataUrl(f, function (url) {
          if (url) { partialFotos.push(url); refreshPartialPhotos(); toast('Foto del material añadida.', 'success'); }
        });
      });
      refreshPartialPhotos();

      body.querySelector('#form-partial-rec').addEventListener('submit', function (ev) {
        ev.preventDefault();
        const entries = accessibleLines.map(function (l) {
          const val = Number(body.querySelector('[name="qty_' + l.id + '"]').value || 0);
          return { lineId: l.id, cantidadRecibidaAhora: val };
        });
        const notas = body.querySelector('#rec-notas').value;
        try {
          Core.registerReception(state, user, compraId, entries, {
            notas: notas,
            fotos: partialFotos,
            fotoDataUrl: partialFotos[0] || null,
            markShortage: true
          });

          const extraMat = body.querySelector('#rec-extra-mat').value.trim();
          const extraQty = Number(body.querySelector('#rec-extra-qty').value || 0);
          const extraUnit = body.querySelector('#rec-extra-unit').value.trim() || 'uds';
          if (extraMat && extraQty > 0) {
            const obraId = (accessibleLines[0] && accessibleLines[0].obraId) || user.obraIds[0];
            Core.reportAdHocShortage(state, user, {
              obraId: obraId,
              material: extraMat,
              cantidad: extraQty,
              unidad: extraUnit,
              fotos: partialFotos,
              fotoDataUrl: partialFotos[0] || null,
              notas: 'Comunicado durante recepción parcial'
            });
          }

          saveState();
          closeModal();
          toast('Recepción parcial registrada y compras avisado.', 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openAdHocShortageModal(user, initialFotos) {
    const obras = Core.getVisibleObras(state, user);
    if (obras.length === 0) {
      toast('No tienes ninguna obra asignada.', 'error');
      return;
    }

    let html = '<p class="muted" style="margin-top:0">Solicita a Compras cualquier material que necesites para la obra. Les llegará al instante en «Pendiente de comprar».</p>';
    html += '<form id="form-adhoc">';
    html += '<div class="form-group"><label class="form-label">Obra</label><select class="form-control" id="adhoc-obra">' +
      obras.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nombre) + '</option>'; }).join('') +
      '</select></div>';
    html += '<div class="form-group"><label class="form-label">¿Qué material necesitas?</label>' +
      '<input type="text" class="form-control" id="adhoc-mat" required placeholder="Ej. Enchufes Schuko blancos, cemento, tubo..."></div>';
    html += '<div class="form-row-2">';
    html += '<div class="form-group"><label class="form-label">Cantidad</label><input type="number" step="any" min="0.1" class="form-control" id="adhoc-qty" required value="10"></div>';
    html += '<div class="form-group"><label class="form-label">Unidad</label><input type="text" class="form-control" id="adhoc-unit" value="uds"></div>';
    html += '</div>';
    html += '<div class="form-row-2">';
    html += '<div class="form-group"><label class="form-label">Oficio</label><select class="form-control" id="adhoc-oficio">' +
      state.oficios.map(function (of) {
        const sel = (user.oficios && user.oficios[0] === of) ? ' selected' : '';
        return '<option value="' + esc(of) + '"' + sel + '>' + esc(of) + '</option>';
      }).join('') + '</select></div>';
    html += '<div class="form-group"><label class="form-label">Urgencia</label><select class="form-control" id="adhoc-urgencia">' +
      '<option value="normal">Normal</option>' +
      '<option value="urgente">Urgente (hoy / mañana)</option>' +
      '</select></div>';
    html += '</div>';
    const adhocFotos = Array.isArray(initialFotos) ? initialFotos.slice() : [];
    html += '<div class="form-group"><label class="form-label">Notas (opcional)</label><input type="text" class="form-control" id="adhoc-notas" placeholder="Ej. Para la planta 2, marca Schneider..."></div>';
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label">' + CAM_ICON + '<span>Foto del material / etiqueta (opcional)</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="adhoc-foto"></label>' +
      '<div id="adhoc-photos"></div></div>';
    html += '<button type="submit" class="btn btn-amber btn-block btn-lg">Enviar pedido a compras</button>';
    html += '</form>';

    openModal('Pedir material a compras', html, function (body) {
      const matInput = body.querySelector('#adhoc-mat');
      const oficioSel = body.querySelector('#adhoc-oficio');
      const photosBox = body.querySelector('#adhoc-photos');

      function refreshAdhocPhotos() {
        photosBox.innerHTML = renderPhotoGridHtml(adhocFotos, true);
        wireLightboxClicks(photosBox);
        photosBox.querySelectorAll('[data-del-photo]').forEach(function (b) {
          b.addEventListener('click', function () {
            adhocFotos.splice(Number(b.getAttribute('data-del-photo')), 1);
            refreshAdhocPhotos();
          });
        });
      }

      body.querySelector('#adhoc-foto').addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        readFileAsDataUrl(f, function (url) {
          if (url) { adhocFotos.push(url); refreshAdhocPhotos(); toast('Foto añadida.', 'success'); }
        });
      });
      refreshAdhocPhotos();

      matInput.addEventListener('input', function () {
        const sug = Core.suggestOficio(matInput.value, state.oficios);
        if (sug) oficioSel.value = sug;
      });

      body.querySelector('#form-adhoc').addEventListener('submit', function (ev) {
        ev.preventDefault();
        try {
          Core.reportAdHocShortage(state, user, {
            obraId: body.querySelector('#adhoc-obra').value,
            oficio: oficioSel.value,
            material: matInput.value,
            cantidad: Number(body.querySelector('#adhoc-qty').value),
            unidad: body.querySelector('#adhoc-unit').value,
            notas: body.querySelector('#adhoc-notas').value,
            urgencia: body.querySelector('#adhoc-urgencia').value,
            fotos: adhocFotos,
            fotoDataUrl: adhocFotos[0] || null
          });
          saveState();
          closeModal();
          toast('Pedido enviado a compras («Pendiente de comprar»).', 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openBarcodeScannerModal(user) {
    let html = '<p class="muted" style="margin-top:0">Escanea un código de barras con la cámara, sube foto de etiqueta o introduce el código/referencia para sugerir el material esperado.</p>';
    html += '<div class="form-group"><label class="form-label">Código de barras, referencia o nombre de etiqueta</label>';
    html += '<div style="display:flex;gap:8px"><input type="text" class="form-control" id="scan-query" placeholder="Ej. 8412345000011 o cemento">' +
      '<button type="button" class="btn btn-primary" id="btn-scan-search">Buscar</button></div></div>';

    html += '<div class="form-group">' +
      '<label class="cam-trigger-label amber">' + CAM_ICON + '<span>Hacer foto a etiqueta / código de barras</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="scan-photo"></label>' +
      '<div id="scan-photo-preview"></div></div>';

    html += '<div class="form-group"><label class="form-label">Códigos de prueba rápida (1 toque):</label><div class="sample-chip-list">' +
      '<button type="button" class="sample-chip" data-sample-code="8412345000011">EAN 8412345000011 · Saco Cemento Portland 25 kg (Serrano 42)</button>' +
      '<button type="button" class="sample-chip" data-sample-code="8412345000059">EAN 8412345000059 · Cuadro eléctrico 24 módulos (Getafe)</button>' +
      '<button type="button" class="sample-chip" data-sample-code="ETIQUETA-BORROSA">Etiqueta borrosa / no reconocida (resolución manual)</button>' +
      '</div></div>';

    html += '<div id="scan-results"></div>';

    openModal('Escanear código o etiqueta', html, function (body) {
      const qInput = body.querySelector('#scan-query');
      const resBox = body.querySelector('#scan-results');
      const previewBox = body.querySelector('#scan-photo-preview');
      let capturedPhotoUrl = null;

      function runLookup(q) {
        qInput.value = q;
        const matches = Core.findMaterialByBarcodeOrText(state, user, q);
        if (matches.length === 0) {
          resBox.innerHTML = '<div class="alert-banner alert-amber">' +
            '<strong>Lectura dudosa o código no encontrado.</strong>' +
            '<span>Puedes resolverlo manualmente buscando por nombre o comunicando una falta fuera de lista.</span>' +
            '<button type="button" class="btn btn-amber btn-sm" id="btn-scan-manual-shortage">Introducir material manualmente</button>' +
            '</div>';
          const btnM = resBox.querySelector('#btn-scan-manual-shortage');
          if (btnM) btnM.addEventListener('click', function () { closeModal(); openAdHocShortageModal(user); });
          return;
        }

        resBox.innerHTML = matches.map(function (m, idx) {
          return '<div class="ocr-line-card">' +
            '<div class="badge badge-green">Coincidencia sugerida</div>' +
            '<div class="material-name mt-8">' + esc(m.line.descripcion) + '</div>' +
            '<div class="card-meta">' + esc(m.proveedor) + ' · ' + esc(getObraName(m.line.obraId)) + ' · Pendiente: <strong>' + m.cantidadPendiente + ' ' + esc(m.line.unidad) + '</strong></div>' +
            '<div class="form-row-2 mt-8">' +
            '<input type="number" step="any" min="0.1" max="' + m.cantidadPendiente + '" class="form-control" id="scan-qty-' + idx + '" value="' + m.cantidadPendiente + '">' +
            '<button type="button" class="btn btn-green" data-confirm-scan="' + idx + '">Confirmar recepción</button>' +
            '</div></div>';
        }).join('');

        resBox.querySelectorAll('[data-confirm-scan]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const idx = Number(btn.getAttribute('data-confirm-scan'));
            const m = matches[idx];
            const qty = Number(resBox.querySelector('#scan-qty-' + idx).value || 0);
            try {
              Core.registerReception(state, user, m.compraId, [{ lineId: m.line.id, cantidadRecibidaAhora: qty }], {
                notas: 'Identificado por etiqueta/código (' + q + ')',
                fotos: capturedPhotoUrl ? [capturedPhotoUrl] : [],
                fotoDataUrl: capturedPhotoUrl,
                markShortage: true
              });
              saveState();
              closeModal();
              toast('Confirmados ' + qty + ' ' + m.line.unidad + ' de ' + m.line.descripcion, 'success');
              render();
            } catch (err) {
              toast(err.message, 'error');
            }
          });
        });
      }

      body.querySelector('#btn-scan-search').addEventListener('click', function () {
        runLookup(qInput.value);
      });

      body.querySelectorAll('[data-sample-code]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          runLookup(chip.getAttribute('data-sample-code'));
        });
      });

      body.querySelector('#scan-photo').addEventListener('change', function (ev) {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!file) return;
        readFileAsDataUrl(file, function (url) {
          capturedPhotoUrl = url;
          if (url && previewBox) {
            previewBox.innerHTML = renderPhotoGridHtml([url], false);
            wireLightboxClicks(previewBox);
          }
        });
        // Try native BarcodeDetector if browser supports it, otherwise fallback to filename/manual
        if ('BarcodeDetector' in window && typeof createImageBitmap === 'function') {
          createImageBitmap(file).then(function (bmp) {
            const detector = new window.BarcodeDetector();
            return detector.detect(bmp);
          }).then(function (codes) {
            if (codes && codes.length > 0) {
              runLookup(codes[0].rawValue);
            } else {
              runLookup(file.name);
            }
          }).catch(function () {
            runLookup(file.name);
          });
        } else {
          runLookup(file.name);
        }
      });
    });
  }

  // ---- TAB 2: LISTA DE PENDIENTES ----

  function renderPendientes(container, user) {
    const all = Core.getVisiblePendientes(state, user);
    const toBuyAll = all.filter(function (p) { return p.estado === 'abierto' && p.tipo === 'pendiente_comprar'; });
    const toBuyPending = toBuyAll.filter(function (p) { return !p.compraEnCurso; });
    const inProgress = toBuyAll.filter(function (p) { return Boolean(p.compraEnCurso); });
    const toRec = all.filter(function (p) { return p.estado === 'abierto' && p.tipo === 'pendiente_recibir'; });
    const closed = all.filter(function (p) { return p.estado === 'cerrado'; });

    let html = '<div class="section-header"><h1 class="section-title">Lista de pendientes</h1></div>';
    html += '<div class="pill-row">';
    html += '<button type="button" class="pill' + (ui.pendFilter === 'pendiente_comprar' ? ' active' : '') + '" data-pf="pendiente_comprar">Pendiente comprar (' + toBuyPending.length + ')</button>';
    html += '<button type="button" class="pill' + (ui.pendFilter === 'en_curso' ? ' active' : '') + '" data-pf="en_curso">Compra en curso (' + inProgress.length + ')</button>';
    html += '<button type="button" class="pill' + (ui.pendFilter === 'pendiente_recibir' ? ' active' : '') + '" data-pf="pendiente_recibir">Pendiente recibir (' + toRec.length + ')</button>';
    html += '<button type="button" class="pill' + (ui.pendFilter === 'cerrado' ? ' active' : '') + '" data-pf="cerrado">Cerrados (' + closed.length + ')</button>';
    html += '</div>';

    if (ui.pendFilter === 'en_curso' && (user.permissions.canBuy || user.permissions.canAdmin)) {
      html += '<div class="alert-banner alert-amber">' +
        '<div><strong>Compra en curso:</strong> al subir la factura, la app compara automáticamente con estos pedidos y te avisa si falta algo por comprar.</div>' +
        '<div class="quick-actions-grid" style="margin-bottom:0">' +
        '<label class="cam-trigger-label amber">' + CAM_ICON + '<span>Foto a factura</span>' +
        '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="inprog-cam-factura"></label>' +
        '<button type="button" class="btn btn-primary" id="inprog-btn-ocr">Subir PDF / OCR</button>' +
        '</div></div>';
    }

    if (ui.pendFilter === 'pendiente_recibir') {
      html += '<div class="alert-banner alert-blue"><strong>Ya comprado — no volver a comprar.</strong> Estos materiales ya tienen compra o albarán; el aviso se cerrará automáticamente cuando un trabajador confirme que llegó toda la cantidad.</div>';
    }

    const list = ui.pendFilter === 'pendiente_comprar'
      ? toBuyPending
      : (ui.pendFilter === 'en_curso'
        ? inProgress
        : (ui.pendFilter === 'pendiente_recibir' ? toRec : closed));

    if (list.length === 0) {
      html += '<div class="empty-state">No hay elementos en esta sección.</div>';
    } else {
      list.forEach(function (p) {
        const badge = p.estado === 'cerrado'
          ? '<span class="badge badge-green">Cerrado</span>'
          : (p.tipo === 'pendiente_comprar'
            ? (p.compraEnCurso
              ? '<span class="badge badge-amber">Compra en curso</span>'
              : '<span class="badge badge-red">Pendiente de comprar</span>')
            : '<span class="badge badge-blue">Pendiente de recibir</span>');

        html += '<div class="card">';
        html += '<div class="card-header"><div><h3 class="card-title">' +
          (p.urgencia === 'urgente' && p.estado === 'abierto' ? '<span class="badge badge-red" style="margin-right:6px">URGENTE</span>' : '') +
          esc(p.material) + '</h3>' +
          '<div class="card-meta">' + esc(getObraName(p.obraId)) + ' · ' + esc(p.oficio) + '</div></div>' + badge + '</div>';

        html += '<div class="card-meta"><strong>Cantidad:</strong> ' +
          (p.estado === 'cerrado' ? p.cantidadOriginal : p.cantidadPendiente) + ' ' + esc(p.unidad) +
          ' · <strong>Comunicado por:</strong> ' + esc(getUserName(p.comunicadoPor)) + ' (' + fmtDateTime(p.fechaComunicacion) + ')</div>';

        if (p.justificanteRef || p.fechaPrevistaEntrega) {
          html += '<div class="card-meta mt-8">' +
            (p.justificanteRef ? '<strong>Justificante:</strong> ' + esc(p.justificanteRef) + ' ' : '') +
            (p.fechaPrevistaEntrega ? '· <strong>Entrega prevista:</strong> ' + fmtDate(p.fechaPrevistaEntrega) : '') +
            '</div>';
        }
        if (p.notas) {
          html += '<div class="card-meta mt-8">' + esc(p.notas) + '</div>';
        }
        const pFotos = (Array.isArray(p.fotos) && p.fotos.length) ? p.fotos : (p.fotoDataUrl ? [p.fotoDataUrl] : []);
        if (pFotos.length > 0) {
          html += renderPhotoGridHtml(pFotos, false);
        }
        if (p.estado === 'cerrado' && p.cerradoPor) {
          html += '<div class="card-meta mt-8" style="color:var(--green)">Cerrado por ' + esc(getUserName(p.cerradoPor)) + ' el ' + fmtDateTime(p.cerradoAt) + '</div>';
        }

        if (p.estado === 'abierto' && p.tipo === 'pendiente_comprar' && (user.permissions.canBuy || user.permissions.canAdmin)) {
          if (p.compraEnCurso) {
            html += '<div class="big-action-pair">' +
              '<button type="button" class="btn btn-amber" data-mark-bought="' + esc(p.id) + '">Marcar comprado</button>' +
              '<button type="button" class="btn btn-outline" data-toggle-inprog="' + esc(p.id) + '|0">Quitar de en curso</button>' +
              '</div>';
          } else {
            html += '<div class="big-action-pair">' +
              '<button type="button" class="btn btn-primary" data-toggle-inprog="' + esc(p.id) + '|1">Compra en curso</button>' +
              '<button type="button" class="btn btn-amber" data-mark-bought="' + esc(p.id) + '">Marcar comprado</button>' +
              '</div>';
          }
        }
        if (p.estado === 'abierto' && p.tipo === 'pendiente_recibir' && p.compraId && (user.permissions.canReceive || user.permissions.canAdmin) && Core.canAccessObra(user, p.obraId)) {
          html += '<div class="big-action-pair">' +
            '<button type="button" class="btn btn-green" data-quick-receive="' + esc(p.id) + '">Confirmar llegada (' + p.cantidadPendiente + ' ' + esc(p.unidad) + ')</button>' +
            '<button type="button" class="btn btn-outline" data-open-partial="' + esc(p.compraId) + '">Llegada parcial</button>' +
            '</div>';
        }

        html += '</div>';
      });
    }

    container.innerHTML = html;
    wireLightboxClicks(container);

    container.querySelectorAll('[data-pf]').forEach(function (el) {
      el.addEventListener('click', function () {
        ui.pendFilter = el.getAttribute('data-pf');
        render();
      });
    });

    container.querySelectorAll('[data-mark-bought]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openMarkBoughtModal(user, btn.getAttribute('data-mark-bought'));
      });
    });

    container.querySelectorAll('[data-toggle-inprog]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const parts = btn.getAttribute('data-toggle-inprog').split('|');
        const nextVal = parts[1] === '1';
        try {
          Core.setPendingInProgress(state, user, parts[0], nextVal);
          saveState();
          toast(nextVal ? 'Marcado como «Compra en curso».' : 'Devuelto a «Pendiente comprar».', 'success');
          if (nextVal) ui.pendFilter = 'en_curso';
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    const inprogCam = document.getElementById('inprog-cam-factura');
    if (inprogCam) {
      const defObraIp = Core.getVisibleObras(state, user)[0];
      inprogCam.addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (f) processFacturaPhotoWithOcr(user, f, defObraIp ? defObraIp.id : '');
      });
    }
    const inprogOcr = document.getElementById('inprog-btn-ocr');
    if (inprogOcr) {
      inprogOcr.addEventListener('click', function () {
        openOcrUploadModal(user, null);
      });
    }

    container.querySelectorAll('[data-quick-receive]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pend = state.pendientes.find(function (x) { return x.id === btn.getAttribute('data-quick-receive'); });
        if (!pend || !pend.compraId || !pend.compraLineId) return;
        try {
          Core.registerReception(state, user, pend.compraId, [{
            lineId: pend.compraLineId,
            cantidadRecibidaAhora: pend.cantidadPendiente
          }], { notas: 'Confirmada llegada total del pendiente' });
          saveState();
          toast('Llegada confirmada. El pendiente se ha cerrado.', 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-open-partial]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPartialReceptionModal(user, btn.getAttribute('data-open-partial'));
      });
    });
  }

  function openMarkBoughtModal(user, pendienteId) {
    const pend = state.pendientes.find(function (p) { return p.id === pendienteId; });
    if (!pend) return;

    let html = '<p class="muted" style="margin-top:0">Al marcar como comprado, el aviso pasará a <strong>Pendiente de recibir</strong> y seguirá abierto hasta que un trabajador confirme la entrega en obra.</p>';
    html += '<div class="ocr-line-card"><strong>' + esc(pend.material) + '</strong><div class="card-meta">' + pend.cantidadPendiente + ' ' + esc(pend.unidad) + ' · ' + esc(getObraName(pend.obraId)) + ' · ' + esc(pend.oficio) + '</div></div>';
    html += '<form id="form-buy-pend">';
    html += '<div class="form-group"><label class="form-label">Proveedor</label><input type="text" class="form-control" id="buy-prov" required value="Suministros Eléctricos Madrid"></div>';
    html += '<div class="form-row-2">';
    html += '<div class="form-group"><label class="form-label">Nº justificante / pedido</label><input type="text" class="form-control" id="buy-ref" placeholder="Ej. PED-2026-0312"></div>';
    html += '<div class="form-group"><label class="form-label">Fecha prevista entrega</label><input type="date" class="form-control" id="buy-eta" value="' + Core.todayStr() + '"></div>';
    html += '</div>';
    html += '<div class="form-group"><label class="form-label">Precio unitario sin IVA (€, opcional)</label><input type="number" step="0.01" min="0" class="form-control" id="buy-price" placeholder="Ej. 4.80"></div>';
    let buyPhotoUrl = null;
    let buyFileName = null;
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label">' + CAM_ICON + '<span>Hacer foto al justificante / ticket</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="buy-cam"></label>' +
      '<div id="buy-photo-preview"></div></div>';
    html += '<button type="submit" class="btn btn-amber btn-block btn-lg">Confirmar compra (queda pendiente de recibir)</button>';
    html += '</form>';

    openModal('Marcar como comprado', html, function (body) {
      const prevBox = body.querySelector('#buy-photo-preview');
      body.querySelector('#buy-cam').addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        buyFileName = f.name;
        readFileAsDataUrl(f, function (url) {
          buyPhotoUrl = url;
          if (url) {
            prevBox.innerHTML = renderPhotoGridHtml([url], false);
            wireLightboxClicks(prevBox);
            toast('Foto del justificante añadida.', 'success');
          }
        });
      });

      body.querySelector('#form-buy-pend').addEventListener('submit', function (ev) {
        ev.preventDefault();
        try {
          Core.markPendingAsBought(state, user, pendienteId, {
            proveedor: body.querySelector('#buy-prov').value,
            justificanteRef: body.querySelector('#buy-ref').value,
            fechaPrevistaEntrega: body.querySelector('#buy-eta').value,
            precioUnitario: body.querySelector('#buy-price').value,
            fileName: buyFileName,
            fileDataUrl: buyPhotoUrl
          });
          saveState();
          closeModal();
          toast('Marcado como comprado. Ahora aparece en «Pendiente de recibir».', 'success');
          ui.pendFilter = 'pendiente_recibir';
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ---- TAB 3: FACTURAS, ALBARANES Y COMPRAS (CON OCR EDITABLE) ----

  function renderCompras(container, user) {
    const compras = Core.getVisibleCompras(state, user);

    let html = '<div class="section-header"><h1 class="section-title">Facturas y albaranes</h1></div>';
    html += '<div class="quick-actions-grid">' +
      '<label class="cam-trigger-label amber">' + CAM_ICON + '<span>Foto a factura</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="quick-cam-factura"></label>' +
      '<button type="button" class="btn btn-primary" id="btn-new-ocr">PDF / Ejemplos OCR</button>' +
      '</div>';

    // Show worker material requests waiting to be bought right at the top of Compras
    const toBuyReqs = Core.getVisiblePendientes(state, user).filter(function (p) {
      return p.estado === 'abierto' && p.tipo === 'pendiente_comprar';
    });
    if (toBuyReqs.length > 0) {
      html += '<div class="alert-banner alert-amber">' +
        '<div><strong>' + toBuyReqs.length + ' pedido(s) de obra pendientes de comprar</strong></div>';
      toBuyReqs.slice(0, 3).forEach(function (p) {
        html += '<div class="small">' +
          (p.urgencia === 'urgente' ? '<span class="badge badge-red" style="margin-right:4px">URGENTE</span>' : '') +
          '<strong>' + p.cantidadPendiente + ' ' + esc(p.unidad) + '</strong> · ' + esc(p.material) +
          ' <span class="muted">(' + esc(getObraName(p.obraId)) + ' · ' + esc(getUserName(p.comunicadoPor)) + ')</span></div>';
      });
      html += '<button type="button" class="btn btn-amber btn-sm" id="btn-compras-ver-pedidos">Ver pedidos y marcar comprado</button></div>';
    }

    html += '<div class="section-header mt-12"><h2 class="section-title" style="font-size:15px;color:var(--text-muted)">Compras registradas (' + compras.length + ')</h2></div>';

    if (compras.length === 0) {
      html += '<div class="empty-state">No hay compras visibles en tus obras.</div>';
    } else {
      compras.forEach(function (c) {
        const alb = state.documentos.find(function (d) { return d.id === c.albaranDocId; });
        const fac = state.documentos.find(function (d) { return d.id === c.facturaDocId; });

        var badges = '';
        if (alb && fac) badges = '<span class="badge badge-green">Albarán + Factura vinculados</span>';
        else if (alb) badges = '<span class="badge badge-blue">Solo albarán (sin factura)</span>';
        else if (fac) badges = '<span class="badge badge-amber">Factura registrada</span>';

        html += '<div class="card">';
        html += '<div class="card-header"><div><h3 class="card-title">' + esc(c.proveedor) + '</h3>' +
          '<div class="card-meta">' + fmtDate(c.fecha) +
          (alb ? ' · Alb: ' + esc(alb.numero) : '') +
          (fac ? ' · Fac: ' + esc(fac.numero) : '') + '</div></div>' + badges + '</div>';

        c.lines.forEach(function (l) {
          const lineTotal = l.precioUnitario != null ? eur(l.precioUnitario * l.cantidadEsperada) + ' sin IVA' : 'Precio pendiente';
          html += '<div class="material-line">' +
            '<div class="material-line-top"><div class="material-name">' + esc(l.descripcion) + '</div>' +
            '<span class="badge ' + (l.oficio ? 'badge-slate' : 'badge-amber') + '">' + esc(l.oficio || 'Pendiente asignar') + '</span></div>' +
            '<div class="card-meta">' + esc(getObraName(l.obraId)) + ' · ' + l.cantidadRecibida + '/' + l.cantidadEsperada + ' ' + esc(l.unidad) + ' · ' + lineTotal + '</div>' +
            '</div>';
        });

        html += '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">';
        if (alb && !fac) {
          html += '<button type="button" class="btn btn-primary btn-sm" data-link-factura="' + esc(c.id) + '">Vincular factura posterior</button>';
        }
        html += '<button type="button" class="btn btn-outline btn-sm" data-view-compra="' + esc(c.id) + '">Ver documentos e historial</button>';
        html += '</div></div>';
      });
    }

    container.innerHTML = html;
    wireLightboxClicks(container);

    const obrasVis = Core.getVisibleObras(state, user);
    const defObra = obrasVis[0] ? obrasVis[0].id : '';
    const qCam = document.getElementById('quick-cam-factura');
    if (qCam) {
      qCam.addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (f) processFacturaPhotoWithOcr(user, f, defObra);
      });
    }

    document.getElementById('btn-new-ocr').addEventListener('click', function () {
      openOcrUploadModal(user, null);
    });

    const btnVerPedidos = document.getElementById('btn-compras-ver-pedidos');
    if (btnVerPedidos) {
      btnVerPedidos.addEventListener('click', function () {
        ui.activeTab = 'pendientes';
        ui.pendFilter = 'pendiente_comprar';
        render();
      });
    }

    container.querySelectorAll('[data-link-factura]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const compraId = btn.getAttribute('data-link-factura');
        const c = state.compras.find(function (x) { return x.id === compraId; });
        if (!c) return;
        const prefill = {
          tipo: 'factura',
          proveedor: c.proveedor,
          numero: 'FAC-2026-' + String(Math.floor(1000 + Math.random() * 8999)),
          fecha: Core.todayStr(),
          ivaRate: c.ivaRate || 21,
          fileName: 'factura_' + Core.norm(c.proveedor).replace(/\s+/g, '_') + '.pdf',
          suggestedCompraId: c.id,
          lines: c.lines.map(function (l) {
            return {
              descripcion: l.descripcion,
              referencia: l.referencia,
              barcode: l.barcode,
              cantidad: l.cantidadEsperada,
              unidad: l.unidad,
              precioUnitario: l.precioUnitario,
              obraId: l.obraId,
              oficio: l.oficio,
              pendienteRevision: l.precioUnitario === null
            };
          })
        };
        openOcrReviewModal(user, prefill, null);
      });
    });

    container.querySelectorAll('[data-view-compra]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openCompraDetailModal(user, btn.getAttribute('data-view-compra'));
      });
    });
  }

  function openOcrUploadModal(user) {
    let html = '<p class="muted" style="margin-top:0">Haz una foto directa con la cámara del móvil o adjunta un PDF. El OCR leerá el texto y propondrá proveedor, líneas y oficio para que lo revises.</p>';
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label amber">' + CAM_ICON + '<span>Hacer foto a factura / albarán (cámara)</span>' +
      '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="ocr-cam-input"></label></div>';
    html += '<div class="form-group">' +
      '<label class="cam-trigger-label outline">Adjuntar PDF o elegir foto de la galería' +
      '<input type="file" accept="image/*,.pdf" class="cam-file-hidden" id="ocr-file-input"></label></div>';

    html += '<div class="form-group"><label class="form-label">O prueba al instante con documentos de ejemplo:</label>';
    html += '<div class="sample-chip-list">';
    Seed.SAMPLE_OCR_TEMPLATES.forEach(function (tpl) {
      html += '<button type="button" class="sample-chip" data-tpl="' + esc(tpl.id) + '">' + esc(tpl.label) + '</button>';
    });
    html += '</div></div>';

    html += '<button type="button" class="btn btn-outline btn-block mt-8" id="btn-manual-doc">Introducir compra manualmente (sin foto)</button>';

    openModal('Subir factura o albarán', html, function (body) {
      const obras = Core.getVisibleObras(state, user);
      const defaultObraId = obras[0] ? obras[0].id : '';

      body.querySelector('#ocr-cam-input').addEventListener('change', function (ev) {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        processFacturaPhotoWithOcr(user, file, defaultObraId);
      });

      body.querySelector('#ocr-file-input').addEventListener('change', function (ev) {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        if (file.type && file.type.indexOf('image/') === 0) {
          processFacturaPhotoWithOcr(user, file, defaultObraId);
          return;
        }
        readFileAsDataUrl(file, function (dataUrl) {
          const draft = Core.parseOcrFromFile(file.name, defaultObraId, state.oficios);
          openOcrReviewModal(user, draft, dataUrl ? [dataUrl] : []);
        });
      });

      body.querySelectorAll('[data-tpl]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const tpl = Seed.SAMPLE_OCR_TEMPLATES.find(function (t) { return t.id === btn.getAttribute('data-tpl'); });
          if (!tpl) return;
          const draft = JSON.parse(JSON.stringify(tpl));
          draft.lines = draft.lines.map(function (l) {
            return Object.assign({}, l, {
              obraId: l.obraId || defaultObraId,
              oficio: l.oficio || Core.suggestOficio(l.descripcion, state.oficios) || ''
            });
          });
          openOcrReviewModal(user, draft, null);
        });
      });

      body.querySelector('#btn-manual-doc').addEventListener('click', function () {
        openOcrReviewModal(user, {
          tipo: 'factura',
          proveedor: '',
          numero: '',
          fecha: Core.todayStr(),
          ivaRate: 21,
          fileName: 'carga_manual.pdf',
          lines: [{
            descripcion: '',
            referencia: '',
            barcode: '',
            cantidad: 1,
            unidad: 'uds',
            precioUnitario: null,
            obraId: defaultObraId,
            oficio: '',
            pendienteRevision: true
          }]
        }, null);
      });
    });
  }

  function openOcrReviewModal(user, draft, initialFotos) {
    const obras = Core.getVisibleObras(state, user);
    const linkableCompras = Core.getVisibleCompras(state, user).filter(function (c) {
      return !c.facturaDocId;
    });
    const docFotos = Array.isArray(initialFotos)
      ? initialFotos.filter(Boolean)
      : (initialFotos ? [initialFotos] : []);

    function buildModalContent() {
      let html = '<div id="dup-warning-slot"></div>';
      html += '<div class="form-group">' +
        '<div id="ocr-photos-slot"></div>' +
        '<label class="cam-trigger-label outline mt-8">' + CAM_ICON + '<span>' + (docFotos.length ? 'Añadir otra foto (otra página o material)' : 'Hacer foto a la factura / albarán') + '</span>' +
        '<input type="file" accept="image/*" capture="environment" class="cam-file-hidden" id="ocr-add-photo"></label></div>';
      html += '<form id="form-ocr-confirm">';
      html += '<div class="form-row-2">';
      html += '<div class="form-group"><label class="form-label">Tipo de documento</label><select class="form-control" id="ocr-tipo">' +
        '<option value="factura"' + (draft.tipo === 'factura' ? ' selected' : '') + '>Factura</option>' +
        '<option value="albaran"' + (draft.tipo === 'albaran' ? ' selected' : '') + '>Albarán</option>' +
        '</select></div>';
      html += '<div class="form-group"><label class="form-label">Fecha</label><input type="date" class="form-control" id="ocr-fecha" value="' + esc(draft.fecha || Core.todayStr()) + '"></div>';
      html += '</div>';

      html += '<div class="form-row-2">';
      html += '<div class="form-group"><label class="form-label">Proveedor</label><input type="text" class="form-control' + (!draft.proveedor ? ' needs-review' : '') + '" id="ocr-prov" required value="' + esc(draft.proveedor || '') + '" placeholder="Pendiente de revisión"></div>';
      html += '<div class="form-group"><label class="form-label">Nº Documento</label><input type="text" class="form-control' + (!draft.numero ? ' needs-review' : '') + '" id="ocr-num" required value="' + esc(draft.numero || '') + '" placeholder="Ej. FAC-2026-0999"></div>';
      html += '</div>';

      html += '<div class="form-row-2">';
      html += '<div class="form-group"><label class="form-label">IVA (%)</label><input type="number" step="1" min="0" max="25" class="form-control" id="ocr-iva" value="' + esc(draft.ivaRate != null ? draft.ivaRate : 21) + '"></div>';
      html += '<div class="form-group"><label class="form-label">Vincular a albarán existente</label><select class="form-control" id="ocr-link">' +
        '<option value="">No (crear compra nueva)</option>' +
        linkableCompras.map(function (c) {
          const alb = state.documentos.find(function (d) { return d.id === c.albaranDocId; });
          const sel = draft.suggestedCompraId === c.id ? ' selected' : '';
          return '<option value="' + esc(c.id) + '"' + sel + '>' + esc(c.proveedor) + ' · ' + esc(alb ? alb.numero : c.id) + '</option>';
        }).join('') + '</select></div>';
      html += '</div>';

      html += '<div class="section-header" style="margin-top:6px"><strong style="font-size:14px">Líneas propuestas (editables)</strong>' +
        '<button type="button" class="btn btn-outline btn-sm" id="btn-add-ocr-line">+ Añadir línea</button></div>';

      html += '<div id="ocr-lines-box"></div>';
      html += '<div id="ocr-totals-box" class="card" style="background:var(--surface-2);margin-top:8px"></div>';
      html += '<button type="submit" class="btn btn-green btn-block btn-lg mt-8">Confirmar y guardar documento</button>';
      html += '</form>';
      return html;
    }

    openModal('Revisión OCR — ' + (draft.fileName || 'Documento'), buildModalContent(), function (body) {
      const linesBox = body.querySelector('#ocr-lines-box');
      const totalsBox = body.querySelector('#ocr-totals-box');
      const dupSlot = body.querySelector('#dup-warning-slot');
      const photosSlot = body.querySelector('#ocr-photos-slot');

      function refreshDocPhotos() {
        photosSlot.innerHTML = renderPhotoGridHtml(docFotos, true);
        wireLightboxClicks(photosSlot);
        photosSlot.querySelectorAll('[data-del-photo]').forEach(function (b) {
          b.addEventListener('click', function () {
            docFotos.splice(Number(b.getAttribute('data-del-photo')), 1);
            refreshDocPhotos();
          });
        });
      }

      body.querySelector('#ocr-add-photo').addEventListener('change', function (ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        readFileAsDataUrl(f, function (url) {
          if (url) { docFotos.push(url); refreshDocPhotos(); toast('Foto añadida al documento.', 'success'); }
        });
      });

      refreshDocPhotos();

      function updateDupWarning() {
        const tipo = body.querySelector('#ocr-tipo').value;
        const prov = body.querySelector('#ocr-prov').value;
        const num = body.querySelector('#ocr-num').value;
        const dup = tipo === 'factura' ? Core.checkDuplicateInvoice(state, prov, num) : null;
        if (dup) {
          dupSlot.innerHTML = '<div class="alert-banner alert-red"><strong>Aviso de factura duplicada:</strong> Ya existe la factura <strong>' + esc(dup.numero) + '</strong> de <strong>' + esc(dup.proveedor) + '</strong> (' + fmtDate(dup.fecha) + '). No se guardará duplicada salvo que cambies el número.</div>';
        } else {
          dupSlot.innerHTML = '';
        }
      }

      function updateTotals() {
        const iva = Number(body.querySelector('#ocr-iva').value || 21);
        var sinIva = 0;
        var hasPrice = false;
        draft.lines.forEach(function (l) {
          if (l.precioUnitario !== null && l.precioUnitario !== '' && !isNaN(Number(l.precioUnitario))) {
            hasPrice = true;
            sinIva += Number(l.cantidad || 0) * Number(l.precioUnitario);
          }
        });
        sinIva = Core.round2(sinIva);
        const conIva = Core.round2(sinIva * (1 + iva / 100));
        totalsBox.innerHTML = hasPrice
          ? '<div style="display:flex;justify-content:space-between"><span>Base imponible (sin IVA):</span><strong>' + eur(sinIva) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;margin-top:4px"><span>Total con IVA (' + iva + '%):</span><strong style="color:var(--cyan)">' + eur(conIva) + '</strong></div>'
          : '<div class="muted">Sin importes todavía (válido para albaranes; podrás añadir precios al vincular la factura).</div>';
      }

      function renderLines() {
        linesBox.innerHTML = draft.lines.map(function (l, idx) {
          const needsRev = l.pendienteRevision || !l.descripcion || !l.oficio || !l.obraId;
          return '<div class="ocr-line-card' + (needsRev ? ' needs-review' : '') + '" data-lidx="' + idx + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
            '<span class="badge ' + (needsRev ? 'badge-amber' : 'badge-green') + '">' + (needsRev ? 'Pendiente de revisión' : 'OCR OK') + '</span>' +
            (draft.lines.length > 1 ? '<button type="button" class="btn btn-outline btn-sm" data-del-line="' + idx + '">Quitar</button>' : '') +
            '</div>' +
            '<div class="form-group"><label class="form-label">Descripción</label>' +
            '<input type="text" class="form-control' + (!l.descripcion ? ' needs-review' : '') + '" data-field="descripcion" value="' + esc(l.descripcion || '') + '" placeholder="Introduce el material a mano"></div>' +
            '<div class="form-row-3">' +
            '<div class="form-group"><label class="form-label">Cantidad</label><input type="number" step="any" min="0" class="form-control" data-field="cantidad" value="' + esc(l.cantidad != null ? l.cantidad : 1) + '"></div>' +
            '<div class="form-group"><label class="form-label">Unidad</label><input type="text" class="form-control" data-field="unidad" value="' + esc(l.unidad || 'uds') + '"></div>' +
            '<div class="form-group"><label class="form-label">Precio €</label><input type="number" step="0.01" min="0" class="form-control' + (l.precioUnitario === null ? ' needs-review' : '') + '" data-field="precioUnitario" value="' + (l.precioUnitario != null ? esc(l.precioUnitario) : '') + '" placeholder="Sin leer"></div>' +
            '</div>' +
            '<div class="form-row-2">' +
            '<div class="form-group" style="margin-bottom:0"><label class="form-label">Obra</label><select class="form-control' + (!l.obraId ? ' needs-review' : '') + '" data-field="obraId">' +
            '<option value="">Sin asignar</option>' +
            obras.map(function (o) { return '<option value="' + esc(o.id) + '"' + (l.obraId === o.id ? ' selected' : '') + '>' + esc(o.nombre) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="form-group" style="margin-bottom:0"><label class="form-label">Oficio (sugerido)</label><select class="form-control' + (!l.oficio ? ' needs-review' : '') + '" data-field="oficio">' +
            '<option value="">Sin asignar</option>' +
            state.oficios.map(function (of) { return '<option value="' + esc(of) + '"' + (l.oficio === of ? ' selected' : '') + '>' + esc(of) + '</option>'; }).join('') +
            '</select></div>' +
            '</div></div>';
        }).join('');

        linesBox.querySelectorAll('.ocr-line-card').forEach(function (card) {
          const idx = Number(card.getAttribute('data-lidx'));
          card.querySelectorAll('[data-field]').forEach(function (inp) {
            inp.addEventListener('input', function () {
              const field = inp.getAttribute('data-field');
              var val = inp.value;
              if (field === 'cantidad') val = Number(val || 0);
              if (field === 'precioUnitario') val = val === '' ? null : Number(val);
              draft.lines[idx][field] = val;
              if (field === 'descripcion') {
                const sug = Core.suggestOficio(val, state.oficios);
                if (sug && !draft.lines[idx].oficio) {
                  draft.lines[idx].oficio = sug;
                  const ofSel = card.querySelector('[data-field="oficio"]');
                  if (ofSel) ofSel.value = sug;
                }
              }
              updateTotals();
            });
          });
        });

        linesBox.querySelectorAll('[data-del-line]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            draft.lines.splice(Number(btn.getAttribute('data-del-line')), 1);
            renderLines();
            updateTotals();
          });
        });
      }

      body.querySelector('#btn-add-ocr-line').addEventListener('click', function () {
        draft.lines.push({
          descripcion: '',
          referencia: '',
          barcode: '',
          cantidad: 1,
          unidad: 'uds',
          precioUnitario: null,
          obraId: obras[0] ? obras[0].id : '',
          oficio: '',
          pendienteRevision: true
        });
        renderLines();
        updateTotals();
      });

      ['#ocr-tipo', '#ocr-prov', '#ocr-num'].forEach(function (sel) {
        body.querySelector(sel).addEventListener('input', updateDupWarning);
      });
      body.querySelector('#ocr-iva').addEventListener('input', updateTotals);

      renderLines();
      updateTotals();
      updateDupWarning();

      body.querySelector('#form-ocr-confirm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        try {
          const res = Core.confirmDocumentPurchase(state, user, {
            tipo: body.querySelector('#ocr-tipo').value,
            proveedor: body.querySelector('#ocr-prov').value,
            numero: body.querySelector('#ocr-num').value,
            fecha: body.querySelector('#ocr-fecha').value,
            ivaRate: Number(body.querySelector('#ocr-iva').value || 21),
            linkedCompraId: body.querySelector('#ocr-link').value || null,
            fileName: draft.fileName,
            fileDataUrl: docFotos[0] || null,
            fotos: docFotos,
            lines: draft.lines
          });
          saveState();
          closeModal();
          render();
          const rec = res.reconciliation;
          const hasRecInfo = rec && (rec.cubiertos.length > 0 || rec.faltantesPorComprar.length > 0 || rec.sinIncluirEnFactura.length > 0);
          if (hasRecInfo) {
            openReconciliationResultModal(res.documento, rec);
          } else {
            toast(res.linked ? 'Documento vinculado sin duplicar cantidades ni gasto.' : 'Compra y documento guardados correctamente.', 'success');
          }
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openReconciliationResultModal(doc, rec) {
    let html = '<p class="muted" style="margin-top:0">Cruce automático de <strong>' + esc(doc ? doc.numero : 'la factura') + '</strong> contra los pedidos del personal:</p>';

    if (rec.faltantesPorComprar.length > 0 || rec.sinIncluirEnFactura.length > 0) {
      html += '<div class="alert-banner alert-red"><strong>Atención Compras — falta material por comprar</strong><span>Se ha guardado un aviso en la campana de notificaciones.</span></div>';
    }

    if (rec.faltantesPorComprar.length > 0) {
      html += '<div class="form-group"><label class="form-label">Cantidad incompleta en factura (sigue pendiente de comprar):</label>';
      rec.faltantesPorComprar.forEach(function (f) {
        html += '<div class="ocr-line-card" style="border-color:rgba(244,63,94,0.45);background:var(--red-bg)">' +
          '<strong>' + esc(f.material) + '</strong>' +
          '<div class="card-meta">' + esc(getObraName(f.obraId)) + ' · Pedido: <strong>' + f.cantidadPedida + '</strong> · En factura: <strong>' + f.cantidadEnFactura + '</strong></div>' +
          '<div style="color:var(--red);font-weight:800;margin-top:4px">Falta por comprar: ' + f.cantidadFaltante + ' ' + esc(f.unidad) + '</div></div>';
      });
      html += '</div>';
    }

    if (rec.sinIncluirEnFactura.length > 0) {
      html += '<div class="form-group"><label class="form-label">En «Compra en curso» pero NO venían en esta factura:</label>';
      rec.sinIncluirEnFactura.forEach(function (m) {
        html += '<div class="ocr-line-card" style="border-color:rgba(245,158,11,0.45);background:var(--amber-bg)">' +
          '<strong>' + esc(m.material) + '</strong>' +
          '<div class="card-meta">' + esc(getObraName(m.obraId)) + ' · Sigue faltando por comprar: <strong>' + m.cantidadFaltante + ' ' + esc(m.unidad) + '</strong></div></div>';
      });
      html += '</div>';
    }

    if (rec.cubiertos.length > 0) {
      html += '<div class="form-group"><label class="form-label">Pedidos cubiertos (pasan a «Pendiente de recibir»):</label>';
      rec.cubiertos.forEach(function (c) {
        html += '<div class="ocr-line-card" style="border-color:rgba(16,185,129,0.45);background:var(--green-bg)">' +
          '<strong>' + esc(c.material) + '</strong>' +
          '<div class="card-meta">' + esc(getObraName(c.obraId)) + ' · ' + c.cantidadEnFactura + ' ' + esc(c.unidad) + ' cubiertos</div></div>';
      });
      html += '</div>';
    }

    html += '<button type="button" class="btn btn-primary btn-block" id="btn-rec-goto-pend">Ver lista de pendientes</button>';
    openModal('Resultado del cruce con pedidos', html, function (body) {
      body.querySelector('#btn-rec-goto-pend').addEventListener('click', function () {
        closeModal();
        ui.activeTab = 'pendientes';
        ui.pendFilter = (rec.faltantesPorComprar.length > 0) ? 'pendiente_comprar' : (rec.sinIncluirEnFactura.length > 0 ? 'en_curso' : 'pendiente_recibir');
        render();
      });
    });
  }

  function openCompraDetailModal(user, compraId) {
    const compra = state.compras.find(function (c) { return c.id === compraId; });
    if (!compra) return;
    const docs = state.documentos.filter(function (d) { return d.compraId === compraId; });
    const hist = state.historial.filter(function (h) {
      return h.entidadId === compraId || docs.some(function (d) { return d.id === h.entidadId; });
    });

    let html = '<div class="card" style="background:var(--surface-2)"><strong>' + esc(compra.proveedor) + '</strong>' +
      '<div class="card-meta">Registrado por ' + esc(getUserName(compra.createdBy)) + ' · ' + fmtDateTime(compra.createdAt) + '</div>' +
      (compra.notas ? '<div class="card-meta mt-8">' + esc(compra.notas) + '</div>' : '') + '</div>';

    html += '<h3 style="font-size:14px;margin:10px 0 6px">Documentos asociados (' + docs.length + ')</h3>';
    docs.forEach(function (d) {
      const dFotos = (Array.isArray(d.fotos) && d.fotos.length) ? d.fotos : (d.fileDataUrl ? [d.fileDataUrl] : []);
      html += '<div class="ocr-line-card">' +
        '<div style="display:flex;justify-content:space-between"><strong>' + (d.tipo === 'factura' ? 'Factura ' : 'Albarán ') + esc(d.numero) + '</strong><span>' + fmtDate(d.fecha) + '</span></div>' +
        '<div class="card-meta">Archivo: ' + esc(d.fileName) +
        (d.totalSinIva != null ? ' · Sin IVA: ' + eur(d.totalSinIva) + ' · Con IVA: ' + eur(d.totalConIva) : '') + '</div>' +
        renderPhotoGridHtml(dFotos, false) +
        '</div>';
    });

    const recsCompra = state.recepciones.filter(function (r) { return r.compraId === compraId; });
    const matFotos = [];
    recsCompra.forEach(function (r) {
      if (Array.isArray(r.fotos) && r.fotos.length) r.fotos.forEach(function (f) { matFotos.push(f); });
      else if (r.fotoDataUrl) matFotos.push(r.fotoDataUrl);
    });
    if (matFotos.length > 0) {
      html += '<h3 style="font-size:14px;margin:10px 0 6px">Fotos de materiales recibidos (' + matFotos.length + ')</h3>';
      html += renderPhotoGridHtml(matFotos, false);
    }

    html += '<h3 style="font-size:14px;margin:10px 0 6px">Líneas de material</h3>';
    compra.lines.forEach(function (l) {
      if (!user.permissions.canAdmin && l.obraId && !Core.canAccessObra(user, l.obraId)) return;
      html += '<div class="material-line">' +
        '<div class="material-name">' + esc(l.descripcion) + '</div>' +
        '<div class="card-meta">' + esc(getObraName(l.obraId)) + ' · ' + esc(l.oficio || 'Sin asignar') + '</div>' +
        '<div class="card-meta">Esperado: ' + l.cantidadEsperada + ' · Recibido: ' + l.cantidadRecibida +
        (l.cantidadFacturada != null ? ' · Facturado: ' + l.cantidadFacturada : '') + ' ' + esc(l.unidad) +
        (l.precioUnitario != null ? ' · ' + eur(l.precioUnitario) + '/ud' : '') + '</div>' +
        '</div>';
    });

    html += '<h3 style="font-size:14px;margin:12px 0 6px">Historial</h3>';
    if (hist.length === 0) {
      html += '<div class="muted">Sin movimientos adicionales.</div>';
    } else {
      hist.forEach(function (h) {
        html += '<div class="history-item"><strong>' + esc(h.accion) + '</strong> · ' + esc(h.userName) + ' <span class="muted">(' + fmtDateTime(h.timestamp) + ')</span><div class="muted">' + esc(h.detalle) + '</div></div>';
      });
    }

    openModal('Detalle de compra', html, function (body) {
      wireLightboxClicks(body);
    });
  }

  // ---- TAB 4: PANEL DEL JEFE ----

  function renderPanelJefe(container, user) {
    const metrics = Core.getDashboardMetrics(state, user, {
      obraId: ui.bossObraFilter,
      dateFrom: ui.bossDateFrom,
      dateTo: ui.bossDateTo
    });

    let html = '<div class="section-header"><h1 class="section-title">Panel del jefe</h1></div>';

    // Filters
    html += '<div class="card">';
    html += '<div class="form-group"><label class="form-label">Filtrar por obra</label><select class="form-control" id="boss-obra-sel">' +
      '<option value="">Todas las obras</option>' +
      state.obras.map(function (o) {
        return '<option value="' + esc(o.id) + '"' + (ui.bossObraFilter === o.id ? ' selected' : '') + '>' + esc(o.nombre) + '</option>';
      }).join('') + '</select></div>';
    html += '<div class="form-row-2">' +
      '<div class="form-group" style="margin-bottom:0"><label class="form-label">Desde</label><input type="date" class="form-control" id="boss-from" value="' + esc(ui.bossDateFrom) + '"></div>' +
      '<div class="form-group" style="margin-bottom:0"><label class="form-label">Hasta</label><input type="date" class="form-control" id="boss-to" value="' + esc(ui.bossDateTo) + '"></div>' +
      '</div></div>';

    // KPI Grid
    html += '<div class="kpi-grid">';
    html += '<div class="kpi-card" id="kpi-total-spent"><div class="kpi-label">Facturado (confirmado)</div>' +
      '<div class="kpi-value">' + eur(metrics.totalSinIva) + '</div>' +
      '<div class="kpi-sub">Con IVA: <strong>' + eur(metrics.totalConIva) + '</strong></div></div>';
    html += '<div class="kpi-card" id="kpi-diffs"><div class="kpi-label">Diferencias fac. vs rec.</div>' +
      '<div class="kpi-value" style="color:' + (metrics.discrepancies.length > 0 ? 'var(--red)' : 'var(--green)') + '">' + metrics.discrepancies.length + '</div>' +
      '<div class="kpi-sub">Pulsa para ver detalle</div></div>';
    html += '<div class="kpi-card" id="kpi-to-buy"><div class="kpi-label">Falta por comprar</div>' +
      '<div class="kpi-value" style="color:var(--amber)">' + metrics.pendienteComprar.length + '</div>' +
      '<div class="kpi-sub">Avisos abiertos</div></div>';
    html += '<div class="kpi-card" id="kpi-to-rec"><div class="kpi-label">Comprado · falta recibir</div>' +
      '<div class="kpi-value" style="color:var(--blue)">' + metrics.pendienteRecibir.length + '</div>' +
      '<div class="kpi-sub">No volver a comprar</div></div>';
    html += '</div>';

    // Unassigned lines alert
    if (metrics.unassignedLines.length > 0) {
      html += '<div class="alert-banner alert-amber"><div><strong>' + metrics.unassignedLines.length + ' línea(s) de factura pendiente(s) de asignar a obra u oficio.</strong></div>' +
        '<button type="button" class="btn btn-amber btn-sm" id="btn-fix-unassigned">Revisar y asignar ahora</button></div>';
    }

    // Spend per Obra & breakdown per Oficio
    html += '<div class="section-header"><h2 class="section-title" style="font-size:15.5px">Gasto por obra y desglose por oficio</h2></div>';
    metrics.byObra.forEach(function (ob) {
      const oficiosList = Object.keys(ob.byOficio).map(function (k) { return ob.byOficio[k]; });
      html += '<div class="card">';
      html += '<div class="card-header"><div><h3 class="card-title">' + esc(ob.obraNombre) + '</h3>' +
        '<div class="card-meta">Sin IVA: <strong>' + eur(ob.sinIva) + '</strong> · Con IVA: <strong>' + eur(ob.conIva) + '</strong></div></div>' +
        '<button type="button" class="btn btn-outline btn-sm" data-obra-detail="' + esc(ob.obraId) + '">Ver líneas</button></div>';

      if (oficiosList.length === 0) {
        html += '<div class="muted small">Sin facturas confirmadas en este rango de fechas.</div>';
      } else {
        oficiosList.forEach(function (of) {
          const pct = ob.sinIva > 0 ? Math.round((of.sinIva / ob.sinIva) * 100) : 0;
          html += '<div class="trade-row" data-trade-detail="' + esc(ob.obraId) + '|' + esc(of.oficio) + '">' +
            '<div><strong>' + esc(of.oficio) + '</strong><div class="small muted">' + of.lines.length + ' línea(s) · ' + pct + '%</div></div>' +
            '<div style="text-align:right"><strong>' + eur(of.sinIva) + '</strong><div class="small muted">c/IVA ' + eur(of.conIva) + '</div></div>' +
            '</div>';
        });
      }
      html += '</div>';
    });

    // Individual Invoices list with totals + invoice photos + received material photos
    const bossInvoices = state.documentos.filter(function (d) {
      if (d.tipo !== 'factura' || !d.confirmado) return false;
      if (ui.bossDateFrom && d.fecha < ui.bossDateFrom) return false;
      if (ui.bossDateTo && d.fecha > ui.bossDateTo) return false;
      if (ui.bossObraFilter) {
        const comp = state.compras.find(function (c) { return c.id === d.compraId; });
        const hasLineInObra = comp && comp.lines.some(function (l) { return l.obraId === ui.bossObraFilter; });
        if (!hasLineInObra && !(d.obraIds || []).includes(ui.bossObraFilter)) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.fecha || '').localeCompare(a.fecha || ''); });

    html += '<div class="section-header mt-12"><h2 class="section-title" style="font-size:15.5px">Facturas y fotos (' + bossInvoices.length + ')</h2>' +
      '<span class="badge badge-navy">Total c/IVA: ' + eur(metrics.totalConIva) + '</span></div>';

    if (bossInvoices.length === 0) {
      html += '<div class="empty-state">No hay facturas confirmadas en este filtro.</div>';
    } else {
      bossInvoices.forEach(function (doc) {
        const comp = state.compras.find(function (c) { return c.id === doc.compraId; });
        const docFotos = Array.isArray(doc.fotos) && doc.fotos.length ? doc.fotos : (doc.fileDataUrl ? [doc.fileDataUrl] : []);
        const matFotos = [];
        if (comp) {
          state.recepciones.filter(function (r) { return r.compraId === comp.id; }).forEach(function (r) {
            if (Array.isArray(r.fotos) && r.fotos.length) r.fotos.forEach(function (f) { matFotos.push(f); });
            else if (r.fotoDataUrl) matFotos.push(r.fotoDataUrl);
          });
        }
        const obraNames = (doc.obraIds || []).map(getObraName).join(', ') || 'Sin obra';
        const ivaAmt = (doc.totalConIva != null && doc.totalSinIva != null) ? Core.round2(doc.totalConIva - doc.totalSinIva) : null;

        html += '<div class="card">';
        html += '<div class="card-header"><div><h3 class="card-title">' + esc(doc.proveedor) + '</h3>' +
          '<div class="card-meta">' + esc(doc.numero) + ' · ' + fmtDate(doc.fecha) + ' · ' + esc(obraNames) + '</div></div>' +
          '<div style="text-align:right"><div style="font-size:17px;font-weight:800;color:var(--cyan);font-family:var(--font-display)">' + eur(doc.totalConIva) + '</div>' +
          '<div class="small muted">Base ' + eur(doc.totalSinIva) + (ivaAmt !== null ? ' + IVA ' + eur(ivaAmt) : '') + '</div></div></div>';

        if (comp && comp.lines.length > 0) {
          comp.lines.forEach(function (l) {
            const lineBase = l.importeSinIva != null ? l.importeSinIva : (l.precioUnitario != null ? l.precioUnitario * l.cantidadEsperada : null);
            html += '<div class="small" style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--border)">' +
              '<span>' + esc(l.descripcion) + ' <span class="muted">(' + l.cantidadRecibida + '/' + l.cantidadEsperada + ' ' + esc(l.unidad) + ' · ' + esc(l.oficio || 'Sin oficio') + ')</span></span>' +
              '<strong>' + eur(lineBase) + '</strong></div>';
          });
        }

        // Side-by-side visual verification: Invoice (left) vs Received Material Photos (right)
        html += '<div class="compare-grid mt-8">';
        html += '<div class="compare-col">' +
          '<div class="compare-label">Factura (' + docFotos.length + ')</div>' +
          (docFotos.length > 0
            ? '<img class="compare-img" src="' + esc(docFotos[0]) + '" alt="Factura ' + esc(doc.numero) + '" data-lightbox-src="' + esc(docFotos[0]) + '">'
            : '<div class="compare-empty">Sin foto de factura</div>') +
          '</div>';
        html += '<div class="compare-col">' +
          '<div class="compare-label">Material recibido (' + matFotos.length + ')</div>' +
          (matFotos.length > 0
            ? '<img class="compare-img" src="' + esc(matFotos[0]) + '" alt="Material recibido" data-lightbox-src="' + esc(matFotos[0]) + '">'
            : '<div class="compare-empty">Pendiente de foto en obra</div>') +
          '</div>';
        html += '</div>';

        if (docFotos.length > 1 || matFotos.length > 1) {
          html += '<div class="small muted mt-8">Más fotos adjuntas (' + (docFotos.length + matFotos.length) + ' en total)</div>';
          html += renderPhotoGridHtml(docFotos.concat(matFotos), false);
        }

        html += '<div class="mt-8" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span class="small muted">Subida por ' + esc(getUserName(doc.uploadedBy)) + '</span>' +
          '<div style="display:flex;gap:6px">' +
          ((docFotos.length > 0 || matFotos.length > 0) ? '<button type="button" class="btn btn-primary btn-sm" data-boss-compare="' + esc(doc.id) + '">Comparar en grande</button>' : '') +
          (comp ? '<button type="button" class="btn btn-outline btn-sm" data-boss-compra="' + esc(comp.id) + '">Ver detalle</button>' : '') +
          '</div></div>';
        html += '</div>';
      });
    }

    container.innerHTML = html;
    wireLightboxClicks(container);

    container.querySelectorAll('[data-boss-compare]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const docId = btn.getAttribute('data-boss-compare');
        const doc = state.documentos.find(function (d) { return d.id === docId; });
        if (!doc) return;
        const comp = state.compras.find(function (c) { return c.id === doc.compraId; });
        const docFotos = Array.isArray(doc.fotos) && doc.fotos.length ? doc.fotos : (doc.fileDataUrl ? [doc.fileDataUrl] : []);
        const matFotos = [];
        if (comp) {
          state.recepciones.filter(function (r) { return r.compraId === comp.id; }).forEach(function (r) {
            if (Array.isArray(r.fotos) && r.fotos.length) r.fotos.forEach(function (f) { matFotos.push(f); });
            else if (r.fotoDataUrl) matFotos.push(r.fotoDataUrl);
          });
        }
        let cmpHtml = '<div class="card-meta" style="margin-bottom:10px"><strong>' + esc(doc.proveedor) + '</strong> · ' + esc(doc.numero) + ' · Total c/IVA: <strong style="color:var(--cyan)">' + eur(doc.totalConIva) + '</strong></div>';
        cmpHtml += '<div class="compare-grid compare-grid-lg">';
        cmpHtml += '<div class="compare-col"><div class="compare-label">Factura (' + docFotos.length + ')</div>' +
          (docFotos.length
            ? docFotos.map(function (f) { return '<img class="compare-img compare-img-lg" src="' + esc(f) + '" alt="Factura" data-lightbox-src="' + esc(f) + '">'; }).join('')
            : '<div class="compare-empty">Sin foto de factura</div>') +
          '</div>';
        cmpHtml += '<div class="compare-col"><div class="compare-label">Material recibido (' + matFotos.length + ')</div>' +
          (matFotos.length
            ? matFotos.map(function (f) { return '<img class="compare-img compare-img-lg" src="' + esc(f) + '" alt="Material" data-lightbox-src="' + esc(f) + '">'; }).join('')
            : '<div class="compare-empty">Sin foto del material aún</div>') +
          '</div>';
        cmpHtml += '</div>';
        if (comp && comp.lines.length) {
          cmpHtml += '<div class="form-group mt-12"><label class="form-label">Comprobación de cantidades (Facturado vs Recibido)</label>';
          comp.lines.forEach(function (l) {
            const ok = l.cantidadRecibida >= l.cantidadEsperada;
            cmpHtml += '<div class="ocr-line-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
              '<div><strong>' + esc(l.descripcion) + '</strong><div class="card-meta">' + esc(getObraName(l.obraId)) + ' · ' + esc(l.oficio || 'Sin oficio') + '</div></div>' +
              '<span class="badge ' + (ok ? 'badge-green' : 'badge-amber') + '">' + l.cantidadRecibida + '/' + l.cantidadEsperada + ' ' + esc(l.unidad) + '</span></div>';
          });
          cmpHtml += '</div>';
        }
        openModal('Comprobar factura vs material', cmpHtml, function (b) { wireLightboxClicks(b); });
      });
    });

    container.querySelectorAll('[data-boss-compra]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openCompraDetailModal(user, btn.getAttribute('data-boss-compra'));
      });
    });

    document.getElementById('boss-obra-sel').addEventListener('change', function (e) { ui.bossObraFilter = e.target.value; render(); });
    document.getElementById('boss-from').addEventListener('change', function (e) { ui.bossDateFrom = e.target.value; render(); });
    document.getElementById('boss-to').addEventListener('change', function (e) { ui.bossDateTo = e.target.value; render(); });

    document.getElementById('kpi-total-spent').addEventListener('click', function () {
      openLinesDetailModal(user, 'Todas las líneas facturadas confirmadas', metrics.invoicedLinesDetail);
    });
    document.getElementById('kpi-diffs').addEventListener('click', function () {
      openLinesDetailModal(user, 'Diferencias entre facturado y recibido', metrics.discrepancies);
    });
    document.getElementById('kpi-to-buy').addEventListener('click', function () {
      ui.activeTab = 'pendientes'; ui.pendFilter = 'pendiente_comprar'; render();
    });
    document.getElementById('kpi-to-rec').addEventListener('click', function () {
      ui.activeTab = 'pendientes'; ui.pendFilter = 'pendiente_recibir'; render();
    });

    const btnUn = document.getElementById('btn-fix-unassigned');
    if (btnUn) {
      btnUn.addEventListener('click', function () {
        openAssignLinesModal(user, metrics.unassignedLines);
      });
    }

    container.querySelectorAll('[data-obra-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const ob = metrics.byObra.find(function (x) { return x.obraId === btn.getAttribute('data-obra-detail'); });
        if (ob) openLinesDetailModal(user, 'Detalle facturado — ' + ob.obraNombre, ob.lines);
      });
    });

    container.querySelectorAll('[data-trade-detail]').forEach(function (row) {
      row.addEventListener('click', function () {
        const parts = row.getAttribute('data-trade-detail').split('|');
        const ob = metrics.byObra.find(function (x) { return x.obraId === parts[0]; });
        if (ob && ob.byOficio[parts[1]]) {
          openLinesDetailModal(user, ob.obraNombre + ' · ' + parts[1], ob.byOficio[parts[1]].lines);
        }
      });
    });
  }

  function openLinesDetailModal(user, title, lines) {
    let html = '';
    if (!lines || lines.length === 0) {
      html = '<div class="empty-state">No hay líneas en esta selección.</div>';
    } else {
      lines.forEach(function (l) {
        const diff = l.cantidadFacturada - l.cantidadRecibida;
        html += '<div class="ocr-line-card">' +
          '<div style="display:flex;justify-content:space-between;gap:8px"><strong>' + esc(l.descripcion) + '</strong>' +
          '<strong>' + eur(l.sinIva) + '</strong></div>' +
          '<div class="card-meta">' + esc(l.proveedor) + ' · ' + esc(l.facturaNumero) + ' (' + fmtDate(l.fecha) + ')</div>' +
          '<div class="card-meta">' + esc(getObraName(l.obraId)) + ' · ' + esc(l.oficio || 'Sin asignar') + ' · Con IVA: ' + eur(l.conIva) + '</div>' +
          '<div class="card-meta">Facturado: <strong>' + l.cantidadFacturada + '</strong> · Recibido: <strong>' + l.cantidadRecibida + '</strong> ' + esc(l.unidad) +
          (diff !== 0 ? ' · <span style="color:var(--red);font-weight:700">Diferencia: ' + diff + '</span>' : '') + '</div>' +
          '<button type="button" class="btn btn-outline btn-sm mt-8" data-open-compra="' + esc(l.compraId) + '">Ver documentos e historial</button>' +
          '</div>';
      });
    }
    openModal(title, html, function (body) {
      body.querySelectorAll('[data-open-compra]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openCompraDetailModal(user, btn.getAttribute('data-open-compra'));
        });
      });
    });
  }

  function openAssignLinesModal(user, lines) {
    let html = '<p class="muted" style="margin-top:0">Asigna obra y oficio a las líneas de factura pendientes:</p>';
    lines.forEach(function (l, idx) {
      html += '<div class="ocr-line-card needs-review">' +
        '<strong>' + esc(l.descripcion) + '</strong>' +
        '<div class="card-meta">' + esc(l.proveedor) + ' · ' + esc(l.facturaNumero) + ' · ' + eur(l.sinIva) + ' sin IVA</div>' +
        '<div class="form-row-2 mt-8">' +
        '<select class="form-control" id="asg-obra-' + idx + '">' +
        state.obras.map(function (o) { return '<option value="' + esc(o.id) + '"' + (l.obraId === o.id ? ' selected' : '') + '>' + esc(o.nombre) + '</option>'; }).join('') +
        '</select>' +
        '<select class="form-control" id="asg-of-' + idx + '">' +
        state.oficios.map(function (of) { return '<option value="' + esc(of) + '"' + (l.oficio === of ? ' selected' : '') + '>' + esc(of) + '</option>'; }).join('') +
        '</select></div>' +
        '<button type="button" class="btn btn-green btn-sm mt-8" data-save-asg="' + idx + '">Guardar asignación</button>' +
        '</div>';
    });
    openModal('Líneas pendientes de asignar', html, function (body) {
      body.querySelectorAll('[data-save-asg]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.getAttribute('data-save-asg'));
          const l = lines[idx];
          try {
            Core.updateCompraLineAssignment(
              state,
              user,
              l.compraId,
              l.lineId,
              body.querySelector('#asg-obra-' + idx).value,
              body.querySelector('#asg-of-' + idx).value
            );
            saveState();
            closeModal();
            toast('Línea asignada correctamente.', 'success');
            render();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });
  }

  // ---- TAB 5: GESTIÓN (ADMIN) + HISTORIAL ----

  function renderGestion(container, user) {
    let html = '';

    if (user.permissions.canAdmin) {
      html += '<div class="section-header"><h1 class="section-title">Gestión de obras, oficios y usuarios</h1></div>';

      // Obras
      html += '<div class="card"><div class="card-header"><h3 class="card-title">Obras (' + state.obras.length + ')</h3>' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-add-obra">+ Nueva obra</button></div>';
      state.obras.forEach(function (o) {
        html += '<div class="material-line"><strong>' + esc(o.nombre) + '</strong><div class="card-meta">' + esc(o.direccion) + ' · Oficios: ' + esc(o.oficios.join(', ')) + '</div></div>';
      });
      html += '</div>';

      // Oficios
      html += '<div class="card"><div class="card-header"><h3 class="card-title">Oficios disponibles</h3></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' +
        state.oficios.map(function (of) { return '<span class="badge badge-slate">' + esc(of) + '</span>'; }).join('') +
        '</div><div style="display:flex;gap:8px"><input type="text" class="form-control" id="new-oficio-input" placeholder="Añadir oficio (ej. Carpintería)">' +
        '<button type="button" class="btn btn-amber" id="btn-add-oficio">Añadir</button></div></div>';

      // Users & permissions
      html += '<div class="card"><div class="card-header"><h3 class="card-title">Usuarios y permisos</h3></div>';
      state.users.forEach(function (u) {
        const pList = [];
        if (u.permissions.canAdmin) pList.push('Admin');
        if (u.permissions.canBuy) pList.push('Compras');
        if (u.permissions.canReceive) pList.push('Recepción');
        html += '<div class="material-line"><div class="material-line-top"><div><strong>' + esc(u.name) + '</strong>' +
          '<div class="card-meta">' + esc(u.roleLabel) + ' · Permisos: ' + esc(pList.join(', ')) + '</div>' +
          '<div class="card-meta">Obras: ' + esc(u.obraIds.map(getObraName).join(', ')) + '</div></div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-edit-user="' + esc(u.id) + '">Editar</button></div></div>';
      });
      html += '</div>';
    }

    // Audit History
    const hist = Core.getVisibleHistorial(state, user);
    html += '<div class="section-header mt-12"><h2 class="section-title" style="font-size:16px">Historial de actividad (' + hist.length + ')</h2></div>';
    html += '<div class="card">';
    if (hist.length === 0) {
      html += '<div class="muted">No hay movimientos en tus obras.</div>';
    } else {
      hist.slice(0, 30).forEach(function (h) {
        html += '<div class="history-item"><div><strong>' + esc(h.accion) + '</strong> · ' + esc(h.userName) +
          ' <span class="muted">(' + fmtDateTime(h.timestamp) + ')</span></div>' +
          '<div class="muted">' + esc(h.detalle) + '</div></div>';
      });
    }
    html += '</div>';

    container.innerHTML = html;

    const btnOficio = document.getElementById('btn-add-oficio');
    if (btnOficio) {
      btnOficio.addEventListener('click', function () {
        const val = document.getElementById('new-oficio-input').value;
        try {
          Core.addOficio(state, user, val);
          saveState();
          toast('Oficio añadido.', 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    const btnObra = document.getElementById('btn-add-obra');
    if (btnObra) {
      btnObra.addEventListener('click', function () {
        let mHtml = '<form id="form-new-obra">' +
          '<div class="form-group"><label class="form-label">Nombre de la obra</label><input type="text" class="form-control" id="no-nombre" required placeholder="Ej. Reforma Chamberí 15"></div>' +
          '<div class="form-group"><label class="form-label">Dirección</label><input type="text" class="form-control" id="no-dir" placeholder="Calle, número, ciudad"></div>' +
          '<button type="submit" class="btn btn-primary btn-block btn-lg">Crear obra</button></form>';
        openModal('Nueva obra', mHtml, function (body) {
          body.querySelector('#form-new-obra').addEventListener('submit', function (ev) {
            ev.preventDefault();
            try {
              Core.addObra(state, user, {
                nombre: body.querySelector('#no-nombre').value,
                direccion: body.querySelector('#no-dir').value
              });
              saveState();
              closeModal();
              toast('Obra creada correctamente.', 'success');
              render();
            } catch (err) {
              toast(err.message, 'error');
            }
          });
        });
      });
    }

    container.querySelectorAll('[data-edit-user]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = state.users.find(function (u) { return u.id === btn.getAttribute('data-edit-user'); });
        if (!target) return;
        let mHtml = '<form id="form-edit-user">' +
          '<div class="form-group"><label class="form-label">Permisos de ' + esc(target.name) + '</label><div class="checkbox-grid">' +
          '<label class="check-pill"><input type="checkbox" id="eu-buy"' + (target.permissions.canBuy ? ' checked' : '') + '> Compras</label>' +
          '<label class="check-pill"><input type="checkbox" id="eu-rec"' + (target.permissions.canReceive ? ' checked' : '') + '> Recepción en obra</label>' +
          '<label class="check-pill"><input type="checkbox" id="eu-adm"' + (target.permissions.canAdmin ? ' checked' : '') + '> Administrador</label>' +
          '</div></div>' +
          '<div class="form-group"><label class="form-label">Obras asignadas</label><div class="checkbox-grid">' +
          state.obras.map(function (o) {
            const chk = target.obraIds.indexOf(o.id) !== -1 ? ' checked' : '';
            return '<label class="check-pill"><input type="checkbox" name="eu-obra" value="' + esc(o.id) + '"' + chk + '> ' + esc(o.nombre) + '</label>';
          }).join('') + '</div></div>' +
          '<button type="submit" class="btn btn-green btn-block btn-lg">Guardar cambios</button></form>';

        openModal('Editar usuario', mHtml, function (body) {
          body.querySelector('#form-edit-user').addEventListener('submit', function (ev) {
            ev.preventDefault();
            const obraIds = Array.from(body.querySelectorAll('input[name="eu-obra"]:checked')).map(function (c) { return c.value; });
            try {
              Core.updateUserAssignments(state, user, target.id, {
                obraIds: obraIds,
                permissions: {
                  canBuy: body.querySelector('#eu-buy').checked,
                  canReceive: body.querySelector('#eu-rec').checked,
                  canAdmin: body.querySelector('#eu-adm').checked
                }
              });
              saveState();
              closeModal();
              toast('Permisos y obras actualizados.', 'success');
              render();
            } catch (err) {
              toast(err.message, 'error');
            }
          });
        });
      });
    });
  }

  // ---- NOTIFICATIONS & DEMO GUIDE MODALS ----

  function openNotificationsModal() {
    const user = currentUser();
    const list = state.notificaciones.filter(function (n) {
      return (user.permissions.canBuy || user.permissions.canAdmin) && Core.canAccessObra(user, n.obraId);
    });
    list.forEach(function (n) { n.leida = true; });
    saveState();
    renderHeader();

    let html = '';
    if (list.length === 0) {
      html = '<div class="empty-state">No tienes avisos nuevos para tu perfil.</div>';
    } else {
      list.forEach(function (n) {
        html += '<div class="history-item"><div>' + esc(n.mensaje) + '</div><div class="muted small">' + fmtDateTime(n.fecha) + '</div></div>';
      });
    }
    openModal('Avisos de compras', html);
  }

  function openGuideModal() {
    const html = '<p class="muted" style="margin-top:0">Usa el selector superior de <strong>Cuenta activa</strong> para probar los 4 perfiles sin contraseñas:</p>' +
      '<div class="ocr-line-card"><strong>1. Recepción parcial (18 de 20 sacos)</strong><div class="card-meta">Con <em>Miguel Ángel</em> o <em>David</em>, ve a <strong>Recibir</strong> → «Leroy Merlin Pro» → pulsa <strong>Falta material</strong> → pon <strong>18</strong>. Verás <strong>2 pendientes de recibir</strong> (no de comprar). Luego confirma los 2 restantes y se cerrará solo.</div></div>' +
      '<div class="ocr-line-card"><strong>2. «Faltan 10 enchufes»</strong><div class="card-meta">Con <em>Lucía (Electricista)</em>, pulsa <strong>Comunicar falta</strong> → «Enchufes Schuko» (10 uds). Cambia a <em>David (Compras + Obra)</em> → <strong>Pendientes</strong> → <strong>Marcar como comprado</strong>. Seguirá abierto en «Pendiente de recibir» hasta confirmar llegada.</div></div>' +
      '<div class="ocr-line-card"><strong>3. Factura mixta + vincular albarán sin duplicar</strong><div class="card-meta">Con <em>David</em> o <em>Carlos</em>, ve a <strong>Compras</strong> → <strong>Subir factura o albarán</strong> y prueba las plantillas OCR (Factura mixta Cemento+Cable, Factura para vincular al albarán de 20 sacos, o Factura duplicada).</div></div>' +
      '<div class="ocr-line-card"><strong>4. Panel del jefe y aislamiento por obra</strong><div class="card-meta">Con <em>Carlos Ruiz (Jefe)</em> revisa <strong>Panel Jefe</strong> (gasto con/sin IVA por obra y oficio). Cambia a <em>Miguel Ángel</em> y comprueba que NO ve nada de <em>Chalet Pozuelo</em> ni <em>Nave Getafe</em>.</div></div>';
    openModal('Guía rápida de prueba', html);
  }

  // ---- DESKTOP ANIMATED AI SIDE PANELS ----

  function getAiVisualMode(user) {
    if (user.permissions.canAdmin || ui.activeTab === 'jefe') return 'jefe';
    if (user.permissions.canBuy && (!user.permissions.canReceive || ui.activeTab === 'compras')) return 'compras';
    return 'trabajador';
  }

  function renderAiSidePanels(user) {
    const left = document.getElementById('ai-side-left');
    const right = document.getElementById('ai-side-right');
    if (!left || !right) return;

    const mode = getAiVisualMode(user);
    document.body.setAttribute('data-ai-mode', mode);

    const visibleObras = Core.getVisibleObras(state, user);
    const visibleCompras = (state.compras || []).filter(function (c) {
      return (c.lines || []).some(function (l) { return Core.canAccessObra(user, l.obraId); });
    });
    const visiblePends = (state.pendientes || []).filter(function (p) {
      return p.estado !== 'cerrado' && Core.canAccessObra(user, p.obraId);
    });

    if (mode === 'jefe' && user.permissions.canAdmin) {
      const m = Core.getDashboardMetrics(state, user, {});
      const facturas = (state.documentos || []).filter(function (d) { return d.tipo === 'factura'; });
      const conFoto = facturas.filter(function (d) { return (d.fotos && d.fotos.length) || d.fileDataUrl; }).length;
      const difs = (m.discrepancies || []).length;

      left.innerHTML =
        '<div class="ai-panel">' +
          '<span class="ai-badge ai-badge-gold"><span class="ai-live-dot"></span>MODO JEFE · IA EJECUTIVA</span>' +
          '<div class="ai-stage ai-stage-boss">' +
            '<svg class="ai-svg" viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg">' +
              '<defs>' +
                '<radialGradient id="bossAura" cx="50%" cy="50%" r="50%">' +
                  '<stop offset="0%" stop-color="#fbbf24" stop-opacity="0.45"/>' +
                  '<stop offset="55%" stop-color="#38bdf8" stop-opacity="0.18"/>' +
                  '<stop offset="100%" stop-color="#060a14" stop-opacity="0"/>' +
                '</radialGradient>' +
                '<linearGradient id="goldCyan" x1="0%" y1="0%" x2="100%" y2="100%">' +
                  '<stop offset="0%" stop-color="#fde047"/>' +
                  '<stop offset="50%" stop-color="#fbbf24"/>' +
                  '<stop offset="100%" stop-color="#38bdf8"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<circle class="ai-aura-pulse" cx="110" cy="102" r="88" fill="url(#bossAura)"/>' +
              '<!-- Holographic Crown Chevron -->' +
              '<path d="M84 22 L96 10 L110 20 L124 10 L136 22 L129 28 L91 28 Z" fill="none" stroke="url(#goldCyan)" stroke-width="2" stroke-linejoin="round"/>' +
              '<!-- Outer Orbital HUD Ring -->' +
              '<g class="ai-ring-cw">' +
                '<circle cx="110" cy="102" r="76" fill="none" stroke="rgba(251,191,36,0.45)" stroke-width="1.8" stroke-dasharray="18 8 4 8"/>' +
                '<circle cx="110" cy="26" r="3.5" fill="#fde047"/>' +
                '<circle cx="110" cy="178" r="3.5" fill="#38bdf8"/>' +
              '</g>' +
              '<!-- Middle Counter-Rotating Ring -->' +
              '<g class="ai-ring-ccw">' +
                '<circle cx="110" cy="102" r="61" fill="none" stroke="rgba(56,189,248,0.55)" stroke-width="1.5" stroke-dasharray="28 10 6 10"/>' +
                '<path d="M110 41 A61 61 0 0 1 164 74" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>' +
                '<path d="M110 163 A61 61 0 0 1 56 130" fill="none" stroke="#a855f7" stroke-width="2.6" stroke-linecap="round"/>' +
              '</g>' +
              '<!-- Inner Fast Ring -->' +
              '<g class="ai-ring-fast">' +
                '<circle cx="110" cy="102" r="46" fill="none" stroke="rgba(253,224,71,0.45)" stroke-width="1.2" stroke-dasharray="6 6"/>' +
              '</g>' +
              '<!-- Executive All-Seeing AI Eye -->' +
              '<g class="ai-eye-lid">' +
                '<path d="M56 102 Q110 64 164 102 Q110 140 56 102 Z" fill="rgba(2,6,23,0.9)" stroke="url(#goldCyan)" stroke-width="2.6"/>' +
                '<g class="ai-pupil ai-pupil-idle" data-ai-pupil="1">' +
                  '<circle cx="110" cy="102" r="22" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="2"/>' +
                  '<circle cx="110" cy="102" r="13" fill="rgba(56,189,248,0.32)" stroke="#38bdf8" stroke-width="1.8"/>' +
                  '<circle cx="110" cy="102" r="6.5" fill="#fde047"/>' +
                  '<circle cx="115" cy="97" r="2.6" fill="#ffffff"/>' +
                '</g>' +
              '</g>' +
            '</svg>' +
          '</div>' +
          '<div class="ai-title">Núcleo IA · Control Total</div>' +
          '<div class="ai-sub">Supervisión ejecutiva de facturas, fotos en obra y márgenes en tiempo real.</div>' +
          '<div class="ai-boss-kpi">' +
            '<div class="ai-metric-lbl">GASTO TOTAL AUDITADO (CON IVA)</div>' +
            '<div class="ai-boss-kpi-val">' + esc(eur(m.totalConIva)) + '</div>' +
          '</div>' +
          '<div class="ai-status-line"><span>◆</span><span>IA auditando ' + visibleObras.length + ' obras activas</span></div>' +
        '</div>';

      right.innerHTML =
        '<div class="ai-panel ai-panel-delay">' +
          '<span class="ai-badge ai-badge-gold"><span class="ai-live-dot"></span>AUDITORÍA NEURAL 24/7</span>' +
          '<div class="ai-stage">' +
            '<svg class="ai-svg" viewBox="0 0 220 156" xmlns="http://www.w3.org/2000/svg">' +
              '<defs>' +
                '<linearGradient id="synapse" x1="0%" y1="0%" x2="100%" y2="0%">' +
                  '<stop offset="0%" stop-color="#fbbf24"/>' +
                  '<stop offset="50%" stop-color="#38bdf8"/>' +
                  '<stop offset="100%" stop-color="#a855f7"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<!-- Neural Constellation -->' +
              '<g stroke="url(#synapse)" stroke-width="1.4" opacity="0.65">' +
                '<line x1="34" y1="36" x2="108" y2="28"/>' +
                '<line x1="34" y1="36" x2="108" y2="78"/>' +
                '<line x1="34" y1="116" x2="108" y2="78"/>' +
                '<line x1="34" y1="116" x2="108" y2="128"/>' +
                '<line x1="108" y1="28" x2="184" y2="52"/>' +
                '<line x1="108" y1="78" x2="184" y2="52"/>' +
                '<line x1="108" y1="78" x2="184" y2="108"/>' +
                '<line x1="108" y1="128" x2="184" y2="108"/>' +
                '<line x1="108" y1="28" x2="108" y2="128"/>' +
              '</g>' +
              '<circle class="ai-node-pulse" cx="34" cy="36" r="5" fill="#fde047"/>' +
              '<circle class="ai-node-pulse-2" cx="34" cy="116" r="5" fill="#38bdf8"/>' +
              '<circle class="ai-node-pulse-3" cx="108" cy="28" r="5" fill="#fbbf24"/>' +
              '<circle class="ai-node-pulse" cx="108" cy="78" r="7" fill="#38bdf8"/>' +
              '<circle class="ai-node-pulse-2" cx="108" cy="128" r="5" fill="#a855f7"/>' +
              '<circle class="ai-node-pulse-3" cx="184" cy="52" r="5.5" fill="#fde047"/>' +
              '<circle class="ai-node-pulse" cx="184" cy="108" r="5.5" fill="#10b981"/>' +
              '<!-- Shield Center Accent -->' +
              '<path d="M108 58 L124 65 L124 81 C124 91 117 98 108 102 C99 98 92 91 92 81 L92 65 Z" fill="rgba(2,6,23,0.75)" stroke="#fde047" stroke-width="1.8"/>' +
              '<path d="M102 80 L106 84 L115 74" fill="none" stroke="#6ee7b7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>' +
          '</div>' +
          '<div class="ai-title">Cruce Factura ↔ Material</div>' +
          '<div class="ai-metrics">' +
            '<div class="ai-metric"><div class="ai-metric-val">' + conFoto + '/' + facturas.length + '</div><div class="ai-metric-lbl">Facturas c/ foto</div></div>' +
            '<div class="ai-metric"><div class="ai-metric-val" style="color:' + (difs > 0 ? '#fbbf24' : '#6ee7b7') + '">' + difs + '</div><div class="ai-metric-lbl">Diferencias</div></div>' +
          '</div>' +
          '<div class="ai-eq"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' +
        '</div>';
      return;
    }

    if (mode === 'compras') {
      const pendComprar = visiblePends.filter(function (p) { return p.tipo === 'pendiente_comprar' && !p.compraEnCurso; }).length;
      const enCurso = visiblePends.filter(function (p) { return p.tipo === 'pendiente_comprar' && p.compraEnCurso; }).length;
      const totalDocs = (state.documentos || []).length;

      left.innerHTML =
        '<div class="ai-panel">' +
          '<span class="ai-badge ai-badge-amber"><span class="ai-live-dot"></span>IA COMPRAS · MIRANDO</span>' +
          '<div class="ai-stage">' +
            '<svg class="ai-svg" viewBox="0 0 210 164" xmlns="http://www.w3.org/2000/svg">' +
              '<defs>' +
                '<radialGradient id="buyGlow" cx="50%" cy="50%" r="50%">' +
                  '<stop offset="0%" stop-color="#f59e0b" stop-opacity="0.34"/>' +
                  '<stop offset="100%" stop-color="#060a14" stop-opacity="0"/>' +
                '</radialGradient>' +
              '</defs>' +
              '<circle class="ai-aura-pulse" cx="105" cy="82" r="74" fill="url(#buyGlow)"/>' +
              '<!-- Rotating OCR Lens Rings -->' +
              '<g class="ai-ring-cw">' +
                '<circle cx="105" cy="82" r="64" fill="none" stroke="rgba(245,158,11,0.45)" stroke-width="1.6" stroke-dasharray="14 8"/>' +
              '</g>' +
              '<g class="ai-ring-ccw">' +
                '<circle cx="105" cy="82" r="50" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="1.4" stroke-dasharray="22 12"/>' +
              '</g>' +
              '<!-- AI Optical Visor with Tracking Eye -->' +
              '<g class="ai-eye-lid">' +
                '<rect x="44" y="54" width="122" height="56" rx="28" fill="rgba(2,6,23,0.9)" stroke="#f59e0b" stroke-width="2.4"/>' +
                '<g class="ai-pupil ai-pupil-idle" data-ai-pupil="1">' +
                  '<circle cx="84" cy="82" r="14" fill="rgba(245,158,11,0.22)" stroke="#fcd34d" stroke-width="2"/>' +
                  '<circle cx="84" cy="82" r="6" fill="#38bdf8"/>' +
                  '<circle cx="87" cy="79" r="2" fill="#fff"/>' +
                  '<circle cx="126" cy="82" r="14" fill="rgba(245,158,11,0.22)" stroke="#fcd34d" stroke-width="2"/>' +
                  '<circle cx="126" cy="82" r="6" fill="#38bdf8"/>' +
                  '<circle cx="129" cy="79" r="2" fill="#fff"/>' +
                '</g>' +
              '</g>' +
            '</svg>' +
          '</div>' +
          '<div class="ai-title">IA Vigilando Pedidos</div>' +
          '<div class="ai-sub">Cruza cada factura con los pedidos del personal y detecta faltantes al instante.</div>' +
          '<div class="ai-status-line"><span>◉</span><span>OCR listo · Comparación activa</span></div>' +
        '</div>';

      right.innerHTML =
        '<div class="ai-panel ai-panel-delay">' +
          '<span class="ai-badge ai-badge-amber"><span class="ai-live-dot"></span>ESCÁNER OCR FACTURAS</span>' +
          '<div class="ai-stage">' +
            '<svg class="ai-svg" viewBox="0 0 200 148" xmlns="http://www.w3.org/2000/svg">' +
              '<rect x="46" y="14" width="108" height="120" rx="10" fill="rgba(15,23,42,0.85)" stroke="rgba(245,158,11,0.55)" stroke-width="1.8"/>' +
              '<rect x="60" y="28" width="54" height="7" rx="3" fill="#fcd34d" opacity="0.85"/>' +
              '<rect x="60" y="46" width="80" height="5" rx="2.5" fill="rgba(148,163,184,0.45)"/>' +
              '<rect x="60" y="60" width="68" height="5" rx="2.5" fill="rgba(148,163,184,0.45)"/>' +
              '<rect x="60" y="74" width="76" height="5" rx="2.5" fill="rgba(148,163,184,0.45)"/>' +
              '<rect x="60" y="88" width="58" height="5" rx="2.5" fill="rgba(148,163,184,0.45)"/>' +
              '<rect x="60" y="108" width="80" height="12" rx="4" fill="rgba(56,189,248,0.22)" stroke="rgba(56,189,248,0.6)" stroke-width="1"/>' +
              '<!-- Animated Laser Scan Beam -->' +
              '<g class="ai-scan-beam">' +
                '<line x1="34" y1="26" x2="166" y2="26" stroke="#38bdf8" stroke-width="2.5"/>' +
                '<rect x="38" y="26" width="124" height="14" fill="rgba(56,189,248,0.16)"/>' +
              '</g>' +
            '</svg>' +
          '</div>' +
          '<div class="ai-metrics">' +
            '<div class="ai-metric"><div class="ai-metric-val" style="color:#fcd34d">' + pendComprar + '</div><div class="ai-metric-lbl">Por comprar</div></div>' +
            '<div class="ai-metric"><div class="ai-metric-val" style="color:#38bdf8">' + enCurso + '</div><div class="ai-metric-lbl">En curso</div></div>' +
          '</div>' +
          '<div class="ai-status-line"><span>▤</span><span>' + totalDocs + ' documentos archivados</span></div>' +
          '<div class="ai-eq"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' +
        '</div>';
      return;
    }

    // Default: Trabajador mode
    const entregasPend = visibleCompras.filter(function (c) { return c.estado !== 'recibido_completo'; }).length;
    const entregasOk = visibleCompras.filter(function (c) { return c.estado === 'recibido_completo'; }).length;

    left.innerHTML =
      '<div class="ai-panel">' +
        '<span class="ai-badge"><span class="ai-live-dot"></span>IA OBRA · MIRANDO</span>' +
        '<div class="ai-stage">' +
          '<svg class="ai-svg" viewBox="0 0 210 164" xmlns="http://www.w3.org/2000/svg">' +
            '<defs>' +
              '<radialGradient id="workGlow" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/>' +
                '<stop offset="100%" stop-color="#060a14" stop-opacity="0"/>' +
              '</radialGradient>' +
            '</defs>' +
            '<circle class="ai-aura-pulse" cx="105" cy="82" r="74" fill="url(#workGlow)"/>' +
            '<!-- Radar Ring -->' +
            '<g class="ai-ring-cw">' +
              '<circle cx="105" cy="82" r="64" fill="none" stroke="rgba(56,189,248,0.4)" stroke-width="1.6" stroke-dasharray="12 8"/>' +
            '</g>' +
            '<!-- Friendly Futuristic AI Robot Visor Watching -->' +
            '<rect x="38" y="42" width="134" height="80" rx="28" fill="rgba(15,23,42,0.9)" stroke="#38bdf8" stroke-width="2.2"/>' +
            '<rect x="50" y="54" width="110" height="56" rx="20" fill="#020617" stroke="rgba(56,189,248,0.35)" stroke-width="1.2"/>' +
            '<g class="ai-eye-lid">' +
              '<g class="ai-pupil ai-pupil-idle" data-ai-pupil="1">' +
                '<circle cx="84" cy="82" r="13" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="2.2"/>' +
                '<circle cx="84" cy="82" r="5.5" fill="#7dd3fc"/>' +
                '<circle cx="87" cy="79" r="2" fill="#ffffff"/>' +
                '<circle cx="126" cy="82" r="13" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="2.2"/>' +
                '<circle cx="126" cy="82" r="5.5" fill="#7dd3fc"/>' +
                '<circle cx="129" cy="79" r="2" fill="#ffffff"/>' +
              '</g>' +
            '</g>' +
            '<!-- Antenna -->' +
            '<line x1="105" y1="42" x2="105" y2="24" stroke="#38bdf8" stroke-width="2"/>' +
            '<circle class="ai-node-pulse" cx="105" cy="20" r="4.5" fill="#6ee7b7"/>' +
          '</svg>' +
        '</div>' +
        '<div class="ai-title">Asistente IA de Obra</div>' +
        '<div class="ai-sub">Vigilando entregas, fotos de materiales y avisos rápidos a Compras.</div>' +
        '<div class="ai-status-line"><span>●</span><span>Cámara y recepción en directo</span></div>' +
      '</div>';

    right.innerHTML =
      '<div class="ai-panel ai-panel-delay">' +
        '<span class="ai-badge"><span class="ai-live-dot"></span>RADAR DE ENTREGAS</span>' +
        '<div class="ai-stage">' +
          '<svg class="ai-svg" viewBox="0 0 200 148" xmlns="http://www.w3.org/2000/svg">' +
            '<!-- Holographic Material Crate -->' +
            '<polygon points="100,20 156,48 100,76 44,48" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.8"/>' +
            '<polygon points="44,48 100,76 100,126 44,98" fill="rgba(15,23,42,0.75)" stroke="rgba(56,189,248,0.55)" stroke-width="1.6"/>' +
            '<polygon points="156,48 100,76 100,126 156,98" fill="rgba(30,41,59,0.72)" stroke="rgba(56,189,248,0.55)" stroke-width="1.6"/>' +
            '<!-- Laser Scanner -->' +
            '<g class="ai-scan-beam">' +
              '<line x1="32" y1="30" x2="168" y2="30" stroke="#10b981" stroke-width="2.5"/>' +
              '<rect x="36" y="30" width="128" height="12" fill="rgba(16,185,129,0.16)"/>' +
            '</g>' +
          '</svg>' +
        '</div>' +
        '<div class="ai-metrics">' +
          '<div class="ai-metric"><div class="ai-metric-val" style="color:#38bdf8">' + entregasPend + '</div><div class="ai-metric-lbl">Por recibir</div></div>' +
          '<div class="ai-metric"><div class="ai-metric-val" style="color:#6ee7b7">' + entregasOk + '</div><div class="ai-metric-lbl">Completadas</div></div>' +
        '</div>' +
        '<div class="ai-eq"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' +
      '</div>';
  }

  // Smooth cursor eye-tracking for the AI eyes on desktop
  (function initAiEyeTracking() {
    var idleTimer = null;
    window.addEventListener('mousemove', function (ev) {
      if (window.innerWidth < 1020) return;
      var pupils = document.querySelectorAll('[data-ai-pupil]');
      if (!pupils.length) return;
      var nx = (ev.clientX / window.innerWidth) * 2 - 1;
      var ny = (ev.clientY / window.innerHeight) * 2 - 1;
      var dx = Math.max(-7, Math.min(7, nx * 8));
      var dy = Math.max(-5, Math.min(5, ny * 6));
      pupils.forEach(function (el) {
        el.classList.remove('ai-pupil-idle');
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
      });
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        document.querySelectorAll('[data-ai-pupil]').forEach(function (el) {
          el.style.transform = '';
          el.classList.add('ai-pupil-idle');
        });
      }, 2600);
    }, { passive: true });
  })();

  // ---- MAIN RENDER ----

  function render() {
    const user = currentUser();
    renderHeader();
    renderNav();
    try { renderAiSidePanels(user); } catch (e) { /* keep main UI safe */ }

    const main = document.getElementById('main-content');
    if (ui.activeTab === 'recibir') renderRecibir(main, user);
    else if (ui.activeTab === 'pendientes') renderPendientes(main, user);
    else if (ui.activeTab === 'compras') renderCompras(main, user);
    else if (ui.activeTab === 'jefe') renderPanelJefe(main, user);
    else renderGestion(main, user);
  }

  // ---- WIRE GLOBAL EVENTS ----

  document.querySelectorAll('[data-pick-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyAppMode(btn.getAttribute('data-pick-mode'), false);
    });
  });

  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyAppMode(btn.getAttribute('data-mode'), false);
    });
  });

  const brandGateBtn = document.getElementById('brand-open-gate');
  if (brandGateBtn) {
    brandGateBtn.addEventListener('click', function () {
      const gate = document.getElementById('role-gate');
      if (gate) gate.classList.remove('hidden');
    });
  }

  document.getElementById('user-switcher').addEventListener('change', function (e) {
    state.currentUserId = e.target.value;
    saveState();
    ui.obraFilter = 'all';
    const u = currentUser();
    if (u.permissions.canAdmin) ui.activeTab = 'jefe';
    else if (u.permissions.canBuy && !u.permissions.canReceive) ui.activeTab = 'compras';
    else ui.activeTab = 'recibir';
    render();
    toast('Cambiado a ' + u.name);
  });

  document.getElementById('btn-reset-demo').addEventListener('click', function () {
    state = Seed.createInitialState();
    saveState();
    ui.obraFilter = 'all';
    ui.pendFilter = 'pendiente_comprar';
    ui.bossObraFilter = '';
    ui.bossDateFrom = '';
    ui.bossDateTo = '';
    render();
    toast('Datos de prueba reiniciados.', 'success');
  });

  document.getElementById('btn-notifs').addEventListener('click', openNotificationsModal);
  document.getElementById('btn-guide').addEventListener('click', openGuideModal);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', function (e) {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  (function initEntry() {
    var params = new URLSearchParams(window.location.search || '');
    var modo = (params.get('modo') || '').toLowerCase();
    if (modo === 'trabajador' || modo === 'compras' || modo === 'jefe' || modo === 'mixto') {
      applyAppMode(modo, true);
    } else {
      render();
      var gate = document.getElementById('role-gate');
      if (gate) gate.classList.remove('hidden');
    }
  })();
})();
