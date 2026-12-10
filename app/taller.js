// pingTaller: taller, facturación y compras. Se carga después de app.js y usa
// sus utilidades ($, api, esc, eur, aCent, CATALOGO, ESTADO, abrirModal…).
'use strict';

// ================================================================== líneas
// Editor de líneas reutilizable (reparaciones, compras y abonos). Mantiene su
// propio estado y devuelve las líneas listas para enviar a la API.
function editorLineas(host, opciones = {}) {
  const cont = typeof host === 'string' ? $(host) : host;
  const coste = !!opciones.coste;
  const permitePrecio = opciones.permitePrecio !== false;
  const lineas = (opciones.lineas || []).map((l) => ({ ...l }));
  const ivaPct = (id) => {
    const t = CATALOGO.iva.find((i) => i.id === Number(id));
    return t ? Number(t.porcentaje) : 21;
  };
  const deCatalogo = (l) => {
    if (l.producto_id) {
      const p = CATALOGO.productos.find((x) => x.id === Number(l.producto_id));
      if (p) { l.descripcion = l.descripcion || p.nombre; l.precio_cent = coste ? p.precio_compra_cent : p.precio_venta_cent; l.iva_tipo_id = p.iva_tipo_id || l.iva_tipo_id; }
    } else if (l.servicio_id) {
      const s = CATALOGO.servicios.find((x) => x.id === Number(l.servicio_id));
      if (s) { l.descripcion = l.descripcion || s.nombre; l.precio_cent = s.precio_cent; l.iva_tipo_id = s.iva_tipo_id || l.iva_tipo_id; }
    }
    return l;
  };
  const importe = (l) => {
    const base = (Number(l.precio_cent) || 0) * (Number(l.cantidad) || 0);
    return base + Math.round((base * ivaPct(l.iva_tipo_id)) / 100);
  };
  const totales = () => {
    let base = 0, iva = 0;
    for (const l of lineas) {
      const b = (Number(l.precio_cent) || 0) * (Number(l.cantidad) || 0);
      base += b;
      iva += Math.round((b * ivaPct(l.iva_tipo_id)) / 100);
    }
    return { base, iva, total: base + iva };
  };
  const ivaSelect = (l) => '<select data-campo="iva_tipo_id">' + CATALOGO.iva.map((i) =>
    `<option value="${i.id}"${Number(l.iva_tipo_id) === i.id ? ' selected' : ''}>${Number(i.porcentaje)}%</option>`).join('') + '</select>';
  const concepto = (l) => {
    if (l.tipo === 'producto') {
      return '<select data-campo="producto_id"><option value="">— elegir repuesto —</option>' + CATALOGO.productos.map((p) =>
        `<option value="${p.id}"${Number(l.producto_id) === p.id ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('') + '</select>';
    }
    if (l.tipo === 'servicio') {
      return '<select data-campo="servicio_id"><option value="">— elegir servicio —</option>' + CATALOGO.servicios.map((s) =>
        `<option value="${s.id}"${Number(l.servicio_id) === s.id ? ' selected' : ''}>${esc(s.nombre)}</option>`).join('') + '</select>';
    }
    return '<span class="tenue">concepto libre</span>';
  };
  const refrescarTotales = () => {
    const t = totales();
    const b = cont.querySelector('[data-base]'), iv = cont.querySelector('[data-iva]'), tt = cont.querySelector('[data-total]');
    if (b) b.textContent = eur(t.base);
    if (iv) iv.textContent = eur(t.iva);
    if (tt) tt.textContent = eur(t.total);
  };
  function pintar() {
    cont.innerHTML = `
      <table class="tabla lineas-tabla">
        <thead><tr><th>Tipo</th><th>Concepto</th><th>Descripción</th><th class="der">Cant.</th><th class="der">Precio €</th><th class="der">IVA</th><th class="der">Importe</th><th></th></tr></thead>
        <tbody>${lineas.map((l, i) => `
          <tr data-i="${i}">
            <td><select data-campo="tipo">
              <option value="producto"${l.tipo === 'producto' ? ' selected' : ''}>Repuesto</option>
              <option value="servicio"${l.tipo === 'servicio' ? ' selected' : ''}>Mano de obra</option>
              <option value="libre"${l.tipo === 'libre' ? ' selected' : ''}>Libre</option>
            </select></td>
            <td>${concepto(l)}</td>
            <td><input data-campo="descripcion" value="${esc(l.descripcion || '')}"></td>
            <td class="der"><input data-campo="cantidad" class="corto" inputmode="numeric" value="${Number(l.cantidad) || 1}"></td>
            <td class="der"><input data-campo="precio" class="corto" inputmode="decimal" value="${((Number(l.precio_cent) || 0) / 100).toFixed(2).replace('.', ',')}"${permitePrecio ? '' : ' readonly'}></td>
            <td class="der">${ivaSelect(l)}</td>
            <td class="der num" data-importe>${eur(importe(l))}</td>
            <td class="der"><button type="button" class="quitar" data-quitar="${i}">✕</button></td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="fila">
        <button type="button" class="btn" data-add="producto">+ Repuesto</button>
        <button type="button" class="btn" data-add="servicio">+ Mano de obra</button>
        <button type="button" class="btn" data-add="libre">+ Línea libre</button>
        <span class="totales-lineas">Base <strong data-base>${eur(totales().base)}</strong> · IVA <strong data-iva>${eur(totales().iva)}</strong> · Total <strong data-total>${eur(totales().total)}</strong></span>
      </div>`;
    cont.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', () => { lineas.splice(Number(b.dataset.quitar), 1); pintar(); }));
    cont.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
      const tipo = b.dataset.add;
      const nueva = { tipo, cantidad: 1, precio_cent: 0, iva_tipo_id: (CATALOGO.iva.find((i) => i.defecto) || CATALOGO.iva[0] || {}).id };
      if (tipo === 'producto' && CATALOGO.productos[0]) nueva.producto_id = CATALOGO.productos[0].id;
      if (tipo === 'servicio' && CATALOGO.servicios[0]) nueva.servicio_id = CATALOGO.servicios[0].id;
      lineas.push(deCatalogo(nueva));
      pintar();
    }));
    cont.querySelectorAll('tbody [data-campo]').forEach((el) => {
      const fila = el.closest('tr');
      const i = Number(fila.dataset.i);
      const actualizar = () => {
        const l = lineas[i];
        const campo = el.dataset.campo;
        if (campo === 'tipo') {
          l.tipo = el.value;
          delete l.producto_id; delete l.servicio_id;
          if (el.value === 'producto' && CATALOGO.productos[0]) l.producto_id = CATALOGO.productos[0].id;
          if (el.value === 'servicio' && CATALOGO.servicios[0]) l.servicio_id = CATALOGO.servicios[0].id;
          l.descripcion = ''; l.precio_cent = 0;
          deCatalogo(l); pintar(); return;
        }
        if (campo === 'producto_id' || campo === 'servicio_id') {
          l[campo] = el.value ? Number(el.value) : null;
          l.descripcion = ''; deCatalogo(l); pintar(); return;
        }
        if (campo === 'cantidad') l.cantidad = Math.trunc(Number(el.value) || 0);
        else if (campo === 'precio') l.precio_cent = aCent(el.value);
        else if (campo === 'iva_tipo_id') l.iva_tipo_id = Number(el.value);
        else l[campo] = el.value;
        const celda = fila.querySelector('[data-importe]');
        if (celda) celda.textContent = eur(importe(l));
        refrescarTotales();
      };
      el.addEventListener('change', actualizar);
      el.addEventListener('input', actualizar);
    });
  }
  pintar();
  return {
    totales,
    leer: () => lineas
      .filter((l) => (l.tipo === 'libre' ? (l.descripcion && l.precio_cent >= 0) : (l.producto_id || l.servicio_id)))
      .map((l) => ({
        producto_id: l.tipo === 'producto' ? l.producto_id : null,
        servicio_id: l.tipo === 'servicio' ? l.servicio_id : null,
        descripcion: l.descripcion || '',
        cantidad: Number(l.cantidad) || 1,
        precio_cent: Number(l.precio_cent) || 0,
        iva_tipo_id: l.iva_tipo_id || null,
      })),
  };
}

function opcionesClientes(seleccion) {
  return '<option value="">— sin cliente —</option>' + CATALOGO.clientes.map((c) =>
    `<option value="${c.id}"${Number(seleccion) === c.id ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
}
function opcionesProveedores(seleccion) {
  return '<option value="">— elegir proveedor —</option>' + CATALOGO.proveedores.map((p) =>
    `<option value="${p.id}"${Number(seleccion) === p.id ? ' selected' : ''}>${esc(p.razon_social)}</option>`).join('');
}
function opcionesEstado(seleccion) {
  return Object.keys(ESTADOS).map((k) => `<option value="${k}"${seleccion === k ? ' selected' : ''}>${esc(ESTADOS[k][0])}</option>`).join('');
}

// ================================================================== taller
async function formReparacion(id) {
  const r = id ? await api('/api/reparaciones/' + id)
    : { estado: 'recibido', fecha_entrada: new Date().toISOString().slice(0, 10), en_garantia: 0, fuera_garantia: 0 };
  abrirModal(id ? 'Orden ' + r.numero : 'Nueva orden de reparación', `
    <form class="formulario" id="form-reparacion">
      <div class="rejilla-2">
        <label>Cliente<select name="cliente_id">${opcionesClientes(r.cliente_id)}</select></label>
        <label>Estado<select name="estado">${opcionesEstado(r.estado)}</select></label>
        <label>Contacto<input name="nombre_contacto" value="${esc(r.nombre_contacto || '')}"></label>
        <label>Teléfono<input name="telefono" value="${esc(r.telefono || '')}"></label>
        <label>Fecha de entrada<input name="fecha_entrada" type="date" value="${esc(String(r.fecha_entrada || '').slice(0, 10))}"></label>
        <label>Hora<input name="hora_entrada" placeholder="10:30" value="${esc(r.hora_entrada || '')}"></label>
        <label>Categoría<input name="categoria" placeholder="Scooter electrico" value="${esc(r.categoria || '')}"></label>
        <label>Tipo de equipo<input name="tipo_equipo" placeholder="Electromecánica" value="${esc(r.tipo_equipo || '')}"></label>
        <label>Marca<input name="marca" placeholder="Xiaomi" value="${esc(r.marca || '')}"></label>
        <label>Modelo<input name="modelo" placeholder="M365 Pro 2" value="${esc(r.modelo || '')}"></label>
        <label>Número de serie<input name="numero_serie" value="${esc(r.numero_serie || '')}"></label>
        <label>Lugar de reparación<input name="lugar_reparacion" placeholder="Taller / Externo" value="${esc(r.lugar_reparacion || '')}"></label>
        <label>Fecha prevista<input name="fecha_prevista" type="date" value="${esc(String(r.fecha_prevista || '').slice(0, 10))}"></label>
        <label>Fecha de entrega<input name="fecha_entrega" type="date" value="${esc(String(r.fecha_entrega || '').slice(0, 10))}"></label>
        <label>Anticipo €<input name="anticipo" inputmode="decimal" value="${((Number(r.anticipo_cent) || 0) / 100).toFixed(2).replace('.', ',')}"></label>
        <label>Forma de pago<select name="modo_pago_id"><option value="">—</option>${CATALOGO.modos.map((m) => `<option value="${m.id}"${Number(r.modo_pago_id) === m.id ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
      </div>
      <label>Avería que trae el cliente<textarea name="averia" rows="2">${esc(r.averia || '')}</textarea></label>
      <label>Diagnóstico del taller<textarea name="diagnostico" rows="2">${esc(r.diagnostico || '')}</textarea></label>
      <label>Intervención realizada<textarea name="intervencion" rows="2">${esc(r.intervencion || '')}</textarea></label>
      <div class="fila">
        <label class="check"><input type="checkbox" name="en_garantia"${r.en_garantia ? ' checked' : ''}> En garantía</label>
        <label class="check"><input type="checkbox" name="fuera_garantia"${r.fuera_garantia ? ' checked' : ''}> Fuera de garantía</label>
      </div>
      <h3>Trabajo y piezas</h3>
      <div id="rep-lineas"></div>
      <label>Observaciones<textarea name="observaciones" rows="2">${esc(r.observaciones || '')}</textarea></label>
      <p class="error" id="error-reparacion"></p>
      <div class="fila">
        <button class="btn primario" type="submit">Guardar</button>
        ${id ? '<button type="button" class="btn" id="btn-facturar-orden">Facturar</button><button type="button" class="btn peligro" id="btn-anular-orden">Anular</button>' : ''}
      </div>
      ${id && r.historial && r.historial.length ? '<p class="tenue">Historial: ' + r.historial.map((h) => esc((ESTADOS[h.estado] || [h.estado])[0]) + ' ' + esc(String(h.fecha).slice(0, 10))).join(' · ') + '</p>' : ''}
    </form>`, true);
  const editor = editorLineas('#rep-lineas', {
    lineas: (r.lineas || []).map((l) => ({
      tipo: l.producto_id ? 'producto' : 'servicio', producto_id: l.producto_id, servicio_id: l.servicio_id,
      descripcion: l.descripcion, cantidad: l.cantidad, precio_cent: l.precio_cent, iva_tipo_id: l.iva_tipo_id,
    })),
  });

  $('#form-reparacion').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = {
      cliente_id: f.cliente_id.value || null, estado: f.estado.value, nombre_contacto: f.nombre_contacto.value,
      telefono: f.telefono.value, fecha_entrada: f.fecha_entrada.value, hora_entrada: f.hora_entrada.value,
      categoria: f.categoria.value, tipo_equipo: f.tipo_equipo.value, marca: f.marca.value, modelo: f.modelo.value,
      numero_serie: f.numero_serie.value, lugar_reparacion: f.lugar_reparacion.value,
      fecha_prevista: f.fecha_prevista.value || null, fecha_entrega: f.fecha_entrega.value || null,
      averia: f.averia.value, diagnostico: f.diagnostico.value, intervencion: f.intervencion.value,
      en_garantia: f.en_garantia.checked ? 1 : 0, fuera_garantia: f.fuera_garantia.checked ? 1 : 0,
      anticipo_cent: aCent(f.anticipo.value), modo_pago_id: f.modo_pago_id.value || null,
      observaciones: f.observaciones.value, lineas: editor.leer(),
    };
    try {
      const guardada = id ? await api('/api/reparaciones/' + id, { method: 'PUT', body: cuerpo })
        : await api('/api/reparaciones', { method: 'POST', body: cuerpo });
      if (id && r.estado !== cuerpo.estado) await api('/api/reparaciones/' + id + '/estado', { method: 'POST', body: { estado: cuerpo.estado } });
      cerrarModal();
      await cargarCatalogo();
      pintarTaller();
      if (!id) formReparacion(guardada.id);
    } catch (e) { $('#error-reparacion').textContent = e.message; }
  });

  if (id) {
    $('#btn-facturar-orden').addEventListener('click', async () => {
      try {
        const fac = await api('/api/reparaciones/' + id + '/facturar', { method: 'POST' });
        cerrarModal();
        pintarTaller();
        verFactura(fac.id);
      } catch (e) { $('#error-reparacion').textContent = e.message; }
    });
    $('#btn-anular-orden').addEventListener('click', async () => {
      if (!confirm('¿Anular la orden ' + r.numero + '?')) return;
      try {
        await api('/api/reparaciones/' + id + '/estado', { method: 'POST', body: { estado: 'anulado', nota: 'Anulada desde la ficha' } });
        cerrarModal();
        pintarTaller();
      } catch (e) { $('#error-reparacion').textContent = e.message; }
    });
  }
}

// ================================================================== facturación
async function pintarFacturacion() {
  const q = ($('#fac-buscar').value || '').trim();
  const [facturas, abonos] = await Promise.all([
    api('/api/facturas' + (q ? '?q=' + encodeURIComponent(q) : '')),
    api('/api/abonos?tipo=cliente'),
  ]);
  $('#tabla-facturas tbody').innerHTML = facturas.length ? facturas.map((f) => `
    <tr>
      <td><strong>${esc(f.numero)}</strong></td>
      <td>${esc(String(f.fecha).slice(0, 10))}</td>
      <td>${esc(f.cliente_nombre || '')}</td>
      <td class="der num">${eur(f.base_cent)}</td>
      <td class="der num">${eur(f.iva_cent)}</td>
      <td class="der num">${eur(f.total_cent)}</td>
      <td><span class="chip ${f.estado === 'anulada' ? 'rojo' : 'verde'}">${esc(f.estado)}</span></td>
      <td class="der"><button class="btn" data-ver-factura="${f.id}">Ver</button>
        ${f.estado !== 'anulada' && ESTADO.usuario.rol === 'admin' ? '<button class="btn peligro" data-anular-factura="' + f.id + '">Anular</button>' : ''}</td>
    </tr>`).join('') : '<tr><td colspan="8" class="vacio">Todavía no hay facturas.</td></tr>';
  $$('#tabla-facturas [data-ver-factura]').forEach((b) => b.addEventListener('click', () => verFactura(Number(b.dataset.verFactura))));
  $$('#tabla-facturas [data-anular-factura]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Anular esta factura?')) return;
    try { await api('/api/facturas/' + b.dataset.anularFactura + '/anular', { method: 'POST' }); pintarFacturacion(); } catch (e) { alert(e.message); }
  }));
  $('#tabla-abonos-cliente tbody').innerHTML = abonos.length ? abonos.map((a) => `
    <tr><td>${esc(a.numero)}</td><td>${esc(String(a.fecha).slice(0, 10))}</td><td>${esc(a.cliente || '')}</td>
    <td class="tenue">${esc(a.motivo || '')}</td><td class="der num">${eur(a.total_cent)}</td></tr>`).join('')
    : '<tr><td colspan="5" class="vacio">Sin abonos.</td></tr>';
}

