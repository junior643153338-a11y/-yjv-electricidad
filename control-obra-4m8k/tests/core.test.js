const test = require('node:test');
const assert = require('node:assert/strict');

const Seed = require('../seed.js');
const Core = require('../core.js');

test('Caso 1: Recepción parcial 18 de 20 sacos -> 2 pendientes de recibir -> 2 restantes cierran el pendiente sin duplicar', () => {
  const state = Seed.createInitialState();
  const miguel = Core.getUser(state, 'usr-miguel'); // Oficial en Reforma Serrano 42
  const david = Core.getUser(state, 'usr-david');   // Compras + Obra

  // Día 1: Miguel recibe 18 de 20 sacos de cemento (comp-cemento-20)
  Core.registerReception(state, miguel, 'comp-cemento-20', [
    { lineId: 'line-cem-20', cantidadRecibidaAhora: 18 }
  ], { fecha: '2026-12-10', notas: 'Faltan 2 sacos en el palé', markShortage: true });

  const compra = state.compras.find((c) => c.id === 'comp-cemento-20');
  assert.equal(compra.estado, 'parcial');
  assert.equal(compra.lines[0].cantidadRecibida, 18);

  // Compras ve 2 pendientes de recibir (NO pendiente de comprar)
  const pendsDavid = Core.getVisiblePendientes(state, david).filter((p) => p.compraLineId === 'line-cem-20');
  assert.equal(pendsDavid.length, 1);
  assert.equal(pendsDavid[0].tipo, 'pendiente_recibir');
  assert.equal(pendsDavid[0].estado, 'abierto');
  assert.equal(pendsDavid[0].cantidadPendiente, 2);

  // Día 2: David recibe los 2 sacos restantes
  Core.registerReception(state, david, 'comp-cemento-20', [
    { lineId: 'line-cem-20', cantidadRecibidaAhora: 2 }
  ], { fecha: '2026-12-11', notas: 'Llegan los 2 sacos que faltaban' });

  assert.equal(compra.lines[0].cantidadRecibida, 20); // No duplica la primera entrega
  assert.equal(compra.estado, 'recibido');
  assert.equal(pendsDavid[0].estado, 'cerrado');
  assert.equal(pendsDavid[0].cantidadPendiente, 0);
  assert.equal(pendsDavid[0].cerradoPor, 'usr-david');
});

test('Caso 2: Electricista comunica «Faltan 10 enchufes» -> Compras marca comprado -> sigue abierto hasta recepción', () => {
  const state = Seed.createInitialState();
  const lucia = Core.getUser(state, 'usr-lucia'); // Electricista en Serrano 42 y Getafe
  const david = Core.getUser(state, 'usr-david'); // Compras + Obra

  const pend = Core.reportAdHocShortage(state, lucia, {
    obraId: 'obra-serrano',
    material: 'Enchufes Schuko blancos',
    cantidad: 10,
    unidad: 'uds',
    notas: 'Faltan 10 enchufes para el salón'
  });

  assert.equal(pend.tipo, 'pendiente_comprar');
  assert.equal(pend.oficio, 'Electricidad'); // Sugerido automáticamente
  assert.equal(pend.estado, 'abierto');
  assert.equal(pend.comunicadoPor, 'usr-lucia');

  // Encargado de compras los marca como comprados
  const res = Core.markPendingAsBought(state, david, pend.id, {
    proveedor: 'Suministros Eléctricos Madrid',
    justificanteRef: 'PED-2026-991',
    fechaPrevistaEntrega: '2026-12-12',
    precioUnitario: 4.50
  });

  assert.equal(pend.tipo, 'pendiente_recibir');
  assert.equal(pend.estado, 'abierto'); // Sigue abierto hasta recepción
  assert.equal(pend.justificanteRef, 'PED-2026-991');
  assert.ok(res.compra.id);

  // Recepción parcial de 6 enchufes -> siguen 4 pendientes
  Core.registerReception(state, lucia, res.compra.id, [
    { lineId: res.compra.lines[0].id, cantidadRecibidaAhora: 6 }
  ], { fecha: '2026-12-12', markShortage: true });

  assert.equal(pend.estado, 'abierto');
  assert.equal(pend.cantidadPendiente, 4);

  // Recepción de los 4 restantes -> se cierra
  Core.registerReception(state, lucia, res.compra.id, [
    { lineId: res.compra.lines[0].id, cantidadRecibidaAhora: 4 }
  ], { fecha: '2026-12-13' });

  assert.equal(pend.estado, 'cerrado');
  assert.equal(pend.cantidadPendiente, 0);
});

