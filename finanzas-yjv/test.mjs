import test from "node:test";
import assert from "node:assert/strict";
import {
  balances,
  summary,
  cents,
  projectTotals,
  monthOffset,
  classify,
} from "./logic.mjs";
function ledger() {
  return {
    accounts: [
      { id: "bank", type: "bank", opening: 200000 },
      { id: "cash", type: "cash", opening: 30000 },
      { id: "visa", type: "debit", bank: "bank", opening: 0 },
      { id: "credit", type: "credit", opening: 0 },
    ],
    moves: [
      { kind: "expense", account: "visa", amount: 5000 },
      { kind: "expense", account: "cash", amount: 2000 },
    ],
  };
}
test("Banco 1950 €, efectivo 280 €, disponible 2230 €", () => {
  const d = ledger();
  assert.deepEqual(balances(d), {
    bank: 195000,
    cash: 28000,
    visa: 0,
    credit: 0,
    total: 223000,
  });
  assert.equal(summary(d.moves).expense, 7000);
});
test("Retirar, depositar y registrar el arqueo", () => {
  const d = ledger();
  d.moves.push({
    account: "bank",
    to: "cash",
    kind: "transfer",
    amount: 10000,
  });
  assert.equal(balances(d).cash, 38000);
  d.moves.push({ account: "cash", to: "bank", kind: "transfer", amount: 5000 });
  assert.equal(balances(d).total, 223000);
  d.moves.push({
    account: "cash",
    kind: "adjust",
    amount: 155,
    negative: true,
  });
  assert.equal(balances(d).cash, 32845);
  assert.equal(summary(d.moves).expense, 7000);
});
test("La liquidación cancela deuda sin repetir gastos", () => {
  const d = ledger();
  d.moves.push({ account: "credit", kind: "expense", amount: 7500 });
  assert.equal(balances(d).credit, -7500);
  d.moves.push({
    account: "bank",
    to: "credit",
    kind: "transfer",
    amount: 7500,
  });
  assert.equal(balances(d).total, 215500);
  assert.equal(balances(d).credit, 0);
  assert.equal(summary(d.moves).expense, 14500);
});
test("Anticipo, beneficio y cobro pendiente por obra", () => {
  const d = ledger();
  d.moves.push(
    { project: "p", kind: "income", amount: 30000, advance: true },
    { project: "p", kind: "expense", category: "Materiales", amount: 14000 },
  );
  const t = projectTotals(d, { id: "p", price: 80000 });
  assert.equal(t.advance, 30000);
  assert.equal(t.net, 16000);
  assert.equal(t.pending, 50000);
});
test("Céntimos, cambio de año y comercio", () => {
  assert.equal(cents("27,89"), 2789);
  assert.equal(monthOffset("2026-01", -1), "2025-12");
  assert.equal(classify("Mercadona Madrid"), "Alimentación");
});
