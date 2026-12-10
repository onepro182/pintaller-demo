// pingTaller: interfaz (sin dependencias, sin scripts en línea por la CSP del servidor).
'use strict';

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));
const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (cent) => (Number(cent || 0) / 100).toFixed(2).replace('.', ',') + ' €';
const aCent = (txt) => {
  const t = String(txt || '').replace(/\s|€/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

const ESTADO = { empresa: null, usuario: null, licencia: null, version: '' };
const CATALOGO = { productos: [], categorias: [], servicios: [], iva: [], modos: [], clientes: [], proveedores: [] };
let VERSION_PT = '';
let CARRITO = [];

// ------------------------------------------------------------------ red
async function api(ruta, opciones = {}) {
  const o = { credentials: 'same-origin', ...opciones, headers: { 'Content-Type': 'application/json', 'x-requested-with': 'pingtaller', ...(opciones.headers || {}) } };
  if (o.body && typeof o.body !== 'string') o.body = JSON.stringify(o.body);
  let r;
  try { r = await fetch(ruta, o); }
  catch (e) {
    const err = new Error('serveur injoignable (' + ((e && e.message) || e) + ')');
    err.ruta = ruta; err.status = 0; throw err;
  }
  const txt = await r.text();
  let datos = {};
  try { datos = txt ? JSON.parse(txt) : {}; } catch { datos = { error: txt }; }
  if (!r.ok) {
    const err = new Error(datos.error || 'Error ' + r.status);
    err.ruta = ruta; err.status = r.status; throw err;
  }
  // Cualquier alta, cambio o borrado refresca la lista y el buscador por sí
  // solo: un producto creado a mano se encuentra en la caja sin recargar nada.
  const metodo = String(o.method || 'GET').toUpperCase();
  // La comprobación de actualizaciones es un POST, pero no cambia ningún dato de
  // la aplicación: si disparase un refresco, el refresco volvería a pintar la
  // pantalla de ajustes, que vuelve a comprobar, y así sin fin. Ese bucle era el
  // que dejaba el botón Instalar sin efecto: borraba el mensaje en el mismo
  // instante en que aparecía.
  const esActualizacion = /^\/api\/actualizacion/.test(ruta);
  if (metodo !== 'GET' && !esActualizacion && !/^\/api\/(login|setup|estado)/.test(ruta)) refrescarTrasCambio();
  return datos;
}

// Cargas de cada vista, en un solo sitio: las usan la navegación y el refresco.
// Las cargas se resuelven al llamarlas, no al cargar el fichero: facturación y
// compras viven en taller.js, que se carga después de este archivo.
function mapaCargas() {
  return { caja: pintarCaja, productos: pintarProductos, categorias: pintarCategorias, servicios: pintarServicios, stock: pintarStock, taller: pintarTaller, ventas: (typeof pintarVentas === 'function' ? pintarVentas : null), facturacion: (typeof pintarFacturacion === 'function' ? pintarFacturacion : null), compras: (typeof pintarCompras === 'function' ? pintarCompras : null), clientes: pintarClientes, proveedores: pintarProveedores, vendedores: pintarVendedores, gastos: pintarGastos, fondos: pintarFondos, panel: pintarPanel, empresa: pintarEmpresa, parametros: pintarParametros };
}
function cargarVista(v) {
  const f = mapaCargas()[v];
  return f ? f() : Promise.resolve();
}
function vistaActual() { const v = location.hash.slice(1); return v || 'caja'; }
let refrescoPendiente = null;
function refrescarTrasCambio() {
  clearTimeout(refrescoPendiente);
  refrescoPendiente = setTimeout(() => { refrescarAhora().catch(() => {}); }, 120);
}
const ESPERA_MAX = 6000; // ms : au-delà, on arrête la toupie et on le dit

// Un délai dur : une requête qui ne répond jamais ne doit pas laisser la toupie
// tourner indéfiniment. Au-delà, on abandonne et la ligne explique pourquoi.
function conPlazo(promesa, ms, etiqueta) {
  let reloj = null;
  const limite = new Promise((_ok, mal) => {
    reloj = setTimeout(() => mal(new Error('délai dépassé (' + Math.round(ms / 1000) + ' s) · ' + etiqueta)), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}

function horaCorta() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

// Ligne gardée à l'écran : heure du dernier rafraîchissement et ce qui a été lu.
let ULTIMO_CONTEO = null;

function plural(n, uno, varios) { return Math.abs(n) === 1 ? uno : varios; }

function marcarActualizado(borrados) {
  const el = lineaActualizacion();
  const prod = (CATALOGO.productos || []).length;
  const cli = (CATALOGO.clientes || []).length;
  // Ce qui a changé depuis le rafraîchissement précédent, en clair : sans ça un
  // écran identique passe pour un bouton qui ne fait rien.
  let cambio = '';
  if (borrados && borrados.length) {
    // Le bouton a effacé un filtre : on le dit, pour que la grille complète qui
    // revient soit lue comme un choix et non comme un caprice.
    cambio = ' · filtre effacé (' + borrados.join(', ') + ')';
  } else if (ULTIMO_CONTEO) {
    const dp = prod - ULTIMO_CONTEO.prod;
    const dc = cli - ULTIMO_CONTEO.cli;
    const partes = [];
    if (dp) partes.push((dp > 0 ? '+' : '') + dp + ' ' + plural(dp, 'produit', 'produits'));
    if (dc) partes.push((dc > 0 ? '+' : '') + dc + ' ' + plural(dc, 'client', 'clients'));
    cambio = partes.length ? ' · ' + partes.join(' · ') : ' · aucun changement';
  }
  ULTIMO_CONTEO = { prod, cli };
  el.textContent = 'Actualisé à ' + horaCorta() + ' · ' + prod + ' produits · ' + cli + ' clients' + cambio +
    (typeof VERSION_PT !== 'undefined' && VERSION_PT ? ' · v' + VERSION_PT : '');
  el.classList.remove('fallo');
  el.classList.add('hecho');
}

function textoError(e) {
  if (!e) return 'erreur inconnue';
  const partes = [];
  if (e.ruta) partes.push(e.ruta);
  partes.push((e && e.message) || String(e));
  if (e && e.status) partes.push('HTTP ' + e.status);
  return partes.join(' · ');
}

// La ligne sous la barre de recherche : preuve du succès ou du vrai motif d'échec.
// Elle est créée si l'ancienne page ne la connaît pas (mise à jour partielle).
function lineaActualizacion() {
  let el = $('#ultima-actualizacion');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'ultima-actualizacion';
  el.className = 'ult-act';
  el.setAttribute('aria-live', 'polite');
  const fila = document.querySelector('.fila-caja');
  if (fila && fila.parentNode) fila.parentNode.insertBefore(el, fila.nextSibling);
  else document.body.appendChild(el);
  return el;
}

function mostrarFallo(texto) {
  const el = lineaActualizacion();
  el.textContent = 'Échec du rafraîchissement · ' + texto;
  el.classList.remove('hecho');
  el.classList.add('fallo');
}

// Actualiser est aussi une remise à zéro : champ vidé, catégorie sur « toutes »,
// grille complète. Le rafraîchissement automatique, lui, ne touche à rien de ce
// que l'utilisateur est en train de taper.
let refrescando = false;
async function refrescarAhora(opciones) {
  // Un solo refresco a la vez: dos refrescos solapados se repintaban el uno al
  // otro y la pantalla no llegaba a quedarse quieta.
  if (refrescando) return;
  refrescando = true;
  try { return await refrescarAhoraInterno(opciones); } finally { refrescando = false; }
}

async function refrescarAhoraInterno(opciones) {
  const limpiar = !!(opciones && opciones.limpiar);
  const borrados = [];
  if (limpiar) {
    const campo = $('#escaneo');
    if (campo && String(campo.value || '')) { campo.value = ''; borrados.push('recherche'); }
    const sel = $('#caja-categoria');
    if (sel && String(sel.value || '')) { sel.value = ''; borrados.push('catégorie'); }
  }
  const fallos = [];
  try { await cargarCatalogo(); } catch (e) { fallos.push('catalogue: ' + textoError(e)); }
  try { await cargarVista(vistaActual()); } catch (e) { fallos.push('vue ' + vistaActual() + ': ' + textoError(e)); }
  if (fallos.length) throw new Error(fallos.join(' · '));
  if (limpiar) { try { pintarCaja(); } catch { /* la vue se redessine seule */ } }
  marcarActualizado(borrados);
}

// Les deux boutons de rafraîchissement : toupie pendant le travail, ligne de
// preuve à la fin. La classe « girando » fait tourner l'icône.
function conGiro(boton, fn) {
  return async () => {
    if (!boton || boton.disabled) return;
    boton.disabled = true;
    boton.classList.add('girando');
    const t0 = Date.now();
    try {
      await conPlazo(fn(), ESPERA_MAX, 'rafraîchissement');
      // Un rafraîchissement local dure 50 ms : sans plancher, la toupie ne se
      // voit pas. On la garde ~0,45 s pour que le clic ait une preuve visuelle.
      const reste = 450 - (Date.now() - t0);
      if (reste > 0) await new Promise((r) => setTimeout(r, reste));
    } catch (e) {
      mostrarFallo(textoError(e));
      try { console.error('rafraîchissement: ' + textoError(e)); } catch { /* nada */ }
    } finally {
      boton.classList.remove('girando');
      boton.classList.add('ok');
      setTimeout(() => boton.classList.remove('ok'), 1200);
      boton.disabled = false;
    }
  };
}

// Un error de JavaScript en cualquier punto deja rastro visible en la misma
// línea, en vez de morir en la consola de una ventana sin consola.
window.addEventListener('error', (ev) => {
  try {
    const m = (ev && ev.message) || 'erreur inconnue';
    if (/ResizeObserver/.test(m)) return;
    mostrarFallo(m + (ev && ev.filename ? ' · ' + String(ev.filename).split('/').pop() : ''));
  } catch { /* nada */ }
});
window.addEventListener('unhandledrejection', (ev) => {
  try {
    const r = ev && ev.reason;
    mostrarFallo(textoError(r));
  } catch { /* nada */ }
});

// ------------------------------------------------------------------ arranque
// La fenêtre est créée par le programme installé, qui ne se met pas à jour ;
// la page, elle, se met à jour. Elle redemande donc le plein écran au démarrage
// et note le résultat. C'est ce qui permet de corriger la fenêtre sans nouvel exe.
async function aplicarPleinEcran() {
  const v = window.pingTallerVentana;
  if (!v || !v.maximizar) return null;
  try {
    const r = await v.maximizar();
    return r;
  } catch { return null; }
}

async function arrancar() {
  // Carte complète des modules (inventaire GESTION_TALLER) : menu + pages.
  if (window.PT_PLAN) { window.PT_PLAN.construir(); window.PT_PLAN.idioma((window.PT && window.PT.idioma) || 'fr'); }
  try {
    const est = await api('/api/estado');
    ESTADO.licencia = est.licencia;
    ESTADO.empresa = est.empresa;
    ESTADO.version = est.version;
    VERSION_PT = est.version || '';
    document.title = est.producto || 'pingTaller';
    if (!est.configurado) return mostrarSetup(est);
    if (!est.usuario) return mostrarLogin(est);
    ESTADO.usuario = est.usuario;
    await entrarEnApp();
  } catch (e) {
    $('#carga').innerHTML = '<div class="marca-carga"><h1>No se pudo arrancar</h1><p class="tenue">' + esc(e.message) + '</p></div>';
  }
}

function mostrarLogin(est) {
  $('#carga').classList.add('oculto');
  $('#acceso').classList.remove('oculto');
  $('#form-login').classList.remove('oculto');
  $('#nombre-login').textContent = est.producto || 'pingTaller';
  $('#empresa-login').textContent = (est.empresa && est.empresa.nombre) || '';
  pintarLogo(est.empresa);
}

function mostrarSetup(est) {
  $('#carga').classList.add('oculto');
  $('#acceso').classList.remove('oculto');
  $('#form-setup').classList.remove('oculto');
  const f = $('#form-setup');
  f.nombre_empresa.value = '';
  f.usuario.value = 'admin';
  pintarLogo(null);
}

function pintarLogo(empresa) {
  // Con logotipo propio del taller se sustituyen los lockups de pingTaller.
  const propio = $('#lockup-propio');
  const claro = $('#lockup-claro');
  const oscuro = $('#lockup-oscuro');
  if (!propio) return;
  if (empresa && empresa.logo) {
    propio.src = empresa.logo;
    propio.classList.remove('oculto');
    claro.classList.add('oculto');
    oscuro.classList.add('oculto');
  } else {
    propio.classList.add('oculto');
    claro.classList.remove('oculto');
    oscuro.classList.remove('oculto');
  }
}

// Mezcla un color con blanco: el color de marca tiene que leerse sobre fondo oscuro.
function aclararColor(hex, factor) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const mezcla = (c) => Math.round(c + (255 - c) * factor);
  return '#' + [mezcla((n >> 16) & 255), mezcla((n >> 8) & 255), mezcla(n & 255)]
    .map((c) => c.toString(16).padStart(2, '0')).join('');
}

function aplicarMarca(empresa) {
  const html = document.documentElement;
  if (!empresa) return;
  if (empresa.color_primario) {
    // El color del taller manda, pero en los temas oscuros se aclara para que se lea.
    const claro = ['atelier', 'papier', 'societe', 'ivoire', 'classique'].includes(html.dataset.theme);
    const acento = claro ? empresa.color_primario : (aclararColor(empresa.color_primario, .45) || empresa.color_primario);
    html.style.setProperty('--primario', empresa.color_primario);
    html.style.setProperty('--acc', acento);
    html.style.setProperty('--acc-glow', acento + '66');
  }
  if (empresa.color_secundario) {
    html.style.setProperty('--secundario', empresa.color_secundario);
    html.style.setProperty('--warn', empresa.color_secundario);
  }
  const EQUIV = { turquesa: 'turquoise', grafito: 'aurore', arena: 'atelier' };
  const guardado = localStorage.getItem('ptTema');
  const delTaller = EQUIV[empresa.tema] || empresa.tema;
  html.dataset.theme = guardado || delTaller || 'classique';
  const na = $('#nombre-app'); if (na) na.textContent = 'pingTaller';
  const ea = $('#empresa-app'); if (ea) ea.textContent = empresa.nombre || '';
  pintarLogo(empresa);
}

async function entrarEnApp() {
  ESTADO.empresa = await api('/api/empresa');
  ESTADO.licencia = await api('/api/licencia');
  aplicarMarca(ESTADO.empresa);
  $('#acceso').classList.add('oculto');
  $('#carga').classList.add('oculto');
  $('#app').classList.remove('oculto');
  $('#usuario-chip').textContent = ESTADO.usuario.nombre + ' · ' + ESTADO.usuario.rol;
  const partes = String(ESTADO.usuario.nombre || '').trim().split(/\s+/);
  const av = $('#av-user'); if (av) av.textContent = (partes[0] || '?')[0] + ((partes[1] || '')[0] || '');
  const un = $('#usuario-nombre'); if (un) un.textContent = ESTADO.usuario.nombre || '';
  const ur = $('#usuario-rol'); if (ur) ur.textContent = ESTADO.usuario.rol || '';
  const eb = $('#empresa-badge'); if (eb) eb.textContent = (ESTADO.empresa && ESTADO.empresa.nombre) || '';
  const pe = $('#pie-empresa'); if (pe) pe.textContent = (ESTADO.empresa && ESTADO.empresa.nombre) || '';
  const pv = $('#pie-version'); if (pv) pv.textContent = 'v' + (ESTADO.version || '');
  const px = $('#pie-exe');
  if (px) {
    api('/api/estado').then((e) => {
      const exe = (e.rutas && e.rutas.exe) || '';
      px.textContent = exe || '';
      px.title = exe;
    }).catch(() => {});
  }
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#cta-nombre', ESTADO.usuario.nombre || '—');
  set('#cta-usuario', ESTADO.usuario.usuario || '—');
  set('#cta-rol', ESTADO.usuario.rol || '—');
  set('#cta-empresa', (ESTADO.empresa && ESTADO.empresa.nombre) || '—');
  set('#cta-idioma', (window.PT && window.PT.idioma() === 'es') ? 'Español' : 'Français');
  set('#idioma-actual', (window.PT && window.PT.idioma() === 'es') ? 'Español' : 'Français');
  set('#psec-version', 'Version installée : v' + (ESTADO.version || ''));
  const btnDiag = $('#btn-diag');
  if (btnDiag && !btnDiag.dataset.listo) {
    btnDiag.dataset.listo = '1';
    btnDiag.addEventListener('click', async () => {
      const dg = $('#diag-arranque');
      if (!dg) return;
      dg.textContent = 'Mesure en cours…';
      const v = window.pingTallerVentana;
      if (v && v.diagnostico) {
        try {
          const d = await v.diagnostico();
          const m = d.medidas || {};
          const b = m.bounds || {};
          const a = m.area || {};
          dg.textContent = (d.texto || '') +
            '\n— mesure à la demande —' +
            '\nZone de travail : ' + (a.width || '?') + 'x' + (a.height || '?') + ' en ' + (a.x || 0) + ',' + (a.y || 0) +
            '\nFenêtre : ' + (b.width || '?') + 'x' + (b.height || '?') + ' en ' + (b.x || 0) + ',' + (b.y || 0) +
            '\nMaximisée : ' + (m.maximized ? 'oui' : 'non') +
            '\nExécutable : ' + ((d.rutas && d.rutas.exe) || '?') +
            '\nCode chargé : ' + ((d.rutas && d.rutas.codigo) || '?') +
            '\nDossier de mise à jour : ' + ((d.rutas && d.rutas.updates) || '?');
          return;
        } catch (e) { /* sigue con el diagnóstico del servidor */ }
      }
      try {
        const e = await api('/api/estado');
        dg.textContent = (e.diagnostico && e.diagnostico.texto) || 'Diagnostic indisponible';
      } catch (err) { dg.textContent = 'Diagnostic indisponible : ' + err.message; }
    });
  }
  api('/api/estado').then((e) => {
    const dg = $('#diag-arranque');
    if (!dg) return;
    const d = e.diagnostico || {};
    const r = d.rutas || {};
    const lu = (r.leidas && r.leidas.length) ? '\nFichier lu : ' + r.leidas.join(' , ') : '';
    const no = (r.fallos && r.fallos.length) ? '\nNon lisible : ' + r.fallos.join(' , ') : '';
    if (d.texto) { dg.textContent = d.texto + lu + no; return; }
    dg.textContent = 'Diagnostic indisponible : ' + (d.error || 'inconnu') +
      '\nDossier de données : ' + (r.datos || '?') +
      '\nDossier courant : ' + (r.cwd || '?') +
      '\nExécutable : ' + (r.exe || '?') +
      '\nCode chargé : ' + (r.appDir || '?') + no;
  }).catch((err) => {
    const dg = $('#diag-arranque');
    if (dg) dg.textContent = 'Diagnostic illisible : ' + (err && err.message ? err.message : 'erreur inconnue');
  });
  set('#psec-licencia', $('#licencia-pill') ? $('#licencia-pill').textContent : '—');
  pintarLicencia();
  await cargarCatalogo();
  irA(location.hash.slice(1) || 'caja');
  aplicarPleinEcran();
}

function pintarLicencia() {
  const l = ESTADO.licencia || {};
  const pill = $('#licencia-pill');
  const mapa = { ok: ['Licencia ' + (l.tipo || ''), ''], aviso: ['Licencia caduca en ' + (l.dias_restantes ?? '?') + ' días', 'aviso'], bloqueada: ['Licencia caducada', 'error'] };
  const [texto, clase] = mapa[l.estado] || ['Licencia ?', 'aviso'];
  pill.textContent = texto;
  pill.className = 'badge ' + clase;
}

// ------------------------------------------------------------------ navegación
function irA(vista) {
  const validas = $$('#vistas .vista').map((s) => s.dataset.vista);
  if (!validas.includes(vista)) vista = 'caja';
  $$('#vistas .vista').forEach((s) => s.classList.toggle('oculto', s.dataset.vista !== vista));
  $$('#menu a').forEach((a) => a.classList.toggle('activo', a.dataset.vista === vista));
  $('#titulo-vista').textContent = (window.PT_PLAN && window.PT_PLAN.titulo(vista)) || (window.PT && window.PT.t('app.' + vista)) || 'pingTaller';
  // Como en RH CONNECT: el grupo del elemento activo se abre y su cabecera
  // queda marcada; los demás se cierran.
  // Tous les groupes restent ouverts : il veut voir la carte entière d'un coup.
  // Le groupe de la page active est seulement mis en évidence.
  $$('#menu .sg').forEach((sg) => {
    const dentro = !!sg.querySelector('a[data-vista="' + vista + '"]');
    sg.classList.add('open');
    const h = sg.querySelector('.sgh'); if (h) h.classList.toggle('on', dentro);
  });
  if (vista === 'caja') setTimeout(enfocarEscaneo, 60);
  cargarVista(vista).catch((e) => console.error(e));
}

// ------------------------------------------------------------------ catálogo
async function cargarCatalogo() {
  const [productos, categorias, servicios, iva, modos] = await Promise.all([
    api('/api/productos'), api('/api/categorias'), api('/api/servicios'), api('/api/iva'), api('/api/modos-pago'),
  ]);
  CATALOGO.productos = productos;
  CATALOGO.categorias = categorias;
  CATALOGO.servicios = servicios;
  CATALOGO.iva = iva;
  CATALOGO.modos = modos;
  const opciones = (sel, primero) => {
    const el = $(sel);
    if (!el) return;
    const valor = el.value;
    el.innerHTML = '<option value="">' + primero + '</option>' + categorias.map((c) => '<option value="' + c.id + '">' + esc(c.nombre) + '</option>').join('');
    el.value = valor;
  };
  opciones('#caja-categoria', 'Todas las categorías');
  opciones('#prod-categoria', 'Todas las categorías');
  CATALOGO.clientes = await api('/api/clientes').catch(() => []);
  CATALOGO.proveedores = await api('/api/proveedores').catch(() => []);
  prepararSelectorCliente();
  const modo = $('#caja-modo');
  if (modo && !modo.dataset.cargado) {
    modo.innerHTML = modos.map((m) => '<option value="' + m.id + '">' + esc(m.nombre) + '</option>').join('');
    modo.dataset.cargado = '1';
  }
}

// ------------------------------------------------------------------ caja
// Comparaison sans accents ni majuscules ni espaces : « Aceite », « aceite » et
// « ACEITE » se valent, et un code-barre se cherche par n'importe quel morceau.
function normalizarBusqueda(t) {
  return String(t == null ? '' : t)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[\s\-_./]/g, '');
}

function productosFiltrados() {
  const cat = $('#caja-categoria').value;
  const q = normalizarBusqueda($('#escaneo').value);
  return CATALOGO.productos.filter((p) => {
    if (cat && String(p.categoria_id) !== cat) return false;
    if (!q) return true;
    return [p.nombre, p.referencia, p.codigo_barras, p.categoria].some((v) => normalizarBusqueda(v).includes(q));
  });
}

// Quand rien ne correspond : on propose les codes les plus proches, pour que la
// personne voie tout de suite ce qui existe au lieu d'un « aucun résultat » sec.
function sugerenciasCaja(q) {
  const n = normalizarBusqueda(q);
  if (!n) return [];
  const puntuar = (p) => {
    const campos = [p.codigo_barras, p.referencia, p.nombre].map(normalizarBusqueda);
    let mejor = 0;
    for (const c of campos) {
      if (!c) continue;
      for (let i = 0; i < n.length; i++) {
        for (let j = i + 1; j <= n.length; j++) {
          const trozo = n.slice(i, j);
          if (trozo.length >= 2 && c.includes(trozo)) mejor = Math.max(mejor, trozo.length);
        }
      }
      // préfixe/suffixe commun avec le code
      for (let k = Math.min(4, n.length); k >= 3; k--) {
        if (c.includes(n.slice(0, k)) || c.includes(n.slice(-k))) { mejor = Math.max(mejor, k); break; }
      }
    }
    return mejor;
  };
  return CATALOGO.productos
    .map((p) => ({ p, s: puntuar(p) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.p);
}

function mensajeSinResultados() {
  const q = ($('#escaneo').value || '').trim();
  const sug = sugerenciasCaja(q);
  const cabeza = 'Aucun produit ne correspond à « ' + esc(q) + ' »' +
    (q ? ' (nom, référence ou code-barre).' : '.');
  const lista = sug.length
    ? '<div class="sug"><span class="tenue">Codes les plus proches :</span> ' + sug.map((p) =>
        '<button type="button" class="sug-chip" data-sug="' + p.id + '">' + esc(p.referencia || p.codigo_barras || p.nombre) +
        (p.codigo_barras ? ' · ' + esc(p.codigo_barras) : '') + '</button>').join(' ') + '</div>'
    : '';
  return '<div class="sinres"><p class="tenue">' + cabeza + '</p>' + lista + '</div>';
}

function enlazarSugerencias() {
  $$('#caja-productos .sug-chip').forEach((b) => b.addEventListener('click', () => {
    const p = CATALOGO.productos.find((x) => x.id === Number(b.dataset.sug));
    if (!p) return;
    $('#escaneo').value = p.referencia || p.codigo_barras || p.nombre;
    pintarCaja();
  }));
}

async function pintarCaja() {
  const cont = $('#caja-productos');
  const lista = productosFiltrados().slice(0, 60);
  cont.innerHTML = lista.length ? lista.map((p) => `
    <button class="prod-card" data-id="${p.id}">
      <strong>${esc(p.nombre)}</strong>
      <div class="meta"><span class="ref">${esc(p.referencia || '')}</span><span class="precio">${eur(p.precio_venta_cent)}</span></div>
      <div class="cod">${esc(p.codigo_barras || '')}</div>
      <div class="meta"><span>${esc(p.categoria || 'Sin categoría')}</span><span>${p.stock > 0 ? p.stock + ' uds' : '<span class="chip rojo">sin stock</span>'}</span></div>
    </button>`).join('') : mensajeSinResultados();
  $$('#caja-productos .prod-card').forEach((b) => b.addEventListener('click', () => anadirAlCarrito(Number(b.dataset.id))));
  enlazarSugerencias();
  pintarCarrito();
}

function anadirAlCarrito(id, cantidad = 1) {
  const p = CATALOGO.productos.find((x) => x.id === id);
  if (!p) return;
  const linea = CARRITO.find((l) => l.producto_id === id);
  if (linea) linea.cantidad += cantidad;
  else CARRITO.push({ producto_id: id, nombre: p.nombre, precio_cent: p.precio_venta_cent, iva: Number(p.iva || 21), cantidad });
  $('#error-caja').textContent = '';
  pintarCarrito();
}

// ------------------------------------------------------------------ selector de cliente
// Un solo campo para el ticket: se escribe un nombre o un teléfono, la lista se
// abre sola y se elige con las flechas y Enter. Sin escribir nada queda «Client
// de passage», que es la venta de paso.
let CP = { abierto: false, indice: -1, lista: [], id: '', nombre: '' };

function normalizar(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function clientesFiltrados(texto) {
  const q = normalizar(texto).trim();
  const todos = (CATALOGO.clientes || []).filter((c) => c && c.activo !== 0);
  if (!q) return todos.slice(0, 40);
  return todos.filter((c) => [c.nombre, c.telefono, c.cif_nif].some((v) => normalizar(v).includes(q))).slice(0, 40);
}

function ponerCliente(id, nombre) {
  CP.id = id ? String(id) : '';
  CP.nombre = nombre || '';
  const oculto = $('#caja-cliente');
  if (oculto) oculto.value = CP.id;
  const campo = $('#caja-cliente-buscar');
  if (campo) campo.value = CP.nombre;
}

function pintarListaClientes() {
  const lista = $('#cp-lista');
  const campo = $('#caja-cliente-buscar');
  if (!lista || !campo) return;
  CP.lista = clientesFiltrados(campo.value);
  if (!CP.lista.length) {
    lista.innerHTML = '<li class="cp-vacio">' + esc(window.PT ? window.PT.t('cli.vacio', 'Aucun client trouvé') : 'Aucun client trouvé') + '</li>';
  } else {
    lista.innerHTML = CP.lista.map((c, i) => `
      <li class="cp-opcion${i === CP.indice ? ' activa' : ''}" role="option" data-id="${c.id}" data-nombre="${esc(c.nombre)}" aria-selected="${i === CP.indice ? 'true' : 'false'}">
        <span>${esc(c.nombre)}</span><span class="cp-tel">${esc(c.telefono || c.cif_nif || '')}</span>
      </li>`).join('');
    $$('#cp-lista .cp-opcion').forEach((li) => li.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      elegirCliente(Number(li.dataset.id), li.dataset.nombre);
    }));
  }
  lista.classList.remove('oculto');
  campo.setAttribute('aria-expanded', 'true');
  CP.abierto = true;
  // Con una sola coincidencia se queda elegido sin tener que pulsar nada. El
  // texto escrito no se toca (sigue escribiendo si quiere); el nombre completo
  // aparece al cerrar la lista.
  if (CP.lista.length === 1 && normalizar(campo.value).trim().length >= 2) {
    CP.indice = 0;
    CP.id = String(CP.lista[0].id);
    CP.nombre = CP.lista[0].nombre;
    const oculto = $('#caja-cliente');
    if (oculto) oculto.value = CP.id;
  }
}

function cerrarListaClientes() {
  const lista = $('#cp-lista');
  const campo = $('#caja-cliente-buscar');
  if (lista) lista.classList.add('oculto');
  if (campo) campo.setAttribute('aria-expanded', 'false');
  CP.abierto = false;
  CP.indice = -1;
}

function elegirCliente(id, nombre) {
  ponerCliente(id, nombre);
  cerrarListaClientes();
  const campo = $('#caja-cliente-buscar');
  if (campo) campo.blur();
}

function prepararSelectorCliente() {
  const campo = $('#caja-cliente-buscar');
  const boton = $('#btn-cliente-nuevo');
  if (!campo || campo.dataset.listo) return;
  campo.dataset.listo = '1';
  campo.addEventListener('input', () => { CP.indice = -1; pintarListaClientes(); });
  campo.addEventListener('focus', () => { if (!campo.value) { CP.indice = -1; pintarListaClientes(); } });
  campo.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!CP.abierto) { pintarListaClientes(); return; }
      const paso = ev.key === 'ArrowDown' ? 1 : -1;
      if (!CP.lista.length) return;
      CP.indice = (CP.indice + paso + CP.lista.length) % CP.lista.length;
      pintarListaClientes();
      const activa = document.querySelector('#cp-lista .cp-opcion.activa');
      if (activa && activa.scrollIntoView) activa.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (ev.key === 'Enter') {
      ev.preventDefault();
      if (CP.abierto && CP.lista.length) {
        const i = CP.indice >= 0 ? CP.indice : 0;
        elegirCliente(CP.lista[i].id, CP.lista[i].nombre);
      } else if (campo.value.trim()) {
        pintarListaClientes();
      }
      return;
    }
    if (ev.key === 'Escape') {
      ev.preventDefault();
      cerrarListaClientes();
      campo.value = CP.nombre;
      campo.blur();
    }
  });
  campo.addEventListener('blur', () => {
    // Al salir del campo: o queda el cliente elegido, o vuelve a «de paso».
    setTimeout(() => {
      if (document.activeElement === campo) return;
      cerrarListaClientes();
      if (!CP.id) { campo.value = ''; }
      else campo.value = CP.nombre;
    }, 120);
  });
  if (boton) boton.addEventListener('click', abrirClienteNuevo);
  const cerrar = $('#mc-cerrar');
  const cancelar = $('#mc-cancelar');
  if (cerrar) cerrar.addEventListener('click', cerrarClienteNuevo);
  if (cancelar) cancelar.addEventListener('click', cerrarClienteNuevo);
  const form = $('#form-cliente-rapido');
  if (form && !form.dataset.listo) {
    form.dataset.listo = '1';
    form.addEventListener('submit', guardarClienteNuevo);
  }
  ponerCliente('', '');
}

function abrirClienteNuevo() {
  const caja = $('#modal-cliente');
  if (!caja) return;
  const form = $('#form-cliente-rapido');
  if (form) form.reset();
  const err = $('#mc-error');
  if (err) err.textContent = '';
  caja.classList.remove('oculto');
  const primero = caja.querySelector('input[name=nombre]');
  if (primero) setTimeout(() => primero.focus(), 40);
}

function cerrarClienteNuevo() {
  const caja = $('#modal-cliente');
  if (caja) caja.classList.add('oculto');
  const campo = $('#caja-cliente-buscar');
  if (campo) campo.focus();
}

async function guardarClienteNuevo(ev) {
  ev.preventDefault();
  const form = ev.target;
  const datos = {
    nombre: (form.nombre.value || '').trim(),
    telefono: (form.telefono.value || '').trim(),
    cif_nif: (form.cif_nif.value || '').trim(),
  };
  const err = $('#mc-error');
  if (!datos.nombre) { if (err) err.textContent = window.PT ? window.PT.t('cli.faltaNombre', 'Le nom est obligatoire.') : 'Le nom est obligatoire.'; return; }
  const boton = form.querySelector('button[type=submit]');
  if (boton) boton.disabled = true;
  try {
    const nuevo = await api('/api/clientes', { method: 'POST', body: datos });
    const ficha = { id: nuevo.id, nombre: datos.nombre, telefono: datos.telefono, cif_nif: datos.cif_nif, activo: 1 };
    CATALOGO.clientes = CATALOGO.clientes || [];
    CATALOGO.clientes.push(ficha);
    CATALOGO.clientes.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)));
    cerrarClienteNuevo();
    ponerCliente(ficha.id, ficha.nombre);
    if (err) err.textContent = '';
    avisoCaja('', '');
  } catch (e) {
    if (err) err.textContent = e.message;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function pintarCarrito() {
  const cont = $('#caja-lineas');
  if (!CARRITO.length) {
    cont.innerHTML = '<p class="tenue">Escanea o toca un producto para empezar.</p>';
  } else {
    cont.innerHTML = CARRITO.map((l, i) => {
      const bruto = l.precio_cent * l.cantidad;
      return `<div class="linea">
        <div><strong>${esc(l.nombre)}</strong><div class="tenue">${eur(l.precio_cent)} · IVA ${l.iva}%</div></div>
        <div class="cant"><button class="btn" data-menos="${i}">−</button><span>${l.cantidad}</span><button class="btn" data-mas="${i}">+</button></div>
        <div class="importe">${eur(bruto)}</div>
        <button class="quitar" data-quitar="${i}" title="Quitar">✕</button>
      </div>`;
    }).join('');
    $$('#caja-lineas [data-mas]').forEach((b) => b.addEventListener('click', () => { CARRITO[Number(b.dataset.mas)].cantidad++; pintarCarrito(); }));
    $$('#caja-lineas [data-menos]').forEach((b) => b.addEventListener('click', () => {
      const l = CARRITO[Number(b.dataset.menos)];
      l.cantidad--; if (l.cantidad <= 0) CARRITO = CARRITO.filter((x) => x !== l);
      pintarCarrito();
    }));
    $$('#caja-lineas [data-quitar]').forEach((b) => b.addEventListener('click', () => { CARRITO.splice(Number(b.dataset.quitar), 1); pintarCarrito(); }));
  }
  let base = 0, iva = 0;
  for (const l of CARRITO) {
    const b = l.precio_cent * l.cantidad;
    base += b;
    iva += Math.round((b * l.iva) / 100);
  }
  $('#t-base').textContent = eur(base);
  $('#t-iva').textContent = eur(iva);
  $('#t-total').textContent = eur(base + iva);
}

// ------------------------------------------------------------------ caja: lector y ajustes
// Un lector USB se comporta como un teclado: escribe el código muy rápido y
// termina con Enter (algunos con Tab, otros con los dos). El campo recibe ese
// texto igual que si se tecleara, y aquí se decide qué hacer con él.
let CAJA = { camara: false, sonOk: true, sonError: true };
let ULTIMO_CODIGO = { codigo: '', cuando: 0 };
// Ritmo de tecleo del campo: sirve para saber si el código lo mandó un lector
// (ráfaga de teclas, casi sin pausa) o una persona (tecleo pausado).
let LECTOR = { ultima: 0, rapida: false, reloj: null, inicio: 0, teclas: 0 };
let AUDIO = null;
let AVISO_RELOJ = null;

function cargarAjustesCaja() {
  try {
    const g = JSON.parse(localStorage.getItem('ptCaja') || '{}') || {};
    if (typeof g.camara === 'boolean') CAJA.camara = g.camara;
    if (typeof g.sonOk === 'boolean') CAJA.sonOk = g.sonOk;
    if (typeof g.sonError === 'boolean') CAJA.sonError = g.sonError;
  } catch { /* sin almacenamiento: valores por defecto */ }
  const camara = $('#caja-camara');
  const sonOk = $('#caja-son-ok');
  const sonError = $('#caja-son-error');
  if (camara) camara.checked = CAJA.camara;
  if (sonOk) sonOk.checked = CAJA.sonOk;
  if (sonError) sonError.checked = CAJA.sonError;
  const boton = $('#btn-escaner');
  if (boton) boton.classList.toggle('oculto', !CAJA.camara);
  [['#caja-camara', 'camara'], ['#caja-son-ok', 'sonOk'], ['#caja-son-error', 'sonError']].forEach(([sel, clave]) => {
    const el = $(sel);
    if (!el || el.dataset.listo) return;
    el.dataset.listo = '1';
    el.addEventListener('change', () => {
      CAJA[clave] = !!el.checked;
      try { localStorage.setItem('ptCaja', JSON.stringify(CAJA)); } catch { /* nada */ }
      if (clave === 'camara') {
        const b = $('#btn-escaner');
        if (b) b.classList.toggle('oculto', !CAJA.camara);
        if (!CAJA.camara) cerrarEscaner();
        if (CAJA.camara) pitido('ok');
      } else if (el.checked) {
        pitido(clave === 'sonOk' ? 'ok' : 'error');
      }
      enfocarEscaneo();
    });
  });
}

function anotarTecla() {
  const ahora = (window.performance && performance.now) ? performance.now() : Date.now();
  const pausa = ahora - LECTOR.ultima;
  if (pausa > 400) { LECTOR.inicio = ahora; LECTOR.teclas = 0; LECTOR.rapida = true; } // bloque nuevo
  else if (pausa > 30) LECTOR.rapida = false;  // cualquier pausa de persona: no es un lector
  LECTOR.ultima = ahora;
  LECTOR.teclas += 1;
}

// Un lector USB va a 5-15 ms por tecla, sin una sola pausa. Se exige la media
// por debajo de 20 ms y que NINGUNA pausa pase de 30 ms: así, tecleando a mano
// -por rápido que se escriba- nunca se toma por un escaneo.
function ritmoLector() {
  if (!LECTOR.rapida || LECTOR.teclas < 6) return false;
  const total = LECTOR.ultima - LECTOR.inicio;
  return total / Math.max(1, LECTOR.teclas - 1) < 20;
}

function pitido(tipo) {
  if (tipo === 'ok' && !CAJA.sonOk) return;
  if (tipo === 'error' && !CAJA.sonError) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    AUDIO = AUDIO || new Ctx();
    if (AUDIO.state === 'suspended') AUDIO.resume();
    const ahora = AUDIO.currentTime;
    const notas = tipo === 'ok' ? [[1046, 0, 0.09]] : [[392, 0, 0.08], [262, 0.11, 0.14]];
    notas.forEach(([frec, retraso, dur]) => {
      const osc = AUDIO.createOscillator();
      const vol = AUDIO.createGain();
      osc.type = 'square';
      osc.frequency.value = frec;
      const t0 = ahora + retraso;
      vol.gain.setValueAtTime(0.0001, t0);
      vol.gain.exponentialRampToValueAtTime(0.16, t0 + 0.012);
      vol.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(vol);
      vol.connect(AUDIO.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    });
  } catch { /* sin sonido: la caja sigue igual */ }
}

function avisoCaja(clave, respaldo) {
  const el = $('#caja-aviso');
  if (!el) return;
  el.textContent = clave && window.PT ? window.PT.t(clave, respaldo) : (respaldo || '');
  if (AVISO_RELOJ) clearTimeout(AVISO_RELOJ);
  if (!respaldo) { AVISO_RELOJ = null; return; }
  AVISO_RELOJ = setTimeout(() => { el.textContent = ''; AVISO_RELOJ = null; }, 4000);
}

function enfocarEscaneo() {
  const campo = $('#escaneo');
  if (!campo) return;
  const vista = document.querySelector('#vistas .vista[data-vista="caja"]');
  if (!vista || vista.classList.contains('oculto')) return;
  const escaner = $('#escaner');
  if (escaner && !escaner.classList.contains('oculto')) return;
  if (document.activeElement !== campo) campo.focus();
}

// Un lector manda el código y, a veces, Enter y Tab seguidos: el segundo aviso
// no debe añadir la misma línea dos veces. 250 ms es menos de lo que tarda
// nadie en escanear dos veces el mismo artículo.
function procesarCodigo(bruto) {
  const codigo = String(bruto || '').replace(/[\r\n\t]+/g, '').trim();
  if (!codigo) { enfocarEscaneo(); return; }
  const ahora = Date.now();
  if (codigo === ULTIMO_CODIGO.codigo && ahora - ULTIMO_CODIGO.cuando < 250) { enfocarEscaneo(); return; }
  ULTIMO_CODIGO = { codigo, cuando: ahora };
  // El campo ya está vacío: la rejilla vuelve a mostrar todo el catálogo para
  // el siguiente escaneo, sin dejar el filtro del código anterior.
  pintarCaja();
  buscarCodigo(codigo);
}

async function buscarCodigo(codigo) {
  const c = String(codigo || '').trim();
  if (!c) { enfocarEscaneo(); return; }
  const enLista = CATALOGO.productos.find((p) => String(p.codigo_barras) === c || String(p.referencia).toLowerCase() === c.toLowerCase());
  if (enLista) {
    anadirAlCarrito(enLista.id);
    pitido('ok');
    avisoCaja('', '');
    enfocarEscaneo();
    return;
  }
  try {
    const p = await api('/api/productos/barras/' + encodeURIComponent(c));
    anadirAlCarrito(p.id);
    pitido('ok');
    avisoCaja('', '');
  } catch (e) {
    pitido('error');
    const base = window.PT ? window.PT.t('caja.noEncontrado', 'Code-barres inconnu') : 'Code-barres inconnu';
    avisoCaja('', base + ' : ' + c);
  }
  enfocarEscaneo();
}

async function cobrar() {
  const boton = $('#btn-cobrar');
  $('#error-caja').textContent = '';
  if (!CARRITO.length) { $('#error-caja').textContent = 'El ticket está vacío.'; return; }
  boton.disabled = true;
  try {
    const venta = await api('/api/ventas', {
      method: 'POST',
      body: {
        cliente_id: $('#caja-cliente').value || null,
        modo_pago_id: $('#caja-modo').value || null,
        lineas: CARRITO.map((l) => ({ producto_id: l.producto_id, cantidad: l.cantidad })),
      },
    });
    const completa = await api('/api/ventas/' + venta.id);
    CARRITO = [];
    pintarCarrito();
    await cargarCatalogo();
    pintarCaja();
    mostrarTicket(completa);
  } catch (e) {
    $('#error-caja').textContent = e.message;
  } finally {
    boton.disabled = false;
  }
}

function mostrarTicket(v) {
  return Ticket.abrir($('#ticket'), v, { tipo: 'ticket' });
}

// ------------------------------------------------------------------ productos
async function pintarProductos() {
  const q = ($('#prod-buscar').value || '').trim();
  const cat = $('#prod-categoria').value;
  const bajo = $('#prod-bajo').checked;
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (cat) params.set('categoria', cat);
  if (bajo) params.set('bajo', '1');
  const filas = await api('/api/productos?' + params.toString());
  CATALOGO.productos = await api('/api/productos');
  const tb = $('#tabla-productos tbody');
  tb.innerHTML = filas.length ? filas.map((p) => `
    <tr>
      <td>${esc(p.referencia || '')}</td>
      <td><strong>${esc(p.nombre)}</strong>${p.marca ? '<div class="tenue">' + esc(p.marca) + '</div>' : ''}</td>
      <td>${esc(p.categoria || '—')}</td>
      <td class="der num">${p.stock} ${p.stock <= p.stock_minimo ? '<span class="chip ambar">bajo</span>' : ''}</td>
      <td class="der num">${eur(p.precio_compra_cent)}</td>
      <td class="der num">${eur(p.precio_venta_cent)}</td>
      <td class="der num">${Number(p.iva || 0)}%</td>
      <td class="der"><button class="btn" data-editar="${p.id}">Editar</button> <button class="btn peligro" data-borrar="${p.id}">Quitar</button></td>
    </tr>`).join('') : '<tr><td colspan="8" class="vacio">Sin productos.</td></tr>';
  $('#prod-contador').textContent = filas.length + ' productos';
  $$('#tabla-productos [data-editar]').forEach((b) => b.addEventListener('click', () => modalProducto(CATALOGO.productos.find((p) => p.id === Number(b.dataset.editar)))));
  $$('#tabla-productos [data-borrar]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Descatalogar este producto?')) return;
    try { await api('/api/productos/' + b.dataset.borrar, { method: 'DELETE' }); await cargarCatalogo(); pintarProductos(); } catch (e) { alert(e.message); }
  }));
}

