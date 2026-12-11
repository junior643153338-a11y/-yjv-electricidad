import '../styles.css';
import './style.css';
import '../core.js';
import { bucket, connect, fileTypes, records, result, upload, userError } from './api.js';
import { dateTime, groupBy, money, quantity, remaining, roleFlags, totals, trades, units } from './model.js';

const $ = (id) => document.getElementById(id);
const main = $('main');
const dialog = $('dialog');
const body = $('dialog-body');
const tabs = { pedidos: 'Pedidos', entregas: 'Recepciones', compras: 'Compras', jefe: 'Panel del jefe' };
const roles = { trabajador: 'Trabajador', compras: 'Compras', mixto: 'Compras y obra', jefe: 'Jefe' };
let client, profile, site, tab, currentData;
let generation = 0;
let busy = false;
let changingSession = false;
const previews = new Set();

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== false && value != null) node.setAttribute(key, value === true ? '' : value);
  }
  for (const item of children.flat(Infinity)) if (item != null) node.append(item);
  return node;
}

const p = (text) => h('p', {}, text);
const title = (text) => h('h2', {}, text);
const card = (...children) => h('section', { class: 'work-card' }, children);
const button = (text, click, primary = false) => h('button', {
  type: 'button', class: `btn ${primary ? 'btn-primary' : 'btn-outline'}`, onclick: click
}, text);
const label = (text, input) => h('label', {}, h('span', {}, text), input);
const input = (name, attrs = {}) => h('input', { name, ...attrs });
const text = (name, max, value = '') => input(name, { required: true, maxlength: max, value });
const number = (name, min, step, value, max) => input(name, { type: 'number', inputmode: 'decimal', min, step, required: true, value, max });
const select = (name, options) => h('select', { name }, options.map(([key, value]) => h('option', { value: key }, value)));
const optionsList = (name, list, value) => {
  const options = value && !list.includes(value) ? [...list, value] : list;
  const node = select(name, options.map((item) => [item, item]));
  node.value = value || options[0];
  return node;
};
const notes = () => label('Notas (opcional)', h('textarea', { name: 'notes', maxlength: 2000, rows: 2 }));

function status(text = '', error = false) {
  $('status').textContent = text;
  $('status').classList.toggle('status-error', error);
}

function close() {
  dialog.close();
  body.replaceChildren();
  for (const url of previews) URL.revokeObjectURL(url);
  previews.clear();
}

$('dialog-close').onclick = () => { if (!busy) close(); };
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!busy) close();
});

function open(title, ...content) {
  if (dialog.open) close();
  $('dialog-title').textContent = title;
  body.replaceChildren(...content.filter((item) => item != null));
  dialog.showModal();
}

function form(fields, caption, save, after) {
  const message = h('p', { role: 'status', class: 'form-status' });
  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, caption);
  const controls = h('fieldset', {}, fields, submit, message);
  return h('form', { onsubmit: async (event) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    busy = true;
    controls.disabled = true;
    message.textContent = 'Guardando…';
    try {
      await save(data);
      message.textContent = '';
      if (after) await after();
    } catch (error) {
      message.textContent = userError(error);
    } finally {
      controls.disabled = false;
      busy = false;
    }
  } }, controls);
}

function fileFields(document = false) {
  const photo = input('photo', { type: 'file', accept: 'image/jpeg,image/png,image/webp', capture: 'environment' });
  const files = input('files', {
    type: 'file', multiple: true,
    accept: 'image/jpeg,image/png,image/webp' + (document ? ',application/pdf' : '')
  });
  const paths = [];
  const resetPending = () => paths.splice(0);
  photo.onchange = files.onchange = resetPending;
  return {
    fields: [label('Hacer foto', photo), label(document ? 'Adjuntar fotos o PDF' : 'Adjuntar fotos', files)],
    photo, files, paths,
    selected: () => [...photo.files, ...files.files]
  };
}

