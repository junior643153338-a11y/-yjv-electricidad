import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { bucket, records, result, upload } from '../api.js';

const url = process.env.API_URL;
assert.ok(url && ['127.0.0.1', 'localhost'].includes(new URL(url).hostname),
  'Usa únicamente el Supabase local desechable.');
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const admin = createClient(url, process.env.SERVICE_ROLE_KEY, { auth });
const asUser = () => createClient(url, process.env.PUBLISHABLE_KEY || process.env.ANON_KEY, { auth });
const run = (actor, method, args) => actor.client.rpc(method, args);
const visible = (actor, resource, site) => records(actor.client, `oc_${resource}`, ['id'], site);
const suffix = randomUUID();
const png = new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/6X8mQAAAABJRU5ErkJggg==', 'base64')],
  'material-ficticio.png', { type: 'image/png' });

async function account(role, password = randomUUID()) {
  const client = asUser();
  const email = `${role}-${suffix}@example.com`;
  const { user } = result(await admin.auth.admin.createUser({ email, password, email_confirm: true }));
  if (role !== 'sinperfil') result(await admin.from('oc_profiles').insert({ id: user.id, name: role, role }));
  result(await client.auth.signInWithPassword({ email, password }));
  return { client, id: user.id };
}

test('piloto independiente: cuentas, aislamiento, compras, recepciones, evidencias y auditoría', async () => {
  const [worker, buyer, boss, unassigned] = await Promise.all([
    account('trabajador'), account('compras'), account('jefe'), account('sinperfil')
  ]);
  const anon = { client: asUser() };
  const site = result(await run(boss, 'oc_create_site', { p_name: 'Obra piloto ficticia' }));
  const other = result(await run(boss, 'oc_create_site', { p_name: 'Obra no asignada' }));
  assert.ok((await anon.client.auth.signUp({ email: `public-${suffix}@example.com`, password: randomUUID() })).error);
  for (const actor of [worker, buyer]) {
    result(await run(boss, 'oc_set_site_member', { p_site: site, p_user: actor.id, p_access: true }));
  }
  assert.ok((await run(worker, 'oc_set_site_member', { p_site: other, p_user: worker.id, p_access: true })).error);
  assert.deepEqual((await visible(worker, 'sites')).map((row) => row.id), [site]);
  assert.deepEqual(await visible(unassigned, 'sites'), []);
  assert.equal((await visible(boss, 'sites')).length >= 2, true);
  assert.ok((await anon.client.from('oc_sites').select()).error);
  assert.ok((await run(worker, 'oc_create_site', { p_name: 'No permitido' })).error);
  assert.ok((await worker.client.from('oc_profiles').update({ role: 'jefe' }).eq('id', worker.id)).error);
  assert.ok((await buyer.client.storage.from(bucket).upload(`${other}/documento/${buyer.id}/${randomUUID()}.png`, png)).error);
  assert.ok((await worker.client.storage.from(bucket).upload(`${site}/documento/${worker.id}/${randomUUID()}.png`, png)).error);

  const files = await upload(worker.client, site, 'material', worker.id, [png]);
  const request = randomUUID();
  const order = { p_id: request, p_site: site, p_material: 'Tubería de cobre', p_trade: 'Fontanería',
    p_unit: 'm', p_quantity: '10', p_urgent: true, p_notes: 'Datos ficticios', p_files: files };
  assert.ok((await run(worker, 'oc_request_material', { ...order, p_site: other })).error);
  assert.ok((await run(buyer, 'oc_request_material', order)).error);
  result(await run(worker, 'oc_request_material', order));
  assert.equal((await visible(buyer, 'requests', site))[0].id, request);
  assert.equal((await visible(boss, 'requests', other)).length, 0);
  const start = { p_site: site, p_request: request, p_started: true };
  assert.ok((await run(worker, 'oc_set_purchase_started', start)).error);
  result(await run(buyer, 'oc_set_purchase_started', start));
  assert.equal((await visible(buyer, 'requests', site))[0].started, true);
  const supplier = `Suministros ficticios ${suffix}`;
  const doc = { p_site: site, p_kind: 'albaran', p_supplier: supplier, p_number: 'ALB-1',
    p_date: '2026-12-11', p_expected_gross: null, p_delivery: null,
    p_lines: [{ material: 'tuberia  de cobre', trade: 'Fontanería', unit: 'm', quantity: '6' }],
    p_files: await upload(buyer.client, site, 'documento', buyer.id, [png]) };
  assert.ok((await buyer.client.storage.from(bucket).download(doc.p_files[0])).error,
    'Un archivo sin registrar no se puede descargar.');
  assert.ok((await run(worker, 'oc_save_document', doc)).error);
  assert.ok((await run(buyer, 'oc_save_document', { ...doc, p_files: files })).error);
  assert.equal((await visible(buyer, 'deliveries', site)).length, 0, 'La operación fallida no deja una entrega.');
  result(await run(buyer, 'oc_save_document', doc));
  assert.equal((await visible(buyer, 'requests', site))[0].bought, 6);

  const delivery = (await visible(worker, 'deliveries', site))[0];
  const line = (await visible(worker, 'delivery_lines', site))[0];
  const invoice = {
    ...doc, p_kind: 'factura', p_number: 'FAC-1', p_delivery: delivery.id,
    p_expected_gross: '72.60', p_lines: [{ ...doc.p_lines[0], unit_price: '10', vat: '21' }],
    p_files: await upload(buyer.client, site, 'documento', buyer.id, [png])
  };
  assert.ok((await run(buyer, 'oc_save_document', { ...invoice, p_expected_gross: '80' })).error);
  const invoiceId = result(await run(buyer, 'oc_save_document', invoice));
  assert.ok((await run(buyer, 'oc_save_document', { ...invoice, p_delivery: null })).error);
  assert.equal((await visible(buyer, 'requests', site))[0].bought, 6, 'Vincular no cruza el pedido dos veces.');
  assert.equal((await visible(worker, 'deliveries', site)).length, 1);
  assert.deepEqual(await visible(worker, 'documents', site), []);
  assert.deepEqual(result(await worker.client.from('oc_cost_lines').select()), []);
  assert.equal((await visible(boss, 'documents', site)).find((item) => item.id === invoiceId).gross, 72.6);

  const photo = await upload(worker.client, site, 'material', worker.id, [png]);
  const reception = {
    p_site: site, p_id: randomUUID(), p_delivery: delivery.id, p_notes: 'Recepción parcial ficticia',
    p_lines: [{ line_id: line.id, quantity: 4 }], p_files: photo
  };
  assert.ok((await run(buyer, 'oc_receive', reception)).error);
  result(await run(worker, 'oc_receive', reception));
  assert.equal((await visible(buyer, 'delivery_lines', site))[0].received, 4);
  const final = { ...reception, p_lines: [{ line_id: line.id, quantity: 2 }], p_files: [] };
  const simultaneous = await Promise.all([run(worker, 'oc_receive', { ...final, p_id: randomUUID() }),
    run(worker, 'oc_receive', { ...final, p_id: randomUUID() })]);
  assert.equal(simultaneous.filter((item) => !item.error).length, 1);
  assert.equal((await visible(buyer, 'delivery_lines', site))[0].received, 6);
  assert.ok((await worker.client.storage.from(bucket).download(invoice.p_files[0])).error);
  assert.ok((await unassigned.client.storage.from(bucket).download(photo[0])).error);
  assert.equal(result(await boss.client.storage.from(bucket).download(invoice.p_files[0])).size, png.size);
  assert.equal(result(await boss.client.storage.from(bucket).download(photo[0])).size, png.size);
  const events = await visible(boss, 'audit', site);
  assert.ok(events.some((row) => row.actor_id === worker.id && row.action === 'Material recibido'));
  assert.deepEqual(await visible(worker, 'audit', site), []);
  result(await run(boss, 'oc_set_site_member', { p_site: site, p_user: worker.id, p_access: false }));
  assert.deepEqual(await visible(worker, 'sites'), []);
  assert.ok((await worker.client.storage.from(bucket).download(photo[0])).error);

  const selected = randomUUID();
  const priority = randomUUID();
  const otherUnit = randomUUID();
  for (const [id, unit] of [[selected, 'm²'], [priority, 'm²'], [otherUnit, 'm']]) {
    result(await run(boss, 'oc_request_material', {
      ...order, p_id: id, p_material: 'Malla', p_unit: unit, p_quantity: 1,
      p_urgent: id === priority, p_files: []
    }));
  }
  const newDocumentFiles = () => upload(buyer.client, site, 'documento', buyer.id, [png]);
  const squareMetres = { ...doc.p_lines[0], material: 'Malla', unit: 'm2', quantity: 1 };
  const paint = { ...squareMetres, material: 'Pintura', unit: 'l' };
  const invoiceFirst = {
    ...invoice, p_number: 'FAC-2', p_delivery: null, p_request: selected, p_expected_gross: '0.20',
    p_lines: [
      { ...squareMetres, unit_price: '0.03', vat: '21' },
      { ...paint, unit_price: '0.03', vat: '21' },
      { ...paint, unit_price: '0.06', vat: '10' },
      { ...paint, unit_price: '0.06', vat: '10' }
    ],
    p_files: await newDocumentFiles()
  };
  assert.ok((await run(buyer, 'oc_save_document', { ...invoiceFirst, p_expected_gross: '0.21' })).error);
  const secondInvoiceId = result(await run(buyer, 'oc_save_document', invoiceFirst));
  const secondInvoice = (await visible(buyer, 'documents', site)).find((row) => row.id === secondInvoiceId);
  assert.equal(secondInvoice.gross, 0.20);
  const costs = result(await buyer.client.from('oc_cost_lines').select('gross').eq('document_id', secondInvoiceId));
  assert.equal(costs.reduce((sum, row) => sum + Math.round(row.gross * 100), 0), 20);

  result(await run(buyer, 'oc_save_document', {
    ...doc, p_number: 'ALB-2', p_delivery: secondInvoice.delivery_id,
    p_lines: [{ ...squareMetres, unit: 'm²' }, paint, paint, paint], p_files: await newDocumentFiles()
  }));
  const requests = new Map((await visible(buyer, 'requests', site)).map((row) => [row.id, row.bought]));
  assert.equal(requests.get(selected), 1);
  assert.equal(requests.get(priority), 0);
  assert.equal(requests.get(otherUnit), 0);
  assert.equal((await visible(buyer, 'deliveries', site)).length, 2);
  assert.equal((await visible(buyer, 'delivery_lines', site)).length, 5);

  result(await run(boss, 'oc_save_document', {
    ...doc, p_site: other, p_files: await upload(boss.client, other, 'documento', boss.id, [png])
  }));
  assert.deepEqual(await visible(buyer, 'documents', other), []);
});
