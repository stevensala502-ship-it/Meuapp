(() => {
  'use strict';

  // ========== CONFIGURAÇÃO SUPABASE (preparado para nuvem) ==========
  // Quando tiveres o projeto Supabase, preenche estes valores:
  // const SUPABASE_URL = 'https://xxxx.supabase.co';
  // const SUPABASE_ANON_KEY = 'eyJ...';
  // Depois descomenta as partes marcadas com // SUPABASE: nos métodos carregarAlertas e enviarAlerta.
  const SUPABASE_URL = '';
  const SUPABASE_ANON_KEY = '';
  const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

  // ========== PROVÍNCIAS (21 — Lei n.º 14/24) ==========
  const PROVINCIAS = {
    'bengo': 'Bengo',
    'benguela': 'Benguela',
    'bie': 'Bié',
    'cabinda': 'Cabinda',
    'cuando': 'Cuando',
    'cubango': 'Cubango',
    'cuanza-norte': 'Cuanza Norte',
    'cuanza-sul': 'Cuanza Sul',
    'cunene': 'Cunene',
    'huambo': 'Huambo',
    'huila': 'Huíla',
    'icolo-e-bengo': 'Icolo e Bengo',
    'luanda': 'Luanda',
    'lunda-norte': 'Lunda Norte',
    'lunda-sul': 'Lunda Sul',
    'malanje': 'Malanje',
    'moxico': 'Moxico',
    'moxico-leste': 'Moxico Leste',
    'namibe': 'Namibe',
    'uige': 'Uíge',
    'zaire': 'Zaire'
  };

  // ========== DADOS OFICIAIS (Guia Offline) ==========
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
    precos: [
      { produto: 'Arroz (1 kg)', preco: '1.200 – 1.800 Kz' },
      { produto: 'Óleo de cozinha (1 L)', preco: '1.800 – 2.500 Kz' },
      { produto: 'Açúcar (1 kg)', preco: '900 – 1.400 Kz' },
      { produto: 'Farinha de milho (1 kg)', preco: '700 – 1.100 Kz' },
      { produto: 'Feijão (1 kg)', preco: '1.400 – 2.000 Kz' },
      { produto: 'Pão (unidade)', preco: '150 – 300 Kz' },
      { produto: 'Ovos (dúzia)', preco: '1.800 – 2.800 Kz' },
      { produto: 'Leite em pó (400 g)', preco: '2.200 – 3.200 Kz' },
      { produto: 'Sabão em barra', preco: '400 – 700 Kz' },
      { produto: 'Gasóleo (1 L — referência)', preco: 'aprox. 300 Kz' }
    ]
  };

  // ========== ESTADO ==========
  let provincia = localStorage.getItem('fa_provincia') || 'luanda';
  let selectedType = null;
  let searchQuery = '';
  let alertasCache = {};

  // ========== HELPERS ==========
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function nomeProvincia(key) {
    return PROVINCIAS[key] || key;
  }

  function formatTipo(tipo) {
    const map = {
      energia: '⚡ Falta de Energia',
      agua: '💧 Falta de Água',
      farmacia: '💊 Farmácia de Turno',
      combustivel: '⛽ Combustível Disponível',
      transito: '🚗 Trânsito / Via Cortada',
      preco: '🛒 Preço Cesta Básica'
    };
    return map[tipo] || tipo;
  }

  function agoraHora() {
    return new Date().toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
  }

  // ========== ALERTAS: localStorage + preparado para Supabase ==========

  /**
   * carregarAlertas(provinciaKey)
   * Lê alertas da província.
   * Offline / fallback: localStorage
   * Online com Supabase: descomenta o bloco SUPABASE
   */
  async function carregarAlertas(provinciaKey) {
    // --- Fallback imediato offline ---
    try {
      const raw = localStorage.getItem('fa_alertas');
      const all = raw ? JSON.parse(raw) : {};
      alertasCache = all;
      return all[provinciaKey] || [];
    } catch (e) {
      return [];
    }

    /* // SUPABASE: descomenta quando tiveres URL e Anon Key
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/alertas?provincia=eq.${encodeURIComponent(provinciaKey)}&order=created_at.desc&limit=50`,
        {
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Accept': 'application/json'
          }
        }
      );
      if (!res.ok) throw new Error('Supabase fetch failed');
      const data = await res.json();
      const lista = data.map(row => ({
        id: row.id,
        tipo: row.tipo,
        texto: row.texto,
        local: row.local,
        hora: row.hora || new Date(row.created_at).toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' }),
        confirms: row.confirms || 0,
        provincia: row.provincia
      }));
      alertasCache[provinciaKey] = lista;
      const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
      all[provinciaKey] = lista;
      localStorage.setItem('fa_alertas', JSON.stringify(all));
      return lista;
    } catch (err) {
      console.warn('Supabase indisponível, a usar localStorage', err);
      const raw = localStorage.getItem('fa_alertas');
      const all = raw ? JSON.parse(raw) : {};
      return all[provinciaKey] || [];
    }
    */
  }

  /**
   * enviarAlerta(alerta)
   * Publica um novo alerta.
   * Offline: grava só em localStorage
   * Online com Supabase: descomenta o bloco SUPABASE
   */
  async function enviarAlerta(alerta) {
    // --- Sempre grava localmente (offline-first) ---
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    if (!all[alerta.provincia]) all[alerta.provincia] = [];
    all[alerta.provincia].unshift(alerta);
    localStorage.setItem('fa_alertas', JSON.stringify(all));
    alertasCache = all;

    /* // SUPABASE: descomenta quando tiveres URL e Anon Key
    if (USE_SUPABASE) {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/alertas`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            provincia: alerta.provincia,
            tipo: alerta.tipo,
            texto: alerta.texto,
            local: alerta.local,
            hora: alerta.hora,
            confirms: alerta.confirms || 1
          })
        });
      } catch (err) {
        console.warn('Falha ao enviar para Supabase (ficou só offline)', err);
      }
    }
    */
    return alerta;
  }

  function confirmarAlertaLocal(id, provinciaKey) {
    const all = JSON.parse(localStorage.getItem('fa_alertas') || '{}');
    const lista = all[provinciaKey] || [];
    const item = lista.find(a => a.id === id);
    if (item) {
      item.confirms = (item.confirms || 0) + 1;
      localStorage.setItem('fa_alertas', JSON.stringify(all));
      alertasCache = all;
    }
    return item;
  }

  // ========== RENDER: INÍCIO ==========
  function renderResults(filter = '', query = '') {
    const container = $('#results');
    container.innerHTML = '';
    const items = [];
    const q = (query || '').toLowerCase();

    if (!filter || filter === 'documento' || /bi|nif|documento|carta|passaporte|identidade/.test(q)) {
      Object.values(DADOS_OFICIAIS.documentos).forEach(d => {
        if (!q || d.titulo.toLowerCase().includes(q) || d.requisitos.some(r => r.toLowerCase().includes(q))) {
          items.push({
            title: d.titulo,
            line1: d.requisitos.slice(0, 2).join(' · '),
            line2: `Local: ${d.local}`,
            meta: 'Documento oficial'
          });
        }
      });
    }

    if (!filter || filter === 'preco' || /preço|preco|cesta|arroz|óleo|oleo|açúcar|acucar/.test(q)) {
      DADOS_OFICIAIS.precos.forEach(p => {
        if (!q || p.produto.toLowerCase().includes(q)) {
          items.push({
            title: p.produto,
            line1: `Preço médio: ${p.preco}`,
            line2: 'Valores de referência — mercado formal e informal',
            meta: 'Cesta básica'
          });
        }
      });
    }

    if (!filter || filter === 'utilidade' || /luz|energia|água|agua|falta/.test(q)) {
      const reps = (alertasCache[provincia] || []).filter(r => r.tipo === 'energia' || r.tipo === 'agua');
      reps.forEach(r => {
        items.push({
          title: formatTipo(r.tipo),
          line1: r.texto,
          line2: r.local ? `Local: ${r.local}` : '',
          meta: `Reportado às ${r.hora} · ${r.confirms || 0} confirmações`
        });
      });
    }

    if (!filter || filter === 'farmacia' || /farmácia|farmacia|remédio|remedio|medic/.test(q)) {
      const farms = (alertasCache[provincia] || []).filter(r => r.tipo === 'farmacia');
      farms.forEach(r => {
        items.push({
          title: formatTipo(r.tipo),
          line1: r.texto,
          line2: r.local ? `Local: ${r.local}` : '',
          meta: `Reportado às ${r.hora} · ${r.confirms || 0} confirmações`
        });
      });
      if (farms.length === 0 && (filter === 'farmacia' || /farmácia|farmacia/.test(q))) {
        items.push({
          title: 'Farmácias de Turno',
          line1: 'Ainda sem reportes de farmácias nesta província.',
          line2: 'Usa o Radar (+) para partilhar uma farmácia aberta.',
          meta: 'Comunidade'
        });
      }
    }

    if (items.length === 0) {
      container.innerHTML = '<div class="empty">Nenhum resultado encontrado.<br>Tenta outra pesquisa ou um atalho.</div>';
      return;
    }

    items.slice(0, 25).forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <h3>${item.title}</h3>
        <p>${item.line1}</p>
        <p>${item.line2}</p>
        <div class="meta">${item.meta}</div>
      `;
      container.appendChild(card);
    });
  }

  // ========== RENDER: RADAR ==========
  async function renderRadar() {
    const feed = $('#radar-feed');
    const lista = await carregarAlertas(provincia);
    const nome = nomeProvincia(provincia);

    if (!lista || lista.length === 0) {
      feed.innerHTML = `
        <div class="empty">
          <strong>Sem alertas recentes em ${nome}.</strong>
          Toca no + para partilhar informação útil com a comunidade.
        </div>`;
      return;
    }

    const ordered = lista.slice().sort((a, b) => (b.id || 0) - (a.id || 0));

    feed.innerHTML = ordered.map(r => {
      const verified = (r.confirms || 0) >= 3;
      return `
        <article class="report" data-id="${r.id}">
          <div class="type">
            ${formatTipo(r.tipo)}
            ${verified ? '<span class="badge-verified">Verificado pela Comunidade</span>' : ''}
          </div>
          <div class="info">${r.texto}</div>
          <div class="footer">
            <span class="time">${r.local || '—'} · ${r.hora} · ${r.confirms || 0} 👍</span>
            <button class="btn-confirm" data-id="${r.id}">Confirmar 👍</button>
          </div>
        </article>`;
    }).join('');

    feed.querySelectorAll('.btn-confirm').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id, 10);
        const updated = confirmarAlertaLocal(id, provincia);
        if (updated) {
          btn.classList.add('confirmed');
          btn.textContent = 'Confirmado ✓';
          btn.disabled = true;
          const timeEl = btn.closest('.report').querySelector('.time');
          timeEl.textContent = `${updated.local || '—'} · ${updated.hora} · ${updated.confirms} 👍`;
          if (updated.confirms >= 3) {
            const typeEl = btn.closest('.report').querySelector('.type');
            if (!typeEl.querySelector('.badge-verified')) {
              typeEl.insertAdjacentHTML('beforeend', '<span class="badge-verified">Verificado pela Comunidade</span>');
            }
          }
        }
      });
    });
  }

  // ========== RENDER: GUIA OFFLINE ==========
  function renderGuia() {
    const contEl = $('#contactos-content');
    contEl.innerHTML = DADOS_OFICIAIS.contactos.map(c => `
      <div class="contact-item">
        <div class="contact-info">
          <strong>${c.nome}</strong>
          <span>${c.desc}</span>
        </div>
        <a class="btn-call" href="tel:${c.tel}">Ligar ${c.tel}</a>
      </div>
    `).join('');

    const docsEl = $('#docs-content');
    docsEl.innerHTML = Object.values(DADOS_OFICIAIS.documentos).map(d => `
      <h4>${d.titulo}</h4>
      <ul>
        ${d.requisitos.map(r => `<li>• ${r}</li>`).join('')}
        <li><strong>Onde:</strong> ${d.local}</li>
      </ul>
    `).join('');

    const precosEl = $('#precos-content');
    precosEl.innerHTML = `
      <table class="price-table">
        <thead><tr><th>Produto</th><th>Preço médio</th></tr></thead>
        <tbody>
          ${DADOS_OFICIAIS.precos.map(p => `<tr><td>${p.produto}</td><td>${p.preco}</td></tr>`).join('')}
        </tbody>
      </table>
      <p style="font-size:0.78rem;color:#777;margin-top:8px;">
        Valores de referência aproximados (mercado formal e informal). Podem variar por província e época.
      </p>
    `;
  }

  // ========== MODAL ==========
  function openModal() {
    selectedType = null;
    $('#alert-local').value = '';
    $('#alert-nota').value = '';
    $('#btn-publish').disabled = true;
    $$('#alert-type .chip').forEach(c => c.classList.remove('selected'));
    $('#modal-provincia').textContent = nomeProvincia(provincia);
    $('#modal').classList.remove('hidden');
    setTimeout(() => $('#alert-local').focus(), 200);
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
  }

  function updatePublishBtn() {
    const local = ($('#alert-local').value || '').trim();
    $('#btn-publish').disabled = !(selectedType && local.length >= 2);
  }

  async function publishAlert() {
    const local = ($('#alert-local').value || '').trim();
    const nota = ($('#alert-nota').value || '').trim();
    if (!selectedType || local.length < 2) return;

    const textosBase = {
      energia: `Falta de energia reportada em ${local}`,
      agua: `Falta de água reportada em ${local}`,
      farmacia: `Farmácia de turno disponível em ${local}`,
      combustivel: `Combustível disponível em ${local}`,
      transito: `Trânsito / via cortada em ${local}`,
      preco: `Atualização de preço da cesta básica em ${local}`
    };

    const alerta = {
      id: Date.now(),
      tipo: selectedType,
      texto: nota ? `${textosBase[selectedType] || 'Alerta'}: ${nota}` : (textosBase[selectedType] || `Alerta em ${local}`),
      local: local,
      hora: agoraHora(),
      confirms: 1,
      provincia: provincia
    };

    await enviarAlerta(alerta);
    closeModal();
    renderRadar();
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

  // ========== EVENTOS ==========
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

    $('#btn-add').addEventListener('click', openModal);
    $('#btn-cancel').addEventListener('click', closeModal);
    $('#btn-publish').addEventListener('click', publishAlert);

    $$('#alert-type .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('#alert-type .chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedType = chip.dataset.type;
        updatePublishBtn();
      });
    });

    $('#alert-local').addEventListener('input', updatePublishBtn);

    $('#modal').addEventListener('click', (e) => {
      if (e.target === $('#modal')) closeModal();
    });
  }

  // ========== INIT ==========
  async function init() {
    // Limpar dados fictícios da versão anterior
    if (localStorage.getItem('ao_reportes')) {
      localStorage.removeItem('ao_reportes');
      localStorage.removeItem('ao_farmacias');
      localStorage.removeItem('ao_docs');
      localStorage.removeItem('ao_precos');
      localStorage.removeItem('ao_contactos');
      localStorage.removeItem('ao_municipio');
    }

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
