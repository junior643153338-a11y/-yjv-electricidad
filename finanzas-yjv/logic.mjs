export const money = (n) =>
  new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    useGrouping: "always",
  }).format(n / 100);
export const cents = (n) =>
  Math.round(Number(String(n).replace(",", ".")) * 100);
export const today = () => new Date().toLocaleDateString("sv-SE");
export const monthOffset = (month, offset) =>
  new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + offset, 1))
    .toISOString()
    .slice(0, 7);
export function balances(d) {
  const values = Object.fromEntries(d.accounts.map((a) => [a.id, a.opening]));
  const resolve = (id) => d.accounts.find((a) => a.id === id)?.bank || id;
  for (const m of d.moves) {
    const positive =
      m.kind === "income" || (m.kind === "adjust" && !m.negative);
    values[resolve(m.account)] += positive ? m.amount : -m.amount;
    if (m.kind === "transfer") values[resolve(m.to)] += m.amount;
  }
  return {
    ...values,
    total: d.accounts
      .filter((a) => a.type !== "debit")
      .reduce((sum, a) => sum + values[a.id], 0),
  };
}
export function summary(rows) {
  let income = 0,
    expense = 0;
  const grouped = new Map();
  for (const m of rows) {
    if (m.kind === "income") income += m.amount;
    if (m.kind === "expense") {
      expense += m.amount;
      grouped.set(m.category, (grouped.get(m.category) || 0) + m.amount);
    }
  }
  return {
    income,
    expense,
    net: income - expense,
    groups: [...grouped].sort((a, b) => b[1] - a[1]),
  };
}
export function projectTotals(d, p) {
  const rows = d.moves.filter((m) => m.project === p.id);
  const total = summary(rows);
  return {
    ...total,
    pending: p.price - total.income,
    advance: summary(rows.filter((m) => m.advance)).income,
  };
}
export function classify(name) {
  return (
    Object.entries({
      Alimentación: /mercadona|lidl|aldi|carrefour|supermerc/i,
      Transporte: /renfe|uber|metro|repsol|cepsa/i,
      Vivienda: /hipoteca|alquiler|iberdrola/i,
      Ocio: /netflix|spotify|cine/i,
      Materiales: /leroy|obramat|bricomart/i,
      Restauración: /restaurante|café|bar /i,
    }).find(([, re]) => re.test(name))?.[0] || "Otros"
  );
}
export function sample(business) {
  const d = {
    accounts: [
      { id: "b", type: "bank", name: "BBVA", opening: 320000 },
      { id: "s", type: "bank", name: "Santander", opening: 192000 },
      { id: "c", type: "cash", name: "Efectivo", opening: 34800 },
      { id: "t", type: "debit", bank: "b", name: "Visa BBVA", opening: 0 },
    ],
    categories: [],
    moves: [],
    projects: [],
    clients: [],
    budgets: [],
  };
  const month = today().slice(0, 7);
  const day = (i) =>
    month +
    "-" +
    String(Math.max(1, Number(today().slice(-2)) - i)).padStart(2, "0");
  const add = (name, kind, amount, category, account, date, extras = {}) =>
    d.moves.push({
      id: crypto.randomUUID(),
      name,
      kind,
      amount,
      category,
      account,
      date,
      ...extras,
    });
  if (business) {
    d.clients.push({ id: "cl", name: "Lucía Martín" });
    d.projects.push({
      id: "p",
      name: "Climatización · Retiro",
      client: "cl",
      price: 480000,
    });
    add("Anticipo · Retiro", "income", 200000, "Climatización", "b", day(3), {
      project: "p",
      advance: true,
    });
    add("Obramat", "expense", 62700, "Materiales", "t", day(1), {
      project: "p",
    });
    return d;
  }
  for (const [i, [inc, out]] of [
    [2450, 1320],
    [3180, 1960],
    [2790, 1450],
    [3860, 2420],
    [3210, 1680],
  ].entries()) {
    const date = monthOffset(month, i - 5) + "-03";
    add("Nómina", "income", inc * 100, "Nómina", "b", date);
    add("Vivienda", "expense", 90000, "Vivienda", "b", date);
    add(
      "Supermercado",
      "expense",
      (out - 900) * 100,
      "Alimentación",
      "t",
      date,
    );
  }
  add("Alquiler", "expense", 82000, "Vivienda", "s", day(9));
  add("Carrefour", "expense", 31000, "Alimentación", "t", day(7));
  add("Restaurante", "expense", 16000, "Ocio", "c", day(6));
  add("Seguro de coche", "expense", 19900, "Transporte", "b", day(5));
  add("Farmacia", "expense", 5250, "Otros", "c", day(4));
  add("Trabajo extra", "income", 88000, "Otros ingresos", "s", day(3));
  add("Netflix", "expense", 1599, "Ocio", "t", day(2));
  add("Repsol", "expense", 6000, "Transporte", "t", day(1));
  add("Nómina", "income", 340000, "Nómina", "b", day(1));
  add("Mercadona", "expense", 8645, "Alimentación", "t", day(0));
  d.budgets.push({ id: "lim", month, category: "Alimentación", amount: 50000 });
  return d;
}
