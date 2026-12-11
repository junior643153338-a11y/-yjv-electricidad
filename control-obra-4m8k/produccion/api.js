import { createClient } from '@supabase/supabase-js';

export const bucket = 'obracontrol-private';
export const fileTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf'
};

export function connect(url, key) {
  if (!url || !key) return null;
  const address = new URL(url);
  if (address.protocol !== 'https:' &&
    !(address.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(address.hostname))) {
    throw new Error('La conexión de producción requiere HTTPS.');
  }
  if (!key.startsWith('sb_publishable_')) {
    throw new Error('Configura una clave publicable de Supabase, no una clave de servidor.');
  }
  return createClient(address.origin, key, {
    auth: { storage: window.sessionStorage, detectSessionInUrl: false }
  });
}

export function result({ data, error }) {
  if (error) throw error;
  return data;
}

export async function records(client, table, keys, site) {
  const pageSize = 500;
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    let query = client.from(table).select('*').range(from, from + pageSize - 1);
    for (const key of keys) query = query.order(key);
    if (site) query = query.eq('site_id', site);
    const page = result(await query);
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function upload(client, site, kind, user, files, paths = []) {
  const selected = Array.from(files || []);
  if (selected.length > 8) throw new Error('Máximo de ocho archivos por registro.');
  for (const file of selected) {
    if (!Object.hasOwn(fileTypes, file.type) || (kind === 'material' && file.type === 'application/pdf')) {
      throw new Error('Formato no admitido. Usa JPG, PNG o WebP; para documentos también PDF.');
    }
    if (file.size > 10 * 1024 * 1024 || file.size === 0) throw new Error('Cada archivo debe ocupar entre 1 byte y 10 MB.');
  }
  for (let i = paths.length; i < selected.length; i++) {
    const file = selected[i];
    const path = `${site}/${kind}/${user}/${crypto.randomUUID()}.${fileTypes[file.type]}`;
    result(await client.storage.from(bucket).upload(path, file, {
      upsert: false, contentType: file.type, cacheControl: '0'
    }));
    paths.push(path);
  }
  return paths;
}

export function userError(error) {
  if (error.code === '23505') return 'Ese registro ya existe. Actualiza antes de volver a intentarlo.';
  if (error.code === '42501') return 'No tienes permiso para realizar esta operación.';
  if (error.code === 'P0001') return error.message;
  if (error.code?.startsWith('22') || error.code?.startsWith('23')) return 'Revisa las cantidades y los campos obligatorios.';
  if (error instanceof Error && !error.code && !(error instanceof TypeError)) return error.message;
  return 'No se pudo completar la operación. Comprueba la conexión y vuelve a intentarlo.';
}
