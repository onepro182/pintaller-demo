// pingTaller: idiomas. Francés y español, nada más. Francés por defecto.
//
// Dos mecanismos, un solo sitio de diccionarios:
//  - TEXTOS: claves cortas para el menú lateral y los títulos de vista (data-i18n).
//  - FRASES_FR: el texto literal en español -> francés. Se aplica a lo que ya está
//    pintado en pantalla (texto, placeholders, títulos), así ninguna vista se queda
//    sin traducir aunque la cadena esté escrita dentro de una función.
//
// El idioma se guarda en el navegador. Al volver al español se repone el texto
// original guardado nodo a nodo: nunca se traduce dos veces ni se pierde nada.
(function () {
  const TEXTOS = {
    fr: {
      'esc.boton': "Scanner",
      'esc.titulo': "Scanner avec la caméra",
      'esc.aide': "Présentez le code-barres devant la caméra.",
      'esc.cerrar': "Fermer",
      'esc.buscando': "Ouverture de la caméra…",
      'esc.sinCamara': "Aucune caméra utilisable sur cet ordinateur. Le lecteur USB marche comme avant : tapez le code et appuyez sur Entrée.",
      'esc.sinLector': "Le lecteur de codes est introuvable dans cette installation. Le lecteur USB marche comme avant.",
      'esc.denegado': "L'accès à la caméra a été refusé. Autorisez la caméra pour pingTaller dans Windows, puis réessayez. Le lecteur USB marche comme avant.",
      'esc.ocupada': "La caméra est utilisée par un autre programme. Fermez-le, puis réessayez.",
      'esc.fallo': "La caméra n'a pas pu démarrer. Le lecteur USB marche comme avant.",
      'par.caisse': "Caisse",
      'par.caisse.aide': "Le champ de référence reste prêt : le lecteur de codes-barres écrit le code et valide tout seul, sans clic ni touche. Les réglages ci-dessous ne changent rien à ce fonctionnement.",
      'par.caja.sonOk': "Son quand un article est ajouté au ticket",
      'par.caja.sonError': "Son quand le code n'est pas trouvé",
      'par.caja.camara': "Afficher aussi le bouton caméra sur la caisse",
      'par.caja.camara.aide': "Facultatif, éteint par défaut. Utile seulement s'il n'y a pas de lecteur branché.",
      'caja.noEncontrado': "Code-barres inconnu",
      'cli.cliente': "Client",
      'cli.anadir': "Ajouter un client",
      'cli.nuevo': "Nouveau client",
      'cli.nombre': "Nom",
      'cli.telefono': "Téléphone",
      'cli.cif': "CIF / NIF",
      'cli.guardar': "Enregistrer et choisir",
      'cli.cancelar': "Annuler",
      'cli.vacio': "Aucun client trouvé",
      'cli.faltaNombre': "Le nom est obligatoire.",
      'caja.buscar': "Rechercher (Entrée)",

      'par.compte': "Compte",
      'par.entreprise': "Entreprise",
      'par.apparence': "Apparence",
      'par.langue': "Langue",
      'par.licence': "Licence",
      'par.maj': "Mises à jour",
      'par.usuarios': "Utilisateurs",
      'par.apropos': "À propos",
      'par.nom': "Nom",
      'par.identifiant': "Identifiant",
      'par.rol': "Rôle",
      'par.atelier': "Atelier",
      'par.langueInterface': "Langue de l'interface",
      'par.versionInstalada': "Version installée",
      'par.ultimaVersion': "Dernière version publiée",
      'par.ultimaComprobacion': "Dernière vérification",
      'par.fuente': "Source",
      'par.buscar': "Rechercher une mise à jour",
      'par.instalar': "Installer",
      'par.activar': "Activer",
      'par.usuario': "Utilisateur",
      'par.ultimoAcceso': "Dernier accès",
      'par.nuevoUsuario': "Nouvel utilisateur",
      'par.crearUsuario': "Créer l'utilisateur",
      'pie.gestion': "gestion d'atelier",
      'grp.accueil': 'ACCUEIL',
      'grp.espaces': 'ESPACES',
      'sec.catalogo': 'Catalogue',
      'sec.ventas': 'Atelier et ventes',
      'sec.terceros': 'Tiers',
      'sec.tesoreria': 'Trésorerie',
      'sec.analisis': 'Analyse',
      'grp.catalogo': 'CATALOGUE',
      'grp.ventas': 'ATELIER ET VENTES',
      'grp.terceros': 'TIERS',
      'grp.tesoreria': 'TRÉSORERIE',
      'grp.analisis': 'ANALYSE',
      'grp.ajustes': 'RÉGLAGES',
      'app.actualizar': 'Actualiser',
      'par.diagBoton': 'Diagnostic',
      'app.caja': 'Caisse',
      'app.ventas': 'Détails des ventes',
      'app.productos': 'Produits',
      'app.categorias': 'Catégories',
      'app.servicios': 'Services',
      'app.stock': 'Stock',
      'app.taller': 'Atelier',
      'app.facturacion': 'Facturation',
      'app.compras': 'Achats',
      'app.clientes': 'Clients',
      'app.proveedores': 'Fournisseurs',
      'app.vendedores': 'Vendeurs',
      'app.gastos': 'Dépenses',
      'app.fondos': 'Fonds de caisse',
      'app.panel': 'Tableau de bord',
      'app.empresa': 'Entreprise et marque',
      'app.parametros': 'Paramètres',
      'app.licencia': 'Licence',
      'app.actualizaciones': 'Mises à jour',
      'app.usuarios': 'Utilisateurs',
      'grupo.catalogo': 'Catalogue',
      'grupo.terceros': 'Tiers',
      'grupo.ajustes': 'Réglages',
      'pie.tema': 'Changer de thème',
      'pie.idioma': 'Langue',
      'pie.salir': 'Déconnecter',
    },
    es: {
      'esc.boton': 'Escanear',
      'esc.titulo': 'Escanear con la cámara',
      'esc.aide': 'Presenta el código de barras delante de la cámara.',
      'esc.cerrar': 'Cerrar',
      'esc.buscando': 'Abriendo la cámara…',
      'esc.sinCamara': 'No hay cámara utilizable en este ordenador. El lector USB funciona como antes: escribe el código y pulsa Enter.',
      'esc.sinLector': 'No se encuentra el lector de códigos en esta instalación. El lector USB funciona como antes.',
      'esc.denegado': 'Acceso a la cámara denegado. Autoriza la cámara para pingTaller en Windows y vuelve a intentarlo. El lector USB funciona como antes.',
      'esc.ocupada': 'La cámara está siendo usada por otro programa. Ciérralo y vuelve a intentarlo.',
      'esc.fallo': 'La cámara no ha podido arrancar. El lector USB funciona como antes.',
      'par.caisse': 'Caja',
      'par.caisse.aide': 'El campo de referencia siempre está listo: el lector de códigos escribe el código y valida solo, sin clic ni tecla. Los ajustes de abajo no cambian eso.',
      'par.caja.sonOk': 'Sonido al añadir un artículo al ticket',
      'par.caja.sonError': 'Sonido cuando el código no se encuentra',
      'par.caja.camara': 'Mostrar también el botón de cámara en la caja',
      'par.caja.camara.aide': 'Opcional, apagado por defecto. Solo sirve si no hay lector conectado.',
      'caja.noEncontrado': 'Código de barras desconocido',
      'cli.cliente': 'Cliente',
      'cli.anadir': 'Añadir un cliente',
      'cli.nuevo': 'Cliente nuevo',
      'cli.nombre': 'Nombre',
      'cli.telefono': 'Teléfono',
      'cli.cif': 'CIF / NIF',
      'cli.guardar': 'Guardar y elegir',
      'cli.cancelar': 'Cancelar',
      'cli.vacio': 'Ningún cliente encontrado',
      'cli.faltaNombre': 'El nombre es obligatorio.',
      'caja.buscar': 'Buscar (Enter)',
      'par.compte': 'Cuenta',
      'par.entreprise': 'Empresa',
      'par.apparence': 'Apariencia',
      'par.langue': 'Idioma',
      'par.licence': 'Licencia',
      'par.maj': 'Actualizaciones',
      'par.usuarios': 'Usuarios',
      'par.apropos': 'Acerca de',
      'par.nom': 'Nombre',
      'par.identifiant': 'Identificador',
      'par.rol': 'Rol',
      'par.atelier': 'Taller',
      'par.langueInterface': 'Idioma de la interfaz',
      'par.versionInstalada': 'Versión instalada',
      'par.ultimaVersion': 'Última versión publicada',
      'par.ultimaComprobacion': 'Última comprobación',
      'par.fuente': 'Origen',
      'par.buscar': 'Buscar una actualización',
      'par.instalar': 'Instalar',
      'par.activar': 'Activar',
      'par.usuario': 'Usuario',
      'par.ultimoAcceso': 'Último acceso',
      'par.nuevoUsuario': 'Nuevo usuario',
      'par.crearUsuario': 'Crear el usuario',
      'pie.gestion': 'gestión de taller',
      'grp.accueil': 'ACCESO',
      'grp.espaces': 'ESPACIOS',
      'sec.catalogo': 'Catálogo',
      'sec.ventas': 'Taller y ventas',
      'sec.terceros': 'Terceros',
      'sec.tesoreria': 'Tesorería',
      'sec.analisis': 'Análisis',
      'grp.catalogo': 'CATÁLOGO',
      'grp.ventas': 'TALLER Y VENTAS',
      'grp.terceros': 'TERCEROS',
      'grp.tesoreria': 'TESORERÍA',
      'grp.analisis': 'ANÁLISIS',
      'grp.ajustes': 'AJUSTES',
      'app.actualizar': 'Actualizar',
      'par.diagBoton': 'Diagnóstico',
      'app.caja': 'Caja',
      'app.ventas': 'Detalle de ventas',
      'app.productos': 'Productos',
      'app.categorias': 'Categorías',
      'app.servicios': 'Servicios',
      'app.stock': 'Stock',
      'app.taller': 'Taller',
      'app.facturacion': 'Facturación',
      'app.compras': 'Compras',
      'app.clientes': 'Clientes',
      'app.proveedores': 'Proveedores',
      'app.vendedores': 'Vendedores',
      'app.gastos': 'Gastos',
      'app.fondos': 'Fondos de caja',
      'app.panel': 'Panel',
      'app.empresa': 'Empresa y marca',
      'app.parametros': 'Parámetros',
      'app.licencia': 'Licencia',
      'app.actualizaciones': 'Actualizaciones',
      'app.usuarios': 'Usuarios',
      'grupo.catalogo': 'Catálogo',
      'grupo.terceros': 'Terceros',
      'grupo.ajustes': 'Ajustes',
      'pie.tema': 'Cambiar de tema',
      'pie.idioma': 'Idioma',
      'pie.salir': 'Salir',
    },
  };

  // Español -> francés. La clave es el texto tal cual se ve.
  const FRASES_FR = {
    // --- general
    'Guardar': 'Enregistrer',
    'Guardar ajuste': "Enregistrer l'ajustement",
    'Guardar token': 'Enregistrer le jeton',
    'Guardar compra': "Enregistrer l'achat",
    'Guardar movimiento': 'Enregistrer le mouvement',
    'Cancelar': 'Annuler',
    'Cerrar': 'Fermer',
    'Borrar': 'Supprimer',
    'Quitar': 'Retirer',
    'Editar': 'Modifier',
    'Ver': 'Voir',
    'Artículos': 'Articles',
    'Anuladas': 'Annulées',
    'Descuento': 'Remise',
    'Hoy': "Aujourd'hui",
    'Esta semana': 'Cette semaine',
    'Este mes': 'Ce mois',
    'Personalizado': 'Personnalisé',
    'Tickets y facturas': 'Tickets et factures',
    'Solo tickets': 'Tickets seulement',
    'Solo facturas': 'Factures seulement',
    'Todos los pagos': 'Tous les paiements',
    'Todos los productos': 'Tous les produits',
    'Exportar CSV': 'Exporter en CSV',
    'N.º de ticket o cliente': 'N° de ticket ou client',
    'Ninguna venta en esta selección.': 'Aucune vente dans cette sélection.',
    'pagada': 'payée',
    'pendiente': 'en attente',
    'facturada': 'facturée',
    'anulada': 'annulée',
    'emitida': 'émise',
    'Unidades': 'Unités',
    'Pasar a factura': 'Vers facture',
    'Identificación común de la empresa (Marruecos)': "Identifiant commun de l'entreprise (Maroc)",
    'Registro de comercio': 'Registre de commerce',
    'Identificador fiscal': 'Identifiant fiscal',
    'Impuesto profesional': 'Taxe professionnelle',
    'Afiliación a la CNSS': 'Affiliation à la CNSS',
    'Fecha de inicio': 'Date de début',
    'Fecha de fin': 'Date de fin',
    'Tipo de documento': 'Type de document',
    'Modo de pago': 'Mode de paiement',
    'Nuevo': 'Nouveau',
    'Buscar': 'Rechercher',
    'Buscar producto': 'Rechercher un produit',
    'Cargando…': 'Chargement…',
    'Error': 'Erreur',
    'Total': 'Total',
    'Base': 'Base',
    'IVA': 'TVA',
    'Cliente': 'Client',
    'Fecha': 'Date',
    'Hora': 'Heure',
    'Importe': 'Montant',
    'Importe €': 'Montant €',
    'Acciones': 'Actions',
    'Nombre': 'Nom',
    'Número': 'Numéro',
    'Código': 'Code',
    'Referencia': 'Référence',
    'Referencia / SKU': 'Référence / SKU',
    'Código de barras': 'Code-barres',
    'Marca': 'Marque',
    'Modelo': 'Modèle',
    'Tipo': 'Type',
    'Estado': 'État',
    'Descripción': 'Description',
    'Observaciones': 'Observations',
    'Motivo': 'Motif',
    'Concepto': 'Libellé',
    'Cant.': 'Qté',
    'Precio': 'Prix',
    'Precio €': 'Prix €',
    'Precio de compra €': "Prix d'achat €",
    'Precio de venta €': 'Prix de vente €',
    'PVP': 'Prix de vente',
    'Saldo': 'Solde',
    'Mínimo': 'Minimum',
    'uds': 'u.',
    'sin stock': 'en rupture',
    'bajo': 'bas',
    'Sin datos.': 'Aucune donnée.',
    'Sin resultados.': 'Aucun résultat.',
    'Sin resultados. Prueba con otra búsqueda.': 'Aucun résultat. Essayez une autre recherche.',
    'Todas las categorías': 'Toutes les catégories',
    'Sin categoría': 'Sans catégorie',
    'Todos los estados': 'Tous les états',
    'Contacto': 'Contact',
    'Teléfono': 'Téléphone',
    'Email': 'Email',
    'Dirección': 'Adresse',
    'Ciudad': 'Ville',
    'Provincia': 'Province',
    'Código postal': 'Code postal',
    'Web': 'Site web',
    'Razón social': 'Raison sociale',
    'Nombre comercial': 'Nom commercial',
    'Apellidos': 'Nom de famille',
    'Documento': 'Document',
    'Forma de pago': 'Mode de paiement',
    'Moneda': 'Devise',
    'Tema': 'Thème',
    'Salir': 'Quitter',
    'Cambiar de tema': 'Changer de thème',
    'Français / Español': 'Français / Español',
    'Sin conexión': 'Sans connexion',

    // --- acceso y puesta en marcha
    'Usuario': 'Utilisateur',
    'Contraseña': 'Mot de passe',
    'Entrar': 'Se connecter',
    'Primera puesta en marcha': 'Première installation',
    'Datos del taller y usuario administrador. Todo se puede cambiar después.': "Données de l'atelier et utilisateur administrateur. Tout est modifiable ensuite.",
    'Usuario administrador': 'Utilisateur administrateur',
    'Nombre y apellidos': 'Nom et prénom',
    'Contraseña (mínimo 10 caracteres, letras y números)': 'Mot de passe (10 caractères minimum, lettres et chiffres)',
    'Repetir contraseña': 'Répéter le mot de passe',
    'Crear taller y entrar': "Créer l'atelier et entrer",
    'No se pudo arrancar': 'Impossible de démarrer',

    // --- caja
    'Caja': 'Caisse',
    'Ticket': 'Ticket',
    'Cliente de paso': 'Client de passage',
    'Cobrar': 'Encaisser',
    'Vaciar': 'Vider',
    'Solo bajo mínimo': 'Sous le minimum seulement',
    'Escanea el código de barras o escribe la referencia y pulsa Enter': 'Scannez le code-barres ou saisissez la référence et appuyez sur Entrée',
    'Buscar por nombre, referencia o código de barras': 'Rechercher par nom, référence ou code-barres',
    'Escanea o toca un producto para empezar.': 'Scannez ou touchez un produit pour commencer.',
    'El ticket está vacío.': 'Le ticket est vide.',
    'Código no encontrado:': 'Code introuvable :',
    'Gracias por su confianza': 'Merci de votre confiance',
    'Imprimir': 'Imprimer',
    'Pago': 'Paiement',
    'Contado': 'Comptant',
    'Efectivo': 'Espèces',
    'Tarjeta': 'Carte',
    'Transferencia': 'Virement',
    'Cheque': 'Chèque',
    'Crédito': 'Crédit',

    // --- catálogo
    'Catálogo': 'Catalogue',
    'Productos': 'Produits',
    'Producto': 'Produit',
    'Categorías': 'Catégories',
    'Categoría': 'Catégorie',
    'Servicios': 'Services',
    'Servicio': 'Service',
    'Servicio (p. ej. Mano de obra)': "Service (ex. main d'œuvre)",
    'Añadir categoría': 'Ajouter une catégorie',
    'Añadir servicio': 'Ajouter un service',
    'Nombre de la nueva categoría': 'Nom de la nouvelle catégorie',
    'Nuevo producto': 'Nouveau produit',
    'Editar producto': 'Modifier le produit',
    'Crear producto': 'Créer le produit',
    'Stock inicial': 'Stock initial',
    'Stock mínimo': 'Stock minimum',
    'Ajustar': 'Ajuster',
    'Ajuste de stock ·': 'Ajustement de stock ·',
    'Recuento, rotura, devolución…': 'Inventaire, casse, retour…',
    'Cantidad (positiva entra, negativa sale)': 'Quantité (positive = entrée, négative = sortie)',
    '¿Descatalogar este producto?': 'Retirer ce produit du catalogue ?',
    'Sin productos.': 'Aucun produit.',
    'Sin categorías.': 'Aucune catégorie.',
    'Sin servicios.': 'Aucun service.',

    // --- taller
    'Taller': 'Atelier',
    'Nueva orden': 'Nouvel ordre',
    'Nueva orden de reparación': 'Nouvel ordre de réparation',
    'Orden': 'Ordre',
    'Entrada': 'Entrée',
    'Equipo': 'Appareil',
    'Avería': 'Panne',
    'Avería:': 'Panne :',
    'Intervención:': 'Intervention :',
    'Recibido': 'Reçu',
    'Presupuestado': 'Devisé',
    'Aprobado': 'Approuvé',
    'En curso': 'En cours',
    'Esperando piezas': 'En attente de pièces',
    'Terminado': 'Terminé',
    'Entregado': 'Livré',
    'Facturado': 'Facturé',
    'Anulado': 'Annulé',
    'Anulada desde la ficha': 'Annulé depuis la fiche',
    'Buscar por orden, cliente o matrícula': 'Rechercher par ordre, client ou immatriculation',
    'Fecha de entrada': "Date d'entrée",
    'Tipo de equipo': "Type d'appareil",
    'Número de serie': 'Numéro de série',
    'Lugar de reparación': 'Lieu de réparation',
    'Fecha prevista': 'Date prévue',
    'Fecha de entrega': 'Date de livraison',
    'Anticipo €': 'Acompte €',
    'Avería que trae el cliente': 'Panne signalée par le client',
    'Diagnóstico del taller': "Diagnostic de l'atelier",
    'Intervención realizada': 'Intervention réalisée',
    'En garantía': 'Sous garantie',
    'Fuera de garantía': 'Hors garantie',
    'Trabajo y piezas': 'Travail et pièces',
    'Repuesto': 'Pièce',
    'Mano de obra': "Main d'œuvre",
    'Libre': 'Libre',
    '+ Repuesto': '+ Pièce',
    '+ Mano de obra': "+ Main d'œuvre",
    '+ Línea libre': '+ Ligne libre',
    '· IVA': '· TVA',
    '· Total': '· Total',
    '— elegir repuesto —': '— choisir une pièce —',
    '— elegir servicio —': '— choisir un service —',
    '— sin cliente —': '— sans client —',
    '— elegir proveedor —': '— choisir un fournisseur —',
    'concepto libre': 'texte libre',
    'Facturar': 'Facturer',
    'Anular': 'Annuler',
    '¿Anular la orden': "Annuler l'ordre",
    'Sin órdenes.': 'Aucun ordre.',

    // --- facturación
    'Facturación': 'Facturation',
    'Factura': 'Facture',
    'Venta': 'Vente',
    'Facturar venta pendiente': 'Facturer une vente en attente',
    'Facturar una venta': 'Facturer une vente',
    'Abono a cliente': 'Avoir client',
    'Abonos a clientes': 'Avoirs clients',
    'Sin abonos.': 'Aucun avoir.',
    'Todavía no hay facturas.': 'Pas encore de factures.',
    'No hay ventas pendientes de facturar en los últimos 90 días.': 'Aucune vente à facturer sur les 90 derniers jours.',
    '¿Anular esta factura?': 'Annuler cette facture ?',
    'sin cliente': 'sans client',

    // --- compras
    'Compras': 'Achats',
    'Compra': 'Achat',
    'Nueva compra': 'Nouvel achat',
    'Proveedor': 'Fournisseur',
    'Factura prov.': 'Facture fourn.',
    'Factura del proveedor': 'Facture fournisseur',
    'Albarán': 'Bon de livraison',
    'Líneas': 'Lignes',
    'Líneas (a precio de compra)': "Lignes (au prix d'achat)",
    'Registrar pago': 'Enregistrer le paiement',
    'Anular compra': "Annuler l'achat",
    'Pago a': 'Paiement à',
    'Devolución a proveedor': 'Retour fournisseur',
    'Devoluciones a proveedores': 'Retours fournisseurs',
    'Devolución de cámara': 'Retour de caméra',
    'Pieza defectuosa': 'Pièce défectueuse',
    'Sin devoluciones.': 'Aucun retour.',
    'Todavía no hay compras.': "Pas encore d'achats.",
    'Buscar por proveedor, número o factura del proveedor': 'Rechercher par fournisseur, numéro ou facture fournisseur',
    'Buscar por número o cliente': 'Rechercher par numéro ou client',
    '¿Anular la compra': "Annuler l'achat",
    '? Se retira la entrada de stock.': "? L'entrée de stock sera retirée.",

    // --- terceros
    'Terceros': 'Tiers',
    'Clientes': 'Clients',
    'Nuevo cliente': 'Nouveau client',
    'Ficha del cliente': 'Fiche client',
    'Crear cliente': 'Créer le client',
    'Tipo de cliente': 'Type de client',
    'Empresa': 'Entreprise',
    'Particular': 'Particulier',
    'Profesional': 'Professionnel',
    'Crédito': 'Crédit',
    'Crédito máximo €': 'Crédit maximum €',
    'Buscar por nombre, CIF o teléfono': 'Rechercher par nom, CIF ou téléphone',
    'Sin clientes.': 'Aucun client.',
    '¿Quitar este cliente de la lista?': 'Retirer ce client de la liste ?',
    'Proveedores': 'Fournisseurs',
    'Nuevo proveedor': 'Nouveau fournisseur',
    'Ficha del proveedor': 'Fiche fournisseur',
    'Crear proveedor': 'Créer le fournisseur',
    'Buscar proveedor por nombre o CIF': 'Rechercher un fournisseur par nom ou CIF',
    'Sin proveedores.': 'Aucun fournisseur.',
    '¿Quitar este proveedor de la lista?': 'Retirer ce fournisseur de la liste ?',
    'Vendedores': 'Vendeurs',
    'Vendedor': 'Vendeur',
    'Nuevo vendedor': 'Nouveau vendeur',
    'Ficha del vendedor': 'Fiche vendeur',
    'Crear vendedor': 'Créer le vendeur',
    'Ventas': 'Ventes',
    'Activo': 'Actif',
    'Inactivo': 'Inactif',
    'Sin vendedores.': 'Aucun vendeur.',
    '¿Quitar este vendedor?': 'Retirer ce vendeur ?',

    // --- gastos y caja
    'Gastos': 'Dépenses',
    'Gasto': 'Dépense',
    'Nuevo gasto': 'Nouvelle dépense',
    'Editar gasto': 'Modifier la dépense',
    'Registrar gasto': "Enregistrer la dépense",
    'Desde': 'Du',
    'Hasta': 'Au',
    'Sin gastos en este periodo.': 'Aucune dépense sur cette période.',
    'Total del periodo:': 'Total de la période :',
    'sin token (no hace falta)': 'sans jeton (pas nécessaire)',
    ', un repositorio público que solo contiene los ejecutables: no hace falta configurar nada.': ', un dépôt public qui ne contient que les exécutables : rien à configurer.',
    'Este campo solo sirve si algún día ese repositorio vuelve a ser privado.': 'Ce champ ne sert que si un jour ce dépôt redevenait privé.',
    'última versión publicada': 'dernière version publiée',
    'Estás en la última versión': 'Vous avez la dernière version',
    'No hay nada que actualizar.': 'Rien à mettre à jour.',
    'Pulsa Descargar.': 'Cliquez sur Télécharger.',
    'Pulsa Actualizar y reiniciar.': 'Cliquez sur Mettre à jour et redémarrer.',
    'GitHub respondió con un error': 'GitHub a répondu avec une erreur',
    'El repositorio de actualizaciones no es accesible (¿ha vuelto a ser privado?). Si es así, pega un token de solo lectura abajo.': "Le dépôt des mises à jour est inaccessible (redevenu privé ?). Si c'est le cas, collez un jeton en lecture seule ci-dessous.",
    'El token guardado no vale o ha caducado. Bórralo abajo y vuelve a comprobar: con el repositorio público no hace falta.': "Le jeton enregistré n'est plus valable ou a expiré. Effacez-le ci-dessous et revérifiez : avec le dépôt public il n'est pas nécessaire.", 
    '¿Quitar este gasto?': 'Retirer cette dépense ?',
    'Fondos de caja': 'Fonds de caisse',
    'Nuevo movimiento': 'Nouveau mouvement',
    'Nuevo movimiento de caja': 'Nouveau mouvement de caisse',
    'Ingreso': 'Entrée',
    'Retiro': 'Retrait',
    'Fondo': 'Fonds',
    'Cierre': 'Clôture',
    'Entradas': 'Entrées',
    'Salidas': 'Sorties',
    'Sin movimientos en este periodo.': 'Aucun mouvement sur cette période.',
    '¿Quitar este movimiento de caja?': 'Retirer ce mouvement de caisse ?',

    // --- panel
    'Panel': 'Tableau de bord',
    'Ventas hoy': 'Ventes du jour',
    'Total hoy': 'Total du jour',
    'Ticket medio': 'Ticket moyen',
    'Productos bajo mínimo': 'Produits sous le minimum',
    'Productos activos': 'Produits actifs',
    'Últimas ventas de hoy': 'Dernières ventes du jour',
    'Todavía no hay ventas hoy.': "Pas encore de ventes aujourd'hui.",

    // --- ajustes
    'Ajustes': 'Réglages',
    'Empresa y marca': 'Entreprise et marque',
    'Datos del taller': "Données de l'atelier",
    'Marca blanca': 'Marque blanche',
    'Color principal': 'Couleur principale',
    'Color secundario': 'Couleur secondaire',
    'Turquesa': 'Turquoise',
    'Grafito': 'Graphite',
    'Arena': 'Sable',
    'Logotipo (imagen pequeña, se guarda en la base de datos)': 'Logo (petite image, enregistrée dans la base de données)',
    'Pie de factura / ticket': 'Pied de facture / ticket',
    'El logotipo debe pesar menos de 300 KB.': 'Le logo doit faire moins de 300 Ko.',
    'Guardado.': 'Enregistré.',
    'Licencia': 'Licence',
    'Estado de la licencia': 'État de la licence',
    'Activar': 'Activer',
    'La clave se emite con': "La clé s'émet avec",
    'y funciona sin conexión.': 'et fonctionne sans connexion.',
    'Válida': 'Valide',
    'Caduca pronto': 'Expire bientôt',
    'Caducada': 'Expirée',
    'Versión instalada': 'Version installée',
    'Comprobar si hay nueva versión': "Vérifier s'il y a une nouvelle version",
    'Descargar': 'Télécharger',
    'Actualizar y reiniciar': 'Mettre à jour et redémarrer',
    'Acceso al repositorio (opcional)': 'Accès au dépôt (facultatif)',
    'Las actualizaciones se publican en': 'Les mises à jour sont publiées dans',
    'Token': 'Jeton',
    'Actualizaciones': 'Mises à jour',
    'Actualizaciones:': 'Mises à jour :',
    'Última comprobación:': 'Dernière vérification :',
    'Comprobando…': 'Vérification…',
    'Descargando…': 'Téléchargement…',
    'Descargada la versión': 'Version téléchargée',
    'Estás en la última versión (': 'Vous avez la dernière version (',
    '). No hay nada que actualizar.': '). Rien à mettre à jour.',
    'Hay una versión nueva:': 'Une nouvelle version est disponible :',
    '. Pulsa Descargar.': '. Cliquez sur Télécharger.',
    'MB). Pulsa Actualizar y reiniciar.': 'Mo). Cliquez sur Mettre à jour et redémarrer.',
    'Aplicando la actualización…': 'Application de la mise à jour…',
    'Actualización en marcha: la ventana se cerrará y se abrirá sola en unos segundos.': 'Mise à jour en cours : la fenêtre va se fermer et se rouvrir dans quelques secondes.',
    'Se cerrará pingTaller, se instalará la versión nueva y se volverá a abrir. ¿Seguir?': 'pingTaller va se fermer, la nouvelle version sera installée et le programme se rouvrira. Continuer ?',
    'No se pudo comprobar la actualización.': 'Impossible de vérifier la mise à jour.',
    'El acceso funciona, pero el repositorio todavía no tiene ninguna versión publicada.': "L'accès fonctionne, mais le dépôt n'a encore aucune version publiée.",
    'No hay conexión con GitHub. Comprueba internet e inténtalo otra vez.': 'Pas de connexion à GitHub. Vérifiez internet et réessayez.',
    'GitHub respondió con un error (': 'GitHub a répondu avec une erreur (',
    'versión de escritorio': 'version bureau',
    'versión servidor': 'version serveur',
    'Token guardado.': 'Jeton enregistré.',
    'Token borrado.': 'Jeton supprimé.',
    'Usuarios': 'Utilisateurs',
    'Rol': 'Rôle',
    'Último acceso': 'Dernière connexion',
    'Nuevo usuario': 'Nouvel utilisateur',
    'Crear usuario': 'Créer l\'utilisateur',
    'Usuario creado.': 'Utilisateur créé.',
    'Almacén': 'Stock',
    'Contabilidad': 'Comptabilité',
    'Administrador': 'Administrateur',
    'Las contraseñas no coinciden.': 'Les mots de passe ne correspondent pas.',
    '· gestión de taller (catálogo, caja y órdenes). Marca del taller:': "· gestion d'atelier (catalogue, caisse et ordres). Marque de l'atelier :",
    '· gestión de taller ·': '· gestion d\'atelier ·',
    '. Los datos de demostración se pueden borrar desde la carpeta de datos.': '. Les données de démonstration peuvent être supprimées depuis le dossier de données.',
  };

  const IDIOMAS = ['fr', 'es'];
  const SALTAR = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA']);
  const ATRIBUTOS = ['placeholder', 'title', 'aria-label'];
  const ORIGINALES = new WeakMap();
  const ORIGINALES_ATRIB = new WeakMap();

  function idiomaGuardado() {
    let guardado = null;
    try { guardado = localStorage.getItem('ptIdioma'); } catch { guardado = null; }
    return IDIOMAS.includes(guardado) ? guardado : 'fr';
  }

  let actual = idiomaGuardado();

  function t(clave, alterno) {
    const tabla = TEXTOS[actual] || TEXTOS.fr;
    if (tabla[clave] != null) return tabla[clave];
    if (TEXTOS.es[clave] != null) return TEXTOS.es[clave];
    return alterno != null ? alterno : clave;
  }

  // ---------------------------------------------------------------- traducción del DOM
  function traducirNodoTexto(nodo) {
    const original = ORIGINALES.has(nodo) ? ORIGINALES.get(nodo) : nodo.nodeValue;
    if (actual === 'es') {
      if (ORIGINALES.has(nodo) && nodo.nodeValue !== original) nodo.nodeValue = original;
      return;
    }
    const limpio = original.trim();
    if (!limpio) return;
    const fr = FRASES_FR[limpio];
    if (!fr) return;
    if (!ORIGINALES.has(nodo)) ORIGINALES.set(nodo, original);
    const antes = original.slice(0, original.indexOf(limpio));
    const despues = original.slice(original.indexOf(limpio) + limpio.length);
    const nuevo = antes + fr + despues;
    if (nodo.nodeValue !== nuevo) nodo.nodeValue = nuevo;
  }

  function traducirAtributos(el) {
    if (!el.getAttribute) return;
    let guardados = ORIGINALES_ATRIB.get(el);
    ATRIBUTOS.forEach((nombre) => {
      const valor = el.getAttribute(nombre);
      if (valor == null) return;
      if (!guardados) { guardados = {}; ORIGINALES_ATRIB.set(el, guardados); }
      if (guardados[nombre] == null) guardados[nombre] = valor;
      const original = guardados[nombre];
      if (actual === 'es') {
        if (valor !== original) el.setAttribute(nombre, original);
        return;
      }
      const fr = FRASES_FR[original.trim()];
      if (!fr) return;
      if (valor !== fr) el.setAttribute(nombre, fr);
    });
  }

  function recorrer(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { traducirNodoTexto(raiz); return; }
    if (raiz.nodeType !== 1) return;
    if (SALTAR.has(raiz.tagName)) return;
    traducirAtributos(raiz);
    const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = paseo.nextNode();
    while (n) {
      if (n.nodeType === 3) traducirNodoTexto(n);
      else if (n.nodeType === 1 && !SALTAR.has(n.tagName)) traducirAtributos(n);
      n = paseo.nextNode();
    }
  }

  function traducirDom(raiz) {
    if (typeof document === 'undefined') return;
    if (observador) observador.disconnect();
    recorrer(raiz || document.body);
    observar();
  }

  let observador = null;
  let pendiente = null;
  function observar() {
    if (!observador || !document.body) return;
    observador.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  }

  function arrancarObservador() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    observador = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = setTimeout(() => { pendiente = null; traducirDom(document.body); }, 30);
    });
    observar();
  }

  function aplicarIdioma() {
    document.documentElement.lang = actual;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      // La etiqueta vive en un <span> cuando el elemento lleva icono: no borrarlo.
      const hueco = el.querySelector(':scope > span') || el.querySelector(':scope > b');
      const destino = hueco || el;
      if (!destino.dataset.esOriginal) destino.dataset.esOriginal = destino.textContent;
      destino.textContent = t(el.dataset.i18n, destino.dataset.esOriginal);
    });
    document.querySelectorAll('[data-i18n-titulo]').forEach((el) => {
      if (!el.dataset.esOriginalTitulo) el.dataset.esOriginalTitulo = el.title;
      el.title = t(el.dataset.i18nTitulo, el.dataset.esOriginalTitulo);
    });
    const boton = document.getElementById('btn-idioma');
    if (boton) { boton.textContent = actual === 'fr' ? 'FR' : 'ES'; boton.title = actual === 'fr' ? 'Français (cliquer pour español)' : 'Español (clic para francés)'; }
    traducirDom(document.body);
    document.dispatchEvent(new CustomEvent('idioma-cambiado', { detail: { idioma: actual } }));
  }

  function ponerIdioma(nuevo) {
    actual = IDIOMAS.includes(nuevo) ? nuevo : 'fr';
    try { localStorage.setItem('ptIdioma', actual); } catch { /* sin almacenamiento */ }
    aplicarIdioma();
  }

  window.PT = window.PT || {};
  window.PT.t = t;
  window.PT.idioma = () => actual;
  window.PT.ponerIdioma = ponerIdioma;
  window.PT.aplicarIdioma = aplicarIdioma;
  window.PT.traducirDom = traducirDom;
  window.PT.IDIOMAS = IDIOMAS;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancarObservador);
  else arrancarObservador();
})();

