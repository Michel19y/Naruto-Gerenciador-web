// --- FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyAbBdc-sRQcz2olK98Y9P2GfVzD6HhoBdQ",
  authDomain: "narutogerenciador.firebaseapp.com",
  projectId: "narutogerenciador",
  storageBucket: "narutogerenciador.firebasestorage.app",
  messagingSenderId: "666018579115",
  appId: "1:666018579115:web:5c554f39d5400a1cf42dee",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// --- CONSTANTS ---
const COLLECTIONS = [
  // 'pontos_guilda',       // todos comprados
  // 'pontos_lua',          // todos comprados
  'pontos_sol',
  'treino_sobrevivencia',
  // 'pontos_mensal',       // todos comprados
  'meus',
  'bloqueado',
];
const ELEMENTOS = ['Fogo', 'Água', 'Vento', 'Terra', 'Relâmpago'];
const PAGE_SIZE = 24;
const SORT_OPTIONS = ['Nome (A–Z)', 'Mais Barato (Total)', 'Mais Perto de Upar'];

const COL_NAMES = {
  pontos_guilda: 'Guilda',
  pontos_mensal: 'Mensal',
  pontos_lua: 'Lua',
  pontos_sol: 'Sol',
  treino_sobrevivencia: 'Sobrevivência',
  bloqueado: 'Bloqueado',
  meus: 'Tenho',
  Todos: 'Todos',
};

// --- STATE ---
let allNinjas = [];
let filteredNinjas = [];
let filters = { text: '', estrelas: null, elemento: 'Todos', colecao: 'Todos', sortOrder: 'Nome (A–Z)' };
let page = 1;
let editNinja = null;
let deleteTarget = null;
let addFormState = { elemento: 'Nenhum', colecao: COLLECTIONS[0] };
let editFormState = { elemento: '', colecao: '' };
let filterFormState = Object.assign({}, filters);

// --- DOM ---
const $grid = document.getElementById('cards-grid');
const $loading = document.getElementById('loading');
const $emptyState = document.getElementById('empty-state');
const $emptyMessage = document.getElementById('empty-message');
const $btnClearFilters = document.getElementById('btn-clear-filters');

// --- HELPERS ---
function colName(col) {
  return COL_NAMES[col] || col;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str == null ? '' : str)));
  return d.innerHTML;
}

function enrichNinja(n) {
  const fragAtual = n.fragmentos_atual || 0;
  const fragTotal = n.fragmentos_total || 0;
  const preco = n.preco || 0;
  const faltando = Math.max(0, fragTotal - fragAtual);
  return Object.assign({}, n, { fragmentosFaltando: faltando, custoTotal: faltando * preco });
}

// --- FILTER + SORT ---
function applyFilters() {
  let result = allNinjas.map(enrichNinja);

  if (filters.colecao && filters.colecao !== 'Todos') {
    result = result.filter(function(n) { return n.collection === filters.colecao; });
  }
  if (filters.text.trim()) {
    const lower = filters.text.toLowerCase();
    result = result.filter(function(n) { return (n.ninja || '').toLowerCase().includes(lower); });
  }
  if (filters.estrelas !== null) {
    result = result.filter(function(n) { return n.estrelas === filters.estrelas; });
  }
  if (filters.elemento && filters.elemento !== 'Todos') {
    result = result.filter(function(n) { return n.elemento === filters.elemento; });
  }
  // Ordem alfabética é a base; as outras ordenações usam o nome como desempate (sort é estável).
  result.sort(function(a, b) { return (a.ninja || '').localeCompare(b.ninja || '', 'pt-BR', { sensitivity: 'base' }); });
  if (filters.sortOrder === 'Mais Barato (Total)') {
    result.sort(function(a, b) { return (a.custoTotal || 0) - (b.custoTotal || 0); });
  } else if (filters.sortOrder === 'Mais Perto de Upar') {
    result.sort(function(a, b) { return (a.fragmentosFaltando || 0) - (b.fragmentosFaltando || 0); });
  }
  // Quem não tem o que comparar (sem preço, ou já no máximo) não entra na frente da ordenação.
  const semValor = {
    'Mais Barato (Total)': function(n) { return !n.custoTotal; },
    'Mais Perto de Upar': function(n) { return !n.fragmentos_total; },
  }[filters.sortOrder];
  if (semValor) result.sort(function(a, b) { return semValor(a) - semValor(b); });

  // Fora do A–Z, bloqueados ficam no fim para não se misturarem na ordenação.
  if (filters.sortOrder !== 'Nome (A–Z)') {
    result.sort(function(a, b) { return (a.collection === 'bloqueado') - (b.collection === 'bloqueado'); });
  }

  filteredNinjas = result;
}

