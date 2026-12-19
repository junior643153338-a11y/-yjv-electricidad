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
function drawPanel() {
  const orders = getOrders();
  const metrics = el("metrics");
  metrics.replaceChildren();
  for (const [label, status] of [
    ["Envíos", ""],
    ["Entregar vacías", 0],
    ["Recoger llenas", 2],
    ["En tránsito", 4],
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
    row.innerHTML = `<div><small>#${order.id}</small><h3>${safe(order.name)}</h3><p>${order.quantity} caja(s) · ${order.quantity * 130} €</p></div>
 <div><small>${order.status >= 5 ? "Destino" : "Origen"}</small>${mapLink(order, order.status >= 5)}<p>${safe(order.visit || order.date || "Sin fecha")} · ${safe(order.driver || order.slot || "Sin asignar")}</p></div>
 <div><small>Estado</small><strong>${statuses[order.status]}</strong></div>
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
 <p><strong>${order.quantity} caja(s) · ${order.quantity * 130} €</strong> · ${safe(order.goods)} ${order.weight ? safe(order.weight) + " kg" : ""}</p>
 <h4>Origen · ${safe(order.name)}</h4><p>${safe(order.phone)} · ${safe(order.email)}</p>${mapLink(order)}
 <p>Preferencia · ${safe(order.date || "Sin fecha")} ${safe(order.slot)}</p>
 <h4>Paraguay · ${safe(order.recipient)}</h4><p>${safe(order.mobile)}</p>${mapLink(order, true)}<p>${safe(order.notes)}</p>
 <button class="secondary" id="edit">Editar datos</button>
 <form id="manage">
 <label>Estado<select name="status">${statuses.map((status, index) => `<option value="${index}">${status}</option>`).join("")}</select></label>
 <label>Próxima visita<input name="visit" type="datetime-local"></label>
 <label>Repartidor<input name="driver" maxlength="80"></label>
 <label>Notas internas<input name="internal" maxlength="240"></label>
 <button class="primary">Guardar cambios</button>
 </form>
 <div class="actions"><button id="print" class="secondary">Imprimir etiquetas</button><a id="notify" target="_blank" rel="noopener" class="secondary">Avisar por WhatsApp ↗</a></div>
 <h4>Historial</h4>${(order.history || []).map((event) => `<p>${new Date(event.at).toLocaleString("es-ES")} · ${statuses[event.status]}</p>`).join("") || "Sin cambios registrados."}`,
  );
  const form = el("manage");
  for (const key of ["status", "visit", "driver", "internal"])
    form.elements[key].value = order[key] ?? "";
  form.onsubmit = (e) => {
    e.preventDefault();
    const latest = getOrders().find((item) => item.id === id);
    const { status, ...changes } = Object.fromEntries(new FormData(form));
    statusChange(latest, Number(status));
    if (saveOrder({ ...latest, ...changes })) {
      drawPanel();
      details(id);
      el("content").querySelector(".notice").textContent =
        "Cambios guardados en este navegador.";
    }
  };
  el("edit").onclick = () => requestBox(order);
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
        (order.visit ? " · Visita " + order.visit.replace("T", " ") : ""),
    );
  form.oninput = () => {
    el("notify").hidden = true;
    el("edit").hidden = true;
  };
  el("print").onclick = () => {
    el("labels").innerHTML = Array.from(
      { length: order.quantity },
      (_, i) =>
        `<section><h3>Ñande Envíos · #${id}</h3><strong>Caja ${i + 1} de ${order.quantity}</strong><h3>${safe(order.recipient)}</h3><p>${safe(place(order, true))}, Paraguay</p><p>${safe(order.mobile)}</p></section>`,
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
