// Funções usadas pelas abas que só leem JSON (Despertares e Treino).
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

function plural(n, um, varios) { return n === 1 ? um : num(n) + ' ' + varios; }

function rostos(ninjas) {
  return '<ul class="desp-rostos">' + ninjas.map(function(n) {
    const url = imagem(n.ninja);
    return '<li><div class="portrait"><i class="fa-solid fa-user-ninja"></i>' +
      (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '</div><span>' + esc(n.ninja) + '</span></li>';
  }).join('') + '</ul>';
}