// --- RESUMO ---
// Conta por nome: um mesmo ninja pode aparecer em mais de uma lista.
function renderSummary() {
  const tenho = new Map();
  const bloqueados = new Set();
  allNinjas.forEach(function(n) {
    const chave = (n.ninja || '').toLowerCase().replace(/\s*\[/, ' [');
    if (n.collection === 'bloqueado') bloqueados.add(chave);
    else tenho.set(chave, n);
  });
  const maximo = Array.from(tenho.values()).filter(function(n) {
    return n.estrelas === 5 && !n.fragmentos_total;
  }).length;
  document.getElementById('summary').innerHTML =
    '<span><b>' + tenho.size + '</b> tenho</span>' +
    '<span><b>' + maximo + '</b> no máximo</span>' +
    '<span><b>' + bloqueados.size + '</b> bloqueados</span>' +
    '<span><b>' + (tenho.size + bloqueados.size) + '</b> no total</span>';
}

// --- FIREBASE CRUD ---
async function loadNinjas() {
  setLoading(true);
  try {
    const all = [];
    for (let i = 0; i < COLLECTIONS.length; i++) {
      const col = COLLECTIONS[i];
      const snap = await db.collection(col).get();
      snap.forEach(function(d) {
        const data = d.data();
        all.push(Object.assign({}, data, {
          id: d.id,
          collection: col,
          estrelas: data.estrelas != null ? data.estrelas : null,
          elemento: data.elemento || 'Ainda não adicionado',
          fragmentos_total: data.fragmentos_total || 0,
          fragmentos_atual: data.fragmentos_atual || 0,
          preco: data.preco || 0,
        }));
      });
    }
    allNinjas = all;
    renderSummary();
    applyFilters();
    renderCards();
  } catch (e) {
    console.error('Erro ao carregar ninjas:', e);
    alert('Erro ao carregar dados do Firebase: ' + e.message);
  } finally {
    setLoading(false);
  }
}

async function saveNew(data) {
  const colecao = data.collection;
  await db.collection(colecao).add({
    ninja: data.ninja,
    preco: data.preco,
    fragmentos_atual: data.fragmentos_atual,
    fragmentos_total: data.fragmentos_total,
    saldo: data.saldo,
    estrelas: data.estrelas,
    elemento: data.elemento,
  });
  await loadNinjas();
}

async function saveEdit(oldCol, id, newCol, data) {
  if (newCol !== oldCol) {
    await db.collection(newCol).add(data);
    await db.collection(oldCol).doc(id).delete();
  } else {
    await db.collection(oldCol).doc(id).update(data);
  }
  await loadNinjas();
}

async function deleteNinja(colecao, id) {
  await db.collection(colecao).doc(id).delete();
  await loadNinjas();
}

// --- RENDER ---
function setLoading(show) {
  $loading.classList.toggle('hidden', !show);
  $grid.classList.toggle('hidden', show);
  if (show) $emptyState.classList.add('hidden');
}

function renderCards() {
  $grid.innerHTML = '';

  const hasFilters =
    filters.text ||
    filters.estrelas !== null ||
    (filters.elemento && filters.elemento !== 'Todos') ||
    (filters.colecao && filters.colecao !== 'Todos');

  if (filteredNinjas.length === 0) {
    $emptyState.classList.remove('hidden');
    $emptyMessage.textContent = hasFilters
      ? 'Nenhum ninja encontrado para o filtro atual.'
      : 'Nenhum ninja cadastrado. Adicione um novo ninja!';
    $btnClearFilters.classList.toggle('hidden', !hasFilters);
  } else {
    $emptyState.classList.add('hidden');
    page = Math.min(Math.max(1, page), totalPages());
    const inicio = (page - 1) * PAGE_SIZE;
    filteredNinjas.slice(inicio, inicio + PAGE_SIZE).forEach(function(n) { $grid.appendChild(createCard(n)); });
  }
  renderPagers();
  preloadImages();
}

// --- PAGINAÇÃO ---
function totalPages() {
  return Math.max(1, Math.ceil(filteredNinjas.length / PAGE_SIZE));
}

function goToPage(p) {
  page = p;
  renderCards();
  window.scrollTo(0, 0);
}

function renderPagers() {
  const total = totalPages();
  document.querySelectorAll('.pager').forEach(function(el) {
    el.innerHTML = '';
    el.classList.toggle('hidden', total < 2);
    if (total < 2) return;

    function arrow(icon, label, target) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-ghost';
      b.setAttribute('aria-label', label);
      b.innerHTML = '<i class="fa-solid ' + icon + '"></i>';
      b.disabled = target < 1 || target > total;
      b.addEventListener('click', function() { goToPage(target); });
      return b;
    }

    const select = document.createElement('select');
    select.className = 'input pager-select';
    select.setAttribute('aria-label', 'Ir para a página');
    for (let i = 1; i <= total; i++) {
      // Mostra o intervalo de letras de cada página, para achar o ninja mais rápido.
      const first = filteredNinjas[(i - 1) * PAGE_SIZE].ninja || '';
      const letra = filters.sortOrder === 'Nome (A–Z)' ? ' · ' + first.slice(0, 3) : '';
      select.add(new Option('Página ' + i + ' de ' + total + letra, i, false, i === page));
    }
    select.addEventListener('change', function() { goToPage(Number(select.value)); });

    el.append(arrow('fa-chevron-left', 'Página anterior', page - 1), select,
      arrow('fa-chevron-right', 'Próxima página', page + 1));
  });
}