async function verFactura(id) {
  const f = await api('/api/facturas/' + id);
  Ticket.abrir($('#ticket'), f, { tipo: 'factura' });
}

async function modalFacturarVenta() {
  const hoy = new Date().toISOString().slice(0, 10);
  const desde = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  const ventas = await api('/api/ventas?desde=' + desde + '&hasta=' + hoy);
  const pendientes = ventas.filter((v) => !v.factura_id && v.estado !== 'anulada');
  abrirModal('Facturar una venta', `
    ${pendientes.length ? `<table class="tabla"><thead><tr><th>Venta</th><th>Fecha</th><th>Cliente</th><th class="der">Total</th><th></th></tr></thead>
      <tbody>${pendientes.map((v) => `<tr><td>${esc(v.numero)}</td><td>${esc(String(v.fecha).slice(0, 10))}</td>
        <td>${esc(v.cliente || 'sin cliente')}</td><td class="der num">${eur(v.total_cent)}</td>
        <td class="der"><button class="btn primario" data-facturar="${v.id}">Facturar</button></td></tr>`).join('')}</tbody></table>`
      : '<p class="tenue">No hay ventas pendientes de facturar en los últimos 90 días.</p>'}
    <p class="error" id="error-facturar"></p>`);
  $$('#modal [data-facturar]').forEach((b) => b.addEventListener('click', async () => {
    try {
      const fac = await api('/api/ventas/' + b.dataset.facturar + '/facturar', { method: 'POST' });
      cerrarModal();
      pintarFacturacion();
      verFactura(fac.id);
    } catch (e) { $('#error-facturar').textContent = e.message; }
  }));
}

