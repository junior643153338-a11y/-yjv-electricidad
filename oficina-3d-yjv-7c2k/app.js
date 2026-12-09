(() => {
  "use strict";

  const DEMO_KEY = "yjv_oficina_3d_demo_v1";
  const REAL_KEY = "yjv_oficina_3d_real_v1";
  const SRV_KEY = "yjv_oficina_3d_srv_v1";
  const MODE_KEY = "yjv_oficina_3d_mode_v1";
  const COMPANY = {
    name: "YJV Clima y Confort",
    address: "Calle Ribadavia 31, Local 4, 28029 Madrid",
    phoneDisplay: "643 153 338",
    phoneRaw: "34643153338"
  };

  const TODAY = new Date().toISOString().slice(0, 10);

  const ROOM_META = {
    recepcion: { title: "Recepción", eyebrowDemo: "SALA 01 · SOLICITUDES NUEVAS · DEMO", eyebrowReal: "SALA 01 · SOLICITUDES NUEVAS · REAL" },
    presupuestos: { title: "Presupuestos", eyebrowDemo: "SALA 02 · BORRADORES, ENVIADOS Y ACEPTADOS · DEMO", eyebrowReal: "SALA 02 · PRESUPUESTOS REALES · YJV GESTIÓN" },
    agenda: { title: "Agenda", eyebrowDemo: "SALA 03 · VISITAS DE HOY E INSTALACIONES · DEMO", eyebrowReal: "SALA 03 · AGENDA Y GOOGLE CALENDAR" },
    taller: { title: "Taller", eyebrowDemo: "SALA 04 · TRABAJOS, MATERIALES Y FOTOS · DEMO", eyebrowReal: "SALA 04 · TRABAJOS EN CURSO Y MATERIALES" },
    cobros: { title: "Cobros", eyebrowDemo: "SALA 05 · ANTICIPOS, PAGOS Y SALDO PENDIENTE · DEMO", eyebrowReal: "SALA 05 · COBROS Y ANTICIPOS" },
    furgoneta: { title: "Furgoneta · Ruta del día", eyebrowDemo: "EXTERIOR · RUTA DEL DÍA EN MAPS · DEMO", eyebrowReal: "EXTERIOR · RUTA DEL DÍA EN MAPS · REAL" }
  };

  function seedDemoState() {
    return {
      haierStage: "reception",
      leads: [
        {
          id: "SOL-HAIER-2X1",
          isHaierCase: true,
          client: "Alejandro Ruiz (Demo)",
          phone: "600 111 222",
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
          phone: "600 333 444",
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
          phone: "600 555 666",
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
          phone: "600 777 888",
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
          phone: "600 777 888",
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
          phone: "600 777 888",
          concept: "Mantenimiento anual conductos (PRES-DEMO-195)",
          total: 169.40,
          advance: 50.00,
          paid: 50.00,
          status: "Anticipo recibido"
        }
      ]
    };
  }

  function seedRealState() {
    return {
      haierStage: "done",
      leads: [],
      quotes: [],
      appointments: [],
      workshopJobs: [],
      payments: []
    };
  }

  function loadSrvConfig() {
    try {
      const raw = localStorage.getItem(SRV_KEY);
      if (raw) return JSON.parse(raw);
      // Also read YJV Gestión saved config if present on same origin
      const yjv = JSON.parse(localStorage.getItem("yjv_gestion_v1") || "null");
      if (yjv && yjv.srv && yjv.srv.url) return { url: yjv.srv.url, token: yjv.srv.token || "" };
    } catch {
      // ignore
    }
    return { url: "", token: "" };
  }

  function loadModeState(m) {
    const key = m === "real" ? REAL_KEY : DEMO_KEY;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return m === "real" ? seedRealState() : seedDemoState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.leads)) return m === "real" ? seedRealState() : seedDemoState();
      return parsed;
    } catch {
      return m === "real" ? seedRealState() : seedDemoState();
    }
  }

  function resolveInitialMode() {
    try {
      const param = new URLSearchParams(window.location.search).get("modo");
      if (param === "real" || param === "demo") {
        localStorage.setItem(MODE_KEY, param);
        return param;
      }
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === "real" || saved === "demo") return saved;
    } catch {
      // ignore
    }
    return "demo";
  }

  let appMode = resolveInitialMode(); // "demo" | "real"
  let state = loadModeState(appMode);
  let srvConfig = loadSrvConfig();
  let selectedRoom = null;
  let activeQuoteId = null;
  let quoteFilter = "Todos";
  let flashes = {};
  let camera = null;
  let activeRecognition = null;

  function isDemo() { return appMode === "demo"; }

  function saveState() {
    try {
      localStorage.setItem(isDemo() ? DEMO_KEY : REAL_KEY, JSON.stringify(state));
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

  function waUrl(phone, text) {
    const clean = String(phone || COMPANY.phoneRaw).replace(/\D/g, "");
    const target = clean.length === 9 ? "34" + clean : (clean || COMPANY.phoneRaw);
    return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
  }

  function googleCalendarUrl(appt) {
    const d = String(appt.date || TODAY).replace(/-/g, "");
    const m = String(appt.slot || "10:00 – 13:00").match(/(\d{2}):(\d{2}).*?(\d{2}):(\d{2})/);
    const start = m ? `${d}T${m[1]}${m[2]}00` : `${d}T100000`;
    const end = m ? `${d}T${m[3]}${m[4]}00` : `${d}T130000`;
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `${appt.title} — ${appt.client}`,
      dates: `${start}/${end}`,
      location: appt.zone || "Madrid",
      details: `Cliente: ${appt.client}\nTel: ${appt.phone || "-"}\nGestionado con Oficina 3D de YJV (${COMPANY.name}).`
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function googleMapsStopUrl(address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || "Madrid")}`;
  }

  function appleMapsStopUrl(address) {
    return `https://maps.apple.com/?q=${encodeURIComponent(address || "Madrid")}`;
  }

  function googleMapsRouteUrl(stops) {
    if (!stops.length) return googleMapsStopUrl(COMPANY.address);
    const origin = encodeURIComponent(COMPANY.address);
    const dest = encodeURIComponent(stops[stops.length - 1].zone || "Madrid");
    const waypoints = stops.slice(0, -1).map(s => encodeURIComponent(s.zone || "Madrid")).join("|");
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${waypoints ? `&waypoints=${waypoints}` : ""}&travelmode=driving`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3100);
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

  /* ==================== VOICE DICTATION & SPANISH PARSERS ==================== */
  function parseVoiceLead(rawText) {
    const text = String(rawText || "").trim();
    const phoneMatch = text.match(/(?:\+34\s*)?(6\d{2}|7\d{2}|9\d{2})[\s.-]*\d{3}[\s.-]*\d{3}/);
    const phone = phoneMatch ? phoneMatch[0].replace(/\s+/g, " ").trim() : "";

    let name = "";
    const nameMatch = text.match(/(?:cliente|para|soy|de)\s+([A-ZÁÉÍÓÚÑa-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑa-záéíóúñ]+)?)/i);
    if (nameMatch) {
      name = nameMatch[1].replace(/\b(en|teléfono|telefono|quiere|para|instalar|split|haier)\b.*$/i, "").trim();
    }
    if (!name) name = "Cliente por voz";

    let zone = "Madrid";
    const zoneMatch = text.match(/\ben\s+([A-ZÁÉÍÓÚÑa-záéíóúñ0-9\s,.-]{3,38}?)(?=\s+(?:quiere|instalar|instalación|para|split|haier|teléfono|telefono|revisión|avería)|$)/i);
    if (zoneMatch) zone = zoneMatch[1].trim() + (zoneMatch[1].toLowerCase().includes("madrid") ? "" : ", Madrid");

    let equipment = "Instalación Split 1×1";
    const low = text.toLowerCase();
    if (low.includes("haier") && (low.includes("2x1") || low.includes("2×1") || low.includes("dos por uno"))) equipment = "Instalación Haier 2×1";
    else if (low.includes("multisplit") || low.includes("2x1") || low.includes("3x1")) equipment = "Instalación Multisplit";
    else if (low.includes("conducto")) equipment = "Aire acondicionado por conductos";
    else if (low.includes("limpieza") || low.includes("revisión") || low.includes("revision") || low.includes("mantenimiento")) equipment = "Mantenimiento / revisión";
    else if (low.includes("avería") || low.includes("averia") || low.includes("reparar") || low.includes("no enfría")) equipment = "Reparación / avería";

    return {
      client: isDemo() ? `${name} (Demo)` : name,
      phone,
      zone,
      equipment,
      notes: `Dictado por voz: "${text}"`
    };
  }

  function parseVoiceLine(rawText) {
    const text = String(rawText || "").trim();
    const priceMatch = text.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i) || text.match(/(\d+(?:[.,]\d{1,2})?)\s*$/);
    const price = priceMatch ? parseFloat(priceMatch[1].replace(",", ".")) : 0;

    const qtyMatch = text.match(/^(?:añadir|anadir|poner|sumar)?\s*(\d+)\s+(?:unidades?|ud\.?|metros?|m\b|soportes?|equipos?)?/i);
    let qty = 1;
    if (qtyMatch && (!priceMatch || qtyMatch[1] !== priceMatch[1])) {
      qty = Math.max(1, parseInt(qtyMatch[1], 10));
    }

    let desc = text
      .replace(/^(?:añadir|anadir|poner|sumar)\s+/i, "")
      .replace(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i, "")
      .replace(/\bpor\s*$/i, "")
      .trim();
    if (!desc) desc = "Partida dictada por voz";
    return { desc: desc.charAt(0).toUpperCase() + desc.slice(1), qty, price };
  }

  function startVoiceCapture(btnEl, inputEl, onFinalText) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("Dictado no disponible en este navegador: escribe o pega la frase abajo");
      if (inputEl) inputEl.focus();
      return;
    }
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch {}
      activeRecognition = null;
      return;
    }
    const rec = new SR();
    rec.lang = "es-ES";
    rec.interimResults = true;
    rec.continuous = false;
    activeRecognition = rec;
    btnEl.classList.add("is-listening");
    btnEl.textContent = "Escuchando… (toca para parar)";

    let finalTranscript = "";
    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const chunk = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalTranscript += chunk + " ";
        else interim += chunk;
      }
      if (inputEl) inputEl.value = (finalTranscript + interim).trim();
    };
    rec.onerror = () => {
      showToast("No se pudo captar voz. Puedes escribir la frase en el campo.");
    };
    rec.onend = () => {
      activeRecognition = null;
      btnEl.classList.remove("is-listening");
      btnEl.textContent = "Dictar por voz";
      const result = (finalTranscript || (inputEl && inputEl.value) || "").trim();
      if (result) onFinalText(result);
    };
    rec.start();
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
          <text x="110" y="42" text-anchor="middle" fill="#0f172a" font-size="9" font-weight="800">HAIER 2×1 · INTERIOR</text>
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

  /* ==================== PDF GENERATOR (jsPDF — Demo & Real) ==================== */
  async function generatePDF(quote, tryShare = false) {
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
    doc.text(isDemo() ? `${COMPANY.name} — Oficina 3D (DEMO)` : COMPANY.name, 15, 16);
    doc.setTextColor(226, 232, 240);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text(`${COMPANY.address} · Tel. ${COMPANY.phoneDisplay}`, 15, 24);

    if (isDemo()) {
      doc.setTextColor(192, 135, 82);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("DOCUMENTO DE EJEMPLO (DEMO) — SIN VALIDEZ FISCAL NI ENVÍO REAL", 15, 42);
    }

    const topY = isDemo() ? 52 : 44;
    doc.setTextColor(20, 30, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`Presupuesto: ${quote.id}   |   Estado: ${quote.status}`, 15, topY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.text(`Cliente: ${quote.client}`, 15, topY + 8);
    doc.text(`Zona: ${quote.zone}   |   Fecha: ${quote.date}`, 15, topY + 14);
    doc.text(`Concepto: ${quote.title}`, 15, topY + 20);

    let y = topY + 32;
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
    doc.text("Garantía de 2 años en la instalación. Equipos presupuestados aparte según modelo.", 15, y);

    const filename = isDemo() ? `${quote.id}-demo.pdf` : `${quote.id}-YJV.pdf`;

    if (tryShare && !isDemo() && navigator.canShare) {
      try {
        const blob = doc.output("blob");
        const file = new File([blob], filename, { type: "application/pdf" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `Presupuesto ${quote.id} — ${COMPANY.name}` });
          showToast(`PDF ${filename} compartido`);
          return;
        }
      } catch {
        // User cancelled or share unavailable -> fallback to download
      }
    }

    doc.save(filename);
    showToast(isDemo() ? `PDF de ejemplo descargado (${filename})` : `PDF descargado (${filename})`);
  }

  /* ==================== HUD, MISSION & 3D SYNC ==================== */
  function computeMetrics() {
    const visitsToday = state.appointments.filter(a => a.date === TODAY).length;
    const pendingQuotes = state.quotes.filter(q => q.status === "Borrador" || q.status === "Enviado").length;
    const pendingCash = state.payments.reduce((sum, p) => sum + Math.max(0, (Number(p.total) || 0) - (Number(p.paid) || 0)), 0);
    return { visitsToday, pendingQuotes, pendingCash };
  }

  function computeRoomAlerts() {
    const visitsToday = state.appointments.filter(a => a.date === TODAY).length;
    if (!isDemo()) {
      return {
        recepcion: state.leads.some(l => l.status === "Pendiente"),
        presupuestos: state.quotes.some(q => q.status === "Borrador"),
        agenda: visitsToday > 0,
        taller: state.workshopJobs.some(j => j.status === "En curso"),
        cobros: state.payments.some(p => p.total - p.paid > 0.01),
        furgoneta: visitsToday > 0
      };
    }
    return {
      recepcion: state.haierStage === "reception",
      presupuestos: state.haierStage === "draft",
      agenda: state.haierStage === "accepted",
      taller: state.haierStage === "scheduled",
      cobros: state.haierStage === "accepted" || state.haierStage === "scheduled",
      furgoneta: visitsToday > 0
    };
  }

  function renderHUD() {
    const m = computeMetrics();
    document.getElementById("kpiVisitsToday").textContent = String(m.visitsToday);
    document.getElementById("kpiPendingQuotes").textContent = String(m.pendingQuotes);
    document.getElementById("kpiPendingCash").textContent = euro(m.pendingCash);

    document.getElementById("btnModeDemo").classList.toggle("active", isDemo());
    document.getElementById("btnModeReal").classList.toggle("active", !isDemo());
    document.getElementById("btnResetDemo").hidden = !isDemo();
    document.getElementById("btnConnSettings").hidden = isDemo();
    document.getElementById("brandSub").textContent = isDemo()
      ? "YJV Gestión · Datos y actividad simulados"
      : "YJV Gestión · Modo Real (WhatsApp, PDF, Calendar y Maps)";

    const alerts = computeRoomAlerts();
    const counts = {
      recepcion: state.leads.filter(l => l.status === "Pendiente").length,
      presupuestos: state.quotes.length,
      agenda: state.appointments.length,
      taller: state.workshopJobs.length,
      cobros: state.payments.filter(p => p.total - p.paid > 0.01).length,
      furgoneta: m.visitsToday
    };

    document.getElementById("quickRooms").innerHTML = Object.keys(ROOM_META).map((key) => {
      const dotCls = alerts[key]
        ? (key === "cobros" || key === "furgoneta" ? "lit-green" : (key === "recepcion" ? "lit-amber" : "lit-ice"))
        : "";
      const shortTitle = key === "furgoneta" ? "Furgoneta" : ROOM_META[key].title;
      return `
        <button type="button" class="qroom-btn ${selectedRoom === key ? "active" : ""}" data-open-room="${key}">
          <span class="qroom-dot ${dotCls}"></span>
          <span>${shortTitle}</span>
          <span class="qroom-count">${counts[key]}</span>
        </button>
      `;
    }).join("");

    if (!isDemo()) {
      document.getElementById("missionBar").innerHTML = `
        <div class="mission-pill">
          <span class="mission-step-tag done">Modo Real · YJV Gestión</span>
          <span class="mission-text">Dicta solicitudes en Recepción, envía presupuestos por WhatsApp/PDF y abre tu ruta en Furgoneta.</span>
          <button type="button" class="mission-cta" data-open-room="recepcion">Dictar ahora</button>
        </div>
      `;
      return;
    }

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
        text: "¡Aceptado! Agenda la instalación en Agenda para actualizar Taller, Furgoneta y Cobros.",
        btn: "Ir a Agenda",
        room: "agenda"
      },
      scheduled: {
        tag: "Caso Haier 2×1 · 4/4",
        text: "Instalación agendada. Revisa Taller, la ruta en Furgoneta y el saldo en Cobros.",
        btn: "Ver Furgoneta",
        room: "furgoneta"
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
    const visitsToday = state.appointments.filter(a => a.date === TODAY).length;
    const counts = {
      recepcion: state.leads.filter(l => l.status === "Pendiente").length,
      presupuestos: state.quotes.length,
      agenda: state.appointments.length,
      taller: state.workshopJobs.length,
      cobros: state.payments.filter(p => p.total - p.paid > 0.01).length,
      furgoneta: visitsToday
    };
    const tallerBusy = state.workshopJobs.some(j => j.isHaierCase || j.status === "En curso");
    document.getElementById("office3dMount").innerHTML = window.Office3D.buildOfficeSVG({
      selectedRoom,
      alerts,
      flashes,
      counts,
      tallerBusy,
      isDemo: isDemo()
    });
  }

  /* ==================== ROOM PANELS ==================== */
  function openRoom(roomKey) {
    selectedRoom = roomKey;
    const meta = ROOM_META[roomKey];
    document.getElementById("sheetEyebrow").textContent = isDemo() ? meta.eyebrowDemo : meta.eyebrowReal;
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
    else if (selectedRoom === "furgoneta") body.innerHTML = renderFurgonetaPanel();
    bindPanelEvents();
  }

  function renderRecepcionPanel() {
    return `
      ${isDemo()
        ? `<div class="demo-notice"><strong>Modo Demo:</strong> solicitudes y actividad de Elena simuladas. No se envían mensajes reales.</div>`
        : `<div class="real-notice"><strong>Modo Real (YJV Gestión):</strong> guarda tus clientes reales y contacta por WhatsApp en un toque.</div>`
      }

      <section class="voice-box">
        <div class="card-title">Dictar nueva solicitud por voz</div>
        <div class="card-meta">Ej.: «Cliente Juan Pérez teléfono 612345678 en Tetuán quiere instalar split 1x1 salón»</div>
        <div class="voice-row">
          <button type="button" class="btn-mic" id="btnVoiceLead">Dictar por voz</button>
        </div>
        <div class="voice-input-row">
          <input type="text" id="inputVoiceLead" placeholder="O escribe aquí el dictado y pulsa Crear…">
          <button type="button" class="btn btn-ice btn-sm" id="btnApplyVoiceLead">Crear</button>
        </div>
      </section>

      ${state.leads.length === 0 ? `<div class="card-meta">Aún no hay solicitudes en Modo Real. Dicta o escribe la primera arriba.</div>` : ""}
      ${state.leads.map(l => `
        <article class="panel-card ${l.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(l.client)}</div>
              <div class="card-meta">${esc(l.equipment)} · ${esc(l.zone)}${l.phone ? ` · Tel. ${esc(l.phone)}` : ""}</div>
            </div>
            <span class="badge ${l.status === "Pendiente" ? "b-new" : "b-ok"}">${esc(l.status)}</span>
          </div>
          <div class="card-meta">${esc(l.notes)}</div>
          <div class="btn-row">
            ${l.status === "Pendiente" ? `
              <button type="button" class="btn btn-ice" data-create-draft="${l.id}">Crear borrador editable</button>
            ` : `
              <button type="button" class="btn btn-ghost btn-sm" data-open-room="presupuestos">Ver en Presupuestos →</button>
            `}
            ${!isDemo() && l.phone ? `
              <a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${waUrl(l.phone, `Hola ${l.client}, te escribimos desde ${COMPANY.name} por tu solicitud de ${l.equipment}.`)}">WhatsApp real</a>
            ` : ""}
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
      const realWaMsg = `Hola ${openQuote.client}, te enviamos tu presupuesto ${openQuote.id} de ${COMPANY.name} (${openQuote.title}). Total: ${euro(t.total)} (IVA incluido). Garantía de 2 años en la instalación. Tel. ${COMPANY.phoneDisplay}.`;

      return `
        <div class="btn-row">
          <button type="button" class="btn btn-ghost btn-sm" id="btnBackQuotes">← Volver al listado</button>
          <span class="badge ${openQuote.status === "Borrador" ? "b-draft" : (openQuote.status === "Enviado" ? "b-sent" : "b-ok")}">${esc(openQuote.status)}</span>
        </div>

        ${editable ? `
          <section class="voice-box">
            <div class="card-title">Dictar partida para este borrador</div>
            <div class="card-meta">Ej.: «Soporte pared exterior 45 euros» o «2 metros tubería extra 30 euros»</div>
            <div class="voice-row">
              <button type="button" class="btn-mic" id="btnVoiceLine">Dictar por voz</button>
            </div>
            <div class="voice-input-row">
              <input type="text" id="inputVoiceLine" placeholder="O escribe la partida y el precio en €…">
              <button type="button" class="btn btn-ice btn-sm" id="btnApplyVoiceLine">Añadir</button>
            </div>
          </section>
        ` : ""}

        <div class="panel-card is-highlight">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(openQuote.id)} · ${esc(openQuote.client)}</div>
              <div class="card-meta">${esc(openQuote.title)} · ${esc(openQuote.zone)}</div>
            </div>
          </div>

          <div class="card-meta" style="font-weight:700;color:#fff">
            ${editable ? "Partidas editables:" : "Partidas del presupuesto:"}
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
            <button type="button" class="btn btn-ghost" data-pdf-quote="${openQuote.id}">${isDemo() ? "Descargar PDF de ejemplo" : "Descargar / Compartir PDF"}</button>
            ${isDemo() ? `
              ${openQuote.status === "Borrador" ? `<button type="button" class="btn btn-ice" data-sim-send="${openQuote.id}">Simular envío (Demo)</button>` : ""}
              ${openQuote.status !== "Aceptado" ? `<button type="button" class="btn btn-green" data-sim-accept="${openQuote.id}">Simular que el cliente acepta</button>` : `
                <button type="button" class="btn btn-ice" data-open-room="agenda">Ir a Agenda para programar →</button>
              `}
            ` : `
              <a class="btn btn-wa" target="_blank" rel="noopener" href="${waUrl(openQuote.phone, realWaMsg)}">Enviar por WhatsApp</a>
              ${openQuote.status !== "Aceptado" ? `<button type="button" class="btn btn-green" data-sim-accept="${openQuote.id}">Marcar aceptado</button>` : `
                <button type="button" class="btn btn-ice" data-open-room="agenda">Programar en Agenda →</button>
              `}
            `}
          </div>
          ${isDemo()
            ? `<div class="demo-notice">Simulación Demo: no se envía ningún WhatsApp ni correo real al cliente.</div>`
            : `<div class="real-notice">Modo Real: puedes compartir el PDF oficial desde el iPhone o enviarlo por WhatsApp.</div>`
          }
        </div>
      `;
    }

    const filters = ["Todos", "Borrador", "Enviado", "Aceptado"];
    const list = quoteFilter === "Todos" ? state.quotes : state.quotes.filter(q => q.status === quoteFilter);

    return `
      <div class="subtabs">
        ${filters.map(f => `<button type="button" class="subtab ${quoteFilter === f ? "active" : ""}" data-qfilter="${f}">${f}</button>`).join("")}
      </div>
      ${list.length === 0 ? `<div class="card-meta">No hay presupuestos todavía. Crea uno desde Recepción (también por voz).</div>` : ""}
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
              <button type="button" class="btn btn-ghost btn-sm" data-pdf-quote="${q.id}">${isDemo() ? "PDF ejemplo" : "PDF oficial"}</button>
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
        <div class="card-title">${isDemo() ? "Programar cita de prueba (Demo)" : "Programar nueva cita (Modo Real)"}</div>
        <div class="card-meta">${isDemo() ? "Elige una fecha y franja. No se conecta con Google Calendar real." : "Al guardar podrás añadirla en 1 toque a Google Calendar y verla en la Furgoneta."}</div>
        <form id="agendaForm" style="display:flex;flex-direction:column;gap:8px">
          <div class="field">
            <label for="agTitle">Instalación / visita</label>
            <input id="agTitle" name="title" required value="${haierQuote && !haierAlreadyBooked ? "Instalación Haier 2×1 — Alejandro Ruiz (Demo)" : (isDemo() ? "Visita técnica climatización (Demo)" : "Instalación Split 1×1")}">
          </div>
          <div class="field">
            <label for="agZone">Dirección o barrio en Madrid</label>
            <input id="agZone" name="zone" required value="${haierQuote && !haierAlreadyBooked ? "Barrio del Pilar, Madrid" : "Madrid"}">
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
          <button type="submit" class="btn btn-ice">${isDemo() ? "Guardar cita de prueba" : "Guardar cita"}</button>
        </form>
      </div>

      <div class="card-meta" style="font-weight:750;color:#fff">Visitas de hoy (${todayList.length})</div>
      ${todayList.map(a => `
        <div class="panel-card ${a.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">${esc(a.title)}</div>
              <div class="card-meta">${esc(a.client)} · ${esc(a.zone)} · ${esc(a.date)} · ${esc(a.slot)}</div>
            </div>
            <span class="badge b-ok">${esc(a.status)}</span>
          </div>
          ${!isDemo() ? `
            <div class="btn-row">
              <a class="btn btn-cal btn-sm" target="_blank" rel="noopener" href="${googleCalendarUrl(a)}">Añadir a Google Calendar</a>
              <a class="btn btn-maps btn-sm" target="_blank" rel="noopener" href="${googleMapsStopUrl(a.zone)}">Maps</a>
            </div>
          ` : ""}
        </div>
      `).join("") || `<div class="card-meta">No hay visitas programadas para hoy.</div>`}

      ${nextList.length ? `
        <div class="card-meta" style="font-weight:750;color:#fff">Próximas instalaciones (${nextList.length})</div>
        ${nextList.map(a => `
          <div class="panel-card ${a.isHaierCase ? "is-highlight" : ""}">
            <div class="card-top">
              <div>
                <div class="card-title">${esc(a.title)}</div>
                <div class="card-meta">${esc(a.client)} · ${esc(a.zone)} · ${esc(a.date)} · ${esc(a.slot)}</div>
              </div>
              <span class="badge b-sent">${esc(a.status)}</span>
            </div>
            ${!isDemo() ? `
              <div class="btn-row">
                <a class="btn btn-cal btn-sm" target="_blank" rel="noopener" href="${googleCalendarUrl(a)}">Google Calendar</a>
                <a class="btn btn-maps btn-sm" target="_blank" rel="noopener" href="${googleMapsStopUrl(a.zone)}">Maps</a>
              </div>
            ` : ""}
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
      ${isDemo() ? `<div class="demo-notice"><strong>Taller (Demo):</strong> fichas con lista de materiales y fotos de ejemplo. Cuando agendas el Haier 2×1 aparece aquí automáticamente.</div>` : ""}
      ${state.workshopJobs.length === 0 ? `<div class="card-meta">No hay trabajos en Taller todavía. Agenda una instalación para verla aquí.</div>` : ""}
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

      ${state.payments.length === 0 ? `<div class="card-meta">Aún no hay cobros pendientes. Al aceptar un presupuesto aparecerá aquí.</div>` : ""}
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
                ${p.paid === 0 ? `<button type="button" class="btn btn-wood btn-sm" data-pay-action="${p.id}|advance">Registrar anticipo 30%</button>` : ""}
                <button type="button" class="btn btn-green btn-sm" data-pay-action="${p.id}|full">Registrar pago total</button>
                ${!isDemo() && p.phone ? `<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${waUrl(p.phone, `Hola ${p.client}, te recordamos el saldo pendiente de ${euro(pending)} por ${p.concept} en ${COMPANY.name}.`)}">Recordatorio WhatsApp</a>` : ""}
              </div>
            ` : `<div class="card-meta" style="color:var(--green-400)">Cobro completado</div>`}
          </article>
        `;
      }).join("")}
    `;
  }

  function renderFurgonetaPanel() {
    const todayStops = state.appointments
      .filter(a => a.date === TODAY)
      .sort((a, b) => String(a.slot).localeCompare(String(b.slot)));
    const upcomingStops = state.appointments
      .filter(a => a.date !== TODAY)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const routeStops = todayStops.length ? todayStops : upcomingStops;

    return `
      <div class="panel-card is-highlight">
        <div class="card-top">
          <div>
            <div class="card-title">Salida desde base YJV Clima y Confort</div>
            <div class="card-meta">${COMPANY.address}</div>
          </div>
          <span class="badge b-sent">${todayStops.length} hoy</span>
        </div>
        <div class="btn-row">
          <a class="btn btn-ice" target="_blank" rel="noopener" href="${googleMapsRouteUrl(routeStops)}">Abrir ruta completa en Google Maps</a>
          <button type="button" class="btn btn-ghost btn-sm" data-open-room="agenda">+ Añadir parada en Agenda</button>
        </div>
      </div>

      <div class="card-meta" style="font-weight:750;color:#fff">Paradas de hoy (${todayStops.length})</div>
      ${todayStops.map((s, idx) => `
        <article class="panel-card ${s.isHaierCase ? "is-highlight" : ""}">
          <div class="card-top">
            <div>
              <div class="card-title">Parada ${idx + 1} · ${esc(s.zone)}</div>
              <div class="card-meta">${esc(s.slot)} · ${esc(s.title)} (${esc(s.client)})</div>
            </div>
            <span class="badge b-ok">${esc(s.status)}</span>
          </div>
          <div class="btn-row">
            <a class="btn btn-maps btn-sm" target="_blank" rel="noopener" href="${googleMapsStopUrl(s.zone)}">Google Maps</a>
            <a class="btn btn-maps btn-sm" target="_blank" rel="noopener" href="${appleMapsStopUrl(s.zone)}">Apple Maps (iPhone)</a>
          </div>
        </article>
      `).join("") || `<div class="card-meta">No hay paradas para hoy. Agenda una instalación para trazar la ruta.</div>`}

      ${upcomingStops.length ? `
        <div class="card-meta" style="font-weight:750;color:#fff">Próximos días (${upcomingStops.length})</div>
        ${upcomingStops.map(s => `
          <article class="panel-card">
            <div class="card-top">
              <div>
                <div class="card-title">${esc(s.date)} · ${esc(s.zone)}</div>
                <div class="card-meta">${esc(s.slot)} · ${esc(s.title)}</div>
              </div>
              <a class="btn btn-maps btn-sm" target="_blank" rel="noopener" href="${googleMapsStopUrl(s.zone)}">Maps</a>
            </div>
          </article>
        `).join("")}
      ` : ""}
    `;
  }

  /* ==================== CONNECTION SETTINGS MODAL (YJV GESTIÓN) ==================== */
  function openConnModal() {
    document.getElementById("photoModalTitle").textContent = "Conexión con YJV Gestión (Modo Real)";
    document.getElementById("photoModalBody").innerHTML = `
      <p class="card-meta" style="margin-bottom:10px">
        En Modo Real ya funcionan directo <strong>WhatsApp</strong>, <strong>PDF oficial</strong>, <strong>Google Calendar</strong> y <strong>Maps</strong> sin configurar nada.
        Si además usas el servidor privado de Google Apps Script de YJV Gestión, puedes guardar aquí su enlace y clave:
      </p>
      <form id="connForm" style="display:flex;flex-direction:column;gap:8px">
        <div class="field">
          <label for="srvUrl">Dirección del servidor (Apps Script)</label>
          <input id="srvUrl" name="url" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(srvConfig.url)}">
        </div>
        <div class="field">
          <label for="srvTok">Clave privada</label>
          <input id="srvTok" name="token" type="password" value="${esc(srvConfig.token)}">
        </div>
        <div class="btn-row">
          <button type="submit" class="btn btn-green">Guardar conexión</button>
          <a class="btn btn-ghost btn-sm" href="../" target="_blank" rel="noopener">Abrir YJV Gestión</a>
        </div>
      </form>
    `;
    document.getElementById("photoModal").hidden = false;
    document.getElementById("connForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      srvConfig = { url: fd.get("url").trim(), token: fd.get("token").trim() };
      localStorage.setItem(SRV_KEY, JSON.stringify(srvConfig));
      document.getElementById("photoModal").hidden = true;
      showToast("Conexión de YJV Gestión guardada");
    });
  }

  /* ==================== WORKFLOW ACTIONS ==================== */
  function addVoiceLeadFromText(text) {
    const parsed = parseVoiceLead(text);
    const id = (isDemo() ? "SOL-VOZ-DEMO-" : "SOL-VOZ-") + (state.leads.length + 1);
    state.leads.unshift({
      id,
      isHaierCase: false,
      client: parsed.client,
      phone: parsed.phone,
      zone: parsed.zone,
      equipment: parsed.equipment,
      channel: "Dictado por voz",
      status: "Pendiente",
      notes: parsed.notes
    });
    saveState();
    flashRoom("recepcion");
    renderHUD();
    renderOffice3D();
    renderRoomBody();
    showToast(`Solicitud por voz añadida: ${parsed.client}`);
  }

  function addVoiceLineFromText(text) {
    const q = state.quotes.find(x => x.id === activeQuoteId);
    if (!q || q.status !== "Borrador") return;
    if (document.getElementById("quoteLineEditor")) saveOpenQuoteLines(true);
    const line = parseVoiceLine(text);
    q.lines.push(line);
    saveState();
    flashRoom("presupuestos");
    renderRoomBody();
    renderHUD();
    showToast(`Partida añadida por voz: ${line.desc} (${euro(line.price)})`);
  }

  function createDraftFromLead(leadId) {
    const lead = state.leads.find(l => l.id === leadId);
    if (!lead) return;
    lead.status = "En presupuesto";

    const id = lead.isHaierCase
      ? "PRES-DEMO-201"
      : `${isDemo() ? "PRES-DEMO-" : "PRES-YJV-"}${202 + state.quotes.length}`;
    if (!state.quotes.some(q => q.id === id)) {
      const lines = lead.isHaierCase
        ? [
            { desc: "Equipo Multisplit Haier 2×1 Geos R Plus (Demo)", qty: 1, price: 980 },
            { desc: "Instalación 2 unidades interiores + 1 exterior", qty: 1, price: 460 },
            { desc: "Kit tubería frigorífica, soporte exterior y canaleta", qty: 1, price: 85 }
          ]
        : [
            { desc: lead.equipment, qty: 1, price: lead.equipment.toLowerCase().includes("1×1") ? 250 : 120 }
          ];
      state.quotes.unshift({
        id,
        isHaierCase: lead.isHaierCase,
        client: lead.client,
        phone: lead.phone || "",
        zone: lead.zone,
        title: lead.equipment,
        status: "Borrador",
        date: TODAY,
        lines
      });
    }

    if (lead.isHaierCase && isDemo()) state.haierStage = "draft";
    saveState();
    flashRoom("presupuestos");
    pulseKPI("kpiPendingQuotes");
    activeQuoteId = id;
    openRoom("presupuestos");
    showToast(`Borrador ${id} creado en Presupuestos`);
  }

  function saveOpenQuoteLines(silent = false) {
    const q = state.quotes.find(x => x.id === activeQuoteId);
    if (!q) return;
    const rows = [...document.querySelectorAll("#quoteLineEditor .line-item")];
    q.lines = rows.map(r => ({
      desc: r.querySelector(".ql-desc").value.trim(),
      qty: Math.max(1, Number(r.querySelector(".ql-qty").value) || 1),
      price: Math.max(0, Number(r.querySelector(".ql-price").value) || 0)
    })).filter(l => l.desc);
    saveState();
    if (!silent) {
      renderRoomBody();
      renderHUD();
      showToast("Cambios del borrador guardados");
    }
  }

  function simulateAcceptQuote(quoteId) {
    const q = state.quotes.find(x => x.id === quoteId);
    if (!q) return;
    if (document.getElementById("quoteLineEditor") && q.status === "Borrador") {
      saveOpenQuoteLines(true);
    }
    q.status = "Aceptado";
    const t = quoteTotals(q);

    const payId = q.isHaierCase ? "COB-HAIER-2X1" : `COB-${q.id}`;
    if (!state.payments.some(p => p.id === payId)) {
      state.payments.unshift({
        id: payId,
        isHaierCase: q.isHaierCase,
        client: q.client,
        phone: q.phone || "",
        concept: `${q.title} (${q.id})`,
        total: t.total,
        advance: 0,
        paid: 0,
        status: "Pendiente anticipo"
      });
    }

    if (q.isHaierCase && isDemo()) state.haierStage = "accepted";
    saveState();
    flashRoom("agenda");
    flashRoom("cobros");
    pulseKPI("kpiPendingQuotes");
    pulseKPI("kpiPendingCash");
    renderHUD();
    renderOffice3D();
    renderRoomBody();
    showToast(isDemo() ? `Cliente aceptó ${q.id} (Demo) · Cobros y Agenda actualizados` : `Presupuesto ${q.id} aceptado · Cobros actualizado`);
  }

  function bindPanelEvents() {
    const btnBack = document.getElementById("btnBackQuotes");
    if (btnBack) btnBack.addEventListener("click", () => { activeQuoteId = null; renderRoomBody(); });

    const btnVoiceLead = document.getElementById("btnVoiceLead");
    const inputVoiceLead = document.getElementById("inputVoiceLead");
    if (btnVoiceLead && inputVoiceLead) {
      btnVoiceLead.addEventListener("click", () => startVoiceCapture(btnVoiceLead, inputVoiceLead, addVoiceLeadFromText));
      document.getElementById("btnApplyVoiceLead").addEventListener("click", () => {
        const val = inputVoiceLead.value.trim();
        if (val) addVoiceLeadFromText(val);
      });
    }

    const btnVoiceLine = document.getElementById("btnVoiceLine");
    const inputVoiceLine = document.getElementById("inputVoiceLine");
    if (btnVoiceLine && inputVoiceLine) {
      btnVoiceLine.addEventListener("click", () => startVoiceCapture(btnVoiceLine, inputVoiceLine, addVoiceLineFromText));
      document.getElementById("btnApplyVoiceLine").addEventListener("click", () => {
        const val = inputVoiceLine.value.trim();
        if (val) addVoiceLineFromText(val);
      });
    }

    const btnAddLine = document.getElementById("btnAddQuoteLine");
    if (btnAddLine) {
      btnAddLine.addEventListener("click", () => {
        const q = state.quotes.find(x => x.id === activeQuoteId);
        if (!q) return;
        saveOpenQuoteLines(true);
        q.lines.push({ desc: "Extra canaleta / metro adicional", qty: 1, price: 35 });
        saveState();
        renderRoomBody();
      });
    }

    const btnSaveLines = document.getElementById("btnSaveQuoteLines");
    if (btnSaveLines) btnSaveLines.addEventListener("click", () => saveOpenQuoteLines(false));

    const agendaForm = document.getElementById("agendaForm");
    if (agendaForm) {
      agendaForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(agendaForm);
        const title = fd.get("title").trim();
        const zone = fd.get("zone").trim() || "Madrid";
        const date = fd.get("date");
        const slot = fd.get("slot");
        const isHaier = isDemo() && (title.toLowerCase().includes("haier") || state.haierStage === "accepted");

        state.appointments.unshift({
          id: (isDemo() ? "CITA-DEMO-" : "CITA-YJV-") + (state.appointments.length + 1),
          isHaierCase: isHaier,
          client: isHaier ? "Alejandro Ruiz (Demo)" : (isDemo() ? "Cliente de prueba (Demo)" : "Cliente YJV"),
          zone,
          title,
          date,
          slot,
          status: "Programada"
        });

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
        } else if (!isDemo()) {
          state.workshopJobs.unshift({
            id: "TAL-YJV-" + (state.workshopJobs.length + 1),
            isHaierCase: false,
            client: zone,
            title,
            date,
            status: "Programado",
            materials: [
              { name: "Tubería cobre aislada + desagüe", done: false },
              { name: "Soportes unidad exterior", done: false }
            ],
            photos: ["interior", "exterior", "tuberia"]
          });
        }

        saveState();
        flashRoom("taller");
        flashRoom("furgoneta");
        pulseKPI("kpiVisitsToday");
        renderHUD();
        renderOffice3D();
        renderRoomBody();
        showToast(isDemo() ? "Cita guardada · Taller y Furgoneta actualizados (sin envío real)" : "Cita guardada · Ya puedes abrirla en Google Calendar o Furgoneta");
      });
    }
  }

  /* ==================== GLOBAL EVENTS ==================== */
  document.addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-app-mode]");
    if (modeBtn) {
      const nextMode = modeBtn.dataset.appMode;
      if (nextMode !== appMode) {
        appMode = nextMode;
        try { localStorage.setItem(MODE_KEY, appMode); } catch {}
        state = loadModeState(appMode);
        activeQuoteId = null;
        closeRoom();
        renderHUD();
        renderOffice3D();
        showToast(isDemo() ? "Modo Demo activado (datos de prueba)" : "Modo Real activado (WhatsApp, PDF, Calendar y Maps)");
      }
      return;
    }

    const openRoomBtn = e.target.closest("[data-open-room]");
    if (openRoomBtn) {
      openRoom(openRoomBtn.dataset.openRoom);
      return;
    }

    const createDraftBtn = e.target.closest("[data-create-draft]");
    if (createDraftBtn) {
      createDraftFromLead(createDraftBtn.dataset.createDraft);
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
      if (q) generatePDF(q, !isDemo());
      return;
    }

    const simSendBtn = e.target.closest("[data-sim-send]");
    if (simSendBtn) {
      const q = state.quotes.find(x => x.id === simSendBtn.dataset.simSend);
      if (q) {
        if (document.getElementById("quoteLineEditor")) saveOpenQuoteLines(true);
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
        if (j.isHaierCase && st === "Finalizado" && isDemo()) state.haierStage = "done";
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
          showToast(`Anticipo de ${euro(adv)} registrado`);
        } else {
          p.paid = p.total;
          p.status = "Cobrado completo";
          if (p.isHaierCase && state.haierStage === "scheduled" && isDemo()) state.haierStage = "done";
          showToast("Pago completo registrado");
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
      document.getElementById("photoModalTitle").textContent = `${title} · Foto de ejemplo`;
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
  document.getElementById("btnConnSettings").addEventListener("click", openConnModal);
  document.getElementById("btnClosePhoto").addEventListener("click", () => {
    document.getElementById("photoModal").hidden = true;
  });
  document.getElementById("photoModal").addEventListener("click", (e) => {
    if (e.target.id === "photoModal") document.getElementById("photoModal").hidden = true;
  });

  document.getElementById("btnResetDemo").addEventListener("click", () => {
    state = seedDemoState();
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