test('Caso 3: Factura mixta reparte gasto entre albañilería y electricidad; vincular a albarán no duplica; avisa duplicados', () => {
  const state = Seed.createInitialState();
  const david = Core.getUser(state, 'usr-david');
  const carlos = Core.getUser(state, 'usr-carlos');

  // A) Factura mixta con cemento (Albañilería) y cable (Electricidad)
  const mix = Core.confirmDocumentPurchase(state, david, {
    tipo: 'factura',
    proveedor: 'Obramat Madrid Sur',
    numero: 'FAC-2026-0999',
    fecha: '2026-12-10',
    ivaRate: 21,
    lines: [
      {
        descripcion: 'Cemento gris CEM II 25 kg',
        cantidad: 10,
        unidad: 'sacos',
        precioUnitario: 6.00,
        obraId: 'obra-serrano',
        oficio: Core.suggestOficio('Cemento gris CEM II 25 kg', state.oficios)
      },
      {
        descripcion: 'Cable unipolar 2,5 mm²',
        cantidad: 2,
        unidad: 'rollos',
        precioUnitario: 50.00,
        obraId: 'obra-serrano',
        oficio: Core.suggestOficio('Cable unipolar 2,5 mm²', state.oficios)
      }
    ]
  });

  assert.equal(mix.compra.lines[0].oficio, 'Albañilería');
  assert.equal(mix.compra.lines[1].oficio, 'Electricidad');

  const metricsBeforeLink = Core.getDashboardMetrics(state, carlos, { obraId: 'obra-serrano' });
  const serranoBefore = metricsBeforeLink.byObra[0];
  // Seed already had FAC-2026-0891 (Albañilería 320, Electricidad 450, Fontanería 210)
  // + new FAC-2026-0999 (Albañilería 60, Electricidad 100)
  assert.equal(serranoBefore.byOficio['Albañilería'].sinIva, 380);
  assert.equal(serranoBefore.byOficio['Electricidad'].sinIva, 550);
  assert.equal(serranoBefore.byOficio['Fontanería'].sinIva, 210);

  // B) Vincular factura posterior al albarán existente comp-cemento-20 (20 sacos x 5.40 € = 108 € sin IVA)
  const comprasCountBefore = state.compras.length;
  const linked = Core.confirmDocumentPurchase(state, david, {
    tipo: 'factura',
    proveedor: 'Leroy Merlin Pro',
    numero: 'FAC-2026-1102',
    fecha: '2026-12-10',
    ivaRate: 21,
    linkedCompraId: 'comp-cemento-20',
    lines: [
      {
        descripcion: 'Saco Cemento Portland CEM II 25 kg',
        referencia: 'LM-CEM-25',
        cantidad: 20,
        unidad: 'sacos',
        precioUnitario: 5.40,
        obraId: 'obra-serrano',
        oficio: 'Albañilería'
      }
    ]
  });

  assert.equal(linked.linked, true);
  assert.equal(state.compras.length, comprasCountBefore); // No duplicó compra
  assert.equal(linked.compra.lines.length, 1);            // No duplicó línea
  assert.equal(linked.compra.lines[0].cantidadEsperada, 20); // No duplicó cantidad (sigue 20, no 40)

  const metricsAfterLink = Core.getDashboardMetrics(state, carlos, { obraId: 'obra-serrano' });
  assert.equal(metricsAfterLink.byObra[0].byOficio['Albañilería'].sinIva, 488); // 380 + 108 exactos

  // C) Aviso de factura duplicada (mismo proveedor + mismo número)
  assert.throws(() => {
    Core.confirmDocumentPurchase(state, david, {
      tipo: 'factura',
      proveedor: 'Leroy Merlin Pro',
      numero: 'FAC-2026-1102',
      fecha: '2026-12-10',
      lines: [{ descripcion: 'Cemento', cantidad: 1, unidad: 'sacos', precioUnitario: 5, obraId: 'obra-serrano', oficio: 'Albañilería' }]
    });
  }, (err) => err.code === 'DUPLICATE_INVOICE');
});

