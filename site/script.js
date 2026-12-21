// Mínimo: o site funciona sem JS. Aqui só abrir uma pergunta fecha as outras (conforto no celular).
document.querySelectorAll('#perguntas details').forEach(function (d, _, todos) {
  d.addEventListener('toggle', function () {
    if (d.open) todos.forEach(function (o) { if (o !== d) o.open = false; });
  });
});