// --- PRÉ-CARREGAMENTO ---
// Em segundo plano, nesta ordem: modal da página atual, cartões da próxima e depois todo o resto.
let preloadRound = 0;
function preloadImages() {
  const round = ++preloadRound;
  if (navigator.connection && navigator.connection.saveData) return; // respeita a economia de dados
  const inicio = (page - 1) * PAGE_SIZE;
  const em = function(largura) { return function(n) { return imageUrl(n.ninja, largura); }; };
  const urls = Array.from(new Set(
    filteredNinjas.slice(inicio, inicio + PAGE_SIZE).map(em(300))
      .concat(filteredNinjas.slice(inicio + PAGE_SIZE, inicio + 2 * PAGE_SIZE).map(em(160)),
        allNinjas.map(em(160)), allNinjas.map(em(300)))
      .filter(Boolean)));

  let i = 0;
  async function next() {
    while (round === preloadRound && i < urls.length) { // mudou de página: abandona a fila antiga
      const url = urls[i++];
      if (window.caches && await caches.match(new URL(url, location.href).href)) continue; // já está guardada
      await new Promise(function(done) {
        const img = new Image();
        img.onload = img.onerror = done;
        img.src = url;
      });
    }
  }
  // Espera um pouco para os cartões visíveis terem prioridade; 3 downloads por vez.
  setTimeout(function() { next(); next(); next(); }, 800);
}

// --- IMAGENS ---
function imageUrl(name, width) {
  const key = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9&]/g, '');
  const path = NINJA_IMAGES[key];
  if (!path) return null;
  if (path.indexOf('img/') === 0) return path;
  const parts = path.split('?');
  return 'https://static.wikia.nocookie.net/narutoonline2252/images/' + parts[0] +
    '/revision/latest/scale-to-width-down/' + width + '?' + (parts[1] || '');
}

