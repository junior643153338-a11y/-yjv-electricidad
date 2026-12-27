import {
  createIcons,
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  Wallet,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  PieChart,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Plus,
  CalendarDays,
  Sun,
  Moon,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ShoppingBasket,
  Car,
  House,
  Popcorn,
  UserRound,
  LogOut,
  CreditCard,
  ScanLine,
  Paperclip,
  X,
  Menu,
  Trash2,
  Pencil,
  FileDown,
  ReceiptText,
  TriangleAlert,
  Coins,
  Banknote,
  RefreshCw,
  Utensils,
  LockKeyhole,
} from "lucide";
import font from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import {
  money,
  cents,
  balances,
  summary,
  sample,
  today,
  monthOffset,
  projectTotals,
  classify,
} from "./logic.mjs";
const icons = {
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  Wallet,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  PieChart,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Plus,
  CalendarDays,
  Sun,
  Moon,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ShoppingBasket,
  Car,
  House,
  Popcorn,
  UserRound,
  LogOut,
  CreditCard,
  ScanLine,
  Paperclip,
  X,
  Menu,
  Trash2,
  Pencil,
  FileDown,
  ReceiptText,
  TriangleAlert,
  Coins,
  Banknote,
  RefreshCw,
  Utensils,
  LockKeyhole,
};
document.fonts.add(
  await new FontFace("Inter", "url(" + new URL(font, import.meta.url) + ")", {
    weight: "100 900",
  }).load(),
);
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  dialog = $("dialog");
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const paint = () => createIcons({ icons });
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const btn = (action, label, ic = "", style = "", id = "") =>
  `<button type="button" data-act="${action}" data-id="${esc(id)}" class="${style}" aria-label="${esc(label || action)}">${ic ? icon(ic) : ""}${label}</button>`;
const jump = (n, label = "Ver todo") =>
  btn("page", label, "chevron-right", "link reverse", n);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dateText = (s, format = { day: "numeric", month: "short" }) =>
  new Date(s + "T12:00").toLocaleDateString("es-ES", format);
const monthText = (m) =>
  cap(
    dateText(m + "-01", { month: "long", year: "numeric" }).replace(
      " de ",
      " ",
    ),
  );
const uid = () => crypto.randomUUID();
const pages = [
  ["Resumen", "layout-dashboard"],
  ["Movimientos", "arrow-left-right"],
  ["Cuentas y tarjetas", "landmark"],
  ["Efectivo", "wallet"],
  ["Obras YJV", "briefcase-business"],
  ["Informes", "chart-no-axes-combined"],
  ["Presupuestos", "pie-chart"],
  ["Ajustes", "settings"],
];
const types = {
  bank: "Cuenta bancaria",
  cash: "Efectivo",
  debit: "Tarjeta de débito",
  credit: "Tarjeta de crédito",
};
const kinds = {
  expense: "Gasto",
  income: "Ingreso",
  transfer: "Transferencia",
  adjust: "Ajuste",
};
const palette = [
  "#7055ed",
  "#2bbfa2",
  "#ffab58",
  "#5597f7",
  "#d67ce5",
  "#91a1bd",
];
const standalone = document.querySelector('meta[name="demo"]') !== null;
const params = new URLSearchParams(location.search);
let me,
  rev,
  info,
  d,
  scope = params.get("bank") === "yjv" ? "yjv" : "personal",
  page = params.has("bank") ? 2 : 0,
  month = today().slice(0, 7),
  hidden = false,
  period = "month",
  reportDay = today(),
  filter = "",
  accountFilter = "",
  months = 6,
  toastTimer;
const demo = { personal: sample(false), yjv: sample(true) };
const isDemo = () => !me.name;
const isYjv = () => scope === "yjv";
const acc = (id) => d.accounts.find((a) => a.id === id);
const cash = () => d.accounts.find((a) => a.type === "cash");
const ordered = () =>
  [...d.moves].reverse().sort((a, b) => b.date.localeCompare(a.date));
