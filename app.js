(() => {
  'use strict';

  // ========== CONFIGURAÇÃO SUPABASE (via config.js) ==========
  // Edita apenas config.js — window.SUPABASE_URL / window.SUPABASE_ANON_KEY
  const FA = (typeof window !== 'undefined' && window.FA_CONFIG) ? window.FA_CONFIG : {};
  const SUPABASE_URL = (typeof window !== 'undefined' && window.SUPABASE_URL) || FA.SUPABASE_URL || '';
  const SUPABASE_ANON_KEY = (typeof window !== 'undefined' && window.SUPABASE_ANON_KEY) || FA.SUPABASE_ANON_KEY || '';
  const WA_COMERCIAL = FA.WHATSAPP_LINK || 'https://wa.me/244921108769';

  const SUPABASE_CONFIGURADO =
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !String(SUPABASE_URL).includes('COLA_AQUI') &&
    !String(SUPABASE_ANON_KEY).includes('COLA_AQUI') &&
    typeof supabase !== 'undefined';

  let sb = null;
  if (SUPABASE_CONFIGURADO && String(SUPABASE_ANON_KEY).indexOf('eyJ') === 0) {
    try {
      sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch (e) {
      console.warn('Supabase init falhou — modo localStorage', e);
    }
  } else if (SUPABASE_CONFIGURADO) {
    console.warn('SUPABASE_ANON_KEY inválida (deve ser JWT anon a começar por eyJ)');
  }
  const USE_SUPABASE = !!sb;

  // ========== 21 PROVÍNCIAS + MUNICÍPIOS ==========
  const GEO = {
    'bengo': { nome: 'Bengo', municipios: ['Caxito', 'Ambriz', 'Dande', 'Nambuangongo', 'Pango Aluquém'] },
    'benguela': { nome: 'Benguela', municipios: ['Benguela', 'Lobito', 'Catumbela', 'Baía Farta', 'Cubal', 'Ganda'] },
    'bie': { nome: 'Bié', municipios: ['Cuito', 'Andulo', 'Camacupa', 'Catabola', 'Chinguar'] },
    'cabinda': { nome: 'Cabinda', municipios: ['Cabinda', 'Belize', 'Buco-Zau', 'Cacongo'] },
    'cuando': { nome: 'Cuando', municipios: ['Mavinga', 'Rivungo', 'Dirico', 'Cuangar'] },
    'cubango': { nome: 'Cubango', municipios: ['Menongue', 'Cuchi', 'Cuito Cuanavale', 'Longa'] },
    'cuanza-norte': { nome: 'Cuanza Norte', municipios: ["N'dalatando", 'Ambaca', 'Cambambe', 'Golungo Alto'] },
    'cuanza-sul': { nome: 'Cuanza Sul', municipios: ['Sumbe', 'Porto Amboim', 'Amboim', 'Cassongue', 'Libolo'] },
    'cunene': { nome: 'Cunene', municipios: ['Ondjiva', 'Cuanhama', 'Namacunde', 'Ombadja', 'Cahama'] },
    'huambo': { nome: 'Huambo', municipios: ['Huambo', 'Caála', 'Bailundo', 'Ekunha', 'Londuimbali'] },
    'huila': { nome: 'Huíla', municipios: ['Lubango', 'Humpata', 'Chibia', 'Matala', 'Caconda'] },
    'icolo-e-bengo': { nome: 'Icolo e Bengo', municipios: ['Catete', 'Bom Jesus', 'Cabiri', 'Cabo Ledo', 'Calumbo', 'Quiçama', 'Sequele'] },
    'luanda': { nome: 'Luanda', municipios: ['Luanda', 'Belas', 'Cacuaco', 'Cazenga', 'Viana', 'Kilamba Kiaxi', 'Talatona', 'Samba', 'Rangel', 'Maianga', 'Ingombota', 'Sambizanga'] },
    'lunda-norte': { nome: 'Lunda Norte', municipios: ['Dundo', 'Chitato', 'Cambulo', 'Cuango'] },
    'lunda-sul': { nome: 'Lunda Sul', municipios: ['Saurimo', 'Cacolo', 'Dala', 'Muconda'] },
    'malanje': { nome: 'Malanje', municipios: ['Malanje', 'Cacuso', 'Calandula', 'Cangandala'] },
    'moxico': { nome: 'Moxico', municipios: ['Luena', 'Cameia', 'Léua', 'Luchazes'] },
    'moxico-leste': { nome: 'Moxico Leste', municipios: ['Cazombo', 'Bundas', 'Lumbala Nguimbo'] },
    'namibe': { nome: 'Namibe', municipios: ['Moçâmedes', 'Tômbwa', 'Bibala', 'Camucuio'] },
    'uige': { nome: 'Uíge', municipios: ['Uíge', 'Negage', 'Bembe', 'Damba', 'Maquela do Zombo'] },
    'zaire': { nome: 'Zaire', municipios: ['Mbanza Kongo', 'Soyo', 'Nzeto', 'Cuimba'] }
  };

  // Categorias alinhadas com a tabela reportes_angola
  const CAT = {
    atm: 'atm',
    farmacia: 'farmacia',
    luz_agua: 'luz_agua',
    cesta: 'cesta'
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
  let activeFilter = null; // 'atm' | 'farmacia' | 'luz_agua' | 'cesta' | null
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
      luz_agua: '⚡ Falta de Luz / Água',
      cesta: '🛒 Documentos & Cesta',
      energia: '⚡ Falta de Luz / Água',
      agua: '💧 Falta de Água',
      preco: '🛒 Cesta Básica'
    };
    return map[cat] || cat;
  }

  function badgeClass(cat) {
    if (cat === 'luz_agua' || cat === 'energia' || cat === 'agua') return 'badge-utilidade';
    if (cat === 'cesta' || cat === 'preco' || cat === 'docs') return 'badge-docs';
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

  // ========== ANTI-SPAM (1 reporte / 2 min) ==========
  const SPAM_KEY = 'fa_last_report_ts';
  const SPAM_MS = 2 * 60 * 1000;

  function podeEnviarReporte() {
    const last = parseInt(localStorage.getItem(SPAM_KEY) || '0', 10);
    if (!last) return true;
    return Date.now() - last >= SPAM_MS;
  }

  function marcarEnvioReporte() {
    localStorage.setItem(SPAM_KEY, String(Date.now()));
  }

  function mostrarToastSpam() {
    const el = document.getElementById('toast-spam');
    if (!el) return;
    const last = parseInt(localStorage.getItem(SPAM_KEY) || '0', 10);
    const wait = Math.max(1, Math.ceil((SPAM_MS - (Date.now() - last)) / 60000));
    el.textContent = 'Aguarde cerca de ' + wait + ' min antes de publicar outro reporte. Assim protegemos a comunidade de spam.';
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 4000);
  }

  // ========== RPC CLIQUE ==========
  async function registrarClique(tabela, itemId) {
    if (!sb || !itemId) return;
    try {
      await sb.rpc('registrar_clique', {
        tabela: tabela,
        item_id: String(itemId)
      });
    } catch (err) {
      console.warn('registrar_clique falhou', err);
    }
  }


  // ========== WHATSAPP / LINKS ==========
  function digitosTelefone(raw) {
    return String(raw || '').replace(/\D/g, '');
  }

  /** Sempre devolve https://wa.me/<digitos> (com barra) ou null — sem 244 duplicado */
  function buildWhatsAppLink(raw, texto) {
    if (!raw) return null;
    let s = String(raw).trim().replace(/\s+/g, '');
    s = s.replace(/\.+$/, '');
    let num = '';
    if (/^https?:\/\//i.test(s) || /^wa\.me\//i.test(s)) {
      try {
        const normalized = /^wa\.me\//i.test(s) ? ('https://' + s) : s;
        const u = new URL(normalized);
        const host = (u.hostname || '').replace(/\.$/, '');
        if (host === 'wa.me' || host.indexOf('whatsapp') !== -1) {
          num = (u.pathname || '').replace(/\D/g, '');
        } else {
          // link http normal (não WhatsApp)
          return s;
        }
      } catch (_) {
        num = digitosTelefone(s);
      }
    } else {
      num = digitosTelefone(s);
    }
    if (!num) return null;

    // Remover prefixos 244 repetidos (ex: 2442449…)
    while (num.indexOf('244244') === 0) {
      num = num.slice(3);
    }
    // Se começa com 244 e tem mais de 12 dígitos, manter só 244 + últimos 9
    if (num.indexOf('244') === 0 && num.length > 12) {
      num = '244' + num.slice(-9);
    }
    // 9 dígitos locais angolanos
    if (num.length === 9) {
      num = '244' + num;
    }
    // Já com indicativo correto 244 + 9
    if (num.length === 12 && num.indexOf('244') === 0) {
      // ok
    } else if (num.length === 12 && num.charAt(0) === '0') {
      num = '244' + num.slice(-9);
    }

    // Resultado final: preferir sempre 244 + 9 dígitos nacionais
    if (num.length >= 12 && num.indexOf('244') === 0) {
      num = '244' + num.slice(-9);
    } else if (num.length === 9) {
      num = '244' + num;
    }

    if (num.length < 11 || num.length > 15) return null;

    let out = 'https://wa.me/' + num;
    if (texto) out += '?text=' + encodeURIComponent(texto);
    return out;
  }

  function linkParceiro(p) {
    const fromWa = buildWhatsAppLink(p.link_whatsapp || p.whatsapp || p.telefone);
    if (fromWa) return fromWa;
    const url = (p.link_url || '').trim();
    if (url && /^https?:\/\//i.test(url)) {
      // Se for wa.me malformado, tentar sanitizar
      const fixed = buildWhatsAppLink(url);
      return fixed || url;
    }
    return null;
  }

  function urlImagemValida(url) {
    if (url == null) return false;
    const u = String(url).trim();
    if (!u || u === '#' || u === 'null' || u === 'undefined' || u === 'None') return false;
    // http(s), paths relativos ou URLs do storage Supabase
    return /^https?:\/\//i.test(u) || u.indexOf('/') === 0 || u.indexOf('supabase') !== -1;
  }

  function resolverImagemAnuncio(p) {
    if (!p) return '';
    const candidates = [p.imagem_url, p.image_url, p.foto_url, p.foto, p.imagem];
    for (let i = 0; i < candidates.length; i++) {
      if (urlImagemValida(candidates[i])) return String(candidates[i]).trim();
    }
    return '';
  }

  // ========== BANNER ==========
  function whatsappComercial(mensagem) {
    const base = (WA_COMERCIAL || 'https://wa.me/244921108769').split('?')[0];
    return base + '?text=' + encodeURIComponent(mensagem);
  }

  function mostrarBannerFallback() {
    const box = document.getElementById('sponsor-banner');
    if (!box) return;
    box.classList.remove('hidden');
    box.classList.add('fallback');
    box.removeAttribute('data-id');
    box.setAttribute('href', '#anunciar');
    box.removeAttribute('target');
    // Layout em linha: megafone | texto | seta — sem <img>
    box.innerHTML =
      '<span class="sponsor-megaphone" aria-hidden="true">📢</span>' +
      '<span class="sponsor-text">Anuncie no FacilitAngola — Fala connosco e destaque o seu negócio</span>' +
      '<span class="sponsor-arrow" aria-hidden="true">›</span>';
    box.onclick = (e) => {
      e.preventDefault();
      abrirModalComercial();
    };
  }

  async function carregarBanner() {
    const box = document.getElementById('sponsor-banner');
    if (!box) return;
    box.classList.add('hidden');
    box.classList.remove('fallback');
    box.innerHTML = '';
    box.removeAttribute('data-id');
    box.onclick = null;

    if (!sb) {
      mostrarBannerFallback();
      return;
    }

    try {
      const agora = new Date().toISOString();
      let { data, error } = await sb
        .from('banners_patrocinados')
        .select('*')
        .eq('ativo', true)
        .gt('expira_em', agora)
        .or('provincia.eq.' + provincia + ',provincia.eq.TODAS')
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) {
        const r2 = await sb
          .from('banners_patrocinados')
          .select('*')
          .eq('ativo', true)
          .or('provincia.eq.' + provincia + ',provincia.eq.TODAS')
          .order('created_at', { ascending: false })
          .limit(5);
        data = r2.data;
        error = r2.error;
      }
      if (error) throw error;
      const ativos = (data || []).filter(aindaAtivo);
      if (!ativos.length) {
        mostrarBannerFallback();
        return;
      }

      const b = ativos[0];
      const link = b.link_destino || b.link_url || '#';
      box.dataset.id = b.id || '';
      box.classList.remove('fallback');
      const titulo = escapeHtml(b.titulo || 'Destaque');
      if (urlImagemValida(b.imagem_url)) {
        box.innerHTML =
          '<img src="' + escapeHtml(String(b.imagem_url).trim()) + '" alt="' + titulo + '" ' +
          'onerror="this.style.display=\'none\'">' +
          '<div class="sponsor-fallback" style="display:none" id="banner-fb-txt">' + titulo + '</div>';
        const im = box.querySelector('img');
        if (im) {
          im.addEventListener('error', function () {
            im.style.display = 'none';
            const fb = box.querySelector('.sponsor-fallback');
            if (fb) fb.style.display = 'flex';
          });
        }
      } else {
        box.innerHTML = '<div class="sponsor-fallback">' + titulo + '</div>';
      }
      box.classList.remove('hidden');
      box.onclick = async (e) => {
        e.preventDefault();
        await registrarClique('banners', b.id);
        if (link && link !== '#') window.open(link, '_blank', 'noopener');
      };
    } catch (err) {
      console.warn('Banner indisponível', err);
      mostrarBannerFallback();
    }
  }

  let planoComercialSelecionado = null;

  function mensagemComprovativo(nomePlano) {
    const plano = nomePlano || 'plano selecionado';
    return (
      'Olá! Fiz o pagamento via Multicaixa Express para o plano ' +
      plano +
      ' no FacilitAngola. Segue o comprovativo e os dados do meu negócio:'
    );
  }

  function atualizarBotaoComprovativo() {
    const wa = document.getElementById('btn-comercial-wa');
    const label = document.getElementById('plano-selecionado-label');
    if (!wa) return;
    const nome = planoComercialSelecionado || null;
    if (nome) {
      wa.href = whatsappComercial(mensagemComprovativo(nome));
      wa.classList.remove('disabled');
      if (label) label.textContent = 'Plano: ' + nome;
    } else {
      wa.href = whatsappComercial(
        'Olá! Quero anunciar no FacilitAngola. Ainda não escolhi o plano / segue o comprovativo:'
      );
      if (label) label.textContent = 'Selecione um plano acima (ou envie sem escolha)';
    }
  }

  function abrirModalComercial() {
    const m = document.getElementById('modal-comercial');
    planoComercialSelecionado = null;
    document.querySelectorAll('#planos-comerciais .plano').forEach((el) => el.classList.remove('selected'));
    atualizarBotaoComprovativo();
    if (m) m.classList.remove('hidden');
  }

  function fecharModalComercial() {
    const m = document.getElementById('modal-comercial');
    if (m) m.classList.add('hidden');
  }

  function copiarExpress() {
    const num = '954253426';
    const fb = document.getElementById('copiar-feedback');
    const btn = document.getElementById('btn-copiar-express');
    const done = () => {
      if (fb) {
        fb.classList.remove('hidden');
        fb.textContent = 'Copiado!';
      }
      if (btn) btn.textContent = 'Copiado!';
      setTimeout(() => {
        if (fb) fb.classList.add('hidden');
        if (btn) btn.textContent = 'Copiar número Express';
      }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(num).then(done).catch(() => {
        // fallback
        const t = document.createElement('textarea');
        t.value = num;
        document.body.appendChild(t);
        t.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(t);
        done();
      });
    } else {
      const t = document.createElement('textarea');
      t.value = num;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(t);
      done();
    }
  }


  function aindaAtivo(row) {
    if (!row) return false;
    if (row.ativo === false) return false;
    const exp = row.expira_em || row.data_expiracao || row.expires_at;
    if (!exp) return true;
    const t = new Date(exp).getTime();
    if (Number.isNaN(t)) return true;
    return t > Date.now();
  }

  // ========== DESTAQUES (exclui categoria afiliado) ==========
  async function carregarDestaques() {
    if (!sb) return [];
    const agora = new Date().toISOString();
    const nomeProv = (GEO[provincia] && GEO[provincia].nome) || provincia;
    const out = [];

    function okLocal(p) {
      const okProv = !p.provincia || p.provincia === 'TODAS' || p.provincia === provincia || p.provincia === nomeProv;
      const okMun = !municipio || !p.municipio ||
        String(p.municipio).toLowerCase().includes(String(municipio).toLowerCase());
      return okProv && okMun;
    }

    // 1) Parceiros destaque
    try {
      const COLS = 'id, nome, titulo, descricao, whatsapp, link_whatsapp, link_url, provincia, municipio, categoria, imagem_url, ativo, expira_em, created_at';
      let { data, error } = await sb
        .from('parceiros_destaque')
        .select(COLS)
        .eq('ativo', true)
        .gt('expira_em', agora)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) {
        console.warn('destaques query:', error.message);
        const r2 = await sb
          .from('parceiros_destaque')
          .select('*')
          .eq('ativo', true)
          .order('created_at', { ascending: false })
          .limit(20);
        data = r2.data;
        error = r2.error;
      }
      if (!error && data) {
        (data || []).filter((p) => p.categoria !== 'afiliado' && aindaAtivo(p) && okLocal(p)).forEach((p) => {
          out.push(Object.assign({}, p, { _tipo: 'parceiro' }));
        });
      }
    } catch (err) {
      console.warn('Destaques parceiros indisponíveis', err);
    }

    // 2) Banners patrocinados (ex: Chakula Caseira) — também no carrossel
    try {
      let { data, error } = await sb
        .from('banners_patrocinados')
        .select('*')
        .eq('ativo', true)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) {
        console.warn('banners carousel:', error.message);
        data = [];
      }
      (data || []).filter((b) => aindaAtivo(b) && okLocal(b)).forEach((b) => {
        out.push({
          id: b.id,
          nome: b.titulo || b.nome || 'Destaque',
          titulo: b.titulo || b.nome,
          descricao: b.descricao || b.subtitulo || '',
          whatsapp: b.whatsapp || b.link_whatsapp,
          link_whatsapp: b.link_whatsapp || b.whatsapp,
          link_url: b.link_destino || b.link_url || '',
          provincia: b.provincia,
          municipio: b.municipio,
          categoria: b.categoria || 'banner',
          imagem_url: b.imagem_url,
          ativo: b.ativo,
          expira_em: b.expira_em,
          created_at: b.created_at,
          _tipo: 'banner'
        });
      });
    } catch (err) {
      console.warn('Banners no carrossel indisponíveis', err);
    }

    // Ordenar por data (mais recentes primeiro) e limitar
    out.sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    return out.slice(0, 8);
  }

  // ========== AFILIADO (faixa de ação rápida) ==========
  function mostrarApoioPadrao(bar) {
    // Já não substitui o card de motoristas — apenas esconde faixa afiliado vazia
    if (!bar) return;
    bar.classList.add('hidden');
    bar.innerHTML = '';
  }

  async function carregarAfiliado() {
    const bar = document.getElementById('afiliado-bar');
    if (!bar) return;
    bar.classList.add('hidden');
    bar.innerHTML = '';

    // Só mostra faixa de parceiro afiliado quando há filtro de categoria ativo
    if (!activeFilter) return;
    if (!sb) return;

    try {
      const agora = new Date().toISOString();
      let { data, error } = await sb
        .from('parceiros_destaque')
        .select('*')
        .eq('ativo', true)
        .gt('expira_em', agora)
        .eq('categoria', 'afiliado')
        .limit(10);
      if (error) {
        const r2 = await sb
          .from('parceiros_destaque')
          .select('*')
          .eq('ativo', true)
          .eq('categoria', 'afiliado')
          .limit(10);
        data = r2.data;
        error = r2.error;
      }
      if (error) throw error;
      let list = (data || []).filter(aindaAtivo);
      const nomeProv = (GEO[provincia] && GEO[provincia].nome) || provincia;
      let local = list.filter((p) => {
        const pv = (p.provincia || '').trim();
        return pv && pv !== 'TODAS' && (pv === provincia || pv === nomeProv);
      });
      let global = list.filter((p) => {
        const pv = (p.provincia || '').trim();
        return !pv || pv === 'TODAS';
      });
      const pool = local.length ? local : global;
      const match = pool.find((p) => p.subcategoria === activeFilter || p.filtro === activeFilter) || pool[0];

      if (!match) {
        return;
      }

      let wa = linkParceiro(match);
      // Se parceiro sem número válido, usar contacto comercial oficial
      if (!wa) {
        wa = whatsappComercial('Olá! Preciso de apoio com serviços locais através do FacilitAngola.');
      } else if (wa.indexOf('wa.me/') !== -1 && !wa.includes('text=')) {
        wa = wa + '?text=' + encodeURIComponent('Olá! Vi o vosso contacto no FacilitAngola.');
      }

      bar.innerHTML =
        '<div class="afiliado-inner">' +
          '<span class="afiliado-text">' + escapeHtml(match.nome || match.titulo || match.descricao || 'Serviço parceiro') +
            (match.descricao && (match.nome || match.titulo) ? ' — ' + escapeHtml(match.descricao) : '') +
          '</span>' +
          '<a class="btn-afiliado" href="' + escapeHtml(wa) + '" target="_blank" rel="noopener" data-id="' + escapeHtml(match.id || '') + '">Contactar</a>' +
        '</div>';
      bar.classList.remove('hidden');
      const btn = bar.querySelector('.btn-afiliado');
      if (btn && match.id) {
        btn.addEventListener('click', () => { registrarClique('parceiros', match.id); });
      }
    } catch (err) {
      console.warn('Afiliado indisponível', err);
      
    }
  }

  function htmlDestaque(p) {
    let link = linkParceiro(p);
    if (link && link.indexOf('https://wa.me/') === 0 && link.indexOf('text=') === -1) {
      link += '?text=' + encodeURIComponent('Olá! Vi o vosso contacto no FacilitAngola.');
    }
    if (!link && p.link_url && /^https?:\/\//i.test(p.link_url)) {
      link = p.link_url;
    }
    if (!link) {
      link = whatsappComercial('Olá! Vi um destaque local no FacilitAngola e gostaria de mais informação.');
    }
    // Garantir formato wa.me/NUMERO
    const fixedWa = buildWhatsAppLink(link);
    if (fixedWa && fixedWa.indexOf('https://wa.me/') === 0) link = fixedWa;

    const nome = p.nome || p.titulo || p.descricao || 'Parceiro local';
    const isBanner = p._tipo === 'banner';
    const tagLabel = isBanner ? 'Patrocinado' : 'Destaque Local';
    const clickTable = isBanner ? 'banners' : 'parceiros';
    const cat = (p.categoria && p.categoria !== 'afiliado' && p.categoria !== 'destaque' && p.categoria !== 'banner')
      ? p.categoria
      : '';
    const imgUrl = resolverImagemAnuncio(p);
    const avatar = imgUrl
      ? ('<img class="destaque-avatar" src="' + escapeHtml(imgUrl) + '" alt="' + escapeHtml(nome) + '" ' +
         'loading="lazy" decoding="async" width="64" height="64" ' +
         'onerror="this.style.display=\'none\'">')
      : '<div class="destaque-avatar destaque-avatar-ph" aria-hidden="true">' + escapeHtml((nome || '?').charAt(0).toUpperCase()) + '</div>';
    const btn = '<a class="btn-destaque" href="' + escapeHtml(link) + '" target="_blank" rel="noopener" data-destaque-id="' +
      escapeHtml(p.id || '') + '" data-click-table="' + clickTable + '">Contactar</a>';
    return (
      '<article class="destaque-card" data-destaque-id="' + escapeHtml(p.id || '') + '">' +
        '<div class="destaque-tags">' +
          '<span class="tag">' + tagLabel + '</span>' +
          (cat ? '<span class="tag tag-cat">' + escapeHtml(cat) + '</span>' : '') +
        '</div>' +
        '<div class="destaque-row">' +
          avatar +
          '<div class="destaque-body">' +
            '<h3>' + escapeHtml(nome) + '</h3>' +
            '<p>' + escapeHtml(p.descricao || p.morada || '') + '</p>' +
          '</div>' +
        '</div>' +
        btn +
      '</article>'
    );
  }



  // ========== TEMA CLARO / ESCURO ==========
  function temaAtual() {
    try {
      var t = localStorage.getItem('fa_theme');
      if (t === 'dark' || t === 'light') return t;
    } catch (e) {}
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e2) {
      return 'light';
    }
  }

  function aplicarTema(t) {
    var theme = (t === 'dark') ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('fa_theme', theme); } catch (e) {}
    var btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro');
      btn.setAttribute('title', theme === 'dark' ? 'Modo claro' : 'Modo escuro');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#dc2626');
  }

  function alternarTema(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    aplicarTema(temaAtual() === 'dark' ? 'light' : 'dark');
  }

  // ========== MOTORISTAS ==========
  /** App de passageiro Rida (Rida LLC) — não Driver */
  function linkRidaPassageiro() {
    const ua = (navigator.userAgent || navigator.vendor || '').toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) {
      // App Store Angola — Taxi Rida (passageiro), Rida LLC
      return 'https://apps.apple.com/ao/app/taxi-rida/id6761409920';
    }
    // Google Play — Rida Taxi & Moto Rides (passageiro)
    return 'https://play.google.com/store/apps/details?id=com.ridataxi.rider';
  }

  function aplicarLinkRida() {
    const a = document.getElementById('btn-rida-app');
    if (a) {
      a.href = linkRidaPassageiro();
      a.target = '_blank';
      a.rel = 'noopener';
    }
  }


  async function abrirModalMotoristas() {
    const m = document.getElementById('modal-motoristas');
    const lista = document.getElementById('lista-motoristas');
    const sub = document.getElementById('motoristas-sub');
    if (!m || !lista) return;
    aplicarLinkRida();
    const nomeP = nomeProvincia(provincia);
    const mun = municipio || 'todos os municípios';
    if (sub) sub.textContent = nomeP + (municipio ? ' · ' + municipio : '');
    lista.innerHTML = '<p class="muted">A procurar motoristas…</p>';
    m.classList.remove('hidden');

    if (!sb) {
      lista.innerHTML = '<p class="muted">Sem ligação. Tente Heetch ou Rida abaixo, ou volte mais tarde.</p>';
      return;
    }
    try {
      let q = sb.from('motoristas_parceiros').select('id, nome, veiculo, whatsapp, provincia, municipio, ativo').eq('ativo', true).limit(40);
      const { data, error } = await q;
      if (error) throw error;
      const nomeProv = (GEO[provincia] && GEO[provincia].nome) || provincia;
      let rows = (data || []).filter((d) => {
        const pv = (d.provincia || '').trim();
        const okP = !pv || pv === 'TODAS' || pv === provincia || pv === nomeProv;
        if (!okP) return false;
        if (!municipio) return true;
        const mu = (d.municipio || '').trim().toLowerCase();
        return !mu || mu === String(municipio).toLowerCase();
      });
      // Preferir mesmo município primeiro
      rows.sort((a, b) => {
        const am = (a.municipio || '').toLowerCase() === String(municipio || '').toLowerCase() ? 0 : 1;
        const bm = (b.municipio || '').toLowerCase() === String(municipio || '').toLowerCase() ? 0 : 1;
        return am - bm;
      });
      if (!rows.length) {
        lista.innerHTML = '<p class="muted">Ainda sem motoristas cadastrados nesta zona. Use Heetch ou Rida, ou tente outra localização.</p>';
        return;
      }
      lista.innerHTML = rows.map((d) => {
        const wa = buildWhatsAppLink(d.whatsapp, 'Olá! Vi o seu contacto de motorista/entregador no FacilitAngola.');
        const veic = d.veiculo || 'Transporte';
        return (
          '<div class="motorista-card">' +
            '<div class="motorista-info">' +
              '<strong>' + escapeHtml(d.nome || 'Motorista') + '</strong>' +
              '<span class="muted">' + escapeHtml(veic) +
                (d.municipio ? ' · ' + escapeHtml(d.municipio) : '') +
              '</span>' +
            '</div>' +
            (wa
              ? '<a class="btn-mini" style="background:#16A34A" href="' + escapeHtml(wa) + '" target="_blank" rel="noopener">WhatsApp</a>'
              : '<span class="muted">Sem WhatsApp</span>') +
          '</div>'
        );
      }).join('');
    } catch (err) {
      console.warn(err);
      lista.innerHTML = '<p class="err">Não foi possível carregar motoristas: ' +
        escapeHtml((err && err.message) || String(err)) + '</p>';
    }
  }

  function fecharModalMotoristas() {
    const m = document.getElementById('modal-motoristas');
    if (m) m.classList.add('hidden');
  }

  // (sem dados fictícios — lista vazia até haver reportes reais)

  // ========== SUPABASE reportes_angola ==========
  async function carregarReportes(provinciaKey) {
    if (sb) {
      try {
        const { data, error } = await sb
          .from('reportes_angola')
          .select('id, provincia, municipio, municipio_bairro, categoria, subtipo_banco, status_detalhe, confirmacoes, created_at, fonte_declarada')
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
      const lista = all[provinciaKey] || [];
      // Ignorar restos de exemplos antigos (demo_*)
      return lista.filter(function (r) {
        const id = String((r && r.id) || '');
        if (id.indexOf('demo_') === 0) return false;
        const txt = JSON.stringify(r || {}).toLowerCase();
        if (txt.indexOf('frqmgo') !== -1) return false;
        return true;
      });
    } catch (_) {
      return [];
    }
  }

  /** Remove exemplos antigos do localStorage (uma vez) */
  function limparAlertasDemoLocais() {
    try {
      const raw = localStorage.getItem('fa_alertas');
      if (!raw) return;
      const all = JSON.parse(raw);
      let changed = false;
      Object.keys(all).forEach(function (k) {
        if (k.indexOf('__') === 0) {
          delete all[k];
          changed = true;
          return;
        }
        if (!Array.isArray(all[k])) return;
        const filtered = all[k].filter(function (r) {
          const id = String((r && r.id) || '');
          if (id.indexOf('demo_') === 0) return false;
          const txt = JSON.stringify(r || {}).toLowerCase();
          if (txt.indexOf('frqmgo') !== -1) return false;
          if (txt.indexOf('exemplo demonstrativo') !== -1) return false;
          return true;
        });
        if (filtered.length !== all[k].length) {
          all[k] = filtered;
          changed = true;
        }
      });
      if (changed) localStorage.setItem('fa_alertas', JSON.stringify(all));
    } catch (_) {}
  }

  async function enviarReporte(payload) {
    // payload: provincia, municipio, municipio_bairro, categoria, subtipo_banco, status_detalhe
    const localRow = {
      id: 'local_' + Date.now(),
      provincia: payload.provincia,
      municipio: payload.municipio || '',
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
            municipio: payload.municipio || null,
            municipio_bairro: payload.municipio_bairro,
            categoria: payload.categoria,
            subtipo_banco: payload.subtipo_banco || null,
            status_detalhe: payload.status_detalhe || null,
            confirmacoes: 1
          }])
          .select('id, provincia, municipio, municipio_bairro, categoria, subtipo_banco, status_detalhe, confirmacoes, created_at')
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
    if (sb && item && !String(id).startsWith('local_')) {
      try {
        await sb
          .from('reportes_angola')
          .update({ confirmacoes: item.confirmacoes })
          .eq('id', id);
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
      out = out.filter((r) =>
        (r.municipio || '').toLowerCase().includes(m) ||
        (r.municipio_bairro || '').toLowerCase().includes(m)
      );
    }
    if (activeFilter === 'atm') out = out.filter((r) => r.categoria === 'atm');
    else if (activeFilter === 'farmacia') out = out.filter((r) => r.categoria === 'farmacia');
    else if (activeFilter === 'luz_agua') {
      out = out.filter((r) => r.categoria === 'luz_agua' || r.categoria === 'energia' || r.categoria === 'agua');
    } else if (activeFilter === 'cesta') {
      out = out.filter((r) => r.categoria === 'cesta' || r.categoria === 'preco' || r.categoria === 'docs');
    }

    if (searchQuery) {
      const q = searchQuery;
      out = out.filter((r) => {
        const blob = [
          r.categoria, r.municipio, r.municipio_bairro,
          r.status_detalhe, r.subtipo_banco, textoReporte(r)
        ].join(' ').toLowerCase();
        return blob.includes(q);
      });
    }
    return out.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  // ========== RENDER ==========
  function htmlReporte(r) {
    const verified = (r.confirmacoes || 0) >= 3;
    const fresh = tempoRelativo(r.created_at);
    const localTxt = [r.municipio, r.municipio_bairro].filter(Boolean).join(' — ');
    return (
      '<article class="report" data-id="' + r.id + '">' +
        '<div class="type-row">' +
          '<span class="type">' + escapeHtml(formatTipo(r.categoria)) + '</span>' +
          '<span class="badge ' + badgeClass(r.categoria) + '">' + escapeHtml(r.categoria) + '</span>' +
          (verified ? '<span class="badge badge-verified">Verificado pela Comunidade</span>' : '') +
        '</div>' +
        '<div class="info">' + escapeHtml(textoReporte(r)) + '</div>' +
        '<div class="meta">' +
          escapeHtml(localTxt || '—') +
          (fresh ? ' · ' + fresh : '') +
          ' · ' + (r.confirmacoes || 0) + ' confirmações' +
         
        '</div>' +
        '<div class="footer">' +
          '<span style="font-size:0.75rem;color:#64748b">Fonte: colaborativo anónimo (Lei n.º 22/11)</span>' +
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
      btn.addEventListener('click', async () => {
        if (!confirm('Denunciar este reporte como informação falsa?')) return;
        btn.disabled = true;
        try {
          if (sb && btn.dataset.id) {
            // Tenta marcar no Supabase (colunas opcionais)
            let ok = false;
            try {
              const u1 = await sb.from('reportes_angola').update({ denunciado: true }).eq('id', btn.dataset.id);
              if (!u1.error) ok = true;
            } catch (e1) {}
            if (!ok) {
              try {
                const u2 = await sb.from('reportes_angola').update({ marcado_falso: true }).eq('id', btn.dataset.id);
                if (!u2.error) ok = true;
              } catch (e2) {}
            }
            if (!ok) {
              try {
                // incrementa votos_falso se a coluna existir (rpc ou read+write simplificado)
                const cur = await sb.from('reportes_angola').select('votos_falso').eq('id', btn.dataset.id).maybeSingle();
                const n = ((cur.data && cur.data.votos_falso) || 0) + 1;
                await sb.from('reportes_angola').update({ votos_falso: n }).eq('id', btn.dataset.id);
              } catch (e3) {}
            }
          }
        } catch (err) {
          console.warn('denúncia', err);
        }
        btn.textContent = '✓';
      });
    });
    container.querySelectorAll('.btn-destaque').forEach((a) => {
      a.addEventListener('click', () => {
        const tabela = a.dataset.clickTable || 'parceiros';
        registrarClique(tabela, a.dataset.destaqueId);
      });
    });
  }

  async function refreshFeeds() {
    reportes = await carregarReportes(provincia);
    await carregarBanner();
    await renderInicio();
    renderRadar();
  }

  let destaqueCarouselTimer = null;
  let destaqueCarouselPaused = false;

  function stopDestaqueCarousel() {
    if (destaqueCarouselTimer) {
      clearInterval(destaqueCarouselTimer);
      destaqueCarouselTimer = null;
    }
  }

  function startDestaqueCarousel(track, dots) {
    stopDestaqueCarousel();
    if (!track || !dots || dots.length < 2) return;
    let idx = 0;
    const cards = track.querySelectorAll('.destaque-card');
    if (cards.length < 2) return;

    function goTo(i) {
      idx = ((i % cards.length) + cards.length) % cards.length;
      const card = cards[idx];
      if (card) {
        track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: 'smooth' });
      }
      dots.forEach(function (d, di) {
        d.classList.toggle('active', di === idx);
      });
    }

    destaqueCarouselTimer = setInterval(function () {
      if (destaqueCarouselPaused) return;
      goTo(idx + 1);
    }, 5000);

    track.addEventListener('touchstart', function () { destaqueCarouselPaused = true; }, { passive: true });
    track.addEventListener('mousedown', function () { destaqueCarouselPaused = true; });
    track.addEventListener('touchend', function () {
      setTimeout(function () { destaqueCarouselPaused = false; }, 4000);
    }, { passive: true });
    track.addEventListener('mouseup', function () {
      setTimeout(function () { destaqueCarouselPaused = false; }, 4000);
    });
    track.addEventListener('scroll', function () {
      // atualizar dot ativo conforme scroll
      var nearest = 0;
      var best = Infinity;
      cards.forEach(function (c, i) {
        var dist = Math.abs(c.offsetLeft - track.scrollLeft - track.offsetLeft);
        if (dist < best) { best = dist; nearest = i; }
      });
      idx = nearest;
      dots.forEach(function (d, di) {
        d.classList.toggle('active', di === nearest);
      });
    }, { passive: true });

    dots.forEach(function (dot, di) {
      dot.addEventListener('click', function () {
        destaqueCarouselPaused = true;
        goTo(di);
        setTimeout(function () { destaqueCarouselPaused = false; }, 4000);
      });
    });
  }

  async function renderInicio() {
    const lista = filtrarLista(reportes);
    const el = $('#feed-inicio');
    if (!el) return;
    const destaques = await carregarDestaques();
    await carregarAfiliado();

    stopDestaqueCarousel();
    let html = '';
    if (destaques && destaques.length) {
      html += '<div class="destaque-carousel-wrap">';
      html += '<div class="destaque-carousel" id="destaque-carousel">';
      html += destaques.map(htmlDestaque).join('');
      html += '</div>';
      if (destaques.length > 1) {
        html += '<div class="carousel-dots" id="carousel-dots">';
        for (var i = 0; i < destaques.length; i++) {
          html += '<button type="button" class="carousel-dot' + (i === 0 ? ' active' : '') +
            '" data-i="' + i + '" aria-label="Anúncio ' + (i + 1) + '"></button>';
        }
        html += '</div>';
      }
      html += '</div>';
    }

    if (!lista.length && !(destaques && destaques.length)) {
      el.innerHTML = html + '<div class="empty"><strong>Ainda não existem reportes nesta localização.</strong></div>';
      return;
    }
    html += lista.map(htmlReporte).join('');
    el.innerHTML = html;
    bindReportActions(el);

    var track = document.getElementById('destaque-carousel');
    var dots = track ? Array.prototype.slice.call(document.querySelectorAll('#carousel-dots .carousel-dot')) : [];
    if (track && dots.length) startDestaqueCarousel(track, dots);
  }

  function renderRadar() {
    const lista = filtrarLista(reportes);
    const atmOk = reportes.filter((r) => r.categoria === 'atm' && String(r.status_detalhe || '').includes('com_dinheiro')).length;
    const cortes = reportes.filter((r) => r.categoria === 'luz_agua' || r.categoria === 'energia' || r.categoria === 'agua').length;
    const farms = reportes.filter((r) => r.categoria === 'farmacia').length;
    const total = reportes.length;

    const resumo = $('#radar-resumo');
    if (resumo) {
      resumo.innerHTML =
        '<div class="resumo-card"><h3>ATMs com dinheiro</h3><div class="num">' + atmOk + '</div><p>Reportes ativos na província</p></div>' +
        '<div class="resumo-card"><h3>Cortes luz/água</h3><div class="num">' + cortes + '</div><p>Alertas na região</p></div>' +
        '<div class="resumo-card"><h3>Farmácias</h3><div class="num">' + farms + '</div><p>Turnos reportados</p></div>' +
        '<div class="resumo-card"><h3>Total alertas</h3><div class="num">' + total + '</div><p>' + nomeProvincia(provincia) + '</p></div>';
    }

    const feed = $('#feed-radar');
    if (!feed) return;
    if (!lista.length) {
      feed.innerHTML =
        '<div class="empty"><strong>Ainda não existem reportes nesta localização.</strong></div>';
      return;
    }
    feed.innerHTML = lista.map(htmlReporte).join('');
    bindReportActions(feed);
  }

  // ========== SELECTORES ==========
  function preencherProvincias() {
    const sel = $('#provincia');
    if (!sel) return;
    const keys = Object.keys(GEO).sort((a, b) => GEO[a].nome.localeCompare(GEO[b].nome, 'pt'));
    sel.innerHTML = keys.map((k) =>
      '<option value="' + k + '"' + (k === provincia ? ' selected' : '') + '>' + GEO[k].nome + '</option>'
    ).join('');
  }

  function preencherMunicipios() {
    const sel = $('#municipio');
    if (!sel) return;
    const lista = (GEO[provincia] && GEO[provincia].municipios) || [];
    sel.innerHTML =
      '<option value="">Todos os municípios</option>' +
      lista.map((m) =>
        '<option value="' + m + '"' + (m === municipio ? ' selected' : '') + '>' + m + '</option>'
      ).join('');
  }

  // ========== MODAL (sem dados pessoais — Lei 22/11) ==========
  function openModal() {
    selectedType = null;
    selectedBanco = null;
    selectedAtmStatus = null;
    $('#alert-local').value = '';
    $('#alert-nota').value = '';
    $('#btn-publish').disabled = true;
    $$('#alert-type .chip, #atm-banco .chip, #atm-status .chip').forEach((c) => c.classList.remove('selected'));
    const atmF = $('#atm-fields');
    if (atmF) atmF.classList.add('hidden');
    const mp = $('#modal-provincia');
    if (mp) mp.textContent = nomeProvincia(provincia) + (municipio ? ' / ' + municipio : '');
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
    if (!podeEnviarReporte()) {
      mostrarToastSpam();
      return;
    }
    const refPublica = ($('#alert-local').value || '').trim();
    const nota = ($('#alert-nota').value || '').trim();
    if (!selectedType || refPublica.length < 2) return;
    if (selectedType === 'atm' && (!selectedBanco || !selectedAtmStatus)) return;

    // Mapear tipo do modal para categoria da BD
    let categoria = selectedType;
    if (selectedType === 'energia' || selectedType === 'agua') categoria = 'luz_agua';
    if (selectedType === 'preco' || selectedType === 'docs') categoria = 'cesta';

    let status = nota || null;
    let banco = null;
    if (selectedType === 'atm') {
      banco = selectedBanco;
      status = selectedAtmStatus;
    }

    await enviarReporte({
      provincia: provincia,
      municipio: municipio || null,
      municipio_bairro: refPublica,
      categoria: categoria,
      subtipo_banco: banco,
      status_detalhe: status
    });
    marcarEnvioReporte();

    closeModal();
    await refreshFeeds();
    switchTab('radar');
    if (navigator.vibrate) navigator.vibrate(40);
  }

  // ========== TABS ==========
  function switchTab(name) {
    $$('.tab').forEach((t) => t.classList.remove('active'));
    $$('.nav-btn').forEach((b) => b.classList.remove('active'));
    const tab = $('#tab-' + name);
    const btn = $('.nav-btn[data-tab="' + name + '"]');
    if (tab) tab.classList.add('active');
    if (btn) btn.classList.add('active');
    if (name === 'inicio') renderInicio();
    if (name === 'radar') renderRadar();
  }

  function setFilter(filter) {
    // data-filter no HTML pode ser utilidade/docs — normalizar
    let f = filter;
    if (f === 'utilidade') f = 'luz_agua';
    if (f === 'docs') f = 'cesta';

    if (activeFilter === f) activeFilter = null;
    else activeFilter = f;

    $$('.feature-card').forEach((c) => {
      const cf = c.dataset.filter === 'utilidade' ? 'luz_agua'
        : c.dataset.filter === 'docs' ? 'cesta'
        : c.dataset.filter;
      c.classList.toggle('selected', cf === activeFilter);
    });
    const clr = $('#btn-clear-filter');
    if (clr) clr.classList.toggle('hidden', !activeFilter);
    renderInicio();
  }

  // ========== EVENTS ==========
  function bindEvents() {
    $$('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    const selP = $('#provincia');
    if (selP) {
      selP.addEventListener('change', async (e) => {
        provincia = e.target.value;
        municipio = '';
        localStorage.setItem('fa_provincia', provincia);
        localStorage.setItem('fa_municipio', '');
        preencherMunicipios();
        await refreshFeeds();
      });
    }

    const selM = $('#municipio');
    if (selM) {
      selM.addEventListener('change', (e) => {
        municipio = e.target.value;
        localStorage.setItem('fa_municipio', municipio);
        renderInicio();
        renderRadar();
      });
    }

    let debounce;
    const search = $('#search');
    if (search) {
      search.addEventListener('input', (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          searchQuery = (e.target.value || '').trim().toLowerCase();
          renderInicio();
        }, 150);
      });
    }

    $$('.feature-card').forEach((card) => {
      card.addEventListener('click', () => setFilter(card.dataset.filter));
    });

    const clr = $('#btn-clear-filter');
    if (clr) clr.addEventListener('click', () => setFilter(activeFilter));

    const add = $('#btn-add');
    if (add) add.addEventListener('click', openModal);
    const cancel = $('#btn-cancel');
    if (cancel) cancel.addEventListener('click', closeModal);
    const pub = $('#btn-publish');
    if (pub) pub.addEventListener('click', publish);

    $$('#alert-type .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('#alert-type .chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedType = chip.dataset.type;
        const atmF = $('#atm-fields');
        if (atmF) atmF.classList.toggle('hidden', selectedType !== 'atm');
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

    const localIn = $('#alert-local');
    if (localIn) localIn.addEventListener('input', updatePublishBtn);

    const modal = $('#modal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    const about = $('#btn-about');
    if (about) about.addEventListener('click', () => $('#modal-about').classList.remove('hidden'));

    const btnPrivacy = document.getElementById('btn-privacy');
    if (btnPrivacy) {
      btnPrivacy.addEventListener('click', () => {
        const mp = document.getElementById('modal-privacy');
        if (mp) mp.classList.remove('hidden');
      });
    }
    const btnPrivacyClose = document.getElementById('btn-privacy-close');
    if (btnPrivacyClose) {
      btnPrivacyClose.addEventListener('click', () => {
        const mp = document.getElementById('modal-privacy');
        if (mp) mp.classList.add('hidden');
      });
    }
    const modalPrivacy = document.getElementById('modal-privacy');
    if (modalPrivacy) {
      modalPrivacy.addEventListener('click', (e) => {
        if (e.target === modalPrivacy) modalPrivacy.classList.add('hidden');
      });
    }

    const openComercial = document.getElementById('btn-open-comercial');
    if (openComercial) openComercial.addEventListener('click', abrirModalComercial);
    const closeComercial = document.getElementById('btn-comercial-close');
    if (closeComercial) closeComercial.addEventListener('click', fecharModalComercial);
    const modalComercial = document.getElementById('modal-comercial');
    if (modalComercial) {
      modalComercial.addEventListener('click', (e) => {
        if (e.target === modalComercial) fecharModalComercial();
      });
    }
    document.querySelectorAll('#planos-comerciais .plano').forEach((el) => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#planos-comerciais .plano').forEach((x) => x.classList.remove('selected'));
        el.classList.add('selected');
        planoComercialSelecionado = el.getAttribute('data-plano') || ((el.querySelector('h3') && el.querySelector('h3').textContent) || 'Plano');
        atualizarBotaoComprovativo();
      });
    });
    const btnCopy = document.getElementById('btn-copiar-express');
    if (btnCopy) btnCopy.addEventListener('click', copiarExpress);

    const btnMot = document.getElementById('btn-contactar-motorista');
    if (btnMot) btnMot.addEventListener('click', abrirModalMotoristas);
    const closeMot = document.getElementById('btn-motoristas-close');
    if (closeMot) closeMot.addEventListener('click', fecharModalMotoristas);
    const modalMot = document.getElementById('modal-motoristas');
    if (modalMot) {
      modalMot.addEventListener('click', (e) => {
        if (e.target === modalMot) fecharModalMotoristas();
      });
    }
    const aboutClose = $('#btn-about-close');
    if (aboutClose) aboutClose.addEventListener('click', () => $('#modal-about').classList.add('hidden'));
    const modalAbout = $('#modal-about');
    if (modalAbout) {
      modalAbout.addEventListener('click', (e) => {
        if (e.target === modalAbout) modalAbout.classList.add('hidden');
      });
    }
  }

  async function init() {
    limparAlertasDemoLocais();
    aplicarTema(temaAtual());
    var themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', alternarTema);
      themeBtn.addEventListener('touchend', function (e) {
        e.preventDefault();
        alternarTema(e);
      }, { passive: false });
    }
    aplicarLinkRida();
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
