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
      console.warn('Supabase init falhou — modo demonstração (localStorage)', e);
    }
  }

  const USE_SUPABASE = !!sb;

  // ========== PROVÍNCIAS (21 — Lei n.º 14/24) ==========
  const PROVINCIAS = {
    'bengo': 'Bengo', 'benguela': 'Benguela', 'bie': 'Bié', 'cabinda': 'Cabinda',
    'cuando': 'Cuando', 'cubango': 'Cubango', 'cuanza-norte': 'Cuanza Norte',
    'cuanza-sul': 'Cuanza Sul', 'cunene': 'Cunene', 'huambo': 'Huambo',
    'huila': 'Huíla', 'icolo-e-bengo': 'Icolo e Bengo', 'luanda': 'Luanda',
    'lunda-norte': 'Lunda Norte', 'lunda-sul': 'Lunda Sul', 'malanje': 'Malanje',
    'moxico': 'Moxico', 'moxico-leste': 'Moxico Leste', 'namibe': 'Namibe',
    'uige': 'Uíge', 'zaire': 'Zaire'
  };

  // ========== DADOS OFICIAIS (estáticos / offline) ==========
  const DADOS_OFICIAIS = {
    contactos: [
      { nome: 'CISP — Centro Integrado de Segurança Pública', tel: '111', desc: 'Número único de segurança pública (24h)' },
      { nome: 'Polícia Nacional', tel: '113', desc: 'Emergências policiais (24h)' },
      { nome: 'Bombeiros', tel: '115', desc: 'Incêndios, salvamento e resgate (24h)' },
      { nome: 'INEMA / Emergências Médicas', tel: '112', desc: 'Ambulância e emergência médica (24h)' }
    ],
    documentos: {
      bi_1via: {
        titulo: 'Bilhete de Identidade (1.ª Via)',
        requisitos: [
          'Presença obrigatória do requerente',
          'Assento de Nascimento ou Cédula Pessoal (original)',
          'Cópia do BI de um dos pais (quando aplicável)',
          'Custo: Gratuito até aos 11 anos; 455,00 Kz a partir dos 12 anos'
        ],
        local: 'Conservatória do Registo Civil, Posto de Identificação ou SIAC'
      },
      bi_renovacao: {
        titulo: 'Bilhete de Identidade (Renovação / Caducidade)',
        requisitos: [
          'BI caducado (original)',
          'Comprovativo de pagamento RUPE',
          'Custo: 455,00 Kz'
        ],
        local: 'Posto de Identificação ou SIAC'
      },
      bi_2via: {
        titulo: 'Bilhete de Identidade (2.ª Via por Extravio)',
        requisitos: [
          'Participação policial de extravio',
          'Cópia do BI antigo (se tiver)',
          'Comprovativo de pagamento RUPE',
          'Custo: 3.828,00 Kz via RUPE'
        ],
        local: 'Posto de Identificação ou SIAC'
      },
      nif: {
        titulo: 'NIF (Número de Identificação Fiscal)',
        requisitos: [
          'BI original e cópia',
          'Emissão gratuita',
          'Disponível nas Repartições Fiscais (AGT) ou Portal do Contribuinte'
        ],
        local: 'Administração Geral Tributária (AGT)'
      },
      carta_renovacao: {
        titulo: 'Carta de Condução (Renovação)',
        requisitos: [
          'BI válido',
          'Carta de condução caducada',
          'Atestado Médico (aptidão física e mental)',
          '2 fotografias tipo passe'
        ],
        local: 'Direção Nacional de Viação e Trânsito (DNVT)'
      }
    },
    // Cesta básica — produtos essenciais (referência comunitária; preços preenchidos por reportes)
    precos: [
      { produto: 'Arroz (25 kg)', unidade: '25 kg' },
      { produto: 'Óleo vegetal (1 L)', unidade: '1 L' },
      { produto: 'Fuba de milho (1 kg)', unidade: '1 kg' },
      { produto: 'Açúcar (1 kg)', unidade: '1 kg' },
      { produto: 'Feijão (1 kg)', unidade: '1 kg' },
      { produto: 'Sabão (barra)', unidade: 'unid.' }
    ],
    // Canais oficiais (links públicos de consulta)
    oficiais: {
      energia: {
        titulo: 'ENDE-EP — Energia',
        url: 'https://www.ende.co.ao/',
        selo: 'Fonte Oficial'
      },
      agua: {
        titulo: 'EPAL / Empresas Provinciais de Água',
        url: 'https://www.epal.ao/',
        selo: 'Fonte Oficial'
      }
    }
  };

  const ATM_STATUS_LABEL = {
    com_dinheiro_fila_curta: 'Com dinheiro — fila curta',
    com_dinheiro_fila_longa: 'Com dinheiro — fila longa',
    sem_dinheiro: 'Sem dinheiro',
    fora_servico: 'Fora de serviço'
  };

  // ========== ESTADO ==========
  let provincia = localStorage.getItem('fa_provincia') || 'luanda';
  let selectedType = null;
  let selectedBanco = null;
  let selectedAtmStatus = null;
  let searchQuery = '';
  let alertasCache = {}; // { provinciaKey: [rows] }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function nomeProvincia(key) {
    return PROVINCIAS[key] || key;
  }

  function formatTipo(cat) {
    const map = {
      atm: '🏧 ATM / Multicaixa',
      energia: '⚡ Falta de Energia',
      agua: '💧 Falta de Água',
      farmacia: '💊 Farmácia de Turno',
      combustivel: '⛽ Combustível',
      transito: '🚗 Trânsito / Via',
      preco: '🛒 Cesta Básica'
    };
    return map[cat] || cat;
  }

  function tempoRelativo(isoOrDate) {
    if (!isoOrDate) return '';
    const t = new Date(isoOrDate).getTime();
    if (Number.isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'agora mesmo';
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `há ${h} h`;
    const d = Math.floor(h / 24);
    return `há ${d} dia${d > 1 ? 's' : ''}`;
  }

  function textoReporte(row) {
    if (row.categoria === 'atm') {
      const banco = row.subtipo_banco || 'ATM';
      const st = ATM_STATUS_LABEL[row.status_detalhe] || row.status_detalhe || '';
      return `${banco} — ${st}${row.municipio_bairro ? ' · ' + row.municipio_bairro : ''}`;
    }
    const base = formatTipo(row.categoria);
    if (row.status_detalhe) return `${base}: ${row.status_detalhe}`;
    return base + (row.municipio_bairro ? ' em ' + row.municipio_bairro : '');
  }

  // ========== SUPABASE / LOCAL STORAGE ==========

  /**
   * carregarAlertas(provinciaKey)
   * Lê reportes da tabela reportes_angola (ou localStorage em modo demo).
   */
  async function carregarAlertas(provinciaKey) {
    // --- Supabase: alertas reais da província ---
    if (sb) {
      try {
        const { data, error } = await sb
          .from('reportes_angola')
          .select('*')
          .eq('provincia', provinciaKey)
          .order('created_at', { ascending: false })
          .limit(60);
        if (error) throw error;
        const lista = (data || []).map(normalizeRow);
        alertasCache[provinciaKey] = lista;
        // Sempre guarda cópia offline (funciona sem saldo de dados)
        const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
        all[provinciaKey] = lista;
        localStorage.setItem('fa_alertas', JSON.stringify(all));
        return lista;
      } catch (err) {
        console.warn('Supabase leitura falhou — fallback localStorage', err);
      }
    }

    // --- Demo / offline (últimos dados em cache) ---
    try {
      const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
      alertasCache = all;
      return all[provinciaKey] || [];
    } catch (_) {
      return [];
    }
  }

  function normalizeRow(row) {
    return {
      id: row.id,
      provincia: row.provincia,
      municipio_bairro: row.municipio_bairro || '',
      categoria: row.categoria,
      subtipo_banco: row.subtipo_banco || null,
      status_detalhe: row.status_detalhe || null,
      fonte_declarada: row.fonte_declarada || 'comunitaria',
      confirmacoes: row.confirmacoes || 0,
      created_at: row.created_at || null,
      denuncias: row.denuncias || 0
    };
  }

  /**
   * enviarAlerta(payload)
   * Grava na tabela reportes_angola ou em localStorage.
   */
  async function enviarAlerta(payload) {
    const localRow = {
      id: 'local_' + Date.now(),
      provincia: payload.provincia,
      municipio_bairro: payload.municipio_bairro,
      categoria: payload.categoria,
      subtipo_banco: payload.subtipo_banco || null,
      status_detalhe: payload.status_detalhe || null,
      fonte_declarada: 'comunitaria',
      confirmacoes: 1,
      created_at: new Date().toISOString(),
      denuncias: 0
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
            fonte_declarada: payload.fonte_declarada || 'comunitaria',
            confirmacoes: 1
          }])
          .select('*')
          .single();
        if (error) throw error;
        const row = normalizeRow(data);
        const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
        if (!all[row.provincia]) all[row.provincia] = [];
        all[row.provincia].unshift(row);
        localStorage.setItem('fa_alertas', JSON.stringify(all));
        alertasCache = all;
        return row;
      } catch (err) {
        console.warn('Supabase insert falhou — gravado só offline', err);
      }
    }

    // offline
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    if (!all[localRow.provincia]) all[localRow.provincia] = [];
    all[localRow.provincia].unshift(localRow);
    localStorage.setItem('fa_alertas', JSON.stringify(all));
    alertasCache = all;
    return localRow;
  }

  async function confirmarAlerta(id, provinciaKey) {
    // 1) Incremento local imediato (offline-first)
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    const lista = all[provinciaKey] || [];
    const item = lista.find(a => String(a.id) === String(id));
    if (item) {
      item.confirmacoes = (item.confirmacoes || 0) + 1;
      localStorage.setItem('fa_alertas', JSON.stringify(all));
      alertasCache = all;
    }

    // 2) Sincronizar confirmações no Supabase
    if (sb && item && !String(id).startsWith('local_')) {
      try {
        const { error } = await sb
          .from('reportes_angola')
          .update({ confirmacoes: item.confirmacoes })
          .eq('id', id);
        if (error) throw error;
      } catch (err) {
        console.warn('Confirmação remota falhou', err);
      }
    }
    // Com 3+ confirmações o UI mostra o selo "Verificado pela Comunidade"
    return item;
  }

  async function denunciarAlerta(id, provinciaKey) {
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    const lista = all[provinciaKey] || [];
    const item = lista.find(a => String(a.id) === String(id));
    if (item) {
      item.denuncias = (item.denuncias || 0) + 1;
      // ocultar se muitas denúncias
      if (item.denuncias >= 3) item.oculto = true;
      localStorage.setItem('fa_alertas', JSON.stringify(all));
      alertasCache = all;
    }
    if (sb && item && !String(id).startsWith('local_')) {
      try {
        await sb.from('reportes_angola').update({
          // coluna opcional — se não existir no SQL base, ignora erro
          confirmacoes: item.confirmacoes
        }).eq('id', id);
      } catch (_) { /* ignore */ }
    }
    return item;
  }

  // ========== RENDER: INÍCIO ==========
  function renderOfficialBar(filter) {
    const bar = $('#official-sources');
    if (filter === 'utilidade') {
      bar.classList.remove('hidden');
      bar.innerHTML = `
        <a class="official-chip" href="${DADOS_OFICIAIS.oficiais.energia.url}" target="_blank" rel="noopener">
          <span class="selo-oficial">Fonte Oficial</span> ENDE-EP (Energia)
        </a>
        <a class="official-chip" href="${DADOS_OFICIAIS.oficiais.agua.url}" target="_blank" rel="noopener">
          <span class="selo-oficial">Fonte Oficial</span> EPAL / Águas
        </a>
      `;
    } else {
      bar.classList.add('hidden');
      bar.innerHTML = '';
    }
  }

  function renderResults(filter = '', query = '') {
    const container = $('#results');
    container.innerHTML = '';
    renderOfficialBar(filter);
    const items = [];
    const q = (query || '').toLowerCase();
    const lista = alertasCache[provincia] || [];

    // ATMs
    if (!filter || filter === 'atm' || /atm|multicaixa|banco|dinheiro|caixa/.test(q)) {
      lista.filter(r => r.categoria === 'atm' && !r.oculto).forEach(r => {
        items.push(cardFromRow(r));
      });
      if (filter === 'atm' && items.length === 0) {
        items.push({
          title: 'ATMs / Multicaixa',
          line1: 'Ainda sem reportes de ATMs nesta província.',
          line2: 'Usa o Radar (+) para indicar se há dinheiro ou fila.',
          meta: 'Fonte: reporte colaborativo',
          isInfo: true
        });
      }
    }

    // Documentos
    if (!filter || filter === 'documento' || /bi|nif|documento|carta|identidade/.test(q)) {
      Object.values(DADOS_OFICIAIS.documentos).forEach(d => {
        if (!q || d.titulo.toLowerCase().includes(q)) {
          items.push({
            title: d.titulo,
            line1: d.requisitos.slice(0, 2).join(' · '),
            line2: 'Local: ' + d.local,
            meta: 'Fonte: requisitos oficiais de referência',
            isInfo: true
          });
        }
      });
    }

    // Cesta básica
    if (!filter || filter === 'preco' || /preço|preco|cesta|arroz|óleo|oleo|fuba|feijão/.test(q)) {
      const precoReps = lista.filter(r => r.categoria === 'preco' && !r.oculto);
      precoReps.forEach(r => items.push(cardFromRow(r)));
      DADOS_OFICIAIS.precos.forEach(p => {
        items.push({
          title: p.produto,
          line1: 'Preço médio: reporte comunitário no Radar (+)',
          line2: 'Referência: INE / MINCOM & monitorização comunitária local',
          meta: 'Cesta básica',
          isInfo: true
        });
      });
    }

    // Luz / Água
    if (!filter || filter === 'utilidade' || /luz|energia|água|agua|falta/.test(q)) {
      lista.filter(r => (r.categoria === 'energia' || r.categoria === 'agua') && !r.oculto)
        .forEach(r => items.push(cardFromRow(r)));
    }

    // Farmácia / combustível
    if (!filter || filter === 'farmacia' || /farmácia|farmacia/.test(q)) {
      lista.filter(r => r.categoria === 'farmacia' && !r.oculto).forEach(r => items.push(cardFromRow(r)));
    }
    if (!filter || filter === 'combustivel' || /combust|gasóleo|gasolina|sonangol/.test(q)) {
      lista.filter(r => r.categoria === 'combustivel' && !r.oculto).forEach(r => items.push(cardFromRow(r)));
    }

    if (items.length === 0) {
      container.innerHTML = '<div class="empty">Nenhum resultado.<br>Tenta outra pesquisa ou publica no Radar (+).</div>';
      return;
    }

    items.slice(0, 30).forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <h3>${item.title}</h3>
        <p>${item.line1 || ''}</p>
        <p>${item.line2 || ''}</p>
        <div class="meta">${item.meta || ''}</div>
      `;
      container.appendChild(card);
    });
  }

  function cardFromRow(r) {
    const verified = (r.confirmacoes || 0) >= 3;
    const fresh = tempoRelativo(r.created_at);
    return {
      title: formatTipo(r.categoria),
      line1: textoReporte(r),
      line2: r.municipio_bairro ? ('Local: ' + r.municipio_bairro) : '',
      meta: [
        verified ? 'Verificado pela comunidade' : '',
        fresh ? ('Confirmado ' + fresh) : '',
        'Fonte: reporte colaborativo em tempo real (sujeito a alteração)'
      ].filter(Boolean).join(' · ')
    };
  }

  // ========== RENDER: RADAR ==========
  async function renderRadar() {
    const feed = $('#radar-feed');
    const lista = (await carregarAlertas(provincia)).filter(r => !r.oculto);
    const nome = nomeProvincia(provincia);

    if (!lista.length) {
      feed.innerHTML = `
        <div class="empty">
          <strong>Sem alertas recentes em ${nome}.</strong>
          Toca no + para partilhar informação útil com a comunidade
          (ATMs, luz, água, farmácias…).
          ${!USE_SUPABASE ? '<br><span class="demo-badge">Modo demonstração — dados só neste dispositivo</span>' : ''}
        </div>`;
      return;
    }

    feed.innerHTML = lista.map(r => {
      const verified = (r.confirmacoes || 0) >= 3;
      const fresh = tempoRelativo(r.created_at);
      return `
        <article class="report" data-id="${r.id}">
          <div class="type">
            ${formatTipo(r.categoria)}
            ${verified ? '<span class="badge-verified">Verificado pela Comunidade</span>' : ''}
          </div>
          <div class="info">${escapeHtml(textoReporte(r))}</div>
          <div class="source-line">Fonte: reporte colaborativo em tempo real (sujeito a alteração)${fresh ? ' · ' + fresh : ''}</div>
          <div class="footer">
            <span class="time">${escapeHtml(r.municipio_bairro || '—')} · ${r.confirmacoes || 0} 👍</span>
            <div class="report-actions">
              <button class="btn-flag" data-id="${r.id}" title="Denunciar informação falsa" aria-label="Denunciar">🚩</button>
              <button class="btn-confirm" data-id="${r.id}">Confirmar 👍</button>
            </div>
          </div>
        </article>`;
    }).join('');

    feed.querySelectorAll('.btn-confirm').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const updated = await confirmarAlerta(id, provincia);
        if (updated) {
          btn.classList.add('confirmed');
          btn.textContent = 'Confirmado ✓';
          btn.disabled = true;
          const art = btn.closest('.report');
          const timeEl = art.querySelector('.time');
          timeEl.textContent = `${updated.municipio_bairro || '—'} · ${updated.confirmacoes} 👍`;
          if (updated.confirmacoes >= 3 && !art.querySelector('.badge-verified')) {
            art.querySelector('.type').insertAdjacentHTML(
              'beforeend',
              '<span class="badge-verified">Verificado pela Comunidade</span>'
            );
          }
        }
      });
    });

    feed.querySelectorAll('.btn-flag').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Denunciar este reporte como informação falsa?')) return;
        await denunciarAlerta(btn.dataset.id, provincia);
        btn.textContent = '✓';
        btn.disabled = true;
        // re-render se oculto
        renderRadar();
      });
    });
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ========== RENDER: GUIA ==========
  function renderGuia() {
    $('#contactos-content').innerHTML = DADOS_OFICIAIS.contactos.map(c => `
      <div class="contact-item">
        <div class="contact-info">
          <strong>${c.nome}</strong>
          <span>${c.desc}</span>
        </div>
        <a class="btn-call" href="tel:${c.tel}">Ligar ${c.tel}</a>
      </div>
    `).join('');

    $('#docs-content').innerHTML = Object.values(DADOS_OFICIAIS.documentos).map(d => `
      <h4>${d.titulo}</h4>
      <ul>
        ${d.requisitos.map(r => `<li>• ${r}</li>`).join('')}
        <li><strong>Onde:</strong> ${d.local}</li>
      </ul>
    `).join('');

    // Preços com fonte explícita
    const lista = alertasCache[provincia] || [];
    const precoReps = lista.filter(r => r.categoria === 'preco' && !r.oculto);
    let rows = DADOS_OFICIAIS.precos.map(p => {
      const match = precoReps.find(r =>
        (r.status_detalhe || '').toLowerCase().includes(p.produto.split(' ')[0].toLowerCase())
      );
      const preco = match ? (match.status_detalhe || '—') : '—';
      const atualizado = match ? tempoRelativo(match.created_at) : 'sem reporte recente';
      return `<tr>
        <td>${p.produto}</td>
        <td>${preco}</td>
        <td class="muted">${atualizado}</td>
      </tr>`;
    }).join('');

    $('#precos-content').innerHTML = `
      <table class="price-table">
        <thead>
          <tr><th>Produto</th><th>Preço / nota</th><th>Atualização</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="fonte-cesta">
        Referência: <strong>INE / MINCOM</strong> &amp; monitorização comunitária local.
        Preços variam por município — publica no Radar (+) para atualizar a tua zona.
      </p>
    `;
  }

  // ========== MODAL ALERTA ==========
  function openModal(preselectType) {
    selectedType = preselectType || null;
    selectedBanco = null;
    selectedAtmStatus = null;
    $('#alert-local').value = '';
    $('#alert-nota').value = '';
    $('#btn-publish').disabled = true;
    $$('#alert-type .chip').forEach(c => {
      c.classList.toggle('selected', c.dataset.type === selectedType);
    });
    $$('#atm-banco .chip, #atm-status .chip').forEach(c => c.classList.remove('selected'));
    toggleAtmFields();
    $('#modal-provincia').textContent = nomeProvincia(provincia);
    $('#modal').classList.remove('hidden');
    setTimeout(() => $('#alert-local').focus(), 150);
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
  }

  function toggleAtmFields() {
    const box = $('#atm-fields');
    if (selectedType === 'atm') box.classList.remove('hidden');
    else box.classList.add('hidden');
  }

  function updatePublishBtn() {
    const local = ($('#alert-local').value || '').trim();
    let ok = selectedType && local.length >= 2;
    if (selectedType === 'atm') {
      ok = ok && selectedBanco && selectedAtmStatus;
    }
    $('#btn-publish').disabled = !ok;
  }

  async function publishAlert() {
    const local = ($('#alert-local').value || '').trim();
    const nota = ($('#alert-nota').value || '').trim();
    if (!selectedType || local.length < 2) return;
    if (selectedType === 'atm' && (!selectedBanco || !selectedAtmStatus)) return;

    let status_detalhe = nota || null;
    let subtipo_banco = null;

    if (selectedType === 'atm') {
      subtipo_banco = selectedBanco;
      status_detalhe = selectedAtmStatus;
      if (nota) status_detalhe = selectedAtmStatus; // status no campo próprio; nota vai no local se útil
    } else if (nota) {
      status_detalhe = nota;
    }

    const municipio = selectedType === 'atm' && nota
      ? `${local}${nota ? ' — ' + nota : ''}`
      : local;

    await enviarAlerta({
      provincia,
      municipio_bairro: municipio,
      categoria: selectedType,
      subtipo_banco,
      status_detalhe
    });

    closeModal();
    if ($('#tab-radar').classList.contains('active')) renderRadar();
    else switchTab('radar');
    if (navigator.vibrate) navigator.vibrate(40);
  }

  // ========== NAVEGAÇÃO ==========
  function switchTab(tabName) {
    $$('.tab').forEach(t => t.classList.remove('active'));
    $$('.nav-btn').forEach(b => b.classList.remove('active'));
    $(`#tab-${tabName}`).classList.add('active');
    $(`.nav-btn[data-tab="${tabName}"]`).classList.add('active');
    if (tabName === 'radar') renderRadar();
    if (tabName === 'guia') renderGuia();
    if (tabName === 'inicio') renderResults('', searchQuery);
  }

  function bindEvents() {
    $$('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    const sel = $('#provincia');
    sel.value = provincia;
    sel.addEventListener('change', async (e) => {
      provincia = e.target.value;
      localStorage.setItem('fa_provincia', provincia);
      await carregarAlertas(provincia);
      renderResults(searchQuery ? '' : '', searchQuery);
      if ($('#tab-radar').classList.contains('active')) renderRadar();
    });

    let debounce;
    $('#search').addEventListener('input', (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderResults('', searchQuery);
      }, 200);
    });

    $$('.shortcut').forEach(btn => {
      btn.addEventListener('click', () => {
        $('#search').value = '';
        searchQuery = '';
        renderResults(btn.dataset.filter);
      });
    });

    $('#btn-add').addEventListener('click', () => openModal());
    $('#btn-cancel').addEventListener('click', closeModal);
    $('#btn-publish').addEventListener('click', publishAlert);

    $$('#alert-type .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('#alert-type .chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedType = chip.dataset.type;
        toggleAtmFields();
        updatePublishBtn();
      });
    });

    $$('#atm-banco .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('#atm-banco .chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedBanco = chip.dataset.banco;
        updatePublishBtn();
      });
    });

    $$('#atm-status .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('#atm-status .chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedAtmStatus = chip.dataset.status;
        updatePublishBtn();
      });
    });

    $('#alert-local').addEventListener('input', updatePublishBtn);

    $('#modal').addEventListener('click', (e) => {
      if (e.target === $('#modal')) closeModal();
    });

    // About
    $('#btn-about').addEventListener('click', () => {
      $('#modal-about').classList.remove('hidden');
    });
    $('#btn-about-close').addEventListener('click', () => {
      $('#modal-about').classList.add('hidden');
    });
    $('#modal-about').addEventListener('click', (e) => {
      if (e.target === $('#modal-about')) $('#modal-about').classList.add('hidden');
    });
  }

  async function init() {
    // limpar chaves antigas da versão demo com dados fictícios
    ['ao_reportes', 'ao_farmacias', 'ao_docs', 'ao_precos', 'ao_contactos', 'ao_municipio'].forEach(k => {
      localStorage.removeItem(k);
    });

    await carregarAlertas(provincia);
    bindEvents();
    renderGuia();
    renderResults();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