function modalProducto(p) {
  const editar = !!p;
  const p0 = p || {};
  abrirModal(editar ? 'Editar producto' : 'Nuevo producto', `
    <form class="formulario" id="form-producto">
      <div class="rejilla-2">
        <label>Nombre<input name="nombre" required value="${esc(p0.nombre || '')}"></label>
        <label>Referencia / SKU<input name="referencia" value="${esc(p0.referencia || '')}"></label>
        <label>Código de barras<input name="codigo_barras" value="${esc(p0.codigo_barras || '')}"></label>
        <label>Marca<input name="marca" value="${esc(p0.marca || '')}"></label>
        <label>Categoría<select name="categoria_id">${CATALOGO.categorias.map((c) => `<option value="${c.id}"${p0.categoria_id === c.id ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
        <label>IVA<select name="iva_tipo_id">${CATALOGO.iva.map((i) => `<option value="${i.id}"${(p0.iva_tipo_id === i.id || (!editar && i.defecto)) ? ' selected' : ''}>${esc(i.nombre)}</option>`).join('')}</select></label>
        <label>Precio de compra €<input name="precio_compra" inputmode="decimal" value="${p0.precio_compra_cent ? (p0.precio_compra_cent / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label>Precio de venta €<input name="precio_venta" inputmode="decimal" value="${p0.precio_venta_cent ? (p0.precio_venta_cent / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label>Stock mínimo<input name="stock_minimo" inputmode="numeric" value="${esc(p0.stock_minimo ?? 0)}"></label>
        ${editar ? '' : '<label>Stock inicial<input name="stock_inicial" inputmode="numeric" value="0"></label>'}
      </div>
      <p class="error" id="error-producto"></p>
      <div class="fila"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Crear producto'}</button></div>
    </form>`);
  $('#form-producto').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = {
      nombre: f.nombre.value, referencia: f.referencia.value, codigo_barras: f.codigo_barras.value, marca: f.marca.value,
      categoria_id: f.categoria_id.value || null, iva_tipo_id: f.iva_tipo_id.value || null,
      precio_compra_cent: aCent(f.precio_compra.value), precio_venta_cent: aCent(f.precio_venta.value),
      stock_minimo: Number(f.stock_minimo.value || 0),
      stock_inicial: f.stock_inicial ? Number(f.stock_inicial.value || 0) : 0,
    };
    try {
      if (editar) await api('/api/productos/' + p.id, { method: 'PUT', body: cuerpo });
      else await api('/api/productos', { method: 'POST', body: cuerpo });
      cerrarModal();
      await cargarCatalogo();
      pintarProductos();
    } catch (e) { $('#error-producto').textContent = e.message; }
  });
}

// ------------------------------------------------------------------ categorías / servicios
async function pintarCategorias() {
  const filas = await api('/api/categorias');
  $('#tabla-categorias tbody').innerHTML = filas.length ? filas.map((c) => `
    <tr><td>${esc(c.nombre)}</td><td class="der num">${c.n}</td>
    <td class="der"><button class="btn peligro" data-borrar-cat="${c.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="3" class="vacio">Sin categorías.</td></tr>';
  $$('#tabla-categorias [data-borrar-cat]').forEach((b) => b.addEventListener('click', async () => {
    try { await api('/api/categorias/' + b.dataset.borrarCat, { method: 'DELETE' }); await cargarCatalogo(); pintarCategorias(); } catch (e) { alert(e.message); }
  }));
}

async function pintarServicios() {
  const filas = await api('/api/servicios');
  $('#tabla-servicios tbody').innerHTML = filas.length ? filas.map((s) => `
    <tr><td>${esc(s.nombre)}</td><td class="tenue">${esc(s.descripcion || '')}</td>
    <td class="der num">${eur(s.precio_cent)}</td><td class="der num">${Number(s.iva || 0)}%</td></tr>`).join('')
    : '<tr><td colspan="4" class="vacio">Sin servicios.</td></tr>';
}

// ------------------------------------------------------------------ stock
async function pintarStock() {
  const filas = await api('/api/stock');
  const q = ($('#stock-buscar').value || '').toLowerCase();
  const bajo = $('#stock-bajo').checked;
  const vista = filas.filter((f) => (!bajo || f.bajo_minimo) && (!q || String(f.nombre).toLowerCase().includes(q)));
  $('#tabla-stock tbody').innerHTML = vista.length ? vista.map((f) => `
    <tr>
      <td>${esc(f.nombre)} ${f.bajo_minimo ? '<span class="chip ambar">bajo</span>' : ''}</td>
      <td class="tenue">${esc(f.codigo_barras || '')}</td>
      <td class="der num">${f.saldo}</td>
      <td class="der num">${f.stock_minimo}</td>
      <td class="der"><button class="btn" data-ajuste="${f.producto_id}">Ajustar</button></td>
    </tr>`).join('') : '<tr><td colspan="5" class="vacio">Sin resultados.</td></tr>';
  $$('#tabla-stock [data-ajuste]').forEach((b) => b.addEventListener('click', () => modalAjuste(Number(b.dataset.ajuste), vista.find((v) => v.producto_id === Number(b.dataset.ajuste)))));
}

function modalAjuste(productoId, fila) {
  abrirModal('Ajuste de stock · ' + fila.nombre, `
    <form class="formulario" id="form-ajuste">
      <label>Cantidad (positiva entra, negativa sale)<input name="cantidad" inputmode="numeric" value="1" required></label>
      <label>Motivo<input name="motivo" placeholder="Recuento, rotura, devolución…" required></label>
      <p class="error" id="error-ajuste"></p>
      <div class="fila"><button class="btn primario" type="submit">Guardar ajuste</button></div>
    </form>`);
  $('#form-ajuste').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      await api('/api/stock/ajuste', { method: 'POST', body: { producto_id: productoId, cantidad: Number(ev.target.cantidad.value), motivo: ev.target.motivo.value } });
      cerrarModal();
      await cargarCatalogo();
      pintarStock();
    } catch (e) { $('#error-ajuste').textContent = e.message; }
  });
}

// ------------------------------------------------------------------ taller
const ESTADOS = {
  recibido: ['Recibido', ''], presupuestado: ['Presupuestado', ''], aprobado: ['Aprobado', ''],
  en_curso: ['En curso', 'ambar'], esperando_piezas: ['Esperando piezas', 'ambar'],
  terminado: ['Terminado', 'verde'], entregado: ['Entregado', 'verde'], facturado: ['Facturado', 'verde'], anulado: ['Anulado', 'rojo'],
};

async function pintarTaller() {
  const est = $('#taller-estado').value;
  const q = ($('#taller-buscar').value || '').trim().toLowerCase();
  const todas = await api('/api/reparaciones' + (est ? '?estado=' + encodeURIComponent(est) : ''));
  const filas = q ? todas.filter((r) => [r.numero, r.cliente_nombre, r.nombre_contacto, r.marca, r.modelo, r.numero_serie, r.averia]
    .some((v) => String(v || '').toLowerCase().includes(q))) : todas;
  $('#tabla-taller tbody').innerHTML = filas.length ? filas.map((r) => {
    const [nombre, clase] = ESTADOS[r.estado] || [r.estado, ''];
    return `<tr data-rep="${r.id}" style="cursor:pointer">
      <td><strong>${esc(r.numero)}</strong></td>
      <td>${esc(String(r.fecha_entrada).slice(0, 10))}</td>
      <td>${esc(r.cliente_nombre || r.nombre_contacto || '—')}</td>
      <td>${esc([r.marca, r.modelo].filter(Boolean).join(' '))}</td>
      <td class="tenue">${esc(r.averia || '')}</td>
      <td class="der num">${eur(r.total_cent)}</td>
      <td><span class="chip ${clase}">${esc(nombre)}</span></td>
    </tr>`;
  }).join('') : '<tr><td colspan="7" class="vacio">Sin órdenes.</td></tr>';
  $$('#tabla-taller [data-rep]').forEach((tr) => tr.addEventListener('click', () => formReparacion(Number(tr.dataset.rep))));
}

async function verReparacion(id) {
  const r = await api('/api/reparaciones/' + id);
  const [nombreEstado, clase] = ESTADOS[r.estado] || [r.estado, ''];
  abrirModal('Orden ' + r.numero, `
    <div class="detalle">
      <p><strong>${esc([r.marca, r.modelo].filter(Boolean).join(' '))}</strong> · ${esc(r.tipo_equipo || '')} ${r.numero_serie ? '· serie ' + esc(r.numero_serie) : ''}</p>
      <p class="tenue">${esc(r.cliente_nombre || r.nombre_contacto || '')} ${esc(r.telefono || '')}</p>
      <p><span class="chip ${clase}">${esc(nombreEstado)}</span> · entrada ${esc(String(r.fecha_entrada).slice(0, 10))} ${esc(r.hora_entrada || '')}</p>
      <p><strong>Avería:</strong> ${esc(r.averia || '—')}<br><strong>Intervención:</strong> ${esc(r.intervencion || '—')}</p>
      <table class="tabla">
        <thead><tr><th>Concepto</th><th class="der">Cant.</th><th class="der">Importe</th></tr></thead>
        <tbody>${r.lineas.map((l) => `<tr><td>${esc(l.descripcion)}</td><td class="der num">${l.cantidad}</td><td class="der num">${eur(l.total_cent)}</td></tr>`).join('')}</tbody>
      </table>
      <p class="der"><strong>Total ${eur(r.total_cent)}</strong></p>
      <p class="tenue">Historial: ${r.historial.map((h) => esc((ESTADOS[h.estado] || [h.estado])[0]) + ' ' + esc(String(h.fecha).slice(0, 10))).join(' · ')}</p>
    </div>`);
}


// ------------------------------------------------------------------ terceros
async function pintarClientes() {
  const buscar = $('#cli-buscar');
  const q = buscar ? buscar.value.trim() : '';
  const filas = await api('/api/clientes' + (q ? '?q=' + encodeURIComponent(q) : ''));
  $('#tabla-clientes tbody').innerHTML = filas.length ? filas.map((c) => `
    <tr><td>${esc(c.nombre)}</td><td class="tenue">${esc(c.cif_nif || '')}</td><td>${esc(c.ciudad || '')}</td>
    <td>${esc(c.telefono || '')}</td><td class="tenue">${esc(c.tipo_cliente || '')}</td>
    <td class="der num">${eur(c.saldo_cent || 0)}</td>
    <td class="der num">${c.credito_max_cent ? eur(c.credito_max_cent) : '—'}</td>
    <td class="der"><button class="btn" data-editar-cliente="${c.id}">Editar</button>
    <button class="btn peligro" data-borrar-cliente="${c.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="8" class="vacio">Sin clientes.</td></tr>';
  $$('#tabla-clientes [data-editar-cliente]').forEach((b) => b.addEventListener('click', () => {
    const c = filas.find((x) => x.id === Number(b.dataset.editarCliente));
    if (c) formCliente(c);
  }));
  $$('#tabla-clientes [data-borrar-cliente]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar este cliente de la lista?')) return;
    try { await api('/api/clientes/' + b.dataset.borrarCliente, { method: 'DELETE' }); pintarClientes(); } catch (e) { alert(e.message); }
  }));
  const nuevo = $('#btn-nuevo-cliente');
  if (nuevo && !nuevo.dataset.enlazado) { nuevo.dataset.enlazado = '1'; nuevo.addEventListener('click', () => formCliente(null)); }
  if (buscar && !buscar.dataset.enlazado) {
    buscar.dataset.enlazado = '1';
    let t; buscar.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintarClientes, 250); });
  }
}

async function formCliente(c) {
  const editar = !!c;
  const c0 = c || {};
  const tipos = await api('/api/tipos-cliente');
  abrirModal(editar ? 'Ficha del cliente' : 'Nuevo cliente', `
    <form class="formulario" id="form-cliente">
      <div class="rejilla-2">
        <label>Nombre<input name="nombre" required value="${esc(c0.nombre || '')}"></label>
        <label>Código<input name="codigo" value="${esc(c0.codigo || '')}"></label>
        <label>CIF / NIF<input name="cif_nif" value="${esc(c0.cif_nif || '')}"></label>
        <label>ICE<input name="ice" maxlength="30" value="${esc(c0.ice || '')}"></label>
        <label>Tipo de cliente<select name="tipo_cliente_id"><option value="">—</option>${tipos.map((t) => `<option value="${t.id}"${c0.tipo_cliente_id === t.id ? ' selected' : ''}>${esc(t.nombre)}</option>`).join('')}</select></label>
        <label>Dirección<input name="direccion" value="${esc(c0.direccion || '')}"></label>
        <label>Código postal<input name="cp" value="${esc(c0.cp || '')}"></label>
        <label>Ciudad<input name="ciudad" value="${esc(c0.ciudad || '')}"></label>
        <label>Provincia<input name="provincia" value="${esc(c0.provincia || '')}"></label>
        <label>Teléfono<input name="telefono" value="${esc(c0.telefono || '')}"></label>
        <label>Email<input name="email" value="${esc(c0.email || '')}"></label>
        <label>Crédito máximo €<input name="credito" inputmode="decimal" value="${c0.credito_max_cent ? (c0.credito_max_cent / 100).toFixed(2).replace('.', ',') : ''}"></label>
      </div>
      <label>Observaciones<textarea name="observaciones" rows="2">${esc(c0.observaciones || '')}</textarea></label>
      <p class="error" id="error-cliente"></p>
      <div class="fila"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Crear cliente'}</button></div>
    </form>`);
  $('#form-cliente').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = {
      nombre: f.nombre.value, codigo: f.codigo.value, cif_nif: f.cif_nif.value, ice: f.ice.value, tipo_cliente_id: f.tipo_cliente_id.value || null,
      direccion: f.direccion.value, cp: f.cp.value, ciudad: f.ciudad.value, provincia: f.provincia.value,
      telefono: f.telefono.value, email: f.email.value, credito_max_cent: aCent(f.credito.value), observaciones: f.observaciones.value,
    };
    try {
      if (editar) await api('/api/clientes/' + c.id, { method: 'PUT', body: cuerpo });
      else await api('/api/clientes', { method: 'POST', body: cuerpo });
      cerrarModal();
      pintarClientes();
    } catch (e) { $('#error-cliente').textContent = e.message; }
  });
}

async function pintarProveedores() {
  const buscar = $('#prov-buscar');
  const q = buscar ? buscar.value.trim() : '';
  const filas = await api('/api/proveedores' + (q ? '?q=' + encodeURIComponent(q) : ''));
  $('#tabla-proveedores tbody').innerHTML = filas.length ? filas.map((p) => `
    <tr><td>${esc(p.razon_social)}</td><td class="tenue">${esc(p.cif_nif || '')}</td><td>${esc(p.ciudad || '')}</td>
    <td>${esc(p.telefono || '')}</td><td class="der num">${eur(p.saldo_cent || 0)}</td>
    <td class="der"><button class="btn" data-editar-proveedor="${p.id}">Editar</button>
    <button class="btn peligro" data-borrar-proveedor="${p.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="6" class="vacio">Sin proveedores.</td></tr>';
  $$('#tabla-proveedores [data-editar-proveedor]').forEach((b) => b.addEventListener('click', () => {
    const pv = filas.find((x) => x.id === Number(b.dataset.editarProveedor));
    if (pv) formProveedor(pv);
  }));
  $$('#tabla-proveedores [data-borrar-proveedor]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar este proveedor de la lista?')) return;
    try { await api('/api/proveedores/' + b.dataset.borrarProveedor, { method: 'DELETE' }); pintarProveedores(); } catch (e) { alert(e.message); }
  }));
  const nuevo = $('#btn-nuevo-proveedor');
  if (nuevo && !nuevo.dataset.enlazado) { nuevo.dataset.enlazado = '1'; nuevo.addEventListener('click', () => formProveedor(null)); }
  if (buscar && !buscar.dataset.enlazado) {
    buscar.dataset.enlazado = '1';
    let t; buscar.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintarProveedores, 250); });
  }
}

