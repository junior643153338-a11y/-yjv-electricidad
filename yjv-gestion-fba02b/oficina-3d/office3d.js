(() => {
  "use strict";

  const OX = 460;
  const OY = 165;

  function iso(x, y, z = 0) {
    return [+(OX + (x - y)).toFixed(1), +(OY + (x + y) * 0.5 - z).toFixed(1)];
  }

  function pts(coords) {
    return coords.map(([x, y, z]) => iso(x, y, z).join(",")).join(" ");
  }

  function poly(coords, fill, stroke = "none", strokeWidth = 0, extra = "") {
    return `<polygon points="${pts(coords)}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${extra}/>`;
  }

  // Draws an axis-aligned 3D isometric box from (x,y,z) with dimensions (dx,dy,dz)
  function box(x, y, z, dx, dy, dz, colors) {
    const top = poly([
      [x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]
    ], colors.top, colors.stroke || "rgba(13,18,24,0.35)", colors.sw ?? 0.6);
    const right = poly([
      [x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]
    ], colors.right, colors.stroke || "rgba(13,18,24,0.35)", colors.sw ?? 0.6);
    const left = poly([
      [x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]
    ], colors.left, colors.stroke || "rgba(13,18,24,0.35)", colors.sw ?? 0.6);
    return left + right + top;
  }

  // Stylized 3D character with torso, head, chair/shadow & floating activity badge
  function character3D(x, y, shirtColor, accentColor, name, roomKey, isBusy = false, isDemo = true) {
    const [cx, cy] = iso(x, y, 0);
    const busyCls = isBusy ? "is-busy" : "";
    const tagText = isDemo ? `${name} · Demo` : name;
    const tagW = isDemo ? 66 : 48;
    return `
      <g class="char-bob ${busyCls}" data-char-room="${roomKey}">
        <ellipse cx="${cx}" cy="${cy + 2}" rx="12" ry="6" fill="rgba(0,0,0,0.36)"/>
        <!-- Legs -->
        <rect x="${cx - 5}" y="${cy - 14}" width="4" height="14" rx="2" fill="#1e293b"/>
        <rect x="${cx + 1}" y="${cy - 14}" width="4" height="14" rx="2" fill="#1e293b"/>
        <!-- Torso -->
        <path d="M${cx - 8} ${cy - 30} Q${cx} ${cy - 34} ${cx + 8} ${cy - 30} L${cx + 7} ${cy - 13} L${cx - 7} ${cy - 13} Z" fill="${shirtColor}" stroke="#0d1218" stroke-width="0.8"/>
        <path d="M${cx - 3} ${cy - 30} L${cx + 3} ${cy - 30} L${cx} ${cy - 22} Z" fill="${accentColor}"/>
        <!-- Head -->
        <circle cx="${cx}" cy="${cy - 38}" r="7.2" fill="#f3c9a6" stroke="#0d1218" stroke-width="0.8"/>
        <path d="M${cx - 7} ${cy - 39} Q${cx} ${cy - 48} ${cx + 7} ${cy - 39} Z" fill="#1e293b"/>
        <!-- Activity tag -->
        <g transform="translate(${cx}, ${cy - 54})">
          <rect x="${-tagW / 2}" y="-11" width="${tagW}" height="16" rx="8" fill="rgba(13,18,24,0.88)" stroke="${isBusy ? "#38bdf8" : "rgba(148,179,212,0.4)"}" stroke-width="1"/>
          <circle cx="${-tagW / 2 + 9}" cy="-3" r="2.7" fill="${isBusy ? "#4ade80" : "#7dd3fc"}"/>
          <text x="4" y="0" text-anchor="middle" fill="#f1f5f9" font-size="8.2" font-weight="700">${tagText}</text>
        </g>
      </g>
    `;
  }

  // Wall-mounted 3D Split AC unit (in Recepción) with animated ice-blue air waves
  function splitAcWallUnit(x, y, z) {
    const body = box(x, y, z, 38, 10, 13, {
      top: "#e2f1fc",
      left: "#c5dff3",
      right: "#93c5e8"
    });
    const [lx1, ly1] = iso(x + 6, y + 10, z + 3);
    const [lx2, ly2] = iso(x + 32, y + 10, z + 3);
    const [w1x, w1y] = iso(x + 10, y + 26, z - 6);
    const [w2x, w2y] = iso(x + 20, y + 32, z - 10);
    const [w3x, w3y] = iso(x + 30, y + 26, z - 6);
    return `
      <g class="split-unit">
        ${body}
        <line x1="${lx1}" y1="${ly1}" x2="${lx2}" y2="${ly2}" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round"/>
        <circle cx="${lx2 - 3}" cy="${ly2 - 3}" r="1.8" fill="#4ade80"/>
        <path class="ac-wave" d="M${lx1 + 2} ${ly1 + 2} Q${(lx1 + w1x) / 2} ${(ly1 + w1y) / 2 + 5} ${w1x} ${w1y}" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>
        <path class="ac-wave" d="M${(lx1 + lx2) / 2} ${(ly1 + ly2) / 2 + 2} Q${(lx1 + lx2) / 2 - 4} ${w2y - 4} ${w2x} ${w2y}" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        <path class="ac-wave" d="M${lx2 - 2} ${ly2 + 2} Q${(lx2 + w3x) / 2} ${(ly2 + w3y) / 2 + 5} ${w3x} ${w3y}" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    `;
  }

  // 3D Outdoor Condenser Unit (Unidad Exterior in Taller) with animated spinning fan
  function outdoorUnit3D(x, y, z, fastFan = false) {
    const casing = box(x, y, z, 28, 16, 26, {
      top: "#cbd5e1",
      left: "#94a3b8",
      right: "#64748b"
    });
    // Fan grille centered on front-left face (y + 16)
    const [fx, fy] = iso(x + 11, y + 16.4, z + 13);
    const [pipe1x, pipe1y] = iso(x + 28, y + 8, z + 8);
    const [pipe2x, pipe2y] = iso(x + 38, y + 8, z + 8);
    const [pipe3x, pipe3y] = iso(x + 38, y + 8, z + 24);
    return `
      <g class="outdoor-unit">
        ${casing}
        <circle cx="${fx}" cy="${fy}" r="9.2" fill="#1e293b" stroke="#38bdf8" stroke-width="1.1"/>
        <g class="fan-blades ${fastFan ? "is-fast" : ""}">
          <line x1="${fx - 6.5}" y1="${fy}" x2="${fx + 6.5}" y2="${fy}" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="${fx}" y1="${fy - 6.5}" x2="${fx}" y2="${fy + 6.5}" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="${fx}" cy="${fy}" r="2.2" fill="#e2e8f0"/>
        </g>
        <!-- Copper refrigerant pipes -->
        <polyline points="${pipe1x},${pipe1y} ${pipe2x},${pipe2y} ${pipe3x},${pipe3y}" fill="none" stroke="#d98b4e" stroke-width="2.4" stroke-linejoin="round"/>
      </g>
    `;
  }

  function roomLabel(x, y, title, countText, isLit) {
    const [lx, ly] = iso(x, y, 4);
    return `
      <g class="room-label-pill" transform="translate(${lx}, ${ly})">
        <rect x="-54" y="-12" width="108" height="23" rx="11.5" fill="rgba(13,18,24,0.9)" stroke="${isLit ? "#38bdf8" : "rgba(148,179,212,0.45)"}" stroke-width="${isLit ? 1.6 : 1}"/>
        <text x="${countText ? -10 : 0}" y="3" text-anchor="middle" fill="#f8fafc" font-size="10.2" font-weight="800">${title}</text>
        ${countText ? `
          <rect x="26" y="-8.5" width="22" height="16" rx="8" fill="${isLit ? "#0ea5e9" : "#273445"}"/>
          <text x="37" y="3" text-anchor="middle" fill="${isLit ? "#06131f" : "#bae6fd"}" font-size="9" font-weight="800">${countText}</text>
        ` : ""}
      </g>
    `;
  }

  const WOOD = { top: "#d4a373", left: "#b6804d", right: "#926134" };
  const DARK_WOOD = { top: "#a97445", left: "#88582f", right: "#6a4220" };
  const GRAPHITE = { top: "#384659", left: "#263140", right: "#1b2430" };
  const ICE_GLASS = { top: "rgba(125,211,252,0.45)", left: "rgba(56,189,248,0.28)", right: "rgba(14,165,233,0.22)", stroke: "rgba(186,230,253,0.5)" };
  const SCREEN = { top: "#38bdf8", left: "#0ea5e9", right: "#0284c7" };

  function buildOfficeSVG(opts) {
    const {
      selectedRoom = null,
      alerts = {},
      flashes = {},
      counts = {},
      tallerBusy = false,
      isDemo = true
    } = opts;

    const roomFloor = (key, x, y, dx, dy, baseFill, wallBack = false, wallLeft = false) => {
      const floorCoords = [[x, y, 0], [x + dx, y, 0], [x + dx, y + dy, 0], [x, y + dy, 0]];
      const hl = poly(floorCoords, "url(#iceGlowGrad)", "none", 0, `class="room-floor-hl" opacity="0"`);
      const rim = poly(floorCoords, "none", "rgba(148,179,212,0.32)", 1.1, `class="room-rim"`);
      const pulse = poly(floorCoords, "none", "#38bdf8", 2.2, `class="room-pulse-ring" opacity="0"`);

      let walls = "";
      if (wallBack) {
        // Wall along y (back-right edge of this room)
        walls += poly([
          [x, y, 0], [x + dx, y, 0], [x + dx, y, 56], [x, y, 56]
        ], "#232e3c", "#3b4c63", 0.8);
        // Wood wainscoting stripe
        walls += poly([
          [x, y, 0], [x + dx, y, 0], [x + dx, y, 16], [x, y, 16]
        ], "#9e6b3d", "none", 0);
      }
      if (wallLeft) {
        // Wall along x (back-left edge of this room)
        walls += poly([
          [x, y, 0], [x, y + dy, 0], [x, y + dy, 56], [x, y, 56]
        ], "#1b2430", "#334257", 0.8);
        walls += poly([
          [x, y, 0], [x, y + dy, 0], [x, y + dy, 16], [x, y, 16]
        ], "#85562e", "none", 0);
      }
      return poly(floorCoords, baseFill, "rgba(13,18,24,0.45)", 0.8) + walls + hl + rim + pulse;
    };

    const roomCls = (key) => {
      const c = ["room-group"];
      if (selectedRoom === key) c.push("is-selected");
      if (alerts[key]) c.push("is-alert");
      if (flashes[key]) c.push("is-flash");
      return c.join(" ");
    };

    // Outer base 3D foundation slab
    const foundation = `
      <g class="foundation">
        ${poly([[0, 0, -14], [360, 0, -14], [360, 260, -14], [0, 260, -14]], "rgba(0,0,0,0.42)")}
        ${box(0, 0, -10, 360, 260, 10, { top: "#1e293b", left: "#111827", right: "#0b111b" })}
      </g>
    `;

    // 1. PRESUPUESTOS (back-left: x 0..120, y 0..130)
    const presupuestos = `
      <g class="${roomCls("presupuestos")}" data-room="presupuestos">
        ${roomFloor("presupuestos", 0, 0, 120, 130, "#243040", true, true)}
        <!-- Wood desk + dual monitors -->
        ${box(26, 26, 0, 56, 26, 16, WOOD)}
        ${box(34, 29, 16, 16, 4, 12, SCREEN)}
        ${box(56, 29, 16, 16, 4, 12, SCREEN)}
        <!-- Filing cabinet -->
        ${box(92, 14, 0, 18, 22, 28, GRAPHITE)}
        <!-- Glass divider right -->
        ${box(118, 12, 0, 2, 108, 34, ICE_GLASS)}
        ${character3D(55, 68, "#0ea5e9", "#e0f2fe", "Marcos", "presupuestos", !!alerts.presupuestos, isDemo)}
        ${roomLabel(60, 106, "Presupuestos", counts.presupuestos || "", selectedRoom === "presupuestos" || alerts.presupuestos)}
      </g>
    `;

    // 2. AGENDA (back-center: x 120..235, y 0..130)
    const agenda = `
      <g class="${roomCls("agenda")}" data-room="agenda">
        ${roomFloor("agenda", 120, 0, 115, 130, "#212c3b", true, false)}
        <!-- Glowing Wall Calendar Board -->
        ${poly([[144, 2, 22], [208, 2, 22], [208, 2, 50], [144, 2, 50]], "#0f172a", "#38bdf8", 1.5)}
        ${poly([[150, 2.5, 38], [168, 2.5, 38], [168, 2.5, 45], [150, 2.5, 45]], "#38bdf8")}
        ${poly([[174, 2.5, 38], [198, 2.5, 38], [198, 2.5, 45], [174, 2.5, 45]], "#4ade80")}
        ${poly([[150, 2.5, 27], [182, 2.5, 27], [182, 2.5, 34], [150, 2.5, 34]], "#fbbf24")}
        <!-- Planning table -->
        ${box(148, 36, 0, 56, 28, 16, WOOD)}
        ${box(164, 42, 16, 22, 14, 2, SCREEN)}
        <!-- Glass divider right -->
        ${box(233, 12, 0, 2, 108, 34, ICE_GLASS)}
        ${character3D(176, 80, "#6366f1", "#e0e7ff", "Lucía", "agenda", !!alerts.agenda, isDemo)}
        ${roomLabel(178, 108, "Agenda", counts.agenda || "", selectedRoom === "agenda" || alerts.agenda)}
      </g>
    `;

    // 3. TALLER (back-right: x 235..360, y 0..130)
    const taller = `
      <g class="${roomCls("taller")}" data-room="taller">
        ${roomFloor("taller", 235, 0, 125, 130, "#1e2733", true, false)}
        <!-- Heavy Workshop Workbench -->
        ${box(252, 14, 0, 62, 24, 18, DARK_WOOD)}
        ${box(256, 16, 18, 16, 12, 8, { top: "#38bdf8", left: "#0284c7", right: "#0369a1" })}
        <!-- Haier 2x1 equipment boxes stacked -->
        ${box(322, 14, 0, 24, 20, 16, { top: "#e2e8f0", left: "#cbd5e1", right: "#94a3b8" })}
        ${box(324, 16, 16, 20, 16, 12, { top: "#f8fafc", left: "#bae6fd", right: "#7dd3fc" })}
        <!-- 3D Outdoor Condenser Unit (Unidad Exterior) -->
        ${outdoorUnit3D(296, 56, 0, tallerBusy || !!alerts.taller)}
        ${character3D(268, 76, "#c08752", "#fef3c7", "Raúl", "taller", tallerBusy || !!alerts.taller, isDemo)}
        ${roomLabel(298, 108, "Taller", counts.taller || "", selectedRoom === "taller" || alerts.taller)}
      </g>
    `;

    // Center glass partition between back and front rows
    const midGlass = `
      <g class="mid-partition" pointer-events="none">
        ${box(14, 129, 0, 142, 2, 28, ICE_GLASS)}
        ${box(196, 129, 0, 146, 2, 28, ICE_GLASS)}
      </g>
    `;

    // 4. RECEPCIÓN (front-left: x 0..180, y 130..260) — includes wall-mounted Split AC!
    const recepcion = `
      <g class="${roomCls("recepcion")}" data-room="recepcion">
        ${roomFloor("recepcion", 0, 130, 180, 130, "#293545", false, true)}
        <!-- Wall-mounted Split AC unit on left wall -->
        ${splitAcWallUnit(12, 132, 34)}
        <!-- Wood-and-graphite reception counter -->
        ${box(46, 162, 0, 74, 22, 20, WOOD)}
        ${box(46, 180, 0, 74, 4, 22, GRAPHITE)}
        ${box(74, 166, 20, 16, 4, 10, SCREEN)}
        <!-- Visitor bench -->
        ${box(18, 212, 0, 44, 16, 10, DARK_WOOD)}
        <!-- Plant -->
        ${box(144, 148, 0, 14, 14, 12, GRAPHITE)}
        ${(() => {
          const [px, py] = iso(151, 155, 22);
          return `<circle cx="${px}" cy="${py}" r="11" fill="#22c55e" opacity="0.85"/><circle cx="${px - 4}" cy="${py - 4}" r="7" fill="#4ade80"/>`;
        })()}
        <!-- Glass divider right -->
        ${box(178, 140, 0, 2, 108, 28, ICE_GLASS)}
        ${character3D(84, 154, "#38bdf8", "#082f49", "Elena", "recepcion", !!alerts.recepcion, isDemo)}
        ${roomLabel(92, 232, "Recepción", counts.recepcion || "", selectedRoom === "recepcion" || alerts.recepcion)}
      </g>
    `;

    // 5. COBROS (front-right: x 180..360, y 130..260)
    const cobros = `
      <g class="${roomCls("cobros")}" data-room="cobros">
        ${roomFloor("cobros", 180, 130, 180, 130, "#233040", false, false)}
        <!-- Billing desk + monitor + safe -->
        ${box(224, 164, 0, 68, 26, 16, WOOD)}
        ${box(246, 168, 16, 18, 4, 12, SCREEN)}
        ${box(274, 174, 16, 10, 10, 5, { top: "#4ade80", left: "#22c55e", right: "#15803d" })}
        <!-- Safe / Caja fuerte -->
        ${box(314, 152, 0, 24, 24, 24, GRAPHITE)}
        ${character3D(258, 206, "#10b981", "#d1fae5", "Sofía", "cobros", !!alerts.cobros, isDemo)}
        ${roomLabel(272, 236, "Cobros", counts.cobros || "", selectedRoom === "cobros" || alerts.cobros)}
      </g>
    `;

    // 6. FURGONETA 3D (parked outside Taller door: x 372..444, y 86..176)
    const furgoneta = `
      <g class="${roomCls("furgoneta")}" data-room="furgoneta">
        <!-- Exterior parking bay slab -->
        ${box(366, 72, -10, 86, 114, 10, { top: "#161f2b", left: "#0f1620", right: "#0a0f16" })}
        ${poly([[372, 78, 0.5], [446, 78, 0.5], [446, 180, 0.5], [372, 180, 0.5]], "url(#iceGlowGrad)", "none", 0, `class="room-floor-hl" opacity="0"`)}
        ${poly([[372, 78, 0.5], [446, 78, 0.5], [446, 180, 0.5], [372, 180, 0.5]], "none", "rgba(125,211,252,0.45)", 1.3, `class="room-rim" stroke-dasharray="6 4"`)}
        <!-- Van shadow -->
        ${poly([[386, 94, 0.6], [430, 94, 0.6], [430, 164, 0.6], [386, 164, 0.6]], "rgba(0,0,0,0.42)")}
        <!-- Wheels -->
        ${box(384, 104, 0, 8, 12, 8, { top: "#1e293b", left: "#0f172a", right: "#020617" })}
        ${box(384, 142, 0, 8, 12, 8, { top: "#1e293b", left: "#0f172a", right: "#020617" })}
        ${box(422, 104, 0, 8, 12, 8, { top: "#1e293b", left: "#0f172a", right: "#020617" })}
        ${box(422, 142, 0, 8, 12, 8, { top: "#1e293b", left: "#0f172a", right: "#020617" })}
        <!-- Van cargo body (white + ice blue stripe) -->
        ${box(386, 94, 5, 42, 48, 28, { top: "#f1f5f9", left: "#cbd5e1", right: "#94a3b8" })}
        <!-- Ice-blue branding stripe on side -->
        ${poly([[428.3, 96, 14], [428.3, 140, 14], [428.3, 140, 21], [428.3, 96, 21]], "#0ea5e9")}
        <!-- Van cab (front) -->
        ${box(388, 142, 5, 38, 18, 22, { top: "#e2e8f0", left: "#cbd5e1", right: "#94a3b8" })}
        <!-- Windshield -->
        ${poly([[392, 160.3, 16], [422, 160.3, 16], [422, 160.3, 25], [392, 160.3, 25]], "#0ea5e9", "#bae6fd", 0.9)}
        <!-- Headlights -->
        ${poly([[391, 160.4, 9], [398, 160.4, 9], [398, 160.4, 13], [391, 160.4, 13]], "#fde047")}
        ${poly([[416, 160.4, 9], [423, 160.4, 9], [423, 160.4, 13], [416, 160.4, 13]], "#fde047")}
        <!-- Roof ladder / copper pipe rack -->
        ${box(394, 98, 33, 6, 40, 3, { top: "#d98b4e", left: "#b45309", right: "#92400e" })}
        ${box(414, 98, 33, 6, 40, 3, { top: "#64748b", left: "#475569", right: "#334155" })}
        ${roomLabel(412, 174, "Furgoneta", counts.furgoneta || "", selectedRoom === "furgoneta" || alerts.furgoneta)}
      </g>
    `;

    return `
      <svg viewBox="0 0 1080 650" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plano isométrico 3D de la Oficina de YJV Gestión">
        <defs>
          <radialGradient id="iceGlowGrad" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0.14"/>
          </radialGradient>
        </defs>
        ${foundation}
        ${presupuestos}
        ${agenda}
        ${taller}
        ${furgoneta}
        ${midGlass}
        ${recepcion}
        ${cobros}
      </svg>
    `;
  }

  // Smooth Pan + Pinch-Zoom Camera Controller (Mobile Touch + Desktop Mouse/Wheel)
  function createCamera(viewportEl, transformEl, onRoomTap) {
    const cam = { x: 0, y: 0, scale: 1 };
    const pointers = new Map();
    let startDist = 0;
    let startScale = 1;
    let dragStart = null;
    let moved = false;

    function fitInitial() {
      const vw = viewportEl.clientWidth || 390;
      const vh = viewportEl.clientHeight || 520;
      const s = Math.min(vw / 740, vh / 460);
      cam.scale = Math.max(0.56, Math.min(1.22, s * (vw < 640 ? 1.18 : 1.05)));
      cam.x = 0;
      cam.y = vw < 640 ? 22 : 10;
      apply();
    }

    function apply() {
      transformEl.style.transform = `translate3d(${cam.x.toFixed(1)}px, ${cam.y.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`;
    }

    function zoomBy(factor) {
      cam.scale = Math.max(0.42, Math.min(2.2, cam.scale * factor));
      apply();
    }

    function focusRoom(roomKey) {
      const offsets = {
        recepcion: { x: 85, y: -45 },
        presupuestos: { x: 110, y: 55 },
        agenda: { x: 0, y: 65 },
        taller: { x: -110, y: 45 },
        cobros: { x: -85, y: -55 },
        furgoneta: { x: -165, y: -10 }
      };
      const o = offsets[roomKey];
      if (!o) return;
      const vw = viewportEl.clientWidth || 390;
      const k = vw < 640 ? 0.85 : 0.65;
      cam.x = o.x * k;
      cam.y = o.y * k;
      cam.scale = Math.max(cam.scale, vw < 640 ? 0.72 : 0.92);
      apply();
    }

    viewportEl.addEventListener("pointerdown", (e) => {
      viewportEl.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = false;

      if (pointers.size === 1) {
        dragStart = { x: e.clientX - cam.x, y: e.clientY - cam.y, ox: e.clientX, oy: e.clientY };
      } else if (pointers.size === 2) {
        const [p1, p2] = [...pointers.values()];
        startDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        startScale = cam.scale;
      }
    });

    viewportEl.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        const [p1, p2] = [...pointers.values()];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (startDist > 10) {
          cam.scale = Math.max(0.42, Math.min(2.2, startScale * (dist / startDist)));
          moved = true;
          apply();
        }
      } else if (pointers.size === 1 && dragStart) {
        const dx = e.clientX - dragStart.ox;
        const dy = e.clientY - dragStart.oy;
        if (Math.hypot(dx, dy) > 6) moved = true;
        if (moved) {
          cam.x = Math.max(-360, Math.min(360, e.clientX - dragStart.x));
          cam.y = Math.max(-260, Math.min(260, e.clientY - dragStart.y));
          apply();
        }
      }
    });

    function onPointerEnd(e) {
      if (!moved && pointers.size === 1) {
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        const roomEl = hit && hit.closest("[data-room]");
        if (roomEl) onRoomTap(roomEl.dataset.room);
      }
      pointers.delete(e.pointerId);
      if (pointers.size === 1) {
        const [p] = [...pointers.values()];
        dragStart = { x: p.x - cam.x, y: p.y - cam.y, ox: p.x, oy: p.y };
      } else {
        dragStart = null;
      }
    }

    viewportEl.addEventListener("pointerup", onPointerEnd);
    viewportEl.addEventListener("pointercancel", onPointerEnd);

    viewportEl.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.1 : 0.91);
    }, { passive: false });

    window.addEventListener("resize", () => fitInitial());

    fitInitial();
    return { fitInitial, zoomBy, focusRoom };
  }

  window.Office3D = { buildOfficeSVG, createCamera };
})();