function login() {
  const loginForm = form([
    label('Correo de trabajo', input('email', { type: 'email', required: true, autocomplete: 'username' })),
    label('Contraseña', input('password', { type: 'password', required: true, autocomplete: 'current-password' }))
  ], 'Entrar', async (data) => {
    changingSession = true;
    try {
      const signedIn = await client.auth.signInWithPassword({ email: data.get('email'), password: data.get('password') });
      if (signedIn.error) throw new Error('No se pudo iniciar sesión. Revisa las credenciales o consulta al administrador.');
      await loadProfile(signedIn.data.user.id);
    } finally { changingSession = false; }
  });
  main.replaceChildren(card(title('Acceso del equipo'), p('Identifícate con la cuenta que te asignó el administrador.'), loginForm));
  main.setAttribute('aria-busy', 'false');
  $('sign-out').hidden = true;
}

async function resetSession() {
  generation++;
  profile = site = tab = currentData = null;
  close();
  status();
  login();
}

async function loadProfile(user) {
  const seq = ++generation;
  main.setAttribute('aria-busy', 'true');
  main.replaceChildren(p('Cargando cuenta…'));
  $('sign-out').hidden = false;
  try {
    const account = result(await client.from('oc_profiles').select('id,name,role').eq('id', user).maybeSingle());
    if (seq !== generation) return;
    if (!account) {
      main.replaceChildren(card(title('Cuenta sin perfil'), p('Pide al administrador que asigne un perfil y una obra a tu cuenta.')));
      main.setAttribute('aria-busy', 'false');
      return;
    }
    profile = account;
    tab = account.role === 'jefe' ? 'jefe' : account.role === 'compras' ? 'compras' : 'pedidos';
    await refresh();
  } catch (error) {
    if (seq !== generation) return;
    main.replaceChildren(card(p(userError(error)), button('Reintentar', () => loadProfile(user))));
    main.setAttribute('aria-busy', 'false');
  }
}

async function refresh(silent = false) {
  if (!profile) return;
  const seq = ++generation;
  const flags = roleFlags[profile.role];
  if (!silent) main.setAttribute('aria-busy', 'true');
  try {
    const sites = await records(client, 'oc_sites', ['name', 'id']);
    if (seq !== generation) return;
    if (!sites.some((item) => item.id === site)) site = sites[0]?.id;
    const data = { sites };
    if (site) {
      const queries = [
        ['requests', 'oc_requests', ['created_at', 'id']], ['deliveries', 'oc_deliveries', ['created_at', 'id']],
        ['lines', 'oc_delivery_lines', ['id']], ['receipts', 'oc_receipts', ['created_at', 'id']],
        ['files', 'oc_files', ['path']]
      ];
      if (flags.buy) queries.push(
        ['docs', 'oc_documents', ['issued_on', 'id']], ['costs', 'oc_cost_lines', ['document_id', 'line_id']]
      );
      if (flags.admin) queries.push(['audit', 'oc_audit', ['created_at', 'id']],
        ['members', 'oc_site_members', ['user_id']]);
      await Promise.all(queries.map(async ([field, table, keys]) => {
        data[field] = await records(client, table, keys, site);
      }));
      if (flags.admin) {
        const [team, allDocs] = await Promise.all([
          records(client, 'oc_profiles', ['name', 'id']),
          tab === 'jefe' ? records(client, 'oc_documents', ['id']) : Promise.resolve(null)
        ]);
        data.team = team;
        data.allDocs = allDocs;
      }
    }
    if (seq !== generation) return;
    currentData = data;
    render(data);
  } catch (error) {
    if (seq !== generation) return;
    status(userError(error), true);
    if (!currentData) main.replaceChildren(card(p('No se pudieron cargar los datos.'), button('Reintentar', refresh)));
  } finally {
    if (seq === generation) main.setAttribute('aria-busy', 'false');
  }
}

async function saved(message) {
  close();
  status(message);
  await refresh();
}