function formProveedor(pv) {
  const editar = !!pv;
  const p0 = pv || {};
  abrirModal(editar ? 'Ficha del proveedor' : 'Nuevo proveedor', `
    <form class="formulario" id="form-proveedor">
      <div class="rejilla-2">
        <label>Razón social<input name="razon_social" required value="${esc(p0.razon_social || '')}"></label>
        <label>Código<input name="codigo" value="${esc(p0.codigo || '')}"></label>
        <label>CIF / NIF<input name="cif_nif" value="${esc(p0.cif_nif || '')}"></label>
        <label>Dirección<input name="direccion" value="${esc(p0.direccion || '')}"></label>
        <label>Código postal<input name="cp" value="${esc(p0.cp || '')}"></label>
        <label>Ciudad<input name="ciudad" value="${esc(p0.ciudad || '')}"></label>
        <label>Teléfono<input name="telefono" value="${esc(p0.telefono || '')}"></label>
        <label>Email<input name="email" value="${esc(p0.email || '')}"></label>
      </div>
      <label>Observaciones<textarea name="observaciones" rows="2">${esc(p0.observaciones || '')}</textarea></label>
      <p class="error" id="error-proveedor"></p>
      <div class="fila"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Crear proveedor'}</button></div>
    </form>`);
  $('#form-proveedor').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = {
      razon_social: f.razon_social.value, codigo: f.codigo.value, cif_nif: f.cif_nif.value, direccion: f.direccion.value,
      cp: f.cp.value, ciudad: f.ciudad.value, telefono: f.telefono.value, email: f.email.value, observaciones: f.observaciones.value,
    };
    try {
      if (editar) await api('/api/proveedores/' + pv.id, { method: 'PUT', body: cuerpo });
      else await api('/api/proveedores', { method: 'POST', body: cuerpo });
      cerrarModal();
      await cargarCatalogo();
      pintarProveedores();
    } catch (e) { $('#error-proveedor').textContent = e.message; }
  });
}

