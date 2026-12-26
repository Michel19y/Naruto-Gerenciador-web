// Página somente leitura: tudo vem de despertares.json.
let dados = null;

function falta(n) { return n === 1 ? 'Falta 1 item' : 'Faltam ' + num(n) + ' itens'; }

// Junta quem está no mesmo grau e precisa exatamente dos mesmos itens.
function agrupar(ninjas) {
  const grupos = new Map();
  ninjas.forEach(function(n) {
    const chave = n.nivel_texto + '|' + n.materiais.map(function(m) { return m.nome + m.precisa; }).join('|');
    if (!grupos.has(chave)) grupos.set(chave, { base: n, ninjas: [] });
    grupos.get(chave).ninjas.push(n);
  });
  return Array.from(grupos.values()).sort(function(a, b) {
    return a.base.no_teto - b.base.no_teto || a.base.itens_faltando - b.base.itens_faltando ||
      b.base.percentual - a.base.percentual || b.base.nivel - a.base.nivel;
  });
}

function caixa(g, comGrau, abrir) {
  const b = g.base;
  const total = g.ninjas.length;
  const materiais = b.materiais.map(function(m) {
    return '<li class="' + (m.falta ? 'falta' : 'ok') + '"><span>' + esc(m.nome) + '</span><b>' + num(m.tem) + '/' + num(m.precisa) + '</b></li>';
  }).join('');
  return '<article class="desp-item">' +
    '<p class="desp-estado">' + (comGrau ? '<span class="tag desp-' + esc(b.cor.toLowerCase()) + '">' + esc(b.nivel_texto) + '</span> ' : '') +
      (b.no_teto ? 'No máximo' : (b.itens_faltando ? falta(b.itens_faltando) : 'Pronto para despertar') + (total > 1 ? ' para cada um' : '')) +
      (b.no_teto ? '' : ' <small>' + b.percentual + '%</small>') + '</p>' +
    (b.no_teto ? '' : '<div class="desp-barra"><i style="width:' + b.percentual + '%"></i></div><ul class="desp-mats">' + materiais + '</ul>') +
    (total <= 6 ? rostos(g.ninjas) :
      '<details' + (abrir ? ' open' : '') + '><summary>Ver os ' + num(total) + ' ninjas</summary>' + rostos(g.ninjas) + '</details>') +
    '</article>';
}

function desenhar() {
  const busca = semAcento($('busca').value.trim());
  const ninjas = dados.ninjas.filter(function(n) { return semAcento(n.ninja).includes(busca); });
  const grupos = agrupar(ninjas);
  let html;
  if ($('ordem').value === 'perto') {
    html = grupos.filter(function(g) { return !g.base.no_teto; }).map(function(g) { return caixa(g, true, busca); }).join('');
  } else {
    // Do grau mais alto (Vermelho +7) para o mais baixo; dentro dele, quem falta menos primeiro.
    const altura = function(n) { return n.niveis_ate_mais_7 == null ? -1 : n.nivel; };
    const graus = new Map();
    grupos.forEach(function(g) {
      if (!graus.has(g.base.nivel_texto)) graus.set(g.base.nivel_texto, []);
      graus.get(g.base.nivel_texto).push(g);
    });
    html = Array.from(graus.values()).sort(function(a, b) { return altura(b[0].base) - altura(a[0].base); }).map(function(gs) {
      const total = gs.reduce(function(s, g) { return s + g.ninjas.length; }, 0);
      return '<section><h2 class="desp-titulo desp-' + esc(gs[0].base.cor.toLowerCase()) + '">' + esc(gs[0].base.nivel_texto) +
        ' <small>' + plural(total, '1 ninja', 'ninjas') + '</small></h2>' +
        gs.map(function(g) { return caixa(g, false, busca); }).join('') + '</section>';
    }).join('');
  }
  $('lista').innerHTML = html;
  $('aviso').textContent = html ? '' : 'Nenhum ninja encontrado.';
}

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

  desenhar();
}

$('busca').addEventListener('input', function() { if (dados) desenhar(); });
$('ordem').addEventListener('change', function() { if (dados) desenhar(); });

fetch('despertares.json', { cache: 'no-cache' })
  .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then(function(j) { dados = j; montar(); })
  .catch(function(e) {
    console.error(e);
    $('aviso').textContent = 'Não deu para carregar os despertares. Recarregue a página.';
  });
