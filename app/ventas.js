// Détail des ventes : tickets et factures réunis dans une seule liste, lue
// dans la base. Rien n'est simulé : chaque ligne vient de /api/ventas/detalle,
// et les totaux sont recalculés par la base sur la sélection filtrée.
let VEN = {
  periodo: 'mes', desde: '', hasta: '', clase: '', pago: '', producto: '', q: '',
  filas: [], totales: {}, total: 0, listo: false, ocupado: false, espera: null,
};

// Les textes fixes passent par la traduction du DOM (espagnol -> français).
// Les phrases construites avec des chiffres ne peuvent pas l'être : on choisit
// la langue ici, à la source.
function venL(fr, es) {
  return (window.PT && PT.idioma && PT.idioma() === 'es') ? es : fr;
}

function venISO(d) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

// Semaine du lundi au dimanche, comme en France et en Espagne.
function venRango(periodo) {
  const ahora = new Date();
  const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (periodo === 'hoy') return [venISO(d), venISO(d)];
  if (periodo === 'semana') {
    const l = new Date(d);
    l.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return [venISO(l), venISO(d)];
  }
  if (periodo === 'mes') return [venISO(new Date(d.getFullYear(), d.getMonth(), 1)), venISO(d)];
  return [VEN.desde, VEN.hasta];
}

function venParams(extra) {
  const p = new URLSearchParams();
  p.set('desde', VEN.desde);
  p.set('hasta', VEN.hasta);
  if (VEN.clase) p.set('clase', VEN.clase);
  if (VEN.pago) p.set('modo_pago_id', VEN.pago);
  if (VEN.producto) p.set('producto_id', VEN.producto);
  if (VEN.q) p.set('q', VEN.q);
  if (extra) Object.keys(extra).forEach((k) => p.set(k, extra[k]));
  return p;
}

function venFila(r) {
  const chip = r.estado === 'anulada' ? 'rojo' : (r.estado === 'pendiente' ? 'aviso' : 'verde');
  const numero = '<strong>' + esc(r.numero) + '</strong>'
    + (r.clase === 'factura' && r.factura_numero && r.factura_numero !== r.numero
      ? '<div class="tenue">' + esc(r.factura_numero) + '</div>' : '');
  const unidades = Number(r.unidades || 0) > Number(r.lineas || 0)
    ? ' <span class="tenue">(' + esc(String(r.unidades)) + ' u.)</span>' : '';
  // Une vente facturée s'ouvre sur sa facture : c'est le document qui compte.
  const destino = (r.clase === 'factura' && r.factura_id) ? 'factura:' + r.factura_id : esc(r.origen) + ':' + r.id;
  return '<tr data-ver="' + destino + '" style="cursor:pointer">'
    + '<td class="num">' + esc(String(r.fecha || '').slice(0, 10))
    + (r.hora ? '<div class="tenue">' + esc(r.hora) + '</div>' : '') + '</td>'
    + '<td>' + numero + '</td>'
    + '<td>' + (r.clase === 'factura' ? 'Factura' : 'Ticket') + '</td>'
    + '<td>' + esc(r.cliente || '') + '</td>'
    + '<td class="der num">' + esc(String(r.lineas || 0)) + unidades + '</td>'
    + '<td>' + esc(r.pago || '—') + '</td>'
    + '<td class="der num">' + eur(r.base_cent) + '</td>'
    + '<td class="der num">' + eur(r.iva_cent) + '</td>'
    + '<td class="der num"><strong>' + eur(r.total_cent) + '</strong></td>'
    + '<td><span class="chip ' + chip + '">' + esc(r.estado) + '</span></td>'
    + '<td class="der"><button class="btn" type="button" data-ver-boton>Ver</button>'
    + (r.clase === 'ticket' && r.estado !== 'anulada'
      ? ' <button class="btn" type="button" data-facturar-venta="' + r.id + '">Pasar a factura</button>' : '')
    + '</td>'
    + '</tr>';
}

