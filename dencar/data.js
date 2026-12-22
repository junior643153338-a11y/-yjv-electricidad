import { demo } from "./mode.js";
import { roles, apply, visible, empty, today } from "./operations.js";
const key = "dencar.sample.1";
function sample() {
  const db = empty();
  const owner = {
    id: "demo",
    name: "Propietario",
    role: roles[0],
    active: true,
  };
  db.accounts.push(owner);
  apply(db, owner, "client", {
    name: "Empresa de prueba",
    ruc: "DEMO",
    rate: 18000,
    billing: "Por entrega",
  });
  const client = db.clients[0].id;
  apply(db, owner, "account", {
    name: "Cliente demo",
    login: "empresa",
    client,
    role: roles[1],
  });
  apply(db, owner, "account", {
    name: "Repartidor demo",
    login: "mensajero",
    role: roles[2],
  });
  for (const item of ["Recibo", "Factura", "Sobre"]) {
    apply(db, owner, "job", {
      client,
      recipient: "Oficina de prueba",
      phone: "Demo",
      item,
      address: "Asunción · Ejemplo",
      due: today(),
      amount: item === "Sobre" ? 0 : 125000,
      priority: "Normal",
    });
    const id = db.jobs[0].id;
    apply(db, owner, "assign", { id, driver: db.accounts[2].id });
    if (item === "Recibo") {
      apply(db, owner, "status", { id, state: "Entregado" });
      apply(db, owner, "collect", { id });
    }
  }
  return db;
}
export async function call(action, data = {}, version) {
  if (!demo) {
    const res = await fetch("./api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Dencar": "1" },
      body: JSON.stringify({ action, data, version }),
    });
    const result = await res.json();
    if (!res.ok) throw Error(result.error);
    return result;
  }
  const run = () => {
    const db = JSON.parse(localStorage.getItem(key)) || sample();
    if (action === "login") sessionStorage.dc = data.id;
    if (action === "logout") sessionStorage.removeItem("dc");
    const user = db.accounts.find(
      (a) => a.id === sessionStorage.dc && a.active,
    );
    if (!["read", "logout", "login"].includes(action)) {
      if (action !== "lead" && db.version !== version)
        throw Error("Actualizá el panel para ver los últimos cambios.");
      apply(db, user, action, data);
      db.version++;
    }
    localStorage.setItem(key, JSON.stringify(db));
    return user
      ? { user, db: visible(db, user) }
      : { accounts: db.accounts.filter((a) => a.active) };
  };
  return navigator.locks ? navigator.locks.request(key, run) : run();
}
