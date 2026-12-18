(() => {
  'use strict';

  // ========== CONFIGURAÇÃO SUPABASE ==========
  // Cola aqui as chaves do teu projeto (Supabase → Settings → API)
  const SUPABASE_URL = 'COLA_AQUI_A_TUA_PROJECT_URL';
  const SUPABASE_ANON_KEY = 'COLA_AQUI_A_TUA_ANON_KEY';

  const SUPABASE_CONFIGURADO =
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('COLA_AQUI') &&
    !SUPABASE_ANON_KEY.includes('COLA_AQUI') &&
    typeof supabase !== 'undefined';

  let sb = null;
  if (SUPABASE_CONFIGURADO) {
    try {
      sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {
      console.warn('Supabase init falhou — modo localStorage', e);
    }
  }
  const USE_SUPABASE = !!sb;

  // ========== 21 PROVÍNCIAS + MUNICÍPIOS ==========
  const GEO = {
    'bengo': { nome: 'Bengo', municipios: ['Caxito', 'Ambriz', 'Dande', 'Ícolo e Bengo (hist.)', 'Nambuangongo', 'Pango Aluquém'] },
    'benguela': { nome: 'Benguela', municipios: ['Benguela', 'Lobito', 'Catumbela', 'Baía Farta', 'Cubal', 'Ganda', 'Balombo'] },
    'bie': { nome: 'Bié', municipios: ['Cuito', 'Andulo', 'Camacupa', 'Catabola', 'Chinguar', 'Nharea'] },
    'cabinda': { nome: 'Cabinda', municipios: ['Cabinda', 'Belize', 'Buco-Zau', 'Cacongo'] },
    'cuando': { nome: 'Cuando', municipios: ['Mavinga', 'Rivungo', 'Dirico', 'Cuangar'] },
    'cubango': { nome: 'Cubango', municipios: ['Menongue', 'Cuchi', 'Cuito Cuanavale', 'Longa'] },
    'cuanza-norte': { nome: 'Cuanza Norte', municipios: ["N'dalatando", 'Ambaca', 'Cambambe', 'Golungo Alto', 'Lucala'] },
    'cuanza-sul': { nome: 'Cuanza Sul', municipios: ['Sumbe', 'Porto Amboim', 'Amboim', 'Cassongue', 'Libolo', 'Quibala'] },
    'cunene': { nome: 'Cunene', municipios: ['Ondjiva', 'Cuanhama', 'Namacunde', 'Ombadja', 'Cahama'] },
    'huambo': { nome: 'Huambo', municipios: ['Huambo', 'Caála', 'Bailundo', 'Ekunha', 'Londuimbali', 'Longonjo'] },
    'huila': { nome: 'Huíla', municipios: ['Lubango', 'Humpata', 'Chibia', 'Matala', 'Caconda', 'Caluquembe'] },
    'icolo-e-bengo': { nome: 'Icolo e Bengo', municipios: ['Catete', 'Bom Jesus', 'Cabiri', 'Cabo Ledo', 'Calumbo', 'Quiçama', 'Sequele'] },
    'luanda': { nome: 'Luanda', municipios: ['Luanda', 'Belas', 'Cacuaco', 'Cazenga', 'Viana', 'Icolo', 'Kilamba Kiaxi', 'Talatona', 'Samba', 'Rangel', 'Maianga', 'Ingombota', 'Sambizanga'] },
    'lunda-norte': { nome: 'Lunda Norte', municipios: ['Dundo', 'Chitato', 'Cambulo', 'Capenda-Camulemba', 'Cuango'] },
    'lunda-sul': { nome: 'Lunda Sul', municipios: ['Saurimo', 'Cacolo', 'Dala', 'Muconda'] },
    'malanje': { nome: 'Malanje', municipios: ['Malanje', 'Cacuso', 'Calandula', 'Cangandala', 'Kunda-dia-Baze'] },
    'moxico': { nome: 'Moxico', municipios: ['Luena', 'Cameia', 'Léua', 'Luchazes', 'Alto Zambeze'] },
    'moxico-leste': { nome: 'Moxico Leste', municipios: ['Cazombo', 'Bundas', 'Lumbala Nguimbo'] },
    'namibe': { nome: 'Namibe', municipios: ['Moçâmedes', 'Tômbwa', 'Bibala', 'Camucuio', 'Virei'] },
    'uige': { nome: 'Uíge', municipios: ['Uíge', 'Negage', 'Bembe', 'Damba', 'Maquela do Zombo', 'Sanza Pombo'] },
    'zaire': { nome: 'Zaire', municipios: ['Mbanza Kongo', 'Soyo', 'Nzeto', 'Cuimba', 'Nöqui'] }
  };

  const ATM_STATUS_LABEL = {
    com_dinheiro_fila_curta: 'Com dinheiro — fila curta',
    com_dinheiro_fila_longa: 'Com dinheiro — fila longa',
    sem_dinheiro: 'Sem dinheiro',
    fora_servico: 'Fora de serviço'
  };

  // ========== ESTADO ==========
  let provincia = localStorage.getItem('fa_provincia') || 'luanda';
  let municipio = localStorage.getItem('fa_municipio') || '';
  let activeFilter = null;
  let searchQuery = '';
  let selectedType = null;
  let selectedBanco = null;
  let selectedAtmStatus = null;
  let reportes = [];

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  function nomeProvincia(key) {
    return (GEO[key] && GEO[key].nome) || key;
  }

  function formatTipo(cat) {
    const map = {
      atm: '🏧 ATM / Multicaixa',
      farmacia: '💊 Farmácia de Turno',
      energia: '⚡ Falta de Energia',
      agua: '💧 Falta de Água',
      combustivel: '⛽ Combustível',
      preco: '🛒 Cesta Básica',
      docs: '📄 Documentos'
    };
    return map[cat] || cat;
  }

  function badgeClass(cat) {
    if (cat === 'energia' || cat === 'agua') return 'badge-utilidade';
    if (cat === 'docs') return 'badge-docs';
    return 'badge-' + cat;
  }

  function tempoRelativo(iso) {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return '';
    const min = Math.floor(Math.max(0, Date.now() - t) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return 'há ' + min + ' min';
    const h = Math.floor(min / 60);
    if (h < 24) return 'há ' + h + ' h';
    const d = Math.floor(h / 24);
    return 'há ' + d + ' dia' + (d > 1 ? 's' : '');
  }

  function textoReporte(r) {
    if (r.categoria === 'atm') {
      const st = ATM_STATUS_LABEL[r.status_detalhe] || r.status_detalhe || '';
      return (r.subtipo_banco || 'ATM') + ' — ' + st;
    }
    if (r.status_detalhe) return r.status_detalhe;
    return formatTipo(r.categoria);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ========== DADOS DEMO (4 exemplos — podem ser apagados) ==========
  function seedDemoSeVazio() {
    const key = 'fa_alertas';
    let all = {};
    try { all = JSON.parse(localStorage.getItem(key) || '{}'); } catch (_) { all = {}; }
    if (all.__seeded) return;
    const now = Date.now();
    const demos = [
      {
        id: 'demo_1',
        provincia: 'luanda',
        municipio_bairro: 'Viana — Centro',
        categoria: 'atm',
        subtipo_banco: 'BAI',
        status_detalhe: 'com_dinheiro_fila_curta',
        fonte_declarada: 'comunitaria',
        confirmacoes: 2,
        created_at: new Date(now - 12 * 60000).toISOString(),
        demo: true
      },
      {
        id: 'demo_2',
        provincia: 'luanda',
        municipio_bairro: 'Maianga',
        categoria: 'farmacia',
        subtipo_banco: null,
        status_detalhe: 'Farmácia de turno aberta até 22h',
        fonte_declarada: 'comunitaria',
        confirmacoes: 4,
        created_at: new Date(now - 35 * 60000).toISOString(),
        demo: true
      },
      {
        id: 'demo_3',
        provincia: 'luanda',
        municipio_bairro: 'Cazenga',
        categoria: 'energia',
        subtipo_banco: null,
        status_detalhe: 'Corte de energia desde as 14h',
        fonte_declarada: 'comunitaria',
        confirmacoes: 1,
        created_at: new Date(now - 55 * 60000).toISOString(),
        demo: true
      },
      {
        id: 'demo_4',
        provincia: 'benguela',
        municipio_bairro: 'Lobito — Restinga',
        categoria: 'agua',
        subtipo_banco: null,
        status_detalhe: 'Falta de água no bairro',
        fonte_declarada: 'comunitaria',
        confirmacoes: 3,
        created_at: new Date(now - 90 * 60000).toISOString(),
        demo: true
      }
    ];
    demos.forEach((d) => {
      if (!all[d.provincia]) all[d.provincia] = [];
      const exists = all[d.provincia].some((x) => x.id === d.id);
      if (!exists) all[d.provincia].push(d);
    });
    all.__seeded = true;
    localStorage.setItem(key, JSON.stringify(all));
  }

  // ========== SUPABASE / LOCAL ==========
  async function carregarReportes(provinciaKey) {
    if (sb) {
      try {
        const { data, error } = await sb
          .from('reportes_angola')
          .select('*')
          .eq('provincia', provinciaKey)
          .order('created_at', { ascending: false })
          .limit(80);
        if (error) throw error;
        const lista = data || [];
        const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
        all[provinciaKey] = lista;
        localStorage.setItem('fa_alertas', JSON.stringify(all));
        return lista;
      } catch (err) {
        console.warn('Supabase leitura falhou', err);
      }
    }
    try {
      const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
      return all[provinciaKey] || [];
    } catch (_) {
      return [];
    }
  }

  async function enviarReporte(payload) {
    const localRow = {
      id: 'local_' + Date.now(),
      provincia: payload.provincia,
      municipio_bairro: payload.municipio_bairro,
      categoria: payload.categoria,
      subtipo_banco: payload.subtipo_banco || null,
      status_detalhe: payload.status_detalhe || null,
      fonte_declarada: 'comunitaria',
      confirmacoes: 1,
      created_at: new Date().toISOString()
    };

    if (sb) {
      try {
        const { data, error } = await sb
          .from('reportes_angola')
          .insert([{
            provincia: payload.provincia,
            municipio_bairro: payload.municipio_bairro,
            categoria: payload.categoria,
            subtipo_banco: payload.subtipo_banco || null,
            status_detalhe: payload.status_detalhe || null,
            fonte_declarada: 'comunitaria',
            confirmacoes: 1
          }])
          .select('*')
          .single();
        if (error) throw error;
        const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
        if (!all[data.provincia]) all[data.provincia] = [];
        all[data.provincia].unshift(data);
        localStorage.setItem('fa_alertas', JSON.stringify(all));
        return data;
      } catch (err) {
        console.warn('Insert remoto falhou — offline', err);
      }
    }

    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    if (!all[localRow.provincia]) all[localRow.provincia] = [];
    all[localRow.provincia].unshift(localRow);
    localStorage.setItem('fa_alertas', JSON.stringify(all));
    return localRow;
  }

  async function confirmarReporte(id) {
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    const lista = all[provincia] || [];
    const item = lista.find((a) => String(a.id) === String(id));
    if (item) {
      item.confirmacoes = (item.confirmacoes || 0) + 1;
      localStorage.setItem('fa_alertas', JSON.stringify(all));
    }
    if (sb && item && !String(id).startsWith('local_') && !String(id).startsWith('demo_')) {
      try {
        await sb.from('reportes_angola').update({ confirmacoes: item.confirmacoes }).eq('id', id);
      } catch (err) {
        console.warn('Confirmação remota falhou', err);
      }
    }
    return item;
  }

  // ========== FILTROS ==========
  function filtrarLista(lista) {
    let out = lista.slice();
    if (municipio) {
      const m = municipio.toLowerCase();
      out = out.filter((r) => (r.municipio_bairro || '').toLowerCase().includes(m));
    }
    if (activeFilter === 'atm') out = out.filter((r) => r.categoria === 'atm');
    else if (activeFilter === 'farmacia') out = out.filter((r) => r.categoria === 'farmacia');
    else if (activeFilter === 'utilidade') out = out.filter((r) => r.categoria === 'energia' || r.categoria === 'agua');
    else if (activeFilter === 'docs') out = out.filter((r) => r.categoria === 'preco' || r.categoria === 'docs');

    if (searchQuery) {
      const q = searchQuery;
      out = out.filter((r) => {
        const blob = [
          r.categoria,
          r.municipio_bairro,
          r.status_detalhe,
          r.subtipo_banco,
          textoReporte(r)
        ].join(' ').toLowerCase();
        return blob.includes(q);
      });
    }
    return out.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  // ========== RENDER REPORT CARD ==========
  function htmlReporte(r) {
    const verified = (r.confirmacoes || 0) >= 3;
    const fresh = tempoRelativo(r.created_at);
    return (
      '<article class="report" data-id="' + r.id + '">' +
        '<div class="type-row">' +
          '<span class="type">' + escapeHtml(formatTipo(r.categoria)) + '</span>' +
          '<span class="badge ' + badgeClass(r.categoria) + '">' + escapeHtml(r.categoria) + '</span>' +
          (verified ? '<span class="badge badge-verified">Verificado pela Comunidade</span>' : '') +
        '</div>' +
        '<div class="info">' + escapeHtml(textoReporte(r)) + '</div>' +
        '<div class="meta">' +
          escapeHtml(r.municipio_bairro || '—') +
          (fresh ? ' · ' + fresh : '') +
          ' · ' + (r.confirmacoes || 0) + ' confirmações' +
          (r.demo ? ' <span class="demo-tag">exemplo demonstrativo</span>' : '') +
        '</div>' +
        '<div class="footer">' +
          '<span style="font-size:0.75rem;color:#64748b">Fonte: colaborativo (sujeito a alteração)</span>' +
          '<div style="display:flex;gap:6px;align-items:center">' +
            '<button class="btn-flag" data-id="' + r.id + '" title="Denunciar" aria-label="Denunciar">🚩</button>' +
            '<button class="btn-confirm" data-id="' + r.id + '">Confirmar que continua assim</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function bindReportActions(container) {
    container.querySelectorAll('.btn-confirm').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const updated = await confirmarReporte(btn.dataset.id);
        if (updated) {
          btn.classList.add('confirmed');
          btn.textContent = 'Confirmado ✓';
          btn.disabled = true;
          await refreshFeeds();
        }
      });
    });
    container.querySelectorAll('.btn-flag').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Denunciar este reporte como informação falsa?')) {
          btn.textContent = '✓';
          btn.disabled = true;
        }
      });
    });
  }

  async function refreshFeeds() {
    reportes = await carregarReportes(provincia);
    renderInicio();
    renderRadar();
  }

  function renderInicio() {
    const lista = filtrarLista(reportes);
    const el = $('#feed-inicio');
    if (!lista.length) {
      el.innerHTML = '<div class="empty"><strong>Sem reportes para este filtro.</strong>Toca no + no Radar para publicar o primeiro.</div>';
      return;
    }
    el.innerHTML = lista.map(htmlReporte).join('');
    bindReportActions(el);
  }

  function renderRadar() {
    const lista = filtrarLista(reportes);
    const atmOk = reportes.filter((r) => r.categoria === 'atm' && String(r.status_detalhe || '').includes('com_dinheiro')).length;
    const cortes = reportes.filter((r) => r.categoria === 'energia' || r.categoria === 'agua').length;
    const farms = reportes.filter((r) => r.categoria === 'farmacia').length;
    const total = reportes.length;

    $('#radar-resumo').innerHTML =
      '<div class="resumo-card"><h3>ATMs com dinheiro</h3><div class="num">' + atmOk + '</div><p>Reportes ativos na província</p></div>' +
      '<div class="resumo-card"><h3>Cortes luz/água</h3><div class="num">' + cortes + '</div><p>Alertas na região</p></div>' +
      '<div class="resumo-card"><h3>Farmácias</h3><div class="num">' + farms + '</div><p>Turnos reportados</p></div>' +
      '<div class="resumo-card"><h3>Total alertas</h3><div class="num">' + total + '</div><p>' + nomeProvincia(provincia) + '</p></div>';

    const feed = $('#feed-radar');
    if (!lista.length) {
      feed.innerHTML =
        '<div class="empty"><strong>Sem alertas recentes em ' + escapeHtml(nomeProvincia(provincia)) + '.</strong>' +
        'Toca no + para partilhar informação útil.' +
        (!USE_SUPABASE ? '<br><span class="demo-tag">Modo demonstração — dados neste dispositivo</span>' : '') +
        '</div>';
      return;
    }
    feed.innerHTML = lista.map(htmlReporte).join('');
    bindReportActions(feed);
  }

  // ========== SELECTORES ==========
  function preencherProvincias() {
    const sel = $('#provincia');
    const keys = Object.keys(GEO).sort((a, b) => GEO[a].nome.localeCompare(GEO[b].nome, 'pt'));
    sel.innerHTML = keys.map((k) =>
      '<option value="' + k + '"' + (k === provincia ? ' selected' : '') + '>' + GEO[k].nome + '</option>'
    ).join('');
  }

  function preencherMunicipios() {
    const sel = $('#municipio');
    const lista = (GEO[provincia] && GEO[provincia].municipios) || [];
    sel.innerHTML =
      '<option value="">Todos os municípios</option>' +
      lista.map((m) =>
        '<option value="' + m + '"' + (m === municipio ? ' selected' : '') + '>' + m + '</option>'
      ).join('');
  }

  // ========== MODAL ==========
  function openModal() {
    selectedType = null;
    selectedBanco = null;
    selectedAtmStatus = null;
    $('#alert-local').value = municipio || '';
    $('#alert-nota').value = '';
    $('#btn-publish').disabled = true;
    $$('#alert-type .chip, #atm-banco .chip, #atm-status .chip').forEach((c) => c.classList.remove('selected'));
    $('#atm-fields').classList.add('hidden');
    $('#modal-provincia').textContent = nomeProvincia(provincia);
    $('#modal').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
  }

  function updatePublishBtn() {
    const local = ($('#alert-local').value || '').trim();
    let ok = selectedType && local.length >= 2;
    if (selectedType === 'atm') ok = ok && selectedBanco && selectedAtmStatus;
    $('#btn-publish').disabled = !ok;
  }

  async function publish() {
    const local = ($('#alert-local').value || '').trim();
    const nota = ($('#alert-nota').value || '').trim();
    if (!selectedType || local.length < 2) return;
    if (selectedType === 'atm' && (!selectedBanco || !selectedAtmStatus)) return;

    let status = nota || null;
    let banco = null;
    if (selectedType === 'atm') {
      banco = selectedBanco;
      status = selectedAtmStatus;
    } else if (nota) {
      status = nota;
    }

    await enviarReporte({
      provincia: provincia,
      municipio_bairro: local + (nota && selectedType === 'atm' ? ' — ' + nota : ''),
      categoria: selectedType,
      subtipo_banco: banco,
      status_detalhe: status
    });

    closeModal();
    await refreshFeeds();
    switchTab('radar');
    if (navigator.vibrate) navigator.vibrate(40);
  }

  // ========== TABS ==========
  function switchTab(name) {
    $$('.tab').forEach((t) => t.classList.remove('active'));
    $$('.nav-btn').forEach((b) => b.classList.remove('active'));
    $('#tab-' + name).classList.add('active');
    $('.nav-btn[data-tab="' + name + '"]').classList.add('active');
    if (name === 'inicio') renderInicio();
    if (name === 'radar') renderRadar();
  }

  function setFilter(filter) {
    if (activeFilter === filter) {
      activeFilter = null;
    } else {
      activeFilter = filter;
    }
    $$('.feature-card').forEach((c) => {
      c.classList.toggle('selected', c.dataset.filter === activeFilter);
    });
    $('#btn-clear-filter').classList.toggle('hidden', !activeFilter);
    renderInicio();
  }

  // ========== EVENTS ==========
  function bindEvents() {
    $$('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('#provincia').addEventListener('change', async (e) => {
      provincia = e.target.value;
      municipio = '';
      localStorage.setItem('fa_provincia', provincia);
      localStorage.setItem('fa_municipio', '');
      preencherMunicipios();
      await refreshFeeds();
    });

    $('#municipio').addEventListener('change', (e) => {
      municipio = e.target.value;
      localStorage.setItem('fa_municipio', municipio);
      renderInicio();
      renderRadar();
    });

    let debounce;
    $('#search').addEventListener('input', (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        searchQuery = (e.target.value || '').trim().toLowerCase();
        renderInicio();
      }, 150);
    });

    $$('.feature-card').forEach((card) => {
      card.addEventListener('click', () => setFilter(card.dataset.filter));
    });

    $('#btn-clear-filter').addEventListener('click', () => setFilter(activeFilter));

    $('#btn-add').addEventListener('click', openModal);
    $('#btn-cancel').addEventListener('click', closeModal);
    $('#btn-publish').addEventListener('click', publish);

    $$('#alert-type .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('#alert-type .chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedType = chip.dataset.type;
        $('#atm-fields').classList.toggle('hidden', selectedType !== 'atm');
        updatePublishBtn();
      });
    });

    $$('#atm-banco .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('#atm-banco .chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedBanco = chip.dataset.banco;
        updatePublishBtn();
      });
    });

    $$('#atm-status .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('#atm-status .chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedAtmStatus = chip.dataset.status;
        updatePublishBtn();
      });
    });

    $('#alert-local').addEventListener('input', updatePublishBtn);

    $('#modal').addEventListener('click', (e) => {
      if (e.target === $('#modal')) closeModal();
    });

    $('#btn-about').addEventListener('click', () => $('#modal-about').classList.remove('hidden'));
    $('#btn-about-close').addEventListener('click', () => $('#modal-about').classList.add('hidden'));
    $('#modal-about').addEventListener('click', (e) => {
      if (e.target === $('#modal-about')) $('#modal-about').classList.add('hidden');
    });
  }

  async function init() {
    seedDemoSeVazio();
    preencherProvincias();
    preencherMunicipios();
    bindEvents();
    await refreshFeeds();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
