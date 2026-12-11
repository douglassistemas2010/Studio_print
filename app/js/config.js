/* Configurações: empresa, base de custos, produção, aparência, conexão e dados. */
(function () {
  const SP = window.SP; const U = SP.ui, store = SP.store; const { icone, esc, moeda } = U;
  SP.views.config = {
    titulo: 'Configurações',
    render(el) {
      const cfg = store.cfg, e = store.estado, nuvem = e.modo === 'nuvem', tema = store.tema();
      const leg = store.legado();
      const temLegado = !!(leg.parametros || (leg.referencias && leg.referencias.length) || leg.itens.length);
      const locais = ['catalogo', 'clientes', 'pedidos'].reduce((s, t) => s + (JSON.parse(localStorage.getItem('sp2.local.' + t) || '[]').length), 0);
      const card = (tit, sub, corpo, id) => `<div class="card" ${id ? `id="${id}"` : ''}><div class="card-cab"><div><h2>${tit}</h2><div class="sub">${sub}</div></div></div><div class="card-corpo">${corpo}</div></div>`;
      el.innerHTML = `
        <div class="cab"><div><h1>Configurações</h1><p>Valem para todos os aparelhos conectados à loja.</p></div></div>
        <div class="grade g-2">
          <div class="grade">
            ${card('Base de custos', 'Usada em todos os cálculos e pedidos novos', `<form id="fBase" class="campos">
              <div class="c2">${U.campo({ id: 'bFil', rotulo: 'Filamento (1 kg)', pre: 'R$', valor: U.fmtCampoNum(cfg.custoFilamentoKg), ph: '120,00' })}${U.campo({ id: 'bMk', rotulo: 'Markup padrão', suf: '%', valor: U.fmtCampoNum(cfg.markup), ph: '100', dica: '100% dobra o custo.' })}</div>
              <div class="c3">${U.campo({ id: 'bEn', rotulo: 'Energia/hora', pre: 'R$', valor: U.fmtCampoNum(cfg.energiaH), ph: '0,50' })}${U.campo({ id: 'bDep', rotulo: 'Desgaste/hora', pre: 'R$', valor: U.fmtCampoNum(cfg.depreciacaoH), ph: '2,00' })}${U.campo({ id: 'bTr', rotulo: 'Trabalho/hora', pre: 'R$', valor: U.fmtCampoNum(cfg.trabalhoH), ph: '5,00' })}</div>
              ${U.campo({ id: 'bPrep', rotulo: 'Preparo por mesa', pre: 'R$', valor: U.fmtCampoNum(cfg.preparoMesa), ph: '0,00', dica: 'Limpar a mesa, retirar as peças, acabamento rápido. Cobrado uma vez por impressão — é o que deixa a mesa cheia mais barata por peça.' })}
              <div><button class="btn pri">${icone('check')}Salvar base de custos</button></div></form>`)}
            ${card('Produção', 'Para prever quando cada pedido fica pronto', `<form id="fProd" class="campos">
              <div class="c2">${U.campo({ id: 'prImp', rotulo: 'Impressoras', suf: 'un', modo: 'numeric', valor: cfg.impressoras })}${U.campo({ id: 'prHd', rotulo: 'Horas imprimindo por dia', suf: 'h', modo: 'numeric', valor: cfg.horasDia, dica: '24 se imprime direto, inclusive à noite.' })}</div>
              <div><button class="btn pri">${icone('check')}Salvar produção</button></div></form>`)}
          </div>
          <div class="grade">
            ${card('Empresa', 'Aparece no menu e nas mensagens', `<form id="fEmp" class="campos">
              ${U.campo({ id: 'eNome', rotulo: 'Nome', valor: e.empresa.nome, modo: 'text' })}
              <div class="c2">${U.campo({ id: 'eZap', rotulo: 'WhatsApp da loja', valor: U.telefone(cfg.whatsapp), modo: 'tel' })}${U.campo({ id: 'eInsta', rotulo: 'Instagram', valor: cfg.instagram, modo: 'text', ph: '@studioprint' })}</div>
              <div><button class="btn pri">${icone('check')}Salvar</button></div></form>`)}
            ${card('Orçamento no WhatsApp', 'Entra no fim de toda mensagem de orçamento', `<form id="fOrc" class="campos">
              <div class="c2">${U.campo({ id: 'oPag', rotulo: 'Pagamento', valor: cfg.orcPagamento || '', modo: 'text', ph: 'Pix ou dinheiro', dica: 'Vazio = não mostra.' })}${U.campo({ id: 'oVal', rotulo: 'Validade', suf: 'dias', modo: 'numeric', valor: cfg.orcValidade || '', ph: '7', dica: 'Vazio = não mostra.' })}</div>
              <div class="campo"><label for="oFrase">Frase depois do obrigado</label><textarea id="oFrase" rows="2" placeholder="Uma frase da marca (opcional)">${esc(cfg.orcFrase || '')}</textarea></div>
              <div><button class="btn pri">${icone('check')}Salvar</button></div></form>`)}
            ${card('Aparência', 'Só neste aparelho', `<div class="escolha"><button data-escolha-tema="claro" class="${tema === 'claro' ? 'on' : ''}">${icone('sol')}Claro</button><button data-escolha-tema="escuro" class="${tema === 'escuro' ? 'on' : ''}">${icone('lua')}Escuro</button></div>`)}
            ${card('Conexão', nuvem ? 'Dados sincronizados entre aparelhos' : 'Dados guardados só neste navegador', `
              <div class="aviso ${nuvem ? 't-green' : 't-amber'}" style="margin-bottom:14px">${icone(nuvem ? 'nuvem' : 'alerta')}<span>${nuvem ? 'Conectado à nuvem. Celular e computador veem os mesmos pedidos.' : 'Modo local: se limpar o navegador, os dados somem. Faça backup ou conecte à nuvem.'}</span></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${nuvem ? `<button class="btn" id="cxLink">${icone('copiar')}Copiar link para outro aparelho</button>${locais ? `<button class="btn" id="cxSubir">${icone('upload')}Enviar dados locais (${locais})</button>` : ''}<button class="btn perigo" id="cxSair">${icone('sair')}Desconectar aparelho</button>`
                : store.configurado() ? `<button class="btn pri" id="cxConectar">${icone('chave')}Conectar à nuvem</button>` : '<span class="muted">Nuvem ainda não configurada.</span>'}
              </div>`)}
            ${card('Dados', 'Backup e importação', `<div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn" id="dExp">${icone('download')}Baixar backup</button>
              <label class="btn" for="dImp">${icone('upload')}Restaurar backup</label><input id="dImp" type="file" accept=".json,application/json" class="sr">
              ${temLegado ? `<button class="btn" id="dLeg">${icone('voltar')}Trazer do app antigo</button>` : ''}
            </div>${temLegado ? `<p class="muted" style="margin:12px 0 0;font-size:12.5px">App antigo neste navegador: ${leg.referencias ? leg.referencias.length + ' peças' : 'sem catálogo'}${leg.parametros ? ', base de custos' : ''}${leg.itens.length ? `, ${leg.itens.length} cálculos salvos` : ''}. Os dados antigos continuam intactos no app antigo.</p>` : ''}`)}
          </div>
        </div>`;
      const $ = s => el.querySelector(s);
      const nums = (pares) => { const out = {}; for (const [id, k, int] of pares) { const inp = $('#' + id); const v = U.lerNum(inp.value); const ok = v === null || (v >= 0 && isFinite(v)); inp.classList.toggle('invalido', !ok); if (!ok) return null; out[k] = v === null ? 0 : int ? Math.floor(v) : v; } return out; };
      $('#fBase').onsubmit = async ev => { ev.preventDefault(); const v = nums([['bFil', 'custoFilamentoKg'], ['bMk', 'markup'], ['bEn', 'energiaH'], ['bDep', 'depreciacaoH'], ['bTr', 'trabalhoH'], ['bPrep', 'preparoMesa']]); if (!v) return U.toast('Há um valor inválido', 'erro'); try { await store.salvarConfig(v); U.toast('Base de custos salva'); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); } };
      $('#fProd').onsubmit = async ev => { ev.preventDefault(); const v = nums([['prImp', 'impressoras', 1], ['prHd', 'horasDia']]); if (!v || v.impressoras < 1 || v.horasDia < 1 || v.horasDia > 24) return U.toast('Impressoras ≥ 1 e horas entre 1 e 24', 'erro'); try { await store.salvarConfig(v); U.toast('Produção salva'); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); } };
      $('#fEmp').onsubmit = async ev => { ev.preventDefault(); const nome = $('#eNome').value.trim(); if (!nome) return $('#eNome').classList.add('invalido'); try { await store.salvarConfig({ whatsapp: U.soDigitos($('#eZap').value), instagram: $('#eInsta').value.trim() }); if (nome !== e.empresa.nome) { await store.salvarNomeEmpresa(nome); location.reload(); } U.toast('Empresa salva'); } catch (er) { U.toast('Não salvou: ' + er.message, 'erro'); } };
      $('#fOrc').onsubmit = async ev => { ev.preventDefault(); const v = U.lerNum($('#oVal').value); if (v !== null && !(v >= 0)) return $('#oVal').classList.add('invalido'); try { await store.salvarConfig({ orcPagamento: $('#oPag').value.trim(), orcValidade: v === null ? 0 : Math.floor(v), orcFrase: $('#oFrase').value.trim() }); U.toast('Orçamento salvo'); } catch (e) { U.toast('Não salvou: ' + e.message, 'erro'); } };
      el.querySelectorAll('[data-escolha-tema]').forEach(b => b.onclick = () => { store.definirTema(b.dataset.escolhaTema); location.reload(); });
      $('#dExp').onclick = () => U.baixar(`studio-print-backup-${U.hojeISO()}.json`, JSON.stringify(store.backup(), null, 2));
      $('#dImp').onchange = async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; let b; try { b = JSON.parse(await f.text()); } catch (_) { return U.toast('Arquivo inválido', 'erro'); } if (!await U.confirmar({ titulo: 'Restaurar backup?', texto: 'Os dados do arquivo serão somados aos atuais. Peças com código já existente são mantidas como estão.', ok: 'Restaurar' })) return; try { const t = await store.restaurar(b); U.toast(t === 'legado' ? 'Backup do app antigo importado' : 'Backup restaurado'); } catch (e) { U.toast('Falha: ' + e.message, 'erro'); } };
      if ($('#dLeg')) $('#dLeg').onclick = async () => { if (!await U.confirmar({ titulo: 'Trazer do app antigo?', texto: 'Peças novas são adicionadas. Peças com o mesmo código recebem o preço, peso e tempo do app antigo deste aparelho. A base de custos também é trazida. Nada é apagado.', ok: 'Trazer dados' })) return; try { const r = await store.importarLegado(store.legado(), true); U.toast(`Trazido: ${r.catalogo.novos} peças novas, ${r.catalogo.atualizados || 0} atualizadas${r.parametros ? ', base de custos' : ''}${r.calculos ? `, ${r.calculos} cálculos` : ''}`); } catch (e) { U.toast('Falha: ' + e.message, 'erro'); } };
      if ($('#cxLink')) $('#cxLink').onclick = async () => { const link = `${location.origin}${location.pathname}#chave=${encodeURIComponent(store.chave())}`; U.toast(await U.copiar(link) ? 'Link copiado. Abra no outro aparelho — e não compartilhe com clientes.' : 'Não foi possível copiar', 'ok'); };
      if ($('#cxSair')) $('#cxSair').onclick = async () => { if (await U.confirmar({ titulo: 'Desconectar este aparelho?', texto: 'Os dados continuam na nuvem. Para voltar, use o link de acesso.', ok: 'Desconectar', perigo: true })) { store.desconectar(); location.hash = ''; location.reload(); } };
      if ($('#cxConectar')) $('#cxConectar').onclick = () => { store.desconectar(); location.hash = ''; location.reload(); };
      if ($('#cxSubir')) $('#cxSubir').onclick = async () => {
        if (!await U.confirmar({ titulo: 'Enviar dados locais para a nuvem?', texto: 'Clientes, catálogo e pedidos guardados neste navegador serão somados aos da nuvem.', ok: 'Enviar' })) return;
        try { const loc = t => JSON.parse(localStorage.getItem('sp2.local.' + t) || '[]');
          const cl = loc('clientes'), pd = loc('pedidos'), ct = loc('catalogo');
          if (cl.length) await store.salvarVarios('clientes', cl);
          if (ct.length) await store.importarCatalogo(ct.map(({ id, ...r }) => r));
          if (pd.length) await store.salvarVarios('pedidos', pd.map(({ numero, ...r }) => r));
          ['clientes', 'pedidos', 'catalogo', 'calculos', 'empresa'].forEach(t => localStorage.removeItem('sp2.local.' + t));
          U.toast('Dados enviados para a nuvem'); } catch (e) { U.toast('Falha: ' + e.message, 'erro'); }
      };
    }
  };
})();