function venPintarTabla() {
  const cuerpo = $('#tabla-ventas tbody');
  cuerpo.innerHTML = VEN.filas.length
    ? VEN.filas.map(venFila).join('')
    : '<tr><td colspan="11" class="vacio">Ninguna venta en esta selección.</td></tr>';
  $$('#tabla-ventas tbody tr[data-ver]').forEach((tr) => {
    tr.addEventListener('click', () => {
      const [origen, id] = String(tr.dataset.ver).split(':');
      venVer(origen, Number(id)).catch((e) => { $('#ven-aviso').textContent = e.message; });
    });
  });
  // « Pasar a factura » : la facture reprend la vente telle quelle et s'ouvre
  // dans Facturation, prête à imprimer.
  $$('#tabla-ventas [data-facturar-venta]').forEach((b) => {
    b.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      if (b.disabled) return;
      b.disabled = true;
      try {
        const f = await api('/api/ventas/' + b.dataset.facturarVenta + '/facturar', { method: 'POST' });
        $('#ven-aviso').textContent = '';
        location.hash = '#facturacion';
        await venCargar();
        await verFactura(f.id);
      } catch (e) {
        $('#ven-aviso').textContent = e.message;
        b.disabled = false;
      }
    });
  });
  const t = VEN.totales || {};
  const aviso = $('#ven-aviso');
  if (Number(VEN.total) > VEN.filas.length) {
    aviso.textContent = venL(
      VEN.filas.length + ' lignes affichées sur ' + VEN.total + ' : affinez la période ou les filtres.',
      VEN.filas.length + ' líneas mostradas de ' + VEN.total + ': afine el periodo o los filtros.');
  } else if (!VEN.filas.length) {
    aviso.textContent = '';
  } else {
    aviso.textContent = '';
  }
}

function venPintarTotales() {
  const t = VEN.totales || {};
  $('#ven-totales').innerHTML =
    '<div class="k"><span>Ventas</span><b>' + esc(String(t.registros || 0)) + '</b></div>'
    + (Number(t.anuladas) ? '<div class="k"><span>Anuladas</span><b>' + esc(String(t.anuladas)) + '</b></div>' : '')
    + '<div class="k"><span>Artículos</span><b>' + esc(String(t.unidades || 0)) + '</b></div>'
    + '<div class="k"><span>Base</span><b>' + eur(t.base_cent) + '</b></div>'
    + '<div class="k"><span>IVA</span><b>' + eur(t.iva_cent) + '</b></div>'
    + (Number(t.descuento_cent) ? '<div class="k"><span>Descuento</span><b>-' + eur(t.descuento_cent) + '</b></div>' : '')
    + '<div class="k gran"><span>Total</span><b>' + eur(t.total_cent) + '</b></div>';
}

async function venCargar() {
  if (VEN.ocupado) return;
  VEN.ocupado = true;
  try {
    const r = await api('/api/ventas/detalle?' + venParams().toString());
    VEN.filas = r.filas || [];
    VEN.totales = r.totales || {};
    VEN.total = r.total || 0;
    venPintarTabla();
    venPintarTotales();
  } catch (e) {
    $('#ven-aviso').textContent = e.message;
  } finally {
    VEN.ocupado = false;
  }
}

async function venVer(origen, id) {
  if (origen === 'factura') {
    const f = await api('/api/facturas/' + id);
    Ticket.abrir($('#ticket'), f, { tipo: 'factura' });
    return;
  }
  const v = await api('/api/ventas/' + id);
  Ticket.abrir($('#ticket'), v, { tipo: 'ticket' });
}

function venPeriodoUI() {
  $$('#ven-periodo [data-periodo]').forEach((b) => b.classList.toggle('on', b.dataset.periodo === VEN.periodo));
}

function venFiltroCambiado() {
  VEN.clase = $('#ven-clase').value;
  VEN.pago = $('#ven-pago').value;
  VEN.producto = $('#ven-producto').value;
  venCargar();
}

async function venPreparar() {
  if (VEN.listo) return;
  VEN.listo = true;
  const [modos, productos] = await Promise.all([
    api('/api/modos-pago').catch(() => []),
    api('/api/productos').catch(() => []),
  ]);
  $('#ven-pago').innerHTML = '<option value="">Todos los pagos</option>'
    + modos.map((m) => '<option value="' + m.id + '">' + esc(m.nombre) + '</option>').join('');
  $('#ven-producto').innerHTML = '<option value="">Todos los productos</option>'
    + productos.map((p) => '<option value="' + p.id + '">' + esc(p.nombre) + '</option>').join('');

  const [d, h] = venRango('mes');
  VEN.desde = d;
  VEN.hasta = h;
  $('#ven-desde').value = d;
  $('#ven-hasta').value = h;

  $('#ven-periodo').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-periodo]');
    if (!b) return;
    VEN.periodo = b.dataset.periodo;
    if (VEN.periodo !== 'personalizado') {
      const [dd, hh] = venRango(VEN.periodo);
      VEN.desde = dd;
      VEN.hasta = hh;
      $('#ven-desde').value = dd;
      $('#ven-hasta').value = hh;
    }
    venPeriodoUI();
    venCargar();
  });
  const rangoManual = () => {
    const dd = $('#ven-desde').value;
    const hh = $('#ven-hasta').value;
    if (!dd || !hh) return;
    VEN.desde = dd <= hh ? dd : hh;
    VEN.hasta = dd <= hh ? hh : dd;
    $('#ven-desde').value = VEN.desde;
    $('#ven-hasta').value = VEN.hasta;
    VEN.periodo = 'personalizado';
    venPeriodoUI();
    venCargar();
  };
  $('#ven-desde').addEventListener('change', rangoManual);
  $('#ven-hasta').addEventListener('change', rangoManual);
  $('#ven-clase').addEventListener('change', venFiltroCambiado);
  $('#ven-pago').addEventListener('change', venFiltroCambiado);
  $('#ven-producto').addEventListener('change', venFiltroCambiado);
  $('#ven-buscar').addEventListener('input', () => {
    clearTimeout(VEN.espera);
    VEN.espera = setTimeout(() => {
      VEN.q = ($('#ven-buscar').value || '').trim();
      venCargar();
    }, 250);
  });
  $('#ven-exportar').addEventListener('click', () => venExportar().catch((e) => { $('#ven-aviso').textContent = e.message; }));
  $('#ven-imprimir').addEventListener('click', () => venImprimir().catch((e) => { $('#ven-aviso').textContent = e.message; }));
}