function portraitHtml(name, width) {
  const url = imageUrl(name, width);
  return '<div class="portrait"><i class="fa-solid fa-user-ninja"></i>' +
    (url ? '<img src="' + escapeHtml(url) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
    '</div>';
}

function starsHtml(n) {
  if (!n) return '<span class="tag">Sem estrelas</span>';
  var s = '';
  for (var i = 0; i < Math.min(n, 5); i++) s += '<i class="fa-solid fa-star"></i>';
  return '<span class="tag tag-stars">' + s + ' ' + n + '</span>';
}

function fmtNum(val) {
  if (val == null) return 'N/A';
  return Number(val).toLocaleString('pt-BR');
}

function createCard(ninja) {
  const preco    = fmtNum(ninja.preco);
  const fragTotal = fmtNum(ninja.fragmentos_total);
  const elemento  = ninja.elemento || 'Nenhum';
  const origem    = colName(ninja.collection);
  const faltando  = fmtNum(ninja.fragmentosFaltando);
  const custo     = ninja.custoTotal != null ? fmtNum(Math.round(ninja.custoTotal)) : 'N/A';

  const bloqueado = ninja.collection === 'bloqueado';
  const semDados = !ninja.preco && !ninja.fragmentos_total;
  const noMaximo = !bloqueado && semDados && ninja.estrelas === 5;
  const semPreco = !ninja.preco;

  function stat(label, value, cls) {
    return '<div class="stat"><span class="stat-label">' + label + '</span><span class="stat-value' + (cls || '') + '">' + escapeHtml(value) + '</span></div>';
  }
  const stats = semDados
    ? (noMaximo ? '<div class="card-maxed"><i class="fa-solid fa-crown"></i> Estrelas no máximo</div>' : '')
    : '<div class="card-stats">' +
        (semPreco
          ? stat('Fragmentos', fmtNum(ninja.fragmentos_atual) + ' / ' + fragTotal) + stat('Faltando', faltando, ' highlight')
          : stat('Preço', preco) + stat('Frag. Total', fragTotal) + stat('Custo Total', custo) + stat('Faltando', faltando, ' highlight')) +
      '</div>';

  const card = document.createElement('div');
  card.className = 'ninja-card' + (bloqueado ? ' locked' : '');
  card.setAttribute('data-col', ninja.collection || '');
  card.innerHTML =
    '<div class="card-top">' + portraitHtml(ninja.ninja, 160) + '<div class="card-info">' +
    '<div class="card-header">' +
      (bloqueado ? '<i class="fa-solid fa-lock card-ninja-icon"></i>' : '') +
      '<span class="card-name">' + escapeHtml(ninja.ninja) + '</span>' +
      '<button class="btn-delete" type="button" title="Excluir">' +
        '<i class="fa-solid fa-trash"></i>' +
      '</button>' +
    '</div>' +
    '<div class="card-tags">' +
      '<span class="col-badge" data-col="' + escapeHtml(ninja.collection || '') + '">' + escapeHtml(origem) + '</span>' +
      starsHtml(ninja.estrelas) +
      '<span class="tag">' + escapeHtml(elemento) + '</span>' +
    '</div>' +
    '</div></div>' +
    stats;

  card.addEventListener('click', function(e) {
    if (!e.target.closest('.btn-delete')) openEditModal(ninja);
  });

  card.querySelector('.btn-delete').addEventListener('click', function(e) {
    e.stopPropagation();
    openConfirmDelete(ninja);
  });

  return card;
}

// --- STATIC DISPLAY (readonly) ---
function renderStatic(containerId, value) {
  var container = document.getElementById(containerId);
  container.innerHTML = '<span class="option-btn option-btn-static">' + escapeHtml(value) + '</span>';
}

// --- OPTION BUTTONS RENDERER ---
function renderOptions(containerId, options, selected, onSelect, displayMap) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  options.forEach(function(opt) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn' + (selected === opt ? ' selected' : '');
    btn.textContent = (displayMap && displayMap[opt]) ? displayMap[opt] : opt;
    btn.addEventListener('click', function() {
      container.querySelectorAll('.option-btn').forEach(function(b) { b.classList.remove('selected'); });
      btn.classList.add('selected');
      onSelect(opt);
    });
    container.appendChild(btn);
  });
}