function render(data) {
  const flags = roleFlags[profile.role];
  const visible = ['pedidos', 'entregas', ...(flags.buy ? ['compras'] : []), ...(flags.admin ? ['jefe'] : [])];
  const sites = select('site', data.sites.map((item) => [item.id, item.name]));
  sites.value = site || '';
  sites.onchange = () => {
    site = sites.value;
    currentData = null;
    main.replaceChildren(p('Cargando obra…'));
    status();
    refresh();
  };
  const nav = h('nav', { 'aria-label': 'Secciones', class: 'work-nav' }, visible.map((key) => {
    const item = button(tabs[key], () => {
      if (tab !== key) {
        tab = key;
        status();
        render(data);
        refresh();
      }
    }, tab === key);
    if (tab === key) item.setAttribute('aria-current', 'page');
    item.dataset.tab = key;
    return item;
  }));
  const focusedTab = document.activeElement?.dataset?.tab;
  const content = !site ? p('No hay obras asignadas a esta cuenta.') :
    ({ pedidos: showRequests, entregas: showDeliveries, compras: showPurchases, jefe: showBoss })[tab](data, flags);
  main.replaceChildren(
    card(h('div', { class: 'actions' }, h('strong', {}, `${profile.name} · ${roles[profile.role]}`),
      button('Cambiar contraseña', changePassword)),
    data.sites.length ? label('Obra activa', sites) : null,
    h('div', { class: 'actions' }, button('Actualizar', () => refresh()),
      flags.admin ? button('Nueva obra', createSite) : null,
      flags.admin && data.team ? button('Permisos de esta obra', () => manageMembers(data)) : null)),
    nav, content
  );
  if (focusedTab) nav.querySelector(`[data-tab="${focusedTab}"]`)?.focus();
}

function createSite() {
  open('Nueva obra', form([label('Nombre', text('name', 160))], 'Crear obra', async (data) => {
    site = result(await client.rpc('oc_create_site', { p_name: data.get('name') }));
  }, () => saved('Obra creada.')));
}

function manageMembers(data) {
  const users = data.team.filter((user) => user.role !== 'jefe');
  if (!users.length) {
    open('Permisos de la obra', p('No hay cuentas del equipo. Pide al administrador que las cree.'));
    return;
  }
  const members = new Set(data.members.map((item) => item.user_id));
  const target = site;
  const account = select('user', users.map((user) => [user.id, `${user.name} · ${roles[user.role]}`]));
  const access = input('access', { type: 'checkbox' });
  account.onchange = () => { access.checked = members.has(account.value); };
  account.onchange();
  open('Permisos de la obra', form([label('Persona', account), label('Puede acceder a esta obra', access)],
    'Guardar permiso', async (values) => {
      result(await client.rpc('oc_set_site_member', {
        p_site: target, p_user: values.get('user'), p_access: values.has('access')
      }));
    }, () => saved('Permiso actualizado.')));
}

function changePassword() {
  open('Cambiar contraseña', form([
    label('Nueva contraseña (mínimo 12 caracteres)', input('password', {
      required: true, minlength: 12, type: 'password', autocomplete: 'new-password'
    }))
  ], 'Guardar contraseña', async (data) => {
    const { error } = await client.auth.updateUser({ password: data.get('password') });
    if (error) throw new Error('No se pudo cambiar la contraseña. Vuelve a iniciar sesión y prueba con una contraseña distinta.');
  }, () => { close(); status('Contraseña actualizada.'); }));
}

function showRequests(data, flags) {
  const files = groupBy(data.files, 'request_id');
  const items = [...data.requests].reverse();
  return h('div', { class: 'view-stack' },
    card(title('Pedidos de material'), flags.request ? button('Pedir material', requestMaterial, true) : null),
    items.length ? items.map((item) => {
      const pending = remaining(item.quantity, item.bought);
      return card(title(item.material), p(`${item.trade} · ${quantity.format(item.quantity)} ${item.unit} solicitados`),
        p(pending > 0 ? `${item.started ? 'Compra en curso · ' : ''}Falta comprar: ${quantity.format(pending)} ${item.unit}` : 'Compra cubierta · comprueba las recepciones'),
        item.urgent ? h('strong', { class: 'warning' }, 'Urgente') : null, item.notes ? p(item.notes) : null,
        h('div', { class: 'actions' },
          files.has(item.id) ? button('Ver fotos', () => viewFiles('Fotos del pedido', [['Material solicitado', files.get(item.id)]])) : null,
          flags.buy && pending > 0 ? button(item.started ? 'Volver a pendiente' : 'Compra en curso', () => startPurchase(item)) : null,
          flags.buy && pending > 0 ? button('Registrar compra', () => saveDocument(data, item), true) : null));
    }) : card(p('Aún no hay pedidos.'))
  );
}

