const dialog = document.querySelector("dialog");
const content = byId("content");
const storageKey = "nande.demo.orders.v1";
const statuses = [
  "Entregar caja vacía",
  "Esperando al cliente",
  "Recoger caja llena",
  "Recogida",
  "En tránsito",
  "En reparto en Paraguay",
  "Entregada",
];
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
let orders = samples;
try {
  orders = JSON.parse(localStorage.getItem(storageKey)) || samples;
} catch {}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(orders));
  } catch {
    alert(
      "Tu navegador solo conservará los pedidos hasta que recargues la página.",
    );
  }
}
function show(title, markup) {
  content.innerHTML =
    "<h3>" +
    title +
    '</h3><p class="notice">Demo en este navegador. Usa datos ficticios.</p>' +
    markup;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
byId("close").onclick = () => dialog.close();
function whatsapp(text) {
  return "https://wa.me/34698217805?text=" + encodeURIComponent(text);
}
function requestBox() {
  show(
    "Pedir cajas",
    `
    <form>
      <p>55 × 55 × 80 cm · 130 € por caja</p>
      <label>Cantidad<input name="quantity" type="number" min="1" max="99" value="1" required></label>
      <label>Tu nombre<input name="name" required maxlength="80"></label>
      <label>Tu WhatsApp<input name="phone" type="tel" required pattern="[+0-9 ]{7,20}"></label>
      <label>Entrega y recogida en Madrid y alrededores<input name="address" required placeholder="Calle, número, piso y localidad" maxlength="200"></label>
      <label>Quién recibe en Paraguay<input name="recipient" required maxlength="80"></label>
      <label>Dirección en Paraguay<input name="destination" required placeholder="Calle, barrio y ciudad" maxlength="200"></label>
      <button class="primary">Simular pedido · 130 €</button>
    </form>
    <button class="secondary" id="ready">Ya llené la caja · Pedir recogida</button>`,
  );
  byId("ready").onclick = () => showPanel(true);
  const form = content.querySelector("form");
  form.oninput = () => {
    form.querySelector("button").textContent =
      "Simular pedido · " + 130 * form.elements.quantity.value + " €";
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const order = Object.fromEntries(new FormData(form));
    order.id = orders[0].id + 1;
    order.status = 0;
    orders.unshift(order);
    save();
    confirmOrder(order, false);
  };
}
function confirmOrder(order, collection) {
  const action = collection ? "recoger mis cajas llenas" : "pedir cajas vacías";
  const message = `Hola, quiero ${action}. Cantidad: ${order.quantity}. Nombre: ${order.name}. Tel.: ${order.phone}. Dirección: ${order.address}. En Paraguay recibe ${order.recipient} en ${order.destination}.`;
  show(
    "Simulación guardada",
    `
    <p>Pedido #${order.id} · ${order.quantity} × 130 € = ${order.quantity * 130} €</p>
    <p>Para contactar con Ñande, abre WhatsApp y envía el mensaje.</p>
    <a class="primary" href="${whatsapp(message)}" target="_blank" rel="noopener">Abrir WhatsApp ↗</a>
    <button class="secondary">Ver panel de pedidos</button>`,
  );
  content.querySelector("button").onclick = () => showPanel();
}
function showPanel(collection = false) {
  show(
    collection ? "Pedir recogida" : "Panel de pedidos",
    `
    <select id="filter" aria-label="Filtrar por estado">
      <option value="">Todos los estados</option>
      ${statuses.map((label, i) => `<option value="${i}">${label}</option>`).join("")}
    </select>
    <div id="list"></div>
    <button class="secondary">Nuevo pedido</button>`,
  );
  const filter = byId("filter");
  filter.hidden = collection;
  content.querySelector("button.secondary").onclick = requestBox;
  function draw() {
    const list = byId("list");
    list.replaceChildren();
    for (const order of orders) {
      if (collection && order.status > 1) continue;
      if (filter.value && order.status !== Number(filter.value)) continue;
      const card = document.createElement("article");
      card.innerHTML = `
        <strong></strong><p></p><a target="_blank" rel="noopener"></a><p></p>
        ${
          collection
            ? '<button class="primary">Ya está lista</button>'
            : "<label>Estado<select>" + filter.innerHTML + "</select></label>"
        }`;
      card.querySelector("strong").textContent =
        "#" +
        order.id +
        " · " +
        order.name +
        " · " +
        order.quantity +
        " ud. · " +
        order.quantity * 130 +
        " €";
      card.querySelector("p").textContent = "WhatsApp · " + order.phone;
      const address = card.querySelector("a");
      address.textContent = order.address + " ↗";
      address.href =
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(order.address + ", España");
      card.querySelectorAll("p")[1].textContent =
        "Paraguay · " + order.recipient + " · " + order.destination;
      if (collection) {
        card.querySelector("button").onclick = () => {
          order.status = 2;
          save();
          confirmOrder(order, true);
        };
      } else {
        const select = card.querySelector("select");
        select.remove(0);
        select.value = order.status;
        select.onchange = () => {
          order.status = Number(select.value);
          save();
          if (filter.value) draw();
        };
      }
      list.append(card);
    }
    if (!list.children.length)
      list.textContent = "Sin pedidos pendientes en esta categoría.";
  }
  filter.onchange = draw;
  draw();
}
document
  .querySelectorAll("[data-panel]")
  .forEach((button) => (button.onclick = () => showPanel()));
document
  .querySelectorAll("[data-order]")
  .forEach((button) => (button.onclick = requestBox));
document.querySelectorAll("[data-vehicle]").forEach(
  (button) =>
    (button.onclick = () => {
      window.open(
        whatsapp(
          "Hola, quisiera un presupuesto de envío a Paraguay. Vehículo: " +
            button.dataset.vehicle,
        ),
        "_blank",
        "noopener",
      );
    }),
);
