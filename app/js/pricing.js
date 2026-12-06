/* Motor de preço e fila — funções puras, sem tela (testadas em testes/motor.test.cjs). */
(function (root) {
  const SP = root.SP = root.SP || {};
  const r2 = v => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  const num = v => (v === null || v === undefined || v === '' || !isFinite(Number(v))) ? 0 : Number(v);

  /* Consumo de uma quantidade q.
     base = { peso_g, horas, mesa_qtd, mesa_peso_g, mesa_horas }
     Sem dados de mesa cheia: cada unidade custa igual (q × unidade, uma impressão por peça).
     Com mesa cheia: mesas completas usam o consumo real da mesa; a sobra é interpolada
     entre "1 unidade" e "mesa cheia". */
  function consumo(base, q) {
    q = Math.max(1, Math.floor(num(q)));
    const g1 = num(base.peso_g), h1 = num(base.horas);
    const N = Math.floor(num(base.mesa_qtd)), gN = num(base.mesa_peso_g), hN = num(base.mesa_horas);
    const temMesa = N >= 2 && gN > 0 && hN > 0;
    if (!temMesa) return { gramas: g1 * q, horas: h1 * q, mesas: q, lote: false };
    const parcial = (r, v1, vN) => {
      if (r <= 0) return 0;
      if (v1 <= 0) return vN / N * r;           // sem medida de 1 unidade: proporcional
      return v1 + (vN - v1) * (r - 1) / (N - 1);
    };
    const cheias = Math.floor(q / N), resto = q % N;
    return {
      gramas: cheias * gN + parcial(resto, g1, gN),
      horas: cheias * hN + parcial(resto, h1, hN),
      mesas: cheias + (resto ? 1 : 0),
      lote: true
    };
  }

  /* Custos e preço de uma quantidade.
     p (base de custos) = { custoFilamentoKg, energiaH, depreciacaoH, trabalhoH, preparoMesa, markup }
     opc = { trabalhoH, markup, extras (por unidade) } sobrepõem a base quando informados. */
  function calcular(base, q, p, opc) {
    opc = opc || {};
    q = Math.max(1, Math.floor(num(q)));
    const c = consumo(base, q);
    const trabalhoH = opc.trabalhoH !== undefined && opc.trabalhoH !== '' && opc.trabalhoH !== null ? num(opc.trabalhoH) : num(p.trabalhoH);
    const markup = opc.markup !== undefined && opc.markup !== '' && opc.markup !== null ? num(opc.markup) : num(p.markup);
    const extrasUn = opc.extras !== undefined ? num(opc.extras) : num(base.extras);
    const parcelas = {
      filamento: r2(c.gramas / 1000 * num(p.custoFilamentoKg)),
      energia: r2(c.horas * num(p.energiaH)),
      depreciacao: r2(c.horas * num(p.depreciacaoH)),
      trabalho: r2(c.horas * trabalhoH),
      preparo: r2(c.mesas * num(p.preparoMesa)),
      extras: r2(extrasUn * q)
    };
    const custo = r2(Object.values(parcelas).reduce((a, b) => a + b, 0));
    const precoLote = r2(custo * (1 + markup / 100));
    const unitario = r2(precoLote / q);
    const total = r2(unitario * q);
    return {
      q, gramas: c.gramas, horas: c.horas, mesas: c.mesas, lote: c.lote,
      parcelas, custo, markup, unitario, total, lucro: r2(total - custo),
      custoUnit: r2(custo / q)
    };
  }

  /* Tabela de preço por quantidade, com economia em relação a 1 unidade. */
  function tabela(base, p, opc, extra) {
    const N = Math.floor(num(base.mesa_qtd));
    const qs = new Set([1, 5, 10, 20, 50]);
    if (N >= 2) { qs.add(N); qs.add(N * 2); }
    if (extra) qs.add(Math.floor(extra));
    const um = calcular(base, 1, p, opc);
    return [...qs].filter(q => q >= 1).sort((a, b) => a - b).map(q => {
      const c = calcular(base, q, p, opc);
      return Object.assign(c, { economia: um.unitario > 0 ? Math.max(0, 1 - c.unitario / um.unitario) : 0 });
    });
  }

  /* Previsão da fila. pedidos: lista completa; cfg = { impressoras, horasDia }.
     Retorna Map id → { inicio, fim (Date), restante (h), impressora, atrasado }. */
  function preverFila(pedidos, cfg, agora) {
    agora = agora ? new Date(agora) : new Date();
    const n = Math.max(1, Math.floor(num(cfg.impressoras) || 1));
    const hDia = Math.min(24, Math.max(1, num(cfg.horasDia) || 24));
    const fator = 24 / hDia; // horas de calendário por hora de impressão
    const livre = Array(n).fill(0);  // horas de impressão até cada impressora liberar
    const out = new Map();
    const paraData = h => new Date(agora.getTime() + h * fator * 3600e3);
    const imprimindo = pedidos.filter(x => x.status === 'imprimindo')
      .sort((a, b) => String(a.iniciado_em || '').localeCompare(String(b.iniciado_em || '')));
    const fila = pedidos.filter(x => x.status === 'fila').sort((a, b) => num(a.posicao) - num(b.posicao));
    const alocar = (pd, inicioMin, restante) => {
      let i = 0; for (let k = 1; k < n; k++) if (livre[k] < livre[i]) i = k;
      const ini = Math.max(livre[i], inicioMin);
      livre[i] = ini + restante;
      return { i, ini, fim: livre[i] };
    };
    imprimindo.forEach(pd => {
      const dec = pd.iniciado_em ? (agora - new Date(pd.iniciado_em)) / 3600e3 : 0;
      const restante = Math.max(0, num(pd.horas) - dec);
      const a = alocar(pd, 0, restante);
      out.set(pd.id, { inicio: pd.iniciado_em ? new Date(pd.iniciado_em) : agora, fim: new Date(agora.getTime() + restante * 3600e3), restante, progresso: num(pd.horas) > 0 ? Math.min(1, dec / num(pd.horas)) : 0, impressora: a.i + 1 });
      livre[a.i] = restante * (1 / fator); // a impressão em curso corre em tempo real
    });
    fila.forEach(pd => {
      const a = alocar(pd, 0, num(pd.horas));
      out.set(pd.id, { inicio: paraData(a.ini), fim: paraData(a.fim), restante: num(pd.horas), impressora: a.i + 1 });
    });
    out.forEach((v, id) => {
      const pd = pedidos.find(x => x.id === id);
      if (pd && pd.prazo) {
        const lim = new Date(pd.prazo + 'T23:59:59');
        v.atrasado = v.fim > lim;
      }
    });
    return { mapa: out, liberaEm: paraData(Math.max(...livre)) };
  }

  SP.motor = { r2, num, consumo, calcular, tabela, preverFila };
  if (typeof module !== 'undefined') module.exports = SP.motor;
})(typeof window !== 'undefined' ? window : globalThis);
