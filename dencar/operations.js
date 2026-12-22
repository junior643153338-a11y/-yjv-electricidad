export const services = [
  "Mensajería empresarial",
  "Entrega de facturas y recibos",
  "Distribución de documentos",
  "Gestión de cobranzas",
  "Repartos programados",
  "Servicios personalizados para empresas",
];
export const states = [
  "Pendiente",
  "Asignado",
  "En ruta",
  "Entregado",
  "Destinatario ausente",
  "Reprogramado",
  "Fallido",
];
export const billing = ["Por entrega", "Por ruta", "Cuota mensual"];
export const priorities = ["Normal", "Alta", "Urgente"];
export const roles = ["Propietario", "Cliente", "Repartidor"];
export function today() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Asuncion",
  }).format(new Date());
  return parts;
}
export function empty() {
  return {
    clients: [],
    jobs: [],
    accounts: [],
    ledger: [],
    leads: [],
    version: 0,
  };
}
export function check(ok, message = "Datos no válidos") {
  if (!ok) throw Error(message);
}
function note(value, required = false) {
  const v = String(value ?? "").trim();
  check(
    v.length <= 600 && (!required || v.length),
    "Revisá los campos obligatorios y su extensión.",
  );
  return v;
}
function fields(data, required, optional = []) {
  return Object.fromEntries(
    [...required, ...optional].map((k) => [
      k,
      note(data[k], required.includes(k)),
    ]),
  );
}
export function amount(value) {
  const n = Number(value);
  check(
    Number.isSafeInteger(n) && n >= 0 && n <= 1e12,
    "Usá guaraníes enteros y positivos.",
  );
  return n;
}
function day(s) {
  check(
    /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
    "Fecha incorrecta",
  );
  return s;
}
function option(v, list) {
  check(list.includes(v), "Selección incorrecta");
  return v;
}
export function visible(db, user) {
  if (user.role === roles[0]) return db;
  const customer = user.role === roles[1];
  const jobs = db.jobs.filter((j) =>
    customer ? j.client === user.client : j.driver === user.id,
  );
  const clients = db.clients
    .filter((c) =>
      customer ? c.id === user.client : jobs.some((j) => j.client === c.id),
    )
    .map((c) => ({ id: c.id, name: c.name, active: c.active }));
  return { ...empty(), version: db.version, jobs, clients };
}
export function apply(db, user, action, data) {
  const now = today();
  const admin = user?.role === roles[0];
  const id = crypto.randomUUID();
  if (action === "lead") {
    const info = fields(data, ["name", "contact", "details"], ["frequency"]);
    const type = option(data.type, ["Presupuesto", "Servicio recurrente"]);
    if (type === "Servicio recurrente")
      check(info.frequency, "Indicá la frecuencia");
    db.leads.unshift({
      ...info,
      type,
      service: option(data.service, services),
      id,
      date: now,
      done: false,
    });
    return;
  }
  check(user, "Iniciá sesión");
  const client = db.clients.find((c) => c.id === data.client);
  if (action === "job") {
    check(
      client?.active &&
        (admin || (user.role === roles[1] && user.client === client.id)),
      "Empresa no disponible",
    );
    const job = fields(
      data,
      ["recipient", "address", "phone", "item"],
      ["ref", "notes", "gps", "route"],
    );
    if (job.gps) {
      const pair = job.gps.split(",");
      check(
        pair.length === 2 &&
          pair.every(
            (v, i) => v.trim() && Math.abs(Number(v)) <= (i ? 180 : 90),
          ),
        "GPS inválido. Usá latitud, longitud.",
      );
    }
    if (client.billing === billing[1])
      check(job.route, "Este cliente requiere una ruta identificada.");
    const code = "DC-" + id.replaceAll("-", "").slice(0, 12).toUpperCase();
    check(!db.jobs.some((j) => j.code === code), "Reintentá generar el código");
    db.jobs.unshift({
      ...job,
      id,
      code,
      client: client.id,
      priority: option(data.priority, priorities),
      due: day(data.due),
      amount: amount(data.amount),
      state: states[0],
      created: now,
      events: [{ date: now, label: "Pendiente", by: user.name }],
    });
    return;
  }
  const job = db.jobs.find((j) => j.id === data.id);
  if (["status", "collect", "assign", "settle"].includes(action)) {
    check(
      job && (admin || (user.role === roles[2] && job.driver === user.id)),
      "Entrega no disponible",
    );
    const event = (label) =>
      job.events.push({ date: now, label, by: user.name });
    if (action === "collect") {
      check(job.delivered && job.amount && !job.paid, "Cobro no disponible");
      job.paid = now;
      event("Cobrado");
      return;
    }
    if (action === "settle") {
      check(admin && job.paid && !job.settled, "Liquidación no disponible");
      job.settled = now;
      event("Liquidado");
      return;
    }
    check(!job.delivered, "Entrega finalizada");
    if (action === "assign") {
      check(
        admin &&
          db.accounts.some(
            (a) => a.id === data.driver && a.role === roles[2] && a.active,
          ),
        "Repartidor no disponible",
      );
      job.driver = data.driver;
      job.state = states[1];
      event("Asignado a " + db.accounts.find((a) => a.id === job.driver).name);
      return;
    }
    job.state = option(data.state, states.slice(2));
    if (job.state === states[5]) {
      job.due = day(data.due);
      check(job.due >= now, "Elegí una fecha actual o futura");
    }
    if (job.state === states[3]) {
      job.delivered = now;
      const c = db.clients.find((c) => c.id === job.client);
      if (c.billing !== billing[2]) {
        const route = c.billing === billing[1];
        if (route) check(job.route, "Indicá la ruta al crear la entrega.");
        const key = route
          ? [c.id, now, job.route.trim().toLowerCase()].join(":")
          : job.id;
        if (!db.ledger.some((l) => l.key === key))
          db.ledger.unshift({
            id,
            key,
            client: c.id,
            date: now,
            value: c.rate,
            detail: route ? "Ruta " + job.route : job.code,
            kind: "Ingreso",
          });
      }
    }
    event(
      job.state +
        (job.state === states[5] ? " · " + job.due : "") +
        " " +
        note(data.reason),
    );
    return;
  }
  check(admin, "Acceso restringido");
  switch (action) {
    case "client": {
      const info = fields(
        data,
        ["name", "ruc"],
        ["legal", "address", "phone", "email", "contact", "terms"],
      );
      check(
        !db.clients.some((c) => c.ruc === info.ruc && c.id !== data.client),
        "Ya existe este RUC",
      );
      const plan = option(data.billing, billing);
      if (data.client) check(client, "Cliente inexistente");
      if (plan === billing[1])
        check(
          !db.jobs.some(
            (j) => j.client === client?.id && !j.delivered && !j.route,
          ),
          "Hay entregas sin ruta pendientes.",
        );
      const record = {
        ...info,
        rate: amount(data.rate),
        billing: plan,
        active: data.active !== false,
      };
      if (client) Object.assign(client, record);
      else db.clients.unshift({ ...record, id });
      break;
    }
    case "entry": {
      const kind = option(data.kind, ["Gasto", "Cuota mensual"]);
      const date = day(data.date);
      if (kind === "Gasto") {
        check(amount(data.value) > 0);
        db.ledger.unshift({
          id,
          kind,
          date,
          value: amount(data.value),
          detail: note(data.detail, true),
        });
      } else {
        check(
          client?.billing === billing[2],
          "Seleccioná un cliente con cuota mensual",
        );
        const key = client.id + ":" + date.slice(0, 7);
        check(!db.ledger.some((l) => l.key === key), "Cuota ya registrada");
        db.ledger.unshift({
          id,
          key,
          kind: "Ingreso",
          client: client.id,
          date,
          detail: "Cuota mensual · " + client.name,
          value: client.rate,
        });
      }
      break;
    }
    case "account": {
      const role = option(data.role, roles.slice(1));
      const name = note(data.name, true);
      const login = note(data.login, true).toLowerCase();
      check(
        /^[a-z0-9._@-]{3,80}$/.test(login) &&
          !db.accounts.some((a) => a.login === login),
        "Usuario inválido o repetido",
      );
      if (role === roles[1]) check(client?.active, "Seleccioná la empresa");
      db.accounts.push({
        id,
        name,
        login,
        role,
        active: true,
        client: role === roles[1] ? client.id : null,
      });
      break;
    }
    case "toggle": {
      const account = db.accounts.find(
        (a) => a.id === data.id && a.role !== roles[0],
      );
      check(account);
      account.active = !account.active;
      break;
    }
    case "review": {
      const lead = db.leads.find((a) => a.id === data.id);
      check(lead);
      lead.done = !lead.done;
      break;
    }
    default:
      throw Error("Acción desconocida");
  }
}
export function metrics(db, date, period) {
  const base = new Date(date + "T00:00:00Z");
  if (period === "Semana")
    base.setUTCDate(base.getUTCDate() - ((base.getUTCDay() + 6) % 7));
  const start = base.toISOString().slice(0, 10);
  const inRange = (d) =>
    !!d &&
    (period === "Mes"
      ? d.slice(0, 7) === date.slice(0, 7)
      : period === "Día"
        ? d === date
        : d >= start && Date.parse(d) < +base + 604800000);
  const scheduled = db.jobs.filter((j) => inRange(j.due));
  const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0);
  const ledger = db.ledger.filter((l) => inRange(l.date));
  const balance = (kind) =>
    sum(
      ledger.filter((l) => l.kind === kind),
      "value",
    );
  const income = balance("Ingreso"),
    cost = balance("Gasto");
  const failed = (j) => [states[4], states[6]].includes(j.state);
  return {
    ledger,
    counts: {
      "Clientes activos": db.clients.filter((c) => c.active).length,
      Programadas: scheduled.length,
      Pendientes: scheduled.filter((j) => !j.delivered && !failed(j)).length,
      Realizadas: db.jobs.filter((j) => inRange(j.delivered)).length,
      "Fallidas o ausentes": scheduled.filter(failed).length,
    },
    money: {
      "Por cobrar": sum(
        scheduled.filter((j) => !j.paid),
        "amount",
      ),
      Recaudado: sum(
        db.jobs.filter((j) => inRange(j.paid)),
        "amount",
      ),
      "Por liquidar": sum(
        db.jobs.filter((j) => inRange(j.paid) && !j.settled),
        "amount",
      ),
      "Ingresos por servicios": income,
      "Gastos operativos": cost,
      "Beneficio estimado": income - cost,
    },
  };
}