function requestMaterial() {
  const attachments = fileFields();
  const id = crypto.randomUUID();
  const target = site;
  open('Pedir material', form([
    label('Material', text('material', 250)),
    h('div', { class: 'fields' }, label('Cantidad', number('quantity', 0.001, 0.001, 1)),
      label('Unidad', optionsList('unit', units)), label('Oficio', optionsList('trade', trades))),
    label('Pedido urgente', input('urgent', { type: 'checkbox' })), notes(), attachments.fields
  ], 'Enviar pedido', async (data) => {
    const files = await upload(client, target, 'material', profile.id, attachments.selected(), attachments.paths);
    result(await client.rpc('oc_request_material', {
      p_id: id, p_site: target, p_material: data.get('material'), p_trade: data.get('trade'),
      p_unit: data.get('unit'), p_quantity: data.get('quantity'), p_urgent: data.has('urgent'),
      p_notes: data.get('notes'), p_files: files
    }));
  }, () => saved('Pedido enviado a Compras.')));
}

function startPurchase(item) {
  open(item.started ? 'Volver a pendiente' : 'Iniciar compra', p(item.material), form([],
    item.started ? 'Reabrir pedido' : 'Marcar compra en curso', async () => {
      result(await client.rpc('oc_set_purchase_started', { p_site: item.site_id, p_request: item.id, p_started: !item.started }));
    }, () => saved('Estado actualizado.')));
}

function showDeliveries(data, flags) {
  const lines = groupBy(data.lines, 'delivery_id');
  const receipts = groupBy(data.receipts, 'delivery_id');
  const files = groupBy(data.files, 'receipt_id');
  return h('div', { class: 'view-stack' }, card(title('Recepciones de material')),
    data.deliveries.length ? [...data.deliveries].reverse().map((item) => {
      const batch = lines.get(item.id) || [];
      const unreceived = batch.filter((line) => remaining(line.quantity, line.received) > 0);
      const photos = (receipts.get(item.id) || []).flatMap((receipt) => files.get(receipt.id) || []);
      return card(title(item.supplier), p(unreceived.length ? 'Pendiente de recibir' : 'Recepción completa'),
        h('ul', {}, batch.map((line) => h('li', {}, `${line.material} · ${quantity.format(line.received)} / ${quantity.format(line.quantity)} ${line.unit}`))),
        h('div', { class: 'actions' },
          flags.request && unreceived.length ? button('Confirmar recepción', () => receive(item, unreceived), true) : null,
          photos.length ? button('Ver fotos recibidas', () => viewFiles('Evidencia de recepción', [['Material recibido', photos]])) : null));
    }) : card(p('No hay entregas registradas.')));
}

function receive(delivery, lines) {
  const attachments = fileFields();
  const id = crypto.randomUUID();
  const amounts = lines.map((line) => {
    const available = remaining(line.quantity, line.received);
    return label(`${line.material} · quedan ${quantity.format(available)} ${line.unit}`,
      number(line.id, 0, 0.001, 0, available));
  });
  open('Confirmar recepción', p('Escribe solo lo que ha llegado ahora. Lo demás seguirá pendiente.'),
    form([button('Rellenar todo lo pendiente', () => {
      for (const field of amounts) field.lastElementChild.value = field.lastElementChild.max;
    }), amounts, notes(), attachments.fields], 'Guardar recepción', async (data) => {
      const quantities = lines.map((line) => ({ line_id: line.id, quantity: Number(data.get(line.id)) }))
        .filter((line) => line.quantity > 0);
      if (!quantities.length) throw new Error('Introduce al menos una cantidad recibida mayor que cero.');
      const files = await upload(client, delivery.site_id, 'material', profile.id, attachments.selected(), attachments.paths);
      result(await client.rpc('oc_receive', {
        p_site: delivery.site_id, p_delivery: delivery.id, p_id: id, p_lines: quantities, p_notes: data.get('notes'), p_files: files
      }));
    }, () => saved('Recepción guardada. Lo que falta sigue pendiente.')));
}

function showPurchases(data) {
  const pending = data.requests.filter((item) => remaining(item.quantity, item.bought) > 0);
  return h('div', { class: 'view-stack' }, card(title('Facturas y albaranes'),
    p(`${pending.length} pedidos con material pendiente de comprar.`),
    button('Registrar factura o albarán', () => saveDocument(data), true)),
  data.docs?.length ? [...data.docs].reverse().map((doc) => documentCard(doc, data)) : card(p('No hay documentos registrados.')));
}

