(() => {
  "use strict";

  const STORAGE_KEY = "yjv_oficina_3d_demo_v1";
  const TODAY = new Date().toISOString().slice(0, 10);
  const TOMORROW = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const ROOM_META = {
    recepcion: { title: "Recepción", eyebrow: "SALA 01 · SOLICITUDES NUEVAS · DEMO" },
    presupuestos: { title: "Presupuestos", eyebrow: "SALA 02 · BORRADORES, ENVIADOS Y ACEPTADOS · DEMO" },
    agenda: { title: "Agenda", eyebrow: "SALA 03 · VISITAS DE HOY E INSTALACIONES · DEMO" },
    taller: { title: "Taller", eyebrow: "SALA 04 · TRABAJOS, MATERIALES Y FOTOS · DEMO" },
    cobros: { title: "Cobros", eyebrow: "SALA 05 · ANTICIPOS, PAGOS Y SALDO PENDIENTE · DEMO" }
  };

  function seedState() {
    return {
      // Haier 2x1 flagship test case stage: "reception" | "draft" | "accepted" | "scheduled" | "done"
      haierStage: "reception",
      leads: [
        {
          id: "SOL-HAIER-2X1",
          isHaierCase: true,
          client: "Alejandro Ruiz (Demo)",
          zone: "Barrio del Pilar, Madrid",
          equipment: "Instalación Haier 2×1 (salón + dormitorio)",
          channel: "Solicitud web (Demo)",
          status: "Pendiente",
          notes: "Quiere instalar multisplit Haier 2×1 con unidad exterior en balcón. Pide presupuesto cerrado."
        },
        {
          id: "SOL-DEMO-102",
          isHaierCase: false,
          client: "Beatriz Navarro (Demo)",
          zone: "Chamartín, Madrid",
          equipment: "Revisión split 1×1 salón",
          channel: "Teléfono (Demo)",
          status: "Pendiente",
          notes: "Consulta limpieza de filtros antes del verano."
        }
      ],
      quotes: [
        {
          id: "PRES-DEMO-198",
          isHaierCase: false,
          client: "Carlos Vega (Demo)",
          zone: "Mirasierra, Madrid",
          title: "Instalación básica Split 1×1",
          status: "Enviado",
          date: TODAY,
          lines: [
            { desc: "Instalación básica split 1×1 (mano de obra y material estándar)", qty: 1, price: 250 }
          ]
        },
        {
          id: "PRES-DEMO-195",
          isHaierCase: false,
          client: "Marta Gómez (Demo)",
          zone: "Fuencarral, Madrid",
          title: "Mantenimiento anual conductos",
          status: "Aceptado",
          date: TODAY,
          lines: [
            { desc: "Revisión, limpieza de filtros y comprobación de presiones", qty: 1, price: 140 }
          ]
        }
      ],
      appointments: [
        {
          id: "CITA-DEMO-01",
          isHaierCase: false,
          client: "Marta Gómez (Demo)",
          zone: "Fuencarral, Madrid",
          title: "Mantenimiento anual conductos",
          date: TODAY,
          slot: "10:00 – 12:00",
          status: "Confirmada"
        }
      ],
      workshopJobs: [
        {
          id: "TAL-DEMO-01",
          isHaierCase: false,
          client: "Marta Gómez (Demo)",
          title: "Mantenimiento anual conductos",
          date: TODAY,
          status: "En curso",
          materials: [
            { name: "Limpiador antibacterias evaporador", done: true },
            { name: "Manómetro y termómetro digital", done: true },
            { name: "Filtros de repuesto G4", done: false }
          ],
          photos: ["interior", "exterior", "tuberia"]
        }
      ],
      payments: [
        {
          id: "COB-DEMO-01",
          isHaierCase: false,
          client: "Marta Gómez (Demo)",
          concept: "Mantenimiento anual conductos (PRES-DEMO-195)",
          total: 169.40,
          advance: 50.00,
          paid: 50.00,
          status: "Anticipo recibido"
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.leads)) return seedState();
      return parsed;
    } catch {
      return seedState();
    }
  }

  let state = loadState();
  let selectedRoom = null;
  let activeQuoteId = null;
  let quoteFilter = "Todos";
  let flashes = {};
  let camera = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function euro(n) {
    return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(Number(n) || 0);
  }

  function quoteTotals(q) {
    const net = (q.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
    const vat = +(net * 0.21).toFixed(2);
    const total = +(net + vat).toFixed(2);
    return { net, vat, total };
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2900);
  }

  function flashRoom(roomKey) {
    flashes[roomKey] = true;
    renderOffice3D();
    setTimeout(() => {
      delete flashes[roomKey];
      renderOffice3D();
    }, 2300);
  }

  function pulseKPI(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const pill = el.closest(".kpi-pill");
    if (!pill) return;
    pill.classList.remove("pulse-kpi");
    void pill.offsetWidth;
    pill.classList.add("pulse-kpi");
  }

  /* ==================== SAMPLE ILLUSTRATION PHOTOS FOR TALLER ==================== */
  function samplePhotoSVG(kind) {
    if (kind === "interior") {
      return `
        <svg viewBox="0 0 220 135" xmlns="http://www.w3.org/2000/svg" style="width:100%;border-radius:7px;display:block">
          <rect width="220" height="135" fill="#1b2634"/>
          <rect x="0" y="96" width="220" height="39" fill="#8f6036"/>
          <rect x="34" y="24" width="152" height="36" rx="8" fill="#e2f1fc" stroke="#7dd3fc" stroke-width="2"/>
          <line x1="46" y1="50" x2="174" y2="50" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>
          <circle cx="168" cy="36" r="3" fill="#22c55e"/>
          <text x="110" y="42" text-anchor="middle" fill="#0f172a" font-size="9" font-weight="800">HAIER 2×1 · INTERIOR (DEMO)</text>
          <path d="M70 58 Q70 76 58 84 M110 58 Q110 78 110 88 M150 58 Q150 76 162 84" stroke="#7dd3fc" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
          <text x="110" y="120" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700">Foto de ejemplo · Unidad interior</text>
        </svg>
      `;
    }
    if (kind === "exterior") {
      return `
        <svg viewBox="0 0 220 135" xmlns="http://www.w3.org/2000/svg" style="width:100%;border-radius:7px;display:block">
          <rect width="220" height="135" fill="#17202b"/>
          <rect x="44" y="24" width="128" height="78" rx="6" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
          <circle cx="92" cy="63" r="28" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
          <line x1="72" y1="63" x2="112" y2="63" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"/>
          <line x1="92" y1="43" x2="92" y2="83" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"/>
          <rect x="134" y="36" width="26" height="52" rx="3" fill="#94a3b8"/>
          <path d="M172 78 L196 78 L196 42" fill="none" stroke="#d98b4e" stroke-width="4"/>
          <text x="110" y="120" text-anchor="middle" fill="#bae6fd" font-size="9" font-weight="700">Foto de ejemplo · Unidad exterior</text>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 220 135" xmlns="http://www.w3.org/2000/svg" style="width:100%;border-radius:7px;display:block">
        <rect width="220" height="135" fill="#1c2430"/>
        <rect x="18" y="20" width="184" height="82" rx="8" fill="#263344" stroke="#38bdf8" stroke-opacity="0.4"/>
        <line x1="36" y1="44" x2="184" y2="44" stroke="#d98b4e" stroke-width="5" stroke-linecap="round"/>
        <line x1="36" y1="58" x2="184" y2="58" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
        <line x1="36" y1="72" x2="184" y2="72" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        <text x="110" y="92" text-anchor="middle" fill="#e2e8f0" font-size="8.5" font-weight="700">Tubería frigorífica 1/4" · 3/8" + Desagüe</text>
        <text x="110" y="120" text-anchor="middle" fill="#deb384" font-size="9" font-weight="700">Foto de ejemplo · Materiales y canaleta</text>
      </svg>
    `;
  }

  /* ==================== PDF GENERATOR (jsPDF) ==================== */
  function downloadSamplePDF(quote) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast("No se pudo cargar jsPDF en este navegador");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const t = quoteTotals(quote);

    doc.setFillColor(19, 26, 35);
    doc.rect(0, 0, 210, 32, "F");
    doc.setTextColor(125, 211, 252);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text("YJV Clima y Confort — Oficina 3D (DEMO)", 15, 16);
    doc.setTextColor(226, 232, 240);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text("Calle Ribadavia 31, Local 4, 28029 Madrid · Tel. 643 153 338", 15, 24);

    doc.setTextColor(192, 135, 82);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("DOCUMENTO DE EJEMPLO (DEMO) — SIN VALIDEZ FISCAL NI ENVÍO REAL", 15, 42);

    doc.setTextColor(20, 30, 42);
    doc.setFontSize(12);
    doc.text(`Presupuesto: ${quote.id}   |   Estado: ${quote.status}`, 15, 52);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.text(`Cliente: ${quote.client}`, 15, 60);
    doc.text(`Zona: ${quote.zone}   |   Fecha: ${quote.date}`, 15, 66);
    doc.text(`Concepto: ${quote.title}`, 15, 72);

    let y = 84;
    doc.setFillColor(232, 242, 252);
    doc.rect(15, y - 6, 180, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("Partida", 18, y);
    doc.text("Ud.", 135, y);
    doc.text("Precio", 152, y);
    doc.text("Importe", 176, y);

    y += 9;
    doc.setFont("helvetica", "normal");
    (quote.lines || []).forEach((l) => {
      const imp = (Number(l.qty) || 0) * (Number(l.price) || 0);
      const desc = doc.splitTextToSize(String(l.desc || ""), 112);
      doc.text(desc, 18, y);
      doc.text(String(l.qty), 137, y);
      doc.text(`${Number(l.price).toFixed(2)} €`, 152, y);
      doc.text(`${imp.toFixed(2)} €`, 176, y);
      y += Math.max(8, desc.length * 5.5 + 3);
    });

    y += 6;
    doc.setDrawColor(148, 179, 212);
    doc.line(125, y, 195, y);
    y += 7;
    doc.text("Base imponible:", 128, y);
    doc.text(`${t.net.toFixed(2)} €`, 176, y);
    y += 6;
    doc.text("IVA (21%):", 128, y);
    doc.text(`${t.vat.toFixed(2)} €`, 176, y);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.text("TOTAL:", 128, y);
    doc.text(`${t.total.toFixed(2)} €`, 176, y);

    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 100, 115);
    doc.text("Garantía de 2 años en la instalación. Archivo generado en local para la demo Oficina 3D de YJV.", 15, y);

    doc.save(`${quote.id}-demo.pdf`);
    showToast(`PDF de ejemplo descargado (${quote.id}-demo.pdf)`);
  }

  /* ==================== HUD, MISSION & 3D SYNC ==================== */
  function computeMetrics() {
    const visitsToday = state.appointments.filter(a => a.date === TODAY).length;
    const pendingQuotes = state.quotes.filter(q => q.status === "Borrador" || q.status === "Enviado").length;
    const pendingCash = state.payments.reduce((sum, p) => sum + Math.max(0, (Number(p.total) || 0) - (Number(p.paid) || 0)), 0);
    return { visitsToday, pendingQuotes, pendingCash };
  }

  function computeRoomAlerts() {
    return {
      recepcion: state.haierStage === "reception",
      presupuestos: state.haierStage === "draft",
      agenda: state.haierStage === "accepted",
      taller: state.haierStage === "scheduled",
      cobros: state.haierStage === "accepted" || state.haierStage === "scheduled"
    };
  }

  function renderHUD() {
    const m = computeMetrics();
    document.getElementById("kpiVisitsToday").textContent = String(m.visitsToday);
    document.getElementById("kpiPendingQuotes").textContent = String(m.pendingQuotes);
    document.getElementById("kpiPendingCash").textContent = euro(m.pendingCash);

    const alerts = computeRoomAlerts();
    const counts = {
      recepcion: state.leads.filter(l => l.status === "Pendiente").length,
      presupuestos: state.quotes.length,
      agenda: state.appointments.length,
      taller: state.workshopJobs.length,
      cobros: state.payments.filter(p => p.total - p.paid > 0.01).length
    };

    document.getElementById("quickRooms").innerHTML = Object.keys(ROOM_META).map((key) => {
      const dotCls = alerts[key]
        ? (key === "cobros" ? "lit-green" : (key === "recepcion" ? "lit-amber" : "lit-ice"))
        : "";
      return `
        <button type="button" class="qroom-btn ${selectedRoom === key ? "active" : ""}" data-open-room="${key}">
          <span class="qroom-dot ${dotCls}"></span>
          <span>${ROOM_META[key].title}</span>
          <span class="qroom-count">${counts[key]}</span>
        </button>
      `;
    }).join("");

    // Mission bar for Haier 2x1 demo case
    const missionMap = {
      reception: {
        tag: "Caso Haier 2×1 · 1/4",
        text: "Abre Recepción y crea el borrador editable para Alejandro Ruiz (Demo).",
        btn: "Abrir Recepción",
        room: "recepcion"
      },
      draft: {
        tag: "Caso Haier 2×1 · 2/4",
        text: "Revisa/edita el borrador en Presupuestos, descarga el PDF y simula que el cliente acepta.",
        btn: "Ir a Presupuestos",
        room: "presupuestos"
      },
      accepted: {
        tag: "Caso Haier 2×1 · 3/4",
        text: "¡Aceptado! Agenda la instalación en Agenda para actualizar Taller y Cobros.",
        btn: "Ir a Agenda",
        room: "agenda"
      },
      scheduled: {
        tag: "Caso Haier 2×1 · 4/4",
        text: "Instalación agendada. Revisa materiales/fotos en Taller y el saldo en Cobros.",
        btn: "Ver Taller",
        room: "taller"
      },
      done: {
        tag: "Caso Haier 2×1 · Completo",
        text: "Recorrido completo probado. Puedes seguir editando o reiniciar la demo arriba.",
        btn: "Ver Cobros",
        room: "cobros",
        done: true
      }
    };
    const ms = missionMap[state.haierStage] || missionMap.reception;
    document.getElementById("missionBar").innerHTML = `
      <div class="mission-pill">
        <span class="mission-step-tag ${ms.done ? "done" : ""}">${ms.tag}</span>
        <span class="mission-text">${ms.text}</span>
        <button type="button" class="mission-cta" data-open-room="${ms.room}">${ms.btn}</button>
      </div>
    `;
  }

  function renderOffice3D() {
    const alerts = computeRoomAlerts();
    const counts = {
      recepcion: state.leads.filter(l => l.status === "Pendiente").length,
      presupuestos: state.quotes.length,
      agenda: state.appointments.length,
      taller: state.workshopJobs.length,
      cobros: state.payments.filter(p => p.total - p.paid > 0.01).length
    };
    const tallerBusy = state.workshopJobs.some(j => j.isHaierCase || j.status === "En curso");
    document.getElementById("office3dMount").innerHTML = window.Office3D.buildOfficeSVG({
      selectedRoom,
      alerts,
      flashes,
      counts,
      tallerBusy
    });
  }

  /* ==================== ROOM PANELS ==================== */
  function openRoom(roomKey) {
    selectedRoom = roomKey;
    const meta = ROOM_META[roomKey];
    document.getElementById("sheetEyebrow").textContent = meta.eyebrow;
    document.getElementById("sheetTitle").textContent = meta.title;
    document.getElementById("roomSheet").hidden = false;
    document.getElementById("sheetBackdrop").hidden = false;
    renderRoomBody();
    renderHUD();
    renderOffice3D();
    if (camera) camera.focusRoom(roomKey);
  }

  function closeRoom() {
    selectedRoom = null;
    activeQuoteId = null;
    document.getElementById("roomSheet").hidden = true;
    document.getElementById("sheetBackdrop").hidden = true;
    renderHUD();
    renderOffice3D();
  }

  function renderRoomBody() {
    if (!selectedRoom) return;
    const body = document.getElementById("sheetBody");
    if (selectedRoom === "recepcion") body.innerHTML = renderRecepcionPanel();
    else if (selectedRoom === "presupuestos") body.innerHTML = renderPresupuestosPanel();
    else if (selectedRoom === "agenda") body.innerHTML = renderAgendaPanel();
    else if (selectedRoom === "taller") body.innerHTML = renderTallerPanel();
    else if (selectedRoom === "cobros") body.innerHTML = renderCobrosPanel();
    bindPanelEvents();
  }

  function renderRecepcionPanel() {
    return `
      <div class="demo-notice">
        <strong>Modo Demo:</strong> solicitudes y actividad de Elena (Recepción) simuladas. No se envían mensajes reales por WhatsApp ni correo.
      </div>
      ${state.leads.map(l => `
        <article class="panel-card ${l.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(l.client)}</div>
              <div class="card-meta">${esc(l.equipment)} · ${esc(l.zone)}</div>
            </div>
            <span class="badge ${l.status === "Pendiente" ? "b-new" : "b-ok"}">${esc(l.status)}</span>
          </div>
          <div class="card-meta">${esc(l.notes)}</div>
          <div class="btn-row">
            ${l.status === "Pendiente" ? `
              <button type="button" class="btn btn-ice" data-create-draft="${l.id}">Crear borrador editable</button>
            ` : `
              <button type="button" class="btn btn-ghost btn-sm" data-open-room="presupuestos">Ver presupuesto en Presupuestos →</button>
            `}
          </div>
        </article>
      `).join("")}
    `;
  }

  function renderPresupuestosPanel() {
    const openQuote = activeQuoteId ? state.quotes.find(q => q.id === activeQuoteId) : null;
    if (openQuote) {
      const t = quoteTotals(openQuote);
      const editable = openQuote.status === "Borrador";
      return `
        <div class="btn-row">
          <button type="button" class="btn btn-ghost btn-sm" id="btnBackQuotes">← Volver al listado</button>
          <span class="badge ${openQuote.status === "Borrador" ? "b-draft" : (openQuote.status === "Enviado" ? "b-sent" : "b-ok")}">${esc(openQuote.status)}</span>
        </div>

        <div class="panel-card is-highlight">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(openQuote.id)} · ${esc(openQuote.client)}</div>
              <div class="card-meta">${esc(openQuote.title)} · ${esc(openQuote.zone)}</div>
            </div>
          </div>

          <div class="card-meta" style="font-weight:700;color:#fff">
            ${editable ? "Partidas editables (Borrador Demo):" : "Partidas del presupuesto:"}
          </div>

          <div class="line-editor" id="quoteLineEditor">
            ${openQuote.lines.map((l, idx) => `
              <div class="line-item" data-line-idx="${idx}">
                <input type="text" class="ql-desc" value="${esc(l.desc)}" ${editable ? "" : "readonly"}>
                <input type="number" class="ql-qty" value="${l.qty}" min="1" step="1" ${editable ? "" : "readonly"}>
                <input type="number" class="ql-price" value="${l.price}" min="0" step="1" ${editable ? "" : "readonly"}>
                ${editable ? `<button type="button" class="btn btn-ghost btn-sm" data-del-line="${idx}" style="padding:4px">×</button>` : `<span></span>`}
              </div>
            `).join("")}
          </div>

          ${editable ? `
            <div class="btn-row">
              <button type="button" class="btn btn-ghost btn-sm" id="btnAddQuoteLine">+ Añadir partida</button>
              <button type="button" class="btn btn-wood btn-sm" id="btnSaveQuoteLines">Guardar cambios</button>
            </div>
          ` : ""}

          <div class="totals-box">
            <div class="totals-row"><span>Base imponible</span><span id="qtNet">${euro(t.net)}</span></div>
            <div class="totals-row"><span>IVA (21%)</span><span id="qtVat">${euro(t.vat)}</span></div>
            <div class="totals-row grand"><span>Total presupuesto</span><span id="qtTotal">${euro(t.total)}</span></div>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-ghost" data-pdf-quote="${openQuote.id}">Descargar PDF de ejemplo</button>
            ${openQuote.status === "Borrador" ? `<button type="button" class="btn btn-ice" data-sim-send="${openQuote.id}">Simular envío (Demo)</button>` : ""}
            ${openQuote.status !== "Aceptado" ? `<button type="button" class="btn btn-green" data-sim-accept="${openQuote.id}">Simular que el cliente acepta</button>` : `
              <button type="button" class="btn btn-ice" data-open-room="agenda">Ir a Agenda para programar →</button>
            `}
          </div>
          <div class="demo-notice">Simulación Demo: no se envía ningún WhatsApp ni correo real al cliente.</div>
        </div>
      `;
    }

    const filters = ["Todos", "Borrador", "Enviado", "Aceptado"];
    const list = quoteFilter === "Todos" ? state.quotes : state.quotes.filter(q => q.status === quoteFilter);

    return `
      <div class="subtabs">
        ${filters.map(f => `<button type="button" class="subtab ${quoteFilter === f ? "active" : ""}" data-qfilter="${f}">${f}</button>`).join("")}
      </div>
      ${list.map(q => {
        const t = quoteTotals(q);
        const bCls = q.status === "Borrador" ? "b-draft" : (q.status === "Enviado" ? "b-sent" : "b-ok");
        return `
          <article class="panel-card ${q.isHaierCase ? "is-highlight" : ""}">
            <div class="card-top">
              <div>
                <div class="card-title">${esc(q.id)} · ${esc(q.client)}</div>
                <div class="card-meta">${esc(q.title)}</div>
              </div>
              <div style="text-align:right">
                <span class="badge ${bCls}">${esc(q.status)}</span>
                <div class="card-price" style="margin-top:3px">${euro(t.total)}</div>
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-ice btn-sm" data-open-quote="${q.id}">${q.status === "Borrador" ? "Editar borrador" : "Abrir partidas"}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-pdf-quote="${q.id}">PDF ejemplo</button>
            </div>
          </article>
        `;
      }).join("")}
    `;
  }

  function renderAgendaPanel() {
    const haierQuote = state.quotes.find(q => q.isHaierCase && q.status === "Aceptado");
    const haierAlreadyBooked = state.appointments.some(a => a.isHaierCase);
    const todayList = state.appointments.filter(a => a.date === TODAY);
    const nextList = state.appointments.filter(a => a.date !== TODAY);

    return `
      <div class="panel-card ${haierQuote && !haierAlreadyBooked ? "is-highlight" : ""}">
        <div class="card-title">Programar cita de prueba (Demo)</div>
        <div class="card-meta">Elige una fecha y franja. No se conecta con Google Calendar real.</div>
        <form id="agendaForm" style="display:flex;flex-direction:column;gap:8px">
          <div class="field">
            <label for="agTitle">Instalación / visita</label>
            <input id="agTitle" name="title" required value="${haierQuote && !haierAlreadyBooked ? "Instalación Haier 2×1 — Alejandro Ruiz (Demo)" : "Visita técnica climatización (Demo)"}">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div class="field">
              <label for="agDate">Fecha</label>
              <input id="agDate" name="date" type="date" required value="${TODAY}">
            </div>
            <div class="field">
              <label for="agSlot">Franja (L–S 9:00–17:00)</label>
              <select id="agSlot" name="slot">
                <option>09:30 – 13:30</option>
                <option>10:00 – 14:00</option>
                <option>13:00 – 17:00</option>
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn-ice">Guardar cita de prueba</button>
        </form>
      </div>

      <div class="card-meta" style="font-weight:750;color:#fff">Visitas de hoy (${todayList.length})</div>
      ${todayList.map(a => `
        <div class="panel-card ${a.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(a.title)}</div>
              <div class="card-meta">${esc(a.client)} · ${esc(a.date)} · ${esc(a.slot)}</div>
            </div>
            <span class="badge b-ok">${esc(a.status)}</span>
          </div>
        </div>
      `).join("") || `<div class="card-meta">No hay visitas programadas para hoy.</div>`}

      ${nextList.length ? `
        <div class="card-meta" style="font-weight:750;color:#fff">Próximas instalaciones (${nextList.length})</div>
        ${nextList.map(a => `
          <div class="panel-card ${a.isHaierCase ? "is-highlight" : ""}">
            <div class="card-top">
              <div>
                <div class="card-title">${esc(a.title)}</div>
                <div class="card-meta">${esc(a.client)} · ${esc(a.date)} · ${esc(a.slot)}</div>
              </div>
              <span class="badge b-sent">${esc(a.status)}</span>
            </div>
          </div>
        `).join("")}
      ` : ""}
    `;
  }

  function renderTallerPanel() {
    const photoNames = {
      interior: "Unidad interior",
      exterior: "Unidad exterior",
      tuberia: "Materiales"
    };
    return `
      <div class="demo-notice">
        <strong>Taller (Demo):</strong> fichas con lista de materiales y fotos de ejemplo. Cuando agendas el Haier 2×1 aparece aquí automáticamente.
      </div>
      ${state.workshopJobs.map((j, jIdx) => `
        <article class="panel-card ${j.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(j.title)}</div>
              <div class="card-meta">${esc(j.client)} · Fecha: ${esc(j.date)}</div>
            </div>
            <span class="badge ${j.status === "Finalizado" ? "b-ok" : (j.status === "En curso" ? "b-sent" : "b-draft")}">${esc(j.status)}</span>
          </div>

          <div class="btn-row">
            ${j.status === "Programado" ? `<button type="button" class="btn btn-ice btn-sm" data-job-status="${j.id}|En curso">Iniciar en Taller</button>` : ""}
            ${j.status === "En curso" ? `<button type="button" class="btn btn-green btn-sm" data-job-status="${j.id}|Finalizado">Marcar finalizado</button>` : ""}
          </div>

          <div class="card-meta" style="font-weight:700;color:#fff">Materiales necesarios</div>
          <div class="mat-list">
            ${j.materials.map((m, mIdx) => `
              <label class="mat-item">
                <input type="checkbox" ${m.done ? "checked" : ""} data-toggle-mat="${jIdx}|${mIdx}">
                <span>${esc(m.name)}</span>
              </label>
            `).join("")}
          </div>

          <div class="card-meta" style="font-weight:700;color:#fff">Fotos de ejemplo (toca para ampliar)</div>
          <div class="photo-grid">
            ${j.photos.map(p => `
              <button type="button" class="photo-thumb" data-open-photo="${p}|${esc(j.title)}">
                ${samplePhotoSVG(p)}
                <span>${photoNames[p] || "Demo"}</span>
              </button>
            `).join("")}
          </div>
        </article>
      `).join("")}
    `;
  }

  function renderCobrosPanel() {
    const totalAdvance = state.payments.reduce((s, p) => s + (Number(p.advance) || 0), 0);
    const totalPaid = state.payments.reduce((s, p) => s + (Number(p.paid) || 0), 0);
    const totalPending = state.payments.reduce((s, p) => s + Math.max(0, (Number(p.total) || 0) - (Number(p.paid) || 0)), 0);

    return `
      <div class="summary-strip">
        <div class="sum-box"><span>Anticipos</span><strong>${euro(totalAdvance)}</strong></div>
        <div class="sum-box"><span>Pagos recibidos</span><strong style="color:var(--green-400)">${euro(totalPaid)}</strong></div>
        <div class="sum-box"><span>Saldo pendiente</span><strong style="color:var(--ice-300)">${euro(totalPending)}</strong></div>
      </div>

      ${state.payments.map(p => {
        const pending = Math.max(0, +(p.total - p.paid).toFixed(2));
        return `
          <article class="panel-card ${p.isHaierCase ? "is-highlight" : ""}">
            <div class="card-top">
              <div>
                <div class="card-title">${esc(p.client)}</div>
                <div class="card-meta">${esc(p.concept)}</div>
              </div>
              <span class="badge ${pending <= 0.01 ? "b-ok" : "b-new"}">${esc(p.status)}</span>
            </div>
            <div class="totals-box">
              <div class="totals-row"><span>Total trabajo (IVA incl.)</span><span>${euro(p.total)}</span></div>
              <div class="totals-row"><span>Anticipo / pagado</span><span>${euro(p.paid)}</span></div>
              <div class="totals-row grand"><span>Saldo pendiente</span><span>${euro(pending)}</span></div>
            </div>
            ${pending > 0.01 ? `
              <div class="btn-row">
                ${p.paid === 0 ? `<button type="button" class="btn btn-wood btn-sm" data-pay-action="${p.id}|advance">Registrar anticipo 30% (Demo)</button>` : ""}
                <button type="button" class="btn btn-green btn-sm" data-pay-action="${p.id}|full">Registrar pago total (Demo)</button>
              </div>
            ` : `<div class="card-meta" style="color:var(--green-400)">Cobro completado (Demo)</div>`}
          </article>
        `;
      }).join("")}
    `;
  }

  /* ==================== WORKFLOW ACTIONS ==================== */
  function createHaierDraft(leadId) {
    const lead = state.leads.find(l => l.id === leadId);
    if (!lead) return;
    lead.status = "En presupuesto";

    const id = lead.isHaierCase ? "PRES-DEMO-201" : `PRES-DEMO-${202 + state.quotes.length}`;
    const existing = state.quotes.find(q => q.id === id);
    if (!existing) {
      const lines = lead.isHaierCase
        ? [
            { desc: "Equipo Multisplit Haier 2×1 Geos R Plus (Demo)", qty: 1, price: 980 },
            { desc: "Instalación 2 unidades interiores + 1 exterior", qty: 1, price: 460 },
            { desc: "Kit tubería frigorífica, soporte exterior y canaleta", qty: 1, price: 85 }
          ]
        : [
            { desc: lead.equipment, qty: 1, price: 95 }
          ];
      state.quotes.unshift({
        id,
        isHaierCase: lead.isHaierCase,
        client: lead.client,
        zone: lead.zone,
        title: lead.equipment,
        status: "Borrador",
        date: TODAY,
        lines
      });
    }

    if (lead.isHaierCase) state.haierStage = "draft";
    saveState();
    flashRoom("presupuestos");
    pulseKPI("kpiPendingQuotes");
    activeQuoteId = id;
    openRoom("presupuestos");
    showToast(`Borrador ${id} creado en Presupuestos`);
  }

  function saveOpenQuoteLines() {
    const q = state.quotes.find(x => x.id === activeQuoteId);
    if (!q) return;
    const rows = [...document.querySelectorAll("#quoteLineEditor .line-item")];
    q.lines = rows.map(r => ({
      desc: r.querySelector(".ql-desc").value.trim(),
      qty: Math.max(1, Number(r.querySelector(".ql-qty").value) || 1),
      price: Math.max(0, Number(r.querySelector(".ql-price").value) || 0)
    })).filter(l => l.desc);
    saveState();
    renderRoomBody();
    renderHUD();
    showToast("Cambios del borrador guardados");
  }

  function simulateAcceptQuote(quoteId) {
    const q = state.quotes.find(x => x.id === quoteId);
    if (!q) return;
    // Save latest edits if user edited inputs directly
    if (document.getElementById("quoteLineEditor") && q.status === "Borrador") {
      saveOpenQuoteLines();
    }
    q.status = "Aceptado";
    const t = quoteTotals(q);

    // Create/update pending balance in Cobros
    const payId = q.isHaierCase ? "COB-HAIER-2X1" : `COB-${q.id}`;
    if (!state.payments.some(p => p.id === payId)) {
      state.payments.unshift({
        id: payId,
        isHaierCase: q.isHaierCase,
        client: q.client,
        concept: `${q.title} (${q.id})`,
        total: t.total,
        advance: 0,
        paid: 0,
        status: "Pendiente anticipo"
      });
    }

    if (q.isHaierCase) state.haierStage = "accepted";
    saveState();
    flashRoom("agenda");
    flashRoom("cobros");
    pulseKPI("kpiPendingQuotes");
    pulseKPI("kpiPendingCash");
    renderHUD();
    renderOffice3D();
    renderRoomBody();
    showToast(`Cliente aceptó ${q.id} (Demo) · Cobros y Agenda actualizados`);
  }

  function bindPanelEvents() {
    const btnBack = document.getElementById("btnBackQuotes");
    if (btnBack) btnBack.addEventListener("click", () => { activeQuoteId = null; renderRoomBody(); });

    const btnAddLine = document.getElementById("btnAddQuoteLine");
    if (btnAddLine) {
      btnAddLine.addEventListener("click", () => {
        const q = state.quotes.find(x => x.id === activeQuoteId);
        if (!q) return;
        saveOpenQuoteLines();
        q.lines.push({ desc: "Extra canaleta / metro adicional", qty: 1, price: 35 });
        saveState();
        renderRoomBody();
      });
    }

    const btnSaveLines = document.getElementById("btnSaveQuoteLines");
    if (btnSaveLines) btnSaveLines.addEventListener("click", saveOpenQuoteLines);

    const agendaForm = document.getElementById("agendaForm");
    if (agendaForm) {
      agendaForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(agendaForm);
        const title = fd.get("title").trim();
        const date = fd.get("date");
        const slot = fd.get("slot");
        const isHaier = title.toLowerCase().includes("haier") || state.haierStage === "accepted";

        state.appointments.unshift({
          id: "CITA-DEMO-" + (state.appointments.length + 1),
          isHaierCase: isHaier,
          client: isHaier ? "Alejandro Ruiz (Demo)" : "Cliente de prueba (Demo)",
          zone: isHaier ? "Barrio del Pilar, Madrid" : "Madrid",
          title,
          date,
          slot,
          status: "Programada"
        });

        // Update Taller automatically
        if (isHaier && !state.workshopJobs.some(j => j.isHaierCase)) {
          state.workshopJobs.unshift({
            id: "TAL-HAIER-2X1",
            isHaierCase: true,
            client: "Alejandro Ruiz (Demo)",
            title: "Instalación Haier 2×1 (salón + dormitorio)",
            date,
            status: "Programado",
            materials: [
              { name: "Multisplit Haier 2×1 Geos R Plus (2 int. + 1 ext.)", done: true },
              { name: "Tubería cobre aislada 1/4\" - 3/8\" (10 m)", done: true },
              { name: "Soportes pared exterior con silentblocks", done: false },
              { name: "Canaleta blanca 60×40 y manguera interconexión", done: false }
            ],
            photos: ["interior", "exterior", "tuberia"]
          });
          state.haierStage = "scheduled";
        }

        saveState();
        flashRoom("taller");
        flashRoom("agenda");
        pulseKPI("kpiVisitsToday");
        renderHUD();
        renderOffice3D();
        renderRoomBody();
        showToast("Cita de prueba guardada · Taller actualizado (sin envío real)");
      });
    }
  }

  /* ==================== GLOBAL EVENTS ==================== */
  document.addEventListener("click", (e) => {
    const openRoomBtn = e.target.closest("[data-open-room]");
    if (openRoomBtn) {
      openRoom(openRoomBtn.dataset.openRoom);
      return;
    }

    const createDraftBtn = e.target.closest("[data-create-draft]");
    if (createDraftBtn) {
      createHaierDraft(createDraftBtn.dataset.createDraft);
      return;
    }

    const qfBtn = e.target.closest("[data-qfilter]");
    if (qfBtn) {
      quoteFilter = qfBtn.dataset.qfilter;
      renderRoomBody();
      return;
    }

    const openQBtn = e.target.closest("[data-open-quote]");
    if (openQBtn) {
      activeQuoteId = openQBtn.dataset.openQuote;
      renderRoomBody();
      return;
    }

    const delLineBtn = e.target.closest("[data-del-line]");
    if (delLineBtn) {
      const q = state.quotes.find(x => x.id === activeQuoteId);
      const idx = Number(delLineBtn.dataset.delLine);
      if (q && q.lines.length > 1) {
        q.lines.splice(idx, 1);
        saveState();
        renderRoomBody();
      }
      return;
    }

    const pdfBtn = e.target.closest("[data-pdf-quote]");
    if (pdfBtn) {
      const q = state.quotes.find(x => x.id === pdfBtn.dataset.pdfQuote);
      if (q) downloadSamplePDF(q);
      return;
    }

    const simSendBtn = e.target.closest("[data-sim-send]");
    if (simSendBtn) {
      const q = state.quotes.find(x => x.id === simSendBtn.dataset.simSend);
      if (q) {
        if (document.getElementById("quoteLineEditor")) saveOpenQuoteLines();
        q.status = "Enviado";
        saveState();
        renderHUD();
        renderRoomBody();
        showToast(`Envío simulado para ${q.id} (Demo — sin WhatsApp ni correo real)`);
      }
      return;
    }

    const simAccBtn = e.target.closest("[data-sim-accept]");
    if (simAccBtn) {
      simulateAcceptQuote(simAccBtn.dataset.simAccept);
      return;
    }

    const jobStBtn = e.target.closest("[data-job-status]");
    if (jobStBtn) {
      const [id, st] = jobStBtn.dataset.jobStatus.split("|");
      const j = state.workshopJobs.find(x => x.id === id);
      if (j) {
        j.status = st;
        if (j.isHaierCase && st === "Finalizado") state.haierStage = "done";
        saveState();
        flashRoom("taller");
        renderHUD();
        renderOffice3D();
        renderRoomBody();
        showToast(`Taller actualizado: ${st}`);
      }
      return;
    }

    const payBtn = e.target.closest("[data-pay-action]");
    if (payBtn) {
      const [id, kind] = payBtn.dataset.payAction.split("|");
      const p = state.payments.find(x => x.id === id);
      if (p) {
        if (kind === "advance") {
          const adv = +(p.total * 0.3).toFixed(2);
          p.advance = adv;
          p.paid = adv;
          p.status = "Anticipo 30% recibido";
          showToast(`Anticipo de ${euro(adv)} registrado (Demo)`);
        } else {
          p.paid = p.total;
          p.status = "Cobrado completo";
          if (p.isHaierCase && state.haierStage === "scheduled") state.haierStage = "done";
          showToast(`Pago completo registrado (Demo)`);
        }
        saveState();
        flashRoom("cobros");
        pulseKPI("kpiPendingCash");
        renderHUD();
        renderOffice3D();
        renderRoomBody();
      }
      return;
    }

    const photoBtn = e.target.closest("[data-open-photo]");
    if (photoBtn) {
      const [kind, title] = photoBtn.dataset.openPhoto.split("|");
      document.getElementById("photoModalTitle").textContent = `${title} · Foto de ejemplo (Demo)`;
      document.getElementById("photoModalBody").innerHTML = samplePhotoSVG(kind);
      document.getElementById("photoModal").hidden = false;
      return;
    }
  });

  document.addEventListener("change", (e) => {
    const matCb = e.target.closest("[data-toggle-mat]");
    if (matCb) {
      const [jIdx, mIdx] = matCb.dataset.toggleMat.split("|").map(Number);
      if (state.workshopJobs[jIdx] && state.workshopJobs[jIdx].materials[mIdx]) {
        state.workshopJobs[jIdx].materials[mIdx].done = matCb.checked;
        saveState();
      }
    }
  });

  document.getElementById("btnCloseSheet").addEventListener("click", closeRoom);
  document.getElementById("sheetBackdrop").addEventListener("click", closeRoom);
  document.getElementById("btnClosePhoto").addEventListener("click", () => {
    document.getElementById("photoModal").hidden = true;
  });
  document.getElementById("photoModal").addEventListener("click", (e) => {
    if (e.target.id === "photoModal") document.getElementById("photoModal").hidden = true;
  });

  document.getElementById("btnResetDemo").addEventListener("click", () => {
    state = seedState();
    saveState();
    closeRoom();
    renderHUD();
    renderOffice3D();
    if (camera) camera.fitInitial();
    showToast("Demo reiniciada al punto inicial (Haier 2×1 en Recepción)");
  });

  // Boot
  renderHUD();
  renderOffice3D();
  camera = window.Office3D.createCamera(
    document.getElementById("stageViewport"),
    document.getElementById("stageTransform"),
    (roomKey) => openRoom(roomKey)
  );
  document.getElementById("btnZoomIn").addEventListener("click", () => camera.zoomBy(1.2));
  document.getElementById("btnZoomOut").addEventListener("click", () => camera.zoomBy(0.84));
  document.getElementById("btnZoomReset").addEventListener("click", () => camera.fitInitial());
})();
