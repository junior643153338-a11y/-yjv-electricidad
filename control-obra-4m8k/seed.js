(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ObraSeed = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function makeInvoiceSvg(proveedor, numero, fecha, lines, totalSinIva, totalConIva) {
    var rows = lines.map(function (l, i) {
      var y = 148 + i * 26;
      return '<text x="24" y="' + y + '" fill="#1e293b" font-size="11" font-family="sans-serif">' + l.desc + '</text>' +
        '<text x="276" y="' + y + '" text-anchor="end" fill="#0f172a" font-size="11" font-weight="700" font-family="sans-serif">' + l.imp + '</text>' +
        '<line x1="24" y1="' + (y + 8) + '" x2="276" y2="' + (y + 8) + '" stroke="#e2e8f0" stroke-width="1"/>';
    }).join('');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380">' +
      '<rect width="300" height="380" rx="12" fill="#f8fafc"/>' +
      '<rect width="300" height="66" rx="12" fill="#0f172a"/>' +
      '<rect y="54" width="300" height="12" fill="#0f172a"/>' +
      '<text x="20" y="30" fill="#f59e0b" font-size="11" font-weight="800" font-family="sans-serif">FACTURA OFICIAL</text>' +
      '<text x="20" y="50" fill="#ffffff" font-size="15" font-weight="800" font-family="sans-serif">' + proveedor + '</text>' +
      '<text x="24" y="92" fill="#475569" font-size="11" font-family="sans-serif">Nº: ' + numero + '</text>' +
      '<text x="276" y="92" text-anchor="end" fill="#475569" font-size="11" font-family="sans-serif">Fecha: ' + fecha + '</text>' +
      '<rect x="20" y="108" width="260" height="22" rx="4" fill="#e2e8f0"/>' +
      '<text x="26" y="123" fill="#334155" font-size="10" font-weight="700" font-family="sans-serif">CONCEPTO</text>' +
      '<text x="272" y="123" text-anchor="end" fill="#334155" font-size="10" font-weight="700" font-family="sans-serif">IMPORTE</text>' +
      rows +
      '<rect x="20" y="294" width="260" height="66" rx="8" fill="#0f172a"/>' +
      '<text x="32" y="316" fill="#94a3b8" font-size="11" font-family="sans-serif">Base imponible (sin IVA)</text>' +
      '<text x="268" y="316" text-anchor="end" fill="#e2e8f0" font-size="11" font-weight="700" font-family="sans-serif">' + totalSinIva + '</text>' +
      '<text x="32" y="344" fill="#38bdf8" font-size="13" font-weight="800" font-family="sans-serif">TOTAL CON IVA (21%)</text>' +
      '<text x="268" y="344" text-anchor="end" fill="#38bdf8" font-size="14" font-weight="800" font-family="sans-serif">' + totalConIva + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function makeMaterialSvg(titulo, subtitulo, obra, detalle, color1, color2) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + color1 + '"/><stop offset="100%" stop-color="' + color2 + '"/></linearGradient></defs>' +
      '<rect width="300" height="380" rx="12" fill="url(#g)"/>' +
      '<rect x="22" y="58" width="256" height="175" rx="14" fill="rgba(15,23,42,0.42)" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>' +
      '<rect x="44" y="138" width="66" height="72" rx="8" fill="#e2e8f0" opacity="0.92"/>' +
      '<rect x="118" y="114" width="66" height="96" rx="8" fill="#cbd5e1" opacity="0.95"/>' +
      '<rect x="192" y="150" width="64" height="60" rx="8" fill="#f8fafc" opacity="0.9"/>' +
      '<rect x="52" y="154" width="50" height="10" rx="3" fill="' + color1 + '"/>' +
      '<rect x="126" y="132" width="50" height="10" rx="3" fill="' + color2 + '"/>' +
      '<circle cx="242" cy="86" r="14" fill="#10b981"/>' +
      '<path d="M236 86 l4 4 l8 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<rect x="22" y="20" width="150" height="24" rx="12" fill="rgba(15,23,42,0.68)"/>' +
      '<text x="34" y="36" fill="#6ee7b7" font-size="10.5" font-weight="800" font-family="sans-serif">FOTO MATERIAL EN OBRA</text>' +
      '<text x="24" y="268" fill="#ffffff" font-size="16" font-weight="800" font-family="sans-serif">' + titulo + '</text>' +
      '<text x="24" y="290" fill="#e2e8f0" font-size="12" font-family="sans-serif">' + subtitulo + '</text>' +
      '<rect x="22" y="308" width="256" height="52" rx="10" fill="rgba(2,6,23,0.62)"/>' +
      '<text x="34" y="330" fill="#7dd3fc" font-size="11" font-weight="700" font-family="sans-serif">' + obra + '</text>' +
      '<text x="34" y="348" fill="#cbd5e1" font-size="11" font-family="sans-serif">' + detalle + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  var SEED_FAC_0891_IMG = makeInvoiceSvg(
    'OBRAMAT MADRID SUR',
    'FAC-2026-0891',
    '05/12/2026',
    [
      { desc: '20 sacos Cemento cola C2TE S1', imp: '260,00 €' },
      { desc: '10 rollos Cable H07Z1-K 2,5mm', imp: '480,00 €' },
      { desc: '3 rollos Tubo multicapa 20mm', imp: '240,00 €' }
    ],
    '980,00 €',
    '1.185,80 €'
  );

  var SEED_FAC_0774_IMG = makeInvoiceSvg(
    'BIGMAT CÁMARA',
    'FAC-2026-0774',
    '06/12/2026',
    [
      { desc: '15 cajas Azulejo porcelánico 60x60', imp: '825,00 €' },
      { desc: '10 uds Válvula corte esfera 1/2"', imp: '230,00 €' },
      { desc: '4 cajas Silicona neutra prof.', imp: '240,00 €' }
    ],
    '1.295,00 €',
    '1.566,95 €'
  );

  var SEED_MAT_001_IMG = makeMaterialSvg(
    'Palé cemento + cableado',
    '20 sacos · 10 rollos cable · 3 tubo',
    'Reforma Serrano 42',
    'Recibido completo · Miguel Ángel (03/12)',
    '#0ea5e9',
    '#1e3a8a'
  );

  var SEED_MAT_002_IMG = makeMaterialSvg(
    'Porcelánico + válvulas',
    '12 de 15 cajas (faltaron 3 cajas)',
    'Chalet Pozuelo',
    'Entrega parcial · Carlos Ruiz (07/12)',
    '#f59e0b',
    '#9a3412'
  );

  function createInitialState() {
    return {
      version: 1,
      currentUserId: 'usr-david',
      oficios: [
        'Albañilería',
        'Electricidad',
        'Fontanería',
        'Climatización',
        'Pladur',
        'Pintura'
      ],
      users: [
        {
          id: 'usr-carlos',
          name: 'Carlos Ruiz',
          email: 'carlos@construccionesiberia.es',
          roleLabel: 'Administrador / Jefe',
          permissions: { canAdmin: true, canBuy: true, canReceive: true },
          obraIds: ['obra-serrano', 'obra-getafe', 'obra-pozuelo'],
          oficios: ['Albañilería', 'Electricidad', 'Fontanería', 'Climatización']
        },
        {
          id: 'usr-elena',
          name: 'Elena Morales',
          email: 'elena@construccionesiberia.es',
          roleLabel: 'Compras / Facturas',
          permissions: { canAdmin: false, canBuy: true, canReceive: false },
          obraIds: ['obra-serrano', 'obra-getafe', 'obra-pozuelo'],
          oficios: ['Albañilería', 'Electricidad', 'Fontanería', 'Climatización', 'Pladur', 'Pintura']
        },
        {
          id: 'usr-david',
          name: 'David Navarro',
          email: 'david@construccionesiberia.es',
          roleLabel: 'Compras + Obra',
          permissions: { canAdmin: false, canBuy: true, canReceive: true },
          obraIds: ['obra-serrano', 'obra-getafe'],
          oficios: ['Albañilería', 'Electricidad']
        },
        {
          id: 'usr-miguel',
          name: 'Miguel Ángel Torres',
          email: 'miguel@construccionesiberia.es',
          roleLabel: 'Oficial (Albañilería y Fontanería)',
          permissions: { canAdmin: false, canBuy: false, canReceive: true },
          obraIds: ['obra-serrano'],
          oficios: ['Albañilería', 'Fontanería']
        },
        {
          id: 'usr-lucia',
          name: 'Lucía Fernández',
          email: 'lucia@construccionesiberia.es',
          roleLabel: 'Electricista',
          permissions: { canAdmin: false, canBuy: false, canReceive: true },
          obraIds: ['obra-serrano', 'obra-getafe'],
          oficios: ['Electricidad']
        }
      ],
      obras: [
        {
          id: 'obra-serrano',
          nombre: 'Reforma Serrano 42',
          direccion: 'C/ de Serrano 42, 3º Izq, Madrid',
          estado: 'activa',
          oficios: ['Albañilería', 'Electricidad', 'Fontanería'],
          presupuestoMateriales: 18500
        },
        {
          id: 'obra-getafe',
          nombre: 'Nave Industrial Getafe',
          direccion: 'Pol. Ind. Los Ángeles, Nave 14, Getafe',
          estado: 'activa',
          oficios: ['Albañilería', 'Electricidad', 'Climatización'],
          presupuestoMateriales: 32000
        },
        {
          id: 'obra-pozuelo',
          nombre: 'Chalet Pozuelo',
          direccion: 'Av. de Europa 88, Pozuelo de Alarcón',
          estado: 'activa',
          oficios: ['Albañilería', 'Fontanería', 'Pintura'],
          presupuestoMateriales: 24000
        }
      ],
      documentos: [
        {
          id: 'doc-alb-0142',
          tipo: 'albaran',
          numero: 'ALB-2026-0142',
          proveedor: 'Leroy Merlin Pro',
          fecha: '2026-12-08',
          compraId: 'comp-cemento-20',
          obraIds: ['obra-serrano'],
          fileName: 'albaran_leroy_0142.pdf',
          fileDataUrl: null,
          ivaRate: 21,
          totalSinIva: null,
          totalConIva: null,
          confirmado: true,
          uploadedBy: 'usr-david',
          uploadedAt: '2026-12-08T08:30:00Z'
        },
        {
          id: 'doc-alb-0118',
          tipo: 'albaran',
          numero: 'ALB-2026-0118',
          proveedor: 'Obramat Madrid Sur',
          fecha: '2026-12-03',
          compraId: 'comp-obramat-mix',
          obraIds: ['obra-serrano'],
          fileName: 'albaran_obramat_0118.jpg',
          fileDataUrl: null,
          ivaRate: 21,
          totalSinIva: null,
          totalConIva: null,
          confirmado: true,
          uploadedBy: 'usr-david',
          uploadedAt: '2026-12-03T09:15:00Z'
        },
        {
          id: 'doc-fac-0891',
          tipo: 'factura',
          numero: 'FAC-2026-0891',
          proveedor: 'Obramat Madrid Sur',
          fecha: '2026-12-05',
          compraId: 'comp-obramat-mix',
          obraIds: ['obra-serrano'],
          fileName: 'factura_obramat_0891.pdf',
          fileDataUrl: SEED_FAC_0891_IMG,
          fotos: [SEED_FAC_0891_IMG],
          ivaRate: 21,
          totalSinIva: 980.00,
          totalConIva: 1185.80,
          confirmado: true,
          uploadedBy: 'usr-david',
          uploadedAt: '2026-12-05T11:20:00Z'
        },
        {
          id: 'doc-alb-0155',
          tipo: 'albaran',
          numero: 'ALB-2026-0155',
          proveedor: 'Suministros Eléctricos Madrid',
          fecha: '2026-12-09',
          compraId: 'comp-getafe-elec',
          obraIds: ['obra-getafe'],
          fileName: 'albaran_sem_0155.jpg',
          fileDataUrl: null,
          ivaRate: 21,
          totalSinIva: 640.00,
          totalConIva: 774.40,
          confirmado: true,
          uploadedBy: 'usr-david',
          uploadedAt: '2026-12-09T10:05:00Z'
        },
        {
          id: 'doc-fac-0774',
          tipo: 'factura',
          numero: 'FAC-2026-0774',
          proveedor: 'BigMat Cámara',
          fecha: '2026-12-06',
          compraId: 'comp-pozuelo-bigmat',
          obraIds: ['obra-pozuelo'],
          fileName: 'factura_bigmat_0774.pdf',
          fileDataUrl: SEED_FAC_0774_IMG,
          fotos: [SEED_FAC_0774_IMG],
          ivaRate: 21,
          totalSinIva: 1295.00,
          totalConIva: 1566.95,
          confirmado: true,
          uploadedBy: 'usr-carlos',
          uploadedAt: '2026-12-06T16:40:00Z'
        }
      ],
      compras: [
        {
          id: 'comp-cemento-20',
          proveedor: 'Leroy Merlin Pro',
          fecha: '2026-12-08',
          estado: 'pendiente_recibir',
          notas: 'Pedido de cemento Portland para tabiquería y solera. Albarán sin factura todavía.',
          createdBy: 'usr-david',
          createdAt: '2026-12-08T08:30:00Z',
          albaranDocId: 'doc-alb-0142',
          facturaDocId: null,
          ivaRate: 21,
          lines: [
            {
              id: 'line-cem-20',
              descripcion: 'Saco Cemento Portland CEM II 25 kg',
              referencia: 'LM-CEM-25',
              barcode: '8412345000011',
              cantidadEsperada: 20,
              unidad: 'sacos',
              precioUnitario: 5.40,
              obraId: 'obra-serrano',
              oficio: 'Albañilería',
              cantidadRecibida: 0,
              cantidadFacturada: null,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            }
          ]
        },
        {
          id: 'comp-obramat-mix',
          proveedor: 'Obramat Madrid Sur',
          fecha: '2026-12-05',
          estado: 'recibido',
          notas: 'Albarán ALB-2026-0118 vinculado con factura FAC-2026-0891 sin duplicar.',
          createdBy: 'usr-david',
          createdAt: '2026-12-03T09:15:00Z',
          albaranDocId: 'doc-alb-0118',
          facturaDocId: 'doc-fac-0891',
          ivaRate: 21,
          lines: [
            {
              id: 'line-obr-1',
              descripcion: 'Cemento cola flexible C2TE S1 25 kg',
              referencia: 'OBR-CC-25',
              barcode: '8412345000028',
              cantidadEsperada: 20,
              unidad: 'sacos',
              precioUnitario: 16.00,
              obraId: 'obra-serrano',
              oficio: 'Albañilería',
              cantidadRecibida: 20,
              cantidadFacturada: 20,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            },
            {
              id: 'line-obr-2',
              descripcion: 'Rollo cable H07Z1-K 2,5 mm² libre halógenos (100 m)',
              referencia: 'OBR-CAB-25',
              barcode: '8412345000035',
              cantidadEsperada: 10,
              unidad: 'rollos',
              precioUnitario: 45.00,
              obraId: 'obra-serrano',
              oficio: 'Electricidad',
              cantidadRecibida: 10,
              cantidadFacturada: 10,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            },
            {
              id: 'line-obr-3',
              descripcion: 'Tubo multicapa 20 mm rollo 50 m',
              referencia: 'OBR-TUB-20',
              barcode: '8412345000042',
              cantidadEsperada: 3,
              unidad: 'rollos',
              precioUnitario: 70.00,
              obraId: 'obra-serrano',
              oficio: 'Fontanería',
              cantidadRecibida: 3,
              cantidadFacturada: 3,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            }
          ]
        },
        {
          id: 'comp-getafe-elec',
          proveedor: 'Suministros Eléctricos Madrid',
          fecha: '2026-12-09',
          estado: 'pendiente_recibir',
          notas: 'Entrega programada para la nave de Getafe. Falta recibir factura.',
          createdBy: 'usr-david',
          createdAt: '2026-12-09T10:05:00Z',
          albaranDocId: 'doc-alb-0155',
          facturaDocId: null,
          ivaRate: 21,
          lines: [
            {
              id: 'line-get-1',
              descripcion: 'Cuadro eléctrico superficie 24 módulos IP65',
              referencia: 'SEM-CUAD-24',
              barcode: '8412345000059',
              cantidadEsperada: 2,
              unidad: 'uds',
              precioUnitario: 140.00,
              obraId: 'obra-getafe',
              oficio: 'Electricidad',
              cantidadRecibida: 0,
              cantidadFacturada: null,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            },
            {
              id: 'line-get-2',
              descripcion: 'Cable manguera RZ1-K 3x2,5 mm²',
              referencia: 'SEM-MANG-325',
              barcode: '8412345000066',
              cantidadEsperada: 120,
              unidad: 'm',
              precioUnitario: 3.00,
              obraId: 'obra-getafe',
              oficio: 'Electricidad',
              cantidadRecibida: 0,
              cantidadFacturada: null,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            }
          ]
        },
        {
          id: 'comp-pozuelo-bigmat',
          proveedor: 'BigMat Cámara',
          fecha: '2026-12-06',
          estado: 'parcial',
          notas: 'Factura recibida en Chalet Pozuelo con 3 cajas de azulejo pendientes y 1 línea sin asignar.',
          createdBy: 'usr-carlos',
          createdAt: '2026-12-06T16:40:00Z',
          albaranDocId: null,
          facturaDocId: 'doc-fac-0774',
          ivaRate: 21,
          lines: [
            {
              id: 'line-poz-1',
              descripcion: 'Azulejo porcelánico rectificado 60x60 beige',
              referencia: 'BM-AZ-60',
              barcode: '8412345000073',
              cantidadEsperada: 15,
              unidad: 'cajas',
              precioUnitario: 58.00,
              obraId: 'obra-pozuelo',
              oficio: 'Albañilería',
              cantidadRecibida: 12,
              cantidadFacturada: 15,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            },
            {
              id: 'line-poz-2',
              descripcion: 'Válvula de corte esfera 1/2" latón',
              referencia: 'BM-VAL-12',
              barcode: '8412345000080',
              cantidadEsperada: 10,
              unidad: 'uds',
              precioUnitario: 18.50,
              obraId: 'obra-pozuelo',
              oficio: 'Fontanería',
              cantidadRecibida: 10,
              cantidadFacturada: 10,
              pendienteRevision: false,
              ocrConfidence: 'alta'
            },
            {
              id: 'line-poz-3',
              descripcion: 'Silicona neutra profesional blanca (caja 12 uds)',
              referencia: 'BM-SIL-12',
              barcode: '8412345000097',
              cantidadEsperada: 4,
              unidad: 'cajas',
              precioUnitario: 60.00,
              obraId: 'obra-pozuelo',
              oficio: null,
              cantidadRecibida: 4,
              cantidadFacturada: 4,
              pendienteRevision: true,
              ocrConfidence: 'revisar'
            }
          ]
        }
      ],
      recepciones: [
        {
          id: 'rec-001',
          compraId: 'comp-obramat-mix',
          obraId: 'obra-serrano',
          fecha: '2026-12-03',
          tipo: 'completa',
          recibidoPor: 'usr-miguel',
          createdAt: '2026-12-03T11:00:00Z',
          notas: 'Todo descargado en buen estado en portal Serrano 42.',
          fotoDataUrl: SEED_MAT_001_IMG,
          fotos: [SEED_MAT_001_IMG],
          items: [
            { lineId: 'line-obr-1', descripcion: 'Cemento cola flexible C2TE S1 25 kg', cantidadRecibidaAhora: 20, cantidadEsperada: 20, unidad: 'sacos' },
            { lineId: 'line-obr-2', descripcion: 'Rollo cable H07Z1-K 2,5 mm² libre halógenos (100 m)', cantidadRecibidaAhora: 10, cantidadEsperada: 10, unidad: 'rollos' },
            { lineId: 'line-obr-3', descripcion: 'Tubo multicapa 20 mm rollo 50 m', cantidadRecibidaAhora: 3, cantidadEsperada: 3, unidad: 'rollos' }
          ]
        },
        {
          id: 'rec-002',
          compraId: 'comp-pozuelo-bigmat',
          obraId: 'obra-pozuelo',
          fecha: '2026-12-07',
          tipo: 'parcial',
          recibidoPor: 'usr-carlos',
          createdAt: '2026-12-07T09:45:00Z',
          notas: 'Faltaron 3 cajas de porcelánico en el palé.',
          fotoDataUrl: SEED_MAT_002_IMG,
          fotos: [SEED_MAT_002_IMG],
          items: [
            { lineId: 'line-poz-1', descripcion: 'Azulejo porcelánico rectificado 60x60 beige', cantidadRecibidaAhora: 12, cantidadEsperada: 15, unidad: 'cajas' },
            { lineId: 'line-poz-2', descripcion: 'Válvula de corte esfera 1/2" latón', cantidadRecibidaAhora: 10, cantidadEsperada: 10, unidad: 'uds' },
            { lineId: 'line-poz-3', descripcion: 'Silicona neutra profesional blanca (caja 12 uds)', cantidadRecibidaAhora: 4, cantidadEsperada: 4, unidad: 'cajas' }
          ]
        }
      ],
      pendientes: [
        {
          id: 'pend-poz-azulejo',
          tipo: 'pendiente_recibir',
          estado: 'abierto',
          obraId: 'obra-pozuelo',
          oficio: 'Albañilería',
          material: 'Azulejo porcelánico rectificado 60x60 beige',
          cantidadPendiente: 3,
          cantidadOriginal: 3,
          unidad: 'cajas',
          comunicadoPor: 'usr-carlos',
          fechaComunicacion: '2026-12-07T09:45:00Z',
          compraId: 'comp-pozuelo-bigmat',
          compraLineId: 'line-poz-1',
          fechaPrevistaEntrega: '2026-12-12',
          justificanteRef: 'FAC-2026-0774',
          justificanteDocId: 'doc-fac-0774',
          fotoDataUrl: null,
          notas: 'Ya facturado en BigMat. El proveedor repone las 3 cajas el sábado.',
          leidoPorCompras: true,
          cerradoPor: null,
          cerradoAt: null
        },
        {
          id: 'pend-serrano-codos',
          tipo: 'pendiente_comprar',
          estado: 'abierto',
          obraId: 'obra-serrano',
          oficio: 'Fontanería',
          material: 'Codos multicapa 20 mm prensa (90°)',
          cantidadPendiente: 12,
          cantidadOriginal: 12,
          unidad: 'uds',
          comunicadoPor: 'usr-miguel',
          fechaComunicacion: '2026-12-09T14:20:00Z',
          compraId: null,
          compraLineId: null,
          fechaPrevistaEntrega: null,
          justificanteRef: null,
          justificanteDocId: null,
          fotoDataUrl: null,
          notas: 'Necesarios para cerrar la bajante del baño principal.',
          leidoPorCompras: false,
          cerradoPor: null,
          cerradoAt: null
        }
      ],
      notificaciones: [
        {
          id: 'notif-1',
          paraPermiso: 'canBuy',
          obraId: 'obra-serrano',
          mensaje: 'Miguel Ángel Torres comunicó falta: 12 uds de Codos multicapa 20 mm prensa (Reforma Serrano 42)',
          fecha: '2026-12-09T14:20:00Z',
          leida: false,
          pendienteId: 'pend-serrano-codos'
        }
      ],
      historial: [
        {
          id: 'hist-1',
          timestamp: '2026-12-03T09:15:00Z',
          userId: 'usr-david',
          userName: 'David Navarro',
          accion: 'Albarán registrado',
          entidadTipo: 'compra',
          entidadId: 'comp-obramat-mix',
          obraId: 'obra-serrano',
          detalle: 'Albarán ALB-2026-0118 (Obramat Madrid Sur) — 3 líneas asignadas'
        },
        {
          id: 'hist-2',
          timestamp: '2026-12-03T11:00:00Z',
          userId: 'usr-miguel',
          userName: 'Miguel Ángel Torres',
          accion: 'Recepción completa',
          entidadTipo: 'recepcion',
          entidadId: 'rec-001',
          obraId: 'obra-serrano',
          detalle: 'Todo recibido en Reforma Serrano 42 (Obramat Madrid Sur)'
        },
        {
          id: 'hist-3',
          timestamp: '2026-12-05T11:20:00Z',
          userId: 'usr-david',
          userName: 'David Navarro',
          accion: 'Factura vinculada a albarán',
          entidadTipo: 'documento',
          entidadId: 'doc-fac-0891',
          obraId: 'obra-serrano',
          detalle: 'FAC-2026-0891 (980,00 € sin IVA / 1.185,80 € con IVA) vinculada a ALB-2026-0118 sin duplicar cantidades'
        },
        {
          id: 'hist-4',
          timestamp: '2026-12-07T09:45:00Z',
          userId: 'usr-carlos',
          userName: 'Carlos Ruiz',
          accion: 'Recepción parcial',
          entidadTipo: 'recepcion',
          entidadId: 'rec-002',
          obraId: 'obra-pozuelo',
          detalle: 'Recibidas 12 de 15 cajas de Azulejo porcelánico. Quedan 3 pendientes de recibir.'
        },
        {
          id: 'hist-5',
          timestamp: '2026-12-08T08:30:00Z',
          userId: 'usr-david',
          userName: 'David Navarro',
          accion: 'Albarán registrado',
          entidadTipo: 'compra',
          entidadId: 'comp-cemento-20',
          obraId: 'obra-serrano',
          detalle: 'ALB-2026-0142 (Leroy Merlin Pro): 20 sacos Cemento Portland 25 kg'
        },
        {
          id: 'hist-6',
          timestamp: '2026-12-09T14:20:00Z',
          userId: 'usr-miguel',
          userName: 'Miguel Ángel Torres',
          accion: 'Falta comunicada',
          entidadTipo: 'pendiente',
          entidadId: 'pend-serrano-codos',
          obraId: 'obra-serrano',
          detalle: 'Faltan 12 uds de Codos multicapa 20 mm prensa (Fontanería)'
        }
      ]
    };
  }

  // Sample OCR documents users can test in 1 tap from mobile without photographing a physical paper
  const SAMPLE_OCR_TEMPLATES = [
    {
      id: 'tpl-mixta-fac',
      label: 'Factura mixta (Cemento + Cable) — Obramat',
      tipo: 'factura',
      proveedor: 'Obramat Madrid Sur',
      numero: 'FAC-2026-0945',
      fecha: '2026-12-10',
      ivaRate: 21,
      fileName: 'foto_factura_obramat_0945.jpg',
      lines: [
        {
          descripcion: 'Cemento gris CEM II 25 kg',
          referencia: 'OBR-CEM-01',
          barcode: '8412345000110',
          cantidad: 15,
          unidad: 'sacos',
          precioUnitario: 5.50,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        },
        {
          descripcion: 'Cable unipolar 2,5 mm² azul 100 m',
          referencia: 'OBR-CAB-25A',
          barcode: '8412345000127',
          cantidad: 4,
          unidad: 'rollos',
          precioUnitario: 42.00,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        },
        {
          descripcion: 'Tornillería variada caja (lectura borrosa)',
          referencia: '',
          barcode: '',
          cantidad: 2,
          unidad: 'cajas',
          precioUnitario: null,
          pendienteRevision: true,
          ocrConfidence: 'revisar'
        }
      ]
    },
    {
      id: 'tpl-fac-leroy-link',
      label: 'Factura de Leroy Merlin para vincular al albarán de 20 sacos',
      tipo: 'factura',
      proveedor: 'Leroy Merlin Pro',
      numero: 'FAC-2026-1102',
      fecha: '2026-12-10',
      ivaRate: 21,
      fileName: 'factura_leroy_1102.pdf',
      suggestedCompraId: 'comp-cemento-20',
      lines: [
        {
          descripcion: 'Saco Cemento Portland CEM II 25 kg',
          referencia: 'LM-CEM-25',
          barcode: '8412345000011',
          cantidad: 20,
          unidad: 'sacos',
          precioUnitario: 5.40,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        }
      ]
    },
    {
      id: 'tpl-dup-fac',
      label: 'Factura duplicada (FAC-2026-0891 Obramat) — prueba aviso',
      tipo: 'factura',
      proveedor: 'Obramat Madrid Sur',
      numero: 'FAC-2026-0891',
      fecha: '2026-12-05',
      ivaRate: 21,
      fileName: 'factura_obramat_0891_copia.pdf',
      lines: [
        {
          descripcion: 'Cemento cola flexible C2TE S1 25 kg',
          referencia: 'OBR-CC-25',
          barcode: '8412345000028',
          cantidad: 20,
          unidad: 'sacos',
          precioUnitario: 16.00,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        }
      ]
    },
    {
      id: 'tpl-albaran-font',
      label: 'Albarán nuevo Fontanería (sin precios todavía)',
      tipo: 'albaran',
      proveedor: 'Saltoki Madrid',
      numero: 'ALB-2026-0209',
      fecha: '2026-12-10',
      ivaRate: 21,
      fileName: 'albaran_saltoki_0209.jpg',
      lines: [
        {
          descripcion: 'Grifo monomando lavabo cromado',
          referencia: 'SLT-GRF-01',
          barcode: '8412345000202',
          cantidad: 4,
          unidad: 'uds',
          precioUnitario: null,
          pendienteRevision: true,
          ocrConfidence: 'media'
        },
        {
          descripcion: 'Tubo PVC desagüe Ø40 mm barra 3 m',
          referencia: 'SLT-PVC-40',
          barcode: '8412345000219',
          cantidad: 8,
          unidad: 'barras',
          precioUnitario: null,
          pendienteRevision: false,
          ocrConfidence: 'alta'
        }
      ]
    }
  ];

  return {
    createInitialState: createInitialState,
    SAMPLE_OCR_TEMPLATES: SAMPLE_OCR_TEMPLATES
  };
}));
