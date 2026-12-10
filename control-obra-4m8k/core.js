(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ObraCore = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function uid(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function norm(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function getUser(state, userId) {
    const id = userId || state.currentUserId;
    return state.users.find(function (u) { return u.id === id; }) || null;
  }

  // ---- PERMISSIONS (enforced in core logic; maps directly to RLS / server checks) ----

  function canAccessObra(user, obraId) {
    if (!user) return false;
    if (user.permissions && user.permissions.canAdmin) return true;
    if (!obraId) return Boolean(user.permissions && (user.permissions.canBuy || user.permissions.canAdmin));
    return Array.isArray(user.obraIds) && user.obraIds.indexOf(obraId) !== -1;
  }

  function assertObraAccess(user, obraId) {
    if (!canAccessObra(user, obraId)) {
      const err = new Error('Acceso denegado a esta obra');
      err.code = 'FORBIDDEN_OBRA';
      throw err;
    }
  }

  function assertPermission(user, permKey, message) {
    if (!user || !user.permissions || (!user.permissions[permKey] && !user.permissions.canAdmin)) {
      const err = new Error(message || 'No tienes permiso para realizar esta acción');
      err.code = 'FORBIDDEN_ROLE';
      throw err;
    }
  }

  function getVisibleObras(state, user) {
    if (!user) return [];
    if (user.permissions.canAdmin) return state.obras.slice();
    return state.obras.filter(function (o) { return canAccessObra(user, o.id); });
  }

  function getVisibleCompras(state, user) {
    if (!user) return [];
    if (user.permissions.canAdmin) return state.compras.slice();
    return state.compras.filter(function (c) {
      return c.lines.some(function (l) {
        if (!l.obraId) return Boolean(user.permissions.canBuy);
        return canAccessObra(user, l.obraId);
      });
    }).map(function (c) {
      // Filter out lines belonging to obras the user cannot access
      return Object.assign({}, c, {
        lines: c.lines.filter(function (l) {
          if (!l.obraId) return Boolean(user.permissions.canBuy);
          return canAccessObra(user, l.obraId);
        })
      });
    });
  }

  function getVisibleDocumentos(state, user) {
    if (!user) return [];
    if (user.permissions.canAdmin) return state.documentos.slice();
    return state.documentos.filter(function (d) {
      if (!d.obraIds || d.obraIds.length === 0) return Boolean(user.permissions.canBuy);
      return d.obraIds.some(function (oid) { return canAccessObra(user, oid); });
    });
  }

  function getDocumentById(state, user, docId) {
    const doc = state.documentos.find(function (d) { return d.id === docId; });
    if (!doc) return null;
    if (user.permissions.canAdmin) return doc;
    const allowed = (!doc.obraIds || doc.obraIds.length === 0)
      ? Boolean(user.permissions.canBuy)
      : doc.obraIds.some(function (oid) { return canAccessObra(user, oid); });
    if (!allowed) {
      const err = new Error('Acceso denegado al documento');
      err.code = 'FORBIDDEN_DOC';
      throw err;
    }
    return doc;
  }

  function getVisiblePendientes(state, user) {
    if (!user) return [];
    if (user.permissions.canAdmin) return state.pendientes.slice();
    return state.pendientes.filter(function (p) { return canAccessObra(user, p.obraId); });
  }

  function getVisibleHistorial(state, user) {
    if (!user) return [];
    if (user.permissions.canAdmin) return state.historial.slice();
    return state.historial.filter(function (h) {
      if (!h.obraId) return Boolean(user.permissions.canBuy);
      return canAccessObra(user, h.obraId);
    });
  }

  function addAudit(state, user, accion, entidadTipo, entidadId, obraId, detalle) {
    state.historial.unshift({
      id: uid('hist'),
      timestamp: nowIso(),
      userId: user ? user.id : 'system',
      userName: user ? user.name : 'Sistema',
      accion: accion,
      entidadTipo: entidadTipo,
      entidadId: entidadId,
      obraId: obraId || null,
      detalle: detalle
    });
  }

  // ---- TRADE SUGGESTER & OCR HEURISTICS ----

  const OFICIO_KEYWORDS = [
    {
      oficio: 'Electricidad',
      words: ['cable', 'enchufe', 'interruptor', 'cuadro', 'magnetotermico', 'diferencial', 'manguera', 'tubo corrugado', 'regleta', 'led', 'foco', 'halog', 'schuko', 'caja empotrar', 'electric']
    },
    {
      oficio: 'Fontanería',
      words: ['tubo', 'pvc', 'multicapa', 'codo', 'grifo', 'valvula', 'sifon', 'desague', 'llave de paso', 'cobre', 'laton', 'bajante', 'cisterna', 'inodoro', 'lavabo', 'fontan']
    },
    {
      oficio: 'Albañilería',
      words: ['cemento', 'mortero', 'yeso', 'ladrillo', 'azulejo', 'porcelanico', 'arena', 'grava', 'cola', 'solera', 'tabique', 'bloque', 'hormigon', 'saco', 'palet', 'rasilla']
    },
    {
      oficio: 'Climatización',
      words: ['split', 'aire acondicionado', 'conducto', 'rejilla', 'termostato', 'gas r32', 'climat', 'caldera', 'radiador', 'aerotermia']
    },
    {
      oficio: 'Pladur',
      words: ['pladur', 'placa yeso', 'montante', 'canal', 'perfil', 'pasta juntas', 'cinta juntas', 'lana roca']
    },
    {
      oficio: 'Pintura',
      words: ['pintura', 'rodillo', 'imprimacion', 'esmalte', 'masilla', 'plastica', 'brocha', 'aguarras']
    }
  ];

  function suggestOficio(description, availableOficios) {
    const text = norm(description);
    if (!text) return null;
    for (var i = 0; i < OFICIO_KEYWORDS.length; i++) {
      var rule = OFICIO_KEYWORDS[i];
      for (var j = 0; j < rule.words.length; j++) {
        if (text.indexOf(rule.words[j]) !== -1) {
          if (!availableOficios || availableOficios.indexOf(rule.oficio) !== -1) {
            return rule.oficio;
          }
        }
      }
    }
    return null;
  }

  function parseOcrFromFile(fileName, defaultObraId, availableOficios) {
    const name = String(fileName || 'documento.jpg');
    const lower = norm(name);
    const isFactura = lower.indexOf('fac') !== -1 || lower.indexOf('inv') !== -1;
    const tipo = isFactura ? 'factura' : 'albaran';
    const numMatch = name.match(/(\d{3,6})/);
    const numSuffix = numMatch ? numMatch[1] : String(Math.floor(1000 + Math.random() * 8999));

    var proveedor = '';
    if (lower.indexOf('leroy') !== -1) proveedor = 'Leroy Merlin Pro';
    else if (lower.indexOf('obramat') !== -1 || lower.indexOf('bricomart') !== -1) proveedor = 'Obramat Madrid Sur';
    else if (lower.indexOf('bigmat') !== -1) proveedor = 'BigMat Cámara';
    else if (lower.indexOf('saltoki') !== -1) proveedor = 'Saltoki Madrid';

    const lines = [];
    if (lower.indexOf('cemento') !== -1 || lower.indexOf('obra') !== -1) {
      lines.push({
        descripcion: 'Cemento Portland 25 kg',
        referencia: 'OCR-CEM-25',
        barcode: '',
        cantidad: 10,
        unidad: 'sacos',
        precioUnitario: isFactura ? 5.50 : null,
        obraId: defaultObraId || '',
        oficio: suggestOficio('Cemento Portland 25 kg', availableOficios) || '',
        pendienteRevision: !isFactura,
        ocrConfidence: 'media'
      });
    } else {
      lines.push({
        descripcion: '',
        referencia: '',
        barcode: '',
        cantidad: 1,
        unidad: 'uds',
        precioUnitario: null,
        obraId: defaultObraId || '',
        oficio: '',
        pendienteRevision: true,
        ocrConfidence: 'revisar'
      });
    }

    return {
      tipo: tipo,
      proveedor: proveedor,
      numero: (isFactura ? 'FAC-' : 'ALB-') + '2026-' + numSuffix,
      fecha: todayStr(),
      ivaRate: 21,
      fileName: name,
      pendienteRevisionCabecera: !proveedor,
      lines: lines
    };
  }

  function parseOcrText(rawText, fileName, defaultObraId, availableOficios) {
    const text = String(rawText || '');
    const lower = norm(text);
    const rawLines = text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);

    const isAlbaran = lower.indexOf('albaran') !== -1 && lower.indexOf('factura') === -1;
    const tipo = isAlbaran ? 'albaran' : 'factura';

    // Proveedor: known Spanish suppliers or first non-generic header line
    var proveedor = '';
    const knownSuppliers = [
      { key: 'leroy merlin', name: 'Leroy Merlin Pro' },
      { key: 'obramat', name: 'Obramat' },
      { key: 'bricomart', name: 'Obramat / Bricomart' },
      { key: 'bigmat', name: 'BigMat' },
      { key: 'saltoki', name: 'Saltoki' },
      { key: 'bauhaus', name: 'Bauhaus' },
      { key: 'suministros electricos', name: 'Suministros Eléctricos' },
      { key: 'ferreteria', name: 'Ferretería' }
    ];
    for (var s = 0; s < knownSuppliers.length; s++) {
      if (lower.indexOf(knownSuppliers[s].key) !== -1) {
        proveedor = knownSuppliers[s].name;
        break;
      }
    }
    if (!proveedor && rawLines.length > 0) {
      for (var h = 0; h < Math.min(4, rawLines.length); h++) {
        var cand = rawLines[h];
        if (cand.length >= 4 && !/^(factura|albar|fecha|cif|nif|tel|www|http)/i.test(norm(cand))) {
          proveedor = cand.slice(0, 60);
          break;
        }
      }
    }

    // Número de documento
    var numero = '';
    const numRegex = /(?:factura|albar[aá]n|n[º°o]\.?|num\.?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9\/-]{2,20})/i;
    const numM = text.match(numRegex);
    if (numM && numM[1]) {
      numero = numM[1].toUpperCase();
    }

    // Fecha (DD/MM/YYYY, DD-MM-YYYY o YYYY-MM-DD)
    var fecha = todayStr();
    const dmMatch = text.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})/);
    const ymdMatch = text.match(/(20\d{2})[\/.-](\d{1,2})[\/.-](\d{1,2})/);
    if (dmMatch) {
      fecha = dmMatch[3] + '-' + String(dmMatch[2]).padStart(2, '0') + '-' + String(dmMatch[1]).padStart(2, '0');
    } else if (ymdMatch) {
      fecha = ymdMatch[1] + '-' + String(ymdMatch[2]).padStart(2, '0') + '-' + String(ymdMatch[3]).padStart(2, '0');
    }

    // IVA
    var ivaRate = 21;
    const ivaMatch = text.match(/iva\s*(?:al\s*)?(21|10|4)\s*%/i);
    if (ivaMatch) ivaRate = Number(ivaMatch[1]);

    // Líneas de material (heurística sobre filas con cantidad y/o precio en euros)
    const parsedLines = [];
    const skipLineRe = /(total|subtotal|base imponible|iva\b|importe|nif|cif|direccion|telefono|forma de pago|cuenta|iban|pagina)/i;

    rawLines.forEach(function (ln) {
      if (ln.length < 5 || skipLineRe.test(norm(ln))) return;
      // Pattern 1: "20 sacos Cemento Portland 5,40" or "10 uds Cable 2,5mm 45.00 €"
      const m1 = ln.match(/^(\d+(?:[.,]\d+)?)\s*(sacos?|uds?|u\.?|ud\.?|rollos?|cajas?|m2|m|kg|litros?|l|barras?|palets?)?\s+(.+?)\s+(\d+(?:[.,]\d{1,2}))\s*€?$/i);
      if (m1) {
        const qty = Number(m1[1].replace(',', '.'));
        const unit = m1[2] ? m1[2].toLowerCase().replace(/\.$/, '') : 'uds';
        const desc = m1[3].replace(/\s+/g, ' ').trim();
        const price = Number(m1[4].replace(',', '.'));
        if (desc.length >= 3 && qty > 0) {
          parsedLines.push({
            descripcion: desc,
            referencia: '',
            barcode: '',
            cantidad: qty,
            unidad: unit,
            precioUnitario: isNaN(price) ? null : price,
            obraId: defaultObraId || '',
            oficio: suggestOficio(desc, availableOficios) || '',
            pendienteRevision: !suggestOficio(desc, availableOficios),
            ocrConfidence: 'media'
          });
          return;
        }
      }
      // Pattern 2: "Cemento Portland 25kg  15  5,40"
      const m2 = ln.match(/^([A-Za-zÁÉÍÓÚáéíóúÑñ].{3,60}?)\s{2,}(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d{1,2}))\s*€?$/);
      if (m2) {
        const desc2 = m2[1].trim();
        const qty2 = Number(m2[2].replace(',', '.'));
        const price2 = Number(m2[3].replace(',', '.'));
        parsedLines.push({
          descripcion: desc2,
          referencia: '',
          barcode: '',
          cantidad: qty2,
          unidad: 'uds',
          precioUnitario: isNaN(price2) ? null : price2,
          obraId: defaultObraId || '',
          oficio: suggestOficio(desc2, availableOficios) || '',
          pendienteRevision: !suggestOficio(desc2, availableOficios),
          ocrConfidence: 'media'
        });
      }
    });

    if (parsedLines.length === 0) {
      parsedLines.push({
        descripcion: '',
        referencia: '',
        barcode: '',
        cantidad: 1,
        unidad: 'uds',
        precioUnitario: null,
        obraId: defaultObraId || '',
        oficio: '',
        pendienteRevision: true,
        ocrConfidence: 'revisar'
      });
    }

    return {
      tipo: tipo,
      proveedor: proveedor,
      numero: numero,
      fecha: fecha,
      ivaRate: ivaRate,
      fileName: fileName || 'foto_factura.jpg',
      rawOcrText: text,
      pendienteRevisionCabecera: !proveedor || !numero,
      lines: parsedLines
    };
  }

  // ---- DUPLICATE INVOICE CHECK ----

  function checkDuplicateInvoice(state, proveedor, numero) {
    const p = norm(proveedor);
    const n = norm(numero);
    if (!p || !n) return null;
    return state.documentos.find(function (d) {
      return d.tipo === 'factura' && norm(d.proveedor) === p && norm(d.numero) === n;
    }) || null;
  }

  // ---- REGISTER / LINK DOCUMENT & PURCHASE ----

  function confirmDocumentPurchase(state, user, payload) {
    assertPermission(user, 'canBuy', 'Solo el encargado de compras o el administrador puede registrar facturas y albaranes');

    const tipo = payload.tipo === 'factura' ? 'factura' : 'albaran';
    const proveedor = String(payload.proveedor || '').trim();
    const numero = String(payload.numero || '').trim();
    const fecha = payload.fecha || todayStr();
    const ivaRate = payload.ivaRate != null ? Number(payload.ivaRate) : 21;
    const linesInput = Array.isArray(payload.lines) ? payload.lines : [];

    if (!proveedor) throw new Error('Indica el proveedor antes de confirmar');
    if (!numero) throw new Error('Indica el número de documento antes de confirmar');
    if (linesInput.length === 0) throw new Error('Añade al menos una línea de material');

    // Check obra permissions for every assigned line
    linesInput.forEach(function (l) {
      if (l.obraId) assertObraAccess(user, l.obraId);
    });

    if (tipo === 'factura' && !payload.allowDuplicate) {
      const dup = checkDuplicateInvoice(state, proveedor, numero);
      if (dup) {
        const err = new Error('Ya existe la factura ' + dup.numero + ' de ' + dup.proveedor);
        err.code = 'DUPLICATE_INVOICE';
        err.existingDoc = dup;
        throw err;
      }
    }

    var totalSinIva = 0;
    var hasAnyPrice = false;
    linesInput.forEach(function (l) {
      if (l.precioUnitario !== null && l.precioUnitario !== '' && !isNaN(Number(l.precioUnitario))) {
        hasAnyPrice = true;
        totalSinIva += Number(l.cantidad || 0) * Number(l.precioUnitario);
      }
    });
    totalSinIva = hasAnyPrice ? round2(totalSinIva) : null;
    const totalConIva = totalSinIva !== null ? round2(totalSinIva * (1 + ivaRate / 100)) : null;

    const obraIdsSet = {};
    linesInput.forEach(function (l) {
      if (l.obraId) obraIdsSet[l.obraId] = true;
    });
    const obraIds = Object.keys(obraIdsSet);

    const docId = uid('doc');
    var compra = null;

    // CASE A: Link to existing purchase (e.g. Factura arriving after Albarán, or Albarán for existing Factura)
    if (payload.linkedCompraId) {
      compra = state.compras.find(function (c) { return c.id === payload.linkedCompraId; });
      if (!compra) throw new Error('Compra vinculada no encontrada');

      if (tipo === 'factura') {
        compra.facturaDocId = docId;
        compra.ivaRate = ivaRate;
        // Update prices and cantidadFacturada on existing lines WITHOUT duplicating cantidadEsperada or cantidadRecibida
        linesInput.forEach(function (inLine) {
          var match = compra.lines.find(function (cl) {
            return (inLine.referencia && cl.referencia && norm(cl.referencia) === norm(inLine.referencia)) ||
              norm(cl.descripcion) === norm(inLine.descripcion);
          });
          if (match) {
            match.cantidadFacturada = Number(inLine.cantidad || match.cantidadEsperada);
            if (inLine.precioUnitario !== null && inLine.precioUnitario !== '') {
              match.precioUnitario = Number(inLine.precioUnitario);
            }
            if (inLine.obraId) match.obraId = inLine.obraId;
            if (inLine.oficio) match.oficio = inLine.oficio;
            match.pendienteRevision = Boolean(!match.obraId || !match.oficio || match.precioUnitario === null);
          } else {
            compra.lines.push({
              id: uid('line'),
              descripcion: String(inLine.descripcion || '').trim(),
              referencia: String(inLine.referencia || '').trim(),
              barcode: String(inLine.barcode || '').trim(),
              cantidadEsperada: Number(inLine.cantidad || 0),
              unidad: String(inLine.unidad || 'uds').trim(),
              precioUnitario: inLine.precioUnitario !== null && inLine.precioUnitario !== '' ? Number(inLine.precioUnitario) : null,
              obraId: inLine.obraId || null,
              oficio: inLine.oficio || null,
              cantidadRecibida: 0,
              cantidadFacturada: Number(inLine.cantidad || 0),
              pendienteRevision: Boolean(!inLine.obraId || !inLine.oficio),
              ocrConfidence: inLine.ocrConfidence || 'alta'
            });
          }
        });
      } else {
        compra.albaranDocId = docId;
      }

      const newDoc = {
        id: docId,
        tipo: tipo,
        numero: numero,
        proveedor: proveedor,
        fecha: fecha,
        compraId: compra.id,
        obraIds: obraIds.length ? obraIds : compra.lines.map(function (l) { return l.obraId; }).filter(Boolean),
        fileName: payload.fileName || (tipo + '_' + numero + '.pdf'),
        fileDataUrl: payload.fileDataUrl || (Array.isArray(payload.fotos) && payload.fotos[0]) || null,
        fotos: Array.isArray(payload.fotos) ? payload.fotos.slice() : (payload.fileDataUrl ? [payload.fileDataUrl] : []),
        ivaRate: ivaRate,
        totalSinIva: totalSinIva,
        totalConIva: totalConIva,
        confirmado: true,
        uploadedBy: user.id,
        uploadedAt: nowIso()
      };
      state.documentos.unshift(newDoc);

      addAudit(
        state,
        user,
        tipo === 'factura' ? 'Factura vinculada a albarán' : 'Albarán vinculado a factura',
        'documento',
        docId,
        newDoc.obraIds[0] || null,
        numero + ' (' + proveedor + ') vinculada a compra ' + compra.id + ' sin duplicar cantidades ni gasto'
      );

      return { compra: compra, documento: newDoc, linked: true };
    }

    // CASE B: New purchase
    const compraId = uid('comp');
    const newLines = linesInput.map(function (l) {
      const qty = Number(l.cantidad || 0);
      const price = (l.precioUnitario !== null && l.precioUnitario !== '' && !isNaN(Number(l.precioUnitario)))
        ? Number(l.precioUnitario)
        : null;
      return {
        id: uid('line'),
        descripcion: String(l.descripcion || '').trim() || 'Material sin descripción',
        referencia: String(l.referencia || '').trim(),
        barcode: String(l.barcode || '').trim(),
        cantidadEsperada: qty,
        unidad: String(l.unidad || 'uds').trim(),
        precioUnitario: price,
        obraId: l.obraId || null,
        oficio: l.oficio || null,
        cantidadRecibida: 0,
        cantidadFacturada: tipo === 'factura' ? qty : null,
        pendienteRevision: Boolean(!l.obraId || !l.oficio || (tipo === 'factura' && price === null)),
        ocrConfidence: l.ocrConfidence || 'alta'
      };
    });

    compra = {
      id: compraId,
      proveedor: proveedor,
      fecha: fecha,
      estado: 'pendiente_recibir',
      notas: String(payload.notas || '').trim(),
      createdBy: user.id,
      createdAt: nowIso(),
      albaranDocId: tipo === 'albaran' ? docId : null,
      facturaDocId: tipo === 'factura' ? docId : null,
      ivaRate: ivaRate,
      lines: newLines
    };

    const doc = {
      id: docId,
      tipo: tipo,
      numero: numero,
      proveedor: proveedor,
      fecha: fecha,
      compraId: compraId,
      obraIds: obraIds,
      fileName: payload.fileName || (tipo + '_' + numero + '.pdf'),
      fileDataUrl: payload.fileDataUrl || (Array.isArray(payload.fotos) && payload.fotos[0]) || null,
      fotos: Array.isArray(payload.fotos) ? payload.fotos.slice() : (payload.fileDataUrl ? [payload.fileDataUrl] : []),
      ivaRate: ivaRate,
      totalSinIva: totalSinIva,
      totalConIva: totalConIva,
      confirmado: true,
      uploadedBy: user.id,
      uploadedAt: nowIso()
    };

    state.compras.unshift(compra);
    state.documentos.unshift(doc);

    addAudit(
      state,
      user,
      tipo === 'factura' ? 'Factura registrada' : 'Albarán registrado',
      'compra',
      compraId,
      obraIds[0] || null,
      numero + ' (' + proveedor + ') — ' + newLines.length + ' línea(s)' + (totalSinIva !== null ? ' · ' + totalSinIva.toFixed(2) + ' € sin IVA' : '')
    );

    const reconciliation = reconcilePurchaseWithRequests(state, user, compra, doc);

    return { compra: compra, documento: doc, linked: false, reconciliation: reconciliation };
  }

  // ---- COMPRA EN CURSO & AUTOMATIC RECONCILIATION WITH WORKER REQUESTS ----

  function tokenizeMaterial(str) {
    const stop = { de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, para: 1, con: 1, sin: 1, por: 1, una: 1, uno: 1, uds: 1, ud: 1, caja: 1, cajas: 1, saco: 1, sacos: 1, paquete: 1 };
    return norm(str).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length >= 3 && !stop[w];
    });
  }

  function materialsMatch(a, b) {
    const na = norm(a);
    const nb = norm(b);
    if (!na || !nb) return false;
    if (na.indexOf(nb) !== -1 || nb.indexOf(na) !== -1) return true;
    const ta = tokenizeMaterial(na);
    const tb = tokenizeMaterial(nb);
    if (!ta.length || !tb.length) return false;
    let hits = 0;
    ta.forEach(function (w) {
      if (tb.some(function (w2) { return w2 === w || (w.length >= 4 && w2.indexOf(w) === 0) || (w2.length >= 4 && w.indexOf(w2) === 0); })) {
        hits += 1;
      }
    });
    return hits >= 1 && (hits >= Math.min(ta.length, tb.length) || hits >= 2 || ta.some(function (w) { return w.length >= 5 && tb.indexOf(w) !== -1; }));
  }

  function setPendingInProgress(state, user, pendienteId, inProgress) {
    assertPermission(user, 'canBuy', 'Solo Compras o el Administrador puede poner un pedido en curso');
    const pend = state.pendientes.find(function (p) { return p.id === pendienteId; });
    if (!pend) throw new Error('Pendiente no encontrado');
    assertObraAccess(user, pend.obraId);
    if (pend.estado !== 'abierto' || pend.tipo !== 'pendiente_comprar') {
      throw new Error('Solo se pueden poner en curso pedidos pendientes de comprar');
    }
    pend.compraEnCurso = Boolean(inProgress);
    pend.enCursoPor = pend.compraEnCurso ? user.id : null;
    pend.enCursoAt = pend.compraEnCurso ? nowIso() : null;
    addAudit(
      state,
      user,
      pend.compraEnCurso ? 'Compra en curso' : 'Quitado de compra en curso',
      'pendiente',
      pend.id,
      pend.obraId,
      pend.material + ' (' + pend.cantidadPendiente + ' ' + pend.unidad + ')'
    );
    return pend;
  }

  function reconcilePurchaseWithRequests(state, user, compra, doc) {
    const result = { cubiertos: [], faltantesPorComprar: [], sinIncluirEnFactura: [] };
    if (!compra || !Array.isArray(compra.lines) || compra.lines.length === 0) return result;

    const compraObraIds = Array.from(new Set(compra.lines.map(function (l) { return l.obraId; }).filter(Boolean)));
    if (compraObraIds.length === 0) return result;

    const openRequests = state.pendientes.filter(function (p) {
      return p.estado === 'abierto' && p.tipo === 'pendiente_comprar' && compraObraIds.indexOf(p.obraId) !== -1;
    });
    if (openRequests.length === 0) return result;

    const lineRemaining = {};
    compra.lines.forEach(function (l) {
      lineRemaining[l.id] = Number(l.cantidadEsperada || 0);
    });

    openRequests.forEach(function (pend) {
      const matchedLine = compra.lines.find(function (l) {
        return l.obraId === pend.obraId && lineRemaining[l.id] > 0 && materialsMatch(l.descripcion, pend.material);
      });

      if (matchedLine) {
        const requested = Number(pend.cantidadPendiente || 0);
        const available = Number(lineRemaining[matchedLine.id] || 0);
        const covered = round2(Math.min(requested, available));
        lineRemaining[matchedLine.id] = round2(Math.max(0, available - covered));

        if (covered >= requested) {
          pend.tipo = 'pendiente_recibir';
          pend.compraEnCurso = false;
          pend.compraId = compra.id;
          pend.compraLineId = matchedLine.id;
          pend.justificanteRef = doc ? doc.numero : compra.id;
          pend.justificanteDocId = doc ? doc.id : null;
          pend.leidoPorCompras = true;
          result.cubiertos.push({
            pendienteId: pend.id,
            material: pend.material,
            obraId: pend.obraId,
            cantidadPedida: requested,
            cantidadEnFactura: covered,
            unidad: pend.unidad
          });
        } else if (covered > 0) {
          const faltante = round2(requested - covered);
          pend.cantidadPendiente = faltante;
          pend.notas = (pend.notas ? pend.notas + ' · ' : '') +
            'En ' + (doc ? doc.numero : 'factura') + ' venían ' + covered + ' de ' + requested + ' ' + pend.unidad + ' (faltan ' + faltante + ' por comprar)';
          result.faltantesPorComprar.push({
            pendienteId: pend.id,
            material: pend.material,
            obraId: pend.obraId,
            cantidadPedida: requested,
            cantidadEnFactura: covered,
            cantidadFaltante: faltante,
            unidad: pend.unidad
          });
          const obra = state.obras.find(function (o) { return o.id === pend.obraId; });
          state.notificaciones.unshift({
            id: uid('notif'),
            paraPermiso: 'canBuy',
            obraId: pend.obraId,
            mensaje: 'Falta por comprar: ' + faltante + ' ' + pend.unidad + ' de ' + pend.material +
              ' (pedido: ' + requested + ', en factura ' + (doc ? doc.numero : '') + ': ' + covered + ')' +
              (obra ? ' — ' + obra.nombre : ''),
            fecha: nowIso(),
            leida: false,
            pendienteId: pend.id
          });
        }
      } else if (pend.compraEnCurso) {
        result.sinIncluirEnFactura.push({
          pendienteId: pend.id,
          material: pend.material,
          obraId: pend.obraId,
          cantidadFaltante: pend.cantidadPendiente,
          unidad: pend.unidad
        });
        const obra2 = state.obras.find(function (o) { return o.id === pend.obraId; });
        state.notificaciones.unshift({
          id: uid('notif'),
          paraPermiso: 'canBuy',
          obraId: pend.obraId,
          mensaje: 'En compra en curso pero NO incluido en factura ' + (doc ? doc.numero : '') + ': ' +
            pend.cantidadPendiente + ' ' + pend.unidad + ' de ' + pend.material +
            (obra2 ? ' — ' + obra2.nombre : ''),
          fecha: nowIso(),
          leida: false,
          pendienteId: pend.id
        });
      }
    });

    return result;
  }

  // ---- BARCODE / LABEL SUGGESTION ----

  function findMaterialByBarcodeOrText(state, user, query) {
    const q = norm(query);
    if (!q) return [];
    const compras = getVisibleCompras(state, user);
    const matches = [];
    compras.forEach(function (c) {
      if (c.estado === 'recibido') return;
      c.lines.forEach(function (l) {
        const pending = Math.max(0, l.cantidadEsperada - l.cantidadRecibida);
        if (pending <= 0) return;
        var score = 0;
        if (l.barcode && norm(l.barcode) === q) score = 100;
        else if (l.referencia && norm(l.referencia) === q) score = 95;
        else if (l.barcode && norm(l.barcode).indexOf(q) !== -1) score = 80;
        else if (l.referencia && norm(l.referencia).indexOf(q) !== -1) score = 70;
        else if (norm(l.descripcion).indexOf(q) !== -1) score = 60;
        if (score > 0) {
          matches.push({
            score: score,
            compraId: c.id,
            proveedor: c.proveedor,
            line: l,
            cantidadPendiente: pending
          });
        }
      });
    });
    matches.sort(function (a, b) { return b.score - a.score; });
    return matches;
  }

  // ---- MATERIAL RECEPTION (FULL & PARTIAL ACROSS MULTIPLE DATES) ----

  function registerReception(state, user, compraId, receivedEntries, options) {
    assertPermission(user, 'canReceive', 'No tienes permiso para recibir material');
    const opts = options || {};
    const compra = state.compras.find(function (c) { return c.id === compraId; });
    if (!compra) throw new Error('Compra no encontrada');

    // Verify user has access to at least the obras of the lines being received
    const itemsRecord = [];
    var affectedObraId = null;

    receivedEntries.forEach(function (entry) {
      const line = compra.lines.find(function (l) { return l.id === entry.lineId; });
      if (!line) return;
      if (line.obraId) {
        assertObraAccess(user, line.obraId);
        affectedObraId = affectedObraId || line.obraId;
      }

      const qtyNow = Math.max(0, Number(entry.cantidadRecibidaAhora || 0));
      const prevReceived = Number(line.cantidadRecibida || 0);
      const newTotal = prevReceived + qtyNow;
      line.cantidadRecibida = newTotal;

      itemsRecord.push({
        lineId: line.id,
        descripcion: line.descripcion,
        cantidadRecibidaAhora: qtyNow,
        cantidadEsperada: line.cantidadEsperada,
        unidad: line.unidad
      });

      const remaining = Math.max(0, round2(line.cantidadEsperada - line.cantidadRecibida));

      // Sync with pendientes (tipo = 'pendiente_recibir' so buyer never re-buys by mistake!)
      var existingPend = state.pendientes.find(function (p) {
        return p.estado === 'abierto' && p.compraId === compra.id && p.compraLineId === line.id;
      });

      if (remaining > 0) {
        if (existingPend) {
          existingPend.cantidadPendiente = remaining;
          existingPend.tipo = 'pendiente_recibir';
          existingPend.notas = opts.notas || existingPend.notas;
          if (opts.fotoDataUrl) existingPend.fotoDataUrl = opts.fotoDataUrl;
        } else if (qtyNow > 0 || opts.markShortage) {
          const newPend = {
            id: uid('pend'),
            tipo: 'pendiente_recibir',
            estado: 'abierto',
            obraId: line.obraId,
            oficio: line.oficio || 'Sin asignar',
            material: line.descripcion,
            cantidadPendiente: remaining,
            cantidadOriginal: remaining,
            unidad: line.unidad,
            comunicadoPor: user.id,
            fechaComunicacion: nowIso(),
            compraId: compra.id,
            compraLineId: line.id,
            fechaPrevistaEntrega: null,
            justificanteRef: null,
            justificanteDocId: compra.albaranDocId || compra.facturaDocId || null,
            fotoDataUrl: opts.fotoDataUrl || null,
            notas: opts.notas || ('Entrega parcial: recibidos ' + line.cantidadRecibida + ' de ' + line.cantidadEsperada + ' ' + line.unidad),
            leidoPorCompras: false,
            cerradoPor: null,
            cerradoAt: null
          };
          state.pendientes.unshift(newPend);
          state.notificaciones.unshift({
            id: uid('notif'),
            paraPermiso: 'canBuy',
            obraId: line.obraId,
            mensaje: user.name + ' recibió ' + line.cantidadRecibida + '/' + line.cantidadEsperada + ' ' + line.unidad + ' de ' + line.descripcion + '. Quedan ' + remaining + ' pendientes de recibir.',
            fecha: nowIso(),
            leida: false,
            pendienteId: newPend.id
          });
        }
      } else {
        // Remaining == 0: close any open pending for this line!
        if (existingPend) {
          existingPend.cantidadPendiente = 0;
          existingPend.estado = 'cerrado';
          existingPend.cerradoPor = user.id;
          existingPend.cerradoAt = nowIso();
          addAudit(
            state,
            user,
            'Pendiente cerrado por recepción',
            'pendiente',
            existingPend.id,
            line.obraId,
            'Confirmada la llegada completa de ' + line.descripcion + ' (' + line.cantidadRecibida + '/' + line.cantidadEsperada + ' ' + line.unidad + ')'
          );
        }
      }
    });

    // Recompute compra.estado
    const allReceived = compra.lines.every(function (l) {
      return Number(l.cantidadRecibida || 0) >= Number(l.cantidadEsperada || 0);
    });
    const anyReceived = compra.lines.some(function (l) {
      return Number(l.cantidadRecibida || 0) > 0;
    });
    compra.estado = allReceived ? 'recibido' : (anyReceived ? 'parcial' : 'pendiente_recibir');

    const recFotos = Array.isArray(opts.fotos) && opts.fotos.length
      ? opts.fotos.slice()
      : (opts.fotoDataUrl ? [opts.fotoDataUrl] : []);

    const rec = {
      id: uid('rec'),
      compraId: compra.id,
      obraId: affectedObraId,
      fecha: opts.fecha || todayStr(),
      tipo: allReceived ? 'completa' : 'parcial',
      recibidoPor: user.id,
      createdAt: nowIso(),
      notas: String(opts.notas || '').trim(),
      fotoDataUrl: recFotos[0] || null,
      fotos: recFotos,
      items: itemsRecord
    };
    state.recepciones.unshift(rec);

    const summary = itemsRecord.map(function (it) {
      return it.cantidadRecibidaAhora + ' ' + it.unidad + ' de ' + it.descripcion;
    }).join(', ');

    addAudit(
      state,
      user,
      allReceived ? 'Recepción completa' : 'Recepción parcial',
      'recepcion',
      rec.id,
      affectedObraId,
      summary + (rec.notas ? ' · Nota: ' + rec.notas : '')
    );

    return rec;
  }

  // ---- AD-HOC SHORTAGE REPORT ("Falta material" not on list) ----

  function reportAdHocShortage(state, user, payload) {
    assertPermission(user, 'canReceive', 'No tienes permiso para comunicar faltas');
    assertObraAccess(user, payload.obraId);

    const material = String(payload.material || '').trim();
    const cantidad = Number(payload.cantidad || 0);
    if (!material) throw new Error('Describe el material que falta');
    if (!cantidad || cantidad <= 0) throw new Error('Indica una cantidad válida');

    const oficio = payload.oficio || suggestOficio(material, state.oficios) || (user.oficios && user.oficios[0]) || 'Albañilería';
    const unidad = String(payload.unidad || 'uds').trim();

    const pendFotos = Array.isArray(payload.fotos) && payload.fotos.length
      ? payload.fotos.slice()
      : (payload.fotoDataUrl ? [payload.fotoDataUrl] : []);

    const pend = {
      id: uid('pend'),
      tipo: 'pendiente_comprar',
      estado: 'abierto',
      obraId: payload.obraId,
      oficio: oficio,
      material: material,
      cantidadPendiente: cantidad,
      cantidadOriginal: cantidad,
      unidad: unidad,
      comunicadoPor: user.id,
      fechaComunicacion: nowIso(),
      compraId: null,
      compraLineId: null,
      fechaPrevistaEntrega: null,
      justificanteRef: null,
      justificanteDocId: null,
      fotoDataUrl: pendFotos[0] || null,
      fotos: pendFotos,
      urgencia: payload.urgencia === 'urgente' ? 'urgente' : 'normal',
      notas: String(payload.notas || '').trim(),
      leidoPorCompras: false,
      cerradoPor: null,
      cerradoAt: null
    };

    state.pendientes.unshift(pend);

    const obra = state.obras.find(function (o) { return o.id === payload.obraId; });
    state.notificaciones.unshift({
      id: uid('notif'),
      paraPermiso: 'canBuy',
      obraId: payload.obraId,
      mensaje: (pend.urgencia === 'urgente' ? '[URGENTE] ' : '') + user.name + ' pidió material: ' + cantidad + ' ' + unidad + ' de ' + material + (obra ? ' (' + obra.nombre + ')' : ''),
      fecha: nowIso(),
      leida: false,
      pendienteId: pend.id
    });

    addAudit(
      state,
      user,
      'Falta comunicada',
      'pendiente',
      pend.id,
      payload.obraId,
      'Faltan ' + cantidad + ' ' + unidad + ' de ' + material + ' (' + oficio + ')'
    );

    return pend;
  }

  // ---- BUYER MARKS PENDING AS BOUGHT ----

  function markPendingAsBought(state, user, pendienteId, payload) {
    assertPermission(user, 'canBuy', 'Solo el encargado de compras o el administrador puede marcar como comprado');
    const pend = state.pendientes.find(function (p) { return p.id === pendienteId; });
    if (!pend) throw new Error('Pendiente no encontrado');
    assertObraAccess(user, pend.obraId);

    const opts = payload || {};
    const proveedor = String(opts.proveedor || 'Proveedor habitual').trim();
    const justificanteRef = String(opts.justificanteRef || '').trim() || ('PED-' + todayStr().replace(/-/g, ''));
    const fechaPrevista = opts.fechaPrevistaEntrega || null;
    const precioUnitario = (opts.precioUnitario !== null && opts.precioUnitario !== undefined && opts.precioUnitario !== '')
      ? Number(opts.precioUnitario)
      : null;

    // Create a linked compra so workers in that obra can receive it and close the pending!
    const compraId = uid('comp');
    const lineId = uid('line');
    const docId = uid('doc');

    const newCompra = {
      id: compraId,
      proveedor: proveedor,
      fecha: todayStr(),
      estado: 'pendiente_recibir',
      notas: 'Compra generada desde pendiente: ' + pend.material + (fechaPrevista ? ' · Entrega prevista: ' + fechaPrevista : ''),
      createdBy: user.id,
      createdAt: nowIso(),
      albaranDocId: docId,
      facturaDocId: null,
      ivaRate: 21,
      lines: [
        {
          id: lineId,
          descripcion: pend.material,
          referencia: justificanteRef,
          barcode: '',
          cantidadEsperada: pend.cantidadPendiente,
          unidad: pend.unidad,
          precioUnitario: precioUnitario,
          obraId: pend.obraId,
          oficio: pend.oficio,
          cantidadRecibida: 0,
          cantidadFacturada: null,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        }
      ]
    };

    const newDoc = {
      id: docId,
      tipo: 'albaran',
      numero: justificanteRef,
      proveedor: proveedor,
      fecha: todayStr(),
      compraId: compraId,
      obraIds: [pend.obraId],
      fileName: opts.fileName || ('justificante_' + justificanteRef + '.pdf'),
      fileDataUrl: opts.fileDataUrl || null,
      ivaRate: 21,
      totalSinIva: precioUnitario !== null ? round2(precioUnitario * pend.cantidadPendiente) : null,
      totalConIva: precioUnitario !== null ? round2(precioUnitario * pend.cantidadPendiente * 1.21) : null,
      confirmado: true,
      uploadedBy: user.id,
      uploadedAt: nowIso()
    };

    state.compras.unshift(newCompra);
    state.documentos.unshift(newDoc);

    // IMPORTANT: Stays OPEN, transitions from 'pendiente_comprar' -> 'pendiente_recibir'
    pend.tipo = 'pendiente_recibir';
    pend.estado = 'abierto';
    pend.compraId = compraId;
    pend.compraLineId = lineId;
    pend.justificanteRef = justificanteRef;
    pend.justificanteDocId = docId;
    pend.fechaPrevistaEntrega = fechaPrevista;
    pend.leidoPorCompras = true;
    if (opts.notas) pend.notas = (pend.notas ? pend.notas + ' · ' : '') + opts.notas;

    addAudit(
      state,
      user,
      'Marcado como comprado',
      'pendiente',
      pend.id,
      pend.obraId,
      pend.cantidadPendiente + ' ' + pend.unidad + ' de ' + pend.material + ' (' + proveedor + ', ref. ' + justificanteRef + '). Sigue abierto hasta confirmar recepción.'
    );

    return { pendiente: pend, compra: newCompra, documento: newDoc };
  }

  // ---- ADMIN: ASSIGN UNASSIGNED LINE ----

  function updateCompraLineAssignment(state, user, compraId, lineId, obraId, oficio) {
    assertPermission(user, 'canBuy', 'Sin permisos para reasignar líneas');
    if (obraId) assertObraAccess(user, obraId);
    const compra = state.compras.find(function (c) { return c.id === compraId; });
    if (!compra) throw new Error('Compra no encontrada');
    const line = compra.lines.find(function (l) { return l.id === lineId; });
    if (!line) throw new Error('Línea no encontrada');

    line.obraId = obraId || null;
    line.oficio = oficio || null;
    line.pendienteRevision = Boolean(!line.obraId || !line.oficio);

    addAudit(
      state,
      user,
      'Línea asignada',
      'compra',
      compraId,
      obraId || null,
      line.descripcion + ' asignada a ' + (oficio || 'Sin oficio')
    );
    return line;
  }

  // ---- ADMIN: MANAGE OBRAS, OFICIOS & USERS ----

  function addOficio(state, user, nombre) {
    assertPermission(user, 'canAdmin', 'Solo el administrador puede añadir oficios');
    const clean = String(nombre || '').trim();
    if (!clean) throw new Error('Indica el nombre del oficio');
    if (state.oficios.some(function (o) { return norm(o) === norm(clean); })) {
      throw new Error('Ese oficio ya existe');
    }
    state.oficios.push(clean);
    addAudit(state, user, 'Oficio añadido', 'oficio', clean, null, 'Nuevo oficio disponible: ' + clean);
    return clean;
  }

  function addObra(state, user, payload) {
    assertPermission(user, 'canAdmin', 'Solo el administrador puede crear obras');
    const nombre = String(payload.nombre || '').trim();
    if (!nombre) throw new Error('Indica el nombre de la obra');
    const obra = {
      id: uid('obra'),
      nombre: nombre,
      direccion: String(payload.direccion || '').trim(),
      estado: 'activa',
      oficios: Array.isArray(payload.oficios) && payload.oficios.length ? payload.oficios.slice() : ['Albañilería', 'Electricidad', 'Fontanería'],
      presupuestoMateriales: Number(payload.presupuestoMateriales || 0)
    };
    state.obras.push(obra);
    // Grant admin access automatically
    state.users.forEach(function (u) {
      if (u.permissions.canAdmin && u.obraIds.indexOf(obra.id) === -1) {
        u.obraIds.push(obra.id);
      }
    });
    addAudit(state, user, 'Obra creada', 'obra', obra.id, obra.id, 'Nueva obra: ' + obra.nombre);
    return obra;
  }

  function updateUserAssignments(state, adminUser, targetUserId, updates) {
    assertPermission(adminUser, 'canAdmin', 'Solo el administrador puede modificar permisos y obras de usuarios');
    const target = state.users.find(function (u) { return u.id === targetUserId; });
    if (!target) throw new Error('Usuario no encontrado');
    if (updates.obraIds) target.obraIds = updates.obraIds.slice();
    if (updates.oficios) target.oficios = updates.oficios.slice();
    if (updates.permissions) {
      target.permissions = Object.assign({}, target.permissions, updates.permissions);
    }
    addAudit(state, adminUser, 'Permisos actualizados', 'usuario', target.id, null, 'Actualizadas obras/permisos de ' + target.name);
    return target;
  }

  // ---- BOSS DASHBOARD METRICS (strictly confirmed invoice lines, no double counting!) ----

  function getDashboardMetrics(state, user, filters) {
    assertPermission(user, 'canAdmin', 'Solo el administrador puede consultar el panel del jefe');
    const f = filters || {};
    const dateFrom = f.dateFrom || '';
    const dateTo = f.dateTo || '';
    const filterObraId = f.obraId || '';

    const confirmedFacturaByCompra = {};
    state.documentos.forEach(function (d) {
      if (d.tipo === 'factura' && d.confirmado && d.compraId) {
        confirmedFacturaByCompra[d.compraId] = d;
      }
    });

    var totalSinIva = 0;
    var totalConIva = 0;
    const byObra = {};
    const byOficioGlobal = {};
    const unassignedLines = [];
    const discrepancies = [];
    const invoicedLinesDetail = [];

    state.obras.forEach(function (o) {
      if (filterObraId && o.id !== filterObraId) return;
      byObra[o.id] = {
        obraId: o.id,
        obraNombre: o.nombre,
        presupuesto: o.presupuestoMateriales || 0,
        sinIva: 0,
        conIva: 0,
        byOficio: {},
        lines: []
      };
    });

    state.compras.forEach(function (c) {
      const factura = confirmedFacturaByCompra[c.id];
      if (!factura) return; // Spend comes ONLY from confirmed invoice lines!

      if (dateFrom && factura.fecha < dateFrom) return;
      if (dateTo && factura.fecha > dateTo) return;

      const ivaRate = factura.ivaRate != null ? factura.ivaRate : (c.ivaRate || 21);

      c.lines.forEach(function (l) {
        if (filterObraId && l.obraId !== filterObraId) return;

        const qtyInvoiced = l.cantidadFacturada != null ? Number(l.cantidadFacturada) : Number(l.cantidadEsperada || 0);
        const unitPrice = l.precioUnitario != null ? Number(l.precioUnitario) : null;
        const lineSinIva = unitPrice !== null ? round2(qtyInvoiced * unitPrice) : 0;
        const lineConIva = unitPrice !== null ? round2(lineSinIva * (1 + ivaRate / 100)) : 0;

        const detailObj = {
          compraId: c.id,
          lineId: l.id,
          facturaId: factura.id,
          facturaNumero: factura.numero,
          albaranDocId: c.albaranDocId,
          proveedor: factura.proveedor,
          fecha: factura.fecha,
          obraId: l.obraId,
          oficio: l.oficio,
          descripcion: l.descripcion,
          cantidadFacturada: qtyInvoiced,
          cantidadRecibida: Number(l.cantidadRecibida || 0),
          unidad: l.unidad,
          precioUnitario: unitPrice,
          sinIva: lineSinIva,
          conIva: lineConIva,
          ivaRate: ivaRate
        };

        invoicedLinesDetail.push(detailObj);

        if (!l.obraId || !l.oficio) {
          unassignedLines.push(detailObj);
        }

        if (qtyInvoiced !== Number(l.cantidadRecibida || 0)) {
          discrepancies.push(detailObj);
        }

        totalSinIva = round2(totalSinIva + lineSinIva);
        totalConIva = round2(totalConIva + lineConIva);

        const oficioKey = l.oficio || 'Sin asignar';
        if (!byOficioGlobal[oficioKey]) {
          byOficioGlobal[oficioKey] = { oficio: oficioKey, sinIva: 0, conIva: 0, lines: [] };
        }
        byOficioGlobal[oficioKey].sinIva = round2(byOficioGlobal[oficioKey].sinIva + lineSinIva);
        byOficioGlobal[oficioKey].conIva = round2(byOficioGlobal[oficioKey].conIva + lineConIva);
        byOficioGlobal[oficioKey].lines.push(detailObj);

        if (l.obraId && byObra[l.obraId]) {
          const ob = byObra[l.obraId];
          ob.sinIva = round2(ob.sinIva + lineSinIva);
          ob.conIva = round2(ob.conIva + lineConIva);
          ob.lines.push(detailObj);
          if (!ob.byOficio[oficioKey]) {
            ob.byOficio[oficioKey] = { oficio: oficioKey, sinIva: 0, conIva: 0, lines: [] };
          }
          ob.byOficio[oficioKey].sinIva = round2(ob.byOficio[oficioKey].sinIva + lineSinIva);
          ob.byOficio[oficioKey].conIva = round2(ob.byOficio[oficioKey].conIva + lineConIva);
          ob.byOficio[oficioKey].lines.push(detailObj);
        }
      });
    });

    const openPendientes = state.pendientes.filter(function (p) {
      if (p.estado !== 'abierto') return false;
      if (filterObraId && p.obraId !== filterObraId) return false;
      return true;
    });

    return {
      totalSinIva: totalSinIva,
      totalConIva: totalConIva,
      byObra: Object.keys(byObra).map(function (k) { return byObra[k]; }),
      byOficioGlobal: Object.keys(byOficioGlobal).map(function (k) { return byOficioGlobal[k]; }),
      unassignedLines: unassignedLines,
      discrepancies: discrepancies,
      invoicedLinesDetail: invoicedLinesDetail,
      pendienteComprar: openPendientes.filter(function (p) { return p.tipo === 'pendiente_comprar'; }),
      pendienteRecibir: openPendientes.filter(function (p) { return p.tipo === 'pendiente_recibir'; })
    };
  }

  return {
    uid: uid,
    norm: norm,
    round2: round2,
    todayStr: todayStr,
    getUser: getUser,
    canAccessObra: canAccessObra,
    assertObraAccess: assertObraAccess,
    assertPermission: assertPermission,
    getVisibleObras: getVisibleObras,
    getVisibleCompras: getVisibleCompras,
    getVisibleDocumentos: getVisibleDocumentos,
    getDocumentById: getDocumentById,
    getVisiblePendientes: getVisiblePendientes,
    getVisibleHistorial: getVisibleHistorial,
    suggestOficio: suggestOficio,
    parseOcrFromFile: parseOcrFromFile,
    parseOcrText: parseOcrText,
    checkDuplicateInvoice: checkDuplicateInvoice,
    confirmDocumentPurchase: confirmDocumentPurchase,
    findMaterialByBarcodeOrText: findMaterialByBarcodeOrText,
    registerReception: registerReception,
    reportAdHocShortage: reportAdHocShortage,
    setPendingInProgress: setPendingInProgress,
    reconcilePurchaseWithRequests: reconcilePurchaseWithRequests,
    markPendingAsBought: markPendingAsBought,
    updateCompraLineAssignment: updateCompraLineAssignment,
    addOficio: addOficio,
    addObra: addObra,
    updateUserAssignments: updateUserAssignments,
    getDashboardMetrics: getDashboardMetrics
  };
}));
