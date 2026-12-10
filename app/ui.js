// Arranque de la interfaz: tema antes de pintar y remates del armazón.
document.documentElement.dataset.theme = localStorage.ptTema || 'classique';
document.documentElement.dataset.menu = 'classic'; // barra lateral clásica de RH CONNECT
(function () {
  function listo() {
    var tg = document.getElementById('tg-menu'), ed = document.getElementById('tg-edge');
    function tog() { document.body.classList.toggle('sc'); }
    if (tg) tg.addEventListener('click', tog);
    if (ed) ed.addEventListener('click', tog);
    var el = document.getElementById('pie-version');
    if (el) el.textContent = 'v' + (window.PT_VERSION || '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo);
  else listo();
})();