// ================================================================== compras
async function pintarCompras() {
  const q = ($('#comp-buscar').value || '').toLowerCase();
  const [compras, abonos] = await Promise.all([api('/api/compras'), api('/api/abonos?tipo=proveedor')]);
  const vista = compras.filter((c) => !q || [c.numero, c.proveedor_nombre, c.num_factura_prov].some((v) => String(v || '').toLowerCase().includes(q)));
  $('#tabla-compras tbody').innerHTML = vista.length ? vista.map((c) => `
    <tr data-compra="${c.id}" style="cursor:pointer">
      <td><strong>${esc(c.numero)}</strong></td>
      <td>${esc(String(c.fecha).slice(0, 10))}</td>
      <td>${esc(c.proveedor_nombre)}</td>
      <td class="tenue">${esc(c.num_factura_prov || '')}</td>
      <td class="der num">${eur(c.base_cent)}</td>
      <td class="der num">${eur(c.total_cent)}</td>
      <td><span class="chip ${c.estado === 'anulada' ? 'rojo' : 'verde'}">${esc(c.estado)}</span></td>
      <td class="der"><button class="btn" data-ver-compra="${c.id}">Ver</button></td>
    </tr>`).join('') : '<tr><td colspan="8" class="vacio">Todavía no hay compras.</td></tr>';
  $$('#tabla-compras [data-ver-compra]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); verCompra(Number(b.dataset.verCompra)); }));
  $$('#tabla-compras [data-compra]').forEach((tr) => tr.addEventListener('click', () => verCompra(Number(tr.dataset.compra))));
  $('#tabla-abonos-proveedor tbody').innerHTML = abonos.length ? abonos.map((a) => `
    <tr><td>${esc(a.numero)}</td><td>${esc(String(a.fecha).slice(0, 10))}</td><td>${esc(a.proveedor || '')}</td>
    <td class="tenue">${esc(a.motivo || '')}</td><td class="der num">${eur(a.total_cent)}</td></tr>`).join('')
    : '<tr><td colspan="5" class="vacio">Sin devoluciones.</td></tr>';
}

async function formCompra() {
  abrirModal('Nueva compra', `
    <form class="formulario" id="form-compra">
      <div class="rejilla-2">
        <label>Proveedor<select name="proveedor_id">${opcionesProveedores(null)}</select></label>
        <label>Fecha<input name="fecha" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
        <label>Factura del proveedor<input name="num_factura_prov" placeholder="P7742C"></label>
        <label>Albarán<input name="num_albaran"></label>
      </div>
      <label>Concepto<input name="concepto" placeholder="Repuestos patinetes"></label>
      <h3>Líneas (a precio de compra)</h3>
      <div id="comp-lineas"></div>
      <p class="error" id="error-compra"></p>
      <div class="fila"><button class="btn primario" type="submit">Guardar compra</button></div>
    </form>`, true);
  const editor = editorLineas('#comp-lineas', { coste: true, lineas: [] });
  $('#form-compra').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await api('/api/compras', { method: 'POST', body: {
        proveedor_id: f.proveedor_id.value || null, fecha: f.fecha.value, num_factura_prov: f.num_factura_prov.value,
        num_albaran: f.num_albaran.value, concepto: f.concepto.value, lineas: editor.leer(),
      } });
      cerrarModal();
      await cargarCatalogo();
      pintarCompras();
    } catch (e) { $('#error-compra').textContent = e.message; }
  });
}

