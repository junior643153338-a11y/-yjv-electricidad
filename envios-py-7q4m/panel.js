const filter = el("filter");
filter.add(new Option("Todos los estados", ""));
statuses.forEach((status, i) => filter.add(new Option(status, i)));
function safe(value) {
  const node = document.createElement("div");
  node.textContent = value ?? "";
  return node.innerHTML;
}
function place(order, destination = false) {
  const keys = destination
    ? ["destination", "district", "city", "region"]
    : ["address", "postcode", "town"];
  return keys
    .map((key) => order[key])
    .filter(Boolean)
    .join(", ");
}
function mapLink(order, destination = false) {
  const address = place(order, destination);
  const query = address + (destination ? ", Paraguay" : ", España");
  return `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}" target="_blank" rel="noopener">${safe(address)} ↗</a>`;
}
const loadFilter = el("loadFilter");
function groupOrders(orders) {
  const selected = loadFilter.value;
  const codes = new Set(orders.map((order) => order.container).filter(Boolean));
  loadFilter.replaceChildren(
    new Option("Todos", ""),
    new Option("Sin asignar", "-"),
  );
  for (const code of [...codes].sort()) loadFilter.add(new Option(code, code));
  loadFilter.value = codes.has(selected) || selected === "-" ? selected : "";
  const group = orders.filter(
    (order) =>
      !loadFilter.value || (order.container || "-") === loadFilter.value,
  );
  const boxes = group.reduce(
    (sum, item) => sum + (item.truck ? 0 : Number(item.quantity)),
    0,
  );
  const trucks = group.filter((item) => item.truck).length;
  const totals =
    group.length +
    (group.length === 1 ? " pedido" : " pedidos") +
    " · " +
    boxes +
    (boxes === 1 ? " caja" : " cajas") +
    (trucks ? " · " + trucks + (trucks === 1 ? " camión" : " camiones") : "");
  el("countLoad").textContent = totals + " en total";
  el("manifest").disabled = !codes.has(loadFilter.value);
  el("manifest").onclick = () => {
    el("labels").innerHTML =
      "<h3>Lista completa · " +
      safe(loadFilter.value) +
      "</h3><p>" +
      totals +
      "</p>" +
      group
        .map(
          (order) =>
            `<section><strong>#${order.id} · ${order.truck ? "Camión" : order.quantity + " caja(s)"}</strong><p>${safe(order.goods || "Contenido sin indicar")}</p><p>Recibe ${safe(order.recipient)} · ${safe(place(order, true))}</p></section>`,
        )
        .join("");
    window.print();
  };
  return group;
}
loadFilter.onchange = drawPanel;
function drawPanel() {
  const orders = groupOrders(getOrders());
  const metrics = el("metrics");
  metrics.replaceChildren();
  for (const [label, status] of [
    ["Envíos", ""],
    ["Entregar vacías", 0],
    ["Recoger llenas", 2],
    ["En tránsito", 4],
    ["En Paraguay", 7],
    ["Entregadas", 6],
  ]) {
    const button = document.createElement("button");
    button.innerHTML = `<strong>${orders.filter((item) => status === "" || item.status === status).length}</strong>${label}`;
    button.classList.toggle("active", String(status) === filter.value);
    button.onclick = () => {
      filter.value = status;
      el("search").value = "";
      drawPanel();
    };
    metrics.append(button);
  }
  const list = el("list");
  list.replaceChildren();
  const query = el("search").value.toLowerCase().trim().replace(/^#/, "");
  const matches = orders.filter(
    (order) =>
      (!filter.value || order.status === Number(filter.value)) &&
      Object.values(order).join(" ").toLowerCase().includes(query),
  );
  matches.sort((a, b) =>
    (a.visit || a.date || "9999").localeCompare(b.visit || b.date || "9999"),
  );
  for (const order of matches) {
    const row = document.createElement("article");
    row.innerHTML = `<div><small>#${order.id}</small><h3>${safe(order.name)}</h3><p>${shipmentSummary(order)}</p></div>
 <div><small>${[7, 10, 5, 6].includes(order.status) ? "Destino" : "Origen"}</small>${mapLink(order, [7, 10, 5, 6].includes(order.status))}<p>${safe(order.visit || order.date || "Sin fecha")} · ${safe(order.driver || order.slot || "Sin asignar")}</p></div>
 <div><small>Estado</small><strong>${statuses[order.status]}</strong><p>${safe(order.container || "Sin contenedor")}</p><p>${shipmentDates(order).at(-1) || ""}</p></div>
 <button>Gestionar →</button>`;
    row.querySelector("button").onclick = () => details(order.id);
    list.append(row);
  }
  if (!matches.length) list.textContent = "Sin envíos para esta búsqueda.";
}
function details(id) {
  const order = getOrders().find((item) => item.id === id);
  show(
    "Envío #" + id,
    `
 <p><strong>${shipmentSummary(order)}</strong> · ${safe(order.goods)} ${order.weight ? safe(order.weight) + " kg" : ""}</p>
 <h4>Origen · ${safe(order.name)}</h4><p>${safe(order.phone)} · ${safe(order.email)}</p>${mapLink(order)}
 <p>Preferencia · ${safe(order.date || "Sin fecha")} ${safe(order.slot)}</p>
 <h4>Paraguay · ${safe(order.recipient)}</h4><p>${safe(order.mobile)}</p>${mapLink(order, true)}<p>${safe(order.notes)}</p>
 <button class="secondary" id="edit">Editar datos</button>
 <form id="manage">
 <label>Estado<select name="status">${stages(order)
   .map((index) => `<option value="${index}">${statuses[index]}</option>`)
   .join("")}</select></label>
 <label>Llegada prevista a Paraguay<input name="eta" type="date"></label>
 <label>Llegada real a Paraguay<input name="arrived" type="date"></label>
 <label>Entrega al destinatario<input name="delivered" type="date"></label>
 <label>Contenedor o referencia de carga<input name="container" maxlength="32" list="codes" placeholder="Ej. PY-01" pattern="[a-zA-Z0-9][a-zA-Z0-9\\-]{0,31}" title="Usá letras, números y guiones"></label>
 <datalist id="codes"></datalist>
 <label>Próxima visita<input name="visit" type="datetime-local"></label>
 <label>Repartidor<input name="driver" maxlength="80"></label>
 <label>Notas internas<input name="internal" maxlength="240"></label>
 <button class="primary">Guardar cambios</button>
 </form>
 <div class="actions"><button id="print" class="secondary">Imprimir etiquetas</button><a id="notify" target="_blank" rel="noopener" class="secondary">Avisar por WhatsApp ↗</a></div>
 <h4>Historial</h4>${(order.history || []).map((event) => `<p>${new Date(event.at).toLocaleString("es-ES")} · ${statuses[event.status]}</p>`).join("") || "Sin cambios registrados."}`,
  );
  const form = el("manage");
  for (const option of Array.from(loadFilter.options).slice(2))
    el("codes").append(new Option(option.value, option.value));
  for (const key of [
    "status",
    "visit",
    "driver",
    "internal",
    "container",
    "eta",
    "arrived",
    "delivered",
  ])
    form.elements[key].value = order[key] ?? "";
  const { status: stageInput, arrived, delivered } = form.elements;
  const paraguayToday = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Asuncion",
  }).format(new Date());
  arrived.max = delivered.max = paraguayToday;
  function syncDates() {
    const stage = Number(stageInput.value);
    arrived.disabled = ![7, 10, 5, 6].includes(stage);
    delivered.disabled = stage !== 6;
    arrived.required = stage === 7;
    delivered.required = stage === 6;
    if (stage === 7 && !arrived.value) arrived.value = paraguayToday;
    if (stage === 6 && !delivered.value) delivered.value = paraguayToday;
    delivered.min = arrived.value;
  }
  stageInput.onchange = syncDates;
  arrived.onchange = () => {
    delivered.min = arrived.value;
  };
  syncDates();
  form.onsubmit = (e) => {
    e.preventDefault();
    const latest = getOrders().find((item) => item.id === id);
    const { status, ...changes } = Object.fromEntries(new FormData(form));
    changes.container = changes.container.toUpperCase();
    if (arrived.disabled) changes.arrived = "";
    if (delivered.disabled) changes.delivered = "";
    statusChange(latest, Number(status));
    if (saveOrder({ ...latest, ...changes })) {
      drawPanel();
      details(id);
      el("content").querySelector(".notice").textContent =
        "Cambios guardados en este navegador.";
    }
  };
  el("edit").onclick = () =>
    order.truck ? truckForm(order) : requestBox(order);
  if (order.truck) el("print").textContent = "Imprimir ficha";
  const phone = order.phone.replace(/\D/g, "");
  el("notify").href =
    "https://wa.me/" +
    (phone.length === 9 ? "34" : "") +
    phone +
    "?text=" +
    encodeURIComponent(
      "Ñande Envíos · #" +
        id +
        " · " +
        statuses[order.status] +
        shipmentDates(order)
          .map((line) => "\n" + line)
          .join("") +
        (order.visit && order.status !== 6
          ? " · Visita " + order.visit.replace("T", " ")
          : ""),
    );
  if (order.status === 6) {
    const invite = document.createElement("a");
    invite.textContent = "Pedir reseña por WhatsApp ↗";
    invite.className = "primary";
    invite.target = "_blank";
    invite.rel = "noopener";
    const url = new URL(el("notify").href);
    url.searchParams.set(
      "text",
      "¡Gracias por confiar en Ñande Envíos Paraguay! ¿Cómo fue tu experiencia con la recogida y la entrega? Podés responder por acá con tu opinión y una valoración del 1 al 5. Si querés que la compartamos de forma anónima en nuestra web, indicalo en tu respuesta.",
    );
    invite.href = url.href;
    el("notify").after(invite);
    form.addEventListener("input", () => (invite.hidden = true));
  }
  form.oninput = () => {
    el("notify").hidden = true;
    el("edit").hidden = true;
  };
  el("print").onclick = () => {
    el("labels").innerHTML = Array.from(
      { length: order.quantity },
      (_, i) =>
        `<section><h3>Ñande Envíos · #${id}</h3><strong>${order.truck ? "Camión · " + safe(order.goods) : "Caja " + (i + 1) + " de " + order.quantity} · ${safe(order.container)}</strong><h3>${safe(order.recipient)}</h3><p>${safe(place(order, true))}, Paraguay</p><p>${safe(order.mobile)}</p></section>`,
    ).join("");
    dialog.close();
    window.print();
  };
}
function parseMessage(text) {
  const lines = text.trim().split(/\r?\n/);
  const id = lines
    .shift()
    .match(/^Ñande · Pedido #((?:PY-[A-F0-9]{8})|\d{1,10})$/)?.[1];
  if (!id) return null;
  const order = {
    id: id.startsWith("PY") ? id : Number(id),
    created: new Date().toISOString(),
  };
  for (const [key, label] of Object.entries(fields)) {
    const start = label + ": ";
    const line = lines.find((line) => line.startsWith(start));
    if (line) order[key] = line.slice(start.length).trim();
    if (!optional.includes(key) && !order[key]) return null;
  }
  if (!/^[1-9][0-9]?$/.test(order.quantity)) return null;
  statusChange(order, 0);
  return order;
}
el("import").onclick = () => {
  show(
    "Importar pedido",
    `<form><label>Pegá el mensaje completo que empieza por «Ñande · Pedido»<textarea rows="10" required></textarea></label><p role="alert"></p><button class="primary">Importar</button></form>`,
  );
  content.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const order = parseMessage(content.querySelector("textarea").value);
    if (!order) {
      content.querySelector("[role=alert]").textContent =
        "Revisá el formato y los datos obligatorios.";
      return;
    }
    if (saveOrder(order, true)) {
      drawPanel();
      details(order.id);
    }
  };
};
filter.onchange = drawPanel;
el("search").oninput = drawPanel;
window.addEventListener("storage", drawPanel);
window.addEventListener("pageshow", drawPanel);
drawPanel();

function truckForm(existing) {
  show(
    existing ? "Editar camión" : "Registrar camión",
    `<form>
 <label>Marca, modelo y matrícula<input name="goods" maxlength="120" required></label>
 ${["name", "phone", "address", "recipient", "mobile", "destination", "notes"].map(inputField).join("")}
 <button class="primary">Guardar camión</button></form>`,
  );
  const form = content.querySelector("form");
  if (existing)
    for (const field of form.querySelectorAll("input"))
      field.value = existing[field.name] || "";
  form.onsubmit = (e) => {
    e.preventDefault();
    const order = {
      ...(existing || {
        truck: true,
        quantity: 1,
        id: reference(),
        created: new Date().toISOString(),
      }),
      ...Object.fromEntries(new FormData(form)),
    };
    if (!existing) statusChange(order, 8);
    if (saveOrder(order, !existing)) {
      drawPanel();
      details(order.id);
    }
  };
}
el("newTruck").onclick = () => truckForm();
