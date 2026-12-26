// Página somente leitura: tudo vem de treino.json.
const POR_VEZ = 24;
const ATRIBUTOS = [['vida', 'Vida'], ['ataque', 'Ataque'], ['defesa', 'Defesa'], ['ninjutsu', 'Ninjutsu'], ['resistencia', 'Resistência']];
let dados = null;
let mostrando = {};

function cartao(n) {
  const url = imagem(n.ninja);
  return '<li class="desp-item">' +
    '<div class="treino-topo"><div class="portrait"><i class="fa-solid fa-user-ninja"></i>' +
      (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
      '<div><h3>' + esc(n.ninja) + '</h3><p><span class="tag">' + esc(n.elemento) + '</span></p>' +
      '<p class="desp-estado">' + num(n.folhas_faltando) + ' folhas <small>' + n.percentual + '%</small></p></div></div>' +
    '<div class="desp-barra"><i style="width:' + n.percentual + '%"></i></div>' +
    '<ul class="desp-mats treino-niveis">' + ATRIBUTOS.map(function(a) {
      const nivel = n[a[0]];
      return '<li class="' + (nivel < dados.nivel_maximo ? 'falta' : 'ok') + '"><span>' + a[1] + '</span><b>' + nivel + '/' + dados.nivel_maximo + '</b></li>';
    }).join('') + '</ul></li>';
}

function desenhar() {
  const busca = semAcento($('busca').value.trim());
  const ninjas = dados.ninjas.filter(function(n) { return semAcento(n.ninja).includes(busca); });
  const grupos = [
    ['Quase prontos', function(n) { return n.percentual >= 75 && n.folhas_faltando; }],
    ['Faltam treinar', function(n) { return n.percentual > 0 && n.percentual < 75; }],
    ['Zerados', function(n) { return n.percentual === 0; }],
    ['No máximo', function(n) { return !n.folhas_faltando; }],
  ];
  $('lista').innerHTML = grupos.map(function(g, i) {
    const lista = ninjas.filter(g[1]);
    if (!lista.length) return '';
    const total = lista.reduce(function(s, n) { return s + n.folhas_faltando; }, 0);
    const limite = mostrando[i] || POR_VEZ;
    const titulo = '<h2 class="desp-titulo">' + g[0] + ' <small>' + plural(lista.length, '1 ninja', 'ninjas') +
      (total ? ' · ' + num(total) + ' folhas' : '') + '</small></h2>';
    if (!total) {
      return '<section>' + titulo + '<div class="desp-item">' + (lista.length <= 6 ? rostos(lista) :
        '<details' + (busca ? ' open' : '') + '><summary>Ver os ' + num(lista.length) + ' ninjas</summary>' + rostos(lista) + '</details>') + '</div></section>';
    }
    return '<section>' + titulo + '<ul class="treino-grade">' + lista.slice(0, limite).map(cartao).join('') + '</ul>' +
      (lista.length > limite ? '<button class="btn btn-ghost btn-full" type="button" data-mais="' + i + '">Mostrar mais (' + (lista.length - limite) + ')</button>' : '') + '</section>';
  }).join('');
  $('aviso').textContent = ninjas.length ? '' : 'Nenhum ninja encontrado.';
}

function montar() {
  const r = dados.resumo;
  $('resumo').innerHTML =
    '<span><b>' + r.completos + '</b> no máximo (' + dados.nivel_maximo + ')</span><span><b>' + r.faltando + '</b> para treinar</span>' +
    '<span><b>' + num(dados.folhas) + '</b> folhas em estoque</span><span><b>' + num(r.folhas_faltando) + '</b> folhas faltando</span>';
  desenhar();
}

$('busca').addEventListener('input', function() { if (dados) { mostrando = {}; desenhar(); } });
$('lista').addEventListener('click', function(e) {
  const i = e.target.dataset.mais;
  if (i == null) return;
  mostrando[i] = (mostrando[i] || POR_VEZ) + POR_VEZ;
  desenhar();
});

fetch('treino.json', { cache: 'no-cache' })
  .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then(function(j) { dados = j; montar(); })
  .catch(function(e) {
    console.error(e);
    $('aviso').textContent = 'Não deu para carregar os treinos. Recarregue a página.';
  });
