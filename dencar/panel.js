import { call } from "./data.js";
import { demo } from "./mode.js";
import {
  metrics,
  roles,
  billing,
  priorities,
  states,
  today,
} from "./operations.js";
if (demo && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
const $ = (s) => document.querySelector(s);
const view = $("#view"),
  dialog = $("dialog");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const money = (x) => "₲ " + Number(x).toLocaleString("es-PY");
const btn = (action, label, id = "", style = "") =>
  '<button type="button" class="' +
  style +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  esc(label) +
  "</button>";
const field = (name, label, type = "text", value = "", optional = false) =>
  "<label>" +
  esc(label) +
  '<input name="' +
  name +
  '" type="' +
  type +
  '" value="' +
  esc(value) +
  '" ' +
  (optional ? "" : "required") +
  (type === "number"
    ? ' min="0" step="1" max="1000000000000"'
    : type === "password"
      ? ' minlength="12" maxlength="160"'
      : ' maxlength="600"') +
  "></label>";
function select(name, label, items, value = "") {
  return (
    "<label>" +
    esc(label) +
    '<select required name="' +
    name +
    '">' +
    items
      .map((item) => {
        const [id, text] = Array.isArray(item) ? item : [item, item];
        return (
          '<option value="' +
          esc(id) +
          '" ' +
          (value === id ? "selected" : "") +
          ">" +
          esc(text) +
          "</option>"
        );
      })
      .join("") +
    "</select></label>"
  );
}
const form = (action, content, label = "Guardar", id = "") =>
  '<form method="post" data-do="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  content +
  '<button class="cta">' +
  esc(label) +
  "</button></form>";
const blank = '<div class="row">Sin registros.</div>';
const row = (title, desc, buttons = "") =>
  '<div class="row"><div><h3>' +
  esc(title) +
  '</h3><div class="muted">' +
  esc(desc) +
  "</div></div>" +
  buttons +
  "</div>";
const values = (obj) =>
  "<dl>" +
  Object.entries(obj)
    .map(
      ([key, value]) =>
        "<dt>" + esc(key) + "</dt><dd>" + esc(value || "—") + "</dd>",
    )
    .join("") +
  "</dl>";
const heading = (title) => "<h2>" + esc(title) + "</h2>";
let db,
  user,
  admin,
  driver,
  tab = "",
  date = today(),
  period = "Día",
  search = "",
  filter = "",
  version;
const company = (id) => db.clients.find((c) => c.id === id);
const options = (rows) =>
  rows.filter((x) => x.active).map((x) => [x.id, x.name]);
const loginFields =
  field("login", "Usuario") +
  field("password", "Contraseña · mínimo 12 caracteres", "password");
function popup(title, content) {
  $("#body").innerHTML = heading(title) + content;
  $("#error").textContent = "";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
function dashboard() {
  const { counts, money: balances, ledger } = metrics(db, date, period);
  const tiles = (items) =>
    '<div class="metrics">' +
    Object.entries(items)
      .map(([key, v]) => "<div>" + key + "<b>" + esc(v) + "</b></div>")
      .join("") +
    "</div>";
  return (
    '<div class="tools">' +
    select("period", "Período", ["Día", "Semana", "Mes"], period) +
    field("date", "Fecha de referencia", "date", date) +
    "</div>" +
    tiles(counts) +
    '<p class="muted">Clientes activos al día de hoy. Programadas, pendientes y fallidas por fecha prevista. Realizadas por fecha de entrega.</p>' +
    heading("Finanzas") +
    tiles(
      Object.fromEntries(
        Object.entries(balances).map(([k, v]) => [k, money(v)]),
      ),
    ) +
    '<p class="muted">Por cobrar según fecha prevista. Recaudado y por liquidar según fecha del cobro. Los fondos de clientes se excluyen del beneficio.</p>' +
    '<div class="bar">' +
    heading("Movimientos") +
    btn("entry", "+ Gasto o cuota", "", "primary") +
    "</div>" +
    (ledger
      .map((l) =>
        row(l.detail, l.date + " · " + l.kind, "<b>" + money(l.value) + "</b>"),
      )
      .join("") || blank)
  );
}
function jobRows(list) {
  return (
    list
      .map((j) =>
        row(
          j.recipient + " · " + j.item,
          j.due +
            " · " +
            j.priority +
            " · " +
            company(j.client)?.name +
            " · " +
            j.code +
            " · " +
            j.address,
          '<span class="tag ' +
            (j.delivered ? "good" : "") +
            '">' +
            j.state +
            "</span>" +
            (j.amount
              ? "<b>" +
                money(j.amount) +
                " · " +
                (j.settled ? "Liquidado" : j.paid ? "Cobrado" : "Por cobrar") +
                "</b>"
              : "") +
            btn("open", "Ver entrega", j.id),
        ),
      )
      .join("") || blank
  );
}
function listJobs() {
  const cash = tab === "Cobranzas";
  const term = search.toLowerCase().trim();
  const list = db.jobs.filter(
    (j) =>
      (!cash || j.amount) &&
      (!filter ||
        (cash
          ? j.settled
            ? "Liquidado"
            : j.paid
              ? "Cobrado"
              : "Por cobrar"
          : j.state) === filter) &&
      [j.recipient, j.code, j.ref, j.address, company(j.client)?.name]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  $("#jobs").innerHTML = jobRows(list);
}
function render() {
  const tabs = admin
    ? ["Resumen", "Entregas", "Cobranzas", "Clientes", "Solicitudes", "Accesos"]
    : ["Entregas", "Cobranzas"];
  if (!tabs.includes(tab)) tab = tabs[0];
  $("#identity").textContent =
    user.name === user.role ? user.name : user.name + " · " + user.role;
  $("#tabs").innerHTML =
    tabs.map((t) => btn("tab", t, t, t === tab ? "active" : "")).join("") +
    btn("logout", demo ? "Cambiar perfil" : "Salir");
  $("#top").innerHTML =
    "<h1>" +
    tab +
    '</h1><div class="bar">' +
    btn("reload", "Actualizar") +
    (!driver && ["Resumen", "Entregas"].includes(tab)
      ? btn("new", "+ Entrega", "", "cta")
      : "") +
    "</div>";
  switch (tab) {
    case "Resumen":
      view.innerHTML = dashboard();
      break;
    case "Entregas":
    case "Cobranzas":
      view.innerHTML =
        '<div class="tools"><label>Buscar<input name="query" placeholder="Código, destinatario o factura" value="' +
        esc(search) +
        '"></label>' +
        select(
          "filter",
          "Estado",
          [
            ["", "Todos"],
            ...(tab === "Entregas"
              ? states
              : ["Por cobrar", "Cobrado", "Liquidado"]),
          ],
          filter,
        ) +
        '</div><div id="jobs"></div>';
      listJobs();
      break;
    case "Clientes":
      view.innerHTML =
        btn("client", "+ Registrar empresa", "", "cta") +
        (db.clients
          .map((c) =>
            row(
              c.name,
              c.ruc +
                " · " +
                c.billing +
                " · " +
                money(c.rate) +
                (c.active ? "" : " · Inactivo"),
              btn("history", "Historial", c.id) + btn("client", "Editar", c.id),
            ),
          )
          .join("") || blank);
      break;
    case "Solicitudes":
      view.innerHTML =
        db.leads
          .map((l) =>
            row(
              l.type + " · " + l.name,
              l.date +
                " · " +
                l.contact +
                " · " +
                l.service +
                " · " +
                l.frequency +
                " · " +
                l.details,
              btn("review", l.done ? "Reabrir" : "Marcar atendida", l.id),
            ),
          )
          .join("") || blank;
      break;
    case "Accesos":
      view.innerHTML =
        btn("account", "+ Crear acceso", "", "cta") +
        db.accounts
          .map((a) =>
            row(
              a.name,
              a.role + " · " + a.login + " " + (company(a.client)?.name || ""),
              a.role !== roles[0]
                ? btn("toggle", a.active ? "Desactivar" : "Activar", a.id)
                : "",
            ),
          )
          .join("");
      break;
  }
}
function inspect(id) {
  const j = db.jobs.find((x) => x.id === id);
  const drivers = options(db.accounts.filter((a) => a.role === roles[2]));
  const canUpdate = admin || driver;
  let content = values({
    Empresa: company(j.client)?.name,
    Destinatario: j.recipient,
    Dirección: j.address,
    Teléfono: j.phone,
    GPS: j.gps,
    Tipo: j.item,
    "Factura o recibo": j.ref,
    Fecha: j.due,
    Prioridad: j.priority,
    Ruta: j.route,
    Observaciones: j.notes,
    Estado: j.state,
    Importe: money(j.amount),
    Cobrado: j.paid,
    Liquidado: j.settled,
  });
  if (admin)
    content += values({
      Repartidor: db.accounts.find((a) => a.id === j.driver)?.name,
    });
  if (j.gps)
    content +=
      '<a class="map" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(j.gps) +
      '">Ver ubicación ↗</a>';
  if (!j.delivered && admin && drivers.length)
    content +=
      "<hr>" +
      form(
        "assign",
        select("driver", "Repartidor", drivers, j.driver),
        "Asignar",
        id,
      );
  if (!j.delivered && canUpdate)
    content +=
      "<hr>" +
      form(
        "status",
        select("state", "Nuevo estado", states.slice(2)) +
          '<div hidden id="due">' +
          field("due", "Nueva fecha", "date", today()) +
          "</div>" +
          field("reason", "Nota de visita o recibido por", "text", "", true),
        "Actualizar estado",
        id,
      );
  if (canUpdate && j.delivered && j.amount && !j.paid)
    content += btn(
      "collect",
      "Confirmar cobro de " + money(j.amount),
      id,
      "primary",
    );
  if (admin && j.paid && !j.settled)
    content += btn(
      "settle",
      "Confirmar liquidación de " + money(j.amount),
      id,
      "primary",
    );
  popup(
    j.code,
    content +
      heading("Historial") +
      j.events.map((e) => row(e.label, e.date + " · " + e.by)).join(""),
  );
}
function createJob() {
  const clients = options(db.clients);
  if (!clients.length)
    return popup(
      "Nueva entrega",
      "Primero registrá una empresa activa en Clientes.",
    );
  popup(
    "Nueva entrega",
    form(
      "job",
      select("client", "Empresa", clients) +
        field("recipient", "Destinatario") +
        field("address", "Dirección") +
        field("phone", "Teléfono", "tel") +
        field("gps", "GPS · latitud, longitud", "text", "", true) +
        btn("gps", "Usar mi ubicación") +
        field("item", "Tipo de documento o paquete") +
        field("ref", "N.º de factura o recibo", "text", "", true) +
        field("due", "Fecha prevista", "date", today()) +
        select("priority", "Prioridad", priorities) +
        field(
          "route",
          "Ruta · obligatoria para tarifa por ruta",
          "text",
          "",
          true,
        ) +
        field("amount", "Importe a cobrar · ₲", "number", 0) +
        field("notes", "Observaciones", "text", "", true),
      "Registrar entrega",
    ),
  );
}
function editClient(id) {
  const c = company(id) || {};
  const labels = {
    name: "Nombre comercial",
    legal: "Razón social",
    ruc: "RUC",
    address: "Dirección",
    phone: "Teléfono",
    email: "Correo electrónico",
    contact: "Persona responsable",
    terms: "Condiciones de servicio",
  };
  popup(
    id ? "Editar empresa" : "Registrar empresa",
    form(
      "client",
      Object.entries(labels)
        .map(([k, label]) =>
          field(
            k,
            label,
            k === "email" ? "email" : "text",
            c[k],
            !["name", "ruc"].includes(k),
          ),
        )
        .join("") +
        select("billing", "Facturación", billing, c.billing) +
        field("rate", "Tarifa acordada · ₲", "number", c.rate ?? 0) +
        select(
          "active",
          "Estado",
          ["Activo", "Inactivo"],
          c.active === false ? "Inactivo" : "Activo",
        ),
      "Guardar",
      id,
    ),
  );
}
async function refresh() {
  const result = await call("read");
  if (!result.user) {
    db = user = undefined;
    $("#body").replaceChildren();
    tab = "";
    search = "";
    filter = "";
    $("#identity").textContent = "";
    $("#tabs").innerHTML = $("#top").innerHTML = "";
    view.innerHTML =
      '<div class="box"><h1>' +
      (demo ? "Probar un perfil" : "Acceso privado") +
      "</h1>" +
      (demo
        ? result.accounts
            .map((a) => btn("choose", a.role + " · " + a.name, a.id, "primary"))
            .join("")
        : result.setup
          ? "<p>Registrá tu cuenta de propietario. Para activarla, compartí únicamente el identificador de alta en esta sesión de Devin.</p>" +
            form("register", loginFields, "Solicitar alta")
          : form("login", loginFields, "Ingresar")) +
      "</div>";
    return;
  }
  user = result.user;
  db = result.db;
  version = db.version;
  admin = user.role === roles[0];
  driver = user.role === roles[2];
  render();
}
async function save(action, data) {
  const response = await call(action, data, version);
  if (action === "register") {
    view.innerHTML =
      '<div class="box"><h2>Alta pendiente</h2><p>Identificador de alta</p><b>' +
      esc(response.request) +
      "</b><p>Después de la activación, actualizá esta página.</p></div>";
    return;
  }
  dialog.close();
  await refresh();
  if (action === "job") inspect(response.db.jobs[0].id);
  if (["collect", "settle", "assign", "status"].includes(action))
    inspect(data.id);
}
function failure(e) {
  if (e.message.startsWith("Sesión caducada")) {
    dialog.close();
    refresh();
  }
  $(dialog.open ? "#error" : "#message").textContent = e.message;
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const data = Object.fromEntries(new FormData(f));
  const action = f.dataset.do;
  if (action === "client") {
    data.client = f.dataset.id;
    data.active = data.active === "Activo";
  } else data.id = f.dataset.id;
  const button = f.querySelector("button:not([type=button])");
  button.disabled = true;
  $("#message").textContent = "";
  try {
    await save(action, data);
  } catch (e) {
    failure(e);
  } finally {
    button.disabled = false;
  }
});
document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  $("#message").textContent = "";
  button.disabled = true;
  try {
    switch (action) {
      case "choose":
        await save("login", { id });
        break;
      case "logout":
        await save(action, {});
        break;
      case "reload":
        await refresh();
        break;
      case "tab":
        tab = id;
        search = filter = "";
        render();
        window.scrollTo(0, 0);
        break;
      case "client":
        editClient(id);
        break;
      case "history":
        popup(
          company(id).name,
          heading("Entregas y cobranzas") +
            jobRows(db.jobs.filter((j) => j.client === id)),
        );
        break;
      case "new":
        createJob();
        break;
      case "gps": {
        const input = $("[name=gps]");
        if (!navigator.geolocation) throw Error("GPS no disponible");
        navigator.geolocation.getCurrentPosition(
          (p) => (input.value = p.coords.latitude + ", " + p.coords.longitude),
          () =>
            failure(
              Error(
                "No se obtuvo la ubicación. Podés escribir las coordenadas.",
              ),
            ),
          { timeout: 10000 },
        );
        break;
      }
      case "open":
        inspect(id);
        break;
      case "account":
        popup(
          "Crear acceso",
          form(
            action,
            field("name", "Nombre") +
              select("role", "Perfil", [roles[2], roles[1]]) +
              '<div id="business" hidden>' +
              select("client", "Empresa", options(db.clients)) +
              "</div>" +
              (demo ? field("login", "Usuario de prueba") : loginFields),
          ),
        );
        $("#business select").disabled = true;
        break;
      case "entry":
        popup(
          "Gasto o cuota",
          form(
            action,
            select("kind", "Concepto", ["Gasto", "Cuota mensual"]) +
              field("date", "Fecha", "date", today()) +
              '<div id="expense">' +
              field("detail", "Descripción") +
              field("value", "Gasto · ₲", "number") +
              '</div><div id="business" hidden>' +
              select(
                "client",
                "Cliente con cuota mensual",
                options(db.clients.filter((c) => c.billing === billing[2])),
              ) +
              "</div>",
          ),
        );
        $("#business select").disabled = true;
        break;
      case "collect":
      case "settle":
      case "toggle":
      case "review":
        await save(action, { id });
        break;
    }
  } catch (e) {
    failure(e);
  } finally {
    button.disabled = false;
  }
});
view.oninput = (e) => {
  if (e.target.name === "query") {
    search = e.target.value;
    listJobs();
  }
};
document.addEventListener("change", (e) => {
  const { name, value } = e.target;
  if (name === "state") $("#due").hidden = value !== states[5];
  if (name === "filter") {
    filter = value;
    listJobs();
  }
  if (name === "period") {
    period = value;
    render();
  }
  if (name === "date" && !dialog.open && value) {
    date = value;
    render();
  }
  if (["kind", "role"].includes(name)) {
    const requiresClient = value === roles[1] || value === billing[2];
    $("#business").hidden = !requiresClient;
    $("#business select").disabled = !requiresClient;
    if ($("#expense")) {
      $("#expense").hidden = requiresClient;
      $("#expense")
        .querySelectorAll("input")
        .forEach((i) => (i.disabled = requiresClient));
    }
  }
});
if (demo)
  $("#banner").textContent =
    "Demo local · Usá solo datos ficticios. Los perfiles comparten los registros de este navegador.";
addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
refresh().catch(failure);