async function verCompra(id) {
  const c = await api('/api/compras/' + id);
  abrirModal('Compra ' + c.numero, `
    <div class="detalle">
      <p><strong>${esc(c.proveedor_nombre)}</strong> ${c.proveedor_cif ? '· ' + esc(c.proveedor_cif) : ''}</p>
      <p class="tenue">${esc(String(c.fecha).slice(0, 10))} · factura del proveedor ${esc(c.num_factura_prov || '—')} · estado ${esc(c.estado)}</p>
      <table class="tabla">
        <thead><tr><th>Concepto</th><th class="der">Cant.</th><th class="der">Precio</th><th class="der">Importe</th></tr></thead>
        <tbody>${c.lineas.map((l) => `<tr><td>${esc(l.descripcion)}</td><td class="der num">${l.cantidad}</td><td class="der num">${eur(l.precio_cent)}</td><td class="der num">${eur(l.total_cent)}</td></tr>`).join('')}</tbody>
      </table>
      <p class="der"><strong>Total ${eur(c.total_cent)}</strong></p>
      <p class="error" id="error-compra-accion"></p>
      <div class="fila">
        <button class="btn" id="btn-pago-proveedor">Registrar pago</button>
        ${c.estado !== 'anulada' ? '<button class="btn peligro" id="btn-anular-compra">Anular compra</button>' : ''}
      </div>
    </div>`);
  const botonPago = $('#btn-pago-proveedor');
  if (botonPago) botonPago.addEventListener('click', () => modalPagoProveedor(c));
  const botonAnular = $('#btn-anular-compra');
  if (botonAnular) botonAnular.addEventListener('click', async () => {
    if (!confirm('¿Anular la compra ' + c.numero + '? Se retira la entrada de stock.')) return;
    try { await api('/api/compras/' + c.id + '/anular', { method: 'POST' }); cerrarModal(); await cargarCatalogo(); pintarCompras(); }
    catch (e) { $('#error-compra-accion').textContent = e.message; }
  });
}

