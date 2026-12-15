export const trades = ['Albañilería', 'Electricidad', 'Fontanería', 'Climatización', 'Pladur', 'Pintura', 'Carpintería', 'Otros'];
export const units = ['uds', 'm', 'm²', 'kg', 'l', 'sacos', 'rollos', 'cajas', 'palets'];

export const roleFlags = {
  trabajador: { request: true },
  compras: { buy: true },
  mixto: { request: true, buy: true },
  jefe: { request: true, buy: true, admin: true }
};

export const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export const quantity = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
export const dateTime = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' });

export const remaining = (ordered, completed) => (Math.round(Number(ordered) * 1000) - Math.round(Number(completed) * 1000)) / 1000;
export const groupBy = (items, field) => {
  const grouped = new Map();
  for (const item of items) {
    if (!grouped.has(item[field])) grouped.set(item[field], []);
    grouped.get(item[field]).push(item);
  }
  return grouped;
};
const cents = (amount) => Math.round(Number(amount) * 100);

export function totals(items) {
  const sum = items.reduce((acc, item) => [acc[0] + cents(item.net), acc[1] + cents(item.gross)], [0, 0]);
  return { net: sum[0] / 100, gross: sum[1] / 100 };
}
