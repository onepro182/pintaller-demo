/* pingTaller — démo en ligne.
   Le serveur local n'existe pas ici : toutes les routes /api/* sont servies par
   ce fichier, avec les mêmes formes de réponse que server.js, et les données
   sont gardées dans localStorage pour que les clics survivent à un rafraîchissement. */
(function () {
  'use strict';
  var KEY = 'pingtaller.demo.v3';
  var ahora = new Date();
  function dia(n) { var d = new Date(ahora.getTime() - n * 86400000); return d.toISOString().slice(0, 10); }
  var HOY = dia(0);
  function red(x) { return x >= 0 ? Math.floor(x + 0.5) : -Math.floor(-x + 0.5); }
  function calcLinea(precio, cant, desc, pct) {
    var bruto = precio * cant, d = desc ? red(bruto * desc / 100) : 0, base = bruto - d, iva = red(base * (pct || 0) / 100);
    return { base_cent: base, iva_cent: iva, total_cent: base + iva, descuento_cent: d };
  }
  function sigId(lista) { return lista.reduce(function (m, x) { return Math.max(m, x.id || 0); }, 0) + 1; }
  function txt(v, max) { return String(v === null || v === undefined ? '' : v).trim().slice(0, max || 200); }
  function num(v, def) { var n = Number(v); return Number.isFinite(n) ? n : (def || 0); }

  /* ---------------------------------------------------------------- semilla */
  function semilla() {
    var iva = [
      { id: 1, nombre: 'General 21%', porcentaje: 21, recargo: null, defecto: 1, activo: 1 },
      { id: 2, nombre: 'Reducido 10%', porcentaje: 10, recargo: null, defecto: 0, activo: 1 },
      { id: 3, nombre: 'Superreducido 4%', porcentaje: 4, recargo: null, defecto: 0, activo: 1 },
      { id: 4, nombre: 'Exento 0%', porcentaje: 0, recargo: null, defecto: 0, activo: 1 }
    ];
    var modos = [
      { id: 1, nombre: 'Efectivo', activo: 1 }, { id: 2, nombre: 'Tarjeta', activo: 1 },
      { id: 3, nombre: 'Transferencia', activo: 1 }, { id: 4, nombre: 'Cheque', activo: 1 }, { id: 5, nombre: 'Crédito', activo: 1 }
    ];
    var tipos = [{ id: 1, nombre: 'Particular' }, { id: 2, nombre: 'Empresa' }, { id: 3, nombre: 'Profesional' }];
    var cats = [
      { id: 1, nombre: 'Neumáticos', imagen: null, padre_id: null },
      { id: 2, nombre: 'Lubricantes', imagen: null, padre_id: null },
      { id: 3, nombre: 'Filtros', imagen: null, padre_id: null },
      { id: 4, nombre: 'Baterías', imagen: null, padre_id: null },
      { id: 5, nombre: 'Frenos', imagen: null, padre_id: null },
      { id: 6, nombre: 'Suspensión', imagen: null, padre_id: null },
      { id: 7, nombre: 'Accesorios', imagen: null, padre_id: null }
    ];
    var P = [
      ['NEU-20555', '8437001000011', 'Neumático Michelin Primacy 4 205/55 R16', 1, 'Michelin', 6200, 8900, 8, 4],
      ['NEU-19565', '8437001000028', 'Neumático Continental EcoContact 6 195/65 R15', 1, 'Continental', 5100, 7450, 12, 4],
      ['NEU-22545', '8437001000035', 'Neumático Hankook Ventus Prime 3 225/45 R17', 1, 'Hankook', 6800, 9800, 6, 2],
      ['CAM-19565', '8437001000042', 'Cámara de aire 195/65 R15', 1, 'Varios', 150, 320, 26, 8],
      ['VAL-STD', '8437001000059', 'Válvula de neumático estándar', 1, 'Varios', 60, 150, 60, 20],
      ['ACE-5W30', '8437001000066', 'Aceite motor 5W30 sintético 5 L', 2, 'Castrol', 2600, 3900, 16, 6],
      ['ACE-10W40', '8437001000073', 'Aceite motor 10W40 semisintético 5 L', 2, 'Repsol', 1800, 2900, 11, 6],
      ['FIL-ACE', '8437001000080', 'Filtro de aceite Mann W 712/75', 3, 'Mann', 700, 1150, 21, 8],
      ['FIL-AIR', '8437001000097', 'Filtro de aire Bosch S 3 121', 3, 'Bosch', 1100, 1890, 14, 6],
      ['FIL-HAB', '8437001000103', 'Filtro de habitáculo carbón activo', 3, 'Bosch', 1400, 2240, 9, 4],
      ['BAT-60', '8437001000110', 'Batería Varta Blue Dynamic 12 V 60 Ah', 4, 'Varta', 7200, 9800, 5, 2],
      ['BAT-70', '8437001000127', 'Batería Tudor 12 V 70 Ah', 4, 'Tudor', 8400, 11500, 4, 2],
      ['FRE-DEL', '8437001000134', 'Pastillas de freno delanteras Brembo', 5, 'Brembo', 3100, 4600, 7, 3],
      ['FRE-DOT4', '8437001000141', 'Líquido de frenos DOT 4 · 1 L', 5, 'Bosch', 500, 890, 18, 6],
      ['AMO-DEL', '8437001000158', 'Amortiguador delantero Monroe OESpectrum', 6, 'Monroe', 4200, 6500, 4, 2],
      ['ESC-60', '8437001000165', 'Escobilla limpiaparabrisas 60 cm', 7, 'Bosch', 800, 1290, 12, 4],
      ['BUJ-NGK', '8437001000172', 'Bujía NGK BKR6E', 7, 'NGK', 420, 780, 40, 12],
      ['KIT-DIS', '8437001000189', 'Kit de distribución Gates', 6, 'Gates', 5600, 8200, 3, 2]
    ];
    var productos = P.map(function (r, i) {
      return {
        id: i + 1, referencia: r[0], codigo_barras: r[1], nombre: r[2], nombre_ar: null, descripcion: null,
        categoria_id: r[3], proveedor_habitual_id: null, marca: r[4], temporada: null, calidad: null,
        precio_compra_cent: r[5], precio_venta_cent: r[6], iva_tipo_id: 1, stock_minimo: r[8],
        lote: null, numero_serie: null, garantia_meses: null, promocion_pct: null, imagen: null,
        estado: 'activo', activo: 1, legado: null, creado_en: HOY + ' 09:00:00', actualizado_en: null, stock: r[7]
      };
    });
    var servicios = [
      { id: 1, nombre: 'Mano de obra mecánica (hora)', descripcion: 'Hora de taller', precio_cent: 3500, iva_tipo_id: 1, activo: 1 },
      { id: 2, nombre: 'Mano de obra electricidad (hora)', descripcion: 'Hora de electricista', precio_cent: 3800, iva_tipo_id: 1, activo: 1 },
      { id: 3, nombre: 'Montaje de neumático', descripcion: 'Por rueda', precio_cent: 1200, iva_tipo_id: 1, activo: 1 },
      { id: 4, nombre: 'Equilibrado de rueda', descripcion: 'Por rueda', precio_cent: 800, iva_tipo_id: 1, activo: 1 },
      { id: 5, nombre: 'Alineación de dirección', descripcion: 'Alineación completa', precio_cent: 4500, iva_tipo_id: 1, activo: 1 },
      { id: 6, nombre: 'Cambio de aceite y filtro', descripcion: 'Con aceite y filtro incluidos', precio_cent: 2500, iva_tipo_id: 1, activo: 1 },
      { id: 7, nombre: 'Diagnosis electrónica', descripcion: 'Lectura de centralita', precio_cent: 3000, iva_tipo_id: 1, activo: 1 },
      { id: 8, nombre: 'Pre-revisión de ITV', descripcion: 'Puntos de seguridad', precio_cent: 2000, iva_tipo_id: 1, activo: 1 }
    ];
    var C = [
      ['Antonio Ruiz Peña', '12345678Z', 'C/ Camino de San Antón, 42', '29014', 'Málaga', '+34 699 887 122', 'aruiz.pena@telefonica.net', 1],
      ['María López García', '44556677L', 'Av. de Andalucía, 12', '29006', 'Málaga', '+34 655 112 233', 'maria.lopez@correo.es', 1],
      ['Talleres Hermanos Ortega, S.L.', 'B-29334455', 'Pol. Ind. San Luis, nave 7', '29006', 'Málaga', '+34 952 33 11 22', 'admin@hermanosortega.es', 2],
      ['Lucía Fernández Molina', '77889900M', 'C/ Granada, 5', '29015', 'Málaga', '+34 611 445 566', 'lucia.fm@correo.es', 1],
      ['Transportes Molina e Hijos, S.L.', 'B-29355667', 'Ctra. de Cártama, km 3', '29190', 'Málaga', '+34 952 44 55 66', 'flota@transportesmolina.es', 2],
      ['Javier Moreno Santos', '33445566R', 'C/ La Unión, 28', '29013', 'Málaga', '+34 677 889 900', 'jmoreno.santos@correo.es', 1]
    ];
    var clientes = C.map(function (r, i) {
      return {
        id: i + 1, codigo: 'C00' + (i + 1), nombre: r[0], cif_nif: r[1], ice: null, direccion: r[2], cp: r[3],
        ciudad: r[4], provincia: r[4], telefono: r[5], email: r[6], tipo_cliente_id: r[7], saldo_inicial_cent: 0,
        credito_max_cent: r[7] === 2 ? 200000 : 0, observaciones: null, activo: 1, creado_en: HOY + ' 09:00:00'
      };
    });
    var proveedores = [
      { id: 1, nombre: 'Neumáticos del Sur, S.L.', cif_nif: 'B-29311220', telefono: '+34 952 21 33 44', email: 'pedidos@neumaticosdelsur.es', direccion: 'Pol. Ind. El Viso, nave 4', ciudad: 'Málaga', activo: 1 },
      { id: 2, nombre: 'Lubricantes Andalucía, S.A.', cif_nif: 'A-29123456', telefono: '+34 951 40 55 66', email: 'ventas@lubricantesandalucia.es', direccion: 'C/ Alameda, 220', ciudad: 'Málaga', activo: 1 },
      { id: 3, nombre: 'Recambios Ibáñez, S.L.', cif_nif: 'B-29456789', telefono: '+34 952 66 77 88', email: 'info@recambiosibanez.es', direccion: 'C/ Severo Ochoa, 18', ciudad: 'Málaga', activo: 1 }
    ];
    var vendedores = [{ id: 1, usuario_id: null, nombre: 'Antonio', apellidos: 'Ruiz', documento: '12345678Z', telefono: '+34 699 887 122', email: null, activo: 1 }];
    // ventas repartidas en el último mes
    var ventas = [], lineas = [], caja = [];
    var guion = [
      [0, '10:05', 1, 1, [[6, 1], [8, 1]], null],
      [1, '12:40', 2, 2, [[1, 2], [3, 2]], null],
      [2, '09:15', 5, 1, [[11, 1], [13, 1]], 'F'],
      [3, '17:20', 3, 3, [[2, 4], [4, 4]], 'F'],
      [4, '11:30', 4, 2, [[14, 1], [9, 1], [10, 1]], null],
      [6, '16:05', 1, 1, [[7, 1], [8, 1]], null],
      [8, '10:50', 6, 2, [[12, 1]], null],
      [11, '13:25', 2, 1, [[15, 2], [16, 4]], null]
    ];
    var numV = 0, numF = 0, facturas = [];
    guion.forEach(function (g) {
      numV++;
      var base = 0, ivaT = 0, desc = 0, unidades = 0;
      var propias = [];
      g[4].forEach(function (l) {
        var prod = productos.filter(function (p) { return p.id === l[0]; })[0];
        var t = calcLinea(prod.precio_venta_cent, l[1], 0, 21);
        base += t.base_cent; ivaT += t.iva_cent; desc += t.descuento_cent; unidades += l[1];
        propias.push({ producto_id: prod.id, descripcion: prod.nombre, cantidad: l[1], precio_cent: prod.precio_venta_cent, descuento_pct: 0, iva_tipo_id: 1, base_cent: t.base_cent, iva_cent: t.iva_cent, total_cent: t.total_cent });
      });
      var venta = {
        id: numV, numero: 'V-' + String(numV).padStart(4, '0'), fecha: dia(g[0]), hora: g[1], cliente_id: g[2],
        vendedor_id: null, base_cent: base, iva_cent: ivaT, descuento_cent: desc, total_cent: base + ivaT,
        modo_pago_id: g[3], estado: 'pagada', factura_id: null, observaciones: null, usuario_id: 1, creado_en: dia(g[0]) + ' ' + g[1] + ':00'
      };
      if (g[5] === 'F') {
        numF++;
        var cli = clientes.filter(function (c) { return c.id === g[2]; })[0];
        var fac = { id: numF, numero: 'F-' + ahora.getFullYear() + '-' + String(numF).padStart(4, '0'), fecha: dia(g[0]), cliente_id: g[2], base_cent: base, iva_cent: ivaT, total_cent: base + ivaT, estado: 'emitida', ejercicio: ahora.getFullYear(), trimestre: Math.floor(ahora.getMonth() / 3) + 1, serie_id: 1, creado_en: dia(g[0]) + ' ' + g[1] + ':00' };
        facturas.push(fac);
        venta.factura_id = fac.id;
      }
      ventas.push(venta);
      propias.forEach(function (l) { lineas.push(Object.assign({ id: lineas.length + 1, venta_id: venta.id }, l)); });
      caja.push({ id: caja.length + 1, fecha: venta.fecha, tipo: 'ingreso', concepto: 'Cobro ' + venta.numero, importe_cent: venta.total_cent, modo_pago_id: venta.modo_pago_id, usuario_id: 1, referencia: venta.numero, creado_en: venta.creado_en });
    });
    var reparaciones = [
      { id: 1, numero: 'R-2601', fecha_entrada: dia(4), hora_entrada: '09:30', cliente_id: 2, nombre_contacto: 'María López García', telefono: '+34 655 112 233', categoria: 'Turismo', tipo_equipo: 'Mecánica', marca: 'Seat', modelo: 'Ibiza 1.6 TDI', numero_serie: 'VSSZZZ6JZDR123456', averia: 'Ruido en la dirección al girar', diagnostico: 'Rótula de suspensión con holgura', intervencion: 'Sustituir rótula y alinear dirección', lugar_reparacion: 'Taller', tecnico_id: null, fecha_prevista: dia(1), fecha_entrega: null, en_garantia: 0, fuera_garantia: 0, base_cent: 6500, iva_cent: 1365, total_cent: 7865, anticipo_cent: 0, saldo_cent: 7865, modo_pago_id: null, estado: 'en_curso', factura_id: null, observaciones: 'Cliente avisado por teléfono' },
      { id: 2, numero: 'R-2602', fecha_entrada: dia(2), hora_entrada: '11:10', cliente_id: 5, nombre_contacto: 'Transportes Molina e Hijos', telefono: '+34 952 44 55 66', categoria: 'Furgoneta', tipo_equipo: 'Mecánica', marca: 'Renault', modelo: 'Trafic 1.6 dCi', numero_serie: 'VF1FL000X55123456', averia: 'Pérdida de potencia en cuesta', diagnostico: 'Turbo con holgura', intervencion: null, lugar_reparacion: 'Taller', tecnico_id: null, fecha_prevista: dia(-2), fecha_entrega: null, en_garantia: 0, fuera_garantia: 0, base_cent: 0, iva_cent: 0, total_cent: 0, anticipo_cent: 0, saldo_cent: 0, modo_pago_id: null, estado: 'recibido', factura_id: null, observaciones: null },
      { id: 3, numero: 'R-2603', fecha_entrada: dia(9), hora_entrada: '16:45', cliente_id: 1, nombre_contacto: 'Antonio Ruiz Peña', telefono: '+34 699 887 122', categoria: 'Turismo', tipo_equipo: 'Mecánica', marca: 'Ford', modelo: 'Focus 1.5 TDCi', numero_serie: 'WF0AXXGCDA1234567', averia: 'Revisión de frenos', diagnostico: 'Pastillas delanteras al 15 %', intervencion: 'Cambio de pastillas y líquido de frenos', lugar_reparacion: 'Taller', tecnico_id: null, fecha_prevista: dia(8), fecha_entrega: dia(8), en_garantia: 0, fuera_garantia: 0, base_cent: 8400, iva_cent: 1764, total_cent: 10164, anticipo_cent: 0, saldo_cent: 0, modo_pago_id: 2, estado: 'entregado', factura_id: null, observaciones: null }
    ];
    var gastos = [
      { id: 1, fecha: dia(3), motivo: 'Alquiler del local', importe_cent: 145000, modo_pago_id: 3, usuario_id: 1, creado_en: dia(3) + ' 08:00:00' },
      { id: 2, fecha: dia(3), motivo: 'Factura de la luz', importe_cent: 24500, modo_pago_id: 2, usuario_id: 1, creado_en: dia(3) + ' 08:05:00' },
      { id: 3, fecha: dia(6), motivo: 'Compra de recambios (Neumáticos del Sur)', importe_cent: 68400, modo_pago_id: 3, usuario_id: 1, creado_en: dia(6) + ' 12:00:00' },
      { id: 4, fecha: dia(8), motivo: 'Teléfono e internet', importe_cent: 5900, modo_pago_id: 2, usuario_id: 1, creado_en: dia(8) + ' 09:30:00' }
    ];
    var fondos = [{ id: 1, fecha: HOY, importe_cent: 25000, num_productos: productos.length, notas: 'Fondo de caja del día' }];
    return {
      v: 3,
      empresa: {
        id: 1, nombre: 'Taller Santa Rosa', razon_social: 'Taller Mecánico Santa Rosa, S.L.', cif_nif: 'B-29345678',
        direccion: 'C/ Camino de San Antón, 42', cp: '29014', ciudad: 'Málaga', provincia: 'Málaga', pais: 'ES',
        telefono: '+34 952 33 44 55', email: 'taller@santarosa.es', web: 'www.tallersantarosa.es', logo: null,
        moneda: 'EUR', idioma: 'fr', tema: 'classique', color_primario: null, color_secundario: null,
        pie_factura: 'IVA incluido · Gracias por su confianza', ice: 'ICE 002345678000045', rc: 'RC 12345',
        if_fiscal: 'IF 45678901', patente: 'Patente 3456789', cnss: 'CNSS 9876543',
        creado_en: HOY + ' 08:00:00', actualizado_en: null
      },
      licencia: { estado: 'ok', tipo: 'demo', fecha_inicio: HOY, fecha_fin: dia(-30), dias_restantes: 30, clave: 'DEMO' },
      usuario: { id: 1, usuario: 'taller', nombre: 'Antonio Ruiz', rol_id: 1, activo: 1, debe_cambiar: 0, rol: 'admin', ultimo_acceso: HOY + ' 08:30:00' },
      usuarios: [{ id: 1, usuario: 'taller', nombre: 'Antonio Ruiz', activo: 1, ultimo_acceso: HOY + ' 08:30:00', rol: 'admin' }],
      iva: iva, modos: modos, tipos: tipos, categorias: cats, productos: productos, servicios: servicios,
      clientes: clientes, proveedores: proveedores, vendedores: vendedores,
      ventas: ventas, lineas: lineas, facturas: facturas, reparaciones: reparaciones,
      gastos: gastos, fondos: fondos, caja: caja, compras: [], abonos: []
    };
  }

  /* ---------------------------------------------------------------- almacén */
  var store;
  try { store = JSON.parse(localStorage.getItem(KEY)); } catch (e) { store = null; }
  if (!store || store.v !== 3) { store = semilla(); guardar(); }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* sin espacio: la demo sigue en memoria */ } }
  function reiniciar() { store = semilla(); guardar(); location.hash = '#caja'; location.reload(); }

  function ivaPorDefecto() { var d = store.iva.filter(function (i) { return i.defecto; })[0] || store.iva[0]; return d.id; }
  function ivaPct(id) { var i = store.iva.filter(function (x) { return x.id === id; })[0]; return i ? i.porcentaje : 21; }
  function clienteNombre(id) { var c = store.clientes.filter(function (x) { return x.id === id; })[0]; return c ? c.nombre : ''; }
  function modoNombre(id) { var m = store.modos.filter(function (x) { return x.id === id; })[0]; return m ? m.nombre : ''; }
  function prodVista(p) {
    var cat = store.categorias.filter(function (c) { return c.id === p.categoria_id; })[0];
    return Object.assign({}, p, { categoria: cat ? cat.nombre : null, iva: ivaPct(p.iva_tipo_id), stock: p.stock || 0 });
  }
  function cliVista(c) {
    var t = store.tipos.filter(function (x) { return x.id === c.tipo_cliente_id; })[0];
    return Object.assign({}, c, { tipo_cliente: t ? t.nombre : null, saldo_cent: 0 });
  }

  /* ---------------------------------------------------------------- rutas */
  function estado() {
    return { version: '0.9.20', producto: 'pingTaller', configurado: true, usuario: store.usuario, empresa: store.empresa, licencia: store.licencia, hoy: HOY };
  }
  function detalleVentas(q) {
    var periodo = q.get('periodo') || 'mes';
    var desde = q.get('desde') || '', hasta = q.get('hasta') || '';
    if (!desde || !hasta) {
      if (periodo === 'hoy') { desde = HOY; hasta = HOY; }
      else if (periodo === 'semana') { desde = dia(6); hasta = HOY; }
      else if (periodo === 'mes') { desde = HOY.slice(0, 8) + '01'; hasta = HOY; }
      else if (periodo === 'anio') { desde = HOY.slice(0, 4) + '-01-01'; hasta = HOY; }
      else { desde = '1900-01-01'; hasta = '2999-12-31'; }
    }
    var clase = q.get('clase') || '', pago = q.get('pago') || '', producto = q.get('producto') || '', texto = (q.get('q') || '').toLowerCase();
    var limite = Math.min(Math.max(num(q.get('limite'), 400) || 400, 1), 20000);
    var filas = store.ventas.filter(function (v) {
      if (v.fecha < desde || v.fecha > hasta) return false;
      if (clase === 'ticket' && v.factura_id) return false;
      if (clase === 'factura' && !v.factura_id) return false;
      if (pago && String(v.modo_pago_id) !== String(pago)) return false;
      if (texto) {
        var t = (v.numero + ' ' + clienteNombre(v.cliente_id)).toLowerCase();
        if (t.indexOf(texto) === -1) return false;
      }
      if (producto) {
        var ls = store.lineas.filter(function (l) { return l.venta_id === v.id; });
        var ok = ls.some(function (l) { return String(l.descripcion || '').toLowerCase().indexOf(producto.toLowerCase()) !== -1; });
        if (!ok) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.fecha + b.hora).localeCompare(a.fecha + a.hora); }).map(function (v) {
      var ls = store.lineas.filter(function (l) { return l.venta_id === v.id; });
      var fac = store.facturas.filter(function (f) { return f.id === v.factura_id; })[0];
      return {
        origen: 'venta', id: v.id, numero: v.numero, fecha: v.fecha, hora: v.hora, cliente: clienteNombre(v.cliente_id),
        lineas: ls.length, unidades: ls.reduce(function (a, l) { return a + l.cantidad; }, 0), pago: modoNombre(v.modo_pago_id),
        modo_pago_id: v.modo_pago_id, base_cent: v.base_cent, iva_cent: v.iva_cent, descuento_cent: v.descuento_cent,
        total_cent: v.total_cent, estado: v.estado, factura_numero: fac ? fac.numero : '', factura_id: v.factura_id || null,
        clase: v.factura_id ? 'factura' : 'ticket'
      };
    });
    var vivas = filas.filter(function (f) { return f.estado !== 'anulada'; });
    var totales = {
      registros: filas.length,
      base_cent: vivas.reduce(function (a, f) { return a + f.base_cent; }, 0),
      iva_cent: vivas.reduce(function (a, f) { return a + f.iva_cent; }, 0),
      descuento_cent: vivas.reduce(function (a, f) { return a + f.descuento_cent; }, 0),
      total_cent: vivas.reduce(function (a, f) { return a + f.total_cent; }, 0),
      unidades: vivas.reduce(function (a, f) { return a + f.unidades; }, 0),
      anuladas: filas.filter(function (f) { return f.estado === 'anulada'; }).length
    };
    return { desde: desde, hasta: hasta, clase: clase, limite: limite, total: filas.length, totales: totales, filas: filas.slice(0, limite) };
  }
  function ventaCompleta(id) {
    var v = store.ventas.filter(function (x) { return x.id === id; })[0];
    if (!v) return null;
    var c = store.clientes.filter(function (x) { return x.id === v.cliente_id; })[0] || {};
    return Object.assign({}, v, {
      cliente_nombre: c.nombre || '', cliente_cif: c.cif_nif || '', cliente_ice: c.ice || null,
      cliente_direccion: c.direccion || '', cliente_ciudad: c.ciudad || '', modo_pago: modoNombre(v.modo_pago_id),
      moneda: store.empresa.moneda || 'EUR',
      lineas: store.lineas.filter(function (l) { return l.venta_id === v.id; }).map(function (l) { return Object.assign({}, l); })
    });
  }
  function crearVenta(b) {
    var lineas = Array.isArray(b.lineas) ? b.lineas : [];
    if (!lineas.length) throw new Error('La vente n’a pas de lignes');
    var calc = lineas.map(function (l) {
      var prod = store.productos.filter(function (p) { return p.id === num(l.producto_id); })[0];
      var serv = store.servicios.filter(function (s) { return s.id === num(l.servicio_id); })[0];
      var precio = prod ? prod.precio_venta_cent : (serv ? serv.precio_cent : num(l.precio_cent));
      var ivaId = (prod && prod.iva_tipo_id) || (serv && serv.iva_tipo_id) || ivaPorDefecto();
      var cant = Math.trunc(num(l.cantidad, 1)) || 1;
      var t = calcLinea(precio, cant, num(l.descuento_pct, 0), ivaPct(ivaId));
      return {
        producto_id: prod ? prod.id : null, servicio_id: serv ? serv.id : null,
        descripcion: txt(l.descripcion) || (prod ? prod.nombre : (serv ? serv.nombre : '')),
        cantidad: cant, precio_cent: precio, descuento_pct: num(l.descuento_pct, 0), iva_tipo_id: ivaId,
        base_cent: t.base_cent, iva_cent: t.iva_cent, total_cent: t.total_cent
      };
    });
    var base = calc.reduce(function (a, l) { return a + l.base_cent; }, 0);
    var ivaT = calc.reduce(function (a, l) { return a + l.iva_cent; }, 0);
    var desc = calc.reduce(function (a, l) { return a + (l.base_cent + l.iva_cent > 0 ? 0 : 0); }, 0);
    var id = sigId(store.ventas);
    var numero = 'V-' + String(id).padStart(4, '0');
    var hh = new Date().toTimeString().slice(0, 5);
    var venta = {
      id: id, numero: numero, fecha: HOY, hora: hh, cliente_id: b.cliente_id ? num(b.cliente_id) : null, vendedor_id: null,
      base_cent: base, iva_cent: ivaT, descuento_cent: desc, total_cent: base + ivaT,
      modo_pago_id: b.modo_pago_id ? num(b.modo_pago_id) : null, estado: 'pagada', factura_id: null,
      observaciones: txt(b.observaciones, 300) || null, usuario_id: store.usuario.id, creado_en: HOY + ' ' + hh + ':00'
    };
    store.ventas.push(venta);
    calc.forEach(function (l) {
      store.lineas.push(Object.assign({ id: store.lineas.length + 1, venta_id: id }, l));
      if (l.producto_id) {
        var p = store.productos.filter(function (x) { return x.id === l.producto_id; })[0];
        if (p) p.stock = Math.max(0, (p.stock || 0) - l.cantidad);
      }
    });
    store.caja.push({ id: store.caja.length + 1, fecha: HOY, tipo: 'ingreso', concepto: 'Cobro ' + numero, importe_cent: venta.total_cent, modo_pago_id: venta.modo_pago_id, usuario_id: store.usuario.id, referencia: numero, creado_en: venta.creado_en });
    return { id: id, numero: numero, total_cent: venta.total_cent };
  }
  function facturar(ventaId) {
    var v = store.ventas.filter(function (x) { return x.id === ventaId; })[0];
    if (!v) throw new Error('Vente introuvable');
    if (v.factura_id) { var f0 = store.facturas.filter(function (f) { return f.id === v.factura_id; })[0]; return { id: f0.id }; }
    var id = sigId(store.facturas);
    var fac = {
      id: id, numero: 'F-' + new Date().getFullYear() + '-' + String(id).padStart(4, '0'), fecha: v.fecha, cliente_id: v.cliente_id,
      base_cent: v.base_cent, iva_cent: v.iva_cent, total_cent: v.total_cent, estado: 'emitida',
      ejercicio: new Date().getFullYear(), trimestre: Math.floor(new Date().getMonth() / 3) + 1, serie_id: 1, creado_en: v.creado_en
    };
    store.facturas.push(fac);
    v.factura_id = fac.id;
    return { id: fac.id, numero: fac.numero };
  }

  function ruta(path, metodo, cuerpo, q) {
    var m = path.match(/^\/api\/productos\/barras\/(.+)$/);
    if (m && metodo === 'GET') {
      var cod = decodeURIComponent(m[1]);
      var p = store.productos.filter(function (x) { return x.codigo_barras === cod && x.activo; })[0];
      return p ? { d: prodVista(p) } : { s: 404, d: { error: 'Produit introuvable' } };
    }
    m = path.match(/^\/api\/productos\/(\d+)$/);
    if (m) {
      var idp = num(m[1]);
      if (metodo === 'PUT') { var pp = store.productos.filter(function (x) { return x.id === idp; })[0]; if (pp) Object.assign(pp, cuerpo, { id: idp }); return { d: { ok: true } }; }
      if (metodo === 'DELETE') { var pd = store.productos.filter(function (x) { return x.id === idp; })[0]; if (pd) { pd.activo = 0; pd.estado = 'descatalogado'; } return { d: { ok: true } }; }
    }
    m = path.match(/^\/api\/ventas\/(\d+)\/facturar$/);
    if (m && metodo === 'POST') return { d: facturar(num(m[1])) };
    m = path.match(/^\/api\/ventas\/(\d+)$/);
    if (m && metodo === 'GET') { var vc = ventaCompleta(num(m[1])); return vc ? { d: vc } : { s: 404, d: { error: 'Vente introuvable' } }; }
    m = path.match(/^\/api\/(clientes|proveedores|vendedores|categorias|gastos|fondos)\/(\d+)$/);
    if (m) {
      var cole = { clientes: 'clientes', proveedores: 'proveedores', vendedores: 'vendedores', categorias: 'categorias', gastos: 'gastos', fondos: 'fondos' }[m[1]];
      var idr = num(m[2]);
      if (metodo === 'DELETE') { store[cole] = store[cole].filter(function (x) { return x.id !== idr; }); return { d: { ok: true } }; }
      if (metodo === 'PUT') { var it = store[cole].filter(function (x) { return x.id === idr; })[0]; if (it) Object.assign(it, cuerpo, { id: idr }); return { d: { ok: true } }; }
    }
    m = path.match(/^\/api\/facturas\/(\d+)\/anular$/);
    if (m && metodo === 'POST') {
      var fa = store.facturas.filter(function (x) { return x.id === num(m[1]); })[0];
      if (fa) fa.estado = 'anulada';
      return { d: { ok: true } };
    }

    if (metodo === 'GET') {
      switch (path) {
        case '/api/estado': return { d: estado() };
        case '/api/empresa': return { d: store.empresa };
        case '/api/licencia': return { d: store.licencia };
        case '/api/iva': return { d: store.iva };
        case '/api/modos-pago': return { d: store.modos };
        case '/api/tipos-cliente': return { d: store.tipos };
        case '/api/usuarios': return { d: store.usuarios };
        case '/api/categorias':
          return { d: store.categorias.slice().sort(function (a, b) { return a.nombre.localeCompare(b.nombre); }).map(function (c) { return Object.assign({}, c, { n: store.productos.filter(function (p) { return p.categoria_id === c.id && p.activo; }).length }); }) };
        case '/api/servicios': return { d: store.servicios.filter(function (s) { return s.activo; }).map(function (s) { return Object.assign({}, s, { iva: ivaPct(s.iva_tipo_id) }); }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); }) };
        case '/api/productos': {
          var qq = (q.get('q') || '').toLowerCase(), cat = q.get('categoria'), bajo = q.get('bajo') === '1';
          return {
            d: store.productos.filter(function (p) {
              if (!p.activo) return false;
              if (qq && (p.nombre + ' ' + (p.codigo_barras || '') + ' ' + (p.referencia || '')).toLowerCase().indexOf(qq) === -1) return false;
              if (cat && String(p.categoria_id) !== String(cat)) return false;
              if (bajo && (p.stock || 0) > p.stock_minimo) return false;
              return true;
            }).map(prodVista).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); })
          };
        }
        case '/api/stock':
          return { d: store.productos.filter(function (p) { return p.activo; }).map(function (p) { return { producto_id: p.id, codigo_barras: p.codigo_barras, nombre: p.nombre, saldo: p.stock || 0, stock_minimo: p.stock_minimo, bajo_minimo: (p.stock || 0) <= p.stock_minimo ? 1 : 0 }; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); }) };
        case '/api/clientes': {
          var qc = (q.get('q') || '').toLowerCase();
          return { d: store.clientes.filter(function (c) { return c.activo && (!qc || (c.nombre + ' ' + (c.cif_nif || '') + ' ' + (c.telefono || '')).toLowerCase().indexOf(qc) !== -1); }).map(cliVista) };
        }
        case '/api/proveedores': {
          var qp = (q.get('q') || '').toLowerCase();
          return { d: store.proveedores.filter(function (p) { return !qp || (p.nombre + ' ' + (p.cif_nif || '')).toLowerCase().indexOf(qp) !== -1; }) };
        }
        case '/api/vendedores':
          return { d: store.vendedores.map(function (v) { return Object.assign({}, v, { ventas: store.ventas.filter(function (x) { return x.vendedor_id === v.id; }).length }); }) };
        case '/api/ventas': {
          var dv = q.get('desde') || '1900-01-01', hv = q.get('hasta') || '2999-12-31';
          return { d: store.ventas.filter(function (v) { return v.fecha >= dv && v.fecha <= hv; }).sort(function (a, b) { return (b.fecha + b.hora).localeCompare(a.fecha + a.hora); }).map(function (v) { return Object.assign({}, v, { cliente: clienteNombre(v.cliente_id) }); }) };
        }
        case '/api/ventas/detalle': return { d: detalleVentas(q) };
        case '/api/facturas': {
          var qf = (q.get('q') || '').toLowerCase();
          return { d: store.facturas.filter(function (f) { return !qf || (f.numero + ' ' + clienteNombre(f.cliente_id)).toLowerCase().indexOf(qf) !== -1; }).sort(function (a, b) { return (b.fecha + b.id).localeCompare(a.fecha + a.id); }).map(function (f) { return Object.assign({}, f, { cliente_nombre: clienteNombre(f.cliente_id), serie: 'A' }); }) };
        }
        case '/api/reparaciones': {
          var est = q.get('estado') || '';
          return { d: store.reparaciones.filter(function (r) { return !est || r.estado === est; }) };
        }
        case '/api/gastos': {
          var dg = q.get('desde') || '1900-01-01', hg = q.get('hasta') || '2999-12-31';
          var gs = store.gastos.filter(function (g) { return g.fecha >= dg && g.fecha <= hg; });
          return { d: { desde: dg, hasta: hg, total_cent: gs.reduce(function (a, g) { return a + g.importe_cent; }, 0), gastos: gs.slice().reverse().map(function (g) { return Object.assign({}, g, { modo_pago: modoNombre(g.modo_pago_id), usuario: null }); }) } };
        }
        case '/api/caja': {
          var dc = q.get('desde') || HOY.slice(0, 8) + '01', hc = q.get('hasta') || HOY;
          var mv = store.caja.filter(function (c) { return c.fecha >= dc && c.fecha <= hc; });
          var ent = mv.filter(function (c) { return c.tipo === 'ingreso'; }).reduce(function (a, c) { return a + c.importe_cent; }, 0);
          var sal = mv.filter(function (c) { return c.tipo !== 'ingreso'; }).reduce(function (a, c) { return a + c.importe_cent; }, 0);
          return { d: { desde: dc, hasta: hc, entradas_cent: ent, salidas_cent: sal, saldo_cent: ent - sal, fondo: store.fondos[store.fondos.length - 1] || null, movimientos: mv.slice().reverse().map(function (c) { return Object.assign({}, c, { modo_pago: modoNombre(c.modo_pago_id), usuario: null }); }) } };
        }
        case '/api/fondos': return { d: store.fondos.slice().reverse() };
        case '/api/compras': return { d: store.compras };
        case '/api/abonos': return { d: store.abonos };
        case '/api/resumen': {
          var hoyV = store.ventas.filter(function (v) { return v.fecha === HOY && v.estado !== 'anulada'; });
          var tot = hoyV.reduce(function (a, v) { return a + v.total_cent; }, 0);
          return {
            d: {
              ventas_hoy: hoyV.length, total_hoy_cent: tot, ticket_medio_cent: hoyV.length ? Math.round(tot / hoyV.length) : 0,
              bajo_minimo: store.productos.filter(function (p) { return p.activo && (p.stock || 0) <= p.stock_minimo; }).length,
              productos: store.productos.filter(function (p) { return p.activo; }).length,
              ultimas: store.ventas.slice().sort(function (a, b) { return (b.fecha + b.hora).localeCompare(a.fecha + a.hora); }).slice(0, 5).map(function (v) { return { id: v.id, numero: v.numero, total_cent: v.total_cent, hora: v.hora, cliente: clienteNombre(v.cliente_id) }; })
            }
          };
        }
        case '/api/actualizacion':
          return { d: { version: '0.9.20', repo: 'onepro182/pingTaller-updates', ultima_version: null, ultima_comprobacion: null, preparada: null, carpeta: '' } };
        case '/api/actualizacion/comprobar':
          return { d: { ok: true, version: '0.9.20', hay: false, mensaje: 'Demo: las actualizaciones no se aplican en línea.' } };
        default: return { d: [] };
      }
    }

    // --- écritures
    if (path === '/api/ventas' && metodo === 'POST') return { d: crearVenta(cuerpo || {}) };
    if (path === '/api/empresa' && metodo === 'PUT') { Object.assign(store.empresa, cuerpo || {}); return { d: { ok: true } }; }
    if (path === '/api/clientes' && metodo === 'POST') {
      var nc = Object.assign({ id: sigId(store.clientes), codigo: 'C' + String(sigId(store.clientes)).padStart(3, '0'), activo: 1, creado_en: HOY + ' 00:00:00' }, cuerpo || {});
      store.clientes.push(nc); return { s: 201, d: { id: nc.id } };
    }
    if (path === '/api/productos' && metodo === 'POST') {
      var np = Object.assign({ id: sigId(store.productos), activo: 1, estado: 'activo', stock: num((cuerpo || {}).stock_inicial), iva_tipo_id: (cuerpo || {}).iva_tipo_id || ivaPorDefecto(), creado_en: HOY + ' 00:00:00' }, cuerpo || {});
      store.productos.push(np); return { s: 201, d: { id: np.id } };
    }
    if (path === '/api/categorias' && metodo === 'POST') { var ncat = Object.assign({ id: sigId(store.categorias) }, cuerpo || {}); store.categorias.push(ncat); return { s: 201, d: { id: ncat.id } }; }
    if (path === '/api/servicios' && metodo === 'POST') { var ns = Object.assign({ id: sigId(store.servicios), activo: 1, iva_tipo_id: ivaPorDefecto() }, cuerpo || {}); store.servicios.push(ns); return { s: 201, d: { id: ns.id } }; }
    if (path === '/api/proveedores' && metodo === 'POST') { var npv = Object.assign({ id: sigId(store.proveedores), activo: 1 }, cuerpo || {}); store.proveedores.push(npv); return { s: 201, d: { id: npv.id } }; }
    if (path === '/api/vendedores' && metodo === 'POST') { var nv = Object.assign({ id: sigId(store.vendedores), activo: 1 }, cuerpo || {}); store.vendedores.push(nv); return { s: 201, d: { id: nv.id } }; }
    if (path === '/api/gastos' && metodo === 'POST') { var ng = Object.assign({ id: sigId(store.gastos), fecha: HOY, usuario_id: store.usuario.id, creado_en: HOY + ' 00:00:00' }, cuerpo || {}); store.gastos.push(ng); return { s: 201, d: { id: ng.id } }; }
    if (path === '/api/fondos' && metodo === 'POST') { var nf = Object.assign({ id: sigId(store.fondos), fecha: HOY }, cuerpo || {}); store.fondos.push(nf); return { s: 201, d: { id: nf.id } }; }
    if (path === '/api/caja' && metodo === 'POST') { var ncm = Object.assign({ id: sigId(store.caja), fecha: HOY, usuario_id: store.usuario.id, creado_en: HOY + ' 00:00:00' }, cuerpo || {}); store.caja.push(ncm); return { s: 201, d: { id: ncm.id } }; }
    if (path === '/api/stock/ajuste' && metodo === 'POST') {
      var pr = store.productos.filter(function (x) { return x.id === num((cuerpo || {}).producto_id); })[0];
      if (pr) pr.stock = Math.max(0, (pr.stock || 0) + num((cuerpo || {}).cantidad));
      return { d: { ok: true } };
    }
    if (path === '/api/reparaciones' && metodo === 'POST') { var nr = Object.assign({ id: sigId(store.reparaciones), numero: 'R-' + (2600 + sigId(store.reparaciones)), fecha_entrada: HOY, estado: 'recibido' }, cuerpo || {}); store.reparaciones.push(nr); return { s: 201, d: { id: nr.id } }; }
    if (/^\/api\/reparaciones\/\d+$/.test(path) && metodo === 'PUT') {
      var idrep = num(path.split('/').pop());
      var rr = store.reparaciones.filter(function (x) { return x.id === idrep; })[0];
      if (rr) Object.assign(rr, cuerpo || {}, { id: idrep });
      return { d: { ok: true } };
    }
    if (path === '/api/usuarios' && metodo === 'POST') { var nu = Object.assign({ id: sigId(store.usuarios), activo: 1, rol: (cuerpo || {}).rol || 'vendeur' }, cuerpo || {}); delete nu.password; store.usuarios.push(nu); return { s: 201, d: { id: nu.id } }; }
    if (path === '/api/login' && metodo === 'POST') return { d: { ok: true } };
    if (path === '/api/setup' && metodo === 'POST') return { s: 201, d: { ok: true } };
    if (path === '/api/logout' && metodo === 'POST') return { d: { ok: true } };
    return { d: { ok: true } };
  }

  /* ---------------------------------------------------------------- fetch */
  var fetchNativo = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (entrada, init) {
    var url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
    var i = url.indexOf('/api/');
    if (i === -1) return fetchNativo ? fetchNativo(entrada, init) : Promise.reject(new Error('réseau indisponible'));
    var limpia = url.slice(i).split('#')[0];
    var partes = limpia.split('?');
    var path = partes[0], q = new URLSearchParams(partes[1] || '');
    var metodo = String((init && init.method) || 'GET').toUpperCase();
    var cuerpo = null;
    if (init && init.body) { try { cuerpo = JSON.parse(init.body); } catch (e) { cuerpo = null; } }
    var salida;
    try { salida = ruta(path, metodo, cuerpo, q); }
    catch (e) { salida = { s: 400, d: { error: (e && e.message) || 'Erreur de la démo' } }; }
    guardar();
    var status = salida.s || 200;
    return Promise.resolve(new Response(JSON.stringify(salida.d === undefined ? {} : salida.d), { status: status, headers: { 'Content-Type': 'application/json' } }));
  };

  /* -------------------------------------------------- repère et bouton démo */
  window.PT_DEMO = { reiniciar: reiniciar, store: function () { return store; } };

  function pintarRepère() {
    if (document.getElementById('pt-demo-rep')) return;
    var d = document.createElement('div');
    d.id = 'pt-demo-rep';
    d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9000;display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.86);color:#e5edf7;border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:6px 12px;font:600 12px/1.2 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.28)';
    d.innerHTML = '<span style="opacity:.85">Demo · datos ficticios</span>';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Reiniciar';
    b.style.cssText = 'border:0;border-radius:999px;padding:4px 10px;background:#2dd4a7;color:#06231c;font:700 12px system-ui,sans-serif;cursor:pointer';
    b.addEventListener('click', function () { if (confirm('¿Reiniciar la demo con los datos de ejemplo?')) reiniciar(); });
    d.appendChild(b);
    document.body.appendChild(d);
  }

  // Tarjeta « Reiniciar la demo » en Parámetros, además del aviso fijo.
  function tarjetaParametros() {
    var sec = document.querySelector('section[data-vista="parametros"]');
    if (!sec || sec.querySelector('#pt-demo-card')) return;
    var cont = sec.querySelector('.rejilla, .grid, .contenido') || sec;
    var card = document.createElement('div');
    card.id = 'pt-demo-card';
    card.className = 'tarjeta';
    card.style.cssText = 'border:1px dashed #2dd4a7;margin-top:16px';
    card.innerHTML = '<h3 style="margin:0 0 6px">Demo en línea</h3>' +
      '<p style="margin:0 0 10px;opacity:.8">Cette version tourne dans le navigateur : les données sont fictives et restent dans ce navigateur. Rien n’est envoyé nulle part.</p>';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = 'Reiniciar la demo';
    b.addEventListener('click', function () { if (confirm('¿Volver a poner los datos de ejemplo?')) reiniciar(); });
    card.appendChild(b);
    cont.appendChild(card);
  }


  // Demo en línea : la langue de l'interface passe en espagnol (données et client espagnols).
  function idiomaEspanol() {
    try { localStorage.setItem('ptIdioma', 'es'); } catch (e) {}
    if (window.PT && window.PT.ponerIdioma) { try { window.PT.ponerIdioma('es'); } catch (e) {} }
    document.documentElement.lang = 'es';
  }
  idiomaEspanol();
  document.addEventListener('DOMContentLoaded', idiomaEspanol);
  setTimeout(idiomaEspanol, 400);
  setTimeout(idiomaEspanol, 1500);


  // Títulos dinámicos: la app los escribe en el idioma activo en ese momento (francés),
  // así que se reescriben en español cada vez que cambian.
  function arreglarTextos() {
    var h = document.getElementById('titulo-vista');
    if (h && window.PT && window.PT.t) {
      var vista = (location.hash || '#caja').replace('#', '') || 'caja';
      var txt = window.PT.t('app.' + vista);
      if (txt && h.textContent !== txt && !h.__ptFix) { h.__ptFix = 1; h.textContent = txt; h.__ptFix = 0; }
    }
    ['pie-version', 'acerca-version'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && (!el.textContent || el.textContent === 'v')) el.textContent = 'v0.9.20';
    });
  }
  function vigilarTitulo() {
    arreglarTextos();
    var h = document.getElementById('titulo-vista');
    if (h && !h.__ptObs) {
      h.__ptObs = true;
      new MutationObserver(function () { if (!h.__ptFix) arreglarTextos(); }).observe(h, { childList: true, characterData: true, subtree: true });
    }
  }
  window.addEventListener('hashchange', function () { setTimeout(arreglarTextos, 30); });
  document.addEventListener('DOMContentLoaded', vigilarTitulo);
  setTimeout(vigilarTitulo, 500);
  setTimeout(vigilarTitulo, 1500);
  setTimeout(vigilarTitulo, 3000);
  setTimeout(observarTablas, 600);
  setTimeout(observarTablas, 2000);
  window.addEventListener('hashchange', function () { setTimeout(observarTablas, 120); });


  // Tablas anchas: se envuelven en un contenedor con scroll horizontal para que
  // en el móvil se puedan deslizar en lugar de quedar cortadas.
  function envolverTablas() {
    var tablas = document.querySelectorAll('table.tabla');
    for (var i = 0; i < tablas.length; i++) {
      var t = tablas[i];
      if (t.parentElement && t.parentElement.className.indexOf('pt-scroll') >= 0) continue;
      var w = document.createElement('div');
      w.className = 'pt-scroll';
      w.style.cssText = 'overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%';
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
      t.style.minWidth = '600px';
    }
  }
  function observarTablas() {
    envolverTablas();
    var m = document.querySelector('main');
    if (m && !m.__ptTabObs) {
      m.__ptTabObs = true;
      var t2;
      new MutationObserver(function () { clearTimeout(t2); t2 = setTimeout(envolverTablas, 40); })
        .observe(m, { childList: true, subtree: true });
    }
  }

  function alTerminar() {
    arreglarTextos();
    vigilarTitulo();
    observarTablas();
    pintarRepère();
    tarjetaParametros();
    var sec = document.querySelector('section[data-vista="parametros"]');
    if (sec && !sec.__ptObs) {
      sec.__ptObs = true;
      new MutationObserver(tarjetaParametros).observe(sec, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alTerminar);
  else alTerminar();
  setTimeout(alTerminar, 1200);
  setTimeout(alTerminar, 3000);
})();
