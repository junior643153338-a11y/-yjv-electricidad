/* PDF del presupuesto con jsPDF (se genera en el propio iPhone). */
(function () {
  function eur(n) { return YJV.fmtEUR(n); }
  function build(q, cli, cfg) {
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 18, W = 210, M = 15;
    var c = q.calc, fecha = new Date(q.creado || Date.now());
    doc.setFillColor(11, 92, 171); doc.rect(0, 0, W, 8, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(cfg.empresa || 'YJV Clima y Confort', M, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    [cfg.direccion, [cfg.telefono, cfg.email].filter(Boolean).join(' · '), cfg.cif ? 'CIF: ' + cfg.cif : ''].filter(Boolean).forEach(function (l) { y += 5; doc.text(l, M, y); });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('PRESUPUESTO', W - M, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text('Nº ' + (q.numero || '-') + (q.version > 1 ? ' (rev. ' + q.version + ')' : ''), W - M, 23, { align: 'right' });
    doc.text('Fecha: ' + fecha.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }), W - M, 28, { align: 'right' });
    doc.text('Válido ' + (cfg.validezDias || 30) + ' días', W - M, 33, { align: 'right' });
    y = Math.max(y, 33) + 10;
    doc.setDrawColor(220); doc.setFillColor(245, 247, 250); doc.roundedRect(M, y, W - 2 * M, 22, 2, 2, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Cliente', M + 4, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.text([q.clienteNombre || '', [cli && cli.direccion, cli && cli.telefono].filter(Boolean).join(' · '), q.email || ''].filter(Boolean), M + 4, y + 11);
    y += 30;
    var cols = [M, 120, 145, 170, W - M];
    doc.setFillColor(11, 92, 171); doc.rect(M, y - 5, W - 2 * M, 8, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold');
    doc.text('Concepto', cols[0] + 2, y); doc.text('Cant.', cols[2] - 2, y, { align: 'right' }); doc.text('Precio', cols[3] - 2, y, { align: 'right' }); doc.text('Importe', cols[4] - 2, y, { align: 'right' });
    doc.setTextColor(0); doc.setFont('helvetica', 'normal'); y += 8;
    c.lineas.forEach(function (l) {
      var txt = doc.splitTextToSize(l.concepto, 100);
      doc.text(txt, cols[0] + 2, y);
      doc.text(String(l.cantidad).replace('.', ',') + ' ' + l.unidad, cols[2] - 2, y, { align: 'right' });
      doc.text(l.tipo === 'incluido' ? 'incluido' : eur(l.precio), cols[3] - 2, y, { align: 'right' });
      doc.text(l.tipo === 'incluido' ? '-' : eur(l.importe), cols[4] - 2, y, { align: 'right' });
      y += 5 * txt.length + 2; doc.setDrawColor(230); doc.line(M, y - 4, W - M, y - 4);
    });
    y += 4;
    var tot = [['Suma', eur(c.bruto)]];
    if (c.descuento) tot.push(['Descuento', '- ' + eur(c.descuento)]);
    tot.push(['Base imponible', eur(c.base)], ['IVA ' + c.iva + ' %', eur(c.cuotaIva)]);
    tot.forEach(function (t) { doc.text(t[0], 150, y, { align: 'right' }); doc.text(t[1], W - M - 2, y, { align: 'right' }); y += 6; });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('TOTAL', 150, y + 1, { align: 'right' }); doc.text(eur(c.total), W - M - 2, y + 1, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); y += 14;
    var notas = ['Precios en euros. Metros de tubería incluidos según la instalación; los metros adicionales se cobran aparte.', cfg.garantia || ''].filter(Boolean);
    doc.text(doc.splitTextToSize(notas.join(' '), W - 2 * M), M, y);
    doc.setTextColor(150); doc.text('Generado con YJV Gestión (versión de prueba)', M, 288);
    var filename = 'Presupuesto-' + (q.numero || q.id) + '-' + (q.clienteNombre || '').replace(/[^\wÁÉÍÓÚáéíóúñÑ]+/g, '-') + '.pdf';
    var dataUri = doc.output('datauristring');
    return { doc: doc, blob: doc.output('blob'), base64: dataUri.split(',')[1], filename: filename };
  }
  window.YJVPDF = { build: build };
})();
