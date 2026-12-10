/* Carte complète des modules, reprise de l'inventaire GESTION_TALLER (WinDev).
   Chaque entrée porte un état honnête : ok = fonctionne, part = partiel,
   prep = en préparation (page réelle, sans bouton qui ne fait rien). */
(function () {
  const ICO = {
    caisse: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 9h5M9 13h7M9 17h7"/>',
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M3 4h2l2.5 11h11L21 7H6"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    tag: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
    wrench: '<path d="M5 16l1-5 2-3h8l2 3 1 5"/><path d="M4 16h16v4H4z"/><circle cx="7.5" cy="20" r="1.5"/><circle cx="16.5" cy="20" r="1.5"/>',
    cal: '<path d="M3 6h18v15H3z"/><path d="M3 11h18M8 3v5M16 3v5"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M17 11a3 3 0 100-6M18 20c0-2.2-.9-4.2-2.3-5.6"/>',
    cash: '<path d="M3 8h18v11H3z"/><path d="M3 8l3-4h12l3 4"/><circle cx="16" cy="13.5" r="1.4"/>',
    chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    pct: '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    bar: '<path d="M4 5v14M8 5v14M12 5v14M16 5v14M20 5v14"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
    check: '<path d="M4 6h16v13H4z"/><path d="M8 10h8M8 14h5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',
    tax: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>'
  };
  const svg = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICO[k] || ICO.doc) + '</svg>';

  // État : ok = fonctionne aujourd'hui, part = partiel, prep = en préparation.
  const PLAN = [
    { g: 'ventes', ic: '#4f8cff', ico: 'caisse', fr: 'Caisse et ventes', es: 'Caja y ventas', items: [
      { id: 'caja', s: 'ok', fr: 'Caisse', es: 'Caja', ico: 'caisse' },
      { id: 'ventas', s: 'ok', fr: 'Détails des ventes', es: 'Detalle de ventas', ico: 'list' },
      { id: 'facturacion', s: 'ok', fr: 'Factures et avoirs', es: 'Facturas y abonos', ico: 'doc' },
      { id: 'devis', s: 'prep', fr: 'Devis et proforma', es: 'Presupuestos y proforma', ico: 'doc',
        d: { fr: "Préparer un devis ou une proforma, l'imprimer et le transformer en facture une fois accepté.", es: 'Preparar un presupuesto o proforma, imprimirlo y pasarlo a factura al aceptarlo.' },
        f: { fr: ['Créer un devis avec lignes, remise et TVA', 'Imprimer le devis et la proforma', 'Transformer le devis accepté en facture', 'Suivre les devis en attente, acceptés et expirés'], es: ['Crear presupuesto con líneas, descuento e IVA', 'Imprimir presupuesto y proforma', 'Convertir el presupuesto aceptado en factura', 'Seguir presupuestos pendientes, aceptados y caducados'] } },
      { id: 'commandes', s: 'prep', fr: 'Commandes comptoir', es: 'Pedidos de mostrador', ico: 'cart',
        d: { fr: 'Encaisser une commande quand le client laisse un acompte et revient la retirer.', es: 'Cobrar un pedido cuando el cliente deja señal y vuelve a recogerlo.' },
        f: { fr: ["Créer une commande avec acompte et solde", 'Imprimer le ticket de commande', 'Livrer la commande et solder le reste', 'Liste des commandes en cours et livrées'], es: ['Crear pedido con señal y saldo', 'Imprimir el ticket de pedido', 'Entregar el pedido y cobrar el resto', 'Lista de pedidos en curso y entregados'] } },
      { id: 'retours', s: 'prep', fr: 'Retours et changements', es: 'Devoluciones y cambios', ico: 'cart',
        d: { fr: 'Reprendre un article vendu et le rembourser ou l’échanger contre un autre.', es: 'Recoger un artículo vendido y devolverlo o cambiarlo por otro.' },
        f: { fr: ['Retour avec ou sans ticket', 'Remboursement ou avoir au comptoir', 'Échange avec calcul de la différence', 'Remise en stock automatique'], es: ['Devolución con o sin ticket', 'Reembolso o abono en mostrador', 'Cambio con cálculo de la diferencia', 'Reposición automática en stock'] } },
      { id: 'occasion', s: 'prep', fr: "Vente d'occasion", es: 'Venta de segunda mano', ico: 'tag',
        d: { fr: "Vendre un article d'occasion repris à un client, avec sa propre référence et son état.", es: 'Vender un artículo de segunda mano comprado a un cliente, con su referencia y estado.' },
        f: { fr: ["Reprise d'un article avec prix d'achat", 'Fiche article occasion avec état', 'Vente séparée du stock neuf', 'Marge par article occasion'], es: ['Compra de artículo con precio de compra', 'Ficha de artículo de ocasión con estado', 'Venta separada del stock nuevo', 'Margen por artículo de ocasión'] } },
      { id: 'reservations', s: 'prep', fr: 'Réservations avec avance', es: 'Reservas con anticipo', ico: 'cal',
        d: { fr: 'Réserver un article ou une réparation avec un acompte, puis conclure à la date prévue.', es: 'Reservar un artículo o una reparación con anticipo y cerrar en la fecha prevista.' },
        f: { fr: ['Créer une réservation avec date et acompte', 'Imprimer le ticket de réservation', 'Alerte des réservations à échéance', 'Transformer la réservation en vente'], es: ['Crear reserva con fecha y anticipo', 'Imprimir ticket de reserva', 'Aviso de reservas que vencen', 'Convertir la reserva en venta'] } }
    ] },
    { g: 'catalogo', ic: '#2dd4a7', ico: 'box', fr: 'Catalogue', es: 'Catálogo', items: [
      { id: 'productos', s: 'ok', fr: 'Produits', es: 'Productos', ico: 'box' },
      { id: 'categorias', s: 'ok', fr: 'Catégories', es: 'Categorías', ico: 'tag' },
      { id: 'servicios', s: 'ok', fr: 'Services', es: 'Servicios', ico: 'wrench' },
      { id: 'stock', s: 'ok', fr: 'Stock et mouvements', es: 'Stock y movimientos', ico: 'box' },
      { id: 'prix', s: 'part', fr: 'Prix et marges', es: 'Precios y márgenes', ico: 'pct',
        d: { fr: "Le prix de vente et le coût sont déjà sur la fiche produit ; il reste les grilles de prix et le calcul de marge par lot.", es: 'El precio de venta y el coste ya están en la ficha; faltan las tarifas y el cálculo de margen por lote.' },
        f: { fr: ['Grilles de prix par catégorie et par client', 'Calcul de marge et de coefficient', 'Mise à jour groupée des prix'], es: ['Tarifas por categoría y por cliente', 'Cálculo de margen y coeficiente', 'Actualización masiva de precios'] } },
      { id: 'promotions', s: 'prep', fr: 'Promotions', es: 'Promociones', ico: 'pct',
        d: { fr: 'Appliquer une remise ou un prix promotionnel sur une période et un ensemble de produits.', es: 'Aplicar descuento o precio promocional durante un periodo y sobre un conjunto de productos.' },
        f: { fr: ['Promotion par produit, catégorie ou période', 'Prix barré sur le ticket', 'Détail de la promotion', 'Fin automatique à la date prévue'], es: ['Promoción por producto, categoría o periodo', 'Precio tachado en el ticket', 'Detalle de la promoción', 'Fin automático en la fecha'] } },
      { id: 'lots', s: 'prep', fr: 'Calcul de lots et pourcentages', es: 'Cálculo de lotes y porcentajes', ico: 'pct',
        d: { fr: 'Calculer un prix de lot à partir du coût, du pourcentage voulu et du nombre d’unités.', es: 'Calcular el precio de un lote desde el coste, el porcentaje y las unidades.' },
        f: { fr: ['Calcul du prix de lot', 'Calcul de pourcentage et de coefficient', 'Appliquer le résultat au produit'], es: ['Cálculo del precio de lote', 'Cálculo de porcentaje y coeficiente', 'Aplicar el resultado al producto'] } },
      { id: 'inventaire', s: 'prep', fr: 'Inventaire', es: 'Inventario', ico: 'list',
        d: { fr: 'Compter le stock physique, saisir les écarts et valider les ajustements en une session.', es: 'Contar el stock físico, introducir diferencias y validar los ajustes en una sesión.' },
        f: { fr: ['Session d’inventaire par catégorie', 'Saisie au lecteur code-barre', 'Écarts théorique / réel', 'Validation et génération des mouvements'], es: ['Sesión de inventario por categoría', 'Entrada con lector de códigos', 'Diferencias teórico / real', 'Validación y generación de movimientos'] } },
      { id: 'stagnants', s: 'prep', fr: 'Produits stagnants', es: 'Productos estancados', ico: 'chart',
        d: { fr: 'Repérer les articles qui ne se vendent plus depuis un certain nombre de jours.', es: 'Detectar los artículos que ya no se venden desde hace cierto número de días.' },
        f: { fr: ['Alerte par nombre de jours sans vente', 'Liste des produits stagnants', 'Suggestion de remise'], es: ['Aviso por días sin venta', 'Lista de productos estancados', 'Sugerencia de descuento'] } },
      { id: 'etiquettes', s: 'prep', fr: 'Étiquettes code-barre', es: 'Etiquetas de código de barras', ico: 'bar',
        d: { fr: 'Imprimer des étiquettes code-barre pour les articles, à l’unité ou par planche.', es: 'Imprimir etiquetas de código de barras por unidad o por hoja.' },
        f: { fr: ['Étiquette avec nom, prix et code-barre', 'Impression par sélection ou par planche', 'Choix du format d’étiquette'], es: ['Etiqueta con nombre, precio y código', 'Impresión por selección o por hoja', 'Elección del formato de etiqueta'] } }
    ] },
    { g: 'atelier', ic: '#e0674f', ico: 'wrench', fr: 'Atelier', es: 'Taller', items: [
      { id: 'taller', s: 'ok', fr: 'Ordres de réparation', es: 'Órdenes de reparación', ico: 'wrench' },
      { id: 'avances', s: 'prep', fr: 'Avances et solde', es: 'Anticipos y saldo', ico: 'cash',
        d: { fr: 'Encaisser un acompte sur une réparation et suivre le solde jusqu’à la livraison.', es: 'Cobrar un anticipo de una reparación y seguir el saldo hasta la entrega.' },
        f: { fr: ['Avance sur ordre de réparation', 'Ticket d’avance', 'Solde restant sur l’ordre', 'Historique des avances'], es: ['Anticipo sobre orden de reparación', 'Ticket de anticipo', 'Saldo restante de la orden', 'Historial de anticipos'] } },
      { id: 'suivi', s: 'part', fr: 'Suivi de réparation', es: 'Seguimiento de reparación', ico: 'list',
        d: { fr: 'Les statuts et la recherche par client ou immatriculation existent déjà ; il reste le suivi détaillé avec historique et technicien.', es: 'Los estados y la búsqueda por cliente o matrícula ya existen; falta el seguimiento detallado con historial y técnico.' },
        f: { fr: ['Historique des changements de statut', 'Technicien affecté et temps passé', 'Fiche de suivi imprimable'], es: ['Historial de cambios de estado', 'Técnico asignado y tiempo', 'Ficha de seguimiento imprimible'] } },
      { id: 'journalier', s: 'prep', fr: 'Journalier réparation', es: 'Diario de reparación', ico: 'cal',
        d: { fr: 'Voir la journée de l’atelier : entrées, sorties, travaux en cours et livraisons.', es: 'Ver el día del taller: entradas, salidas, trabajos en curso y entregas.' },
        f: { fr: ['Journal du jour par technicien', 'Entrées et sorties d’atelier', 'Impression du journalier'], es: ['Diario del día por técnico', 'Entradas y salidas de taller', 'Impresión del diario'] } }
    ] },
    { g: 'achats', ic: '#c9a13a', ico: 'truck', fr: 'Achats', es: 'Compras', items: [
      { id: 'compras', s: 'ok', fr: 'Achats fournisseurs', es: 'Compras a proveedores', ico: 'truck' },
      { id: 'grossiste', s: 'prep', fr: 'Commandes grossiste', es: 'Pedidos mayoristas', ico: 'truck',
        d: { fr: 'Préparer une commande à un grossiste, la recevoir partiellement et mettre le stock à jour.', es: 'Preparar un pedido a un mayorista, recibirlo parcialmente y actualizar el stock.' },
        f: { fr: ['Commande avec tarif grossiste', 'Réception partielle', 'Écart de prix à la réception', 'Entrée en stock automatique'], es: ['Pedido con tarifa mayorista', 'Recepción parcial', 'Diferencia de precio al recibir', 'Entrada automática en stock'] } }
    ] },
    { g: 'terceros', ic: '#7c8cff', ico: 'users', fr: 'Tiers', es: 'Terceros', items: [
      { id: 'clientes', s: 'ok', fr: 'Clients', es: 'Clientes', ico: 'users' },
      { id: 'proveedores', s: 'ok', fr: 'Fournisseurs', es: 'Proveedores', ico: 'truck' },
      { id: 'vendedores', s: 'ok', fr: 'Vendeurs', es: 'Vendedores', ico: 'users' }
    ] },
    { g: 'tesoreria', ic: '#ffd36b', ico: 'cash', fr: 'Trésorerie', es: 'Tesorería', items: [
      { id: 'gastos', s: 'ok', fr: 'Dépenses', es: 'Gastos', ico: 'cash' },
      { id: 'fondos', s: 'ok', fr: 'Fonds de caisse', es: 'Fondos de caja', ico: 'cash' },
      { id: 'cheques', s: 'prep', fr: 'Chèques et effets', es: 'Cheques y efectos', ico: 'check',
        d: { fr: 'Suivre les chèques et effets reçus ou émis, avec leur échéance et leur encaissement.', es: 'Seguir cheques y efectos recibidos o emitidos, con su vencimiento y cobro.' },
        f: { fr: ['Saisie d’un chèque ou d’un effet', 'Alerte avant échéance', 'Marquer encaissé ou impayé', 'Suivi par client et par banque'], es: ['Alta de cheque o efecto', 'Aviso antes del vencimiento', 'Marcar cobrado o impagado', 'Seguimiento por cliente y banco'] } },
      { id: 'releve', s: 'prep', fr: 'Relevé de trésorerie', es: 'Extracto de tesorería', ico: 'chart',
        d: { fr: 'Relever sur une période les entrées et sorties de caisse et de banque, avec le solde.', es: 'Extraer en un periodo las entradas y salidas de caja y banco, con el saldo.' },
        f: { fr: ['Relevé par période et par compte', 'Solde d’ouverture et de clôture', 'Export et impression du relevé'], es: ['Extracto por periodo y cuenta', 'Saldo inicial y final', 'Exportación e impresión del extracto'] } }
    ] },
    { g: 'analisis', ic: '#6fd6d0', ico: 'chart', fr: 'Rapports', es: 'Informes', items: [
      { id: 'panel', s: 'ok', fr: 'Tableau de bord', es: 'Panel', ico: 'chart' },
      { id: 'situations', s: 'prep', fr: 'Situations clients et fournisseurs', es: 'Situaciones de clientes y proveedores', ico: 'list',
        d: { fr: 'Éditer la situation d’un client ou d’un fournisseur : factures, paiements, avances et solde.', es: 'Emitir la situación de un cliente o proveedor: facturas, pagos, anticipos y saldo.' },
        f: { fr: ['Situation client sur une période', 'Situation fournisseur', 'Situation vendeur', 'Impression et export'], es: ['Situación de cliente por periodo', 'Situación de proveedor', 'Situación de vendedor', 'Impresión y exportación'] } },
      { id: 'statistiques', s: 'prep', fr: 'Statistiques', es: 'Estadísticas', ico: 'chart',
        d: { fr: 'Analyser les ventes par période, par produit, par catégorie et par vendeur.', es: 'Analizar las ventas por periodo, producto, categoría y vendedor.' },
        f: { fr: ['Ventes par produit et par catégorie', 'Ventes par vendeur', 'Comparaison de périodes', 'Classement des meilleurs articles'], es: ['Ventas por producto y categoría', 'Ventas por vendedor', 'Comparación de periodos', 'Ranking de mejores artículos'] } },
      { id: 'journalier-ventes', s: 'prep', fr: 'Journalier des ventes', es: 'Diario de ventas', ico: 'cal',
        d: { fr: 'La journée de vente en une page : tickets, factures, modes de paiement et total.', es: 'El día de venta en una página: tickets, facturas, formas de pago y total.' },
        f: { fr: ['Détail du jour par mode de paiement', 'Total encaissé et fonds de caisse', 'Impression du journalier'], es: ['Detalle del día por forma de pago', 'Total cobrado y fondo de caja', 'Impresión del diario'] } }
    ] },
    { g: 'fiscal', ic: '#a77bff', ico: 'tax', fr: 'Fiscal', es: 'Fiscal', items: [
      { id: 'iva', s: 'prep', fr: 'Déclarations IVA', es: 'Declaraciones de IVA', ico: 'tax',
        d: { fr: 'Préparer les déclarations de TVA sur une période, avec les modèles imprimables.', es: 'Preparar las declaraciones de IVA de un periodo con los modelos imprimibles.' },
        f: { fr: ['TVA collectée et TVA déductible', 'Déclaration trimestrielle et annuelle', 'Modèles imprimables', 'Export du détail des opérations'], es: ['IVA repercutido y soportado', 'Declaración trimestral y anual', 'Modelos imprimibles', 'Exportación del detalle de operaciones'] } }
    ] }
  ];

  const ESTADOS = {
    ok: { fr: 'Fonctionne', es: 'Funciona' },
    part: { fr: 'Partiel', es: 'Parcial' },
    prep: { fr: 'En préparation', es: 'En preparación' }
  };
  let idi = 'fr';
  const T = (o) => (o && (o[idi] || o.fr)) || '';
  const porId = {};
  PLAN.forEach((g) => g.items.forEach((it) => { porId[it.id] = it; }));

  function titulo(id) { const it = porId[id]; return it ? T({ fr: it.fr, es: it.es }) : ''; }

  function pagina(it) {
    if (it.s === 'ok' || !it.d) return '';
    const fns = (it.f && (it.f[idi] || it.f.fr)) || [];
    const lista = fns.map((f) => '<li>' + f + '</li>').join('');
    return '<section class="vista oculto" data-vista="' + it.id + '">' +
      '<div class="ph"><div class="ph-top"><h2>' + T({ fr: it.fr, es: it.es }) + '</h2>' +
      '<span class="st st-' + it.s + '">' + T(ESTADOS[it.s]) + '</span></div>' +
      '<p class="ph-desc">' + T(it.d) + '</p>' +
      '<div class="panel"><p class="eyebrow">' + T({ fr: 'Fonctions prévues', es: 'Funciones previstas' }) + '</p>' +
      '<ul class="ph-fn">' + lista + '</ul></div>' +
      '<p class="ph-note">' + T({ fr: "Ce module n'est pas encore disponible dans pingTaller. Cette page décrit ce qui est prévu ; aucune action n'est possible pour l'instant.", es: 'Este módulo todavía no está disponible en pingTaller. Esta página describe lo previsto; ninguna acción es posible por ahora.' }) + '</p></div></section>';
  }

  function construir() {
    const menu = document.getElementById('menu');
    if (!menu) return;
    const vistas = document.getElementById('vistas');
    const existentes = {};
    menu.querySelectorAll('a[data-vista]').forEach((a) => { existentes[a.dataset.vista] = a; });
    menu.innerHTML = '';
    PLAN.forEach((g) => {
      const sg = document.createElement('div');
      sg.className = 'sg open'; sg.dataset.g = g.g;
      sg.innerHTML = '<button class="nv sgh" type="button" style="--ic:' + g.ic + '"><i>' + svg(g.ico) + '</i><span></span></button><div class="sgi"><div class="sgn"></div></div>';
      sg.querySelector('.sgh span').textContent = T({ fr: g.fr, es: g.es });
      sg.querySelector('.sgh').dataset.fr = g.fr;
      sg.querySelector('.sgh').dataset.es = g.es;
      const caja = sg.querySelector('.sgn');
      g.items.forEach((it) => {
        let a = existentes[it.id];
        if (!a) {
          a = document.createElement('a');
          a.className = 'nv sgb';
          a.href = '#' + it.id;
          a.dataset.vista = it.id;
          a.style.setProperty('--ic', g.ic);
          a.innerHTML = '<i>' + svg(it.ico || g.ico) + '</i><span></span>';
          a.querySelector('span').dataset.fr = it.fr;
          a.querySelector('span').dataset.es = it.es;
          a.querySelector('span').textContent = T({ fr: it.fr, es: it.es });
          if (vistas && it.s !== 'ok') vistas.insertAdjacentHTML('beforeend', pagina(it));
        }
        if (!a.querySelector('.st-dot')) {
          const d = document.createElement('span');
          d.className = 'st-dot st-' + it.s;
          d.title = T(ESTADOS[it.s]);
          d.setAttribute('aria-label', T(ESTADOS[it.s]));
          a.appendChild(d);
        }
        a.classList.toggle('prep', it.s === 'prep');
        caja.appendChild(a);
      });
      menu.appendChild(sg);
    });
    leyenda();
  }

  // Légende des états, en pied de barre latérale : sans elle, un point ne dit rien.
  function leyenda() {
    const bot = document.querySelector('.sbbot');
    if (!bot || bot.querySelector('.leg')) return;
    const d = document.createElement('div');
    d.className = 'leg';
    d.innerHTML = '<span><b class="st-dot st-ok"></b><em data-fr="Fonctionne" data-es="Funciona">Fonctionne</em></span>' +
      '<span><b class="st-dot st-part"></b><em data-fr="Partiel" data-es="Parcial">Partiel</em></span>' +
      '<span><b class="st-dot st-prep"></b><em data-fr="En préparation" data-es="En preparación">En préparation</em></span>';
    bot.insertBefore(d, bot.firstChild);
  }

  function idioma(x) {
    idi = x === 'es' ? 'es' : 'fr';
    document.querySelectorAll('#menu .sgh span[data-fr], #menu .sgn span[data-fr]').forEach((s) => {
      s.textContent = idi === 'es' ? s.dataset.es : s.dataset.fr;
    });
    document.querySelectorAll('.sbbot .leg em[data-fr]').forEach((e) => { e.textContent = idi === 'es' ? e.dataset.es : e.dataset.fr; });
    document.querySelectorAll('#vistas .ph').forEach((ph) => {
      const it = porId[ph.closest('.vista').dataset.vista];
      if (!it) return;
      ph.querySelector('h2').textContent = T({ fr: it.fr, es: it.es });
      ph.querySelector('.st').textContent = T(ESTADOS[it.s]);
      ph.querySelector('.ph-desc').textContent = T(it.d);
      ph.querySelector('.eyebrow').textContent = T({ fr: 'Fonctions prévues', es: 'Funciones previstas' });
      const fns = (it.f && (it.f[idi] || it.f.fr)) || [];
      ph.querySelector('.ph-fn').innerHTML = fns.map((f) => '<li>' + f + '</li>').join('');
      ph.querySelector('.ph-note').textContent = T({ fr: "Ce module n'est pas encore disponible dans pingTaller. Cette page décrit ce qui est prévu ; aucune action n'est possible pour l'instant.", es: 'Este módulo todavía no está disponible en pingTaller. Esta página describe lo previsto; ninguna acción es posible por ahora.' });
    });
  }

  window.PT_PLAN = { construir, idioma, titulo, PLAN, porId };
})();
