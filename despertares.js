// Página somente leitura: tudo vem de despertares.json.
const POR_VEZ = 30;
let dados = null;
let mostrando = POR_VEZ;

const $ = function(id) { return document.getElementById(id); };

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) { return '&#' + c.charCodeAt(0) + ';'; });
}

function num(v) { return Number(v).toLocaleString('pt-BR'); }

function semAcento(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Mesma regra de imagem do app.js.
function imagem(nome) {
  const path = NINJA_IMAGES[semAcento(nome).replace(/[^a-z0-9&]/g, '')];
  if (!path) return '';
  if (path.indexOf('img/') === 0) return path;
  const p = path.split('?');
  return 'https://static.wikia.nocookie.net/narutoonline2252/images/' + p[0] +
    '/revision/latest/scale-to-width-down/160?' + (p[1] || '');
}

function falta(n) { return n === 1 ? 'Falta 1 item' : 'Faltam ' + num(n) + ' itens'; }

function item(n) {
  const url = imagem(n.ninja);
  const materiais = n.materiais.map(function(m) {
    return '<li class="' + (m.falta ? 'falta' : 'ok') + '"><span>' + esc(m.nome) + '</span><b>' + num(m.tem) + '/' + num(m.precisa) + '</b></li>';
  }).join('');
  const estado = n.no_teto ? 'No máximo' : n.itens_faltando ? falta(n.itens_faltando) : 'Pronto para despertar';
  return '<li class="desp-item' + (n.no_teto ? ' teto' : '') + '">' +
    '<div class="desp-topo">' +
      '<div class="portrait"><i class="fa-solid fa-user-ninja"></i>' +
        (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
      '<div class="desp-info">' +
        '<h3>' + (n.posicao ? '<span class="desp-pos">' + n.posicao + 'º</span> ' : '') + esc(n.ninja) + '</h3>' +
        '<p><span class="tag desp-' + esc(n.cor.toLowerCase()) + '">' + esc(n.nivel_texto) + '</span> <span class="tag">' + esc(n.elemento) + '</span></p>' +
        '<p class="desp-estado">' + estado + (n.no_teto ? '' : ' <small>' + n.percentual + '%</small>') + '</p>' +
      '</div>' +
    '</div>' +
    (n.no_teto ? '' : '<div class="desp-barra"><i style="width:' + n.percentual + '%"></i></div><ul class="desp-mats">' + materiais + '</ul>') +
    '</li>';
}

function desenhar() {
  const busca = semAcento($('busca').value.trim());
  const nivel = $('nivel').value;
  const lista = dados.ninjas.filter(function(n) {
    return (nivel === 'subir' ? !n.no_teto : n.nivel_texto === nivel) && semAcento(n.ninja).includes(busca);
  });
  $('lista').innerHTML = lista.slice(0, mostrando).map(item).join('');
  $('aviso').textContent = lista.length ? '' : 'Nenhum ninja encontrado.';
  $('mais').classList.toggle('hidden', lista.length <= mostrando);
  $('mais').textContent = 'Mostrar mais (' + Math.max(0, lista.length - mostrando) + ')';
}

function filtrar() { mostrando = POR_VEZ; desenhar(); }

function montar() {
  const r = dados.resumo;
  $('resumo').innerHTML =
    '<span><b>' + r.no_teto + '</b> no +7</span><span><b>' + r.para_subir + '</b> para subir</span>' +
    '<span><b>' + r.prontos + '</b> prontos agora</span>' +
    '<span>Atualizado em <b>' + new Date(dados.atualizado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</b></span>';

  $('estoque').innerHTML = dados.estoque.filter(function(e) { return e.ninjas_esperando; }).map(function(e) {
    return '<div><span>' + esc(e.nome) + '</span><b>' + num(e.tem) + '</b><small>' +
      (e.ninjas_esperando === 1 ? '1 ninja esperando' : num(e.ninjas_esperando) + ' ninjas esperando') + '</small></div>';
  }).join('');

  const niveis = new Map();
  dados.ninjas.forEach(function(n) { niveis.set(n.nivel_texto, (niveis.get(n.nivel_texto) || 0) + 1); });
  $('nivel').add(new Option('Todos para subir (' + r.para_subir + ')', 'subir'));
  Array.from(niveis.keys()).sort().forEach(function(t) { $('nivel').add(new Option(t + ' (' + niveis.get(t) + ')', t)); });
  desenhar();
}

$('busca').addEventListener('input', function() { if (dados) filtrar(); });
$('nivel').addEventListener('change', filtrar);
$('mais').addEventListener('click', function() { mostrando += POR_VEZ; desenhar(); });

fetch('despertares.json', { cache: 'no-cache' })
  .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then(function(j) { dados = j; montar(); })
  .catch(function(e) {
    console.error(e);
    $('aviso').textContent = 'Não deu para carregar os despertares. Recarregue a página.';
  });