test('Caso 4: Cuenta combinada Compras+Obra opera en ambos flujos; empleado sin acceso a una obra no puede ver datos ni documentos', () => {
  const state = Seed.createInitialState();
  const david = Core.getUser(state, 'usr-david');   // Compras + Recepción (Serrano y Getafe)
  const miguel = Core.getUser(state, 'usr-miguel'); // Solo Recepción en Serrano 42

  // David puede comprar y recibir en sus obras
  const res = Core.confirmDocumentPurchase(state, david, {
    tipo: 'albaran',
    proveedor: 'BigMat',
    numero: 'ALB-2026-888',
    fecha: '2026-12-10',
    lines: [{ descripcion: 'Mortero seco 25kg', cantidad: 5, unidad: 'sacos', precioUnitario: 4, obraId: 'obra-serrano', oficio: 'Albañilería' }]
  });
  const rec = Core.registerReception(state, david, res.compra.id, [
    { lineId: res.compra.lines[0].id, cantidadRecibidaAhora: 5 }
  ]);
  assert.equal(rec.tipo, 'completa');

  // Miguel NO tiene acceso a Chalet Pozuelo ni a Nave Getafe
  const miguelObras = Core.getVisibleObras(state, miguel).map((o) => o.id);
  assert.deepEqual(miguelObras, ['obra-serrano']);

  const miguelDocs = Core.getVisibleDocumentos(state, miguel).map((d) => d.id);
  assert.ok(!miguelDocs.includes('doc-fac-0774')); // Factura de Chalet Pozuelo oculta
  assert.ok(!miguelDocs.includes('doc-alb-0155')); // Albarán de Nave Getafe oculto

  // Intento directo de abrir documento de obra no asignada -> FORBIDDEN_DOC
  assert.throws(() => {
    Core.getDocumentById(state, miguel, 'doc-fac-0774');
  }, (err) => err.code === 'FORBIDDEN_DOC');

  // Intento directo de recibir material en obra no asignada -> FORBIDDEN_OBRA
  assert.throws(() => {
    Core.registerReception(state, miguel, 'comp-pozuelo-bigmat', [
      { lineId: 'line-poz-1', cantidadRecibidaAhora: 3 }
    ]);
  }, (err) => err.code === 'FORBIDDEN_OBRA');

  // Intento de entrar al Panel del Jefe sin ser admin -> FORBIDDEN_ROLE
  assert.throws(() => {
    Core.getDashboardMetrics(state, miguel);
  }, (err) => err.code === 'FORBIDDEN_ROLE');
});