const monthly = (m = month) => ordered().filter((x) => x.date.startsWith(m));
const byId = (list, id) => list.find((x) => x.id === id);
const cats = (kind) => [
  ...new Set([
    ...(kind === "income"
      ? [
          "Nómina",
          "Instalación",
          "Electricidad",
          "Climatización",
          "Fontanería",
          "Otros ingresos",
        ]
      : [
          "Alimentación",
          "Vivienda",
          "Transporte",
          "Ocio",
          "Restauración",
          "Salud",
          "Compras",
          "Materiales",
          "Mano de obra",
          "Desplazamientos",
          "Otros",
        ]),
    ...d.categories,
  ]),
];
const amount = (n) => (hidden ? "•••• €" : money(n));
function notify(text) {
  $("#toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 4500);
}
async function downloadExport() {
  const parts = [];
  let offset = 0,
    version = "",
    total;
  do {
    const response = await fetch(
      `/api/export?offset=${offset}&version=${version}`,
    );
    if (!response.ok)
      throw Error(
        "No se pudo completar la copia. Recarga y vuelve a intentarlo.",
      );
    version = response.headers.get("X-Export-Version");
    total = Number(response.headers.get("X-Export-Length"));
    const chunk = await response.blob();
    if (!version || !chunk.size || !(total >= offset + chunk.size))
      throw Error("Copia incompleta. Vuelve a intentarlo.");
    parts.push(chunk);
    offset += chunk.size;
  } while (offset < total);
  return (await import("./reports.js")).download(
    new Blob(parts, { type: "application/json" }),
    "nexo.json",
  );
}

async function api(path, body) {
  const r = await fetch("/api/" + path + "?scope=" + scope, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Nexo": "1" },
    body: JSON.stringify(body),
  });
  if (!r.ok)
    throw Error(
      {
        400: "Comprueba los campos. Usa alias y evita números completos de tarjeta.",
        401: "Credenciales incorrectas o sesión caducada. Vuelve a entrar.",
        403: "Comprueba el código de invitación.",
        409:
          path === "register"
            ? "Este usuario ya existe."
            : "Se ha actualizado otro dispositivo. Recarga antes de guardar.",
        413: "El archivo es demasiado grande.",
        422: "No se pudo leer el ticket. Introduce los datos a mano.",
        429: "Demasiados intentos. Espera unos minutos.",
        502: "El banco no respondió. Vuelve a intentarlo.",
      }[r.status] || "No se pudo completar la operación.",
    );
  return r.json();
}
let requestNumber = 0;
async function load() {
  const requestId = ++requestNumber;
  if (isDemo()) {
    d = demo[scope];
    info = { connected: false, sync: [] };
  } else {
    root.inert = true;
    try {
      const current = await api("book");
      if (requestId !== requestNumber) return;
      if (current.owner !== me.name) return location.reload();
      info = current;
      d = info.data;
      rev = info.rev;
    } catch (error) {
      root.innerHTML =
        "<main><p>Error de conexión. Recarga la página.</p></main>";
      throw error;
    } finally {
      if (requestId === requestNumber) root.inert = false;
    }
  }
  render();
}
async function save(next) {
  if (isDemo()) {
    demo[scope] = next;
    d = next;
  } else {
    info = await api("book", { data: next, rev, owner: me.name });
    d = info.data;
    rev = info.rev;
  }
  dialog.close();
  render();
  notify(isDemo() ? "Guardado en la demo hasta recargar" : "Cambios guardados");
}
function wave() {
  return (
    '<svg class="wave" viewBox="0 0 410 185" preserveAspectRatio="none">' +
    Array.from(
      { length: 42 },
      (_, i) =>
        `<path d="M-5 ${160 + i} C150 ${235 - i * 2},235 ${5 + i * 5},310 ${98 + i * 2} S400 ${36 + i * 3},440 ${12 + i}" fill="none" stroke="white" opacity="${0.32 - i * 0.005}" stroke-width=".9"/>`,
    ).join("") +
    "</svg>"
  );
}
const historyRows = (length) =>
  Array.from({ length }, (_, i) => {
    const m = monthOffset(month, i - length + 1);
    return { month: m, ...summary(monthly(m)) };
  });
function trend(kind) {
  const income = kind === "income",
    color = income ? "#21b894" : "#fa775d",
    rows = historyRows(8),
    value = rows.at(-1)[kind],
    prev = rows.at(-2)[kind],
    diff = prev ? (value - prev) / prev : null;
  const points = rows.map((r, i) => [
    i * 16,
    39 - (34 * r[kind]) / Math.max(1, ...rows.map((x) => x[kind])),
  ]);
  const path = curve(points);
  return `<section class="metric"><div class="flex"><span class="tile ${income ? "green" : "red"}">${icon(income ? "arrow-down-left" : "arrow-up-right")}</span>${income ? "Ingresos" : "Gastos"} del mes</div><strong>${amount(value)}</strong><div class="compare">${
    diff !== null
      ? `<span class="${diff >= 0 === income ? "green" : "red"}">${icon(diff >= 0 ? "trending-up" : "trending-down")}${Math.abs(
          diff * 100,
        )
          .toFixed(1)
          .replace(".", ",")} %</span> vs. mes anterior`
      : "Sin comparación"
  }</div><svg class="spark" viewBox="0 0 112 48"><defs><linearGradient id="${kind}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${path} V48 H0Z" fill="url(#${kind})"/><path d="${path}" stroke="${color}" fill="none" stroke-width="2.4"/></svg></section>`;
}
function curve(points) {
  return points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [px, py] = points[i - 1],
        mid = (x + px) / 2;
      return " C" + mid + " " + py + " " + mid + " " + y + " " + x + " " + y;
    })
    .join("");
}
const dot = (color) => `<i class="dot" style="background:${color}"></i>`;
function plot(rows) {
  const max = Math.max(100, ...rows.flatMap((x) => [x.income, x.expense]));
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const top = Math.ceil(max / (step * 2)) * step * 2;
  return `<div class="legend">${dot("#7257ef")}Ingresos ${dot("#ff9774")}Gastos</div><div class="plot">${Array.from({ length: 5 }, (_, i) => `<div class="gridline" style="bottom:${i * 25}%"><span>${Math.round((top * i) / 400).toLocaleString("es-ES", { useGrouping: "always" })} €</span></div>`).join("")}${rows.map((r) => `<div class="pair" tabindex="0"><b style="height:${(100 * r.income) / top}%"></b><b style="height:${(100 * r.expense) / top}%"></b><small>${cap(dateText(r.month + "-01", { month: "short" }))}</small><em>${monthText(r.month)}<br>Ingresos ${money(r.income)}<br>Gastos ${money(r.expense)}</em></div>`).join("")}</div>`;
}
function donut(rows) {
  const { expense, groups } = summary(rows);
  let start = 0;
  const segments = groups.map(([, n], i) => {
    const from = start;
    start += (100 * n) / expense;
    return `${palette[i % 6]} ${from}% ${Math.max(from, start - 0.6)}%,var(--card) ${Math.max(from, start - 0.6)}% ${start}%`;
  });
  return `<div class="donutbox"><div class="ring" style="background:conic-gradient(${segments.join(",") || "var(--line),var(--line)"})"><div>Total<b>${amount(expense)}</b></div></div><div class="keys">${groups.map(([label, n], i) => `<div title="${money(n)}">${dot(palette[i % 6])}<span>${esc(label)}</span><b>${Math.round((100 * n) / expense)} %</b></div>`).join("") || "Sin gastos"}</div></div>`;
}
function list(rows) {
  return (
    rows
      .map((m) => {
        const [ic, color] = {
          Alimentación: ["shopping-basket", "green"],
          Transporte: ["car", "orange"],
          Vivienda: ["house", "violet"],
          Ocio: ["popcorn", "pink"],
          Restauración: ["utensils", "orange"],
        }[m.category] || [
          m.kind === "income"
            ? "briefcase-business"
            : m.kind === "transfer"
              ? "arrow-left-right"
              : "receipt-text",
          "blue",
        ];
        const label = m.kind === "transfer" ? acc(m.to).name : m.category;
        const positive =
          m.kind === "income" || (m.kind === "adjust" && !m.negative);
        return `<button class="row transaction" data-act="move" data-id="${esc(m.id)}"><span class="tile ${color}">${icon(ic)}</span><span class="grow">${esc(m.name)}${m.file || m.upload ? icon("paperclip") : ""}<small>${esc(label)}</small></span><span class="method">${esc(m.method || acc(m.account).name)}</span><time>${dateText(m.date)}</time><b class="${positive ? "plus" : ""}">${m.kind === "transfer" ? "" : positive ? "+" : "−"}${amount(m.amount)}</b></button>`;
      })
      .join("") || empty("Sin movimientos en este periodo")
  );
}
const empty = (s) => '<p class="empty">' + s + "</p>";
const heading = (title, extra = "") =>
  `<div class="between"><h2>${title}</h2>${extra}</div>`;