// --- ADD MODAL ---
function openAddModal() {
  addFormState = { elemento: 'Nenhum', colecao: COLLECTIONS[0] };
  ['add-ninja', 'add-preco', 'add-frag-total', 'add-frag-falta', 'add-estrelas']
    .forEach(function(id) { document.getElementById(id).value = ''; });
  renderOptions('add-elemento-options', ELEMENTOS, addFormState.elemento, function(v) { addFormState.elemento = v; });
  renderOptions('add-colecao-options', COLLECTIONS, addFormState.colecao, function(v) { addFormState.colecao = v; }, COL_NAMES);
  show('modal-add');
}

async function handleAddSave() {
  const ninja = document.getElementById('add-ninja').value.trim();
  const preco = document.getElementById('add-preco').value;
  const fragTotal = parseInt(document.getElementById('add-frag-total').value) || 0;
  const fragFalta = parseInt(document.getElementById('add-frag-falta').value) || 0;
  const estrelas = document.getElementById('add-estrelas').value;

  if (addFormState.colecao === 'bloqueado' || addFormState.colecao === 'meus') {
    if (!ninja) {
      alert('Preencha o Nome.');
      return;
    }
  } else if (!ninja || !preco || !fragTotal) {
    alert('Preencha o Nome, Preço e Fragmentos necessários.');
    return;
  }

  try {
    await saveNew({
      ninja: ninja,
      preco: parseInt(preco) || 0,
      fragmentos_atual: Math.max(0, fragTotal - fragFalta),
      fragmentos_total: fragTotal,
      estrelas: estrelas ? parseInt(estrelas) : null,
      elemento: addFormState.elemento,
      collection: addFormState.colecao,
    });
    hide('modal-add');
  } catch (e) {
    console.error(e);
    alert('Erro ao adicionar ninja: ' + e.message);
  }
}

// --- EDIT MODAL ---
// Mostra na hora a imagem que o cartão já baixou e troca pela maior quando ela chegar.
function showEditPortrait(name) {
  const box = document.getElementById('edit-portrait');
  box.innerHTML = imageUrl(name, 160) ? portraitHtml(name, 160) : '';
  const img = box.querySelector('img');
  if (!img) return;
  img.loading = 'eager';
  const big = new Image();
  big.onload = function() { img.src = big.src; };
  big.src = imageUrl(name, 300);
}

function openEditModal(ninja) {
  editNinja = ninja;
  editFormState.elemento = ninja.elemento || 'Ainda não adicionado';
  editFormState.colecao = ninja.collection || COLLECTIONS[0];

  document.getElementById('edit-modal-title').textContent = 'Editar ' + (ninja.ninja || '');
  document.getElementById('edit-ninja').value = ninja.ninja || '';
  showEditPortrait(ninja.ninja);
  document.getElementById('edit-preco').value = ninja.preco != null ? ninja.preco.toString() : '';
  document.getElementById('edit-frag-total').value = ninja.fragmentos_total != null ? ninja.fragmentos_total.toString() : '';
  const fragFaltaEdit = Math.max(0, (ninja.fragmentos_total || 0) - (ninja.fragmentos_atual || 0));
  document.getElementById('edit-frag-falta').value = fragFaltaEdit.toString();
  document.getElementById('edit-estrelas').value = ninja.estrelas != null ? ninja.estrelas.toString() : '';

  renderStatic('edit-elemento-options', editFormState.elemento);
  renderStatic('edit-colecao-options', COL_NAMES[editFormState.colecao] || editFormState.colecao);
  show('modal-edit');
}

async function handleEditSave() {
  if (!editNinja) return;

  const ninjaName = editNinja.ninja;
  const preco = document.getElementById('edit-preco').value;
  const fragTotal = parseInt(document.getElementById('edit-frag-total').value) || 0;
  const fragFalta = parseInt(document.getElementById('edit-frag-falta').value) || 0;
  const estrelas = document.getElementById('edit-estrelas').value;

  try {
    await saveEdit(editNinja.collection, editNinja.id, editNinja.collection, {
      ninja: ninjaName,
      preco: parseInt(preco) || null,
      fragmentos_atual: Math.max(0, fragTotal - fragFalta),
      fragmentos_total: fragTotal,
      estrelas: estrelas ? parseInt(estrelas) : null,
      elemento: editNinja.elemento,
    });
    hide('modal-edit');
    editNinja = null;
  } catch (e) {
    console.error(e);
    alert('Erro ao salvar ninja: ' + e.message);
  }
}