function saveDocument(data, request, link) {
  const target = site;
  const attachments = fileFields(true);
  const kind = select('kind', [['factura', 'Factura'], ['albaran', 'Albarán']]);
  if (link?.kind === 'factura') kind.value = 'albaran';
  const supplier = text('supplier', 160, link?.supplier);
  const reference = text('reference', 100);
  const date = input('date', { type: 'date', required: true });
  const confirmed = label('Total con IVA que figura en la factura (€)', number('total', 0, 0.01));
  const list = h('div', { class: 'view-stack' });
  const recognized = h('p', { role: 'status' });
  let ocrLines = [];
  let ocrVat;
  const useScanned = button('Usar líneas sugeridas', () => {
    if (list.childElementCount !== 1 || list.querySelector('[name="material"]').value) {
      recognized.textContent = 'Ya hay líneas rellenadas. Usa el texto leído para completarlas sin perder tus cambios.';
      return;
    }
    list.replaceChildren();
    for (const line of ocrLines) addLine(line, ocrVat);
    useScanned.hidden = true;
  });
  useScanned.hidden = true;
  const ocrText = label('Texto que ha leído la cámara', h('textarea', { readonly: true, rows: 5 }));
  ocrText.hidden = true;
  const isInvoice = () => kind.value === 'factura';
  function syncPrices() {
    confirmed.hidden = !isInvoice();
    confirmed.lastElementChild.disabled = !isInvoice();
    for (const cost of list.querySelectorAll('[data-cost]')) {
      cost.hidden = !isInvoice();
      for (const field of cost.querySelectorAll('input')) field.disabled = !isInvoice();
    }
  }
  function addLine(line = {}, vat = 21) {
    if (list.childElementCount >= 100) return;
    const cost = h('div', { class: 'fields', 'data-cost': true },
      label('Precio unitario neto (€)', number('price', 0, 0.0001, line.unit_price)), label('IVA (%)', number('vat', 0, 0.01, vat, 100)));
    const row = h('div', { class: 'line-editor' },
      label('Material', text('material', 250, line.material)),
      h('div', { class: 'fields' }, label('Cantidad', number('quantity', 0.001, 0.001, line.quantity)),
        label('Unidad', optionsList('unit', units, line.unit)), label('Oficio', optionsList('trade', trades, line.trade))),
      cost);
    if (!link) row.append(button('Quitar línea', () => {
      if (list.childElementCount > 1) row.remove();
    }));
    list.append(row);
    syncPrices();
  }
  const readPhoto = button('Leer foto con OCR', async () => {
    const file = attachments.selected().find((item) => item.type.startsWith('image/'));
    if (!file) { recognized.textContent = 'Haz una foto o adjunta una imagen antes de leerla.'; return; }
    if (busy) return;
    busy = true;
    const editor = list.closest('fieldset');
    editor.disabled = true;
    recognized.textContent = 'Leyendo la foto en este dispositivo…';
    try {
      const { readInvoice } = await import('./ocr.js');
      const raw = await readInvoice(file, (message) => {
        if (message.status === 'recognizing text') recognized.textContent = `Leyendo foto: ${Math.round(message.progress * 100)} %`;
      });
      ocrText.hidden = false;
      ocrText.lastElementChild.value = raw;
      const draft = globalThis.ObraCore.parseOcrText(raw, file.name, target, trades);
      if (!supplier.value && !link) supplier.value = draft.proveedor;
      if (!reference.value) reference.value = draft.numero;
      if (!date.value && /\b(?:\d{1,2}[./-]\d{1,2}[./-]20\d{2}|20\d{2}[./-]\d{1,2}[./-]\d{1,2})\b/.test(raw)) date.value = draft.fecha;
      ocrLines = draft.lines.filter((line) => line.descripcion).slice(0, 100).map((line) => ({
        material: line.descripcion, trade: line.oficio, unit: line.unidad,
        quantity: line.cantidad, unit_price: line.precioUnitario
      }));
      ocrVat = draft.ivaRate;
      useScanned.hidden = Boolean(link) || !ocrLines.length;
      recognized.textContent = 'Revisa el texto y las líneas antes de guardar. El OCR puede equivocarse.';
    } catch {
      recognized.textContent = 'No se pudo leer la foto. Mete los datos a mano sin perder el adjunto.';
    } finally {
      editor.disabled = false;
      busy = false;
    }
  });
  if (link) {
    for (const line of data.lines.filter((item) => item.delivery_id === link.delivery_id)) addLine(line);
  } else addLine(request ? { ...request, quantity: remaining(request.quantity, request.bought) } : {});
  kind.onchange = syncPrices;
  open(link ? (isInvoice() ? 'Vincular factura' : 'Vincular albarán') : 'Registrar compra',
    p(link ? `Documento ${link.number}: conserva las cantidades que ya estaban registradas.` :
      'Para cruzar las cantidades, usa el mismo material, unidad y oficio del pedido.'),
    form([
      link ? null : label('Tipo de documento', kind), h('div', { class: 'fields' },
        label('Proveedor', supplier), label('Número de documento', reference), label('Fecha del documento', date)),
      attachments.fields, readPhoto, recognized, ocrText, useScanned, list, link ? null : button('Añadir línea', () => addLine()),
      confirmed
    ], 'Guardar documento', async () => {
      const files = attachments.selected();
      if (!files.length) throw new Error('Adjunta al menos una foto o PDF del documento.');
      const lines = Array.from(list.children, (row) => Object.fromEntries(
        ['material', 'trade', 'unit', 'quantity', 'unit_price', 'vat'].map((key) => [
          key, ['unit_price', 'vat'].includes(key) && !isInvoice() ? null :
            row.querySelector(`[name="${key === 'unit_price' ? 'price' : key}"]`).value
        ])
      ));
      const paths = await upload(client, target, 'documento', profile.id, files, attachments.paths);
      result(await client.rpc('oc_save_document', {
        p_site: target, p_delivery: link?.delivery_id || null, p_request: request?.id || null, p_kind: kind.value,
        p_supplier: supplier.value, p_number: reference.value, p_date: date.value,
        p_expected_gross: isInvoice() ? confirmed.lastElementChild.value : null, p_lines: lines, p_files: paths
      }));
    }, async () => {
      await saved('Documento guardado.');
      const pending = (currentData?.requests || []).filter((item) => remaining(item.quantity, item.bought) > 0);
      if (pending.length) open('Aún falta por comprar', h('ul', {}, pending.map((item) =>
        h('li', {}, `${item.material} · ${item.trade}: ${quantity.format(remaining(item.quantity, item.bought))} de ${quantity.format(item.quantity)} ${item.unit}`,
          item.urgent ? ' · Urgente' : null, item.notes ? ` · ${item.notes}` : null))));
    }));
}

