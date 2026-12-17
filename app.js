(() => {
  'use strict';

  // ========== DADOS INICIAIS (fictícios realistas) ==========
  const DEFAULT_DATA = {
    documentos: {
      bi: {
        titulo: 'Bilhete de Identidade (BI)',
        requisitos: [
          'Certidão de Nascimento (original + cópia)',
          '2 fotografias tipo passe (fundo branco)',
          'Comprovativo de residência (água/luz ou declaração)',
          'Pai/Mãe ou tutor (se menor de 18 anos)',
          'Taxa: 2.500 Kz (1ª via) / 5.000 Kz (2ª via)'
        ],
        local: 'Conservatória do Registo Civil ou Posto de Identificação'
      },
      passaporte: {
        titulo: 'Passaporte Ordinário',
        requisitos: [
          'BI válido (original + cópia)',
          '2 fotografias tipo passe recentes',
          'Comprovativo de residência',
          'Formulário preenchido (disponível no SME)',
          'Taxa: aprox. 45.000 – 55.000 Kz'
        ],
        local: 'Serviço de Migração e Estrangeiros (SME)'
      },
      carta: {
        titulo: 'Carta de Condução',
        requisitos: [
          'BI válido',
          'Atestado médico (aptidão física e mental)',
          'Certificado de conclusão do curso de condução',
          'Exame teórico e prático aprovados',
          'Taxa de emissão: cerca de 15.000 – 25.000 Kz'
        ],
        local: 'Direção Nacional de Viação e Trânsito (DNVT)'
      },
      nif: {
        titulo: 'Número de Identificação Fiscal (NIF)',
        requisitos: [
          'BI ou Passaporte',
          'Comprovativo de residência',
          'Pedido no portal ou posto da AGT',
          'Gratuito na maioria dos casos'
        ],
        local: 'Administração Geral Tributária (AGT)'
      }
    },
    precos: [
      { produto: 'Arroz (1 kg)', preco: '1.200 – 1.600 Kz' },
      { produto: 'Óleo de cozinha (1 L)', preco: '1.800 – 2.400 Kz' },
      { produto: 'Açúcar (1 kg)', preco: '900 – 1.300 Kz' },
      { produto: 'Farinha de milho (1 kg)', preco: '700 – 1.000 Kz' },
      { produto: 'Feijão (1 kg)', preco: '1.400 – 1.900 Kz' },
      { produto: 'Pão (unidade)', preco: '150 – 250 Kz' },
      { produto: 'Ovos (dúzia)', preco: '1.800 – 2.500 Kz' },
      { produto: 'Leite em pó (400 g)', preco: '2.200 – 3.000 Kz' },
      { produto: 'Sabão em barra', preco: '400 – 600 Kz' },
      { produto: 'Combustível gasóleo (L)', preco: 'aprox. 300 Kz' }
    ],
    contactos: [
      { nome: 'Polícia Nacional (SOS)', tel: '113', desc: 'Emergências' },
      { nome: 'Bombeiros', tel: '115', desc: 'Incêndios e salvamento' },
      { nome: 'Emergência Médica', tel: '112', desc: 'Ambulância' },
      { nome: 'ENDE (Energia)', tel: '921 000 000', desc: 'Falta de luz / avarias' },
      { nome: 'EPAL / Águas', tel: '222 000 000', desc: 'Falta de água' },
      { nome: 'Sonangol (Postos)', tel: '923 000 000', desc: 'Combustível' },
      { nome: 'SME (Migração)', tel: '222 310 000', desc: 'Passaportes / Vistos' },
      { nome: 'AGT (Impostos)', tel: '923 111 111', desc: 'NIF e impostos' }
    ],
    bairros: {
      lobito: ['Bairro da Restinga', 'Compão', 'São Pedro', 'Canata', 'Praia Amélia', 'Alto da Cruz', 'Bela Vista'],
      benguela: ['Centro', 'Calohombo', 'Catumbela', 'Bairro Operário', 'São João', 'Casseque'],
      luanda: ['Maianga', 'Ingombota', 'Rangel', 'Sambizanga', 'Viana', 'Cacuaco', 'Talatona', 'Kilamba'],
      huambo: ['Centro', 'São Pedro', 'Cacilhas', 'Kasseque', 'Aviário', 'Bom Pastor']
    },
    farmacias: {
      lobito: [
        { nome: 'Farmácia Restinga', zona: 'Bairro da Restinga', turno: 'Aberta até 22h', nota: 'Tem gerador' },
        { nome: 'Farmácia Central', zona: 'Centro', turno: '24h', nota: 'Plantão completo' },
        { nome: 'Farmácia Canata', zona: 'Canata', turno: 'Até 20h', nota: 'Stock de antibióticos' }
      ],
      benguela: [
        { nome: 'Farmácia Calohombo', zona: 'Calohombo', turno: 'Até 21h', nota: '' },
        { nome: 'Farmácia Nova', zona: 'Centro', turno: '24h', nota: 'Plantão' }
      ],
      luanda: [
        { nome: 'Farmácia Popular Maianga', zona: 'Maianga', turno: '24h', nota: 'Grande stock' },
        { nome: 'Farmácia do Aterro', zona: 'Ingombota', turno: 'Até 22h', nota: '' },
        { nome: 'Farmácia Viana Centro', zona: 'Viana', turno: 'Até 20h', nota: '' }
      ],
      huambo: [
        { nome: 'Farmácia Central Huambo', zona: 'Centro', turno: '24h', nota: 'Plantão' },
        { nome: 'Farmácia São Pedro', zona: 'São Pedro', turno: 'Até 21h', nota: '' }
      ]
    },
    reportes: {
      lobito: [
        { id: 1, tipo: 'energia', texto: 'Corte de energia no Bairro da Restinga desde as 14h', bairro: 'Bairro da Restinga', hora: '15:40', confirms: 12 },
        { id: 2, tipo: 'farmacia', texto: 'Farmácia Central em plantão 24h', bairro: 'Centro', hora: '12:10', confirms: 8 },
        { id: 3, tipo: 'combustivel', texto: 'Fila longa no posto da Sonangol (Compão)', bairro: 'Compão', hora: '11:25', confirms: 5 },
        { id: 4, tipo: 'agua', texto: 'Água a voltar lentamente em Canata', bairro: 'Canata', hora: '09:50', confirms: 3 }
      ],
      benguela: [
        { id: 5, tipo: 'transito', texto: 'Trânsito lento na entrada de Catumbela', bairro: 'Catumbela', hora: '16:05', confirms: 7 },
        { id: 6, tipo: 'energia', texto: 'Sem luz em Calohombo há 2 horas', bairro: 'Calohombo', hora: '14:30', confirms: 9 }
      ],
      luanda: [
        { id: 7, tipo: 'energia', texto: 'Apagão em Viana – zona industrial', bairro: 'Viana', hora: '17:20', confirms: 22 },
        { id: 8, tipo: 'combustivel', texto: 'Posto em Talatona com gasóleo', bairro: 'Talatona', hora: '13:45', confirms: 15 },
        { id: 9, tipo: 'agua', texto: 'Falta de água em Sambizanga', bairro: 'Sambizanga', hora: '10:15', confirms: 11 },
        { id: 10, tipo: 'farmacia', texto: 'Farmácia Popular Maianga aberta 24h', bairro: 'Maianga', hora: '08:00', confirms: 6 }
      ],
      huambo: [
        { id: 11, tipo: 'energia', texto: 'Corte programado no Centro até às 18h', bairro: 'Centro', hora: '12:00', confirms: 4 },
        { id: 12, tipo: 'transito', texto: 'Obras na avenida principal – desvio recomendado', bairro: 'Centro', hora: '09:30', confirms: 2 }
      ]
    }
  };

  // ========== ESTADO ==========
  let municipio = localStorage.getItem('ao_municipio') || 'lobito';
  let selectedType = null;
  let selectedBairro = null;
  let searchQuery = '';

  // ========== LOCALSTORAGE ==========
  function initStorage() {
    if (!localStorage.getItem('ao_docs')) {
      localStorage.setItem('ao_docs', JSON.stringify(DEFAULT_DATA.documentos));
    }
    if (!localStorage.getItem('ao_precos')) {
      localStorage.setItem('ao_precos', JSON.stringify(DEFAULT_DATA.precos));
    }
    if (!localStorage.getItem('ao_contactos')) {
      localStorage.setItem('ao_contactos', JSON.stringify(DEFAULT_DATA.contactos));
    }
    if (!localStorage.getItem('ao_reportes')) {
      localStorage.setItem('ao_reportes', JSON.stringify(DEFAULT_DATA.reportes));
    }
    if (!localStorage.getItem('ao_farmacias')) {
      localStorage.setItem('ao_farmacias', JSON.stringify(DEFAULT_DATA.farmacias));
    }
  }

  function getDocs() { return JSON.parse(localStorage.getItem('ao_docs')); }
  function getPrecos() { return JSON.parse(localStorage.getItem('ao_precos')); }
  function getContactos() { return JSON.parse(localStorage.getItem('ao_contactos')); }
  function getReportes() { return JSON.parse(localStorage.getItem('ao_reportes')); }
  function getFarmacias() { return JSON.parse(localStorage.getItem('ao_farmacias')); }

  function saveReportes(data) {
    localStorage.setItem('ao_reportes', JSON.stringify(data));
  }

  // ========== UI HELPERS ==========
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function formatTipo(tipo) {
    const map = {
      energia: '⚡ Energia',
      agua: '💧 Água',
      combustivel: '⛽ Combustível',
      farmacia: '💊 Farmácia',
      transito: '🚗 Trânsito',
      outro: '📢 Alerta'
    };
    return map[tipo] || tipo;
  }

  // ========== RENDER: INÍCIO ==========
  function renderResults(filter = '', query = '') {
    const container = $('#results');
    container.innerHTML = '';
    const items = [];

    // Farmácias
    if (!filter || filter === 'farmacia' || query.includes('farmac') || query.includes('remedio') || query.includes('medic')) {
      const farms = getFarmacias()[municipio] || [];
      farms.forEach(f => {
        if (!query || f.nome.toLowerCase().includes(query) || f.zona.toLowerCase().includes(query)) {
          items.push({
            title: f.nome,
            line1: `Zona: ${f.zona}`,
            line2: `Turno: ${f.turno}${f.nota ? ' · ' + f.nota : ''}`,
            meta: 'Farmácia de turno'
          });
        }
      });
    }

    // Documentos
    if (!filter || filter === 'documento' || query.includes('bi') || query.includes('passaporte') || query.includes('carta') || query.includes('nif') || query.includes('documento')) {
      const docs = getDocs();
      Object.values(docs).forEach(d => {
        if (!query || d.titulo.toLowerCase().includes(query) || d.requisitos.some(r => r.toLowerCase().includes(query))) {
          items.push({
            title: d.titulo,
            line1: d.requisitos.slice(0, 2).join(' · '),
            line2: `Local: ${d.local}`,
            meta: 'Documento oficial'
          });
        }
      });
    }

    // Preços
    if (!filter || filter === 'preco' || query.includes('preco') || query.includes('cesta') || query.includes('arroz') || query.includes('oleo')) {
      const precos = getPrecos();
      precos.forEach(p => {
        if (!query || p.produto.toLowerCase().includes(query)) {
          items.push({
            title: p.produto,
            line1: `Preço médio: ${p.preco}`,
            line2: 'Valores aproximados – mercado informal e formal',
            meta: 'Cesta básica'
          });
        }
      });
    }

    // Utilidades / Reportes recentes de luz/água
    if (!filter || filter === 'utilidade' || query.includes('luz') || query.includes('energia') || query.includes('agua') || query.includes('falta')) {
      const reps = (getReportes()[municipio] || []).filter(r =>
        r.tipo === 'energia' || r.tipo === 'agua'
      );
      reps.forEach(r => {
        items.push({
          title: formatTipo(r.tipo),
          line1: r.texto,
          line2: `Bairro: ${r.bairro}`,
          meta: `Reportado às ${r.hora} · ${r.confirms} confirmações`
        });
      });
    }

    if (items.length === 0) {
      container.innerHTML = '<div class="empty">Nenhum resultado encontrado.<br>Tenta outra pesquisa ou atalho.</div>';
      return;
    }

    items.slice(0, 20).forEach(item => {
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
  function renderRadar() {
    const feed = $('#radar-feed');
    const reports = (getReportes()[municipio] || []).slice().sort((a, b) => {
      // mais recentes primeiro (simples por hora string)
      return b.hora.localeCompare(a.hora);
    });

    if (reports.length === 0) {
      feed.innerHTML = '<div class="empty">Ainda não há reportes neste município.<br>Sê o primeiro a publicar!</div>';
      return;
    }

    feed.innerHTML = reports.map(r => `
      <article class="report" data-id="${r.id}">
        <div class="type">${formatTipo(r.tipo)}</div>
        <div class="info">${r.texto}</div>
        <div class="footer">
          <span class="time">${r.bairro} · ${r.hora} · ${r.confirms} 👍</span>
          <button class="btn-confirm" data-id="${r.id}">Confirmar 👍</button>
        </div>
      </article>
    `).join('');

    // Bind confirms
    feed.querySelectorAll('.btn-confirm').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id, 10);
        const all = getReportes();
        const list = all[municipio] || [];
        const rep = list.find(x => x.id === id);
        if (rep) {
          rep.confirms = (rep.confirms || 0) + 1;
          saveReportes(all);
          btn.classList.add('confirmed');
          btn.textContent = 'Confirmado ✓';
          btn.disabled = true;
          // atualizar contador
          const timeEl = btn.closest('.report').querySelector('.time');
          timeEl.textContent = `${rep.bairro} · ${rep.hora} · ${rep.confirms} 👍`;
        }
      });
    });
  }

  // ========== RENDER: GUIA OFFLINE ==========
  function renderGuia() {
    // Documentos
    const docsEl = $('#docs-content');
    const docs = getDocs();
    docsEl.innerHTML = Object.values(docs).map(d => `
      <h4>${d.titulo}</h4>
      <ul>
        ${d.requisitos.map(r => `<li>• ${r}</li>`).join('')}
        <li><strong>Onde:</strong> ${d.local}</li>
      </ul>
    `).join('');

    // Preços
    const precosEl = $('#precos-content');
    const precos = getPrecos();
    precosEl.innerHTML = `
      <table class="price-table">
        <thead><tr><th>Produto</th><th>Preço médio</th></tr></thead>
        <tbody>
          ${precos.map(p => `<tr><td>${p.produto}</td><td>${p.preco}</td></tr>`).join('')}
        </tbody>
      </table>
      <p style="font-size:0.78rem;color:#777;margin-top:8px;">Valores aproximados com base em mercados de Luanda e Benguela (dados de referência).</p>
    `;

    // Contactos
    const contEl = $('#contactos-content');
    const conts = getContactos();
    contEl.innerHTML = conts.map(c => `
      <div class="contact-item">
        <div class="contact-info">
          <strong>${c.nome}</strong>
          <span>${c.desc}</span>
        </div>
        <a class="btn-call" href="tel:${c.tel.replace(/\s/g, '')}">Ligar</a>
      </div>
    `).join('');
  }

  // ========== MODAL NOVO ALERTA ==========
  function openModal() {
    selectedType = null;
    selectedBairro = null;
    $('#btn-publish').disabled = true;
    $$('#alert-type .chip').forEach(c => c.classList.remove('selected'));
    const bairroGroup = $('#alert-bairro');
    const bairros = DEFAULT_DATA.bairros[municipio] || [];
    bairroGroup.innerHTML = bairros.map(b =>
      `<button class="chip" data-bairro="${b}">${b}</button>`
    ).join('');
    bairroGroup.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        bairroGroup.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedBairro = chip.dataset.bairro;
        updatePublishBtn();
      });
    });
    $('#modal').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
  }

  function updatePublishBtn() {
    $('#btn-publish').disabled = !(selectedType && selectedBairro);
  }

  function publishAlert() {
    if (!selectedType || !selectedBairro) return;
    const all = getReportes();
    if (!all[municipio]) all[municipio] = [];
    const now = new Date();
    const hora = now.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
    const textos = {
      energia: `Corte de energia reportado em ${selectedBairro}`,
      agua: `Falta de água reportada em ${selectedBairro}`,
      combustivel: `Problema de combustível em ${selectedBairro}`,
      farmacia: `Farmácia de turno disponível em ${selectedBairro}`,
      transito: `Situação de trânsito em ${selectedBairro}`,
      outro: `Alerta geral em ${selectedBairro}`
    };
    const novo = {
      id: Date.now(),
      tipo: selectedType,
      texto: textos[selectedType] || textos.outro,
      bairro: selectedBairro,
      hora,
      confirms: 1
    };
    all[municipio].unshift(novo);
    saveReportes(all);
    closeModal();
    renderRadar();
    // feedback simples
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
    if (tabName === 'inicio') renderResults(searchQuery ? '' : '', searchQuery);
  }

  // ========== EVENTOS ==========
  function bindEvents() {
    // Tabs
    $$('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Município
    $('#municipio').value = municipio;
    $('#municipio').addEventListener('change', (e) => {
      municipio = e.target.value;
      localStorage.setItem('ao_municipio', municipio);
      renderResults();
      if ($('#tab-radar').classList.contains('active')) renderRadar();
    });

    // Search
    let debounce;
    $('#search').addEventListener('input', (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderResults('', searchQuery);
      }, 200);
    });

    // Shortcuts
    $$('.shortcut').forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        $('#search').value = '';
        searchQuery = '';
        renderResults(filter);
      });
    });

    // FAB
    $('#btn-add').addEventListener('click', openModal);
    $('#btn-cancel').addEventListener('click', closeModal);
    $('#btn-publish').addEventListener('click', publishAlert);

    // Tipo de alerta
    $$('#alert-type .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('#alert-type .chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedType = chip.dataset.type;
        updatePublishBtn();
      });
    });

    // Fechar modal ao clicar fora
    $('#modal').addEventListener('click', (e) => {
      if (e.target === $('#modal')) closeModal();
    });
  }

  // ========== INIT ==========
  function init() {
    initStorage();
    bindEvents();
    renderResults();
    renderGuia(); // pré-render offline data
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
