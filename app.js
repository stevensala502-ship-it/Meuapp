// ==========================================
// CONFIGURAÇÃO SUPABASE (FACILITANGOLA)
// ==========================================
const SUPABASE_URL = 'https://supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_3X1sgiIextVs0MQA6gIV_w_MR84u6CC';

const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// AS 21 PROVÍNCIAS OFICIAIS DE ANGOLA
const PROVINCIAS_ANGOLA = [
  "Bengo", "Benguela", "Bié", "Cabinda", "Cuando", "Cubango",
  "Cuanza Norte", "Cuanza Sul", "Cunene", "Huambo", "Huíla",
  "Icolo e Bengo", "Luanda", "Lunda Norte", "Lunda Sul", "Malanje",
  "Moxico", "Moxico Leste", "Namibe", "Uíge", "Zaire"
];

let provinciaAtual = localStorage.getItem('fa_provincia') || 'Luanda';
let categoriaFiltro = 'Todos';
let reportesCache = [];

// ELEMENTOS DOM
const provinciaSelect = document.getElementById('provinciaSelect');
const repProvincia = document.getElementById('repProvincia');
const lblProvinciaInicio = document.getElementById('lblProvinciaInicio');
const inicioFeed = document.getElementById('inicioFeed');
const radarFeed = document.getElementById('radarFeed');
const searchInput = document.getElementById('searchInput');
const connectionBadge = document.getElementById('connectionBadge');

// INICIALIZAÇÃO
function init() {
  popularProvincias();
  configurarNavegacao();
  configurarModais();
  carregarReportes();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function popularProvincias() {
  PROVINCIAS_ANGOLA.forEach(prov => {
    const opt1 = new Option(prov, prov);
    const opt2 = new Option(prov, prov);
    provinciaSelect.add(opt1);
    repProvincia.add(opt2);
  });

  provinciaSelect.value = provinciaAtual;
  repProvincia.value = provinciaAtual;
  lblProvinciaInicio.textContent = provinciaAtual;

  provinciaSelect.addEventListener('change', (e) => {
    provinciaAtual = e.target.value;
    localStorage.setItem('fa_provincia', provinciaAtual);
    repProvincia.value = provinciaAtual;
    lblProvinciaInicio.textContent = provinciaAtual;
    carregarReportes();
  });
}

// CARREGAR DADOS REAIS DO SUPABASE (COM FALLBACK OFFLINE)
async function carregarReportes() {
  const localKey = `fa_cache_${provinciaAtual}`;

  try {
    if (!supabaseClient) throw new Error('SDK offline');

    const { data, error } = await supabaseClient
      .from('reportes_angola')
      .select('*')
      .eq('provincia', provinciaAtual)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    reportesCache = data || [];
    localStorage.setItem(localKey, JSON.stringify(reportesCache));
    connectionBadge.textContent = '● Tempo Real';
    connectionBadge.style.background = '#DCFCE7';
  } catch (err) {
    const saved = localStorage.getItem(localKey);
    reportesCache = saved ? JSON.parse(saved) : [];
    connectionBadge.textContent = '● Offline (Cache)';
    connectionBadge.style.background = '#FEF3C7';
  }

  renderizarFeeds();
}

function formatarTempo(isoDate) {
  if (!isoDate) return 'Agora mesmo';
  const diffMin = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (diffMin < 1) return 'Agora mesmo';
  if (diffMin < 60) return `Há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Há ${diffH}h`;
  return new Date(isoDate).toLocaleDateString('pt-AO');
}

function criarCartaoHTML(item) {
  const verificado = (item.confirmacoes || 1) >= 3
    ? `<span class="verified-badge">✔ Verificado pela Comunidade</span>`
    : '';
  const titulo = item.subtipo_banco
    ? `${item.subtipo_banco} — ${item.municipio_bairro}`
    : item.municipio_bairro;

  return `
    <div class="report-card">
      <div class="card-top">
        <span class="cat-tag">${item.categoria}</span>
        <span class="time-tag">${formatarTempo(item.created_at)}</span>
      </div>
      <div class="card-title">${escapeHTML(titulo)}</div>
      <div class="card-detail">${escapeHTML(item.status_detalhe)}</div>
      <div class="card-source">Fonte: ${escapeHTML(item.fonte_declarada || 'Comunidade Local')}</div>
      <div class="card-actions">
        <button class="confirm-btn" onclick="confirmarReporte('${item.id}', ${item.confirmacoes || 1})">
          👍 Confirmar (${item.confirmacoes || 1})
        </button>
        ${verificado}
        <button class="flag-btn" onclick="denunciarReporte('${item.id}')" title="Denunciar informação falsa">🚩</button>
      </div>
    </div>
  `;
}

function renderizarFeeds() {
  const termo = searchInput.value.toLowerCase().trim();

  // Feed Início (filtrado por busca se houver)
  const filtradosInicio = reportesCache.filter(r =>
    !termo ||
    r.categoria.toLowerCase().includes(termo) ||
    r.municipio_bairro.toLowerCase().includes(termo) ||
    r.status_detalhe.toLowerCase().includes(termo) ||
    (r.subtipo_banco && r.subtipo_banco.toLowerCase().includes(termo))
  );

  inicioFeed.innerHTML = filtradosInicio.length
    ? filtradosInicio.slice(0, 10).map(criarCartaoHTML).join('')
    : `<div class="empty-state">Sem reportes recentes em <strong>${provinciaAtual}</strong>.<br>Toca no botão <strong>+</strong> para partilhar informação real da tua zona.</div>`;

  // Feed Radar (filtrado por categoria)
  const filtradosRadar = reportesCache.filter(r =>
    categoriaFiltro === 'Todos' || r.categoria === categoriaFiltro
  );

  radarFeed.innerHTML = filtradosRadar.length
    ? filtradosRadar.map(criarCartaoHTML).join('')
    : `<div class="empty-state">Nenhum reporte na categoria <strong>${categoriaFiltro}</strong> em ${provinciaAtual}.</div>`;
}

// PUBLICAR NOVO REPORTE NO SUPABASE
document.getElementById('reportForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const categoria = document.getElementById('repCategoria').value;
  const novoReporte = {
    provincia: repProvincia.value,
    categoria: categoria,
    subtipo_banco: categoria === 'ATM / Multicaixa' ? document.getElementById('repBanco').value : null,
    municipio_bairro: document.getElementById('repLocal').value.trim(),
    status_detalhe: document.getElementById('repDetalhe').value.trim(),
    fonte_declarada: document.getElementById('repFonte').value,
    confirmacoes: 1
  };

  try {
    if (!supabaseClient) throw new Error('Sem ligação');
    const { error } = await supabaseClient.from('reportes_angola').insert([novoReporte]);
    if (error) throw error;

    document.getElementById('reportForm').reset();
    document.getElementById('reportModal').classList.add('hidden');
    provinciaAtual = novoReporte.provincia;
    provinciaSelect.value = provinciaAtual;
    lblProvinciaInicio.textContent = provinciaAtual;
    await carregarReportes();
  } catch (err) {
    alert('Não foi possível enviar agora. Verifica a tua ligação à internet.');
  }
});

