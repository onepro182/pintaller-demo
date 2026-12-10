// Ticket de caisse et facture : mise en page pour imprimante thermique 58 mm
// et 80 mm. Aucune dépendance ajoutée : le QR est dessiné par le ZXing déjà
// embarqué pour le lecteur de codes-barres.
(function () {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dinero = (cent) => (Number(cent || 0) / 100).toFixed(2).replace('.', ',');

  // ESTADO est déclaré avec const dans app.js : il n'existe pas sur window.
  // Le lire via window.ESTADO renvoyait toujours undefined, et l'en-tête du
  // ticket retombait sur « pingTaller » au lieu du nom du magasin.
  function empresaActual() {
    try {
      if (typeof ESTADO !== 'undefined' && ESTADO && ESTADO.empresa) return ESTADO.empresa;
    } catch { /* pas encore chargé */ }
    return (window.ESTADO && window.ESTADO.empresa) || {};
  }

  // QR en SVG : net à l'impression à toutes les résolutions, et pas de
  // dépendance ajoutée (c'est le ZXing déjà embarqué qui l'encode).
  function qr(texto) {
    try {
      const Z = window.ZXing;
      if (!Z || !Z.BrowserQRCodeSvgWriter) return null;
      const svg = new Z.BrowserQRCodeSvgWriter().write(texto, 240, 240, new Map());
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('shape-rendering', 'crispEdges');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Código del ticket');
      return svg.outerHTML;
    } catch { return null; }
  }

  // Le contenu du QR : ce qu'il faut pour retrouver le ticket dans le logiciel
  // plus tard, en clair et sans accent (les lecteurs de téléphone l'affichent).
  function contenidoQR(d) {
    return [
      'pingTaller',
      d.numero || '',
      (d.fecha || '') + ' ' + (d.hora || ''),
      dinero(d.total_cent) + ' ' + (d.moneda || 'EUR'),
      d.modo_pago || d.pago || '',
    ].join('|');
  }

  // Identifiants légaux marocains : un champ vide ne s'imprime pas du tout
  // (pas de ligne, pas de libellé orphelin), c'est ce qui permet de tous les
  // proposer sans savoir lesquels le magasin doit réellement afficher.
  const LEGALES = [['ice', 'ICE'], ['rc', 'RC'], ['if_fiscal', 'IF'], ['patente', 'Patente'], ['cnss', 'CNSS']];

  function legales(e) {
    return LEGALES
      .map(([k, etiqueta]) => {
        const bruto = String((e && e[k]) || '').trim();
        // « RC RC 12345 » : le libellé déjà tapé dans le champ n'est pas répété.
        const sin = bruto.replace(new RegExp('^' + etiqueta + '\\s*[:.\\-]?\\s*', 'i'), '').trim();
        return [etiqueta, sin || bruto];
      })
      .filter(([, valor]) => valor);
  }

  function identidad(e, compacto) {
    const l = [];
    if (e.razon_social && e.razon_social !== e.nombre) l.push(esc(e.razon_social));
    const ciudad = [e.cp, e.ciudad].filter(Boolean).join(' ');
    const dir = [e.direccion, [ciudad, e.provincia].filter(Boolean).join(' · ')].filter(Boolean).join(' · ');
    if (dir) l.push(esc(dir));
    const contacto = [];
    if (e.telefono) contacto.push('Tel. ' + esc(e.telefono));
    if (e.cif_nif) contacto.push(esc(e.cif_nif));
    if (contacto.length) l.push(contacto.join(' · '));
    const net = [e.email, e.web].filter(Boolean).map(esc).join(' · ');
    if (net) l.push(net);
    const leg = legales(e);
    if (leg.length) {
      if (compacto) l.push(leg.map(([etiqueta, valor]) => '<span class="tk-legal-campo">' + etiqueta + ' ' + esc(valor) + '</span>').join(' · '));
      else leg.forEach(([etiqueta, valor]) => l.push(esc(etiqueta) + ' : ' + esc(valor)));
    }
    return l.map((x) => '<div class="tk-linea">' + x + '</div>').join('');
  }

  function pintar(destino, d, opciones) {
    const o = opciones || {};
    const e = empresaActual();
    const esFactura = o.tipo === 'factura';
    const etiqueta = esFactura ? 'Factura' : 'Ticket';
    const lineas = (d.lineas || []).map((l) => {
      const cant = l.cantidad == null ? 1 : l.cantidad;
      return '<tr>'
        + '<td class="tk-desc">' + esc(l.descripcion) + '</td>'
        + '<td class="tk-cant">' + esc(cant) + '</td>'
        + '<td class="tk-pu">' + dinero(l.precio_cent) + '</td>'
        + '<td class="tk-imp">' + dinero(l.total_cent) + '</td>'
        + '</tr>';
    }).join('');

    // Taux de TVA réellement appliqué au ticket, déduit des montants enregistrés.
    const base = Number(d.base_cent || 0);
    const iva = Number(d.iva_cent || 0);
    const tipo = base > 0 ? Math.round((iva / base) * 100) : null;
    const tasa = tipo == null ? 'IVA' : 'IVA ' + tipo + '%';

    const filaTot = (etiqueta2, valor, clase) => '<div class="tk-fila-tot ' + (clase || '') + '">'
      + '<span>' + etiqueta2 + '</span><span class="tk-num">' + valor + '</span></div>';

    const descuento = Number(d.descuento_cent || 0);
    const qrHtml = qr(contenidoQR(d));
    const cliente = d.cliente_nombre || (esFactura ? '—' : 'Contado');
    // Vente de comptoir sans client : la facture s'imprime sans bloc client.
    const sinCliente = esFactura && String(d.cliente_codigo || '').toUpperCase() === 'CONTADO';
    const pago = d.modo_pago || d.pago || '';

    destino.innerHTML = ''
      + '<div class="ticket-caja">'
      + '<div class="tk-cab">'
      + '<div class="tk-empresa">' + esc(e.nombre || 'pingTaller') + '</div>'
      + identidad(e, !esFactura)
      + '</div>'
      + '<div class="tk-sep"></div>'
      + '<div class="tk-datos">'
      + '<div class="tk-fila-dato"><span>' + etiqueta + '</span><span class="tk-num">' + esc(d.numero || '') + '</span></div>'
      + '<div class="tk-fila-dato"><span>Fecha</span><span class="tk-num">' + esc(String(d.fecha || '').slice(0, 10)) + ' ' + esc(d.hora || '') + '</span></div>'
      + (esFactura && d.venta_numero ? '<div class="tk-fila-dato"><span>Ticket</span><span class="tk-num">' + esc(d.venta_numero) + '</span></div>' : '')
      + (sinCliente ? '' : '<div class="tk-fila-dato"><span>Cliente</span><span>' + esc(cliente) + '</span></div>')
      + (!sinCliente && d.cliente_cif ? '<div class="tk-fila-dato"><span>NIF</span><span>' + esc(d.cliente_cif) + '</span></div>' : '')
      + (!sinCliente && d.cliente_ice ? '<div class="tk-fila-dato"><span>ICE</span><span>' + esc(d.cliente_ice) + '</span></div>' : '')
      + (pago ? '<div class="tk-fila-dato"><span>Pago</span><span>' + esc(pago) + '</span></div>' : '')
      + '</div>'
      + '<div class="tk-sep"></div>'
      + '<table class="tk-lineas"><thead><tr>'
      + '<th class="tk-desc">Descripción</th><th class="tk-cant">Cant.</th><th class="tk-pu">P. unit.</th><th class="tk-imp">Importe</th>'
      + '</tr></thead><tbody>' + lineas + '</tbody></table>'
      + '<div class="tk-sep"></div>'
      + '<div class="tk-totales">'
      + filaTot('Base imponible', dinero(base) + ' €')
      + (descuento ? filaTot('Descuento', '-' + dinero(descuento) + ' €') : '')
      + filaTot(tasa, dinero(iva) + ' €')
      + filaTot('TOTAL', dinero(d.total_cent) + ' €', 'tk-total')
      + '</div>'
      + (qrHtml ? '<div class="tk-qr">' + qrHtml + '</div>' : '')
      + '<div class="tk-pie">'
      + '<div class="tk-gracias">Gracias por su confianza</div>'
      + (e.pie_factura ? '<div class="tk-legal">' + esc(e.pie_factura) + '</div>' : '')
      + '</div>'
      + '<div class="ticket-acciones">'
      + '<button class="btn" id="ticket-imprimir">Imprimir</button>'
      + '<button class="btn" id="ticket-cerrar">Cerrar</button>'
      + '</div>'
      + '</div>';
  }

  // Ouvre l'aperçu : peint, affiche, et ne branche les deux boutons qu'une
  // seule fois (sinon chaque ouverture ajoutait un écouteur de plus).
  async function abrir(destino, d, opciones) {
    // Sur une page ouverte avant la connexion, l'entreprise n'est pas encore
    // chargée : l'en-tête du ticket doit porter son nom, pas « pingTaller ».
    if (!Object.keys(empresaActual()).length && typeof api === 'function') {
      try {
        const emp = await api('/api/empresa');
        if (typeof ESTADO !== 'undefined' && ESTADO) ESTADO.empresa = emp;
      } catch { /* en-tête minimal */ }
    }
    pintar(destino, d, opciones || {});
    destino.classList.remove('oculto');
    const imp = document.getElementById('ticket-imprimir');
    const cer = document.getElementById('ticket-cerrar');
    if (imp && !imp.dataset.listo) {
      imp.dataset.listo = '1';
      imp.addEventListener('click', () => window.print());
    }
    if (cer && !cer.dataset.listo) {
      cer.dataset.listo = '1';
      cer.addEventListener('click', () => destino.classList.add('oculto'));
    }
  }

  window.Ticket = { pintar, abrir, contenidoQR, qr };
})();
