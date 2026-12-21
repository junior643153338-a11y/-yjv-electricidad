// Local data boundary for the conceptual site. No customer fields leave the browser.
export const products = await fetch("products.json").then((response) =>
  response.json(),
);
export const byId = (id) => products.find((p) => p.id === Number(id));
function fold(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/yogur(?:es|t)?/g, "yoghurt")
    .replace(/mantequilla/g, "manteca")
    .replace(/(\d)\s*(ml|kg|g|l)\b/g, "$1$2")
    .replace(/quesos/g, "queso")
    .replace(/leches/g, "leche")
    .replace(/fresa/g, "frutilla")
    .replace(/mozzarella/g, "muzzarella")
    .replace(/\s+/g, " ")
    .trim();
}
const terms = new Map(
  products.map((p) => [
    p.id,
    fold([p.name, p.category, p.group, ...p.formats].join(" ")),
  ]),
);

export function search(query, category) {
  const tokens = fold(query).split(" ");
  return new Set(
    products
      .filter(
        (p) =>
          (!category || p.category === category) &&
          tokens.every((token) => terms.get(p.id).includes(token)),
      )
      .map((p) => p.id),
  );
}
export function simulateOrder(cart) {
  return cart.map(({ id, format, qty }) => ({
    productId: id,
    presentation: byId(id).formats[format],
    quantity: qty,
  }));
}
