/* Calculadora (preço por lote) e catálogo de peças. */
(function () {
  const SP = window.SP; const U = SP.ui, M = SP.motor, store = SP.store;
  const { icone, esc, moeda, horas, gramas } = U;
  const CORES = { filamento: '#0f9f5f', energia: '#f5a524', depreciacao: '#7a5af8', trabalho: '#2e6ff2', preparo: '#ef6c4d', extras: '#98a2b3' };
  const NOMES = { filamento: 'Filamento', energia: 'Energia', depreciacao: 'Desgaste', trabalho: 'Trabalho', preparo: 'Preparo da mesa', extras: 'Extras' };

  /* ================= CALCULADORA ================= */
  // Simulação simples (peça, peso, tempo, qtd) + ajustes recolhidos; orçamento no WhatsApp e pedido direto na mesma tela.
  const calc = { catalogo_id: null, codigo: '', descricao: '', base: { peso_g: null, horas: null, mesa_qtd: null, mesa_peso_g: null, mesa_horas: null, extras: null }, qtd: 1, trabalhoH: '', markup: '', avancado: null, cliente_id: null, cliente_nome: '', telefone: '', feito: null };
  SP.calc = calc;
  let atual = null; // último cálculo exibido { r, tab }
  const temAjuste = () => { const b = calc.base; return !!(Number(b.mesa_qtd) || Number(b.mesa_peso_g) || Number(b.mesa_horas) || Number(b.extras) || calc.trabalhoH !== '' || calc.markup !== ''); };
  SP.views.calcular = {
    titulo: 'Calcular preço',
    render(el, params) {
      if (params.item) { const c = store.estado.catalogo.find(x => x.id === params.item); if (c) carregarItem(c); SP.app.params = {}; history.replaceState(null, '', '#/calcular'); }
      const cfg = store.cfg, b = calc.base;
      const aberto = calc.avancado === null ? temAjuste() : calc.avancado;
      el.innerHTML = `
        <div class="cab"><div><h1>Calcular preço</h1><p>Simule o preço, mande o orçamento no WhatsApp e registre o pedido, tudo aqui.</p></div>
          <div class="cab-acoes"><button class="btn" id="kLimpar">${icone('voltar')}<span class="rot">Limpar</span></button></div></div>
        <div class="grade g-calc">
          <div class="card"><div class="card-corpo campos">
            <div class="campo"><label for="kPeca">Peça</label><div class="entrada"><span class="pre">${icone('busca')}</span><input id="kPeca" style="padding-left:36px" value="${esc(calc.descricao)}" placeholder="Buscar no catálogo ou digitar o nome" autocomplete="off"><div class="sugestoes hidden" id="kSug"></div></div>${calc.codigo ? `<span class="dica">Do catálogo: <span class="codigo">${esc(calc.codigo)}</span></span>` : ''}</div>
            <div class="c3 k-simples">${U.campo({ id: 'kG', rotulo: 'Peso (1 un)', suf: 'g', valor: U.fmtCampoNum(b.peso_g), ph: '125,5', attrs: 'data-b="peso_g"' })}${U.campo({ id: 'kH', rotulo: 'Tempo (1 un)', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(b.horas), ph: '1:30', attrs: 'data-b="horas"' })}${U.campo({ id: 'kQ', rotulo: 'Quantidade', suf: 'un', modo: 'numeric', valor: calc.qtd, attrs: 'data-k="qtd"' })}</div>
            <p class="faint" style="margin:-4px 0 0;font-size:12.5px">Peso e tempo vêm do fatiador. Tempo: 1:30 ou 1,5 = uma hora e meia.</p>
            <button type="button" class="btn fantasma k-ajustes" id="kAjustes" aria-expanded="${aberto}">${icone('camadas')}<span>Ajustes: mesa cheia, markup, extras</span>${temAjuste() ? '<span class="badge sem t-green" style="height:20px">em uso</span>' : ''}<span class="k-seta">${aberto ? '▴' : '▾'}</span></button>
            <div id="kAv" class="campos ${aberto ? '' : 'hidden'}">
              <div class="bloco">
                <div class="bloco-tit">${icone('camadas')}Mesa cheia <span class="badge sem t-green" style="height:20px;margin-left:4px">deixa o lote mais barato</span></div>
                <p>Monte a mesa cheia no Bambu Studio e copie quantas peças couberam, o peso e o tempo totais.</p>
                <div class="c3">${U.campo({ id: 'kN', rotulo: 'Peças na mesa', suf: 'un', modo: 'numeric', valor: b.mesa_qtd || '', ph: '20', attrs: 'data-b="mesa_qtd"' })}${U.campo({ id: 'kMG', rotulo: 'Peso total', suf: 'g', valor: U.fmtCampoNum(b.mesa_peso_g), ph: '180', attrs: 'data-b="mesa_peso_g"' })}${U.campo({ id: 'kMH', rotulo: 'Tempo total', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(b.mesa_horas), ph: '6:00', attrs: 'data-b="mesa_horas"' })}</div>
              </div>
              <div class="c3">
                ${U.campo({ id: 'kT', rotulo: 'Trabalho/hora', pre: 'R$', valor: calc.trabalhoH === '' ? '' : U.fmtCampoNum(calc.trabalhoH), ph: 'padrão ' + (U.fmtCampoNum(cfg.trabalhoH) || '0'), attrs: 'data-k="trabalhoH"' })}
                ${U.campo({ id: 'kM', rotulo: 'Markup', suf: '%', valor: calc.markup === '' ? '' : U.fmtCampoNum(calc.markup), ph: 'padrão ' + U.fmtCampoNum(cfg.markup), attrs: 'data-k="markup"' })}
                ${U.campo({ id: 'kE', rotulo: 'Extras/un', pre: 'R$', valor: U.fmtCampoNum(b.extras), ph: '0,00', attrs: 'data-b="extras"' })}
              </div>
              <p class="faint" style="margin:0;font-size:12.5px">Extras = argola, ímã, embalagem… (também recebem markup). Base: filamento ${moeda(cfg.custoFilamentoKg)}/kg · energia ${moeda(cfg.energiaH)}/h · desgaste ${moeda(cfg.depreciacaoH)}/h · preparo ${moeda(cfg.preparoMesa)}/mesa. <a href="#/config">Alterar</a></p>
            </div>
          </div></div>
          <div class="grade">
            <div id="kRes"></div>
            <div class="card hidden" id="kCli"><div class="card-cab"><div><h3>Enviar para o cliente</h3><div class="sub">Orçamento no WhatsApp ou pedido direto na fila</div></div></div>
              <div class="card-corpo campos">
                <div class="c2">
                  <div class="campo"><label for="kCliente">Cliente</label><div class="entrada"><input id="kCliente" value="${esc(calc.cliente_nome)}" placeholder="Nome do cliente" autocomplete="off"><div class="sugestoes hidden" id="kCliSug"></div></div></div>
                  ${U.campo({ id: 'kTel', rotulo: 'WhatsApp', valor: U.telefone(calc.telefone), modo: 'tel', ph: '(44) 99999-9999' })}
                </div>
                <div id="kFeito"></div>
                <div class="k-botoes">
                  <button class="btn zap" id="kZap">${icone('zap')}Enviar orçamento</button>
                  <button class="btn" id="kRegistrar">${icone('pedidos')}Registrar pedido</button>
                </div>
                <div class="k-links">
                  <a href="#" id="kDetalhar">${icone('calendario')}Pedido com prazo ou entrada</a>
                  <a href="#" id="kCopiar">${icone('copiar')}Copiar orçamento</a>
                  <a href="#" id="kSalvar">${icone('catalogo')}${calc.catalogo_id ? 'Atualizar no catálogo' : 'Salvar no catálogo'}</a>
                </div>
              </div></div>
            <div id="kDet"></div>
          </div>
        </div>`;
      ligar(el); ligarCliente(el); resultado(el);
    }
  };
  function carregarItem(c) {
    Object.assign(calc, { catalogo_id: c.id, codigo: c.codigo, descricao: c.descricao, base: { peso_g: c.peso_g, horas: c.horas, mesa_qtd: c.mesa_qtd, mesa_peso_g: c.mesa_peso_g, mesa_horas: c.mesa_horas, extras: c.extras }, avancado: null, feito: null });
  }
  function ligar(el) {
    const $ = s => el.querySelector(s);
    const mudou = () => { calc.feito = null; resultado(el); };
    el.querySelectorAll('[data-b]').forEach(inp => inp.addEventListener('input', () => { const k = inp.dataset.b; const v = k.endsWith('horas') ? U.lerHoras(inp.value) : U.lerNum(inp.value); const ok = v === null || (v >= 0 && v < 1e7); inp.classList.toggle('invalido', !ok); if (ok) { calc.base[k] = v; mudou(); } }));
    el.querySelectorAll('[data-k]').forEach(inp => inp.addEventListener('input', () => { const k = inp.dataset.k; const v = U.lerNum(inp.value); if (k === 'qtd') { const n = Math.floor(v); inp.classList.toggle('invalido', !(n > 0)); calc.qtd = n > 0 ? Math.min(n, 100000) : 1; } else { const ok = v === null || v >= 0; inp.classList.toggle('invalido', !ok); if (ok) calc[k] = v === null ? '' : v; } mudou(); }));
    $('#kLimpar').onclick = () => { Object.assign(calc, { catalogo_id: null, codigo: '', descricao: '', base: {}, qtd: 1, trabalhoH: '', markup: '', avancado: null, cliente_id: null, cliente_nome: '', telefone: '', feito: null }); SP.app.render(); };
    $('#kAjustes').onclick = () => { const av = $('#kAv'); av.classList.toggle('hidden'); const ab = !av.classList.contains('hidden'); calc.avancado = ab; $('#kAjustes').setAttribute('aria-expanded', ab); $('#kAjustes .k-seta').textContent = ab ? '▴' : '▾'; };
    const iP = $('#kPeca'), sug = $('#kSug');
    iP.addEventListener('input', () => { calc.descricao = iP.value; if (calc.catalogo_id) { calc.catalogo_id = null; calc.codigo = ''; } const q = U.normal(iP.value.trim()); if (!q) return sug.classList.add('hidden'); const r = store.estado.catalogo.filter(c => U.normal(`${c.codigo} ${c.descricao}`).includes(q)).slice(0, 8); if (!r.length) return sug.classList.add('hidden'); sug.innerHTML = r.map(c => `<button type="button" data-cat="${c.id}"><span class="codigo">${esc(c.codigo)}</span><span style="flex:1">${esc(c.descricao)}</span>${c.peso_g ? `<span class="muted">${gramas(c.peso_g)}</span>` : ''}</button>`).join(''); sug.classList.remove('hidden'); });
    iP.addEventListener('blur', () => setTimeout(() => sug.classList.add('hidden'), 150));
    sug.addEventListener('mousedown', e => { const b = e.target.closest('[data-cat]'); if (!b) return; e.preventDefault(); carregarItem(store.estado.catalogo.find(c => c.id === b.dataset.cat)); SP.app.render(); });
  }
  const primeiro = n => String(n || '').trim().split(/\s+/)[0] || '';
  function itemAtual(r) {
    const it = calc.catalogo_id ? SP.pedidos.itemDoCatalogo(Object.assign({}, store.estado.catalogo.find(c => c.id === calc.catalogo_id), calc.base), calc.qtd) : SP.pedidos.itemAvulso({ descricao: calc.descricao.trim() || 'Peça personalizada', qtd: calc.qtd, base: Object.assign({}, calc.base) });
    if (Math.abs(it.sugerido - r.unitario) > 0.004) { it.manual = true; it.preco_unit = r.unitario; it.total = r.total; }
    return it;
  }
  function mensagemOrcamento(r, tab) {
    const nome = store.estado.empresa.nome, cli = primeiro(calc.cliente_nome);
    const linhas = [cli ? `Olá, ${cli}! Segue o orçamento da *${nome}*:` : `*Orçamento — ${nome}*`, '', `Peça: ${calc.descricao.trim() || 'Peça personalizada'}`, `Quantidade: ${r.q} un`, `Valor unitário: ${moeda(r.unitario)}`, `*Total: ${moeda(r.total)}*`];
    const outras = tab.filter(x => x.q !== r.q && x.economia >= 0.05).slice(0, 3);
    if (outras.length) { linhas.push('', 'Quanto mais peças, menor o preço:'); outras.forEach(x => linhas.push(`• ${x.q} un — ${moeda(x.unitario)} cada`)); }
    linhas.push('', 'Posso confirmar o pedido?');
    if (store.cfg.instagram) linhas.push('', `Instagram: ${store.cfg.instagram}`);
    return linhas.join('\n');
  }
  function ligarCliente(el) {
    const $ = s => el.querySelector(s);
    const iC = $('#kCliente'), sC = $('#kCliSug'), iT = $('#kTel');
    iC.addEventListener('input', () => { calc.cliente_nome = iC.value; calc.cliente_id = null; iC.classList.remove('invalido'); const q = U.normal(iC.value.trim()); if (!q) return sC.classList.add('hidden'); const r = store.estado.clientes.filter(c => U.normal(c.nome + ' ' + c.telefone).includes(q)).slice(0, 6); if (!r.length) return sC.classList.add('hidden'); sC.innerHTML = r.map(c => `<button type="button" data-cli="${c.id}">${icone('clientes')}<span style="flex:1">${esc(c.nome)}</span><span class="muted">${esc(U.telefone(c.telefone))}</span></button>`).join(''); sC.classList.remove('hidden'); });
    iC.addEventListener('blur', () => setTimeout(() => sC.classList.add('hidden'), 150));
    sC.addEventListener('mousedown', e => { const b = e.target.closest('[data-cli]'); if (!b) return; e.preventDefault(); const c = store.estado.clientes.find(x => x.id === b.dataset.cli); Object.assign(calc, { cliente_id: c.id, cliente_nome: c.nome, telefone: c.telefone || '' }); iC.value = c.nome; iT.value = U.telefone(c.telefone); sC.classList.add('hidden'); });
    iT.addEventListener('input', () => { calc.telefone = iT.value; });
    iT.addEventListener('blur', () => { iT.value = U.telefone(iT.value); });
    $('#kZap').onclick = () => { if (!atual) return; window.open(U.linkZap(calc.telefone, mensagemOrcamento(atual.r, atual.tab)), '_blank'); };
    $('#kCopiar').onclick = async e => { e.preventDefault(); if (!atual) return; U.toast(await U.copiar(mensagemOrcamento(atual.r, atual.tab)) ? 'Orçamento copiado — cole no WhatsApp' : 'Não foi possível copiar', 'ok'); };
    $('#kDetalhar').onclick = e => { e.preventDefault(); if (!atual) return; SP.pedidos.editar(null, { itens: [itemAtual(atual.r)], cliente: { id: calc.cliente_id, nome: calc.cliente_nome, telefone: calc.telefone } }); };
    $('#kSalvar').onclick = e => {
      e.preventDefault(); if (!atual) return;
      const cat = calc.catalogo_id ? store.estado.catalogo.find(c => c.id === calc.catalogo_id) : null;
      SP.catalogo.editar(Object.assign({}, cat || { codigo: '', descricao: calc.descricao, valor: atual.r.unitario }, calc.base, cat ? {} : { id: undefined }), { aoSalvar: c => { carregarItem(c); SP.app.render(); } });
    };
    $('#kRegistrar').onclick = async () => {
      if (!atual) return;
      if (!calc.cliente_nome.trim()) { iC.classList.add('invalido'); iC.focus(); return U.toast('Informe o cliente para registrar o pedido', 'erro'); }
      const bt = $('#kRegistrar'); bt.disabled = true;
      try {
        const p = await SP.pedidos.registrar({ cliente_id: calc.cliente_id, cliente_nome: calc.cliente_nome, telefone: calc.telefone, itens: [itemAtual(atual.r)] });
        calc.cliente_id = p.cliente_id; calc.feito = p.id;
        U.toast(`Pedido #${p.numero} registrado na fila`);
        mostrarFeito(el);
      } catch (err) { U.toast('Não registrou: ' + err.message, 'erro'); }
      finally { const b2 = el.querySelector('#kRegistrar'); if (b2) b2.disabled = false; }
    };
  }
  function mostrarFeito(el) {
    const box = el.querySelector('#kFeito'); if (!box) return;
    const p = calc.feito && store.estado.pedidos.find(x => x.id === calc.feito);
    if (!p) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="aviso t-green k-feito">${icone('check')}<span style="flex:1"><b>Pedido #${p.numero} na fila</b> · ${moeda(p.total)} · ${esc(p.cliente_nome)}</span><span class="k-feito-acoes"><button class="btn peq zap" id="kConfirmar">${icone('zap')}Enviar confirmação</button><button class="btn peq" id="kVerPedido">Ver pedido</button></span></div>`;
    box.querySelector('#kConfirmar').onclick = () => window.open(U.linkZap(p.telefone, SP.pedidos.mensagemConfirmacao(p)), '_blank');
    box.querySelector('#kVerPedido').onclick = () => SP.pedidos.editar(store.estado.pedidos.find(x => x.id === p.id));
  }
  const opc = () => ({ trabalhoH: calc.trabalhoH, markup: calc.markup });
  const temMedidas = b => (Number(b.peso_g) > 0 && Number(b.horas) > 0) || (Number(b.mesa_qtd) >= 2 && Number(b.mesa_peso_g) > 0 && Number(b.mesa_horas) > 0);
  function resultado(el) {
    const box = el.querySelector('#kRes'), det = el.querySelector('#kDet'), cli = el.querySelector('#kCli'), b = calc.base, cfg = store.cfg;
    if (!temMedidas(b)) {
      atual = null; cli.classList.add('hidden'); det.innerHTML = '';
      box.innerHTML = `<div class="card">${SP.vazio('calc', 'Informe peso e tempo', 'Preencha o peso e o tempo de 1 unidade para ver o preço e mandar o orçamento ao cliente.')}</div>`;
      return;
    }
    const r = M.calcular(b, calc.qtd, cfg, opc());
    const tab = M.tabela(b, cfg, opc(), calc.qtd);
    atual = { r, tab };
    const maxP = Math.max(...Object.values(r.parcelas), 0.01);
    const lote = Number(b.mesa_qtd) >= 2 && Number(b.mesa_peso_g) > 0 && Number(b.mesa_horas) > 0;
    box.innerHTML = `
      <div class="grade">
        <div class="preco-hero"><small>Preço por unidade${r.q > 1 ? ` · ${r.q} unidades` : ''}</small><div class="grande">${moeda(r.unitario)}</div>
          <div class="linha"><span>Total <b>${moeda(r.total)}</b></span><span>Custo <b>${moeda(r.custo)}</b></span><span>Lucro <b>${moeda(r.lucro)}</b></span><span>Markup <b>${U.numero(r.markup, r.markup % 1 ? 1 : 0)}%</b></span></div>
          <div class="linha" style="margin-top:8px;opacity:.8"><span>${horas(r.horas)} de impressão</span><span>${gramas(r.gramas)}</span>${lote ? `<span>${r.mesas} mesa${r.mesas > 1 ? 's' : ''}</span>` : ''}</div>
        </div>
        ${cfg.custoFilamentoKg ? '' : `<div class="aviso t-amber">${icone('alerta')}<span>Filamento sem custo na base. <a href="#/config">Configure a base de custos</a> para o preço ficar certo.</span></div>`}
      </div>`;
    cli.classList.remove('hidden');
    mostrarFeito(el);
    det.innerHTML = `
      <div class="grade">
        <div class="card"><div class="card-cab"><div><h3>Preço por quantidade</h3><div class="sub">${lote ? 'Mesas cheias usam o consumo real da mesa' : 'Abra “Ajustes” e informe a mesa cheia para liberar o desconto de lote'}</div></div></div>
          <div class="tabela-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Qtd</th><th class="dir">Por unidade</th><th class="dir">Total</th><th class="dir">Economia</th></tr></thead><tbody>
          ${tab.map(x => `<tr class="${x.q === r.q ? 'destaque' : ''}"><td class="num"><b>${x.q}</b>${lote && x.q % b.mesa_qtd === 0 ? ` <span class="faint" style="font-size:12px">${x.q / b.mesa_qtd} mesa${x.q / b.mesa_qtd > 1 ? 's' : ''}</span>` : ''}</td><td class="dir num">${moeda(x.unitario)}</td><td class="dir num">${moeda(x.total)}</td><td class="dir num">${x.economia >= 0.005 ? `<span class="economia">−${Math.round(x.economia * 100)}%</span>` : '<span class="faint">—</span>'}</td></tr>`).join('')}
          </tbody></table></div></div>
        <div class="card"><div class="card-cab"><div><h3>Composição do custo</h3><div class="sub">${r.q} unidade${r.q > 1 ? 's' : ''} · custo ${moeda(r.custoUnit)}/un</div></div></div><div class="card-corpo composicao">
          ${Object.entries(r.parcelas).filter(([k, v]) => v > 0 || ['filamento', 'energia', 'trabalho'].includes(k)).map(([k, v]) => `<div class="comp-linha"><span class="muted">${NOMES[k]}</span><span class="trilho"><i style="width:${Math.round(v / maxP * 100)}%;background:${CORES[k]}"></i></span><span class="num" style="text-align:right">${moeda(v)}</span></div>`).join('')}
        </div></div>
      </div>`;
  }

  /* ================= CATÁLOGO ================= */
  let buscaCat = '', pagina = 1; const POR = 20;
  SP.views.catalogo = {
    titulo: 'Catálogo',
    render(el) {
      const e = store.estado, cfg = store.cfg, q = U.normal(buscaCat);
      const lista = e.catalogo.filter(c => !q || U.normal(`${c.codigo} ${c.descricao}`).includes(q));
      const paginas = Math.max(1, Math.ceil(lista.length / POR)); pagina = Math.min(pagina, paginas);
      const vis = lista.slice((pagina - 1) * POR, pagina * POR);
      const comMed = e.catalogo.filter(temMedidas).length;
      el.innerHTML = `
        <div class="cab"><div><h1>Catálogo</h1><p>${e.catalogo.length} peças · ${comMed} com medidas do fatiador.</p></div>
          <div class="cab-acoes"><label class="btn" for="catImp">${icone('upload')}<span class="rot">Importar CSV</span></label><input id="catImp" type="file" accept=".csv,text/csv" class="sr"><button class="btn esconde-cel" id="catExp">${icone('download')}Exportar</button><button class="btn pri" id="catNovo">${icone('mais')}<span class="rot">Nova peça</span></button></div></div>
        <div class="card">
          <div style="padding:14px 16px;border-bottom:1px solid var(--border)"><div class="entrada" style="max-width:340px"><span class="pre">${icone('busca')}</span><input id="catBusca" type="search" placeholder="Buscar código ou peça" value="${esc(buscaCat)}" style="padding-left:36px"></div></div>
          ${vis.length ? `<div class="tabela-wrap"><table class="t t-cel"><thead><tr><th>Peça</th><th class="dir">Preço de lista</th><th data-cel="esconde">1 unidade</th><th data-cel="esconde">Mesa cheia</th><th class="dir" data-cel="esconde">Calculado</th><th></th></tr></thead><tbody>
            ${vis.map(c => { const tm = temMedidas(c); const pc = tm ? M.calcular(c, 1, cfg).unitario : null; const lote = Number(c.mesa_qtd) >= 2 && c.mesa_peso_g && c.mesa_horas;
              return `<tr class="clic" data-cat="${c.id}"><td><span class="codigo">${esc(c.codigo)}</span><div><b>${esc(c.descricao)}</b></div></td><td class="dir num">${c.valor === null || c.valor === undefined ? '<span class="faint">—</span>' : moeda(c.valor)}</td><td data-cel="esconde" class="muted">${c.peso_g || c.horas ? `${c.peso_g ? gramas(c.peso_g) : '—'} · ${c.horas ? horas(c.horas) : '—'}` : '<span class="faint">sem medidas</span>'}</td><td data-cel="esconde" class="muted">${lote ? `${c.mesa_qtd} un · ${horas(c.mesa_horas)}` : '<span class="faint">—</span>'}</td><td class="dir num" data-cel="esconde">${pc !== null ? moeda(pc) : '<span class="faint">—</span>'}${lote ? `<div class="economia" style="font-size:12px">${moeda(M.calcular(c, c.mesa_qtd, cfg).unitario)} na mesa</div>` : ''}</td><td class="acoes"><button class="icon-btn" data-calc="${c.id}" aria-label="Calcular" title="Calcular">${icone('calc')}</button><button class="icon-btn" data-ped="${c.id}" aria-label="Novo pedido com esta peça" title="Novo pedido">${icone('pedidos')}</button></td></tr>`; }).join('')}
          </tbody></table></div>
          <div class="paginacao"><span>${(pagina - 1) * POR + 1}–${Math.min(pagina * POR, lista.length)} de ${lista.length}</span><div style="display:flex;gap:6px"><button class="btn peq" id="pgAnt" ${pagina <= 1 ? 'disabled' : ''}>Anterior</button><button class="btn peq" id="pgProx" ${pagina >= paginas ? 'disabled' : ''}>Próxima</button></div></div>`
          : SP.vazio('catalogo', buscaCat ? 'Nada encontrado' : 'Catálogo vazio', buscaCat ? 'Tente outro termo.' : 'Cadastre peças ou importe uma planilha CSV.', buscaCat ? '' : `<button class="btn" id="catSeed">${icone('download')}Carregar catálogo inicial (${SP.seedCatalogo.length} peças)</button>`)}
        </div>`;
      const $ = s => el.querySelector(s);
      $('#catNovo').onclick = () => SP.catalogo.editar();
      if ($('#catExp')) $('#catExp').onclick = exportar;
      $('#catImp').onchange = ev => importar(ev.target);
      if ($('#catSeed')) $('#catSeed').onclick = async () => { const r = await store.importarCatalogo(SP.seedCatalogo); U.toast(`${r.novos} peças carregadas`); };
      const bi = $('#catBusca'); bi.oninput = () => { buscaCat = bi.value; pagina = 1; const pos = bi.selectionStart; this.render(el); const n = el.querySelector('#catBusca'); n.focus(); n.setSelectionRange(pos, pos); };
      if ($('#pgAnt')) { $('#pgAnt').onclick = () => { pagina--; this.render(el); }; $('#pgProx').onclick = () => { pagina++; this.render(el); }; }
      el.querySelectorAll('tr[data-cat]').forEach(r => r.onclick = ev => { if (ev.target.closest('button')) return; SP.catalogo.editar(store.estado.catalogo.find(c => c.id === r.dataset.cat)); });
      el.querySelectorAll('[data-calc]').forEach(b => b.onclick = () => SP.app.ir('calcular', { item: b.dataset.calc }));
      el.querySelectorAll('button[data-ped]').forEach(b => b.onclick = () => SP.pedidos.editar(null, { itens: [SP.pedidos.itemDoCatalogo(store.estado.catalogo.find(c => c.id === b.dataset.ped), 1)] }));
    }
  };
  function exportar() {
    const cab = ['codigo', 'descricao', 'valor', 'peso_g', 'horas', 'mesa_qtd', 'mesa_peso_g', 'mesa_horas', 'extras'];
    const f = v => v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : `"${String(v).replace(/"/g, '""')}"`;
    U.baixar(`catalogo-${U.hojeISO()}.csv`, '﻿' + [cab.join(';')].concat(store.estado.catalogo.map(c => cab.map(k => f(c[k])).join(';'))).join('\r\n'), 'text/csv;charset=utf-8');
  }
  async function importar(input) {
    const arq = input.files[0]; input.value = ''; if (!arq) return;
    const txt = (await arq.text()).replace(/^﻿/, '');
    const sep = (txt.split('\n')[0].match(/;/g) || []).length >= (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const linhas = txt.split(/\r?\n/).filter(l => l.trim()).map(l => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); });
    if (!linhas.length) return U.toast('Arquivo vazio', 'erro');
    const cab = linhas[0].map(h => U.normal(h).replace(/[^a-z_]/g, ''));
    const idx = (...n) => cab.findIndex(h => n.some(x => h === x || h.startsWith(x)));
    const temCab = idx('codigo', 'referencia') >= 0;
    const ic = temCab ? idx('codigo', 'referencia') : 0, id = temCab ? idx('descricao', 'peca', 'nome') : 1, iv = temCab ? idx('valor', 'preco') : 2, ig = temCab ? idx('peso') : 3, ih = temCab ? idx('horas', 'tempo') : 4;
    const im = idx('mesa_qtd'), img = idx('mesa_peso'), imh = idx('mesa_horas'), ie = idx('extras');
    const n = (r, i) => i < 0 || r[i] === undefined || r[i] === '' ? null : U.lerNum(r[i]);
    const itens = []; let inval = 0;
    linhas.slice(temCab ? 1 : 0).forEach(r => { const codigo = r[ic], descricao = r[id]; if (!codigo || !descricao) { inval++; return; } const it = { codigo, descricao, valor: n(r, iv), peso_g: n(r, ig), horas: ih >= 0 && r[ih] ? U.lerHoras(r[ih]) : null, mesa_qtd: n(r, im), mesa_peso_g: n(r, img), mesa_horas: imh >= 0 && r[imh] ? U.lerHoras(r[imh]) : null, extras: n(r, ie) }; if (Object.values(it).some(v => typeof v === 'number' && (isNaN(v) || v < 0))) { inval++; return; } itens.push(it); });
    try { const r = await store.importarCatalogo(itens); U.toast(`${r.novos} peças importadas${r.ignorados ? ` · ${r.ignorados} códigos já existiam` : ''}${inval ? ` · ${inval} linhas inválidas` : ''}`); }
    catch (e) { U.toast('Falha ao importar: ' + e.message, 'erro'); }
  }

  SP.catalogo = {
    editar(c, opcoes) {
      opcoes = opcoes || {}; const novo = !c || !c.id; c = c || {};
      const corpo = `<div class="campos">
        <div class="c2">${U.campo({ id: 'cCod', rotulo: 'Código', valor: c.codigo || '', modo: 'text', ph: '4201-173', attrs: 'required' })}${U.campo({ id: 'cVal', rotulo: 'Preço de lista', pre: 'R$', valor: U.fmtCampoNum(c.valor), ph: '0,00', dica: 'Valor de referência (balcão).' })}</div>
        ${U.campo({ id: 'cDesc', rotulo: 'Descrição', valor: c.descricao || '', modo: 'text', attrs: 'required' })}
        <div class="bloco"><div class="bloco-tit">${icone('impressora')}1 unidade</div><p>Peso e tempo do fatiador para uma peça.</p>
          <div class="c2">${U.campo({ id: 'cG', rotulo: 'Peso', suf: 'g', valor: U.fmtCampoNum(c.peso_g) })}${U.campo({ id: 'cH', rotulo: 'Tempo', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(c.horas), ph: '1:30' })}</div></div>
        <div class="bloco"><div class="bloco-tit">${icone('camadas')}Mesa cheia</div><p>Quantas couberam na mesa, com peso e tempo totais.</p>
          <div class="c3">${U.campo({ id: 'cN', rotulo: 'Peças', suf: 'un', modo: 'numeric', valor: c.mesa_qtd || '' })}${U.campo({ id: 'cMG', rotulo: 'Peso total', suf: 'g', valor: U.fmtCampoNum(c.mesa_peso_g) })}${U.campo({ id: 'cMH', rotulo: 'Tempo total', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(c.mesa_horas), ph: '6:00' })}</div></div>
        ${U.campo({ id: 'cExt', rotulo: 'Extras por unidade', pre: 'R$', valor: U.fmtCampoNum(c.extras), ph: '0,00' })}
        <div id="cPrev"></div>
      </div>`;
      const rodape = `${novo ? '' : `<button class="btn fantasma perigo esq" id="cExc">${icone('lixo')}Excluir</button><button class="btn" id="cCalc">${icone('calc')}Calcular</button>`}<button class="btn pri" id="cSalvar">${icone('check')}Salvar</button>`;
      const d = U.drawer({ titulo: novo ? 'Nova peça' : c.descricao, sub: novo ? '' : `<span class="codigo">${esc(c.codigo)}</span>`, corpo, rodape });
      const $ = s => d.el.querySelector(s);
      const ler = () => ({ codigo: $('#cCod').value.trim(), descricao: $('#cDesc').value.trim(), valor: U.lerNum($('#cVal').value), peso_g: U.lerNum($('#cG').value), horas: U.lerHoras($('#cH').value), mesa_qtd: U.lerNum($('#cN').value), mesa_peso_g: U.lerNum($('#cMG').value), mesa_horas: U.lerHoras($('#cMH').value), extras: U.lerNum($('#cExt').value) });
      const prev = () => { const v = ler(); const ok = Object.values(v).every(x => typeof x !== 'number' || (!isNaN(x) && x >= 0)); if (!ok || !temMedidas(v)) { $('#cPrev').innerHTML = ''; return; } const t = M.tabela(v, store.cfg, {}).slice(0, 5); $('#cPrev').innerHTML = `<div class="resumo"><b style="display:block">Preço calculado</b>${t.map(x => `<div><span class="muted">${x.q} un</span><span class="num">${moeda(x.unitario)}/un${x.economia >= 0.005 ? ` <span class="economia">−${Math.round(x.economia * 100)}%</span>` : ''}</span></div>`).join('')}</div>`; };
      d.el.querySelectorAll('input').forEach(i => i.addEventListener('input', prev)); prev();
      $('#cSalvar').onclick = async () => {
        const v = ler();
        if (!v.codigo) { $('#cCod').classList.add('invalido'); return U.toast('Informe o código', 'erro'); }
        if (!v.descricao) { $('#cDesc').classList.add('invalido'); return U.toast('Informe a descrição', 'erro'); }
        const bad = Object.entries(v).find(([k, x]) => typeof x === 'number' && (isNaN(x) || x < 0)); if (bad) return U.toast('Há um valor inválido ou negativo', 'erro');
        if (v.mesa_qtd !== null) v.mesa_qtd = Math.floor(v.mesa_qtd);
        const dup = store.estado.catalogo.find(x => String(x.codigo).toLowerCase() === v.codigo.toLowerCase() && x.id !== c.id); if (dup) { $('#cCod').classList.add('invalido'); return U.toast(`O código ${v.codigo} já existe`, 'erro'); }
        try { const s = await store.salvar('catalogo', Object.assign({}, novo ? {} : { id: c.id }, v)); d.fechar(); U.toast('Peça salva'); if (opcoes.aoSalvar) opcoes.aoSalvar(s); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); }
      };
      if (!novo) {
        $('#cCalc').onclick = () => { d.fechar(true); SP.app.ir('calcular', { item: c.id }); };
        $('#cExc').onclick = async () => { if (await U.confirmar({ titulo: `Excluir ${c.descricao}?`, texto: 'Pedidos antigos com esta peça não são afetados.', ok: 'Excluir', perigo: true })) { await store.remover('catalogo', c.id); d.fechar(); U.toast('Peça excluída'); } };
      }
    }
  };
})();