function documentCard(doc, data) {
  const lines = data.lines.filter((line) => line.delivery_id === doc.delivery_id);
  const receiptIds = new Set(data.receipts.filter((receipt) => receipt.delivery_id === doc.delivery_id).map((receipt) => receipt.id));
  const docs = data.files.filter((file) => file.document_id === doc.id);
  const evidence = data.files.filter((file) => receiptIds.has(file.receipt_id));
  const linked = data.docs.some((item) => item.delivery_id === doc.delivery_id && item.kind !== doc.kind);
  const amounts = doc.kind === 'factura' ?
    `${money.format(doc.gross)} con IVA · ${money.format(doc.net)} sin IVA` : 'El albarán no suma gasto.';
  return card(title(`${doc.kind === 'factura' ? 'Factura' : 'Albarán'} ${doc.number}`),
    p(`${doc.supplier} · ${doc.issued_on.split('-').reverse().join('/')}`), p(amounts),
    h('ul', {}, lines.map((line) => h('li', {}, `${line.material}: ${quantity.format(line.received)} de ${quantity.format(line.quantity)} ${line.unit} recibidos`))),
    h('div', { class: 'actions' },
      button('Comparar documento y material', () => viewFiles(`Comprobar ${doc.number}`, [
        [doc.kind === 'factura' ? 'Factura' : 'Albarán', docs], ['Material recibido', evidence]
      ], h('p', {}, h('strong', {}, amounts)))),
      !linked ? button(doc.kind === 'factura' ? 'Vincular albarán' : 'Vincular factura',
        () => saveDocument(data, null, doc), true) : null));
}