function modalPagoProveedor(compra) {
  abrirModal('Pago a ' + compra.proveedor_nombre, `
    <form class="formulario" id="form-pago-proveedor">
      <div class="rejilla-2">
        <label>Importe €<input name="importe" inputmode="decimal" value="${(compra.total_cent / 100).toFixed(2).replace('.', ',')}"></label>
        <label>Fecha<input name="fecha" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
        <label>Forma de pago<select name="modo_pago_id">${CATALOGO.modos.map((m) => `<option value="${m.id}">${esc(m.nombre)}</option>`).join('')}</select></label>
        <label>Referencia<input name="referencia"></label>
      </div>
      <p class="error" id="error-pago-prov"></p>
      <div class="fila"><button class="btn primario" type="submit">Registrar pago</button></div>
    </form>`);
  $('#form-pago-proveedor').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await api('/api/pagos-proveedor', { method: 'POST', body: {
        proveedor_id: compra.proveedor_id, compra_id: compra.id, importe_cent: aCent(f.importe.value),
        fecha: f.fecha.value, modo_pago_id: f.modo_pago_id.value, referencia: f.referencia.value,
      } });
      cerrarModal();
    } catch (e) { $('#error-pago-prov').textContent = e.message; }
  });
}

// ================================================================== abonos
function modalAbono(tipo) {
  const esCliente = tipo === 'cliente';
  abrirModal(esCliente ? 'Abono a cliente' : 'Devolución a proveedor', `
    <form class="formulario" id="form-abono">
      <div class="rejilla-2">
        ${esCliente
          ? `<label>Cliente<select name="persona">${opcionesClientes(null)}</select></label>`
          : `<label>Proveedor<select name="persona">${opcionesProveedores(null)}</select></label>`}
        <label>Fecha<input name="fecha" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
      </div>
      <label>Motivo<input name="motivo" placeholder="${esCliente ? 'Devolución de cámara' : 'Pieza defectuosa'}" required></label>
      <h3>Líneas</h3>
      <div id="abono-lineas"></div>
      <p class="error" id="error-abono"></p>
      <div class="fila"><button class="btn primario" type="submit">Registrar ${esCliente ? 'abono' : 'devolución'}</button></div>
    </form>`);
  const editor = editorLineas('#abono-lineas', { coste: !esCliente, lineas: [] });
  $('#form-abono').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = { fecha: f.fecha.value, motivo: f.motivo.value, lineas: editor.leer() };
    if (esCliente) cuerpo.cliente_id = f.persona.value || null;
    else cuerpo.proveedor_id = f.persona.value || null;
    try {
      await api(esCliente ? '/api/abonos-cliente' : '/api/abonos-proveedor', { method: 'POST', body: cuerpo });
      cerrarModal();
      await cargarCatalogo();
      if (esCliente) pintarFacturacion(); else pintarCompras();
    } catch (e) { $('#error-abono').textContent = e.message; }
  });
}

