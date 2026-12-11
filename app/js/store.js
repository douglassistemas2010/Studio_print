/* Dados: adaptador local (navegador) e nuvem (Supabase), mesma interface.
   Tabelas: catalogo, clientes, pedidos, calculos. Configuração fica em empresa.config. */
(function () {
  const SP = window.SP = window.SP || {};
  const CFG_PADRAO = { custoFilamentoKg: 0, energiaH: 0, depreciacaoH: 0, trabalhoH: 0, preparoMesa: 0, markup: 100, horasDia: 16, impressoras: 1, whatsapp: '', instagram: '', orcPagamento: 'Pix ou dinheiro', orcValidade: 7, orcFrase: 'Cada peça é impressa sob medida, camada por camada, com cuidado em cada detalhe. ✨' };
  const TABELAS = ['catalogo', 'clientes', 'pedidos', 'calculos'];
  const COLUNAS = {
    catalogo: ['id', 'codigo', 'descricao', 'valor', 'peso_g', 'horas', 'mesa_qtd', 'mesa_peso_g', 'mesa_horas', 'extras', 'obs'],
    clientes: ['id', 'nome', 'telefone', 'email', 'obs'],
    pedidos: ['id', 'numero', 'cliente_id', 'cliente_nome', 'telefone', 'itens', 'subtotal', 'desconto', 'total', 'entrada', 'horas', 'mesas', 'prazo', 'status', 'posicao', 'obs', 'criado_em', 'iniciado_em', 'finalizado_em', 'entregue_em', 'cancelado_em'],
    calculos: ['id', 'dados', 'criado_em']
  };
  const K = { chave: 'sp2.chave', modo: 'sp2.modo', tema: 'sp2.tema', local: t => 'sp2.local.' + t };
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } };
  const gravar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const limpar = (t, row) => { const o = {}; COLUNAS[t].forEach(c => { if (row[c] !== undefined) o[c] = row[c]; }); return o; };

  /* ---------- Local ---------- */
  const Local = {
    tipo: 'local',
    async carregar() {
      const empresa = ler(K.local('empresa'), null) || { id: 'local', nome: 'Studio Print', config: {} };
      const out = { empresa }; TABELAS.forEach(t => out[t] = ler(K.local(t), [])); return out;
    },
    async salvar(t, row) {
      const lista = ler(K.local(t), []); const r = limpar(t, row);
      if (t === 'pedidos' && !r.numero) r.numero = lista.reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;
      if (!r.criado_em) r.criado_em = new Date().toISOString();
      const i = lista.findIndex(x => x.id === r.id); if (i >= 0) lista[i] = Object.assign({}, lista[i], r); else lista.push(r);
      gravar(K.local(t), lista); return i >= 0 ? lista[i] : r;
    },
    async salvarVarios(t, rows) { const lista = ler(K.local(t), []); rows.forEach(row => { const r = limpar(t, row); if (!r.criado_em) r.criado_em = new Date().toISOString(); const i = lista.findIndex(x => x.id === r.id); if (i >= 0) lista[i] = Object.assign(lista[i], r); else lista.push(r); }); gravar(K.local(t), lista); return rows; },
    async remover(t, id) { gravar(K.local(t), ler(K.local(t), []).filter(x => x.id !== id)); },
    async salvarEmpresa(patch) { const e = Object.assign({ id: 'local', nome: 'Studio Print', config: {} }, ler(K.local('empresa'), {}), patch); gravar(K.local('empresa'), e); return e; }
  };

  /* ---------- Nuvem (Supabase) ---------- */
  function Nuvem(url, chavePublica, chaveLoja) {
    const sb = window.supabase.createClient(url, chavePublica, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { 'x-sp-chave': chaveLoja } } });
    let empresaId = null;
    const erro = (e) => { if (e) { const err = new Error(e.message || 'Falha de comunicação com o servidor'); err.cod = e.code; throw err; } };
    const todos = async (t) => { let out = [], de = 0; for (;;) { const { data, error } = await sb.from('sp_' + t).select('*').range(de, de + 999); erro(error); out = out.concat(data); if (data.length < 1000) return out; de += 1000; } };
    return {
      tipo: 'nuvem',
      async carregar() {
        const { data, error } = await sb.from('sp_empresas').select('id,nome,config,plano').limit(1); erro(error);
        if (!data.length) { const e = new Error('Chave de acesso inválida'); e.cod = 'chave'; throw e; }
        empresaId = data[0].id; const out = { empresa: data[0] };
        const res = await Promise.all(TABELAS.map(todos)); TABELAS.forEach((t, i) => out[t] = res[i]); return out;
      },
      async salvar(t, row) { const r = Object.assign(limpar(t, row), { empresa_id: empresaId }); const { data, error } = await sb.from('sp_' + t).upsert(r).select().single(); erro(error); return data; },
      async salvarVarios(t, rows) { const out = []; for (let i = 0; i < rows.length; i += 200) { const lote = rows.slice(i, i + 200).map(r => Object.assign(limpar(t, r), { empresa_id: empresaId })); const { data, error } = await sb.from('sp_' + t).upsert(lote, { defaultToNull: false }).select(); erro(error); out.push(...data); } return out; },
      async remover(t, id) { const { error } = await sb.from('sp_' + t).delete().eq('id', id); erro(error); },
      async salvarEmpresa(patch) { const p = {}; if (patch.nome !== undefined) p.nome = patch.nome; if (patch.config !== undefined) p.config = patch.config; const { data, error } = await sb.from('sp_empresas').update(p).eq('id', empresaId).select('id,nome,config,plano').single(); erro(error); return data; }
    };
  }

  /* ---------- Estado em memória ---------- */
  const estado = { empresa: null, catalogo: [], clientes: [], pedidos: [], calculos: [], modo: 'local', status: 'ok', ouvintes: [] };
  let adaptador = Local;
  const avisar = () => estado.ouvintes.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const ordenar = () => {
    estado.catalogo.sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), 'pt-BR', { numeric: true }));
    estado.clientes.sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    estado.pedidos.sort((a, b) => (b.numero || 0) - (a.numero || 0));
  };

  const store = {
    estado, CFG_PADRAO,
    get cfg() { return Object.assign({}, CFG_PADRAO, (estado.empresa && estado.empresa.config) || {}); },
    on(f) { estado.ouvintes.push(f); },
    configurado() { const c = window.SP_CONFIG || {}; return !!(c.supabaseUrl && c.supabaseKey && window.supabase); },
    chave() { return localStorage.getItem(K.chave) || ''; },
    modoEscolhido() { return localStorage.getItem(K.modo); },
    tema() { return localStorage.getItem(K.tema) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'); },
    definirTema(t) { localStorage.setItem(K.tema, t); document.documentElement.dataset.tema = t; },
    async iniciar(modo, chave) {
      if (modo === 'nuvem') {
        const c = window.SP_CONFIG; adaptador = Nuvem(c.supabaseUrl, c.supabaseKey, chave);
      } else adaptador = Local;
      estado.modo = adaptador.tipo;
      const d = await adaptador.carregar();
      Object.assign(estado, d); ordenar(); estado.status = 'ok';
      localStorage.setItem(K.modo, adaptador.tipo); if (modo === 'nuvem') localStorage.setItem(K.chave, chave);
      avisar(); return d;
    },
    async recarregar() {
      try { estado.status = 'sinc'; const d = await adaptador.carregar(); Object.assign(estado, d); ordenar(); estado.status = 'ok'; }
      catch (e) { estado.status = 'erro'; console.warn(e); }
      avisar();
    },
    desconectar() { localStorage.removeItem(K.chave); localStorage.removeItem(K.modo); },
    async salvar(t, row) {
      if (!row.id) row.id = SP.ui.uid();
      try { const r = await adaptador.salvar(t, row); const lista = estado[t]; const i = lista.findIndex(x => x.id === r.id); if (i >= 0) lista[i] = Object.assign({}, lista[i], r); else lista.push(r); ordenar(); estado.status = 'ok'; avisar(); return r; }
      catch (e) { estado.status = 'erro'; avisar(); throw e; }
    },
    async salvarVarios(t, rows) { rows.forEach(r => { if (!r.id) r.id = SP.ui.uid(); }); await adaptador.salvarVarios(t, rows); await this.recarregar(); },
    async remover(t, id) { await adaptador.remover(t, id); estado[t] = estado[t].filter(x => x.id !== id); avisar(); },
    async salvarConfig(patch) { const cfg = Object.assign({}, this.cfg, patch); estado.empresa = await adaptador.salvarEmpresa({ config: cfg }); avisar(); },
    async salvarNomeEmpresa(nome) { estado.empresa = await adaptador.salvarEmpresa({ nome }); avisar(); },

    /* ---------- App antigo (calculadora HTML) ---------- */
    legado() {
      const p = ler('studioPrint3dParametrosFixes', null);
      const itens = ler('studioPrint3dItens', []);
      let refs = null;
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('studioPrint3dReferencias-')) { const v = ler(k, null); if (Array.isArray(v) && (!refs || v.length >= refs.length)) refs = v; } }
      return { parametros: p, itens: Array.isArray(itens) ? itens : [], referencias: refs };
    },
    converterReferencias(refs) {
      return (refs || []).filter(r => r && r.codigo && r.descricao).map(r => ({ codigo: String(r.codigo).trim(), descricao: String(r.descricao).trim(), valor: r.valor === null || r.valor === undefined || r.valor === '' ? null : Number(r.valor), peso_g: r.peso_g ? Number(r.peso_g) : null, horas: r.horas_impressao ? Number(r.horas_impressao) : (r.horas ? Number(r.horas) : null) }));
    },
    /* Mescla no catálogo: códigos existentes são preservados (não sobrescreve edições). */
    /* atualizar=true: códigos existentes recebem valor/peso/horas do arquivo (só campos preenchidos). */
    async importarCatalogo(lista, atualizar) {
      const porCodigo = new Map(estado.catalogo.map(c => [String(c.codigo).toLowerCase(), c]));
      const vistos = new Set(), novos = [], mudados = [];
      lista.forEach(r => { const k = String(r.codigo).toLowerCase(); if (vistos.has(k)) return; vistos.add(k);
        const ex = porCodigo.get(k);
        if (!ex) { novos.push(r); return; }
        if (!atualizar) return;
        const patch = {}; ['valor', 'peso_g', 'horas'].forEach(f => { if (r[f] !== null && r[f] !== undefined && Number(r[f]) !== Number(ex[f])) patch[f] = r[f]; });
        if (Object.keys(patch).length) mudados.push(Object.assign({}, ex, patch)); });
      const todos = novos.concat(mudados);
      if (todos.length) await this.salvarVarios('catalogo', todos);
      return { novos: novos.length, atualizados: mudados.length, ignorados: lista.length - novos.length - mudados.length };
    },
    async importarLegado(leg, atualizar) {
      const r = { parametros: false, catalogo: { novos: 0, ignorados: 0 }, calculos: 0 };
      if (leg.parametros && (atualizar || !this.cfg.custoFilamentoKg)) {
        const p = leg.parametros; await this.salvarConfig({ custoFilamentoKg: Number(p.custoFilamentoKg) || 0, energiaH: Number(p.energiaImpressora) || 0, depreciacaoH: Number(p.custoDepreciacaoH) || 0, markup: p.markup === undefined ? 100 : Number(p.markup) || 0 });
        r.parametros = true;
      }
      if (leg.referencias && leg.referencias.length) r.catalogo = await this.importarCatalogo(this.converterReferencias(leg.referencias), atualizar);
      const jaTem = new Set(estado.calculos.map(c => c.dados && String(c.dados.id)));
      const calcNovos = (leg.itens || []).filter(x => !jaTem.has(String(x.id)));
      if (calcNovos.length) {
        await this.salvarVarios('calculos', calcNovos.map(x => ({ dados: x, criado_em: new Date(Number(x.id) > 1e12 ? Number(x.id) : Date.now()).toISOString() })));
        r.calculos = calcNovos.length;
        const ultimo = calcNovos[calcNovos.length - 1]; if (ultimo && Number(ultimo.valor_hora_esforco) > 0 && !this.cfg.trabalhoH) await this.salvarConfig({ trabalhoH: Number(ultimo.valor_hora_esforco) });
      }
      return r;
    },
    backup() { return { app: 'studio-print-saas', versao: 1, exportado_em: new Date().toISOString(), empresa: { nome: estado.empresa.nome, config: estado.empresa.config }, catalogo: estado.catalogo, clientes: estado.clientes, pedidos: estado.pedidos, calculos: estado.calculos }; },
    async restaurar(b) {
      if (b && b.app === 'studio-print-saas') {
        if (b.empresa) await this.salvarConfig(b.empresa.config || {});
        for (const t of ['clientes', 'catalogo', 'pedidos', 'calculos']) if (Array.isArray(b[t]) && b[t].length) {
          const ids = new Set(estado[t].map(x => x.id));
          const lista = t === 'catalogo' ? b[t].filter(x => !estado.catalogo.some(c => c.codigo === x.codigo) || ids.has(x.id)) : b[t];
          if (lista.length) await this.salvarVarios(t, lista);
        }
        return 'saas';
      }
      if (b && (b.parametros || b.itens)) { await this.importarLegado({ parametros: b.parametros, itens: b.itens || [], referencias: b.referencias }); return 'legado'; }
      throw new Error('Arquivo não reconhecido');
    }
  };
  SP.store = store;
})();
