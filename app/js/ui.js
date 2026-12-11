/* Utilitários de formato e componentes de interface (ícones, toast, confirmação, drawer). */
(function () {
  const SP = window.SP = window.SP || {};
  const P = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    pedidos: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
    catalogo: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    clientes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    config: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    mais: '<path d="M12 5v14M5 12h14"/>', busca: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    impressora: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', checkc: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    entrega: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>', cima: '<path d="m18 15-6-6-6 6"/>', baixo: '<path d="m6 9 6 6 6-6"/>', dir: '<path d="m9 18 6-6-6-6"/>',
    relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    lua: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    editar: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z"/>',
    lixo: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    camadas: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    dinheiro: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    carteira: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    nuvem: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    zap: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>', copiar: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    peso: '<circle cx="12" cy="5" r="3"/><path d="M6.5 8a2 2 0 0 0-1.9 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.93-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z"/>',
    tendencia: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>', voltar: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    chave: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>', loja: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20v3a2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-2-2Z"/>'
  };
  const icone = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  const marca = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#f4f4f4" d="M6 4h50l22 22H26v42L6 50z"/><path fill="#a6a6a6" d="M34 32h44l18 17H52z"/><path fill="#6f6f6f" d="M26 68l26-19v44z"/><path fill="#1d1d1d" d="M52 49h44L52 93z"/></svg>';

  const nf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const moeda = v => nf.format(Number(v) || 0);
  const numero = (v, d = 0) => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const horas = h => { h = Number(h) || 0; const t = Math.round(h * 60); const hh = Math.floor(t / 60), mm = t % 60; return hh && mm ? `${hh}h${String(mm).padStart(2, '0')}` : hh ? `${hh}h` : `${mm}min`; };
  const gramas = g => (Number(g) || 0) >= 1000 ? numero(g / 1000, 2) + ' kg' : numero(g, Number(g) % 1 ? 1 : 0) + ' g';
  /* "1.234,56" → 1234.56; aceita ponto decimal quando não há vírgula */
  const lerNum = s => { if (s === null || s === undefined) return null; s = String(s).trim().replace(/[R$\s%g]/gi, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = Number(s); return isFinite(n) ? n : NaN; };
  /* "1:30", "1h30", "1,5", "90min" → horas decimais */
  const lerHoras = s => { if (s === null || s === undefined) return null; s = String(s).trim().toLowerCase(); if (!s) return null;
    let m = s.match(/^(\d+)\s*[:h]\s*(\d{1,2})?\s*(m|min)?$/); if (m) return Number(m[1]) + Number(m[2] || 0) / 60;
    m = s.match(/^(\d+)\s*(m|min)$/); if (m) return Number(m[1]) / 60;
    const n = lerNum(s); return n; };
  const fmtCampoNum = (v, d = 2) => v === null || v === undefined || v === '' ? '' : (Number(v)).toLocaleString('pt-BR', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: d });
  const fmtCampoHoras = v => { if (v === null || v === undefined || v === '') return ''; const t = Math.round(Number(v) * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const semana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const data = d => { if (!d) return ''; d = typeof d === 'string' && d.length === 10 ? new Date(d + 'T12:00:00') : new Date(d); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const dataLonga = d => { if (!d) return ''; d = typeof d === 'string' && d.length === 10 ? new Date(d + 'T12:00:00') : new Date(d); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
  const previsao = d => { if (!d) return ''; const hoje = new Date(); const dd = new Date(d); const dia = new Date(dd).setHours(0, 0, 0, 0), h0 = new Date(hoje).setHours(0, 0, 0, 0); const dif = Math.round((dia - h0) / 864e5); const hora = dd.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (dif === 0) return `hoje ${hora}`; if (dif === 1) return `amanhã ${hora}`; if (dif > 1 && dif < 7) return `${semana[dd.getDay()]} ${hora}`; return `${data(dd)} ${hora}`; };
  const hojeISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const soDigitos = s => String(s || '').replace(/\D/g, '');
  const telefone = s => { const d = soDigitos(s).replace(/^55(?=\d{10,11}$)/, ''); if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`; return s || ''; };
  // Celular: wa.me (abre o app). Computador: WhatsApp Web — o WhatsApp do Windows aberto por link troca emojis por "�".
  const ehCelular = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ''));
  const linkZap = (tel, msg) => { let d = soDigitos(tel); if (d && d.length <= 11) d = '55' + d; return ehCelular() ? `https://wa.me/${d}?text=${encodeURIComponent(msg)}` : `https://web.whatsapp.com/send?${d ? 'phone=' + d + '&' : ''}text=${encodeURIComponent(msg)}`; };
  // Abre a conversa e deixa a mensagem copiada (plano B: colar com Ctrl+V)
  const enviarZap = (tel, msg) => { window.open(linkZap(tel, msg), '_blank'); copiar(msg).then(ok => { if (ok && !ehCelular()) toast('Mensagem também copiada — se precisar, cole com Ctrl+V', 'ok'); }); };
  const iniciais = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  const normal = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* Toast */
  function toast(msg, tipo) {
    let box = document.querySelector('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + (tipo || ''); t.innerHTML = icone(tipo === 'erro' ? 'alerta' : 'checkc') + `<span>${esc(msg)}</span>`;
    box.appendChild(t); setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, tipo === 'erro' ? 5200 : 2800);
  }
  /* Confirmação própria (sem diálogo nativo do navegador) */
  function confirmar({ titulo, texto, ok = 'Confirmar', perigo = false, cancelar = 'Cancelar' }) {
    return new Promise(res => {
      const veu = document.createElement('div'); veu.className = 'veu alto';
      const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'alertdialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = `<h3>${esc(titulo)}</h3><p>${esc(texto || '')}</p><div class="acoes"><button class="btn" data-r="0">${esc(cancelar)}</button><button class="btn ${perigo ? 'perigo cheio' : 'pri'}" data-r="1">${esc(ok)}</button></div>`;
      const fim = v => { veu.remove(); m.remove(); document.removeEventListener('keydown', tecla); res(v); };
      const tecla = e => { if (e.key === 'Escape') fim(false); };
      m.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) fim(b.dataset.r === '1'); });
      veu.addEventListener('click', () => fim(false)); document.addEventListener('keydown', tecla);
      document.body.append(veu, m); m.querySelector('[data-r="1"]').focus();
    });
  }
  /* Drawer lateral. Retorna { el, fechar } */
  let drawerAtual = null;
  function drawer({ titulo, sub, corpo, rodape, largo, aoFechar }) {
    if (drawerAtual) drawerAtual.fechar(true);
    const veu = document.createElement('div'); veu.className = 'veu';
    const d = document.createElement('aside'); d.className = 'drawer' + (largo ? ' largo' : ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', titulo);
    d.innerHTML = `<div class="drawer-cab"><span class="alca" aria-hidden="true"></span><div><h2>${esc(titulo)}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}</div><button class="icon-btn" data-fechar aria-label="Fechar">${icone('x')}</button></div><div class="drawer-corpo">${corpo}</div>${rodape ? `<div class="drawer-rodape">${rodape}</div>` : ''}`;
    const tecla = e => { if (e.key === 'Escape' && !document.querySelector('.modal')) api.fechar(); };
    const api = { el: d, fechar(silencioso) { veu.remove(); d.remove(); document.removeEventListener('keydown', tecla); document.body.style.overflow = ''; drawerAtual = null; if (!silencioso && aoFechar) aoFechar(); } };
    veu.addEventListener('click', () => api.fechar()); d.querySelector('[data-fechar]').addEventListener('click', () => api.fechar());
    // Celular: arrastar o cabeçalho para baixo fecha a folha (gesto do iOS)
    const cab = d.querySelector('.drawer-cab'); let y0 = null, dy = 0;
    cab.addEventListener('touchstart', e => { if (!matchMedia('(max-width: 860px)').matches) return; y0 = e.touches[0].clientY; dy = 0; d.style.animation = 'none'; d.style.transition = 'none'; }, { passive: true });
    cab.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); d.style.transform = `translateY(${dy}px)`; }, { passive: true });
    cab.addEventListener('touchend', () => { if (y0 === null) return; y0 = null; d.style.transition = 'transform .28s cubic-bezier(.2,.9,.25,1)';
      if (dy > 110) { d.style.transform = 'translateY(100%)'; setTimeout(() => api.fechar(), 240); } else d.style.transform = 'none'; });
    document.addEventListener('keydown', tecla); document.body.append(veu, d); document.body.style.overflow = 'hidden';
    drawerAtual = api; setTimeout(() => { const f = d.querySelector('input:not([type=hidden]):not([readonly]), select, textarea'); if (f && !d.contains(document.activeElement) && matchMedia('(min-width: 861px)').matches) f.focus(); }, 60);
    return api;
  }
  /* Campo padronizado */
  function campo({ id, rotulo, valor = '', pre, suf, dica, tipo = 'text', modo = 'decimal', attrs = '', ph = '' }) {
    const cls = 'entrada' + (pre ? ' com-pre' : '') + (suf ? ' com-suf' : '');
    const im = tipo === 'text' && modo ? ` inputmode="${modo}"` : '';
    // Exemplo nunca pode parecer valor digitado: "ex. 125,5", "opcional"; vazio = espaço (ativa :placeholder-shown)
    ph = !ph ? ' ' : /^0([,.]0+)?$/.test(ph) ? 'opcional' : /^[\d(@]/.test(ph) ? 'ex. ' + ph : ph;
    return `<div class="campo"><label for="${id}">${esc(rotulo)}</label><div class="${cls}">${pre ? `<span class="pre">${pre}</span>` : ''}<input id="${id}" name="${id}" type="${tipo}"${im} value="${esc(valor)}" placeholder="${esc(ph)}" autocomplete="off" ${attrs}>${suf ? `<span class="suf">${suf}</span>` : ''}</div>${dica ? `<span class="dica">${dica}</span>` : ''}</div>`;
  }
  const baixar = (nome, conteudo, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo || 'application/json' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const copiar = async txt => { try { await navigator.clipboard.writeText(txt); return true; } catch (_) { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } };

  SP.ui = { icone, marca, moeda, numero, horas, gramas, lerNum, lerHoras, fmtCampoNum, fmtCampoHoras, esc, uid, data, dataLonga, previsao, hojeISO, soDigitos, telefone, linkZap, enviarZap, iniciais, normal, toast, confirmar, drawer, campo, baixar, copiar };
})();