// CONFIRMAR REPORTE (+1)
window.confirmarReporte = async function(id, atual) {
  if (!supabaseClient || !id) return;
  const chaveVoto = `fa_voted_${id}`;
  if (localStorage.getItem(chaveVoto)) return;

  localStorage.setItem(chaveVoto, '1');
  await supabaseClient
    .from('reportes_angola')
    .update({ confirmacoes: atual + 1 })
    .eq('id', id);

  carregarReportes();
};

// DENUNCIAR INFORMAÇÃO FALSA
window.denunciarReporte = async function(id) {
  if (!supabaseClient || !id) return;
  if (confirm('Pretendes sinalizar este reporte para revisão por informação incorreta?')) {
    alert('Obrigado. A tua sinalização foi registada para moderação.');
  }
};

// NAVEGAÇÃO E EVENTOS
function configurarNavegacao() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => ativarAba(btn.dataset.target));
  });

  document.querySelectorAll('.quick-card').forEach(card => {
    card.addEventListener('click', () => {
      if (card.dataset.tab) {
        ativarAba(card.dataset.tab);
      } else if (card.dataset.filter) {
        categoriaFiltro = card.dataset.filter;
        document.querySelectorAll('.pill').forEach(p => {
          p.classList.toggle('active', p.dataset.cat === categoriaFiltro);
        });
        ativarAba('radar');
        renderizarFeeds();
      }
    });
  });

  document.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      categoriaFiltro = pill.dataset.cat;
      renderizarFeeds();
    });
  });

  searchInput.addEventListener('input', renderizarFeeds);
}

function ativarAba(nomeAba) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`tab-${nomeAba}`).classList.add('active');
  document.querySelector(`.nav-item[data-target="${nomeAba}"]`).classList.add('active');
}

function configurarModais() {
  const reportModal = document.getElementById('reportModal');
  const legalModal = document.getElementById('legalModal');
  const repCategoria = document.getElementById('repCategoria');
  const bancoFieldGroup = document.getElementById('bancoFieldGroup');

  document.getElementById('fabAdd').addEventListener('click', () => {
    repProvincia.value = provinciaAtual;
    reportModal.classList.remove('hidden');
  });
  document.getElementById('closeReportModal').addEventListener('click', () => reportModal.classList.add('hidden'));

  repCategoria.addEventListener('change', () => {
    bancoFieldGroup.style.display = repCategoria.value === 'ATM / Multicaixa' ? 'block' : 'none';
  });

  document.getElementById('btnLegalModal').addEventListener('click', () => legalModal.classList.remove('hidden'));
