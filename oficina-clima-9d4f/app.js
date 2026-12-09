(() => {
  "use strict";

  const STORAGE_KEY = "yjv_oficina_clima_v1";
  const COMPANY = {
    name: "YJV Clima y Confort",
    address: "Calle Ribadavia 31, Local 4, 28029 Madrid",
    phoneDisplay: "643 153 338",
    phoneRaw: "34643153338",
    hours: "Lunes a Sábado, 9:00 – 17:00",
    vatRate: 0.21,
    splitBasicNet: 250,
    splitBasicTotal: 302.5,
    warrantyYears: 2
  };

  const ICONS = {
    home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`,
    calc: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8" y2="11.01"/><line x1="12" y1="11" x2="12" y2="11.01"/><line x1="16" y1="11" x2="16" y2="11.01"/><line x1="8" y1="15" x2="8" y2="15.01"/><line x1="12" y1="15" x2="12" y2="15.01"/><line x1="16" y1="15" x2="16" y2="15.01"/></svg>`,
    calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    doc: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    wrench: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  };

  function seedData() {
    return {
      activeClientId: "cli-1",
      clients: [
        {
          id: "cli-1",
          name: "Carlos Mendoza",
          phone: "612 345 678",
          address: "Av. de la Ilustración 18, 3ºB, Barrio del Pilar, 28029 Madrid",
          equipment: "Split 1x1 salón (Daikin Sensira 35 — aportado por cliente)"
        },
        {
          id: "cli-2",
          name: "Laura Serrano",
          phone: "655 890 123",
          address: "Calle Príncipe de Vergara 210, 2ºA, Chamartín, 28002 Madrid",
          equipment: "Multisplit 2x1 dormitorios (pendiente de presupuesto de equipo)"
        },
        {
          id: "cli-3",
          name: "Javier Morales",
          phone: "699 412 508",
          address: "Calle Nuria 42, Mirasierra, 28034 Madrid",
          equipment: "Conductos vivienda completa"
        }
      ],
      quotes: [
        {
          id: "PRES-2026-014",
          clientId: "cli-1",
          date: "2026-12-08",
          serviceType: "Instalación básica Split 1x1",
          status: "Aceptado",
          hasEquipment: "Cliente aporta equipo",
          notes: "Instalación básica en salón. Desagüe a terraza.",
          lines: [
            { desc: "Instalación básica split 1x1 (mano de obra y material estándar)", qty: 1, price: 250 }
          ]
        },
        {
          id: "PRES-2026-015",
          clientId: "cli-2",
          date: "2026-12-09",
          serviceType: "Instalación Multisplit 2x1",
          status: "Presupuestado",
          hasEquipment: "Presupuestar equipo aparte",
          notes: "Pendiente elegir modelo de equipo (se presupuestan aparte según modelo).",
          lines: [
            { desc: "Instalación multisplit 2x1 (mano de obra)", qty: 1, price: 460 },
            { desc: "Soporte pared exterior y canaleta adicional", qty: 1, price: 45 }
          ]
        },
        {
          id: "PRES-2026-012",
          clientId: "cli-3",
          date: "2026-11-26",
          serviceType: "Instalación básica Split 1x1",
          status: "Facturado",
          hasEquipment: "Cliente aporta equipo",
          notes: "Instalación en despacho. Garantía de 2 años en la instalación activada.",
          lines: [
            { desc: "Instalación básica split 1x1", qty: 1, price: 250 }
          ]
        }
      ],
      jobs: [
        {
          id: "CITA-101",
          clientId: "cli-1",
          quoteId: "PRES-2026-014",
          title: "Instalación básica Split 1x1 (Salón)",
          address: "Av. de la Ilustración 18, 3ºB, Barrio del Pilar, 28029 Madrid",
          date: "2026-12-11",
          slot: "10:00 – 13:00",
          stage: "Cita confirmada",
          techNotes: "Acceso por portal B. Comprobar soporte en terraza."
        },
        {
          id: "CITA-102",
          clientId: "cli-2",
          quoteId: "PRES-2026-015",
          title: "Visita técnica Multisplit 2x1",
          address: "Calle Príncipe de Vergara 210, 2ºA, Chamartín, 28002 Madrid",
          date: "2026-12-12",
          slot: "12:00 – 13:30",
          stage: "Presupuestado",
          techNotes: "Medir tirada de tubería y confirmar modelo de equipo."
        },
        {
          id: "CITA-098",
          clientId: "cli-3",
          quoteId: "PRES-2026-012",
          title: "Instalación básica Split 1x1 (Despacho)",
          address: "Calle Nuria 42, Mirasierra, 28034 Madrid",
          date: "2026-11-28",
          slot: "09:30 – 12:30",
          stage: "Finalizado",
          techNotes: "Pruebas de presión, vacío y desagüe correctas."
        }
      ],
      warranties: [
        {
          id: "GAR-2026-098",
          clientId: "cli-3",
          jobId: "CITA-098",
          service: "Instalación básica Split 1x1 (Despacho)",
          address: "Calle Nuria 42, Mirasierra, 28034 Madrid",
          startDate: "2026-11-28",
          endDate: "2028-11-28",
          notes: "Garantía de 2 años sobre la instalación realizada por YJV Clima y Confort."
        }
      ],
      tickets: [
        {
          id: "AV-204",
          clientId: "cli-1",
          date: "2026-12-07",
          equipment: "Split dormitorio principal",
          symptom: "Revisión y limpieza anual de filtros",
          urgency: "Normal",
          status: "Abierto",
          details: "Aprovechar la visita de instalación del salón si es posible."
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedData();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.clients)) return seedData();
      return parsed;
    } catch {
      return seedData();
    }
  }

  let state = loadState();
  let mode = "client"; // "client" | "office"
  let tab = "home";
  let quoteFilter = "Todos";
  let clientSearch = "";

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function euro(n) {
    return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(Number(n) || 0);
  }

  function quoteTotals(q) {
    const net = (q.lines || []).reduce((sum, l) => sum + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
    const vat = +(net * COMPANY.vatRate).toFixed(2);
    const total = +(net + vat).toFixed(2);
    return { net, vat, total };
  }

  function getClient(id) {
    return state.clients.find(c => c.id === id) || state.clients[0];
  }

  function waLink(phoneRaw, text) {
    const clean = String(phoneRaw || COMPANY.phoneRaw).replace(/\D/g, "");
    const target = clean.length === 9 ? "34" + clean : clean;
    return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
  }

  function statusBadgeClass(st) {
    const s = (st || "").toLowerCase();
    if (s.includes("nuevo") || s.includes("solicit") || s.includes("abierto")) return "badge-new";
    if (s.includes("presup")) return "badge-quoted";
    if (s.includes("acept") || s.includes("confirm")) return "badge-confirmed";
    if (s.includes("curso") || s.includes("instal")) return "badge-progress";
    if (s.includes("final") || s.includes("factur") || s.includes("resuel")) return "badge-done";
    if (s.includes("urgen")) return "badge-urgent";
    return "badge-quoted";
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  function openModal(title, html) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("modalBackdrop").hidden = false;
  }

  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
    document.getElementById("modalBody").innerHTML = "";
  }

  function getTabs() {
    if (mode === "client") {
      return [
        { id: "home", label: "Inicio", icon: ICONS.home },
        { id: "quote", label: "Presupuesto", icon: ICONS.calc },
        { id: "jobs", label: "Mis citas", icon: ICONS.calendar },
        { id: "docs", label: "Documentos", icon: ICONS.doc },
        { id: "tickets", label: "Averías", icon: ICONS.wrench }
      ];
    }
    const pendingCount = state.quotes.filter(q => q.status === "Nuevo").length +
      state.tickets.filter(t => t.status === "Abierto").length;
    return [
      { id: "home", label: "Resumen", icon: ICONS.home },
      { id: "quotes", label: "Presupuestos", icon: ICONS.calc, badge: state.quotes.filter(q => q.status === "Nuevo").length },
      { id: "agenda", label: "Agenda y Avisos", icon: ICONS.calendar, badge: pendingCount },
      { id: "clients", label: "Clientes", icon: ICONS.users }
    ];
  }

  function renderNav() {
    const tabs = getTabs();
    if (!tabs.some(t => t.id === tab)) tab = tabs[0].id;

    document.getElementById("btnModeClient").classList.toggle("active", mode === "client");
    document.getElementById("btnModeOffice").classList.toggle("active", mode === "office");

    document.getElementById("desktopNav").innerHTML = tabs.map(t => `
      <button type="button" class="nav-tab ${t.id === tab ? "active" : ""}" data-tab="${t.id}">
        ${t.icon}
        <span>${t.label}</span>
        ${t.badge ? `<span class="badge-count">${t.badge}</span>` : ""}
      </button>
    `).join("");

    document.getElementById("mobileNav").innerHTML = tabs.map(t => `
      <button type="button" class="mnav-btn ${t.id === tab ? "active" : ""}" data-tab="${t.id}">
        ${t.icon}
        <span>${t.label}</span>
      </button>
    `).join("");
  }

  function renderStepper(currentStage) {
    const steps = ["Solicitado", "Presupuestado", "Cita confirmada", "En instalación", "Finalizado"];
    const idx = Math.max(0, steps.indexOf(currentStage));
    return `
      <div class="stepper" aria-label="Progreso del trabajo">
        ${steps.map((s, i) => {
          const cls = i < idx ? "done" : (i === idx ? "current" : "");
          return `
            <div class="step ${cls}">
              <div class="step-dot">${i < idx ? "✓" : i + 1}</div>
              <div>${s}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  /* ==================== CLIENT PORTAL VIEWS ==================== */

  function renderClientHome() {
    const client = getClient(state.activeClientId);
    const myJobs = state.jobs.filter(j => j.clientId === client.id);
    const myQuotes = state.quotes.filter(q => q.clientId === client.id);
    const myWarranties = state.warranties.filter(w => w.clientId === client.id);
    const nextJob = myJobs.find(j => j.stage !== "Finalizado") || myJobs[0];

    return `
      <section class="hero-card">
        <div>
          <h1>Hola, ${esc(client.name)}</h1>
          <p>Bienvenido a tu Oficina Virtual de <strong>${COMPANY.name}</strong>. Consulta tus citas, presupuestos, garantía de 2 años en la instalación o pide asistencia en un toque.</p>
          <div class="hero-meta">
            <span class="hero-chip">${COMPANY.hours}</span>
            <span class="hero-chip">Tel. ${COMPANY.phoneDisplay}</span>
            <span class="hero-chip">Garantía 2 años instalación</span>
          </div>
        </div>
        <div class="client-switcher">
          <label for="selectDemoClient">Cambiar cliente de prueba:</label>
          <select id="selectDemoClient">
            ${state.clients.map(c => `<option value="${c.id}" ${c.id === client.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
          </select>
        </div>
      </section>

      <div class="grid-kpis">
        <div class="kpi-card">
          <div class="kpi-label">Trabajos / Citas</div>
          <div class="kpi-val">${myJobs.length}</div>
          <div class="kpi-sub">${nextJob ? esc(nextJob.stage) : "Sin citas activas"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Presupuestos</div>
          <div class="kpi-val">${myQuotes.length}</div>
          <div class="kpi-sub">Consultables en PDF</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Garantías activas</div>
          <div class="kpi-val">${myWarranties.length}</div>
          <div class="kpi-sub">2 años en instalación</div>
        </div>
      </div>

      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">¿Qué necesitas hacer hoy?</h2>
            <p class="card-sub">Accesos rápidos de tu oficina virtual</p>
          </div>
        </div>
        <div class="quick-grid">
          <button type="button" class="quick-tile" data-goto="quote">
            <span class="quick-icon">${ICONS.calc}</span>
            <strong>Pedir presupuesto</strong>
            <span>Split 1x1 desde 250 € + IVA</span>
          </button>
          <button type="button" class="quick-tile" data-goto="jobs">
            <span class="quick-icon">${ICONS.calendar}</span>
            <strong>Ver mis citas</strong>
            <span>Estado y fecha de visita</span>
          </button>
          <button type="button" class="quick-tile" data-goto="docs">
            <span class="quick-icon">${ICONS.doc}</span>
            <strong>Facturas y garantía</strong>
            <span>Descargar o imprimir PDF</span>
          </button>
          <button type="button" class="quick-tile" data-goto="tickets">
            <span class="quick-icon">${ICONS.wrench}</span>
            <strong>Avería / Limpieza</strong>
            <span>Abrir aviso técnico</span>
          </button>
        </div>
      </section>

      ${nextJob ? `
        <section class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">Tu trabajo más reciente</h2>
              <p class="card-sub">${esc(nextJob.title)} · ${esc(nextJob.date)} (${esc(nextJob.slot)})</p>
            </div>
            <span class="badge ${statusBadgeClass(nextJob.stage)}">${esc(nextJob.stage)}</span>
          </div>
          ${renderStepper(nextJob.stage)}
          <p class="item-meta">Dirección: ${esc(nextJob.address)}</p>
          <div class="btn-row" style="margin-top:12px">
            <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(COMPANY.phoneRaw, `Hola YJV Clima y Confort, soy ${client.name}. Consulto por mi cita ${nextJob.id} (${nextJob.title}) del ${nextJob.date}.`)}">Escribir por WhatsApp</a>
            <a class="btn btn-outline btn-sm" href="tel:+${COMPANY.phoneRaw}">Llamar ${COMPANY.phoneDisplay}</a>
          </div>
        </section>
      ` : ""}
    `;
  }

  function renderClientQuoteForm() {
    const client = getClient(state.activeClientId);
    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Solicitar presupuesto de climatización</h2>
            <p class="card-sub">Calcula tu instalación o solicita presupuesto a medida en Madrid</p>
          </div>
        </div>

        <form id="clientQuoteForm">
          <div class="form-grid">
            <div class="field">
              <label for="cqService">Tipo de servicio</label>
              <select id="cqService" name="serviceType">
                <option value="Instalación básica Split 1x1">Instalación básica Split 1x1 (250 € + IVA)</option>
                <option value="Instalación Multisplit 2x1 / 3x1">Instalación Multisplit 2x1 / 3x1 (a medida)</option>
                <option value="Aire acondicionado por conductos">Aire acondicionado por conductos (a medida)</option>
                <option value="Mantenimiento y limpieza">Mantenimiento / limpieza de equipo</option>
                <option value="Reparación / avería">Reparación / diagnóstico de avería</option>
              </select>
            </div>
            <div class="field">
              <label for="cqEquip">¿Tienes ya el equipo?</label>
              <select id="cqEquip" name="hasEquipment">
                <option value="Cliente aporta equipo">Ya tengo el equipo (solo instalación)</option>
                <option value="Presupuestar equipo aparte">Necesito que me presupuestéis el equipo aparte</option>
              </select>
            </div>
          </div>

          <div class="price-box" id="cqPriceBox">
            <strong>Instalación básica Split 1x1: 250 € + IVA (302,50 € IVA incluido)</strong>
            <p>Incluye garantía de 2 años en la instalación. Los equipos se presupuestan aparte según marca y modelo.</p>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="cqName">Nombre y apellidos</label>
              <input id="cqName" name="name" required value="${esc(client.name)}">
            </div>
            <div class="field">
              <label for="cqPhone">Teléfono / WhatsApp</label>
              <input id="cqPhone" name="phone" required value="${esc(client.phone)}">
            </div>
          </div>

          <div class="field">
            <label for="cqAddress">Dirección o barrio en Madrid</label>
            <input id="cqAddress" name="address" required value="${esc(client.address)}">
          </div>

          <div class="field">
            <label for="cqNotes">Detalles (estancia, preinstalación, franja horaria L–S 9:00–17:00)</label>
            <textarea id="cqNotes" name="notes" rows="3" placeholder="Ej.: Salón de 22 m², piso 3º con balcón. Prefiero horario de mañana."></textarea>
          </div>

          <div class="btn-row">
            <button type="submit" class="btn btn-primary">Guardar solicitud en Oficina Virtual</button>
          </div>
        </form>
        <div id="cqConfirmBox" hidden style="margin-top:14px"></div>
      </section>
    `;
  }

  function renderClientJobs() {
    const client = getClient(state.activeClientId);
    const myJobs = state.jobs.filter(j => j.clientId === client.id);
    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Mis citas e instalaciones</h2>
            <p class="card-sub">Seguimiento actualizado por el equipo de ${COMPANY.name}</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-goto="quote">+ Pedir nueva cita</button>
        </div>

        ${myJobs.length === 0 ? `<div class="empty-state">Todavía no tienes citas registradas.</div>` : `
          <div class="item-list">
            ${myJobs.map(j => `
              <article class="item-box">
                <div class="item-top">
                  <div>
                    <div class="item-title">${esc(j.title)}</div>
                    <div class="item-meta">${esc(j.id)} · Fecha: <strong>${esc(j.date)}</strong> (${esc(j.slot)})</div>
                  </div>
                  <span class="badge ${statusBadgeClass(j.stage)}">${esc(j.stage)}</span>
                </div>
                ${renderStepper(j.stage)}
                <div class="item-meta">Dirección: ${esc(j.address)}</div>
                ${j.techNotes ? `<div class="item-meta" style="margin-top:4px">Notas: ${esc(j.techNotes)}</div>` : ""}
                <div class="btn-row" style="margin-top:10px">
                  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(COMPANY.phoneRaw, `Hola YJV Clima y Confort, soy ${client.name}. Quiero confirmar o cambiar mi cita ${j.id} del ${j.date} (${j.slot}).`)}">Confirmar / cambiar por WhatsApp</a>
                </div>
              </article>
            `).join("")}
          </div>
        `}
      </section>
    `;
  }

  function renderClientDocs() {
    const client = getClient(state.activeClientId);
    const myQuotes = state.quotes.filter(q => q.clientId === client.id);
    const myWarranties = state.warranties.filter(w => w.clientId === client.id);

    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Presupuestos y facturas</h2>
            <p class="card-sub">Pulsa en cualquier documento para verlo o descargarlo en PDF</p>
          </div>
        </div>
        ${myQuotes.length === 0 ? `<div class="empty-state">Aún no tienes presupuestos emitidos.</div>` : `
          <div class="item-list">
            ${myQuotes.map(q => {
              const t = quoteTotals(q);
              return `
                <div class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(q.id)} — ${esc(q.serviceType)}</div>
                      <div class="item-meta">Fecha: ${esc(q.date)} · ${esc(q.hasEquipment)}</div>
                    </div>
                    <div style="text-align:right">
                      <span class="badge ${statusBadgeClass(q.status)}">${esc(q.status)}</span>
                      <div class="item-price" style="margin-top:4px">${t.total > 0 ? euro(t.total) : "A medida"}</div>
                    </div>
                  </div>
                  <div class="btn-row" style="margin-top:10px">
                    <button type="button" class="btn btn-soft btn-sm" data-print-quote="${q.id}">Ver / Imprimir PDF</button>
                    ${q.status === "Presupuestado" ? `<button type="button" class="btn btn-primary btn-sm" data-accept-quote="${q.id}">Aceptar presupuesto</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Certificados de garantía (2 años en la instalación)</h2>
            <p class="card-sub">Se emiten automáticamente al finalizar cada instalación</p>
          </div>
        </div>
        ${myWarranties.length === 0 ? `<div class="empty-state">Cuando finalicemos tu instalación aparecerá aquí tu certificado de garantía de 2 años.</div>` : `
          <div class="item-list">
            ${myWarranties.map(w => `
              <div class="item-box">
                <div class="item-top">
                  <div>
                    <div class="item-title">${esc(w.id)} — ${esc(w.service)}</div>
                    <div class="item-meta">Válida del ${esc(w.startDate)} al <strong>${esc(w.endDate)}</strong></div>
                  </div>
                  <span class="badge badge-done">Vigente</span>
                </div>
                <div class="btn-row" style="margin-top:10px">
                  <button type="button" class="btn btn-soft btn-sm" data-print-warranty="${w.id}">Ver certificado PDF</button>
                </div>
              </div>
            `).join("")}
          </div>
        `}
      </section>
    `;
  }

  function renderClientTickets() {
    const client = getClient(state.activeClientId);
    const myTickets = state.tickets.filter(t => t.clientId === client.id);

    return `
      <div class="grid-2">
        <section class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">Abrir aviso de avería o mantenimiento</h2>
              <p class="card-sub">Cuéntanos qué ocurre con tu equipo</p>
            </div>
          </div>
          <form id="clientTicketForm">
            <div class="field">
              <label for="tkEquip">Equipo y estancia</label>
              <input id="tkEquip" name="equipment" required placeholder="Ej.: Split salón Mitsubishi / Conductos vivienda">
            </div>
            <div class="field">
              <label for="tkSymptom">Motivo del aviso</label>
              <select id="tkSymptom" name="symptom">
                <option>No enfría o no calienta</option>
                <option>Gotea agua por la unidad interior</option>
                <option>Hace ruido o vibración</option>
                <option>Mal olor / limpieza de filtros</option>
                <option>Código de error en pantalla</option>
                <option>Revisión y mantenimiento anual</option>
              </select>
            </div>
            <div class="field">
              <label for="tkUrgency">Prioridad</label>
              <select id="tkUrgency" name="urgency">
                <option value="Normal">Normal</option>
                <option value="Preferente">Preferente</option>
              </select>
            </div>
            <div class="field">
              <label for="tkDetails">Detalles adicionales</label>
              <textarea id="tkDetails" name="details" rows="3" placeholder="Cuéntanos desde cuándo pasa y tu disponibilidad (L–S 9:00–17:00)."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Enviar aviso a Oficina</button>
          </form>
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">Mis avisos</h2>
              <p class="card-sub">Historial de mantenimiento e incidencias</p>
            </div>
          </div>
          ${myTickets.length === 0 ? `<div class="empty-state">No tienes avisos abiertos.</div>` : `
            <div class="item-list">
              ${myTickets.map(t => `
                <div class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(t.symptom)}</div>
                      <div class="item-meta">${esc(t.id)} · ${esc(t.date)} · ${esc(t.equipment)}</div>
                    </div>
                    <span class="badge ${statusBadgeClass(t.status)}">${esc(t.status)}</span>
                  </div>
                  ${t.details ? `<p class="item-meta">${esc(t.details)}</p>` : ""}
                </div>
              `).join("")}
            </div>
          `}
        </section>
      </div>
    `;
  }

  /* ==================== OFFICE PANEL VIEWS ==================== */

  function renderOfficeHome() {
    const newQuotes = state.quotes.filter(q => q.status === "Nuevo").length;
    const activeJobs = state.jobs.filter(j => j.stage !== "Finalizado").length;
    const openTickets = state.tickets.filter(t => t.status === "Abierto").length;
    const monthTotal = state.quotes
      .filter(q => q.status === "Aceptado" || q.status === "Facturado")
      .reduce((s, q) => s + quoteTotals(q).total, 0);

    return `
      <section class="hero-card">
        <div>
          <h1>Panel Oficina — ${COMPANY.name}</h1>
          <p>Gestiona solicitudes de clientes, presupuestos, agenda de instalaciones, avisos y certificados de garantía desde el móvil o el ordenador.</p>
          <div class="hero-meta">
            <span class="hero-chip">${COMPANY.address}</span>
            <span class="hero-chip">Tarifa base 1x1: 250 € + IVA</span>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btnQuickNewQuote">+ Nuevo presupuesto</button>
          <button type="button" class="btn btn-outline" id="btnQuickNewClient" style="color:var(--blue-900)">+ Nuevo cliente</button>
        </div>
      </section>

      <div class="grid-kpis">
        <div class="kpi-card">
          <div class="kpi-label">Solicitudes nuevas</div>
          <div class="kpi-val">${newQuotes}</div>
          <div class="kpi-sub">Pendientes de valorar</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Citas activas</div>
          <div class="kpi-val">${activeJobs}</div>
          <div class="kpi-sub">En agenda / curso</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avisos abiertos</div>
          <div class="kpi-val">${openTickets}</div>
          <div class="kpi-sub">Averías y limpieza</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Aceptado / Facturado</div>
          <div class="kpi-val">${euro(monthTotal)}</div>
          <div class="kpi-sub">IVA incluido</div>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">Próximas citas</h2>
            <button type="button" class="btn btn-soft btn-sm" data-goto="agenda">Ver agenda</button>
          </div>
          <div class="item-list">
            ${state.jobs.filter(j => j.stage !== "Finalizado").slice(0, 3).map(j => {
              const c = getClient(j.clientId);
              return `
                <div class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(j.title)}</div>
                      <div class="item-meta">${esc(c.name)} · ${esc(j.date)} (${esc(j.slot)})</div>
                    </div>
                    <span class="badge ${statusBadgeClass(j.stage)}">${esc(j.stage)}</span>
                  </div>
                </div>
              `;
            }).join("") || `<div class="empty-state">No hay citas pendientes.</div>`}
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <h2 class="card-title">Últimos presupuestos</h2>
            <button type="button" class="btn btn-soft btn-sm" data-goto="quotes">Gestionar todos</button>
          </div>
          <div class="item-list">
            ${state.quotes.slice(0, 3).map(q => {
              const c = getClient(q.clientId);
              const t = quoteTotals(q);
              return `
                <div class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(q.id)} · ${esc(c.name)}</div>
                      <div class="item-meta">${esc(q.serviceType)}</div>
                    </div>
                    <div style="text-align:right">
                      <span class="badge ${statusBadgeClass(q.status)}">${esc(q.status)}</span>
                      <div class="item-price">${t.total > 0 ? euro(t.total) : "A medida"}</div>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      </div>
    `;
  }

  function renderOfficeQuotes() {
    const statuses = ["Todos", "Nuevo", "Presupuestado", "Aceptado", "Facturado"];
    const list = quoteFilter === "Todos" ? state.quotes : state.quotes.filter(q => q.status === quoteFilter);

    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Solicitudes y presupuestos</h2>
            <p class="card-sub">Crea presupuestos, envíalos por WhatsApp o pásalos a cita</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnOpenNewQuote">+ Nuevo presupuesto</button>
        </div>

        <div class="filter-row">
          ${statuses.map(st => `<button type="button" class="pill ${quoteFilter === st ? "active" : ""}" data-qfilter="${st}">${st}</button>`).join("")}
        </div>

        ${list.length === 0 ? `<div class="empty-state">No hay presupuestos en este estado.</div>` : `
          <div class="item-list">
            ${list.map(q => {
              const c = getClient(q.clientId);
              const t = quoteTotals(q);
              const waText = `Hola ${c.name}, te enviamos tu presupuesto ${q.id} de ${COMPANY.name} (${q.serviceType}). Total: ${t.total > 0 ? euro(t.total) + " (IVA incluido)" : "a confirmar tras visita"}. Incluye garantía de 2 años en la instalación. Tel. ${COMPANY.phoneDisplay}.`;
              return `
                <article class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(q.id)} — ${esc(c.name)}</div>
                      <div class="item-meta">${esc(q.serviceType)} · ${esc(q.date)} · ${esc(q.hasEquipment)}</div>
                      ${q.notes ? `<div class="item-meta" style="margin-top:4px">${esc(q.notes)}</div>` : ""}
                    </div>
                    <div style="text-align:right">
                      <span class="badge ${statusBadgeClass(q.status)}">${esc(q.status)}</span>
                      <div class="item-price" style="margin-top:4px">${t.total > 0 ? euro(t.total) : "Sin valorar"}</div>
                      ${t.total > 0 ? `<div class="item-meta">Base ${euro(t.net)} + IVA</div>` : ""}
                    </div>
                  </div>
                  <div class="btn-row" style="margin-top:10px">
                    <button type="button" class="btn btn-soft btn-sm" data-print-quote="${q.id}">Ver / PDF</button>
                    <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(c.phone, waText)}">WhatsApp cliente</a>
                    ${q.status === "Nuevo" ? `<button type="button" class="btn btn-outline btn-sm" data-set-qstatus="${q.id}|Presupuestado">Marcar presupuestado</button>` : ""}
                    ${q.status === "Presupuestado" ? `<button type="button" class="btn btn-outline btn-sm" data-set-qstatus="${q.id}|Aceptado">Marcar aceptado</button>` : ""}
                    ${q.status === "Aceptado" ? `<button type="button" class="btn btn-outline btn-sm" data-set-qstatus="${q.id}|Facturado">Marcar facturado</button>` : ""}
                    <button type="button" class="btn btn-blue btn-sm" data-quote-to-job="${q.id}">Crear cita</button>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        `}
      </section>
    `;
  }

  function renderOfficeAgenda() {
    const stages = ["Solicitado", "Presupuestado", "Cita confirmada", "En instalación", "Finalizado"];
    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Agenda de instalaciones y visitas</h2>
            <p class="card-sub">Al marcar "Finalizado", se genera automáticamente la garantía de 2 años en el portal del cliente</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnOpenNewJob">+ Nueva cita</button>
        </div>

        <div class="item-list">
          ${state.jobs.map(j => {
            const c = getClient(j.clientId);
            const curIdx = stages.indexOf(j.stage);
            const nextStage = curIdx >= 0 && curIdx < stages.length - 1 ? stages[curIdx + 1] : null;
            return `
              <article class="item-box">
                <div class="item-top">
                  <div>
                    <div class="item-title">${esc(j.title)} — ${esc(c.name)}</div>
                    <div class="item-meta">${esc(j.id)} · <strong>${esc(j.date)}</strong> (${esc(j.slot)}) · ${esc(j.address)}</div>
                    ${j.techNotes ? `<div class="item-meta" style="margin-top:4px">Notas: ${esc(j.techNotes)}</div>` : ""}
                  </div>
                  <span class="badge ${statusBadgeClass(j.stage)}">${esc(j.stage)}</span>
                </div>
                <div class="btn-row" style="margin-top:10px">
                  ${nextStage ? `<button type="button" class="btn btn-primary btn-sm" data-advance-job="${j.id}|${nextStage}">Pasar a: ${nextStage}</button>` : `<span class="item-meta">Instalación finalizada y garantía emitida</span>`}
                  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(c.phone, `Hola ${c.name}, te recordamos tu cita con ${COMPANY.name} el ${j.date} (${j.slot}) en ${j.address}.`)}">Recordatorio WhatsApp</a>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Avisos de averías y mantenimiento</h2>
            <p class="card-sub">Enviados por clientes desde su oficina virtual</p>
          </div>
        </div>
        ${state.tickets.length === 0 ? `<div class="empty-state">No hay avisos registrados.</div>` : `
          <div class="item-list">
            ${state.tickets.map(t => {
              const c = getClient(t.clientId);
              return `
                <div class="item-box">
                  <div class="item-top">
                    <div>
                      <div class="item-title">${esc(t.symptom)} — ${esc(c.name)}</div>
                      <div class="item-meta">${esc(t.id)} · ${esc(t.date)} · ${esc(t.equipment)} · Prioridad: ${esc(t.urgency)}</div>
                      ${t.details ? `<div class="item-meta" style="margin-top:4px">${esc(t.details)}</div>` : ""}
                    </div>
                    <span class="badge ${statusBadgeClass(t.status)}">${esc(t.status)}</span>
                  </div>
                  <div class="btn-row" style="margin-top:10px">
                    ${t.status === "Abierto" ? `<button type="button" class="btn btn-soft btn-sm" data-resolve-ticket="${t.id}">Marcar resuelto</button>` : ""}
                    <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(c.phone, `Hola ${c.name}, hemos recibido tu aviso ${t.id} (${t.symptom}) en ${COMPANY.name}. ¿Qué día de lunes a sábado (9:00–17:00) te viene bien?`)}">Responder por WhatsApp</a>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </section>
    `;
  }

  function renderOfficeClients() {
    const q = clientSearch.trim().toLowerCase();
    const list = state.clients.filter(c =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );

    return `
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Cartera de clientes (${state.clients.length})</h2>
            <p class="card-sub">Historial de equipos, direcciones y contacto directo</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" id="btnOpenNewClient">+ Nuevo cliente</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnExportBackup">Exportar copia</button>
          </div>
        </div>

        <div class="field">
          <input id="inputClientSearch" type="search" placeholder="Buscar por nombre, barrio o teléfono..." value="${esc(clientSearch)}">
        </div>

        <div class="item-list">
          ${list.map(c => {
            const cJobs = state.jobs.filter(j => j.clientId === c.id).length;
            const cWarr = state.warranties.filter(w => w.clientId === c.id).length;
            return `
              <div class="item-box">
                <div class="item-top">
                  <div>
                    <div class="item-title">${esc(c.name)}</div>
                    <div class="item-meta">${esc(c.address)}</div>
                    <div class="item-meta">Tel: ${esc(c.phone)} · Equipo: ${esc(c.equipment || "Sin especificar")}</div>
                  </div>
                  <span class="badge badge-quoted">${cJobs} citas · ${cWarr} garantías</span>
                </div>
                <div class="btn-row" style="margin-top:10px">
                  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(c.phone, `Hola ${c.name}, te escribimos desde ${COMPANY.name}.`)}">WhatsApp</a>
                  <a class="btn btn-outline btn-sm" href="tel:${esc(c.phone.replace(/\s+/g, ""))}">Llamar</a>
                  <button type="button" class="btn btn-soft btn-sm" data-preview-client="${c.id}">Ver su portal cliente</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  /* ==================== MODALS (DOCUMENTS & FORMS) ==================== */

  function openQuoteDocModal(quoteId) {
    const q = state.quotes.find(x => x.id === quoteId);
    if (!q) return;
    const c = getClient(q.clientId);
    const t = quoteTotals(q);
    const docLabel = q.status === "Facturado" ? "FACTURA" : "PRESUPUESTO";

    openModal(`${docLabel} ${q.id}`, `
      <div class="doc-sheet">
        <div class="doc-head">
          <div>
            <h2 style="color:var(--blue-900);font-size:1.15rem">${COMPANY.name}</h2>
            <div class="item-meta">${COMPANY.address}</div>
            <div class="item-meta">Tel. y WhatsApp: ${COMPANY.phoneDisplay} · ${COMPANY.hours}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;color:var(--orange-600)">${docLabel} ${esc(q.id)}</div>
            <div class="item-meta">Fecha: ${esc(q.date)}</div>
            <div class="item-meta">Estado: ${esc(q.status)}</div>
          </div>
        </div>

        <div style="margin-bottom:12px">
          <strong>Cliente:</strong> ${esc(c.name)}<br>
          <span class="item-meta">${esc(c.address)} · Tel. ${esc(c.phone)}</span>
        </div>

        <table class="doc-table">
          <thead>
            <tr><th>Concepto</th><th>Ud.</th><th>Precio</th><th>Importe</th></tr>
          </thead>
          <tbody>
            ${(q.lines && q.lines.length ? q.lines : [{ desc: q.serviceType + " (pendiente de valorar)", qty: 1, price: 0 }]).map(l => `
              <tr>
                <td>${esc(l.desc)}</td>
                <td>${l.qty}</td>
                <td>${euro(l.price)}</td>
                <td>${euro((Number(l.qty) || 0) * (Number(l.price) || 0))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="doc-totals">
          <div><span>Base imponible</span><span>${euro(t.net)}</span></div>
          <div><span>IVA (21%)</span><span>${euro(t.vat)}</span></div>
          <div class="grand"><span>TOTAL</span><span>${euro(t.total)}</span></div>
        </div>

        <p class="item-meta" style="margin-top:16px">
          Condiciones: Garantía de 2 años en la instalación realizada por ${COMPANY.name}. Los equipos se presupuestan aparte según marca y modelo.
          ${q.notes ? `<br>Observaciones: ${esc(q.notes)}` : ""}
        </p>
      </div>

      <div class="btn-row no-print" style="margin-top:14px">
        <button type="button" class="btn btn-blue" onclick="window.print()">Imprimir / Guardar PDF</button>
        <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${waLink(c.phone, `Hola ${c.name}, te compartimos el ${docLabel.toLowerCase()} ${q.id} de ${COMPANY.name} por importe total de ${euro(t.total)} (IVA incluido).`)}">Enviar resumen por WhatsApp</a>
      </div>
    `);
  }

  function openWarrantyDocModal(warrantyId) {
    const w = state.warranties.find(x => x.id === warrantyId);
    if (!w) return;
    const c = getClient(w.clientId);

    openModal(`Certificado de Garantía ${w.id}`, `
      <div class="doc-sheet">
        <div class="doc-head">
          <div>
            <h2 style="color:var(--blue-900);font-size:1.15rem">${COMPANY.name}</h2>
            <div class="item-meta">${COMPANY.address}</div>
            <div class="item-meta">Tel. ${COMPANY.phoneDisplay}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;color:var(--green-700)">CERTIFICADO DE GARANTÍA</div>
            <div class="item-meta">Ref. ${esc(w.id)}</div>
          </div>
        </div>

        <p style="margin-bottom:10px"><strong>Titular:</strong> ${esc(c.name)} (${esc(c.phone)})</p>
        <p style="margin-bottom:10px"><strong>Instalación:</strong> ${esc(w.service)}</p>
        <p style="margin-bottom:10px"><strong>Dirección:</strong> ${esc(w.address)}</p>
        <p style="margin-bottom:14px"><strong>Vigencia:</strong> 2 años en la instalación — del <strong>${esc(w.startDate)}</strong> al <strong>${esc(w.endDate)}</strong>.</p>
        <p class="item-meta">${esc(w.notes)} La garantía del fabricante del equipo se gestiona según condiciones de cada marca.</p>
      </div>
      <div class="btn-row no-print" style="margin-top:14px">
        <button type="button" class="btn btn-blue" onclick="window.print()">Imprimir / Guardar PDF</button>
      </div>
    `);
  }

  function openNewQuoteModal() {
    openModal("Nuevo presupuesto", `
      <form id="officeQuoteForm">
        <div class="form-grid">
          <div class="field">
            <label for="oqClient">Cliente</label>
            <select id="oqClient" name="clientId">
              ${state.clients.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="oqService">Servicio</label>
            <input id="oqService" name="serviceType" value="Instalación básica Split 1x1" required>
          </div>
        </div>

        <div class="field">
          <label>Conceptos (base imponible sin IVA)</label>
          <div id="oqLines">
            <div class="line-row">
              <input type="text" class="l-desc" value="Instalación básica split 1x1" required>
              <input type="number" class="l-qty" value="1" min="1" step="1" required>
              <input type="number" class="l-price" value="250" min="0" step="0.5" required>
              <button type="button" class="btn btn-outline btn-sm" onclick="this.parentElement.remove()">×</button>
            </div>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="btnAddQuoteLine" style="align-self:flex-start;margin-top:4px">+ Añadir concepto</button>
        </div>

        <div class="field">
          <label for="oqNotes">Notas / condiciones</label>
          <textarea id="oqNotes" name="notes" rows="2" placeholder="Ej.: Equipos se presupuestan aparte según modelo. Garantía de 2 años en la instalación."></textarea>
        </div>

        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar presupuesto</button>
        </div>
      </form>
    `);

    document.getElementById("btnAddQuoteLine").addEventListener("click", () => {
      const row = document.createElement("div");
      row.className = "line-row";
      row.innerHTML = `
        <input type="text" class="l-desc" placeholder="Concepto (ej. metro extra / soporte)" required>
        <input type="number" class="l-qty" value="1" min="1" step="1" required>
        <input type="number" class="l-price" value="0" min="0" step="0.5" required>
        <button type="button" class="btn btn-outline btn-sm" onclick="this.parentElement.remove()">×</button>
      `;
      document.getElementById("oqLines").appendChild(row);
    });

    document.getElementById("officeQuoteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const lines = [...document.querySelectorAll("#oqLines .line-row")].map(r => ({
        desc: r.querySelector(".l-desc").value.trim(),
        qty: Number(r.querySelector(".l-qty").value) || 1,
        price: Number(r.querySelector(".l-price").value) || 0
      })).filter(l => l.desc);

      const num = 16 + state.quotes.length;
      const newQ = {
        id: `PRES-2026-0${num}`,
        clientId: fd.get("clientId"),
        date: new Date().toISOString().slice(0, 10),
        serviceType: fd.get("serviceType").trim(),
        status: "Presupuestado",
        hasEquipment: "Según presupuesto",
        notes: fd.get("notes").trim(),
        lines
      };
      state.quotes.unshift(newQ);
      saveState();
      closeModal();
      tab = "quotes";
      render();
      showToast(`Presupuesto ${newQ.id} creado`);
    });
  }

  function openNewClientModal() {
    openModal("Nuevo cliente", `
      <form id="officeClientForm">
        <div class="field">
          <label for="ncName">Nombre y apellidos</label>
          <input id="ncName" name="name" required placeholder="Ej.: Marta Gómez">
        </div>
        <div class="field">
          <label for="ncPhone">Teléfono / WhatsApp</label>
          <input id="ncPhone" name="phone" required placeholder="Ej.: 600 123 456">
        </div>
        <div class="field">
          <label for="ncAddress">Dirección en Madrid</label>
          <input id="ncAddress" name="address" required placeholder="Calle, número, piso y barrio">
        </div>
        <div class="field">
          <label for="ncEquip">Equipo / notas</label>
          <input id="ncEquip" name="equipment" placeholder="Ej.: Split 1x1 salón">
        </div>
        <button type="submit" class="btn btn-primary">Guardar cliente</button>
      </form>
    `);

    document.getElementById("officeClientForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const c = {
        id: "cli-" + Date.now().toString(36),
        name: fd.get("name").trim(),
        phone: fd.get("phone").trim(),
        address: fd.get("address").trim(),
        equipment: fd.get("equipment").trim()
      };
      state.clients.unshift(c);
      saveState();
      closeModal();
      render();
      showToast(`Cliente ${c.name} añadido`);
    });
  }

  function openNewJobModal(prefillQuoteId = null) {
    const pq = prefillQuoteId ? state.quotes.find(q => q.id === prefillQuoteId) : null;
    const defaultClient = pq ? getClient(pq.clientId) : state.clients[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    openModal("Programar cita / instalación", `
      <form id="officeJobForm">
        <div class="field">
          <label for="njClient">Cliente</label>
          <select id="njClient" name="clientId">
            ${state.clients.map(c => `<option value="${c.id}" ${c.id === defaultClient.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="njTitle">Trabajo</label>
          <input id="njTitle" name="title" required value="${esc(pq ? pq.serviceType : "Instalación básica Split 1x1")}">
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="njDate">Fecha</label>
            <input id="njDate" name="date" type="date" required value="${tomorrow}">
          </div>
          <div class="field">
            <label for="njSlot">Franja (L–S 9:00–17:00)</label>
            <select id="njSlot" name="slot">
              <option>09:00 – 12:00</option>
              <option>10:00 – 13:00</option>
              <option>12:00 – 15:00</option>
              <option>14:00 – 17:00</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="njNotes">Notas técnicas</label>
          <textarea id="njNotes" name="techNotes" rows="2" placeholder="Material necesario, acceso, etc."></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Guardar cita</button>
      </form>
    `);

    document.getElementById("officeJobForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const client = getClient(fd.get("clientId"));
      const job = {
        id: "CITA-" + (103 + state.jobs.length),
        clientId: client.id,
        quoteId: pq ? pq.id : "",
        title: fd.get("title").trim(),
        address: client.address,
        date: fd.get("date"),
        slot: fd.get("slot"),
        stage: "Cita confirmada",
        techNotes: fd.get("techNotes").trim()
      };
      state.jobs.unshift(job);
      saveState();
      closeModal();
      tab = "agenda";
      render();
      showToast(`Cita ${job.id} programada`);
    });
  }

  /* ==================== MAIN RENDER & EVENTS ==================== */

  function render() {
    renderNav();
    const root = document.getElementById("appRoot");

    if (mode === "client") {
      if (tab === "home") root.innerHTML = renderClientHome();
      else if (tab === "quote") root.innerHTML = renderClientQuoteForm();
      else if (tab === "jobs") root.innerHTML = renderClientJobs();
      else if (tab === "docs") root.innerHTML = renderClientDocs();
      else if (tab === "tickets") root.innerHTML = renderClientTickets();
    } else {
      if (tab === "home") root.innerHTML = renderOfficeHome();
      else if (tab === "quotes") root.innerHTML = renderOfficeQuotes();
      else if (tab === "agenda") root.innerHTML = renderOfficeAgenda();
      else if (tab === "clients") root.innerHTML = renderOfficeClients();
    }

    bindViewEvents();
  }

  function bindViewEvents() {
    const selClient = document.getElementById("selectDemoClient");
    if (selClient) {
      selClient.addEventListener("change", () => {
        state.activeClientId = selClient.value;
        saveState();
        render();
      });
    }

    const cqService = document.getElementById("cqService");
    if (cqService) {
      const box = document.getElementById("cqPriceBox");
      cqService.addEventListener("change", () => {
        if (cqService.value === "Instalación básica Split 1x1") {
          box.innerHTML = `
            <strong>Instalación básica Split 1x1: 250 € + IVA (302,50 € IVA incluido)</strong>
            <p>Incluye garantía de 2 años en la instalación. Los equipos se presupuestan aparte según marca y modelo.</p>
          `;
        } else {
          box.innerHTML = `
            <strong>${esc(cqService.value)}: presupuesto a medida</strong>
            <p>Te enviamos presupuesto cerrado sin compromiso. Garantía de 2 años en todas las instalaciones.</p>
          `;
        }
      });
    }

    const cqForm = document.getElementById("clientQuoteForm");
    if (cqForm) {
      cqForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(cqForm);
        const serviceType = fd.get("serviceType");
        const isSplitBasic = serviceType === "Instalación básica Split 1x1";
        const client = getClient(state.activeClientId);
        client.name = fd.get("name").trim() || client.name;
        client.phone = fd.get("phone").trim() || client.phone;
        client.address = fd.get("address").trim() || client.address;

        const id = `PRES-2026-0${16 + state.quotes.length}`;
        const newQ = {
          id,
          clientId: client.id,
          date: new Date().toISOString().slice(0, 10),
          serviceType,
          status: "Nuevo",
          hasEquipment: fd.get("hasEquipment"),
          notes: fd.get("notes").trim(),
          lines: isSplitBasic
            ? [{ desc: "Instalación básica split 1x1", qty: 1, price: COMPANY.splitBasicNet }]
            : []
        };
        state.quotes.unshift(newQ);
        saveState();

        const waMsg = `Hola ${COMPANY.name}, solicito presupuesto (${id}): ${serviceType}. ${newQ.hasEquipment}. Nombre: ${client.name}. Dirección: ${client.address}. ${newQ.notes}`;
        const box = document.getElementById("cqConfirmBox");
        box.hidden = false;
        box.innerHTML = `
          <div class="item-box" style="border-color:var(--green-700);background:var(--green-100)">
            <strong>Solicitud ${id} registrada correctamente.</strong>
            <p class="item-meta" style="margin:4px 0 10px">Ya la tienes en "Documentos" y también aparece en "Panel Oficina".</p>
            <div class="btn-row">
              <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${waLink(COMPANY.phoneRaw, waMsg)}">Enviar también por WhatsApp</a>
              <button type="button" class="btn btn-outline btn-sm" data-print-quote="${id}">Ver resumen PDF</button>
            </div>
          </div>
        `;
        showToast(`Solicitud ${id} enviada`);
      });
    }

    const tkForm = document.getElementById("clientTicketForm");
    if (tkForm) {
      tkForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(tkForm);
        const tk = {
          id: "AV-" + (205 + state.tickets.length),
          clientId: state.activeClientId,
          date: new Date().toISOString().slice(0, 10),
          equipment: fd.get("equipment").trim(),
          symptom: fd.get("symptom"),
          urgency: fd.get("urgency"),
          status: "Abierto",
          details: fd.get("details").trim()
        };
        state.tickets.unshift(tk);
        saveState();
        render();
        showToast(`Aviso ${tk.id} registrado`);
      });
    }

    const searchInput = document.getElementById("inputClientSearch");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        clientSearch = searchInput.value;
        render();
        const fresh = document.getElementById("inputClientSearch");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };
    bindClick("btnQuickNewQuote", openNewQuoteModal);
    bindClick("btnOpenNewQuote", openNewQuoteModal);
    bindClick("btnQuickNewClient", openNewClientModal);
    bindClick("btnOpenNewClient", openNewClientModal);
    bindClick("btnOpenNewJob", () => openNewJobModal());
    bindClick("btnExportBackup", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `oficina-clima-copia-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Copia de seguridad descargada");
    });
  }

  // Global delegated clicks
  document.addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-mode]");
    if (modeBtn) {
      mode = modeBtn.dataset.mode;
      tab = "home";
      render();
      return;
    }

    const tabBtn = e.target.closest("[data-tab]");
    if (tabBtn) {
      tab = tabBtn.dataset.tab;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const gotoBtn = e.target.closest("[data-goto]");
    if (gotoBtn) {
      tab = gotoBtn.dataset.goto;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const qf = e.target.closest("[data-qfilter]");
    if (qf) {
      quoteFilter = qf.dataset.qfilter;
      render();
      return;
    }

    const printQ = e.target.closest("[data-print-quote]");
    if (printQ) {
      openQuoteDocModal(printQ.dataset.printQuote);
      return;
    }

    const printW = e.target.closest("[data-print-warranty]");
    if (printW) {
      openWarrantyDocModal(printW.dataset.printWarranty);
      return;
    }

    const accQ = e.target.closest("[data-accept-quote]");
    if (accQ) {
      const q = state.quotes.find(x => x.id === accQ.dataset.acceptQuote);
      if (q) {
        q.status = "Aceptado";
        saveState();
        render();
        showToast(`Presupuesto ${q.id} aceptado`);
      }
      return;
    }

    const setQs = e.target.closest("[data-set-qstatus]");
    if (setQs) {
      const [id, st] = setQs.dataset.setQstatus.split("|");
      const q = state.quotes.find(x => x.id === id);
      if (q) {
        q.status = st;
        saveState();
        render();
        showToast(`${q.id} marcado como ${st}`);
      }
      return;
    }

    const q2j = e.target.closest("[data-quote-to-job]");
    if (q2j) {
      openNewJobModal(q2j.dataset.quoteToJob);
      return;
    }

    const advJob = e.target.closest("[data-advance-job]");
    if (advJob) {
      const [id, nextStage] = advJob.dataset.advanceJob.split("|");
      const j = state.jobs.find(x => x.id === id);
      if (j) {
        j.stage = nextStage;
        if (nextStage === "Finalizado" && !state.warranties.some(w => w.jobId === j.id)) {
          const today = new Date();
          const end = new Date(today);
          end.setFullYear(end.getFullYear() + COMPANY.warrantyYears);
          state.warranties.unshift({
            id: "GAR-" + today.getFullYear() + "-" + String(100 + state.warranties.length),
            clientId: j.clientId,
            jobId: j.id,
            service: j.title,
            address: j.address,
            startDate: today.toISOString().slice(0, 10),
            endDate: end.toISOString().slice(0, 10),
            notes: "Garantía de 2 años sobre la instalación realizada por YJV Clima y Confort."
          });
          showToast("Instalación finalizada y garantía de 2 años emitida");
        } else {
          showToast(`Cita ${j.id}: ${nextStage}`);
        }
        saveState();
        render();
      }
      return;
    }

    const resTk = e.target.closest("[data-resolve-ticket]");
    if (resTk) {
      const tk = state.tickets.find(x => x.id === resTk.dataset.resolveTicket);
      if (tk) {
        tk.status = "Resuelto";
        saveState();
        render();
        showToast(`Aviso ${tk.id} resuelto`);
      }
      return;
    }

    const prevCli = e.target.closest("[data-preview-client]");
    if (prevCli) {
      state.activeClientId = prevCli.dataset.previewClient;
      mode = "client";
      tab = "home";
      saveState();
      render();
      showToast("Viendo portal del cliente seleccionado");
      return;
    }
  });

  document.getElementById("modalClose").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });
  document.getElementById("btnResetDemo").addEventListener("click", () => {
    state = seedData();
    saveState();
    render();
    showToast("Datos de ejemplo restaurados");
  });

  render();
})();