async function pintarVendedores() {
  const filas = await api('/api/vendedores');
  $('#tabla-vendedores tbody').innerHTML = filas.length ? filas.map((v) => `
    <tr><td>${esc([v.nombre, v.apellidos].filter(Boolean).join(' '))}</td><td class="tenue">${esc(v.documento || '')}</td>
    <td>${esc(v.telefono || '')}</td><td>${esc(v.email || '')}</td><td class="der num">${v.ventas}</td>
    <td>${v.activo ? '<span class="chip verde">Activo</span>' : '<span class="chip">Inactivo</span>'}</td>
    <td class="der"><button class="btn" data-editar-vendedor="${v.id}">Editar</button>
    <button class="btn peligro" data-borrar-vendedor="${v.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="7" class="vacio">Sin vendedores.</td></tr>';
  $$('#tabla-vendedores [data-editar-vendedor]').forEach((b) => b.addEventListener('click', () => {
    const v = filas.find((x) => x.id === Number(b.dataset.editarVendedor));
    if (v) formVendedor(v);
  }));
  $$('#tabla-vendedores [data-borrar-vendedor]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar este vendedor?')) return;
    try { await api('/api/vendedores/' + b.dataset.borrarVendedor, { method: 'DELETE' }); pintarVendedores(); } catch (e) { alert(e.message); }
  }));
  const nuevo = $('#btn-nuevo-vendedor');
  if (nuevo && !nuevo.dataset.enlazado) { nuevo.dataset.enlazado = '1'; nuevo.addEventListener('click', () => formVendedor(null)); }
}

function formVendedor(v) {
  const editar = !!v;
  const v0 = v || {};
  abrirModal(editar ? 'Ficha del vendedor' : 'Nuevo vendedor', `
    <form class="formulario" id="form-vendedor">
      <div class="rejilla-2">
        <label>Nombre<input name="nombre" required value="${esc(v0.nombre || '')}"></label>
        <label>Apellidos<input name="apellidos" value="${esc(v0.apellidos || '')}"></label>
        <label>Documento<input name="documento" value="${esc(v0.documento || '')}"></label>
        <label>Teléfono<input name="telefono" value="${esc(v0.telefono || '')}"></label>
        <label>Email<input name="email" value="${esc(v0.email || '')}"></label>
      </div>
      <p class="error" id="error-vendedor"></p>
      <div class="fila"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Crear vendedor'}</button></div>
    </form>`);
  $('#form-vendedor').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = { nombre: f.nombre.value, apellidos: f.apellidos.value, documento: f.documento.value, telefono: f.telefono.value, email: f.email.value };
    try {
      if (editar) await api('/api/vendedores/' + v.id, { method: 'PUT', body: cuerpo });
      else await api('/api/vendedores', { method: 'POST', body: cuerpo });
      cerrarModal();
      pintarVendedores();
    } catch (e) { $('#error-vendedor').textContent = e.message; }
  });
}

async function pintarGastos() {
  const hoyTxt = new Date().toISOString().slice(0, 10);
  const desde = $('#gas-desde'), hasta = $('#gas-hasta');
  if (desde && !desde.value) desde.value = hoyTxt.slice(0, 8) + '01';
  if (hasta && !hasta.value) hasta.value = hoyTxt;
  const r = await api('/api/gastos?desde=' + (desde ? desde.value : hoyTxt) + '&hasta=' + (hasta ? hasta.value : hoyTxt));
  $('#gas-total').innerHTML = '<span>Total del periodo:</span> ' + eur(r.total_cent);
  const filas = r.gastos || [];
  $('#tabla-gastos tbody').innerHTML = filas.length ? filas.map((g) => `
    <tr><td>${esc(String(g.fecha).slice(0, 10))}</td><td>${esc(g.motivo)}</td><td class="tenue">${esc(g.modo_pago || '—')}</td>
    <td class="der num">${eur(g.importe_cent)}</td>
    <td class="der"><button class="btn" data-editar-gasto="${g.id}">Editar</button>
    <button class="btn peligro" data-borrar-gasto="${g.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="5" class="vacio">Sin gastos en este periodo.</td></tr>';
  $$('#tabla-gastos [data-editar-gasto]').forEach((b) => b.addEventListener('click', () => {
    const g = filas.find((x) => x.id === Number(b.dataset.editarGasto));
    if (g) formGasto(g);
  }));
  $$('#tabla-gastos [data-borrar-gasto]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar este gasto?')) return;
    try { await api('/api/gastos/' + b.dataset.borrarGasto, { method: 'DELETE' }); pintarGastos(); } catch (e) { alert(e.message); }
  }));
  const nuevo = $('#btn-nuevo-gasto');
  if (nuevo && !nuevo.dataset.enlazado) { nuevo.dataset.enlazado = '1'; nuevo.addEventListener('click', () => formGasto(null)); }
  [desde, hasta].forEach((el) => {
    if (el && !el.dataset.enlazado) { el.dataset.enlazado = '1'; el.addEventListener('change', pintarGastos); }
  });
}