test('Caso 5: OCR de texto de foto de factura y guardado de fotos de factura y materiales', () => {
  const state = Seed.createInitialState();
  const david = Core.getUser(state, 'usr-david');

  const sampleOcr = [
    'OBRAMAT MADRID SUR',
    'Factura Nº: FAC-2026-4410',
    'Fecha: 10/12/2026',
    '20 sacos Cemento Portland 25kg 5,40 €',
    '4 rollos Cable 2,5mm libre halogenos 42,00 €',
    'IVA 21%'
  ].join('\n');

  const draft = Core.parseOcrText(sampleOcr, 'foto_camara.jpg', 'obra-serrano', state.oficios);
  assert.equal(draft.tipo, 'factura');
  assert.equal(draft.proveedor, 'Obramat');
  assert.equal(draft.numero, 'FAC-2026-4410');
  assert.equal(draft.fecha, '2026-12-10');
  assert.equal(draft.ivaRate, 21);
  assert.equal(draft.lines.length, 2);
  assert.equal(draft.lines[0].oficio, 'Albañilería');
  assert.equal(draft.lines[1].oficio, 'Electricidad');

  const saved = Core.confirmDocumentPurchase(state, david, {
    tipo: draft.tipo,
    proveedor: draft.proveedor,
    numero: draft.numero,
    fecha: draft.fecha,
    ivaRate: draft.ivaRate,
    fileName: draft.fileName,
    fotos: ['data:image/jpeg;base64,AAA', 'data:image/jpeg;base64,BBB'],
    lines: draft.lines
  });
  assert.equal(saved.documento.fotos.length, 2);
  assert.equal(saved.documento.fileDataUrl, 'data:image/jpeg;base64,AAA');

  const rec = Core.registerReception(state, david, saved.compra.id, [
    { lineId: saved.compra.lines[0].id, cantidadRecibidaAhora: 20 },
    { lineId: saved.compra.lines[1].id, cantidadRecibidaAhora: 4 }
  ], {
    fotos: ['data:image/jpeg;base64,MAT1', 'data:image/jpeg;base64,MAT2']
  });
  assert.equal(rec.fotos.length, 2);
  assert.equal(rec.fotoDataUrl, 'data:image/jpeg;base64,MAT1');
});

test('Caso 6: Compra en curso + cruce automático de factura contra pedidos del personal calcula faltantes y avisa a Compras', () => {
  const state = Seed.createInitialState();
  const miguel = Core.getUser(state, 'usr-miguel');
  const elena = Core.getUser(state, 'usr-elena');

  const reqEnchufes = Core.reportAdHocShortage(state, miguel, {
    obraId: 'obra-serrano',
    oficio: 'Electricidad',
    material: 'Enchufes Schuko blancos',
    cantidad: 10,
    unidad: 'uds',
    urgencia: 'urgente'
  });

  // Put both the new Enchufes request and existing Codos request into "Compra en curso"
  const codosPend = state.pendientes.find((p) => p.obraId === 'obra-serrano' && p.tipo === 'pendiente_comprar' && p.material.toLowerCase().includes('codos'));
  Core.setPendingInProgress(state, elena, reqEnchufes.id, true);
  if (codosPend) Core.setPendingInProgress(state, elena, codosPend.id, true);
  assert.equal(reqEnchufes.compraEnCurso, true);

  const notifsBefore = state.notificaciones.length;

  // Upload invoice with only 6 of the 10 Enchufes (and NO Codos)
  const res = Core.confirmDocumentPurchase(state, elena, {
    tipo: 'factura',
    proveedor: 'Suministros Eléctricos Madrid',
    numero: 'FAC-2026-9901',
    fecha: '2026-12-10',
    ivaRate: 21,
    lines: [
      { descripcion: 'Enchufes Schuko', cantidad: 6, unidad: 'uds', precioUnitario: 4.5, obraId: 'obra-serrano', oficio: 'Electricidad' }
    ]
  });

  // Enchufes must remain pendiente_comprar with 4 remaining
  assert.equal(reqEnchufes.tipo, 'pendiente_comprar');
  assert.equal(reqEnchufes.cantidadPendiente, 4);
  assert.equal(res.reconciliation.faltantesPorComprar.length, 1);
  assert.equal(res.reconciliation.faltantesPorComprar[0].cantidadFaltante, 4);

  // Codos was in progress and NOT in the invoice -> flagged in sinIncluirEnFactura
  if (codosPend) {
    assert.equal(res.reconciliation.sinIncluirEnFactura.length, 1);
  }

  // Notifications were generated for Compras
  assert.ok(state.notificaciones.length > notifsBefore);
});


