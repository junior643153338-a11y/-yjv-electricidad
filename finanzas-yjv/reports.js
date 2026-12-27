import { summary, money } from "./logic.mjs";
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function report(format, rows, d, scope, period, date) {
  const t = summary(rows);
  const title =
    "Nexo · " +
    scope +
    " · " +
    { month: "Mes", week: "Semana", year: "Año" }[period] +
    " de " +
    date;
  const name = "Nexo-" + scope + "-" + date;
  const account = (id) => d.accounts.find((a) => a.id === id)?.name || "";
  const lines = [
    [
      "Fecha",
      "Concepto",
      "Tipo",
      "Categoría",
      "Cuenta",
      "Destino",
      "Obra",
      "EUR",
    ],
    ...rows.map((m) => [
      m.date,
      m.name,
      {
        income: "Ingreso",
        expense: "Gasto",
        adjust: "Ajuste",
        transfer: "Transferencia",
      }[m.kind],
      m.category,
      account(m.account),
      account(m.to),
      d.projects.find((p) => p.id === m.project)?.name || "",
      (m.amount / 100) *
        (m.kind === "expense" || (m.kind === "adjust" && m.negative) ? -1 : 1),
    ]),
    [],
    ["Ingresos", t.income / 100],
    ["Gastos", t.expense / 100],
    ["Balance", t.net / 100],
  ];
  if (format === "CSV") {
    const cell = (x) =>
      typeof x === "number"
        ? x.toFixed(2).replace(".", ",")
        : '"' + x.replace(/^\s*[=+@-]/, "'$&").replaceAll('"', '""') + '"';
    return download(
      new Blob(
        ["\uFEFF" + lines.map((row) => row.map(cell).join(";")).join("\r\n")],
        { type: "text/csv" },
      ),
      name + ".csv",
    );
  }
  if (format === "Excel") {
    const { default: write } = await import("write-excel-file/browser");
    return write(
      lines.map((row) =>
        row.map((value) => ({
          value,
          type: typeof value === "number" ? Number : String,
        })),
      ),
      { columns: lines[0].map(() => ({ width: 24 })), worker: false },
    ).toFile(name + ".xlsx");
  }
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  pdf.setFontSize(17);
  pdf.text(title, 15, 20);
  pdf.setFontSize(11);
  pdf.text(
    "Ingresos " +
      money(t.income) +
      "     Gastos " +
      money(t.expense) +
      "     Balance " +
      money(t.net),
    15,
    32,
  );
  let y = 48;
  for (const row of lines.slice(1, rows.length + 1)) {
    const text = pdf.splitTextToSize(
      row.slice(0, 7).filter(Boolean).join(" · "),
      143,
    );
    if (y + text.length * 5 > 280) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(text, 15, y);
    pdf.text(money(Math.round(row[7] * 100)), 195, y, { align: "right" });
    y += text.length * 5 + 5;
  }
  pdf.save(name + ".pdf");
}