function accounts(all = false) {
  const values = balances(d);
  return (
    d.accounts
      .filter((a) => all || a.type !== "debit")
      .map((a) => {
        const badge =
          a.name === "BBVA"
            ? '<span class="bbva">BBVA</span>'
            : a.name === "Santander"
              ? '<span class="sant">S</span>'
              : icon(
                  a.type === "cash"
                    ? "wallet"
                    : a.type === "bank"
                      ? "landmark"
                      : "credit-card",
                );
        return `<button class="row" data-act="account" data-id="${esc(a.id)}"><span class="tile ${a.type === "cash" ? "green" : a.name === "Santander" ? "santander" : a.name === "BBVA" ? "bb" : "violet"}">${badge}</span><span class="grow">${esc(a.name)}<small>${a.checkOpening ? "Revisar saldo inicial" : a.type === "debit" ? esc(acc(a.bank).name) + " · Débito" : types[a.type]}</small></span><b>${a.type === "debit" ? "" : amount(values[a.id])}</b>${icon("chevron-right")}</button>`;
      })
      .join("") || btn("account", "Configurar saldo inicial", "plus", "soft")
  );
}
function dashboard() {
  const rows = monthly(),
    { net } = summary(rows);
  return `<div class="metrics"><section class="hero">${wave()}<div class="flex">Total disponible${btn("hide", "", hidden ? "eye-off" : "eye", "plain")}</div><strong>${amount(balances(d).total)}</strong><div class="balance">Balance mensual <b>${net > 0 ? "+" : ""}${amount(net)}</b></div></section>${trend("income")}${trend("expense")}</div>
 ${alerts()}
 <div class="grid"><section>${heading("Ingresos y gastos", `<select id="months" aria-label="Meses">${[3, 6, 12].map((n) => `<option value="${n}" ${months === n ? "selected" : ""}>Últimos ${n} meses</option>`).join("")}</select>`)}${plot(historyRows(months))}</section>
 <section>${heading("Gastos por categoría")}${donut(rows)}</section>
 <section>${heading("Últimos movimientos", jump(1))}${list(ordered().slice(0, 5))}</section>
 <section>${heading("Mis cuentas", jump(2, "Ver todas"))}${accounts()}${btn("transfer", "Transferir dinero", "arrow-left-right", "soft wide")}</section></div>`;
}
function bankPage() {
  const active = me.configured && !isDemo();
  return `<div class="grid"><section>${heading("Mis cuentas", btn("account", "Añadir", "plus", "soft"))}${accounts(true)}<p>El total disponible suma bancos, efectivo y el saldo de las tarjetas de crédito, incluida la deuda con signo negativo.</p>${btn("transfer", "Transferir o liquidar tarjeta", "arrow-left-right", "soft")}</section>
 <section>${heading("Conexión bancaria")}<h3>${info.connected ? "Enable Banking · España" : active ? "Sin conectar" : "Modo manual"}</h3>
 ${info.sync.map((s) => `<p>${esc(s.name)} · ${s.error ? "Error de sincronización. Revisa el consentimiento." : s.last ? new Date(s.last).toLocaleString("es-ES") : "Pendiente"}</p>`).join("")}
 <p>${active ? "Autoriza la consulta de cuentas y movimientos en la página de tu banco. Se importan los últimos 90 días disponibles en euros. Revisa los saldos iniciales y las liquidaciones." : isDemo() ? "Conexión desactivada en la demo." : "Falta configurar Enable Banking en el servidor. Puedes registrar todos los movimientos manualmente."}</p>
 <div class="actions">${active ? btn("banks", "Conectar banco", "landmark", "primary") : ""}${info.connected ? btn("sync", "Sincronizar", "refresh-cw") + btn("disconnect", "Desconectar") : ""}</div></section></div>`;
}
function wallet() {
  const a = cash();
  return a
    ? `<section>${heading("Efectivo esperado")}<strong>${amount(balances(d)[a.id])}</strong><p>Saldo inicial · ${money(a.opening)}</p><div class="actions">${btn("count", "Contar efectivo", "coins", "primary") + btn("withdraw", "Retirada de cajero", "banknote") + btn("deposit", "Depositar", "landmark") + btn("cashout", "Gasto", "arrow-up-right") + btn("cashin", "Ingreso", "arrow-down-left") + btn("account", "Editar saldo inicial", "pencil", "", a.id)}</div></section><section>${heading("Movimientos en efectivo")}${list(ordered().filter((m) => m.account === a.id || m.to === a.id))}</section>`
    : `<section>${btn("cash", "Indicar efectivo inicial", "wallet", "primary")}</section>`;
}
function jobs() {
  return `<section>${heading("Clientes", btn("client", "Nuevo cliente", "plus", "soft"))}<div class="actions">${d.clients.map((c) => btn("client", esc(c.name), "user-round", "", c.id)).join("")}</div></section>
 ${heading("Obras", btn("project", "Nueva obra", "plus", "primary"))}
 ${
   d.projects
     .map((p) => {
       const t = projectTotals(d, p);
       return `<section>${heading(esc(p.name), btn("project", "Editar", "pencil", "", p.id))}<p>${esc(byId(d.clients, p.client)?.name)}</p>${totals({ "Precio acordado": p.price, Cobrado: t.income, "De anticipos": t.advance, Costes: t.expense, "Beneficio cobrado": t.net, Pendiente: t.pending })}<div class="actions">${btn("charge", "Cobro o anticipo", "plus", "soft", p.id) + btn("cost", "Registrar coste", "plus", "", p.id)}</div><details><summary>Movimientos de la obra</summary>${list(ordered().filter((m) => m.project === p.id))}</details></section>`;
     })
     .join("") ||
   empty("Crea un cliente y una obra para registrar cobros y costes.")
 }`;
}
const totals = (obj) =>
  '<div class="totals">' +
  Object.entries(obj)
    .map(([label, n]) => `<div>${label}<b>${amount(n)}</b></div>`)
    .join("") +
  "</div>";
