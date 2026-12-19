const el = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const content = el("content");
const storageKey = "nande.demo.orders.v1";
const statuses = [
  "Entregar caja vacía",
  "Esperando al cliente",
  "Recoger caja llena",
  "Recogida",
  "En tránsito",
  "En reparto en Paraguay",
  "Entregada",
  "Llegada a Paraguay",
  "Camión recibido",
  "Desmontaje",
  "Montaje en Paraguay",
  "Cargado en contenedor",
];
// Keep the original numeric codes for previously saved shipments.
function stages(order) {
  return order.truck
    ? [8, 9, 11, 4, 7, 10, 5, 6]
    : [0, 1, 2, 3, 11, 4, 7, 5, 6];
}
function shipmentSummary(order) {
  return order.truck
    ? "Camión"
    : order.quantity + " caja(s) · " + order.quantity * 130 + " €";
}

const samples = [
  [
    "Laura Gómez",
    "Calle de Alcalá 120, Madrid",
    "Ana López",
    "Av. España 850, Asunción",
    0,
  ],
  [
    "Mario Vera",
    "Calle Mayor 12, Getafe",
    "Luis Vera",
    "Barrio Centro, Luque",
    2,
  ],
  [
    "Rosa Díaz",
    "Calle Real 45, Parla",
    "Marta Díaz",
    "Av. Caballero, Encarnación",
    5,
  ],
].map(([name, address, recipient, destination, status], index) => ({
  id: 103 - index,
  name,
  address,
  recipient,
  destination,
  status,
  quantity: index + 1,
  phone: "600 000 00" + index,
}));
function show(title, markup) {
  content.innerHTML =
    "<h3>" +
    title +
    '</h3><p class="notice">Demo en este navegador. Usa datos ficticios.</p>' +
    markup;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
el("close").onclick = () => dialog.close();
function whatsapp(text) {
  return "https://wa.me/34698217805?text=" + encodeURIComponent(text);
}
const fields = {
  quantity: "Cajas",
  goods: "Contenido",
  weight: "Peso total aproximado (kg)",
  name: "Nombre y apellidos",
  phone: "WhatsApp de origen",
  email: "Correo electrónico",
  address: "Calle, número, piso y puerta",
  postcode: "Código postal",
  town: "Localidad de recogida",
  date: "Fecha preferida de entrega de cajas vacías",
  slot: "Horario preferido",
  recipient: "Nombre completo de quien recibe",
  mobile: "WhatsApp en Paraguay",
  destination: "Calle y número de destino",
  district: "Barrio",
  city: "Ciudad",
  region: "Departamento",
  notes: "Referencias y observaciones",
};
function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || samples;
  } catch {
    return samples;
  }
}
function saveOrder(order, create = false) {
  const orders = getOrders();
  const index = orders.findIndex((item) => item.id === order.id);
  if (create && index >= 0) {
    alert("Este pedido ya figura en el panel.");
    return false;
  }
  if (index >= 0) orders[index] = order;
  else orders.unshift(order);
  try {
    localStorage.setItem(storageKey, JSON.stringify(orders));
    return true;
  } catch {
    alert(
      "No se pudo guardar. Revisá el espacio o los permisos del navegador.",
    );
    return false;
  }
}
function statusChange(order, status) {
  if (order.status === status) return;
  order.status = status;
  order.history = [
    ...(order.history || []),
    { status, at: new Date().toISOString() },
  ];
}
function shipmentDates(order) {
  const dates = [];
  for (const [key, label] of [
    ["eta", "Llegada prevista a Paraguay"],
    ["arrived", "Llegada real a Paraguay"],
    ["delivered", "Entrega al destinatario"],
  ]) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(order[key]))
      dates.push(label + " · " + order[key].split("-").reverse().join("/"));
  }
  return dates;
}
function formatOrder(order) {
  return [
    "Ñande · Pedido #" + order.id,
    ...Object.entries(fields)
      .filter(([key]) => order[key])
      .map(([key, label]) => label + ": " + order[key]),
    "Total: " + order.quantity * 130 + " €",
  ].join("\n");
}
function reference() {
  return "PY-" + crypto.randomUUID().slice(0, 8).toUpperCase();
}
function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
const controls = {
  quantity: 'type="number" min="1" max="99" value="1"',
  weight: 'type="number" step="0.1" min="0.1"',
  phone: 'type="tel" placeholder="+34 …" pattern="[+]?[0-9 ]{7,20}"',
  mobile: 'type="tel" placeholder="+595 …" pattern="[+]?[0-9 ]{7,20}"',
  email: 'type="email"',
  date: 'type="date"',
  postcode: 'inputmode="numeric" pattern="[0-9]{5}"',
};
const optional = ["email", "weight", "notes", "district", "date"];
function inputField(key) {
  const required = !optional.includes(key);
  const input =
    key === "slot"
      ? '<select name="slot"><option>Indiferente</option><option>Mañana</option><option>Tarde</option></select>'
      : `<input name="${key}" ${controls[key] || ""} maxlength="120" ${required ? "required" : ""}>`;
  return `<label>${fields[key]}${required ? "" : " (opcional)"}${input}</label>`;
}
function requestBox(existing = null, estimate = null) {
  const pages = [
    ["Tu envío", ["quantity", "goods", "weight"]],
    [
      "En Madrid y alrededores",
      ["name", "phone", "email", "address", "postcode", "town", "date", "slot"],
    ],
    [
      "En Paraguay",
      [
        "recipient",
        "mobile",
        "destination",
        "district",
        "city",
        "region",
        "notes",
      ],
    ],
  ];
  show(
    existing ? "Editar pedido" : "Pedí tus cajas",
    `
 <form novalidate id="booking">
 <div class="summary">55 × 55 × 80 cm · 130 €/caja <strong id="total"></strong></div>
 ${pages.map(([title, keys], i) => `<fieldset hidden><legend>${i + 1}/3 · ${title}</legend>${keys.map(inputField).join("")}</fieldset>`).join("")}
 <div class="actions"><button type="button" id="backPage">Volver</button><button class="primary" id="advance"></button></div></form>
 ${existing ? "" : '<button class="secondary" id="ready">Ya llené la caja · Pedir recogida</button>'}`,
  );
  const form = el("booking");
  const steps = Array.from(form.querySelectorAll("fieldset"));
  if (existing) {
    for (const key of Object.keys(fields))
      if (existing[key]) form.elements[key].value = existing[key];
  } else {
    if (estimate) {
      form.elements.quantity.value = estimate.quantity;
      form.elements.goods.value = estimate.goods;
    }
    form.elements.date.min = today();
    el("ready").onclick = () => track();
  }
  function total() {
    el("total").textContent = form.elements.quantity.checkValidity()
      ? form.elements.quantity.value * 130 + " €"
      : "—";
  }
  let page = 0;
  function display() {
    steps.forEach((step, i) => (step.hidden = i !== page));
    el("backPage").hidden = page === 0;
    el("advance").textContent =
      page === 2
        ? existing
          ? "Guardar cambios"
          : "Crear pedido de prueba"
        : "Continuar →";
    dialog.scrollTop = 0;
  }
  form.oninput = total;
  total();
  display();
  el("backPage").onclick = () => {
    page--;
    display();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    for (const input of steps[page].querySelectorAll("input")) {
      input.value = input.value.trim();
      if (input.type === "tel")
        input.setCustomValidity(
          input.value.replace(/\D/g, "").length < 7
            ? "Completá el teléfono con el prefijo."
            : "",
        );
      if (!input.reportValidity()) return;
    }
    if (page < 2) {
      page++;
      display();
      return;
    }
    const order = {
      ...(existing || { id: reference(), created: new Date().toISOString() }),
      ...Object.fromEntries(new FormData(form)),
    };
    if (!existing) statusChange(order, 0);
    if (!saveOrder(order, !existing)) return;
    if (document.body.classList.contains("admin")) {
      dialog.close();
      drawPanel();
      return;
    }
    confirmOrder(order);
  };
}
function confirmOrder(order, collection = false) {
  const message = collection
    ? "Recogida lista · #" +
      order.id +
      " · " +
      order.name +
      " · " +
      order.address +
      " " +
      (order.town || "")
    : formatOrder(order);
  show(
    collection ? "Recogida solicitada" : "Pedido de prueba guardado",
    `
 <h3>#${order.id}</h3><p>${order.quantity} × 130 € = ${order.quantity * 130} €</p>
 <p>Guardá la referencia para seguir tu envío en este navegador. Para pasar la solicitud al equipo, revisá y enviá el mensaje por WhatsApp.</p>
 <a class="primary" id="send" target="_blank" rel="noopener">Abrir WhatsApp ↗</a>
 <button class="secondary" id="copy">Copiar solicitud</button>
 <button class="secondary" id="lookup">Ver seguimiento</button>`,
  );
  el("send").href = whatsapp(message);
  el("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(message);
      el("copy").textContent = "Copiado";
    } catch {
      window.prompt("Copiá el texto", message);
    }
  };
  el("lookup").onclick = () => track(order.id);
}
function track(id = "") {
  show(
    "Seguí tu envío",
    `<form><label>Referencia<input name="ref" placeholder="Ejemplo de prueba: 102" required></label><button class="primary">Consultar</button></form><div id="result"></div>`,
  );
  const form = content.querySelector("form");
  form.onsubmit = (event) => {
    event.preventDefault();
    const key = form.elements.ref.value.trim().replace(/^#/, "").toUpperCase();
    const order = getOrders().find((item) => String(item.id) === key);
    const result = el("result");
    if (!order) {
      result.textContent = "Referencia no encontrada en este navegador.";
      return;
    }
    result.innerHTML = `<h3>#${order.id}</h3><p>${shipmentSummary(order)}</p>
 ${shipmentDates(order)
   .map((date) => `<p>${date}</p>`)
   .join("")}<ol class="progress">${stages(order)
   .map(
     (code, i, sequence) =>
       `<li class="${code === order.status ? "current" : i < sequence.indexOf(order.status) ? "past" : ""}">${statuses[code]}</li>`,
   )
   .join("")}</ol>`;
    if (!order.truck && order.status < 2) {
      const button = document.createElement("button");
      button.className = "primary";
      button.textContent = "Ya está lista · Pedir recogida";
      button.onclick = () => {
        const latest = getOrders().find((item) => item.id === order.id);
        if (!latest || latest.status >= 2) {
          form.requestSubmit();
          return;
        }
        statusChange(latest, 2);
        if (saveOrder(latest)) confirmOrder(latest, true);
      };
      result.append(button);
    }
  };
  if (id) {
    form.elements.ref.value = id;
    form.requestSubmit();
  }
}
document
  .querySelectorAll("[data-track]")
  .forEach((button) => (button.onclick = () => track()));
document
  .querySelectorAll("[data-order]")
  .forEach((button) => (button.onclick = () => requestBox()));
function quote(service) {
  show(
    "Solicitar presupuesto",
    `
    <form>
      <label>Qué quieres enviar<select name="service">
        <option>Coche</option><option>Camión</option><option>Moto</option>
        <option>Cajas</option><option>Mercancías</option><option>Otro</option>
      </select></label>
      <label>Localidad de recogida<input required name="from" placeholder="Madrid"></label>
      <label>Destino en Paraguay<input required name="to" placeholder="Asunción"></label>
      <label>Detalles del envío<input required name="details" placeholder="Modelo, medidas o cantidad"></label>
      <button class="primary">Preparar WhatsApp ↗</button>
    </form>`,
  );
  content.querySelector(".notice").textContent =
    "Completa los datos y revisa el mensaje en WhatsApp antes de enviarlo.";
  const form = content.querySelector("form");
  form.elements.service.value = service;
  form.onsubmit = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    window.open(
      whatsapp(
        `Hola, quisiera presupuesto para enviar desde ${data.from} a ${data.to}, Paraguay. ${data.service}: ${data.details}`,
      ),
      "_blank",
      "noopener",
    );
  };
}
document
  .querySelectorAll("[data-vehicle]")
  .forEach((button) => (button.onclick = () => quote(button.dataset.vehicle)));

const departure = el("departure");
if (departure) {
  departure.elements.available.min = today();
  departure.onsubmit = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(departure));
    const when = data.available
      ? " A partir del " + data.available.split("-").reverse().join("/") + "."
      : "";
    const message = `Hola, Ñande. ${data.phase}. Quiero enviar desde ${data.origin} a ${data.destination}, Paraguay.${when}\nContenido: ${data.items}.\n¿Puedo enviar estos artículos? ¿Cuándo sale el próximo barco y hasta qué día pueden recoger mis cajas?`;
    show(
      "Tu consulta",
      '<p id="draft"></p><a target="_blank" rel="noopener" class="primary" id="openChat">Abrir WhatsApp ↗</a><button class="secondary" id="revise">Editar consulta</button>',
    );
    content.querySelector(".notice").textContent =
      "Revisá los datos. La empresa confirma la fecha y el contenido por WhatsApp.";
    el("draft").textContent = message;
    el("openChat").href = whatsapp(message);
    el("revise").onclick = () => dialog.close();
  };
}
