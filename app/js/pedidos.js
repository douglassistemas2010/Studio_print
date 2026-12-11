/* Painel, pedidos (fila de produção) e clientes. */
(function () {
  const SP = window.SP; const U = SP.ui, M = SP.motor, store = SP.store;
  const { icone, esc, moeda, horas, gramas } = U;
  const ST = {
    orcamento: { rot: 'Orçamento', cls: 't-amber' },
    fila: { rot: 'Na fila', cls: 't-blue' }, imprimindo: { rot: 'Imprimindo', cls: 't-violet pulsa' },
    finalizado: { rot: 'Pronto', cls: 't-green' }, entregue: { rot: 'Entregue', cls: 't-gray' }, cancelado: { rot: 'Cancelado', cls: 't-red' }
  };
  const badge = s => `<span class="badge ${ST[s].cls}">${ST[s].rot}</span>`;
  const saldo = p => M.r2((Number(p.total) || 0) - (Number(p.entrada) || 0));
  const prever = () => M.preverFila(store.estado.pedidos, store.cfg);
  const resumoItens = p => (p.itens || []).map(i => `${i.qtd}× ${i.descricao}`).join(', ');
  const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
  const ativo = p => p.status === 'fila' || p.status === 'imprimindo';
  const venda = p => p.status !== 'cancelado' && p.status !== 'orcamento';
  const prazoBadge = (p, prev) => {
    if (!p.prazo) return '';
    if (prev && prev.atrasado) return `<span class="badge t-red">${icone('alerta')}Prazo ${U.data(p.prazo)}</span>`.replace('<svg', '<svg style="width:13px;height:13px"');
    return `<span class="badge sem t-gray">Prazo ${U.data(p.prazo)}</span>`;
  };

  /* ================= PAINEL ================= */
  SP.views.painel = {
    titulo: 'Painel',
    render(el) {
      const e = store.estado, cfg = store.cfg, agora = new Date();
      const prev = prever(), mapa = prev.mapa;
      const emProd = e.pedidos.filter(ativo), imp = e.pedidos.filter(p => p.status === 'imprimindo');
      const fila = e.pedidos.filter(p => p.status === 'fila').sort((a, b) => a.posicao - b.posicao);
      const horasFila = emProd.reduce((s, p) => s + (mapa.get(p.id) ? mapa.get(p.id).restante : 0), 0);
      const mes = agora.toISOString().slice(0, 7);
      const doMes = e.pedidos.filter(p => venda(p) && String(p.criado_em || '').slice(0, 7) === mes);
      const vendido = doMes.reduce((s, p) => s + Number(p.total || 0), 0);
      const comSaldo = e.pedidos.filter(p => ['fila', 'imprimindo', 'finalizado'].includes(p.status) && saldo(p) > 0);
      const receber = comSaldo.reduce((s, p) => s + saldo(p), 0);
      const risco = emProd.filter(p => mapa.get(p.id) && mapa.get(p.id).atrasado);
      const prontos = e.pedidos.filter(p => p.status === 'finalizado');
      const hora = agora.getHours(), saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
      // vendas 6 meses
      const meses = []; for (let i = 5; i >= 0; i--) { const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1); meses.push({ k: d.toISOString().slice(0, 7), rot: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), v: 0 }); }
      e.pedidos.forEach(p => { if (!venda(p)) return; const m = meses.find(x => x.k === String(p.criado_em || '').slice(0, 7)); if (m) m.v += Number(p.total) || 0; });
      const maxV = Math.max(1, ...meses.map(m => m.v));
      const semBase = !cfg.custoFilamentoKg;

      el.innerHTML = `
      <div class="cab"><div><h1>${saud}!</h1><p>${emProd.length ? `${emProd.length} pedido${emProd.length > 1 ? 's' : ''} em produção. A fila termina ${U.previsao(prev.liberaEm)}.` : 'Nenhum pedido em produção agora.'}</p></div>
        <div class="cab-acoes"><a class="btn" href="#/calcular">${icone('calc')}<span class="rot">Calcular preço</span></a></div></div>
      ${semBase ? `<div class="card aviso t-amber" style="margin-bottom:16px;border:0">${icone('alerta')}<div><b>Configure sua base de custos</b><br>Preço do filamento, energia e hora de trabalho deixam o cálculo certo. <a href="#/config">Abrir configurações</a></div></div>` : ''}
      <div class="grade g-kpi">
        ${kpi('Em produção', emProd.length, `${imp.length} imprimindo agora`, 'impressora', 't-violet')}
        ${kpi('Fila livre', emProd.length ? U.previsao(prev.liberaEm) : 'Agora', `${horas(horasFila)} de impressão na fila`, 'relogio', 't-blue')}
        ${kpi('Vendido no mês', moeda(vendido), `${doMes.length} pedido${doMes.length === 1 ? '' : 's'}`, 'tendencia', 't-green')}
        ${kpi('A receber', moeda(receber), `${comSaldo.length} pedido${comSaldo.length === 1 ? '' : 's'} com saldo`, 'carteira', 't-amber')}
      </div>
      <div class="grade g-2" style="margin-top:16px">
        <div class="card"><div class="card-cab"><div><h2>Fila de produção</h2><div class="sub">Ordem de impressão e previsão de término</div></div><a class="btn peq fantasma" href="#/pedidos">Ver tudo ${icone('dir')}</a></div>
          <div class="card-corpo">${imp.length || fila.length ? `<div class="fila">${imp.map(p => job(p, mapa.get(p.id), 0, true)).join('')}${fila.slice(0, 5).map((p, i) => job(p, mapa.get(p.id), i + 1, true)).join('')}</div>${fila.length > 5 ? `<p class="muted" style="margin:12px 0 0">+ ${fila.length - 5} na fila</p>` : ''}` : vazio('impressora', 'Fila vazia', 'Quando um cliente confirmar, crie o pedido e ele entra aqui com o tempo de impressão.', `<button class="btn pri" data-novo>${icone('mais')}Novo pedido</button>`)}</div></div>
        <div class="grade">
          <div class="card"><div class="card-cab"><div><h2>Atenção</h2><div class="sub">Prazos e entregas</div></div></div><div class="card-corpo">
            ${risco.length || prontos.length ? `<div class="lista">${risco.map(p => `<div class="li" data-ped="${p.id}"><div class="li-ic t-red">${icone('alerta')}</div><div class="li-txt"><b>#${p.numero} · ${esc(p.cliente_nome)}</b><small>Previsão ${U.previsao(mapa.get(p.id).fim)} — prazo ${U.data(p.prazo)}</small></div></div>`).join('')}${prontos.map(p => `<div class="li" data-ped="${p.id}"><div class="li-ic t-green">${icone('checkc')}</div><div class="li-txt"><b>#${p.numero} · ${esc(p.cliente_nome)}</b><small>Pronto para entregar${saldo(p) > 0 ? ` · saldo ${moeda(saldo(p))}` : ''}</small></div><div class="li-dir">${icone('dir')}</div></div>`).join('')}</div>` : `<p class="muted" style="margin:0">Tudo em dia. Nenhum prazo em risco.</p>`}
          </div></div>
          <div class="card"><div class="card-cab"><div><h2>Vendas</h2><div class="sub">Últimos 6 meses</div></div></div><div class="card-corpo">
            <div class="grafico">${meses.map((m, i) => `<div class="gcol ${i === 5 ? 'atual' : ''}" title="${moeda(m.v)}"><small class="num">${m.v ? (m.v >= 1000 ? U.numero(m.v / 1000, 1) + 'k' : U.numero(m.v)) : ''}</small><i style="height:${Math.round(m.v / maxV * 100)}%"></i><small>${m.rot}</small></div>`).join('')}</div>
          </div></div>
        </div>
      </div>`;
      ligarJobs(el);
      el.querySelectorAll('[data-ped]').forEach(x => x.onclick = () => SP.pedidos.editar(store.estado.pedidos.find(p => p.id === x.dataset.ped)));
      el.querySelectorAll('[data-novo]').forEach(b => b.onclick = () => SP.pedidos.editar());
    }
  };
  const kpi = (rot, val, rod, ic, cls) => `<div class="card kpi"><div class="kpi-top"><span class="kpi-ic ${cls}">${icone(ic)}</span>${rot}</div><div class="kpi-valor">${val}</div><div class="kpi-rodape">${rod}</div></div>`;
  const vazio = (ic, t, p, extra) => `<div class="vazio"><div class="vz-ic">${icone(ic)}</div><h3>${t}</h3><p>${p}</p>${extra || ''}</div>`;
  SP.vazio = vazio;

  /* Cartão de pedido na fila */
  function job(p, pv, pos, compacto) {
    const imp = p.status === 'imprimindo';
    const acoes = compacto ? '' : p.status === 'fila'
      ? `<div class="ordem"><button class="icon-btn" data-mover="-1" data-id="${p.id}" aria-label="Subir na fila">${icone('cima')}</button><button class="icon-btn" data-mover="1" data-id="${p.id}" aria-label="Descer na fila">${icone('baixo')}</button></div><button class="btn peq" data-acao="iniciar" data-id="${p.id}">${icone('play')}<span>Iniciar</span></button>`
      : imp ? `<button class="btn peq pri" data-acao="finalizar" data-id="${p.id}">${icone('check')}<span>Finalizar</span></button>` : '';
    return `<div class="job ${imp ? 'ativo' : ''}" data-ped="${p.id}">
      <div class="job-pos">${imp ? icone('impressora') : pos}</div>
      <div style="min-width:0"><div class="job-tit"><span class="job-num">#${p.numero}</span>${esc(p.cliente_nome)} ${imp ? badge('imprimindo') : ''} ${prazoBadge(p, pv)}</div>
        <div class="job-meta"><span>${icone('catalogo')}${esc(resumoItens(p)) || '—'}</span></div>
        <div class="job-meta"><span>${icone('relogio')}${horas(p.horas)}${p.mesas ? ` · ${p.mesas} mesa${p.mesas > 1 ? 's' : ''}` : ''}</span>${pv ? `<span>${icone('calendario')}${imp ? 'Termina' : 'Pronto'} ${U.previsao(pv.fim)}</span>` : ''}<span class="num">${moeda(p.total)}</span></div>
        ${imp && pv ? `<div class="barra"><i style="width:${Math.round((pv.progresso || 0) * 100)}%"></i></div>` : ''}
      </div>
      ${acoes ? `<div class="job-acoes">${acoes}</div>` : ''}
    </div>`;
  }
  function ligarJobs(el) {
    el.querySelectorAll('.job[data-ped]').forEach(x => x.addEventListener('click', ev => { if (ev.target.closest('button')) return; SP.pedidos.editar(store.estado.pedidos.find(p => p.id === x.dataset.ped)); }));
    el.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => SP.pedidos.acao(b.dataset.acao, store.estado.pedidos.find(p => p.id === b.dataset.id)));
    el.querySelectorAll('[data-mover]').forEach(b => b.onclick = () => SP.pedidos.mover(b.dataset.id, Number(b.dataset.mover)));
  }

  /* ================= PEDIDOS ================= */
  let filtro = 'producao', busca = '';
  SP.views.pedidos = {
    titulo: 'Pedidos',
    render(el, params) {
      if (params.f) { filtro = params.f; }
      const e = store.estado, prev = prever(), mapa = prev.mapa;
      const cont = { orcamento: e.pedidos.filter(p => p.status === 'orcamento').length, producao: e.pedidos.filter(ativo).length, finalizado: e.pedidos.filter(p => p.status === 'finalizado').length, entregue: e.pedidos.filter(p => p.status === 'entregue').length, todos: e.pedidos.length };
      const q = U.normal(busca);
      const casa = p => !q || U.normal(`#${p.numero} ${p.numero} ${p.cliente_nome} ${p.telefone} ${resumoItens(p)}`).includes(q);
      let corpo;
      if (filtro === 'producao') {
        const imp = e.pedidos.filter(p => p.status === 'imprimindo' && casa(p));
        const fila = e.pedidos.filter(p => p.status === 'fila' && casa(p)).sort((a, b) => a.posicao - b.posicao);
        corpo = imp.length || fila.length ? `
          ${imp.length ? `<div class="secao-tit">${icone('impressora')}Imprimindo agora</div><div class="fila">${imp.map(p => job(p, mapa.get(p.id), 0)).join('')}</div>` : ''}
          ${fila.length ? `<div class="secao-tit">${icone('camadas')}Próximos · ${fila.length} na fila · ${horas(fila.reduce((s, p) => s + Number(p.horas || 0), 0))}</div><div class="fila">${fila.map((p, i) => job(p, mapa.get(p.id), i + 1)).join('')}</div>` : ''}`
          : `<div class="card">${vazio('impressora', busca ? 'Nada encontrado' : 'Nenhum pedido em produção', busca ? 'Tente outro termo.' : 'Crie um pedido quando o cliente confirmar. Ele entra no fim da fila com o tempo calculado.', busca ? '' : `<button class="btn pri" data-novo>${icone('mais')}Novo pedido</button>`)}</div>`;
      } else {
        const lista = e.pedidos.filter(p => (filtro === 'todos' || p.status === filtro) && casa(p));
        corpo = `<div class="card">${lista.length ? `<div class="tabela-wrap"><table class="t t-cel"><thead><tr><th>Pedido</th><th>Cliente</th><th data-cel="esconde">Itens</th><th>Status</th><th class="dir">Total</th><th class="dir">Saldo</th></tr></thead><tbody>${lista.map(p => `<tr class="clic" data-ped="${p.id}"><td><b class="num">#${p.numero}</b><div class="faint" style="font-size:12px">${U.data(p.criado_em)}</div></td><td>${esc(p.cliente_nome)}<div class="faint" style="font-size:12px">${esc(U.telefone(p.telefone))}</div></td><td data-cel="esconde" class="muted" style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(resumoItens(p))}</td><td>${badge(p.status)}</td><td class="dir num">${moeda(p.total)}</td><td class="dir num ${saldo(p) > 0 && venda(p) && p.status !== 'entregue' ? '' : 'faint'}">${p.status === 'entregue' ? 'Quitado' : !venda(p) ? '—' : moeda(saldo(p))}</td></tr>`).join('')}</tbody></table></div>` : vazio('pedidos', 'Nenhum pedido aqui', busca ? 'Tente outro termo de busca.' : filtro === 'orcamento' ? 'Orçamentos salvos aparecem aqui até o cliente aprovar.' : 'Os pedidos aparecem aqui conforme mudam de etapa.', filtro === 'orcamento' && !busca ? `<button class="btn pri" data-novo-orc>${icone('mais')}Novo orçamento</button>` : '')}</div>`;
      }
      el.innerHTML = `
        <div class="cab"><div><h1>Pedidos</h1><p>Fila de produção, prontos e entregues${store.cfg.impressoras > 1 ? ` · ${store.cfg.impressoras} impressoras` : ''}.</p></div>
          <div class="cab-acoes esconde-cel"><button class="btn pri" data-novo>${icone('mais')}<span class="rot">Novo pedido</span></button></div></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px">
          <div class="seg" role="tablist">${[['producao', 'Em produção'], ['orcamento', 'Orçamentos'], ['finalizado', 'Prontos'], ['entregue', 'Entregues'], ['todos', 'Todos']].map(([k, r]) => `<button role="tab" data-f="${k}" class="${filtro === k ? 'on' : ''}">${r}${cont[k] ? `<span class="cont">${cont[k]}</span>` : ''}</button>`).join('')}</div>
          <div class="entrada busca-lista"><span class="pre">${icone('busca')}</span><input id="buscaPed" type="search" placeholder="Buscar por nº, cliente ou peça" value="${esc(busca)}" style="padding-left:36px"></div>
        </div>
        ${corpo}`;
      el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; SP.app.ir('pedidos'); });
      const bi = el.querySelector('#buscaPed'); bi.oninput = () => { busca = bi.value; const pos = bi.selectionStart; this.render(el, {}); const n = el.querySelector('#buscaPed'); n.focus(); n.setSelectionRange(pos, pos); };
      el.querySelectorAll('[data-novo]').forEach(b => b.onclick = () => SP.pedidos.editar(null, filtro === 'orcamento' ? { tipo: 'orcamento' } : null));
      el.querySelectorAll('[data-novo-orc]').forEach(b => b.onclick = () => SP.pedidos.editar(null, { tipo: 'orcamento' }));
      el.querySelectorAll('tr[data-ped]').forEach(x => x.onclick = () => SP.pedidos.editar(store.estado.pedidos.find(p => p.id === x.dataset.ped)));
      ligarJobs(el);
    }
  };

  /* ================= AÇÕES DE PEDIDO ================= */
  const P = SP.pedidos = {};
  // Cabeçalho, itens e rodapé comuns às mensagens de WhatsApp (mesmo estilo do orçamento)
  const unid = q => `${q} unidade${Number(q) === 1 ? '' : 's'}`;
  const cabecalho = () => [`*${String(store.estado.empresa.nome).toUpperCase()}* 🖨️`, '_Impressão 3D • Peças personalizadas_', ''];
  const blocoItens = (itens, l) => {
    if (itens.length === 1) { const i = itens[0]; l.push(`📦 *${i.descricao}*`, i.qtd > 1 ? `${unid(i.qtd)} × ${moeda(i.preco_unit)}` : unid(i.qtd)); }
    else { l.push('📦 *Peças*'); itens.forEach(i => l.push(`- ${i.qtd}× ${i.descricao} — ${moeda(i.total)}`)); }
  };
  const diaSemana = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
  const rodape = (l, nome) => {
    const cfg = store.cfg;
    l.push('', `Obrigado pela confiança${nome ? ', ' + nome : ''}! 💚`);
    if (cfg.orcFrase && cfg.orcFrase.trim()) l.push(`_${cfg.orcFrase.trim()}_`);
    if (cfg.instagram) { const ig = String(cfg.instagram).trim().replace(/^@/, ''); l.push('', `📸 @${ig} · instagram.com/${ig}`); }
    return l.join('\n');
  };
  P.mensagemConfirmacao = (p) => {
    const pv = prever().mapa.get(p.id), nome = primeiroNome(p.cliente_nome);
    const l = cabecalho().concat([`✅ *Pedido #${p.numero} confirmado!*`, `Olá${nome ? ', ' + nome : ''}! Seu pedido já está na nossa fila de produção.`, '']);
    blocoItens(p.itens || [], l); l.push('');
    if (Number(p.desconto) > 0) l.push(`Subtotal ${moeda(p.subtotal)} · Desconto − ${moeda(p.desconto)}`);
    l.push(`💰 *Total: ${moeda(p.total)}*`);
    if (Number(p.entrada) > 0) l.push(`Entrada recebida: ${moeda(p.entrada)} · saldo de ${moeda(saldo(p))} na entrega`);
    if (p.prazo) l.push('', `📅 Entrega até *${U.data(p.prazo)} (${diaSemana(p.prazo)})*`);
    else if (pv) l.push('', `📅 Previsão de ficar pronto: *${U.previsao(pv.fim)}*`);
    l.push('', '> Avisamos assim que ficar pronto 😊');
    return rodape(l, nome);
  };
  P.mensagemOrcamento = (p) => {
    const cfg = store.cfg, nome = primeiroNome(p.cliente_nome);
    const l = cabecalho().concat([`*Orçamento #${p.numero}* · ${U.dataLonga(p.criado_em || new Date())}`, `Olá${nome ? ', ' + nome : ''}! Segue seu orçamento:`, '']);
    blocoItens(p.itens || [], l); l.push('');
    if (Number(p.desconto) > 0) l.push(`Subtotal ${moeda(p.subtotal)} · Desconto − ${moeda(p.desconto)}`);
    l.push(`💰 *Total: ${moeda(p.total)}*`);
    if (Number(p.entrada) > 0) l.push(`Entrada de ${moeda(p.entrada)} para iniciar · saldo de ${moeda(saldo(p))} na entrega`);
    if (cfg.orcPagamento) l.push(`Pagamento: ${cfg.orcPagamento}`);
    const cond = [];
    if (p.prazo) cond.push(`📅 Entrega até *${U.data(p.prazo)} (${diaSemana(p.prazo)})*`);
    if (Number(cfg.orcValidade) > 0) cond.push(`⏳ Orçamento válido por ${cfg.orcValidade} dia${Number(cfg.orcValidade) === 1 ? '' : 's'}`);
    if (cond.length) l.push('', ...cond);
    if (p.obs && p.obs.trim()) l.push('', `📝 ${p.obs.trim()}`);
    l.push('', '> Para confirmar, responda *SIM* 😊');
    return rodape(l, nome);
  };
  P.mensagemPronto = p => {
    const nome = primeiroNome(p.cliente_nome);
    const l = cabecalho().concat([`🎉 *Pedido #${p.numero} pronto!*`, `Olá${nome ? ', ' + nome : ''}! Sua encomenda acabou de sair da impressora.`, '']);
    blocoItens(p.itens || [], l); l.push('');
    l.push(saldo(p) > 0 ? `💰 Saldo a pagar na retirada: *${moeda(saldo(p))}*` : '💰 Já está tudo pago ✔️');
    if (store.cfg.orcPagamento && saldo(p) > 0) l.push(`Pagamento: ${store.cfg.orcPagamento}`);
    l.push('', '> Quando fica melhor para você retirar? 😊');
    return rodape(l, nome);
  };

  P.acao = async (acao, p) => {
    if (!p) return; const agora = new Date().toISOString(); let patch = null, msg = '';
    if (acao === 'aprovar') { patch = { status: 'fila', posicao: maxPos() + 1 }; msg = `Orçamento #${p.numero} aprovado — pedido na fila`; }
    if (acao === 'iniciar') { patch = { status: 'imprimindo', iniciado_em: agora }; msg = `Pedido #${p.numero} imprimindo`; }
    if (acao === 'finalizar') { patch = { status: 'finalizado', finalizado_em: agora }; msg = `Pedido #${p.numero} pronto`; }
    if (acao === 'entregar') { patch = { status: 'entregue', entregue_em: agora }; msg = `Pedido #${p.numero} entregue`; }
    if (acao === 'voltar-fila') { patch = { status: 'fila', iniciado_em: null, posicao: minPos() - 1 }; msg = `Pedido #${p.numero} voltou ao início da fila`; }
    if (acao === 'reabrir') { patch = { status: 'fila', finalizado_em: null, entregue_em: null, cancelado_em: null, posicao: maxPos() + 1 }; msg = `Pedido #${p.numero} reaberto na fila`; }
    if (acao === 'cancelar') { if (!await U.confirmar({ titulo: `Cancelar ${p.status === 'orcamento' ? 'orçamento' : 'pedido'} #${p.numero}?`, texto: p.status === 'orcamento' ? 'Fica no histórico como cancelado.' : 'Ele sai da fila. Você pode reabrir depois.', ok: 'Cancelar', perigo: true, cancelar: 'Voltar' })) return false; patch = { status: 'cancelado', cancelado_em: agora }; msg = `Pedido #${p.numero} cancelado`; }
    if (!patch) return;
    try { await store.salvar('pedidos', Object.assign({}, p, patch)); U.toast(msg); return true; } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); }
  };
  const maxPos = () => store.estado.pedidos.filter(p => p.status === 'fila').reduce((m, p) => Math.max(m, Number(p.posicao) || 0), 0);
  const minPos = () => store.estado.pedidos.filter(p => p.status === 'fila').reduce((m, p) => Math.min(m, Number(p.posicao) || 0), 1);
  P.mover = async (id, dir) => {
    const fila = store.estado.pedidos.filter(p => p.status === 'fila').sort((a, b) => a.posicao - b.posicao);
    const i = fila.findIndex(p => p.id === id), j = i + dir; if (i < 0 || j < 0 || j >= fila.length) return;
    const a = fila[i], b = fila[j]; let pa = Number(b.posicao), pb = Number(a.posicao); if (pa === pb) { pa = pb + dir; }
    try { await store.salvar('pedidos', Object.assign({}, a, { posicao: pa })); await store.salvar('pedidos', Object.assign({}, b, { posicao: pb })); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); }
  };

  /* ================= EDITOR DE PEDIDO ================= */
  const novoItem = () => ({ id: U.uid(), catalogo_id: null, codigo: '', descricao: '', qtd: 1, base: {}, valor_ref: null, preco_unit: 0, manual: false, gramas: 0, horas: 0, mesas: 0, total: 0, origem: 'manual' });
  function recalcular(it) {
    const cfg = store.cfg, b = it.base || {};
    const temMedida = (Number(b.peso_g) > 0 && Number(b.horas) > 0) || (Number(b.mesa_qtd) >= 2 && Number(b.mesa_peso_g) > 0 && Number(b.mesa_horas) > 0);
    let sug = 0;
    if (temMedida) { const c = M.calcular(b, it.qtd, cfg); it.gramas = c.gramas; it.horas = c.horas; it.mesas = c.mesas; it.lote = c.lote; sug = c.unitario; it.origem = 'calculo'; }
    else { it.gramas = 0; it.horas = 0; it.mesas = 0; it.lote = false; sug = Number(it.valor_ref) || 0; it.origem = it.valor_ref ? 'referencia' : 'manual'; }
    it.sugerido = sug;
    if (!it.manual) it.preco_unit = sug;
    it.total = M.r2((Number(it.preco_unit) || 0) * (Number(it.qtd) || 0));
  }
  // Formação de preço (mesmo motor da calculadora): custo, bruto, lucro, margem e markup reais do item
  const pct = v => U.numero(v, Math.abs(v) < 100 && v % 1 ? 1 : 0) + '%';
  P.financeiro = it => {
    if (it.origem !== 'calculo') return null;
    const c = M.calcular(it.base || {}, it.qtd, store.cfg), bruto = M.r2(Number(it.total) || 0), lucro = M.r2(bruto - c.custo);
    return { custo: c.custo, bruto, lucro, margem: bruto ? lucro / bruto * 100 : 0, markup: c.custo ? lucro / c.custo * 100 : 0 };
  };
  const linhaFin = f => `<span class="fin">Custo <b>${moeda(f.custo)}</b></span><span class="fin">Bruto <b>${moeda(f.bruto)}</b></span><span class="fin ${f.lucro < 0 ? 'neg' : ''}">Lucro <b>${moeda(f.lucro)}</b></span><span class="fin">Margem <b>${pct(f.margem)}</b></span><span class="fin">Markup <b>${pct(f.markup)}</b></span>`;
  P.itemDoCatalogo = (c, qtd) => { const it = novoItem(); Object.assign(it, { catalogo_id: c.id, codigo: c.codigo, descricao: c.descricao, qtd: qtd || 1, valor_ref: c.valor, base: { peso_g: c.peso_g, horas: c.horas, mesa_qtd: c.mesa_qtd, mesa_peso_g: c.mesa_peso_g, mesa_horas: c.mesa_horas, extras: c.extras } }); recalcular(it); return it; };
  P.itemAvulso = (dados) => { const it = novoItem(); Object.assign(it, dados); recalcular(it); return it; };
  // cliente: cria se não existir, atualiza telefone
  async function garantirCliente(nome, id, telefone) {
    let cli = id ? store.estado.clientes.find(c => c.id === id) : null;
    if (!cli) cli = store.estado.clientes.find(c => U.normal(c.nome) === U.normal(nome));
    const tel = U.soDigitos(telefone);
    if (!cli) cli = await store.salvar('clientes', { nome, telefone: tel });
    else if (tel && U.soDigitos(cli.telefone) !== tel) cli = await store.salvar('clientes', Object.assign({}, cli, { telefone: tel }));
    return { cli, tel };
  }
  const limparItem = i => ({ id: i.id, catalogo_id: i.catalogo_id, codigo: i.codigo, descricao: i.descricao.trim(), qtd: i.qtd, base: i.base, valor_ref: i.valor_ref, preco_unit: M.r2(i.preco_unit), sugerido: i.sugerido, manual: !!i.manual, gramas: M.r2(i.gramas), horas: i.horas, mesas: i.mesas, lote: !!i.lote, total: i.total, origem: i.origem });
  P.editar = (pedido, pre) => {
    const novo = !pedido; const cfg = store.cfg;
    let tipo = novo ? ((pre && pre.tipo) || 'pedido') : (pedido.status === 'orcamento' ? 'orcamento' : 'pedido');
    const orc = !novo && pedido.status === 'orcamento';
    const st = novo ? { cliente_id: null, cliente_nome: '', telefone: '', itens: [], desconto: 0, entrada: 0, prazo: '', obs: '', horasManual: null } : JSON.parse(JSON.stringify(pedido));
    if (!novo) { st.horasManual = Math.abs((st.itens || []).reduce((s, i) => s + Number(i.horas || 0), 0) - Number(st.horas || 0)) > 0.001 ? Number(st.horas) : null; (st.itens || []).forEach(i => { i.base = i.base || {}; }); }
    if (pre && pre.itens) st.itens = pre.itens;
    if (pre && pre.cliente) { st.cliente_id = pre.cliente.id || null; st.cliente_nome = pre.cliente.nome || ''; st.telefone = pre.cliente.telefone || ''; }
    if (!st.itens.length) st.itens.push(novoItem());
    const travado = !novo && (st.status === 'entregue' || st.status === 'cancelado');
    const tit = novo ? (tipo === 'orcamento' ? 'Novo orçamento' : 'Novo pedido') : `${orc ? 'Orçamento' : 'Pedido'} #${pedido.numero}`;
    const sub = novo ? (tipo === 'orcamento' ? 'Fica salvo com o cliente; entra na fila quando aprovar' : 'Entra no fim da fila de produção') : `${badge(pedido.status)} <span style="margin-left:6px">Criado em ${U.dataLonga(pedido.criado_em)}</span>`;
    const corpo = `
      ${travado ? `<div class="aviso t-gray" style="margin-bottom:16px">${icone('alerta')}<span>Pedido ${ST[st.status].rot.toLowerCase()}. Para alterar, reabra o pedido.</span></div>` : ''}
      <div class="campos">
        ${novo ? `<div class="seg seg-tipo" role="tablist" aria-label="Tipo">${[['orcamento', 'zap', 'Orçamento'], ['pedido', 'pedidos', 'Pedido']].map(([k, ic, r]) => `<button type="button" role="tab" data-tipo="${k}" class="${tipo === k ? 'on' : ''}">${icone(ic)}${r}</button>`).join('')}</div>` : ''}
        <div class="c2"><div class="campo"><label for="pCliente">Cliente</label><div class="entrada"><input id="pCliente" value="${esc(st.cliente_nome)}" placeholder="Nome do cliente" autocomplete="off"><div class="sugestoes hidden" id="pCliSug"></div></div></div>
          ${U.campo({ id: 'pTel', rotulo: 'WhatsApp', valor: U.telefone(st.telefone), modo: 'tel', ph: '(44) 99999-9999' })}</div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><label style="font-size:13px;font-weight:600;color:var(--text-2)">Peças</label><button class="btn peq fantasma" id="pAddItem">${icone('mais')}Adicionar peça</button></div>
          <div class="itens" id="pItens"></div>
        </div>
        <div class="c3">
          ${U.campo({ id: 'pDesc', rotulo: 'Desconto', pre: 'R$', valor: st.desconto ? U.fmtCampoNum(st.desconto) : '', ph: '0,00' })}
          ${U.campo({ id: 'pEntrada', rotulo: 'Entrada / sinal', pre: 'R$', valor: st.entrada ? U.fmtCampoNum(st.entrada) : '', ph: '0,00' })}
          <div class="campo"><label for="pPrazo">Prazo combinado</label><input id="pPrazo" type="date" value="${esc(st.prazo || '')}"></div>
        </div>
        <div class="c2">
          ${U.campo({ id: 'pHoras', rotulo: 'Tempo de impressão do pedido', modo: 'text', suf: 'h', ph: 'automático', dica: 'Somado das peças. Altere se precisar.' })}
          <div class="campo"><label>Previsão</label><div id="pPrev" class="aviso t-blue" style="height:40px;padding:0 12px;align-items:center"></div></div>
        </div>
        <div class="campo"><label for="pObs">Observações</label><textarea id="pObs" placeholder="Cor, acabamento, endereço de entrega…">${esc(st.obs || '')}</textarea></div>
        <div class="resumo" id="pResumo"></div>
      </div>`;
    const botoesStatus = novo ? '' : ({
      orcamento: `<button class="btn" data-st="aprovar">${icone('check')}Aprovar → fila</button>`,
      fila: `<button class="btn" data-st="iniciar">${icone('play')}Iniciar impressão</button>`,
      imprimindo: `<button class="btn" data-st="voltar-fila">${icone('voltar')}Voltar p/ fila</button><button class="btn" data-st="finalizar">${icone('check')}Finalizar</button>`,
      finalizado: `<button class="btn zap" data-zap="pronto">${icone('zap')}Avisar pronto</button><button class="btn" data-st="entregar">${icone('entrega')}Entregar</button>`,
      entregue: `<button class="btn" data-st="reabrir">${icone('voltar')}Reabrir</button>`,
      cancelado: `<button class="btn" data-st="reabrir">${icone('voltar')}Reabrir</button>`
    })[pedido.status];
    function rotZap() { return tipo === 'orcamento' ? (novo ? 'Salvar e enviar orçamento' : 'Enviar orçamento') : (novo ? 'Salvar e confirmar' : 'Enviar confirmação'); }
    function rotSalvar() { return novo && tipo === 'orcamento' ? 'Salvar orçamento' : 'Salvar'; }
    const rodape = `${!novo && !travado ? `<button class="btn fantasma perigo esq" data-st="cancelar">${icone('x')}Cancelar pedido</button>` : !novo ? `<button class="btn fantasma perigo esq" id="pExcluir">${icone('lixo')}Excluir</button>` : ''}
      ${botoesStatus || ''}
      ${travado ? '' : `<button class="btn zap" id="pSalvarZap">${icone('zap')}<span data-rot-zap>${rotZap()}</span></button><button class="btn pri" id="pSalvar">${icone('check')}<span data-rot-salvar>${rotSalvar()}</span></button>`}`;
    const d = U.drawer({ titulo: tit, sub, corpo, rodape, largo: true });
    const $ = s => d.el.querySelector(s);
    if (travado) d.el.querySelectorAll('.drawer-corpo input, .drawer-corpo textarea, .drawer-corpo button').forEach(x => x.disabled = true);

    // ----- itens
    function htmlItem(it, idx) {
      const b = it.base || {};
      const avulsoAberto = it._medidas !== undefined ? it._medidas : (!it.catalogo_id && Number(b.peso_g) > 0);
      const mesaAberta = it._mesa || Number(b.mesa_qtd) > 0;
      return `<div class="item" data-it="${it.id}">
        <div class="item-top">
          <div class="campo"><label class="sr" for="iDesc${idx}">Peça</label><div class="entrada"><input id="iDesc${idx}" data-f="desc" value="${esc(it.descricao)}" placeholder="Buscar no catálogo ou digitar peça avulsa" autocomplete="off"><div class="sugestoes hidden"></div></div></div>
          <div class="campo"><label class="sr" for="iQtd${idx}">Quantidade</label><div class="entrada com-suf"><input id="iQtd${idx}" data-f="qtd" inputmode="numeric" placeholder="qtd" value="${it.qtd}"><span class="suf">un</span></div></div>
          <div class="campo campo-preco"><label class="sr" for="iPreco${idx}">Preço unitário</label><div class="entrada com-pre"><span class="pre">R$</span><input id="iPreco${idx}" data-f="preco" inputmode="decimal" placeholder="preço" value="${it.preco_unit ? U.fmtCampoNum(it.preco_unit) : ''}"></div></div>
          <button class="icon-btn" data-rm aria-label="Remover peça">${icone('lixo')}</button>
        </div>
        <div class="item-info" data-info></div>
        <div class="item-avulso ${avulsoAberto ? '' : 'hidden'}" data-medidas>
          <div class="sim">
            <div class="c2">${U.campo({ id: `iG${idx}`, rotulo: 'Peso (1 un)', suf: 'g', valor: U.fmtCampoNum(b.peso_g), ph: '125,5', attrs: 'data-b="peso_g"' })}${U.campo({ id: `iH${idx}`, rotulo: 'Tempo (1 un)', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(b.horas), ph: '1:30', attrs: 'data-b="horas"' })}</div>
            <span class="dica">Do fatiador. A quantidade é a da linha acima. <a href="#" data-tg-mesa>${mesaAberta ? 'ocultar mesa cheia' : '+ mesa cheia (lote mais barato)'}</a></span>
            <div class="c3 ${mesaAberta ? '' : 'hidden'}" data-mesa style="margin-top:10px">${U.campo({ id: `iN${idx}`, rotulo: 'Peças/mesa', suf: 'un', modo: 'numeric', valor: b.mesa_qtd || '', attrs: 'data-b="mesa_qtd"' })}${U.campo({ id: `iMG${idx}`, rotulo: 'Peso total', suf: 'g', valor: U.fmtCampoNum(b.mesa_peso_g), attrs: 'data-b="mesa_peso_g"' })}${U.campo({ id: `iMH${idx}`, rotulo: 'Tempo total', suf: 'h', modo: 'text', valor: U.fmtCampoHoras(b.mesa_horas), ph: '6:00', attrs: 'data-b="mesa_horas"' })}</div>
          </div>
        </div>
      </div>`;
    }
    function infoItem(it) {
      const partes = [];
      if (it.codigo) partes.push(`<span class="codigo">${esc(it.codigo)}</span>`);
      if (it.origem === 'calculo') {
        partes.push(`<span>${icone('relogio')}${horas(it.horas)}</span><span>${icone('peso')}${gramas(it.gramas)}</span>`);
        if (it.lote) partes.push(`<span>${icone('camadas')}${it.mesas} mesa${it.mesas > 1 ? 's' : ''}</span>`);
        partes.push(`<span>Calculado: ${moeda(it.sugerido)}/un</span>`);
      } else if (it.origem === 'referencia') partes.push(`<span>Preço de lista: ${moeda(it.valor_ref)}/un</span><span class="faint">sem tempo cadastrado</span>`);
      if (it.manual && Math.abs(it.preco_unit - it.sugerido) > 0.004) partes.push(`<span class="badge sem t-amber" style="height:20px">preço ajustado</span><a href="#" data-auto>usar ${moeda(it.sugerido)}</a>`);
      partes.push(`<b class="num" style="margin-left:auto;color:var(--text)">${moeda(it.total)}</b>`);
      const f = P.financeiro(it); if (f) partes.push(`<span class="item-fin" title="Só para você — não vai na mensagem">${linhaFin(f)}</span>`);
      const aberto = d.el.querySelector(`[data-it="${it.id}"] [data-medidas]:not(.hidden)`);
      if (aberto) partes.push(`<a href="#" data-tg-medidas>ocultar simulação</a>`);
      else if (!it.catalogo_id) partes.push(`<button type="button" class="btn peq sim-btn" data-tg-medidas>${icone('calc')}Simular preço</button>`);
      else partes.push(`<a href="#" data-tg-medidas>medidas</a>`);
      return partes.join('');
    }
    function renderItens() {
      $('#pItens').innerHTML = st.itens.map(htmlItem).join('');
      st.itens.forEach(it => ligarItem(it));
      atualizar();
      if (travado) d.el.querySelectorAll('#pItens input, #pItens button').forEach(x => x.disabled = true);
    }
    function ligarItem(it) {
      const box = d.el.querySelector(`[data-it="${it.id}"]`);
      const iD = box.querySelector('[data-f="desc"]'), sug = box.querySelector('.sugestoes'), iQ = box.querySelector('[data-f="qtd"]'), iP = box.querySelector('[data-f="preco"]');
      let foco = -1;
      const mostrar = () => {
        const q = U.normal(iD.value.trim()); if (!q) { sug.classList.add('hidden'); return; }
        const r = store.estado.catalogo.filter(c => U.normal(`${c.codigo} ${c.descricao}`).includes(q)).slice(0, 8);
        sug.innerHTML = r.map((c, i) => `<button type="button" data-cat="${c.id}" class="${i === foco ? 'foco' : ''}"><span class="codigo">${esc(c.codigo)}</span><span style="flex:1">${esc(c.descricao)}</span><span class="muted num">${c.valor ? moeda(c.valor) : ''}</span></button>`).join('') + `<button type="button" data-avulso>${icone('mais')}<span>Usar “${esc(iD.value.trim())}” como peça avulsa</span></button>`;
        sug.classList.remove('hidden');
      };
      const escolher = c => { const novo = P.itemDoCatalogo(c, it.qtd); Object.assign(it, novo, { id: it.id }); sug.classList.add('hidden'); renderItens(); };
      iD.addEventListener('input', () => { foco = -1; it.descricao = iD.value; if (it.catalogo_id) { it.catalogo_id = null; it.codigo = ''; it.valor_ref = null; } mostrar(); });
      iD.addEventListener('focus', mostrar);
      iD.addEventListener('blur', () => setTimeout(() => sug.classList.add('hidden'), 150));
      iD.addEventListener('keydown', e => { const bs = sug.querySelectorAll('button'); if (e.key === 'ArrowDown') { foco = Math.min(bs.length - 1, foco + 1); e.preventDefault(); bs.forEach((b, i) => b.classList.toggle('foco', i === foco)); } if (e.key === 'ArrowUp') { foco = Math.max(0, foco - 1); e.preventDefault(); bs.forEach((b, i) => b.classList.toggle('foco', i === foco)); } if (e.key === 'Enter' && foco >= 0 && bs[foco]) { e.preventDefault(); bs[foco].dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); } });
      sug.addEventListener('mousedown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.cat) escolher(store.estado.catalogo.find(c => c.id === b.dataset.cat)); else { it._medidas = true; sug.classList.add('hidden'); renderItens(); } });
      iQ.addEventListener('input', () => { const n = Math.floor(U.lerNum(iQ.value)); it.qtd = n > 0 ? Math.min(n, 100000) : 1; iQ.classList.toggle('invalido', !(n > 0)); recalcular(it); atualizar(it); });
      iP.addEventListener('input', () => { const v = U.lerNum(iP.value); iP.classList.toggle('invalido', !(v >= 0)); if (v >= 0) { it.preco_unit = v; it.manual = Math.abs(v - (it.sugerido || 0)) > 0.004; it.total = M.r2(v * it.qtd); atualizar(it, true); } });
      box.querySelectorAll('[data-b]').forEach(inp => inp.addEventListener('input', () => { const k = inp.dataset.b; const v = k.endsWith('horas') ? U.lerHoras(inp.value) : U.lerNum(inp.value); const ok = v === null || v >= 0; inp.classList.toggle('invalido', !ok); if (ok) { it.base[k] = v; recalcular(it); atualizar(it); } }));
      box.querySelector('[data-rm]').onclick = () => { st.itens = st.itens.filter(x => x !== it); if (!st.itens.length) st.itens.push(novoItem()); renderItens(); };
      box.addEventListener('click', e => {
        if (e.target.closest('[data-auto]')) { e.preventDefault(); it.manual = false; recalcular(it); iP.value = it.preco_unit ? U.fmtCampoNum(it.preco_unit) : ''; atualizar(it); }
        if (e.target.closest('[data-tg-mesa]')) { e.preventDefault(); const m = box.querySelector('[data-mesa]'); m.classList.toggle('hidden'); it._mesa = !m.classList.contains('hidden'); e.target.closest('[data-tg-mesa]').textContent = it._mesa ? 'ocultar mesa cheia' : '+ mesa cheia (lote mais barato)'; }
        if (e.target.closest('[data-tg-medidas]')) { e.preventDefault(); const m = box.querySelector('[data-medidas]'); m.classList.toggle('hidden'); it._medidas = !m.classList.contains('hidden'); atualizar(it); if (it._medidas) { const g = box.querySelector('[data-b="peso_g"]'); if (g && !g.value) g.focus(); } }
      });
    }
    function totais() {
      const sub = M.r2(st.itens.reduce((s, i) => s + (Number(i.total) || 0), 0));
      const desc = Math.min(sub, Number(st.desconto) || 0), total = M.r2(sub - desc);
      const hs = st.itens.reduce((s, i) => s + (Number(i.horas) || 0), 0);
      const ms = st.itens.reduce((s, i) => s + (Number(i.mesas) || 0), 0);
      return { sub, desc, total, horas: st.horasManual !== null && st.horasManual !== undefined ? st.horasManual : hs, horasCalc: hs, mesas: ms };
    }
    function atualizar(soItem, naoTocarPreco) {
      (soItem ? [soItem] : st.itens).forEach(it => {
        const box = d.el.querySelector(`[data-it="${it.id}"]`); if (!box) return;
        box.querySelector('[data-info]').innerHTML = infoItem(it);
        const iP = box.querySelector('[data-f="preco"]'); if (!naoTocarPreco && document.activeElement !== iP) iP.value = it.preco_unit ? U.fmtCampoNum(it.preco_unit) : '';
      });
      const t = totais();
      const iH = $('#pHoras'); if (document.activeElement !== iH) iH.value = t.horas ? U.fmtCampoHoras(t.horas) : '';
      const fins = st.itens.filter(i => i.descricao.trim() || i.total).map(P.financeiro);
      const finPed = fins.length && fins.every(Boolean) ? (() => { const custo = M.r2(fins.reduce((a, f) => a + f.custo, 0)), lucro = M.r2(t.total - custo); return { custo, bruto: t.total, lucro, margem: t.total ? lucro / t.total * 100 : 0, markup: custo ? lucro / custo * 100 : 0 }; })() : null;
      $('#pResumo').innerHTML = (finPed ? `<div class="resumo-fin">${linhaFin(finPed)}</div>` : '') + `<div><span class="muted">Subtotal</span><span class="num">${moeda(t.sub)}</span></div>${t.desc ? `<div><span class="muted">Desconto</span><span class="num">− ${moeda(t.desc)}</span></div>` : ''}<div class="total"><span>Total</span><span class="num">${moeda(t.total)}</span></div>${Number(st.entrada) > 0 ? `<div><span class="muted">Entrada</span><span class="num">${moeda(st.entrada)}</span></div><div><b>Saldo a receber</b><b class="num">${moeda(Math.max(0, t.total - st.entrada))}</b></div>` : ''}`;
      // previsão: simula o pedido na fila
      const sim = store.estado.pedidos.filter(p => p.id !== (pedido && pedido.id)).concat([{ id: '__sim', status: novo || orc ? 'fila' : st.status, horas: t.horas, posicao: novo || orc ? maxPos() + 1 : st.posicao, iniciado_em: st.iniciado_em, prazo: st.prazo }]);
      const pv = M.preverFila(sim, store.cfg).mapa.get('__sim');
      const pp = $('#pPrev');
      if (pv && t.horas > 0 && (novo || orc || ativo(st))) { pp.className = 'aviso ' + (pv.atrasado ? 't-red' : 't-blue'); pp.innerHTML = `${icone(pv.atrasado ? 'alerta' : 'calendario')}<span>${novo && tipo === 'orcamento' || orc ? 'Se aprovar agora: pronto ' : 'Pronto '}${U.previsao(pv.fim)}${pv.atrasado ? ' — depois do prazo' : ''}</span>`; }
      else { pp.className = 'aviso t-gray'; pp.innerHTML = `${icone('relogio')}<span>${novo || orc || ativo(st) ? 'Informe o tempo para prever' : ST[st.status].rot}</span>`; }
    }
    $('#pAddItem').onclick = () => { st.itens.push(novoItem()); renderItens(); const ins = d.el.querySelectorAll('[data-f="desc"]'); ins[ins.length - 1].focus(); };
    $('#pDesc').oninput = e => { const v = U.lerNum(e.target.value); st.desconto = v > 0 ? v : 0; atualizar(); };
    $('#pEntrada').oninput = e => { const v = U.lerNum(e.target.value); st.entrada = v > 0 ? v : 0; atualizar(); };
    $('#pPrazo').oninput = e => { st.prazo = e.target.value || null; atualizar(); };
    $('#pHoras').oninput = e => { const v = U.lerHoras(e.target.value); st.horasManual = v === null ? null : (v >= 0 ? v : st.horasManual); atualizar(); };
    $('#pObs').oninput = e => { st.obs = e.target.value; };
    $('#pTel').oninput = e => { st.telefone = e.target.value; };
    $('#pTel').onblur = e => { e.target.value = U.telefone(e.target.value); };
    // cliente com sugestões
    const iC = $('#pCliente'), sC = $('#pCliSug');
    iC.addEventListener('input', () => { st.cliente_nome = iC.value; st.cliente_id = null; const q = U.normal(iC.value.trim()); if (!q) return sC.classList.add('hidden'); const r = store.estado.clientes.filter(c => U.normal(c.nome + ' ' + c.telefone).includes(q)).slice(0, 6); if (!r.length) return sC.classList.add('hidden'); sC.innerHTML = r.map(c => `<button type="button" data-cli="${c.id}">${icone('clientes')}<span style="flex:1">${esc(c.nome)}</span><span class="muted">${esc(U.telefone(c.telefone))}</span></button>`).join(''); sC.classList.remove('hidden'); });
    iC.addEventListener('blur', () => setTimeout(() => sC.classList.add('hidden'), 150));
    sC.addEventListener('mousedown', e => { const b = e.target.closest('[data-cli]'); if (!b) return; e.preventDefault(); const c = store.estado.clientes.find(x => x.id === b.dataset.cli); st.cliente_id = c.id; st.cliente_nome = c.nome; st.telefone = c.telefone || ''; iC.value = c.nome; $('#pTel').value = U.telefone(c.telefone); sC.classList.add('hidden'); });
    st.itens.forEach(recalcularSeNovo); function recalcularSeNovo(it) { if (novo || !it.sugerido) { const m = it.manual; recalcular(it); it.manual = m; if (!m) it.preco_unit = it.sugerido; it.total = M.r2(it.preco_unit * it.qtd); } }
    renderItens();

    async function salvar(enviar) {
      const nome = st.cliente_nome.trim();
      const itens = st.itens.filter(i => i.descricao.trim());
      if (!nome) { iC.classList.add('invalido'); iC.focus(); U.toast('Informe o cliente', 'erro'); return; }
      if (!itens.length) { U.toast('Adicione ao menos uma peça', 'erro'); return; }
      if (itens.some(i => !(i.qtd > 0) || !(i.preco_unit >= 0))) { U.toast('Confira quantidade e preço das peças', 'erro'); return; }
      const t = totais();
      if (st.entrada > t.total + 0.001) { U.toast('A entrada é maior que o total', 'erro'); return; }
      const btns = d.el.querySelectorAll('.drawer-rodape button'); btns.forEach(b => b.disabled = true);
      try {
        const { cli, tel } = await garantirCliente(nome, st.cliente_id, st.telefone);
        const limpo = itens.map(limparItem);
        const row = Object.assign({}, novo ? (tipo === 'orcamento' ? { status: 'orcamento', posicao: 0 } : { status: 'fila', posicao: maxPos() + 1 }) : pedido, {
          cliente_id: cli.id, cliente_nome: nome, telefone: tel, itens: limpo, subtotal: t.sub, desconto: t.desc, total: t.total,
          entrada: M.r2(st.entrada || 0), horas: Math.round(t.horas * 10000) / 10000, mesas: t.mesas, prazo: st.prazo || null, obs: st.obs || ''
        });
        const salvo = await store.salvar('pedidos', row);
        const ehOrc = salvo.status === 'orcamento';
        U.toast(ehOrc ? `Orçamento #${salvo.numero} salvo` : novo ? `Pedido #${salvo.numero} criado e colocado na fila` : `Pedido #${salvo.numero} salvo`);
        d.fechar();
        if (enviar) window.open(U.linkZap(salvo.telefone, ehOrc ? P.mensagemOrcamento(salvo) : P.mensagemConfirmacao(salvo)), '_blank');
      } catch (e) { btns.forEach(b => b.disabled = false); U.toast('Não salvou: ' + e.message, 'erro'); }
    }
    d.el.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => {
      tipo = b.dataset.tipo; d.el.querySelectorAll('[data-tipo]').forEach(x => x.classList.toggle('on', x === b));
      const h = d.el.querySelector('.drawer-cab h2, .drawer-cab h3, .drawer-titulo'); if (h) h.textContent = tipo === 'orcamento' ? 'Novo orçamento' : 'Novo pedido';
      $('[data-rot-zap]').textContent = rotZap(); $('[data-rot-salvar]').textContent = rotSalvar(); atualizar();
    });
    if ($('#pSalvar')) $('#pSalvar').onclick = () => salvar(false);
    if ($('#pSalvarZap')) $('#pSalvarZap').onclick = () => salvar(true);
    d.el.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { const ok = await P.acao(b.dataset.st, store.estado.pedidos.find(p => p.id === pedido.id)); if (ok) d.fechar(); });
    d.el.querySelectorAll('[data-zap="pronto"]').forEach(b => b.onclick = () => window.open(U.linkZap(pedido.telefone, P.mensagemPronto(pedido)), '_blank'));
    if ($('#pExcluir')) $('#pExcluir').onclick = async () => { if (await U.confirmar({ titulo: `Excluir pedido #${pedido.numero}?`, texto: 'O pedido some do histórico e dos relatórios. Não dá para desfazer.', ok: 'Excluir', perigo: true })) { await store.remover('pedidos', pedido.id); d.fechar(); U.toast('Pedido excluído'); } };
  };

  /* ================= CLIENTES ================= */
  let buscaCli = '';
  SP.views.clientes = {
    titulo: 'Clientes',
    render(el) {
      const e = store.estado, q = U.normal(buscaCli);
      const stats = new Map(); e.pedidos.forEach(p => { if (!venda(p) || !p.cliente_id) return; const s = stats.get(p.cliente_id) || { n: 0, total: 0, ultimo: '' }; s.n++; s.total += Number(p.total) || 0; if (String(p.criado_em) > s.ultimo) s.ultimo = p.criado_em; stats.set(p.cliente_id, s); });
      const lista = e.clientes.filter(c => !q || U.normal(`${c.nome} ${c.telefone}`).includes(q));
      el.innerHTML = `
        <div class="cab"><div><h1>Clientes</h1><p>${e.clientes.length} cliente${e.clientes.length === 1 ? '' : 's'}. São criados automaticamente nos pedidos.</p></div>
          <div class="cab-acoes"><button class="btn pri" id="cNovo">${icone('mais')}<span class="rot">Novo cliente</span></button></div></div>
        <div class="card">
          <div style="padding:14px 16px;border-bottom:1px solid var(--border)"><div class="entrada" style="max-width:340px"><span class="pre">${icone('busca')}</span><input id="cBusca" type="search" placeholder="Buscar cliente" value="${esc(buscaCli)}" style="padding-left:36px"></div></div>
          ${lista.length ? `<div class="tabela-wrap"><table class="t t-cel"><thead><tr><th>Cliente</th><th class="dir">Pedidos</th><th class="dir">Total comprado</th><th data-cel="esconde">Último pedido</th><th></th></tr></thead><tbody>${lista.map(c => { const s = stats.get(c.id) || { n: 0, total: 0, ultimo: '' }; return `<tr class="clic" data-cli="${c.id}"><td><div style="display:flex;align-items:center;gap:10px"><span class="li-ic t-green" style="width:32px;height:32px;border-radius:50%;font-weight:700;font-size:12px">${esc(U.iniciais(c.nome))}</span><div><b>${esc(c.nome)}</b><div class="faint" style="font-size:12px">${esc(U.telefone(c.telefone)) || 'sem telefone'}</div></div></div></td><td class="dir num">${s.n}</td><td class="dir num">${moeda(s.total)}</td><td data-cel="esconde" class="muted">${s.ultimo ? U.dataLonga(s.ultimo) : '—'}</td><td class="acoes">${c.telefone ? `<a class="icon-btn" href="${U.linkZap(c.telefone, `Olá, ${primeiroNome(c.nome)}!`)}" target="_blank" rel="noopener" aria-label="WhatsApp" data-ext>${icone('zap')}</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('clientes', buscaCli ? 'Nenhum cliente encontrado' : 'Nenhum cliente ainda', buscaCli ? 'Tente outro nome.' : 'Ao criar um pedido, o cliente é cadastrado aqui automaticamente.')}
        </div>`;
      el.querySelector('#cNovo').onclick = () => SP.clientes.abrir();
      const bi = el.querySelector('#cBusca'); bi.oninput = () => { buscaCli = bi.value; const pos = bi.selectionStart; this.render(el); const n = el.querySelector('#cBusca'); n.focus(); n.setSelectionRange(pos, pos); };
      el.querySelectorAll('tr[data-cli]').forEach(r => r.onclick = ev => { if (ev.target.closest('[data-ext]')) return; SP.clientes.abrir(store.estado.clientes.find(c => c.id === r.dataset.cli)); });
    }
  };
  SP.clientes = {
    abrir(c) {
      const novo = !c; c = c || { nome: '', telefone: '', email: '', obs: '' };
      const peds = novo ? [] : store.estado.pedidos.filter(p => p.cliente_id === c.id);
      const corpo = `<div class="campos">
        ${U.campo({ id: 'clNome', rotulo: 'Nome', valor: c.nome, modo: 'text', attrs: 'required' })}
        <div class="c2">${U.campo({ id: 'clTel', rotulo: 'WhatsApp', valor: U.telefone(c.telefone), modo: 'tel', ph: '(44) 99999-9999' })}${U.campo({ id: 'clEmail', rotulo: 'E-mail', valor: c.email || '', modo: 'email' })}</div>
        <div class="campo"><label for="clObs">Observações</label><textarea id="clObs">${esc(c.obs || '')}</textarea></div>
        ${novo ? '' : `<div><div class="secao-tit" style="margin-top:8px">${icone('pedidos')}Pedidos (${peds.length})</div>${peds.length ? `<div class="lista">${peds.map(p => `<div class="li" data-ped="${p.id}"><div class="li-txt"><b>#${p.numero} · ${esc(resumoItens(p))}</b><small>${U.dataLonga(p.criado_em)}</small></div><div class="li-dir">${badge(p.status)}<div class="num" style="margin-top:4px">${moeda(p.total)}</div></div></div>`).join('')}</div>` : '<p class="muted">Nenhum pedido ainda.</p>'}</div>`}
      </div>`;
      const rodape = `${novo ? '' : `<button class="btn fantasma perigo esq" id="clExc">${icone('lixo')}Excluir</button><button class="btn" id="clPed">${icone('mais')}Novo pedido</button>`}<button class="btn pri" id="clSalvar">${icone('check')}Salvar</button>`;
      const d = U.drawer({ titulo: novo ? 'Novo cliente' : c.nome, sub: novo ? '' : `${peds.length} pedido${peds.length === 1 ? '' : 's'}`, corpo, rodape });
      const $ = s => d.el.querySelector(s);
      $('#clSalvar').onclick = async () => {
        const nome = $('#clNome').value.trim(); if (!nome) { $('#clNome').classList.add('invalido'); return; }
        try { await store.salvar('clientes', Object.assign({}, novo ? {} : c, { nome, telefone: U.soDigitos($('#clTel').value), email: $('#clEmail').value.trim(), obs: $('#clObs').value })); d.fechar(); U.toast('Cliente salvo'); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); }
      };
      if (!novo) {
        $('#clPed').onclick = () => { d.fechar(true); P.editar(null, { cliente: c }); };
        $('#clExc').onclick = async () => { if (await U.confirmar({ titulo: `Excluir ${c.nome}?`, texto: peds.length ? 'Os pedidos continuam no histórico com o nome do cliente.' : 'O cadastro será removido.', ok: 'Excluir', perigo: true })) { await store.remover('clientes', c.id); d.fechar(); U.toast('Cliente excluído'); } };
        d.el.querySelectorAll('[data-ped]').forEach(x => x.onclick = () => P.editar(store.estado.pedidos.find(p => p.id === x.dataset.ped)));
      }
    }
  };
})();
