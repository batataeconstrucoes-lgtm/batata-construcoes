// Mínimo: o site funciona sem JS. Aqui só abrir uma pergunta fecha as outras (conforto no celular).
document.querySelectorAll('#perguntas details').forEach(function (d, _, todos) {
  d.addEventListener('toggle', function () {
    if (d.open) todos.forEach(function (o) { if (o !== d) o.open = false; });
  });
});

// O botão flutuante some enquanto um botão de WhatsApp grande já está na tela (não cobre o conteúdo).
(function () {
  var flut = document.querySelector('.flutuante');
  if (!flut || !('IntersectionObserver' in window)) return;
  var visiveis = new Set();
  var obs = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); });
    flut.classList.toggle('escondido', visiveis.size > 0);
  });
  document.querySelectorAll('main .btn, .servicos a').forEach(function (b) { obs.observe(b); });
})();