function formGasto(g) {
  const editar = !!g;
  const g0 = g || {};
  const hoyTxt = new Date().toISOString().slice(0, 10);
  abrirModal(editar ? 'Editar gasto' : 'Nuevo gasto', `
    <form class="formulario" id="form-gasto">
      <div class="rejilla-2">
        <label>Fecha<input type="date" name="fecha" value="${esc(String(g0.fecha || hoyTxt).slice(0, 10))}"></label>
        <label>Importe €<input name="importe" inputmode="decimal" required value="${g0.importe_cent ? (g0.importe_cent / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label>Motivo<input name="motivo" required value="${esc(g0.motivo || '')}"></label>
        <label>Forma de pago<select name="modo_pago_id"><option value="">—</option>${CATALOGO.modos.map((m) => `<option value="${m.id}"${g0.modo_pago_id === m.id ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
      </div>
      <p class="error" id="error-gasto"></p>
      <div class="fila"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Registrar gasto'}</button></div>
    </form>`);
  $('#form-gasto').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cuerpo = { fecha: f.fecha.value, motivo: f.motivo.value, importe_cent: aCent(f.importe.value), modo_pago_id: f.modo_pago_id.value || null };
    try {
      if (editar) await api('/api/gastos/' + g.id, { method: 'PUT', body: cuerpo });
      else await api('/api/gastos', { method: 'POST', body: cuerpo });
      cerrarModal();
      pintarGastos();
    } catch (e) { $('#error-gasto').textContent = e.message; }
  });
}

async function pintarFondos() {
  const hoyTxt = new Date().toISOString().slice(0, 10);
  const desde = $('#fon-desde'), hasta = $('#fon-hasta');
  if (desde && !desde.value) desde.value = hoyTxt.slice(0, 8) + '01';
  if (hasta && !hasta.value) hasta.value = hoyTxt;
  const r = await api('/api/caja?desde=' + (desde ? desde.value : hoyTxt) + '&hasta=' + (hasta ? hasta.value : hoyTxt));
  $('#fon-resumen').innerHTML = '<span>Entradas</span> ' + eur(r.entradas_cent) + ' · <span>Salidas</span> ' + eur(r.salidas_cent) + ' · <span>Saldo</span> ' + eur(r.saldo_cent);
  const nombres = { ingreso: 'Ingreso', retiro: 'Retiro', fondo: 'Fondo', cierre: 'Cierre' };
  const filas = r.movimientos || [];
  $('#tabla-caja tbody').innerHTML = filas.length ? filas.map((m) => `
    <tr><td>${esc(String(m.fecha).slice(0, 10))}</td><td>${esc(nombres[m.tipo] || m.tipo)}</td>
    <td>${esc(m.concepto || '')}</td><td class="tenue">${esc(m.modo_pago || '—')}</td>
    <td class="der num">${eur(m.importe_cent)}</td>
    <td class="der"><button class="btn peligro" data-borrar-movimiento="${m.id}">Quitar</button></td></tr>`).join('')
    : '<tr><td colspan="6" class="vacio">Sin movimientos en este periodo.</td></tr>';
  $$('#tabla-caja [data-borrar-movimiento]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Quitar este movimiento de caja?')) return;
    try { await api('/api/caja/' + b.dataset.borrarMovimiento, { method: 'DELETE' }); pintarFondos(); } catch (e) { alert(e.message); }
  }));
  const nuevo = $('#btn-nuevo-movimiento');
  if (nuevo && !nuevo.dataset.enlazado) { nuevo.dataset.enlazado = '1'; nuevo.addEventListener('click', formMovimientoCaja); }
  [desde, hasta].forEach((el) => {
    if (el && !el.dataset.enlazado) { el.dataset.enlazado = '1'; el.addEventListener('change', pintarFondos); }
  });
}

function formMovimientoCaja() {
  const hoyTxt = new Date().toISOString().slice(0, 10);
  abrirModal('Nuevo movimiento de caja', `
    <form class="formulario" id="form-movimiento">
      <div class="rejilla-2">
        <label>Fecha<input type="date" name="fecha" value="${hoyTxt}"></label>
        <label>Tipo<select name="tipo">
          <option value="ingreso">Ingreso</option><option value="retiro">Retiro</option>
          <option value="fondo">Fondo</option><option value="cierre">Cierre</option></select></label>
        <label>Importe €<input name="importe" inputmode="decimal" required></label>
        <label>Forma de pago<select name="modo_pago_id"><option value="">—</option>${CATALOGO.modos.map((m) => `<option value="${m.id}">${esc(m.nombre)}</option>`).join('')}</select></label>
        <label>Concepto<input name="concepto"></label>
        <label>Referencia<input name="referencia"></label>
      </div>
      <p class="error" id="error-movimiento"></p>
      <div class="fila"><button class="btn primario" type="submit">Guardar movimiento</button></div>
    </form>`);
  $('#form-movimiento').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await api('/api/caja', { method: 'POST', body: {
        fecha: f.fecha.value, tipo: f.tipo.value, importe_cent: aCent(f.importe.value),
        modo_pago_id: f.modo_pago_id.value || null, concepto: f.concepto.value, referencia: f.referencia.value,
      } });
      cerrarModal();
      pintarFondos();
    } catch (e) { $('#error-movimiento').textContent = e.message; }
  });
}

// ------------------------------------------------------------------ panel
async function pintarPanel() {
  const r = await api('/api/resumen');
  $('#panel-kpis').innerHTML = `
    <div class="kpi"><span>Ventas hoy</span><strong>${r.ventas_hoy}</strong></div>
    <div class="kpi"><span>Total hoy</span><strong>${eur(r.total_hoy_cent)}</strong></div>
    <div class="kpi"><span>Ticket medio</span><strong>${eur(r.ticket_medio_cent)}</strong></div>
    <div class="kpi"><span>Productos bajo mínimo</span><strong>${r.bajo_minimo}</strong></div>
    <div class="kpi"><span>Productos activos</span><strong>${r.productos}</strong></div>`;
  $('#tabla-ultimas tbody').innerHTML = r.ultimas.length ? r.ultimas.map((v) => `
    <tr><td>${esc(v.numero)}</td><td>${esc(v.hora || '')}</td><td>${esc(v.cliente || 'Contado')}</td><td class="der num">${eur(v.total_cent)}</td></tr>`).join('')
    : '<tr><td colspan="4" class="vacio">Todavía no hay ventas hoy.</td></tr>';
}

// ------------------------------------------------------------------ ajustes
async function pintarEmpresa() {
  const e = await api('/api/empresa');
  const v = $('#acerca-version'); if (v) v.textContent = 'v' + (ESTADO.version || '');
  const ae = $('#acerca-empresa'); if (ae) ae.textContent = e.nombre || '—';
  ESTADO.empresa = e;
  const f = $('#form-empresa');
  for (const campo of ['nombre', 'razon_social', 'cif_nif', 'direccion', 'cp', 'ciudad', 'provincia', 'telefono', 'email', 'web', 'moneda', 'tema', 'pie_factura', 'ice', 'rc', 'if_fiscal', 'patente', 'cnss']) {
    if (f[campo]) f[campo].value = e[campo] || '';
  }
  f.color_primario.value = e.color_primario || '#0f766e';
  f.color_secundario.value = e.color_secundario || '#f59e0b';
}

async function guardarEmpresa(ev) {
  ev.preventDefault();
  const f = ev.target;
  const cuerpo = {};
  for (const campo of ['nombre', 'razon_social', 'cif_nif', 'direccion', 'cp', 'ciudad', 'provincia', 'telefono', 'email', 'web', 'moneda', 'tema', 'color_primario', 'color_secundario', 'pie_factura', 'ice', 'rc', 'if_fiscal', 'patente', 'cnss']) cuerpo[campo] = f[campo].value;
  cuerpo.logo = (ESTADO.empresa && ESTADO.empresa.logo) || '';
  const archivo = f.logo.files[0];
  if (archivo) {
    if (archivo.size > 300000) { $('#empresa-ok').textContent = 'El logotipo debe pesar menos de 300 KB.'; return; }
    cuerpo.logo = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(archivo); });
  }
  try {
    ESTADO.empresa = await api('/api/empresa', { method: 'PUT', body: cuerpo });
    aplicarMarca(ESTADO.empresa);
    $('#empresa-ok').textContent = 'Guardado.';
    setTimeout(() => { $('#empresa-ok').textContent = ''; }, 2500);
  } catch (e) { $('#empresa-ok').textContent = e.message; }
}

async function pintarParametros() {
  await pintarEmpresa();
  await Promise.all([pintarLicenciaVista(), pintarUsuarios(), pintarActualizaciones()]);
}

async function pintarLicenciaVista() {
  const l = await api('/api/licencia');
  ESTADO.licencia = l;
  pintarLicencia();
  const nombres = T({ ok: 'Valide', aviso: 'Expire bientôt', bloqueada: 'Expirée' },
                     { ok: 'Válida', aviso: 'Caduca pronto', bloqueada: 'Caducada' });
  $('#licencia-detalle').innerHTML = `
    <p><strong>${esc(nombres[l.estado] || l.estado)}</strong> · ${T('type', 'tipo')} ${esc(l.tipo || '—')}</p>
    <p class="tenue">${T('Valable jusqu\'au', 'Válida hasta')} ${esc(l.fecha_fin || '—')} ${l.dias_restantes !== undefined ? '(' + l.dias_restantes + T(' jours)', ' días)') : ''}</p>`;
}

async function activarLicencia() {
  $('#error-licencia').textContent = '';
  try {
    ESTADO.licencia = await api('/api/licencia', { method: 'POST', body: { clave: $('#licencia-clave').value } });
    pintarLicencia();
    pintarLicenciaVista();
  } catch (e) { $('#error-licencia').textContent = e.message; }
}

async function pintarUsuarios() {
  const filas = await api('/api/usuarios').catch(() => []);
  $('#tabla-usuarios tbody').innerHTML = filas.length ? filas.map((u) => `
    <tr><td>${esc(u.usuario)}</td><td>${esc(u.nombre)}</td><td>${esc(u.rol)}</td><td class="tenue">${esc(u.ultimo_acceso || '—')}</td></tr>`).join('')
    : '<tr><td colspan="4" class="vacio">Sin datos.</td></tr>';
}

async function crearUsuario(ev) {
  ev.preventDefault();
  const f = ev.target;
  try {
    await api('/api/usuarios', { method: 'POST', body: { usuario: f.usuario.value, nombre: f.nombre.value, rol: f.rol.value, password: f.password.value } });
    f.reset();
    $('#usuario-ok').textContent = 'Usuario creado.';
    pintarUsuarios();
  } catch (e) { $('#usuario-ok').textContent = e.message; }
}

// ------------------------------------------------------------------ actualizaciones
let ACT = { estado: null, comprobada: null };
const T = (fr, es) => ((window.PT && window.PT.idioma && window.PT.idioma() === 'es') ? es : fr);

// Mises à jour: se lee del repositorio público de versiones, sin token.
async function pintarActualizaciones(enDirecto) {
  let e;
  try { e = await api('/api/actualizacion'); } catch (err) { return; }
  ACT.estado = e;
  ACT.confirmada = null;
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('#maj-instalada', 'pingTaller ' + e.version);
  set('#maj-ultima', e.ultima_version || '—');
  set('#maj-fecha', e.ultima_comprobacion ? String(e.ultima_comprobacion).slice(0, 16).replace('T', ' ') : '—');
  mensajeActualizacion('');
  boutonInstalar(false);
  // À l'ouverture de l'écran par l'utilisateur, la vérification part en direct ;
  // au démarrage du programme, on se contente de la réponse en cache.
  await comprobarActualizacion(enDirecto === true);
}

function mensajeActualizacion(t, esError) {
  const el = $('#act-estado');
  if (!el) return;
  el.textContent = t;
  el.className = esError ? 'error' : 'tenue';
  el.setAttribute('role', esError ? 'alert' : 'status');
}
function mensajeHtml(h) { const el = $('#act-estado'); if (el) el.innerHTML = h; }

// El botón Instalar solo existe cuando hay de verdad una versión más nueva que
// la instalada. Si no, no se muestra: un botón que no puede hacer nada es una
// trampa.
function boutonInstalar(visible, texto) {
  const b = $('#btn-descargar-actualizacion');
  if (!b) return;
  b.hidden = !visible;
  b.disabled = false;
  b.textContent = texto || T('Installer', 'Instalar');
}

async function comprobarActualizacion(forzar) {
  mensajeActualizacion(T('Recherche en cours…', 'Comprobando…'));
  const b0 = $('#btn-descargar-actualizacion');
  if (b0) { b0.hidden = true; b0.disabled = true; }
  ACT.confirmada = null;
  try {
    const r = await api('/api/actualizacion/comprobar', { method: 'POST', body: { forzar: forzar === true } });
    ACT.comprobada = r;
    const ult = r.version_nueva || r.ultima_version; if (ult) { const el = $('#maj-ultima'); if (el) el.textContent = ult; }
    if (r.comprobado_en) { const el = $('#maj-fecha'); if (el) el.textContent = String(r.comprobado_en).slice(0, 16).replace('T', ' '); }
    if (!r.ok) {
      boutonInstalar(false);
      const motivos = {
        sin_releases: T('Aucune version publiée pour le moment dans le dépôt des mises à jour.', 'Todavía no hay ninguna versión publicada.'),
        sin_conexion: T('Pas de connexion à GitHub. Vérifiez internet et réessayez.', 'Sin conexión con GitHub. Compruebe internet y vuelva a intentarlo.'),
        sin_archivo: T('La dernière version publiée ne contient pas de fichier à installer.', 'La última versión publicada no trae archivo para instalar.'),
        sin_huella: T('La dernière version est publiée sans empreinte sha256 : installation refusée par sécurité.', 'La última versión se publicó sin huella sha256: instalación rechazada por seguridad.'),
      };
      if (r.motivo === 'error_http' && (r.codigo === 403 || r.limite_peticiones)) {
        const min = r.reintentar_en_min || 60;
        mensajeActualizacion(T('GitHub a refusé la demande (limite de requêtes, 403). Réessai dans ' + min + ' minutes.',
          'GitHub rechazó la solicitud (límite de peticiones, 403). Reintento en ' + min + ' minutos.'), true);
        return;
      }
      if (r.motivo === 'error_http') { mensajeActualizacion(T('GitHub a répondu avec une erreur (', 'GitHub respondió con un error (') + (r.codigo || '?') + ').', true); return; }
      mensajeActualizacion(motivos[r.motivo] || T('La recherche de mise à jour a échoué.', 'La comprobación de actualización falló.'), true);
      return;
    }
    const nueva = r.hay_nueva === true && r.version_nueva && String(r.version_nueva) !== String(r.version_actual);
    if (!nueva) {
      boutonInstalar(false);
      mensajeActualizacion(T('Vous êtes à la dernière version (', 'Está en la última versión (') + r.version_actual + ').' +
        (r.cache ? ' ' + T('Résultat de la vérification de ', 'Resultado de la comprobación de ') + String(r.comprobado_en).slice(11, 16) : ''));
      return;
    }
    boutonInstalar(!!r.descarga);
    mensajeActualizacion(T('Version ', 'Versión ') + r.version_nueva + T(' disponible. Cliquez sur Installer.', ' disponible. Pulse Instalar.'));
  } catch (e) { boutonInstalar(false); mensajeActualizacion(e.message, true); }
}

async function instalarActualizacion() {
  const b = $('#btn-descargar-actualizacion');
  const r0 = ACT.comprobada || {};
  const v = r0.version_nueva || '';
  // Dos clics dentro de la página, nunca un cuadro de diálogo del sistema: si el
  // diálogo no aparece, el botón parece muerto y se pulsa sin fin.
  if (!ACT.confirmada) {
    ACT.confirmada = true;
    if (b) b.textContent = T("Confirmer l'installation", 'Confirmar la instalación');
    mensajeActualizacion(T('Cliquez encore une fois pour installer la version ', 'Pulse otra vez para instalar la versión ') + v +
      T('. La fenêtre va se fermer et se rouvrir seule.', '. La ventana se cerrará y se abrirá sola.'));
    return;
  }
  ACT.confirmada = null;
  if (b) { b.disabled = true; b.textContent = T('Installation…', 'Instalando…'); }
  let seg = 0;
  const reloj = setInterval(() => {
    seg += 1;
    mensajeActualizacion(T('Téléchargement en cours… ', 'Descargando… ') + seg + ' s');
  }, 1000);
  try {
    mensajeActualizacion(T('Téléchargement en cours… 0 s', 'Descargando… 0 s'));
    const r = await api('/api/actualizacion/descargar', { method: 'POST' });
    clearInterval(reloj);
    const mo = Math.round((r.tamano || 0) / 104857.6) / 10;
    mensajeActualizacion(T('Installation de la version ', 'Instalando la versión ') + r.version + ' (' + mo + T(' Mo)…', ' MB)…'));
    await api('/api/actualizacion/aplicar', { method: 'POST' });
    mensajeActualizacion(T('Mise à jour en cours : la fenêtre va se fermer et se rouvrir seule dans quelques secondes.', 'Actualización en marcha: la ventana se cerrará y se abrirá sola en unos segundos.'));
  } catch (e) {
    clearInterval(reloj);
    mensajeActualizacion(e.message, true);
    boutonInstalar(true);
    ACT.confirmada = null;
    // Si el error dice que ya está al día, se repinta la pantalla con la verdad.
    if (/ltima versi|derni.re version/i.test(e.message)) comprobarActualizacion(true);
  }
}


// ------------------------------------------------------------------ escáner por cámara
// Sin servicios en la nube: el decodificador (ZXing, Apache-2.0) va dentro de la
// aplicación, en public/vendor, y funciona sin internet. La cámara solo se pide
// al pulsar el botón. El lector USB no cambia: escribe y pulsa Enter.
let ESCANER = { activo: false, flujo: null, lector: null, reloj: null, lienzo: null };

function mensajeEscaner(clave, textoOriginal) {
  const el = $('#escaner-msg');
  if (!el) return;
  el.dataset.i18n = clave || '';
  el.dataset.esOriginal = textoOriginal || '';
  el.textContent = clave && window.PT ? window.PT.t(clave, textoOriginal) : (textoOriginal || '');
}

function alLeerCodigo(texto) {
  const codigo = String(texto || '').trim();
  cerrarEscaner();
  if (!codigo) return;
  const campo = $('#escaneo');
  if (campo) campo.value = '';
  buscarCodigo(codigo);
  if (campo) campo.focus();
}

// Un fotograma cada 150 ms: suficiente para leer y no calentar el procesador.
function bucleEscaner() {
  if (!ESCANER.activo) return;
  const Z = window.ZXing;
  const video = $('#escaner-video');
  let leido = null;
  try {
    if (Z && video && video.readyState >= 2 && video.videoWidth > 0) {
      const lienzo = ESCANER.lienzo;
      if (lienzo.width !== video.videoWidth || lienzo.height !== video.videoHeight) {
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
      }
      const ctx = lienzo.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, lienzo.width, lienzo.height);
      const mapa = new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(lienzo)));
      leido = ESCANER.lector.decode(mapa).getText();
    }
  } catch { /* este fotograma no tiene código legible: se prueba el siguiente */ }
  if (leido) { alLeerCodigo(leido); return; }
  ESCANER.reloj = setTimeout(bucleEscaner, 150);
}

async function abrirEscaner() {
  const caja = $('#escaner');
  if (!caja) return;
  caja.classList.remove('oculto');
  const video = $('#escaner-video');
  const Z = window.ZXing;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    mensajeEscaner('esc.sinCamara', "Cet ordinateur n'a pas de caméra utilisable. Le lecteur USB marche comme avant : tapez le code et appuyez sur Entrée.");
    return;
  }
  if (!Z || typeof Z.MultiFormatReader === 'undefined') {
    mensajeEscaner('esc.sinLector', 'Le lecteur de codes est introuvable dans cette installation. Le lecteur USB marche comme avant.');
    return;
  }

  mensajeEscaner('esc.buscando', 'Ouverture de la caméra…');
  try {
    ESCANER.flujo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (e) {
    const nombre = (e && (e.name || e.code)) || '';
    if (nombre === 'NotAllowedError' || nombre === 'SecurityError') {
      mensajeEscaner('esc.denegado', "L'accès à la caméra a été refusé. Autorisez la caméra pour pingTaller dans Windows, puis réessayez. Le lecteur USB marche comme avant.");
    } else if (nombre === 'NotFoundError' || nombre === 'OverconstrainedError') {
      mensajeEscaner('esc.sinCamara', "Aucune caméra trouvée sur cet ordinateur. Le lecteur USB marche comme avant.");
    } else if (nombre === 'NotReadableError' || nombre === 'TrackStartError') {
      mensajeEscaner('esc.ocupada', "La caméra est utilisée par un autre programme. Fermez-le, puis réessayez.");
    } else {
      mensajeEscaner('esc.fallo', "La caméra n'a pas pu démarrer (" + (nombre || 'erreur inconnue') + "). Le lecteur USB marche comme avant.");
    }
    return;
  }

  try {
    if (video) {
      video.srcObject = ESCANER.flujo;
      await video.play();
    }
    const pistas = new Map();
    pistas.set(Z.DecodeHintType.POSSIBLE_FORMATS, [
      Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A,
      Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39,
    ]);
    pistas.set(Z.DecodeHintType.TRY_HARDER, true);
    ESCANER.lector = new Z.MultiFormatReader();
    ESCANER.lector.setHints(pistas);
    ESCANER.lienzo = document.createElement('canvas');
    ESCANER.activo = true;
    mensajeEscaner('esc.aide', 'Présentez le code-barres devant la caméra.');
    bucleEscaner();
  } catch (e) {
    mensajeEscaner('esc.fallo', "La caméra n'a pas pu démarrer. Le lecteur USB marche comme avant.");
    ESCANER.activo = false;
  }
}

function cerrarEscaner() {
  ESCANER.activo = false;
  if (ESCANER.reloj) { clearTimeout(ESCANER.reloj); ESCANER.reloj = null; }
  ESCANER.lector = null;
  const video = $('#escaner-video');
  try {
    if (ESCANER.flujo && ESCANER.flujo.getTracks) ESCANER.flujo.getTracks().forEach((t) => t.stop());
    ESCANER.flujo = null;
    if (video) video.srcObject = null;
  } catch { /* nada */ }
  const caja = $('#escaner');
  if (caja) caja.classList.add('oculto');
  const campo = $('#escaneo');
  if (campo && document.activeElement !== campo) campo.focus();
}

// ------------------------------------------------------------------ modal
function abrirModal(titulo, html, ancha = false) {
  $('#modal-titulo').textContent = titulo;
  $('#modal-cuerpo').innerHTML = html;
  const caja = document.querySelector('#modal .modal-caja');
  if (caja) caja.classList.toggle('ancha', !!ancha);
  $('#modal').classList.remove('oculto');
}
function cerrarModal() { $('#modal').classList.add('oculto'); $('#modal-cuerpo').innerHTML = ''; }

// ------------------------------------------------------------------ eventos
function enlazar() {
  // acceso
  $('#form-login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    $('#error-login').textContent = '';
    try {
      await api('/api/login', { method: 'POST', body: { usuario: ev.target.usuario.value, password: ev.target.password.value } });
      ESTADO.usuario = (await api('/api/estado')).usuario;
      await entrarEnApp();
    } catch (e) { $('#error-login').textContent = e.message; }
  });
  $('#form-setup').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    $('#error-setup').textContent = '';
    if (f.password.value !== f.password2.value) { $('#error-setup').textContent = 'Las contraseñas no coinciden.'; return; }
    try {
      await api('/api/setup', { method: 'POST', body: { usuario: f.usuario.value, nombre: f.nombre.value, password: f.password.value } });
      await api('/api/empresa', { method: 'PUT', body: { nombre: f.nombre_empresa.value, cif_nif: f.cif_nif.value, direccion: f.direccion.value, ciudad: f.ciudad.value, telefono: f.telefono.value, email: f.email.value, color_primario: '#0f766e', color_secundario: '#f59e0b', tema: 'classique', moneda: 'EUR' } });
      ESTADO.usuario = (await api('/api/estado')).usuario;
      await entrarEnApp();
    } catch (e) { $('#error-setup').textContent = e.message; }
  });

  // navegación
  $$('#menu a').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); location.hash = a.dataset.vista; }));
  window.addEventListener('hashchange', () => irA(location.hash.slice(1)));
  // Accordéons de la barre latérale, comme dans RH CONNECT : un seul
  // groupe ouvert à la fois, chevron qui pivote, ouverture animée.
  // Un clic sur un titre de groupe ouvre ou referme ce groupe seulement ; les
  // autres ne bougent pas. Écouteur délégué et posé une seule fois : le menu
  // est reconstruit au démarrage, et deux écouteurs sur le même bouton
  // s'annulaient (un clic ouvrait puis refermait aussitôt).
  if (!window.__ptMenuDelegado) {
    window.__ptMenuDelegado = true;
    document.addEventListener('click', (ev) => {
      const b = ev.target && ev.target.closest ? ev.target.closest('#menu .sgh') : null;
      if (b && b.parentElement) b.parentElement.classList.toggle('open');
    });
  }

  // Los siete temas de RH CONNECT, en su orden, con el mismo defecto (classique).
  const TEMAS = ['classique', 'turquoise', 'aurore', 'atelier', 'papier', 'societe', 'ivoire'];
  // Apparence : las tarjetas de tema, como en Paramètres de RH CONNECT.
  const NOMBRES_TEMA = { classique: 'Classique', turquoise: 'Turquoise', aurore: 'Aurore', atelier: 'Atelier', papier: 'Papier', societe: 'Société', ivoire: 'Ivoire' };
  const MUESTRAS = { classique: '#1f3a5f', turquoise: '#0c8d73', aurore: '#6b3fd8', atelier: '#0f7a6a', papier: '#cfc7ad', societe: '#263445', ivoire: '#d9c9a8' };
  function pintarTemas() {
    const caja = $('#temas'); if (!caja) return;
    const actual = document.documentElement.dataset.theme || 'classique';
    caja.innerHTML = TEMAS.map((k) => '<button type="button" class="tcard' + (k === actual ? ' on' : '') + '" data-tema="' + k + '"><span class="sw" style="background:' + (MUESTRAS[k] || '#888') + '"></span>' + (NOMBRES_TEMA[k] || k) + (k === actual ? ' ✓' : '') + '</button>').join('');
    $$('#temas .tcard').forEach((b) => b.addEventListener('click', () => {
      document.documentElement.dataset.theme = b.dataset.tema;
      localStorage.setItem('ptTema', b.dataset.tema);
      if (ESTADO.empresa) aplicarMarca(ESTADO.empresa);
      pintarTemas();
    }));
  }
  pintarTemas();
  // Paramètres: lista de secciones a la izquierda, como en RH CONNECT.
  $$('#pnav .psel').forEach((b) => b.addEventListener('click', () => {
    $$('#pnav .psel').forEach((x) => x.classList.toggle('activo', x === b));
    $$('.psec').forEach((sec) => sec.classList.toggle('oculto', sec.dataset.psec !== b.dataset.psec));
    // Ouvrir l'écran des mises à jour lance une vérification en direct :
    // l'utilisateur qui vient voir veut la vérité, pas une réponse en cache.
    if (b.dataset.psec === 'maj' && typeof pintarActualizaciones === 'function') pintarActualizaciones(true);
  }));
  const btnRefCaja = $('#btn-refrescar-caja');
  if (btnRefCaja) btnRefCaja.addEventListener('click', conGiro(btnRefCaja, () => refrescarAhora({ limpiar: true })));
  const btnRef = $('#btn-actualizar');
  if (btnRef) btnRef.addEventListener('click', conGiro(btnRef, () => refrescarAhora({ limpiar: true })));
  $$('[data-ir]').forEach((b) => b.addEventListener('click', () => { location.hash = b.dataset.ir; }));
  const fijarIdioma = (idi) => {
    if (window.PT) window.PT.ponerIdioma(idi);
    if (window.PT_PLAN) window.PT_PLAN.idioma(idi);
    const el = $('#idioma-actual'); if (el) el.textContent = idi === 'fr' ? 'Français' : 'Español';
    const cta = $('#cta-idioma'); if (cta) cta.textContent = idi === 'fr' ? 'Français' : 'Español';
  };
  const bl = $('#btn-lang-fr'); if (bl) bl.addEventListener('click', () => fijarIdioma('fr'));
  const be = $('#btn-lang-es'); if (be) be.addEventListener('click', () => fijarIdioma('es'));
  const temaGuardado = localStorage.getItem('ptTema');
  if (TEMA_VALIDO(temaGuardado)) document.documentElement.dataset.theme = temaGuardado;
  function TEMA_VALIDO(t) { return TEMAS.includes(t); }
  // Idioma: frances por defecto, espanol a un clic. Se aplica antes de pintar.
  if (window.PT) window.PT.aplicarIdioma();
  $('#btn-salir').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); location.reload(); });

  // caja: dos formas de meter un código en el mismo campo.
  // - Lector USB: suelta el código de golpe, más rápido de lo que teclea una
  //   persona, y a veces manda Enter o Tab al final. Se detecta por el ritmo de
  //   las teclas: si el bloque es rápido, el código va directo al ticket.
  // - A mano: tecleo normal, y la rejilla se filtra sola mientras escribe.
  $('#escaneo').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || (ev.key === 'Tab' && !ev.shiftKey)) {
      ev.preventDefault();
      if (LECTOR.reloj) { clearTimeout(LECTOR.reloj); LECTOR.reloj = null; }
      const v = ev.target.value;
      // Seul un vrai scan (rafale du lecteur) ajoute une ligne au ticket. Une
      // frappe à la main garde son texte et filtre la grille : jamais d'ajout,
      // jamais de bip d'erreur, jamais de champ vidé.
      if (ritmoLector()) { ev.target.value = ''; procesarCodigo(v); return; }
      pintarCaja();
      return;
    }
    if (ev.key && ev.key.length === 1) anotarTecla();
  });
  $('#escaneo').addEventListener('input', (ev) => {
    const limpio = String(ev.target.value || '').replace(/[\r\n\t]+/g, '');
    if (limpio !== ev.target.value) ev.target.value = limpio;
    pintarCaja();
    if (LECTOR.reloj) { clearTimeout(LECTOR.reloj); LECTOR.reloj = null; }
    // Un lector que no manda Enter ni Tab: el código se da por terminado solo
    // cuando el bloque de teclas fue rápido y el campo lleva un código entero.
    LECTOR.reloj = setTimeout(() => {
      LECTOR.reloj = null;
      const campo = $('#escaneo');
      const valor = String((campo && campo.value) || '').replace(/[\r\n\t]+/g, '').trim();
      if (valor.length < 6 || !ritmoLector()) return;
      if (campo) campo.value = '';
      procesarCodigo(valor);
    }, 70);
  });
  $('#btn-buscar-caja').addEventListener('click', () => { pintarCaja(); });
  // El botón es solo un icono: el nombre va en el title y en el aria-label, y
  // se traduce con el resto de la interfaz.
  const etiquetarBuscar = () => {
    const b = $('#btn-buscar-caja');
    if (!b) return;
    const texto = window.PT ? window.PT.t('caja.buscar', 'Rechercher (Entrée)') : 'Rechercher (Entrée)';
    b.setAttribute('aria-label', texto);
    b.title = texto;
  };
  etiquetarBuscar();
  document.addEventListener('idioma-cambiado', etiquetarBuscar);
  // La cámara es una opción de Paramètres, apagada por defecto: el camino
  // normal es el lector USB.
  if ($('#btn-escaner')) $('#btn-escaner').addEventListener('click', abrirEscaner);
  if ($('#escaner-cerrar')) $('#escaner-cerrar').addEventListener('click', cerrarEscaner);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && $('#escaner') && !$('#escaner').classList.contains('oculto')) cerrarEscaner(); });
  $('#caja-categoria').addEventListener('change', pintarCaja);
  cargarAjustesCaja();
  // El campo queda listo siempre: cualquier clic que no caiga en otro campo,
  // en la ventana de la cámara o en un diálogo abierto devuelve el foco al
  // campo de referencia, sin que haya que hacer clic dentro.
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('input, select, textarea')) return;
    if (t.closest('#escaner')) return;
    if (t.closest('.modal:not(.oculto)')) return;
    enfocarEscaneo();
  });
  $('#btn-cobrar').addEventListener('click', cobrar);
  $('#btn-vaciar').addEventListener('click', () => { CARRITO = []; pintarCarrito(); });

  // productos
  ['#prod-buscar', '#prod-categoria', '#prod-bajo'].forEach((sel) => $(sel).addEventListener('input', () => pintarProductos()));
  $('#btn-nuevo-producto').addEventListener('click', () => modalProducto(null));

  // categorías / servicios
  $('#btn-nueva-categoria').addEventListener('click', async () => {
    const nombre = $('#cat-nombre').value.trim();
    if (!nombre) return;
    try { await api('/api/categorias', { method: 'POST', body: { nombre } }); $('#cat-nombre').value = ''; await cargarCatalogo(); pintarCategorias(); } catch (e) { alert(e.message); }
  });
  $('#btn-nuevo-servicio').addEventListener('click', async () => {
    const nombre = $('#serv-nombre').value.trim();
    if (!nombre) return;
    try {
      await api('/api/servicios', { method: 'POST', body: { nombre, precio_cent: aCent($('#serv-precio').value) } });
      $('#serv-nombre').value = ''; $('#serv-precio').value = '';
      pintarServicios();
    } catch (e) { alert(e.message); }
  });

  // stock
  ['#stock-buscar', '#stock-bajo'].forEach((sel) => $(sel).addEventListener('input', () => pintarStock()));

  // taller
  $('#taller-estado').addEventListener('change', () => pintarTaller());
  $('#taller-buscar').addEventListener('input', () => pintarTaller());
  $('#btn-nueva-orden').addEventListener('click', () => formReparacion(null));

  // facturación y compras
  $('#fac-buscar').addEventListener('input', () => pintarFacturacion());
  $('#btn-facturar-venta').addEventListener('click', () => modalFacturarVenta());
  $('#btn-nuevo-abono-cliente').addEventListener('click', () => modalAbono('cliente'));
  $('#comp-buscar').addEventListener('input', () => pintarCompras());
  $('#btn-nueva-compra').addEventListener('click', () => formCompra(null));
  $('#btn-nuevo-abono-proveedor').addEventListener('click', () => modalAbono('proveedor'));
  // actualizaciones
  $('#btn-comprobar-actualizacion').addEventListener('click', () => comprobarActualizacion(true));
  $('#btn-descargar-actualizacion').addEventListener('click', () => instalarActualizacion());

  // ajustes
  $('#form-empresa').addEventListener('submit', guardarEmpresa);
  $('#btn-activar-licencia').addEventListener('click', activarLicencia);
  $('#form-usuario').addEventListener('submit', crearUsuario);

  // modal
  $('#modal-cerrar').addEventListener('click', cerrarModal);
  $('#modal').addEventListener('click', (ev) => { if (ev.target.id === 'modal') cerrarModal(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { cerrarModal(); $('#ticket').classList.add('oculto'); } });
}

enlazar();
arrancar();

