/* Representantes Top Ultra — regras de preço e comissão.
   Todos os números de negócio ficam aqui no topo: mudar um preço ou percentual é trocar um número. */
(function (root) {
  'use strict';

  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const mais3 = n => r2(n * 1.03); // embalagem menor: 3% mais cara

  /* Preços em R$ por litro, por embalagem (litros).
     rev: [pedido a partir de R$ 50 mil, pedido de R$ 20 mil a 49.999,99]  — tabela do contrato
     fin: preço sugerido ao consumidor final (embalagem maior = sugerido; menor = +3%)
     com: % de comissão na revenda */
  const PRODUTOS = [
    { id: 'top-ultra',   nome: 'Top Ultra',         com: 10, emb: {
        20: { rev: [110.00, 121.00], fin: 160.00, min: 150.00 },
        5:  { rev: [123.00, 135.30], fin: mais3(160), min: mais3(150) } } },
    { id: 'bionp',       nome: 'BioNP',             com: 10, emb: {
        5:  { rev: [140.00, 154.00], fin: 210.00 } } },
    { id: 'correntao',   nome: 'Correntão Químico', com: 10, emb: {
        20: { rev: [115.00, 126.50], fin: 160.00 },
        5:  { rev: [128.00, 140.80], fin: mais3(160) } } },
    { id: 'power-drone', nome: 'Power Drone',       com: 10, emb: {
        5:  { rev: [100.00, 110.00], fin: 170.00 },
        1:  { rev: [110.00, 121.00], fin: mais3(170) } } },
    { id: 'top-fix',     nome: 'Top Fix',           com: 10, emb: {
        20: { rev: [12.50, 13.75], fin: 25.00 },
        5:  { rev: [14.00, 15.40], fin: mais3(25) } } },
    { id: 'top-drop',    nome: 'Top Drop',          com: 10, emb: {
        5:  { rev: [54.00, 59.40], fin: 85.00 },
        1:  { rev: [58.00, 63.80], fin: mais3(85) } } },
    { id: 'biotop',      nome: 'Biotop',            com: 10, emb: {
        5:  { rev: [140.00, 154.00], fin: 185.00 } } },
    { id: 'biotop-meta', nome: 'Biotop Meta',       com: 10, emb: {
        5:  { rev: [95.00, 104.50], fin: 120.00 } } },
    { id: 'top-amino',   nome: 'Top Amino',         com: 5,  emb: {
        5:  { rev: [mais3(25.00), mais3(27.50)], fin: 32.00 } } },   // contrato só tinha 20 L: 5 L = +3%
    { id: 'top-full',    nome: 'Top Full',          com: 5,  emb: {
        5:  { rev: [58.00, 63.80], fin: 78.00 } } },
  ];

  const REGRAS = {
    revenda: {
      faixaCheia: 50000,          // a partir daqui: 1ª coluna
      pedidoMinimo: 20000,
      avisoAPartirDe: 40000,      // mostra "faltam R$ X para a faixa de 50 mil"
      topFixSozinhoCom: 5,        // pedido só de Top Fix: frete por volume, comissão menor
      pagamentos: [
        { id: 'vista', nome: 'À vista', desconto: 5 },
        { id: '30', nome: '30 dias' }, { id: '60', nome: '60 dias' }, { id: '90', nome: '90 dias' },
        { id: '120', nome: '120 dias' }, { id: '30/60/90/120', nome: '30/60/90/120' },
      ],
    },
    final: {
      comissao: 10,               // % sobre o valor até o preço sugerido
      excedente: 50,              // % do que passar do sugerido vai para o representante
      pedidoKit: 2000,            // abaixo disso: frete e Top Ultra sem desconto
      freteKit: 300,
      pagamentos: [
        { id: 'pix', nome: 'Pix à vista', desconto: 5 },
        { id: 'link3x', nome: 'Link de pagamento 3x' },
      ],
    },
  };

  const porId = id => PRODUTOS.find(p => p.id === id);
  const embalagens = p => Object.keys(p.emb).map(Number).sort((a, b) => b - a);
  const brl = n => (+n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  /* entrada: { tipo:'revenda'|'final', pagamento:'vista'|'30'|...|'pix'|'link3x', itens:[{produto, emb, qtd, precoL?}] }
     qtd = número de embalagens. precoL = preço por litro digitado (só no consumidor final). */
  function calcular(entrada) {
    const tipo = entrada.tipo === 'final' ? 'final' : 'revenda';
    const R = REGRAS[tipo];
    const erros = [], avisos = [], linhas = [];

    for (const it of entrada.itens || []) {
      const p = porId(it.produto), e = p && p.emb[it.emb];
      if (!e) { erros.push('Produto ou embalagem inválidos.'); continue; }
      const qtd = Number(it.qtd);
      if (!(qtd > 0) || !Number.isInteger(qtd)) { erros.push(`${p.nome}: quantidade em embalagens inteiras.`); continue; }
      linhas.push({ produto: p.id, nome: p.nome, emb: Number(it.emb), qtd, litros: qtd * it.emb, e, digitado: Number(it.precoL), com: p.com });
    }

    const pg = R.pagamentos.find(x => x.id === entrada.pagamento) || null;
    if (linhas.length && !pg) erros.push('Escolha a forma de pagamento.');
    const desc = pg?.desconto || 0;
    let faixa = null, frete = 0;

    if (tipo === 'revenda') {
      const base1 = r2(linhas.reduce((a, l) => a + l.litros * l.e.rev[0], 0));
      const base2 = r2(linhas.reduce((a, l) => a + l.litros * l.e.rev[1], 0));
      faixa = base1 >= R.faixaCheia ? 1 : 2;
      for (const l of linhas) { l.precoL = l.e.rev[faixa - 1]; l.ref = l.precoL; }
      if (linhas.length && faixa === 2) {
        const falta = r2(R.faixaCheia - base1), gal = Math.ceil(falta / (20 * 110));
        if (base2 < R.pedidoMinimo) erros.push(`Pedido mínimo de revenda: ${brl(R.pedidoMinimo)}. Faltam ${brl(R.pedidoMinimo - base2)}.`);
        else if (base2 >= R.faixaCheia) avisos.push({ forte: true, txt: `Este pedido sai por ${brl(base2)}. Completando até ${brl(R.faixaCheia)} na tabela cheia (faltam ${brl(falta)}), o cliente paga menos e leva mais. Ex.: + ${gal} galão(ões) de Top Ultra 20 L.` });
        else if (base1 >= R.avisoAPartirDe) avisos.push({ forte: false, txt: `Faltam ${brl(falta)} para a faixa de R$ 50 mil, com preço cerca de 9% menor em todos os produtos. Ex.: + ${gal} galão(ões) de Top Ultra 20 L.` });
      }
    } else {
      // preço de cada linha: o digitado, ou o sugerido
      for (const l of linhas) { l.ref = l.e.fin; l.precoL = l.digitado > 0 ? r2(l.digitado) : l.ref; }
      const bruto = linhas.reduce((a, l) => a + l.litros * l.precoL, 0);
      const kit = bruto < R.pedidoKit;
      for (const l of linhas) {
        l.minimo = (!kit && l.e.min) ? l.e.min : l.ref;   // Top Ultra pode baixar só em pedido ≥ R$ 2.000
        if (l.precoL < l.minimo - 0.004) {
          l.abaixo = true;
          erros.push(l.e.min && kit
            ? `${l.nome} ${l.emb} L: em pedido abaixo de ${brl(R.pedidoKit)} o preço mínimo é ${brl(l.ref)}/L.`
            : `${l.nome} ${l.emb} L: preço mínimo ${brl(l.minimo)}/L.`);
        }
      }
      if (linhas.length && kit) frete = R.freteKit;
    }

    // totais e comissão (desconto à vista/Pix vale sobre tudo, inclusive o excedente)
    const soTopFix = linhas.length > 0 && linhas.every(l => l.produto === 'top-fix');
    let totalProdutos = 0, totalPago = 0, comissao = 0, excedente = 0;
    for (const l of linhas) {
      const f = 1 - desc / 100;
      l.total = r2(l.litros * l.precoL);
      l.totalPago = r2(l.total * f);
      if (tipo === 'revenda') {
        l.comissaoPct = soTopFix ? R.topFixSozinhoCom : l.com;
        l.comissao = r2(l.totalPago * l.comissaoPct / 100);
      } else {
        const ate = l.litros * Math.min(l.precoL, l.ref), acima = l.litros * Math.max(l.precoL - l.ref, 0);
        l.excedente = r2(acima * f);
        l.comissao = r2(ate * f * R.comissao / 100 + l.excedente * R.excedente / 100);
        l.comissaoPct = l.totalPago > 0 ? r2(l.comissao / l.totalPago * 100) : 0;
        excedente += l.excedente;
      }
      totalProdutos += l.total; totalPago += l.totalPago; comissao += l.comissao;
      delete l.e; delete l.digitado;
    }
    totalProdutos = r2(totalProdutos); totalPago = r2(totalPago); comissao = r2(comissao);
    if (tipo === 'revenda' && soTopFix) avisos.push({ forte: false, txt: 'Pedido só de Top Fix: frete por volume e comissão de 5%.' });

    return {
      tipo, faixa, pagamento: pg, itens: linhas,
      totalProdutos, desconto: r2(totalProdutos - totalPago), descontoPct: desc,
      frete, total: r2(totalPago + frete),
      excedente: r2(excedente), comissao,
      comissaoPct: totalPago > 0 ? r2(comissao / totalPago * 100) : 0,
      erros: [...new Set(erros)], avisos,
    };
  }

  const API = { PRODUTOS, REGRAS, calcular, porId, embalagens };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.TU = API;
})(typeof window !== 'undefined' ? window : globalThis);