function periodRows() {
  const start = new Date(reportDay + "T12:00Z");
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  return ordered().filter((m) =>
    period === "week"
      ? new Date(m.date + "T12:00Z") >= start &&
        new Date(m.date + "T12:00Z") - start < 604800000
      : m.date.startsWith(reportDay.slice(0, period === "year" ? 4 : 7)),
  );
}
function reports() {
  const rows = periodRows(),
    t = summary(rows);
  return `<section><div class="between wrap"><div class="actions">${select("period", { week: "Semanal", month: "Mensual", year: "Anual" }, period)}<input id="day" type="date" aria-label="Fecha de referencia" value="${reportDay}"></div><div class="actions">${["Excel", "CSV", "PDF"].map((f) => btn("download", f, "file-down", "", f)).join("")}</div></div>${totals({ Ingresos: t.income, Gastos: t.expense, Balance: t.net })}<div class="bars">${["income", "expense"].map((k) => `<div style="width:${(100 * t[k]) / Math.max(t.expense, t.income, 1)}%"></div>`).join("")}</div></section><section>${heading("Gastos por categoría")}${donut(rows)}</section><section>${heading("Detalle del periodo")}${list(rows)}</section>`;
}
function limits() {
  const t = summary(monthly());
  return d.budgets
    .filter((b) => b.month === month)
    .map((b) => ({
      ...b,
      spent:
        b.category === "Todas"
          ? t.expense
          : t.groups.find((g) => g[0] === b.category)?.[1] || 0,
    }));
}
function alerts() {
  return limits()
    .filter((b) => b.spent > b.amount)
    .map(
      (b) =>
        `<div class="warning">${icon("triangle-alert")}${esc(b.category)} · Límite superado en ${amount(b.spent - b.amount)} ${jump(6, "Revisar")}</div>`,
    )
    .join("");
}
function budgets() {
  return `<section>${heading("Límites mensuales", btn("budget", "Crear límite", "plus", "primary"))}${alerts()}${
    limits()
      .map(
        (b) =>
          `<button class="row" data-act="budget" data-id="${esc(b.id)}"><span class="grow">${esc(b.category)}<progress max="${b.amount}" value="${b.spent}"></progress></span>${amount(b.spent)} / ${amount(b.amount)}${icon("pencil")}</button>`,
      )
      .join("") || empty("Aún no hay límites este mes.")
  }</section>`;
}
function preferences() {
  return `<section>${heading("Perfil")}<p>${esc(me.name) || "Datos de prueba · Los cambios duran hasta recargar."}</p><div class="actions">${standalone ? "" : isDemo() ? btn("login", "Iniciar sesión", "lock-keyhole", "primary") + btn("register", "Crear cuenta", "user-round") : btn("logout", "Cerrar sesión", "log-out")}${btn("theme", "Cambiar tema", "moon")}</div></section>
 <section>${heading("Categorías personalizadas", btn("category", "Añadir", "plus", "soft"))}<div class="actions">${d.categories.map((c, i) => btn("category", esc(c), "pencil", "", i)).join("")}</div></section>
 <section>${heading("Datos y privacidad")}<p>${standalone ? "" : '<a href="/privacidad">Privacidad</a> · <a href="/condiciones">Condiciones</a><br>'}Exporta ambos espacios con sus adjuntos en formato JSON. Guarda tu copia en un lugar seguro.</p><div class="actions">${btn("export", "Exportar mis datos", "file-down")}${isDemo() ? btn("reset", "Reiniciar demo", "refresh-cw") : btn("delete", "Eliminar mi cuenta", "trash-2", "danger")}</div></section>`;
}
const options = (obj, value) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${String(value) === k ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const select = (id, obj, value) =>
  `<select id="${id}" name="${id}" aria-label="${id}">${options(obj, value)}</select>`;
const names = (list) => Object.fromEntries(list.map((x) => [x.id, x.name]));
const strings = (list) => Object.fromEntries(list.map((x) => [x, x]));
function transactions() {
  return `<section><div class="actions"><input id="query" type="search" placeholder="Buscar movimientos" value="${esc(filter)}">${select("accountFilter", { "": "Todas las cuentas", ...names(d.accounts) }, accountFilter)}${btn("transfer", "Transferir", "arrow-left-right")}${standalone ? "" : btn("scan", "Escanear ticket", "scan-line")}</div><div id="results">${results()}</div></section>`;
}
function results() {
  return list(
    monthly().filter(
      (m) =>
        (!accountFilter ||
          [m.account, m.to, acc(m.account)?.bank].includes(accountFilter)) &&
        (m.name + " " + m.category)
          .toLowerCase()
          .includes(filter.toLowerCase()),
    ),
  );
}
function render() {
  const nav = (i) =>
    btn("page", pages[i][0], pages[i][1], page === i ? "active" : "", i);
  const dark = document.documentElement.classList.contains("dark");
  const date = [0, 1, 6].includes(page)
    ? `<div class="date">${btn("prev", "", "chevron-left", "plain")}<label>${icon("calendar-days")}${monthText(month)}<input type="month" id="month" value="${month}" aria-label="Mes"></label>${btn("next", "", "chevron-right", "plain")}</div>`
    : "";
  const brand =
    '<div class="brand"><img src="./static/icon192.png" alt="">Nexo</div>';
  root.innerHTML = `<aside>${brand}<div class="switch">${btn("scope", "Personal", "user-round", !isYjv() ? "chosen" : "", "personal")}${btn("scope", "YJV", "briefcase-business", isYjv() ? "chosen" : "", "yjv")}</div>
 <nav>${[0, 1, 2, 3, 4].map(nav).join("")}<hr>${[5, 6].map(nav).join("")}</nav>
 <footer>${nav(7)}${btn("theme", dark ? "Modo claro" : "Modo oscuro", dark ? "sun" : "moon")}<hr><button class="profile" data-act="${isDemo() ? "login" : "page"}" data-id="7"><span class="avatar">${esc(
   (me.name || "Usuario Demo")
     .split(/[ .]/)
     .map((t) => t[0])
     .join("")
     .slice(0, 2)
     .toUpperCase(),
 )}</span><span class="grow">${esc(me.name) || "Usuario demo"}<small>${isDemo() ? (standalone ? "Datos de prueba" : "Iniciar sesión") : "Mi perfil"}</small></span>${icon("chevron-right")}</button></footer></aside>
 <main><div class="mobile">${btn("menu", "", "menu", "plain")}${brand}${btn("scope", isYjv() ? "YJV" : "Personal", "chevron-down", "reverse", isYjv() ? "personal" : "yjv")}</div>
 <header><div class="title"><h1>${pages[page][0]}</h1>${isDemo() ? btn("login", "Datos de prueba", "", "demo") : ""}</div><div class="actions">${date}${btn("move", "Añadir movimiento", "plus", "primary add")}</div></header>
 ${[dashboard, transactions, bankPage, wallet, jobs, reports, budgets, preferences][page]()}</main>
 <div class="bottom">${nav(0)}${btn("page", "Movimientos", "arrow-left-right", page === 1 ? "active" : "", 1)}${btn("move", "", "plus", "primary")}${btn("page", "Cuentas", "landmark", page === 2 ? "active" : "", 2)}${btn("menu", "Más", "menu")}</div><div class="veil" data-act="menu"></div>`;
  paint();
}
const field = (label, control) => `<label>${label}${control}</label>`;
const input = (name, label, value = "", type = "text", attrs = "") =>
  field(
    label,
    `<input name="${name}" id="${name}" type="${type}" value="${esc(value)}" required ${name === "invite" ? "" : 'maxlength="100"'} ${attrs}>`,
  );
const euro = (name, label, n, minimum = 0.01) =>
  input(
    name,
    label + " (€)",
    n == null ? "" : (n / 100).toFixed(2),
    "number",
    `step=".01" min="${minimum}" max="9999999999.99" inputmode="decimal"`,
  );
function modal(title, body, submit, onSave, remove) {
  dialog.innerHTML =
    heading(title, btn("close", "", "x", "plain")) +
    `<form>${body}<div class="error" role="alert"></div><div class="actions">${remove ? btn("remove", "Eliminar", "trash-2", "danger") : ""}<button class="primary grow">${submit}</button></div></form>`;
  paint();
  if (!dialog.open) dialog.showModal();
  const form = dialog.querySelector("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (
      Object.entries(data).some(
        ([k, v]) =>
          k !== "password" &&
          k !== "invite" &&
          typeof v === "string" &&
          /(?:\d[ -]?){12}\d/.test(v) &&
          !["account", "to", "bank", "project", "client"].includes(k),
      )
    )
      return fail(
        Error("Usa solo un alias, sin números completos de tarjeta."),
      );
    e.submitter.disabled = true;
    try {
      await onSave(data);
    } catch (e) {
      fail(e);
    } finally {
      e.submitter.disabled = false;
    }
  };
  if (remove)
    dialog.querySelector("[data-act=remove]").onclick = () => {
      if (confirm("¿Eliminar este registro?")) remove().catch(fail);
    };
}
function fail(error) {
  if (dialog.open) dialog.querySelector(".error").textContent = error.message;
  else notify(error.message);
}
function login(register) {
  if (standalone)
    return modal(
      "Demo pública",
      "<p>Usa solo datos ficticios. Los cambios se pierden al recargar. El acceso privado, el escáner y la conexión bancaria requieren la versión con servidor.</p>",
      "Continuar",
      () => dialog.close(),
    );
  const title = register ? "Crear cuenta" : "Iniciar sesión";
  modal(
    title,
    `<p>Accede a tus datos privados. La demo es independiente.</p>${register && me.private ? input("invite", "Código de invitación", "", "password", 'autocomplete="off"') : ""}${input("name", "Usuario", "", "text", 'minlength="3" pattern="[a-zA-Z0-9_.@+\\-]+" autocomplete="username"')}${input("password", "Contraseña de la aplicación (mínimo 10 caracteres)", "", "password", 'minlength="10" autocomplete="' + (register ? "new" : "current") + '"')}${btn(register ? "login" : "register", register ? "Ya tengo cuenta" : "Crear cuenta nueva", "", "link")}`,
    title,
    async (data) => {
      await api(register ? "register" : "login", data);
      location.replace("/");
    },
  );
}
function editor(key, id, title, body, prepare, allowDelete = false) {
  const original = byId(d[key], id);
  modal(
    title,
    body,
    "Guardar",
    async (values) => {
      const next = structuredClone(d);
      const item = {
        id: original?.id || uid(),
        ...original,
        ...(await prepare(values)),
      };
      if (
        key === "moves" &&
        values.category === "+" &&
        values.kind !== "transfer" &&
        !next.categories.includes(item.category)
      )
        next.categories.push(item.category);
      if (original) next[key][d[key].indexOf(original)] = item;
      else next[key].push(item);
      await save(next);
    },
    allowDelete && original
      ? () => save({ ...d, [key]: d[key].filter((x) => x.id !== id) })
      : null,
  );
}
function accountForm(id, forceCash = false) {
  const a = acc(id);
  const choices = Object.fromEntries(
    Object.entries(types).filter(([k]) => k !== "cash" || !cash()),
  );
  const locked =
    a?.type === "debit" && d.moves.some((m) => m.account === id || m.to === id);
  const banks = d.accounts.filter(
    (x) => x.type === "bank" && (!locked || x.id === a.bank),
  );
  if (!banks.length) delete choices.debit;
  const kind = a?.type || (forceCash ? "cash" : "bank");
  editor(
    "accounts",
    id,
    a ? "Editar cuenta" : "Nueva cuenta",
    field(
      "Tipo",
      select("type", a || forceCash ? { [kind]: types[kind] } : choices, kind),
    ) +
      input(
        "name",
        "Nombre o alias",
        a?.name || (forceCash ? "Efectivo" : ""),
      ) +
      field("Cuenta asociada", select("bank", names(banks), a?.bank)) +
      (locked
        ? "<small>Para usar otro banco, añade otra tarjeta. Esta ya tiene movimientos.</small>"
        : "") +
      euro(
        "opening",
        "Saldo inicial · deuda en negativo",
        a?.opening || 0,
        -9999999999,
      ) +
      "<p>Usa un alias. Nunca introduzcas datos de acceso ni el número de tarjeta.</p>",
    (v) => ({
      type: v.type,
      name: v.name,
      opening: v.type === "debit" ? 0 : cents(v.opening),
      bank: v.type === "debit" ? v.bank : undefined,
      checkOpening: false,
    }),
    !a?.identity &&
      !d.moves.some((m) => [m.account, m.to].includes(id)) &&
      !d.accounts.some((x) => x.bank === id),
  );
  function change() {
    const debit = $("#type").value === "debit";
    $("#bank").parentElement.hidden = !debit;
    $("#opening").parentElement.hidden = debit;
    $("#opening").disabled = debit;
  }
  $("#type").onchange = change;
  change();
}
function uploadLimit() {
  return me.uploadMB || 5;
}
function readFile(file) {
  if (
    !file ||
    file.size > uploadLimit() * 1000000 ||
    !["image/jpeg", "image/png", "application/pdf"].includes(file.type)
  )
    throw Error(`Selecciona JPG, PNG o PDF de hasta ${uploadLimit()} MB.`);
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(Error("Error de lectura"));
    r.readAsDataURL(file);
  });
}
function movement(id, action) {
  const m = byId(d.moves, id);
  if (!d.accounts.length) return accountForm("", action.startsWith("cash"));
  const bank = d.accounts.find((x) => x.type === "bank");
  const transfer = ["transfer", "deposit", "withdraw"].includes(action);
  if (transfer && !bank) return accountForm("");
  if (transfer && d.accounts.filter((a) => a.type !== "debit").length < 2)
    return accountForm("", !cash());
  const kind =
    m?.kind ||
    (transfer
      ? "transfer"
      : ["charge", "cashin"].includes(action)
        ? "income"
        : "expense");
  const from =
    m?.account ||
    (action === "withdraw"
      ? bank.id
      : action === "deposit" || action.startsWith("cash")
        ? cash().id
        : d.accounts[0].id);
  const destination =
    m?.to ||
    (action === "withdraw"
      ? cash().id
      : action === "deposit"
        ? bank.id
        : d.accounts.find((x) => x.id !== from && x.type !== "debit")?.id);
  const project = m?.project || (["charge", "cost"].includes(action) ? id : "");
  const name =
    m?.name ||
    {
      deposit: "Depósito de efectivo",
      withdraw: "Retirada de cajero",
      transfer: "Transferencia",
    }[action] ||
    "";
  const date =
    m?.date ||
    (page === 1 && month !== today().slice(0, 7) ? month + "-01" : today());
  editor(
    "moves",
    m?.id,
    m ? "Editar movimiento" : "Añadir movimiento",
    field("Tipo", select("kind", kinds, kind)) +
      euro("amount", "Importe", m?.amount, m?.kind === "adjust" ? 0 : 0.01) +
      input("name", "Comercio o concepto", name) +
      '<div class="two">' +
      field("Cuenta o tarjeta", select("account", names(d.accounts), from)) +
      input("date", "Fecha", date, "date") +
      "</div>" +
      field(
        "Destino",
        select(
          "to",
          names(d.accounts.filter((a) => a.type !== "debit")),
          destination,
        ),
      ) +
      field(
        "Sentido del ajuste",
        select(
          "negative",
          { out: "Salida", in: "Entrada" },
          m?.negative === false ? "in" : "out",
        ),
      ) +
      '<div id="categories">' +
      field("Categoría", select("category", {}, "")) +
      '<input placeholder="Nombre de categoría" maxlength="50" id="custom" name="custom" hidden></div>' +
      (isYjv()
        ? field(
            "Obra",
            select(
              "project",
              { "": "Sin obra", ...names(d.projects) },
              project,
            ),
          ) +
          `<label class="check"><input name="advance" type="checkbox" ${m?.advance ? "checked" : ""}>Es un anticipo</label>`
        : "") +
      `<div class="actions">${standalone ? "" : btn("pick", "Escanear ticket", "scan-line", "soft")}${btn("attach", "Adjuntar", "paperclip")}<input hidden type="file" id="scan" accept="image/jpeg,image/png" capture="environment"><input hidden type="file" id="attachment" accept="image/jpeg,image/png,application/pdf"></div>
 <small id="fileStatus">JPG, PNG o PDF · Hasta ${uploadLimit()} MB. Oculta los datos bancarios antes de adjuntar.</small>${m?.file || m?.upload ? `<a download="ticket" href="${m.file ? "/api/file/" + esc(m.file) : esc(m.upload)}">Descargar adjunto</a>` : ""}`,
    async (v) => {
      const t = v.kind === "transfer";
      if (t && (!v.to || (acc(v.account).bank || v.account) === v.to))
        throw Error("Elige dos cuentas distintas.");
      if (v.category === "+" && !v.custom.trim() && !t)
        throw Error("Escribe una categoría.");
      return {
        name: v.name,
        account: v.account,
        amount: cents(v.amount),
        date: v.date,
        kind: v.kind,
        negative: v.negative === "out",
        to: t ? v.to : undefined,
        category: t
          ? "Transferencia"
          : v.category === "+"
            ? v.custom.trim()
            : v.category,
        project: v.project || "",
        advance: v.kind === "income" && !!v.advance,
        upload: upload || m?.upload,
      };
    },
    true,
  );
  let upload,
    manual = !!m;
  function refresh() {
    const k = $("#kind").value,
      category =
        (m?.kind === k && m.category) ||
        (action === "cost"
          ? "Materiales"
          : action === "charge"
            ? "Instalación"
            : k === "expense"
              ? classify($("#name").value)
              : "");
    $("#to").parentElement.hidden = k !== "transfer";
    $("#negative").parentElement.hidden = k !== "adjust";
    $("#categories").hidden = k === "transfer";
    if (isYjv()) $(".check").hidden = k !== "income";
    $("#category").innerHTML = options(
      {
        ...strings([
          ...new Set([
            ...cats(k),
            ...d.moves.filter((x) => x.kind === k).map((x) => x.category),
            ...(category ? [category] : []),
          ]),
        ]),
        "+": "Nueva categoría…",
      },
      category,
    );
    $("#custom").hidden = true;
  }
  $("#kind").onchange = refresh;
  refresh();
  $("#category").onchange = () => {
    manual = true;
    $("#custom").hidden = $("#category").value !== "+";
  };
  $("#name").oninput = () => {
    if (!manual && $("#kind").value === "expense")
      $("#category").value = classify($("#name").value);
  };
  async function attach(scan) {
    const file = $(scan ? "#scan" : "#attachment").files[0];
    if (!file) return;
    const status = $("#fileStatus"),
      submit = dialog.querySelector("form button.primary");
    submit.disabled = true;
    try {
      upload = await readFile(file);
      status.textContent = file.name;
      if (scan) {
        status.textContent = "Leyendo el ticket…";
        const result = await api("scan", { image: upload });
        if (!status.isConnected) return;
        if (result.name) $("#name").value = result.name;
        if (result.amount) $("#amount").value = result.amount.replace(",", ".");
        $("#name").oninput();
        status.textContent =
          "Ticket adjunto. Revisa el comercio y el importe antes de guardar.";
      }
    } catch (e) {
      status.textContent = e.message;
    } finally {
      submit.disabled = false;
    }
  }
  $("#scan").onchange = () => attach(true);
  $("#attachment").onchange = () => attach(false);
  if (action === "scan") $("#scan").click();
}
function count() {
  const a = cash(),
    expected = balances(d)[a.id];
  modal(
    "Arqueo de efectivo",
    "<p>Esperado · " +
      money(expected) +
      "</p>" +
      euro("actual", "Efectivo contado", expected, 0) +
      '<b id="delta"></b>',
    "Registrar arqueo",
    (v) => {
      const delta = cents(v.actual) - expected;
      return save({
        ...d,
        moves: [
          ...d.moves,
          {
            id: uid(),
            kind: "adjust",
            account: a.id,
            name: "Arqueo · " + money(cents(v.actual)),
            category: "Diferencia de caja",
            negative: delta < 0,
            amount: Math.abs(delta),
            date: today(),
          },
        ],
      });
    },
  );
  $("#actual").oninput = () =>
    ($("#delta").textContent =
      "Diferencia · " + money(cents($("#actual").value) - expected));
  $("#actual").oninput();
}
function category(id) {
  const before = d.categories[id];
  modal("Categoría", input("name", "Nombre", before), "Guardar", (v) => {
    const name = v.name.trim();
    if (
      !name ||
      cats("expense").includes(name) ||
      cats("income").includes(name)
    )
      throw Error("Elige otro nombre.");
    const next = structuredClone(d);
    if (before) {
      next.categories[id] = name;
      for (const row of [...next.moves, ...next.budgets])
        if (row.category === before) row.category = name;
    } else next.categories.push(name);
    return save(next);
  });
}
function budget(id) {
  const b = byId(d.budgets, id);
  editor(
    "budgets",
    id,
    "Presupuesto mensual",
    input("monthInput", "Mes", b?.month || month, "month") +
      field(
        "Categoría",
        select(
          "category",
          strings([
            "Todas",
            ...cats("expense"),
            ...d.moves
              .filter((x) => x.kind === "expense")
              .map((x) => x.category),
          ]),
          b?.category,
        ),
      ) +
      euro("amount", "Límite", b?.amount),
    (v) => {
      if (
        d.budgets.some(
          (x) =>
            x.month === v.monthInput &&
            x.category === v.category &&
            x.id !== id,
        )
      )
        throw Error("Ya hay un límite para esta categoría.");
      return {
        month: v.monthInput,
        category: v.category,
        amount: cents(v.amount),
      };
    },
    true,
  );
}
function client(id) {
  editor(
    "clients",
    id,
    "Cliente",
    input("name", "Nombre", byId(d.clients, id)?.name),
    (v) => v,
    !d.projects.some((p) => p.client === id),
  );
}
function project(id) {
  if (!d.clients.length) return client("");
  const p = byId(d.projects, id);
  editor(
    "projects",
    id,
    "Obra",
    input("name", "Nombre de la obra", p?.name) +
      field("Cliente", select("client", names(d.clients), p?.client)) +
      euro("price", "Precio acordado", p?.price, 0),
    (v) => ({ ...v, price: cents(v.price) }),
    !d.moves.some((m) => m.project === id),
  );
}
async function banks() {
  const { names: list } = await api("bank/list", {});
  modal(
    "Conectar banco",
    field("Entidad española", select("name", strings(list))) +
      "<p>Continuarás en tu banco para autorizar la lectura mediante Enable Banking.</p>",
    "Continuar",
    async (v) => {
      const { url, syncToken } = await api("bank/connect", v);
      if (url.startsWith("https://")) {
        sessionStorage.setItem("bankReturn", scope + ":" + syncToken);
        location.assign(url);
      }
    },
  );
}
async function handle(action, id) {
  switch (action) {
    case "close":
      return dialog.close();
    case "menu":
      return document.body.classList.toggle("open");
    case "scope":
    case "page":
      document.body.classList.remove("open");
      if (action === "scope") {
        scope = id;
        page = 0;
      } else {
        page = Number(id);
        if (page === 4) scope = "yjv";
      }
      filter = "";
      accountFilter = "";
      window.scrollTo(0, 0);
      return load();
    case "hide":
      hidden = !hidden;
      break;
    case "theme":
      localStorage.theme = document.documentElement.classList.toggle("dark")
        ? "dark"
        : "light";
      break;
    case "next":
    case "prev":
      month = monthOffset(month, action === "next" ? 1 : -1);
      break;
    case "login":
    case "register":
      return login(action === "register");
    case "logout":
      await api("logout", {});
      return location.replace("/");
    case "reset":
      return location.reload();
    case "delete":
      return modal(
        "Eliminar cuenta",
        "<p>Se eliminarán ambos espacios, movimientos y adjuntos. Las copias caducan en siete días. Revoca los permisos también en tu banco.</p>" +
          input("password", "Confirma tu contraseña", "", "password"),
        "Eliminar definitivamente",
        async (v) => {
          await api("delete", v);
          location.replace("/");
        },
      );
    case "category":
      return category(id);
    case "client":
      return client(id);
    case "project":
      return project(id);
    case "budget":
      return budget(id);
    case "account":
    case "cash":
      return accountForm(id, action === "cash");
    case "count":
      return count();
    case "pick":
      return $("#scan").click();
    case "attach":
      return $("#attachment").click();
    case "banks":
      return banks();
    case "disconnect":
    case "sync":
      await api("bank/" + action, {});
      return load();
    case "export":
      if (!isDemo()) return downloadExport();
      return (await import("./reports.js")).download(
        new Blob([JSON.stringify(demo)]),
        "demo.json",
      );
    case "download":
      return (await import("./reports.js")).report(
        id,
        periodRows(),
        d,
        scope,
        period,
        reportDay,
      );
    case "remove":
      return;
    default:
      return movement(id, action);
  }
  render();
}
document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-act]");
  if (!button || button.disabled) return;
  const { act, id = "" } = button.dataset;
  button.disabled = true;
  try {
    await handle(act, id);
  } catch (err) {
    fail(err);
  } finally {
    button.disabled = false;
  }
});
root.oninput = (e) => {
  if (e.target.id === "query") {
    filter = e.target.value;
    $("#results").innerHTML = results();
    paint();
  }
};
root.onchange = (e) => {
  const { id, value } = e.target;
  if (id === "month" && value) month = value;
  if (id === "months") months = Number(value);
  if (id === "accountFilter") accountFilter = value;
  if (id === "period") period = value;
  if (id === "day" && value) reportDay = value;
  render();
};
document.documentElement.classList.toggle(
  "dark",
  localStorage.theme === "dark",
);
try {
  me = standalone ? { name: "", configured: false } : await api("me");
  const syncToken = new URLSearchParams(location.hash.slice(1)).get("sync");
  const syncNow =
    syncToken &&
    me.name &&
    me.configured &&
    params.get("bank") === scope &&
    sessionStorage.getItem("bankReturn") === scope + ":" + syncToken;
  if (syncToken) history.replaceState(null, "", "/");
  if (syncNow || params.get("bank") === "error")
    sessionStorage.removeItem("bankReturn");
  let syncFailed = false;
  if (syncNow) {
    try {
      await api("bank/sync", {});
    } catch {
      syncFailed = true;
    }
  }
  await load();
  if (syncFailed)
    notify("Conexión guardada. Pulsa Sincronizar para importar movimientos.");
  if (params.get("bank") === "error")
    notify("No se pudo completar la conexión.");
} catch (e) {
  root.textContent = "No se pudo cargar la aplicación. Recarga la página.";
  fail(e);
}