async function pintarVentas() {
  await venPreparar();
  await venCargar();
}

// ------------------------------------------------------------------ CSV
function venCSVValor(v) {
  const t = String(v == null ? '' : v);
  return /[";\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}

function venCSVNumero(cent) {
  return (Number(cent || 0) / 100).toFixed(2).replace('.', ',');
}

function venCSVEstado(e) {
  const es = (window.PT && PT.idioma && PT.idioma()) === 'es';
  const mapa = es
    ? { pagada: 'pagada', pendiente: 'pendiente', facturada: 'facturada', anulada: 'anulada', emitida: 'emitida' }
    : { pagada: 'payée', pendiente: 'en attente', facturada: 'facturée', anulada: 'annulée', emitida: 'émise' };
  return mapa[e] || e;
}

async function venExportar() {
  const r = await api('/api/ventas/detalle?' + venParams({ limite: '20000' }).toString());
  const fr = !(window.PT && PT.idioma && PT.idioma() === 'es');
  const cab = fr
    ? ['Date', 'Heure', 'N°', 'Type', 'Facture', 'Client', 'Articles', 'Unités', 'Paiement', 'Base', 'TVA', 'Remise', 'Total', 'État']
    : ['Fecha', 'Hora', 'Nº', 'Tipo', 'Factura', 'Cliente', 'Artículos', 'Unidades', 'Pago', 'Base', 'IVA', 'Descuento', 'Total', 'Estado'];
  const lineas = [cab.map(venCSVValor).join(';')];
  (r.filas || []).forEach((f) => {
    lineas.push([
      String(f.fecha || '').slice(0, 10), f.hora || '', f.numero,
      f.clase === 'factura' ? 'Factura' : 'Ticket',
      f.factura_numero && f.factura_numero !== f.numero ? f.factura_numero : '',
      f.cliente || '', f.lineas || 0, f.unidades || 0, f.pago || '',
      venCSVNumero(f.base_cent), venCSVNumero(f.iva_cent), venCSVNumero(f.descuento_cent),
      venCSVNumero(f.total_cent), venCSVEstado(f.estado),
    ].map(venCSVValor).join(';'));
  });
  const t = r.totales || {};
  lineas.push('');
  lineas.push([fr ? 'TOTAL' : 'TOTAL', '', '', '', '', '', t.unidades || 0, '', '',
    venCSVNumero(t.base_cent), venCSVNumero(t.iva_cent), venCSVNumero(t.descuento_cent),
    venCSVNumero(t.total_cent), venCSVEstado('')].map(venCSVValor).join(';'));

  const csv = '\ufeff' + lineas.join('\r\n') + '\r\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ventes-' + VEN.desde + '_' + VEN.hasta + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('#ven-aviso').textContent = venL(
    'CSV : ' + (r.filas || []).length + ' ligne(s), fichier ' + a.download + ' dans le dossier Téléchargements.',
    'CSV: ' + (r.filas || []).length + ' línea(s), archivo ' + a.download + ' en la carpeta Descargas.');
}

// -------------------------------------------------------------- impression
async function venImprimir() {
  // Sur une page fraîchement ouverte, l'entreprise peut ne pas être encore
  // chargée : l'en-tête du document imprimé doit quand même porter son nom.
  const empresa = () => {
    try { if (typeof ESTADO !== 'undefined' && ESTADO && ESTADO.empresa) return ESTADO.empresa; } catch { /* pas chargé */ }
    return (window.ESTADO && window.ESTADO.empresa) || {};
  };
  if (!Object.keys(empresa()).length) {
    try {
      const emp = await api('/api/empresa');
      if (typeof ESTADO !== 'undefined' && ESTADO) ESTADO.empresa = emp;
    } catch { /* sans en-tête */ }
  }
  const e = empresa();
  const t = VEN.totales || {};
  const id = [e.nombre, e.razon_social && e.razon_social !== e.nombre ? e.razon_social : ''].filter(Boolean).map(esc).join(' · ');
  const dir = [e.direccion, [e.cp, e.ciudad].filter(Boolean).join(' ')].filter(Boolean).map(esc).join(' · ');
  const contacto = [e.telefono, e.cif_nif].filter(Boolean).map(esc).join(' · ');
  const filtros = [venL('Du ', 'Del ') + VEN.desde + venL(' au ', ' al ') + VEN.hasta];
  if (VEN.clase) filtros.push(VEN.clase === 'ticket' ? venL('Tickets', 'Tickets') : venL('Factures', 'Facturas'));
  if (VEN.pago) filtros.push(venL('Paiement : ', 'Pago: ') + ($('#ven-pago').selectedOptions[0] || {}).textContent);
  if (VEN.producto) filtros.push(venL('Produit : ', 'Producto: ') + ($('#ven-producto').selectedOptions[0] || {}).textContent);
  if (VEN.q) filtros.push(venL('Recherche : ', 'Búsqueda: ') + VEN.q);
  const filas = VEN.filas.map((f) => '<tr>'
    + '<td>' + esc(String(f.fecha || '').slice(0, 10)) + (f.hora ? ' ' + esc(f.hora) : '') + '</td>'
    + '<td>' + esc(f.numero) + '</td>'
    + '<td>' + (f.clase === 'factura' ? 'Factura' : 'Ticket') + '</td>'
    + '<td>' + esc(f.cliente || '') + '</td>'
    + '<td class="d">' + esc(String(f.lineas || 0)) + '</td>'
    + '<td>' + esc(f.pago || '') + '</td>'
    + '<td class="d">' + venCSVNumero(f.base_cent) + '</td>'
    + '<td class="d">' + venCSVNumero(f.iva_cent) + '</td>'
    + '<td class="d">' + venCSVNumero(f.total_cent) + '</td>'
    + '</tr>').join('');
  $('#ventas-impresion').innerHTML =
    '<div class="imp-cab"><div class="imp-emp">' + id + '</div>'
    + (dir ? '<div>' + dir + '</div>' : '')
    + (contacto ? '<div>' + contacto + '</div>' : '') + '</div>'
    + '<h1>' + venL('Détail des ventes', 'Detalle de ventas') + '</h1>'
    + '<div class="imp-filtros">' + filtros.map(esc).join(' · ') + '</div>'
    + '<table class="imp-tabla"><thead><tr><th>' + venL('Date', 'Fecha') + '</th><th>N°</th><th>'
    + venL('Type', 'Tipo') + '</th><th>' + venL('Client', 'Cliente') + '</th>'
    + '<th class="d">' + venL('Art.', 'Art.') + '</th><th>' + venL('Paiement', 'Pago') + '</th><th class="d">Base</th><th class="d">'
    + venL('TVA', 'IVA') + '</th><th class="d">Total</th></tr></thead>'
    + '<tbody>' + (filas || '<tr><td colspan="9">' + venL('Aucune vente', 'Ninguna venta') + '</td></tr>') + '</tbody></table>'
    + '<div class="imp-tot"><span>' + esc(String(t.registros || 0)) + venL(' ligne(s)', ' línea(s)')
    + (Number(t.anuladas) ? ' · ' + esc(String(t.anuladas)) + venL(' annulée(s)', ' anulada(s)') : '') + '</span>'
    + '<span>Base ' + venCSVNumero(t.base_cent) + ' € · TVA ' + venCSVNumero(t.iva_cent)
    + ' € · <b>Total ' + venCSVNumero(t.total_cent) + ' €</b></span></div>'
    + '<div class="imp-pie">' + venL('Édité le ', 'Emitido el ') + new Date().toLocaleString() + ' · pingTaller</div>';
  document.body.classList.add('modo-impresion-ventas');
  const limpiar = () => document.body.classList.remove('modo-impresion-ventas');
  window.addEventListener('afterprint', limpiar, { once: true });
  setTimeout(() => {
    window.print();
    setTimeout(limpiar, 2000);
  }, 60);
}
