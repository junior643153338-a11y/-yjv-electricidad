const products = [
  { name: "Ropa doblada", unit: "5 prendas", litres: 12, color: "#2584eb" },
  { name: "Calzado", unit: "1 par", litres: 9, color: "#fa4955" },
  { name: "Mantas", unit: "1 unidad", litres: 30, color: "#16bfac" },
  { name: "Regalos", unit: "1 paquete", litres: 15, color: "#ffac38" },
];
const boxLitres = (55 * 55 * 80) / 1000;
const amounts = products.map(() => 0);
function showPacking() {
  const volumes = products.map((item, i) => amounts[i] * item.litres);
  const total = volumes.reduce((a, b) => a + b, 0);
  const count = Math.ceil(total / boxLitres);
  const used = total - Math.max(0, count - 1) * boxLitres;
  const percent = (100 * used) / boxLitres;
  el("boxCount").textContent = count === 1 ? "1 caja" : count + " cajas";
  el("capacity").textContent =
    count > 1 ? "Caja " + count + " de " + count : "Capacidad utilizada";
  el("amount").style.width = percent + "%";
  el("space").textContent =
    Math.round(percent) + " % · " + (boxLitres - used) + " L libres";
  el("bookBox").textContent = count
    ? "Pedir · " + count * 130 + " €"
    : "Elegí artículos";
  el("bookBox").disabled = !count;
  el("clearBox").disabled = !count;
  let previous = total - used;
  products.forEach((item, i) => {
    const row = el("products").children[i];
    row.querySelector("output").textContent = amounts[i];
    row.querySelector("button").disabled = amounts[i] === 0;
    row.lastElementChild.disabled = amounts[i] === 99;
    const visible = Math.max(0, volumes[i] - previous);
    previous = Math.max(0, previous - volumes[i]);
    el("layers").children[i].style.height = (100 * visible) / boxLitres + "%";
  });
  el("bookBox").onclick = () => {
    const goods = products
      .map((item, i) =>
        amounts[i] ? item.name + " " + amounts[i] + " × " + item.unit : "",
      )
      .filter(Boolean)
      .join(", ");
    requestBox(null, { quantity: count, goods });
  };
}
products.forEach((item, index) => {
  const row = document.createElement("div");
  row.style.setProperty("--tint", item.color);
  row.innerHTML = `<div><strong>${item.name}</strong><small>${item.unit} · ≈ ${item.litres} L</small></div>
 <button aria-label="Quitar ${item.name}">−</button><output></output><button aria-label="Sumar ${item.name}">+</button>`;
  row.querySelectorAll("button").forEach(
    (button, i) =>
      (button.onclick = () => {
        amounts[index] += i ? 1 : -1;
        showPacking();
      }),
  );
  el("products").append(row);
  const layer = document.createElement("div");
  layer.style.backgroundColor = item.color;
  el("layers").append(layer);
});
el("clearBox").onclick = () => {
  amounts.fill(0);
  showPacking();
};
showPacking();