// --- FILTER MODAL ---
function openFilterModal() {
  filterFormState = Object.assign({}, filters);
  document.getElementById('filter-text').value = filterFormState.text;
  document.getElementById('filter-estrelas').value = filterFormState.estrelas != null ? filterFormState.estrelas.toString() : '';

  const filterElementos = ['Todos'].concat(ELEMENTOS);
  const filterColecoes = ['Todos'].concat(COLLECTIONS);

  renderOptions('filter-elemento-options', filterElementos, filterFormState.elemento || 'Todos', function(v) { filterFormState.elemento = v; });
  renderOptions('filter-colecao-options', filterColecoes, filterFormState.colecao || 'Todos', function(v) { filterFormState.colecao = v; }, COL_NAMES);
  renderOptions('filter-sort-options', SORT_OPTIONS, filterFormState.sortOrder, function(v) { filterFormState.sortOrder = v; });
  show('modal-filter');
}

function handleFilterApply() {
  filters.text = document.getElementById('filter-text').value;
  const estrelasVal = document.getElementById('filter-estrelas').value;
  filters.estrelas = estrelasVal ? parseInt(estrelasVal) : null;
  filters.elemento = filterFormState.elemento || 'Todos';
  page = 1;
  filters.colecao = filterFormState.colecao || 'Todos';
  filters.sortOrder = filterFormState.sortOrder;

  applyFilters();
  renderCards();
  hide('modal-filter');
}

function clearFilters() {
  filters = { text: '', estrelas: null, elemento: 'Todos', colecao: 'Todos', sortOrder: 'Nome (A–Z)' };
  page = 1;
  applyFilters();
  renderCards();
}

// --- CONFIRM DELETE ---
function openConfirmDelete(ninja) {
  deleteTarget = ninja;
  document.getElementById('confirm-message').textContent =
    'Excluir "' + (ninja.ninja || '') + '" da coleção "' + colName(ninja.collection) + '"? Esta ação é irreversível.';
  show('modal-confirm');
}

async function handleConfirmDelete() {
  if (!deleteTarget) return;
  const id = deleteTarget.id;
  const col = deleteTarget.collection;
  hide('modal-confirm');
  deleteTarget = null;
  try {
    await deleteNinja(col, id);
  } catch (e) {
    console.error(e);
    alert('Erro ao excluir ninja: ' + e.message);
  }
}

// --- MODAL HELPERS ---
function show(id) { document.getElementById(id).classList.remove('hidden'); }
function hide(id) { document.getElementById(id).classList.add('hidden'); }

// --- EVENT LISTENERS ---
document.getElementById('btn-add').addEventListener('click', openAddModal);
document.getElementById('btn-filter').addEventListener('click', openFilterModal);
document.getElementById('btn-refresh').addEventListener('click', loadNinjas);
document.getElementById('btn-clear-filters').addEventListener('click', clearFilters);

document.getElementById('btn-add-save').addEventListener('click', handleAddSave);
document.getElementById('btn-add-cancel').addEventListener('click', function() { hide('modal-add'); });

document.getElementById('btn-edit-save').addEventListener('click', handleEditSave);
document.getElementById('btn-edit-cancel').addEventListener('click', function() { hide('modal-edit'); editNinja = null; });

document.getElementById('btn-filter-apply').addEventListener('click', handleFilterApply);
document.getElementById('btn-filter-cancel').addEventListener('click', function() { hide('modal-filter'); });

document.getElementById('btn-confirm-yes').addEventListener('click', handleConfirmDelete);
document.getElementById('btn-confirm-no').addEventListener('click', function() { hide('modal-confirm'); deleteTarget = null; });

document.querySelectorAll('.modal-overlay').forEach(function(overlay) {
  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

// --- INIT ---
loadNinjas();

// --- CACHE DE IMAGENS ---
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(function(e) { console.warn('Sem cache de imagens:', e); });
}