function showBoss(data) {
  const invoices = (data.docs || []).filter((doc) => doc.kind === 'factura');
  const siteAmount = totals(invoices);
  const companyAmount = data.allDocs && totals(data.allDocs.filter((doc) => doc.kind === 'factura'));
  const tradeIndex = new Map(data.lines.map((line) => [line.id, line.trade]));
  const costs = groupBy((data.costs || []).map((item) => ({ ...item, trade: tradeIndex.get(item.line_id) || 'Otros' })), 'trade');
  const team = new Map((data.team || []).map((user) => [user.id, user.name]));
  return h('div', { class: 'view-stack' },
    card(title('Control económico'), h('div', { class: 'fields' },
      h('div', {}, h('strong', {}, 'Gasto facturado de la obra'), p(`${money.format(siteAmount.gross)} con IVA · ${money.format(siteAmount.net)} sin IVA`)),
      h('div', {}, h('strong', {}, 'Gasto facturado de todas las obras'), p(companyAmount ?
        `${money.format(companyAmount.gross)} con IVA · ${money.format(companyAmount.net)} sin IVA` : 'Cargando total…')))),
    card(title('Gasto por oficio en esta obra'), costs.size ? h('ul', {}, [...costs].map(([trade, items]) => {
      const sum = totals(items);
      return h('li', {}, `${trade}: ${money.format(sum.gross)} con IVA · ${money.format(sum.net)} sin IVA`);
    })) : p('Sin gastos registrados.')),
    card(title('Facturas y fotos')), invoices.map((item) => documentCard(item, data)),
    card(title('Actividad'), (data.audit || []).length ? h('ul', {}, [...data.audit].reverse().slice(0, 20)
      .map((event) => h('li', {}, `${dateTime.format(new Date(event.created_at))} · ${team.get(event.actor_id) || 'Cuenta sin perfil'} · ${event.action}`))) : p('Sin actividad.')));
}

function viewFiles(caption, groups, summary = null) {
  const columns = h('div', { class: 'evidence-grid' });
  const firstPhotos = [];
  for (const [name, files] of groups) {
    const buttons = files.map((file, index) =>
      button(`Abrir ${file.path.endsWith('.pdf') ? 'PDF' : 'foto'} ${index + 1}`, async (event) => {
        const node = event.currentTarget;
        node.disabled = true;
        try {
          const blob = result(await client.storage.from(bucket).download(file.path));
          if (!node.isConnected) return;
          const type = Object.keys(fileTypes).find((type) => file.path.endsWith(`.${fileTypes[type]}`));
          const url = URL.createObjectURL(new Blob([blob], { type }));
          previews.add(url);
          node.replaceWith(type === 'application/pdf' ?
            h('div', {}, h('iframe', { src: url, title: `${name}: PDF ${index + 1}`, class: 'pdf-frame' }),
              h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir PDF aparte'))
            : h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' },
              h('img', { src: url, alt: `${name}: foto ${index + 1}`, class: 'evidence-photo' })));
        } catch {
          if (node.isConnected) node.after(h('p', { role: 'alert' }, 'No se pudo abrir el archivo.'));
        } finally { node.disabled = false; }
      }));
    const firstPhoto = files.findIndex((file) => !file.path.endsWith('.pdf'));
    if (groups.length > 1 && firstPhoto >= 0) firstPhotos.push(buttons[firstPhoto]);
    columns.append(card(title(name), files.length ? buttons : p('No hay archivos adjuntos.')));
  }
  open(caption, summary, columns);
  firstPhotos.forEach((photo) => photo.click());
}

async function init() {
  try {
    client = connect(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    if (!client) throw new Error('La versión privada todavía no está conectada a Supabase.');
    client.auth.onAuthStateChange((event, session) => {
      if (!changingSession && event === 'SIGNED_OUT' && !session) resetSession();
    });
    $('sign-out').onclick = async () => {
      if (busy) return;
      try {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) throw error;
        await resetSession();
      } catch { status('No se pudo cerrar la sesión. Vuelve a intentarlo.', true); }
    };
    const { session } = result(await client.auth.getSession());
    if (session) await loadProfile(session.user.id);
    else login();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !busy && !dialog.open && profile) refresh(true);
    });
    setInterval(() => {
      if (!document.hidden && !busy && !dialog.open && profile) refresh(true);
    }, 30_000);
  } catch (error) {
    main.replaceChildren(card(title('Acceso no disponible'), p(userError(error))));
    main.setAttribute('aria-busy', 'false');
  }
}

init();
