/* Shell: inicialização, conexão do aparelho, navegação, busca global. */
(function () {
  const SP = window.SP; const { icone, esc, normal, moeda } = SP.ui; const store = SP.store;
  SP.views = SP.views || {};
  const NAV = [
    { id: 'painel', rot: 'Painel', ic: 'painel' },
    { id: 'pedidos', rot: 'Pedidos', ic: 'pedidos', cont: () => store.estado.pedidos.filter(p => p.status === 'fila' || p.status === 'imprimindo').length },
    { id: 'calcular', rot: 'Calcular', ic: 'calc' },
    { id: 'catalogo', rot: 'Catálogo', ic: 'catalogo' },
    { id: 'clientes', rot: 'Clientes', ic: 'clientes' }
  ];
  const app = SP.app = { rota: 'painel', params: {} };

  function lerRota() {
    const h = location.hash.replace(/^#\/?/, ''); const [r, q] = h.split('?');
    app.rota = SP.views[r] ? r : 'painel'; app.params = Object.fromEntries(new URLSearchParams(q || ''));
  }
  app.ir = (rota, params) => { const q = params ? '?' + new URLSearchParams(params) : ''; if (location.hash === `#/${rota}${q}`) render(); else location.hash = `#/${rota}${q}`; };

  function shell() {
    const e = store.estado, nome = (e.empresa && e.empresa.nome) || 'Studio Print';
    document.body.innerHTML = `
    <div class="app">
      <aside class="side" aria-label="Menu principal">
        <div class="brand"><div class="brand-mark">${SP.ui.marca}</div><div><div class="brand-nome">${esc(nome)}</div><div class="brand-sub">Gestão de impressão 3D</div></div></div>
        <nav class="nav" id="nav"></nav>
        <div class="nav-titulo">Conta</div>
        <nav class="nav"><a href="#/config" data-rota="config">${icone('config')}Configurações</a></nav>
        <div class="side-rodape"><div class="sync" id="sync"></div></div>
      </aside>
      <div class="main">
        <header class="top">
          <div class="top-marca"><div class="brand-mark">${SP.ui.marca}</div><span>${esc(nome)}</span></div>
          <div class="top-busca">${icone('busca')}<input id="buscaGlobal" type="search" placeholder="Buscar pedido, cliente ou peça…" aria-label="Busca geral" autocomplete="off"><div class="sugestoes hidden" id="buscaRes"></div></div>
          <div class="top-acoes">
            <button class="icon-btn borda" id="btTema" aria-label="Alternar tema">${icone(store.tema() === 'escuro' ? 'sol' : 'lua')}</button>
            <a class="icon-btn borda" href="#/config" aria-label="Configurações" style="display:none" id="btCfgCel">${icone('config')}</a>
            <button class="btn pri" id="btNovoPedido">${icone('mais')}<span class="rot">Novo pedido</span></button>
          </div>
        </header>
        <main class="conteudo" id="conteudo" tabindex="-1"></main>
      </div>
      <nav class="tabbar" id="tabbar" aria-label="Navegação"></nav>
    </div>`;
    document.getElementById('btTema').onclick = () => { store.definirTema(store.tema() === 'escuro' ? 'claro' : 'escuro'); document.getElementById('btTema').innerHTML = icone(store.tema() === 'escuro' ? 'sol' : 'lua'); render(); };
    document.getElementById('btNovoPedido').onclick = () => SP.pedidos.editar();
    const mq = matchMedia('(max-width: 860px)'); const ajCel = () => { document.getElementById('btCfgCel').style.display = mq.matches ? '' : 'none'; }; ajCel(); mq.addEventListener('change', ajCel);
    buscaGlobal();
  }

  function navs() {
    const nav = document.getElementById('nav'); if (!nav) return;
    nav.innerHTML = NAV.map(n => { const c = n.cont ? n.cont() : 0; return `<a href="#/${n.id}" data-rota="${n.id}" class="${app.rota === n.id ? 'ativo' : ''}">${icone(n.ic)}${n.rot}${c ? `<span class="cont">${c}</span>` : ''}</a>`; }).join('');
    document.getElementById('tabbar').innerHTML = NAV.map(n => `<a href="#/${n.id}" class="${app.rota === n.id ? 'ativo' : ''}">${icone(n.ic)}${n.rot}</a>`).join('');
    document.querySelectorAll('.side a[data-rota="config"]').forEach(a => a.classList.toggle('ativo', app.rota === 'config'));
    const s = document.getElementById('sync'), e = store.estado;
    s.className = 'sync ' + (e.status === 'erro' ? 'erro' : e.modo === 'nuvem' ? 'ok' : '');
    s.innerHTML = `<span class="ponto"></span>${e.status === 'erro' ? 'Sem conexão — tentando de novo' : e.modo === 'nuvem' ? 'Sincronizado na nuvem' : 'Modo local (só este aparelho)'}`;
  }

  function render() {
    const el = document.getElementById('conteudo'); if (!el) return;
    navs();
    const v = SP.views[app.rota];
    const y = window.scrollY; const mesma = el.dataset.rota === app.rota;
    v.render(el, app.params); el.dataset.rota = app.rota;
    if (!mesma) window.scrollTo(0, 0); else window.scrollTo(0, y);
    document.title = `${v.titulo} · ${(store.estado.empresa && store.estado.empresa.nome) || 'Studio Print'}`;
  }
  app.render = render;

  function buscaGlobal() {
    const inp = document.getElementById('buscaGlobal'), box = document.getElementById('buscaRes');
    const fechar = () => box.classList.add('hidden');
    inp.addEventListener('input', () => {
      const q = normal(inp.value.trim()); if (q.length < 2) return fechar();
      const e = store.estado, res = [];
      e.pedidos.filter(p => normal(`#${p.numero} ${p.numero} ${p.cliente_nome} ${(p.itens || []).map(i => i.descricao).join(' ')}`).includes(q)).slice(0, 5).forEach(p => res.push({ t: 'p', id: p.id, a: `#${p.numero}`, b: `${p.cliente_nome} · ${moeda(p.total)}`, ic: 'pedidos' }));
      e.clientes.filter(c => normal(`${c.nome} ${c.telefone}`).includes(q)).slice(0, 4).forEach(c => res.push({ t: 'c', id: c.id, a: '', b: c.nome, ic: 'clientes' }));
      e.catalogo.filter(c => normal(`${c.codigo} ${c.descricao}`).includes(q)).slice(0, 5).forEach(c => res.push({ t: 'k', id: c.id, a: c.codigo, b: c.descricao, ic: 'catalogo' }));
      box.innerHTML = res.length ? res.map(r => `<button data-t="${r.t}" data-id="${r.id}">${icone(r.ic)}<span class="codigo">${esc(r.a)}</span><span>${esc(r.b)}</span></button>`).join('') : '<div class="vazio" style="padding:14px">Nada encontrado</div>';
      box.classList.remove('hidden');
    });
    box.addEventListener('mousedown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); inp.value = ''; fechar();
      if (b.dataset.t === 'p') SP.pedidos.editar(store.estado.pedidos.find(p => p.id === b.dataset.id));
      if (b.dataset.t === 'c') SP.clientes.abrir(store.estado.clientes.find(c => c.id === b.dataset.id));
      if (b.dataset.t === 'k') SP.catalogo.editar(store.estado.catalogo.find(c => c.id === b.dataset.id)); });
    inp.addEventListener('blur', () => setTimeout(fechar, 120));
    inp.addEventListener('keydown', e => { if (e.key === 'Escape') { inp.value = ''; fechar(); } if (e.key === 'Enter') { const b = box.querySelector('button'); if (b) b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); } });
  }

  /* ---------- Tela de conexão do aparelho ---------- */
  function telaConectar(msg) {
    document.body.innerHTML = `
    <div class="boas">
      <section class="boas-arte">
        <div class="brand" style="padding:0"><div class="brand-mark">${SP.ui.marca}</div><div><div class="brand-nome">Studio Print</div><div class="brand-sub" style="color:rgba(255,255,255,.6)">Gestão de impressão 3D</div></div></div>
        <div><h1>Preço certo, fila organizada, cliente avisado.</h1><p>Precificação por lote, pedidos com previsão de entrega e tudo sincronizado entre o celular e o computador.</p></div>
        <small style="color:rgba(255,255,255,.45);position:relative">Studio Print · ${new Date().getFullYear()}</small>
      </section>
      <section class="boas-form"><div>
        <h2 style="margin:0 0 6px;letter-spacing:-.02em">Conectar este aparelho</h2>
        <p class="muted" style="margin:0 0 20px">Use o link de acesso da sua loja ou cole a chave abaixo. É feito uma vez só por aparelho.</p>
        ${msg ? `<div class="aviso t-red" style="margin-bottom:14px">${icone('alerta')}<span>${esc(msg)}</span></div>` : ''}
        <form id="fConectar" class="campos">
          ${SP.ui.campo({ id: 'chaveLoja', rotulo: 'Chave de acesso da loja', modo: 'text', ph: 'cole aqui a chave', attrs: 'required autocapitalize="off" spellcheck="false"' })}
          <button class="btn pri" style="height:42px">${icone('chave')}Conectar</button>
        </form>
        <div style="display:flex;align-items:center;gap:12px;margin:22px 0;color:var(--faint);font-size:12px"><span style="flex:1;height:1px;background:var(--border)"></span>ou<span style="flex:1;height:1px;background:var(--border)"></span></div>
        <button class="btn" style="width:100%;height:42px" id="btLocal">${icone('impressora')}Usar só neste aparelho (sem sincronizar)</button>
      </div></section>
    </div>`;
    document.getElementById('fConectar').onsubmit = async ev => { ev.preventDefault(); const k = document.getElementById('chaveLoja').value.trim(); if (k) iniciar('nuvem', k); };
    document.getElementById('btLocal').onclick = () => iniciar('local');
  }

  function telaCarregando() { document.body.innerHTML = `<div style="min-height:100vh;display:grid;place-items:center"><div style="display:grid;justify-items:center;gap:14px;color:var(--muted)"><div class="brand-mark" style="width:48px;height:48px;border-radius:14px">${SP.ui.marca}</div>Carregando…</div></div>`; }

  async function iniciar(modo, chave) {
    telaCarregando();
    try { await store.iniciar(modo, chave); }
    catch (e) {
      if (e.cod === 'chave') { store.desconectar(); return telaConectar('Essa chave não foi reconhecida. Confira o link de acesso.'); }
      return telaConectar('Não foi possível falar com o servidor agora. Verifique a internet e tente de novo.');
    }
    shell(); lerRota(); render();
    await primeiraCarga();
    if (store.estado.modo === 'nuvem') {
      setInterval(() => { if (!document.hidden) store.recarregar(); }, 30000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) store.recarregar(); });
    }
  }

  /* Catálogo vazio: traz dados do app antigo deste navegador ou o catálogo inicial. */
  /* Cada aparelho traz uma vez o que tiver do app antigo (soma, nunca apaga nem sobrescreve).
     Catálogo ainda vazio depois disso → catálogo inicial da planilha. */
  async function primeiraCarga() {
    const e = store.estado, leg = store.legado();
    const flag = 'sp2.legado.' + (e.empresa && e.empresa.id);
    try {
      if ((leg.referencias || leg.parametros || leg.itens.length) && !localStorage.getItem(flag)) {
        const r = await store.importarLegado(leg, false);
        localStorage.setItem(flag, new Date().toISOString());
        if (r.catalogo.novos || r.parametros || r.calculos) SP.ui.toast(`Trazido do app antigo: ${r.catalogo.novos} peças${r.parametros ? ', base de custos' : ''}${r.calculos ? `, ${r.calculos} cálculos` : ''}.`);
      }
      if (!store.estado.catalogo.length) { const r = await store.importarCatalogo(SP.seedCatalogo); SP.ui.toast(`Catálogo inicial carregado: ${r.novos} peças.`); }
    } catch (err) { console.warn(err); SP.ui.toast('Não foi possível trazer os dados antigos: ' + err.message, 'erro'); }
  }

  store.on(() => { if (document.getElementById('conteudo')) render(); });
  window.addEventListener('hashchange', () => { lerRota(); render(); });

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.dataset.tema = store.tema();
    const m = location.hash.match(/chave=([^&]+)/);
    if (m) { localStorage.setItem('sp2.chave', decodeURIComponent(m[1])); localStorage.setItem('sp2.modo', 'nuvem'); history.replaceState(null, '', location.pathname + '#/painel'); }
    if (!store.chave() && window.SP_CONFIG && SP_CONFIG.lojaChave) { localStorage.setItem('sp2.chave', SP_CONFIG.lojaChave); localStorage.setItem('sp2.modo', 'nuvem'); }
    const modo = store.modoEscolhido();
    if (modo === 'nuvem' && store.chave()) return store.configurado() ? iniciar('nuvem', store.chave()) : telaConectar('Sem internet para carregar a sincronização. Verifique a conexão e recarregue a página.');
    if (modo === 'local') return iniciar('local');
    if (store.configurado()) return telaConectar();
    return iniciar('local');
  });
})();
