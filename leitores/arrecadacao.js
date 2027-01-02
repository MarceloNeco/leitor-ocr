/* leitores/arrecadacao.js — conta de consumo, imposto e multa pagos pelo
   código de arrecadação (48 números, começa com 8: luz, água, gás, telefone,
   IPTU, DARF, multa). O valor está dentro do código, conferido pelos dígitos
   verificadores; número lido errado não fecha a conta e o valor fica vazio.
   O vencimento não está no código: vem do texto, quando a coluna dele é clara.
   Sem o código, o valor não é tirado do texto (a conta de luz e a de gás têm
   muitos valores soltos): a tela mostra os valores lidos para a pessoa tocar. */
(function (L) {
  'use strict';
  // O 2º número diz de quem é a conta
  const SEGMENTOS = { 1: ['imposto', 'Prefeitura'], 2: ['consumo', 'Água e saneamento'], 3: ['consumo', 'Energia elétrica e gás'],
    4: ['consumo', 'Telefone e internet'], 5: ['imposto', 'Órgão do governo'], 7: ['multa', 'Multa de trânsito'] };

  function mod10(s) {
    let soma = 0, peso = 2;
    for (let i = s.length - 1; i >= 0; i--) { const p = +s[i] * peso; soma += p > 9 ? p - 9 : p; peso = peso === 2 ? 1 : 2; }
    return (10 - soma % 10) % 10;
  }
  function mod11(s) {
    let soma = 0, peso = 2;
    for (let i = s.length - 1; i >= 0; i--) { soma += +s[i] * peso; peso = peso === 9 ? 2 : peso + 1; }
    const r = soma % 11;
    return r === 0 || r === 1 ? 0 : 11 - r;
  }
  // O 3º número diz a conta dos dígitos: 6 e 7 módulo 10, 8 e 9 módulo 11
  const dv = (b, s) => (b[2] === '6' || b[2] === '7' ? mod10 : mod11)(s);

  // Código de barras (44 números) que confere, ou null
  const barrasOk = b => b.length === 44 && b[0] === '8' && '6789'.includes(b[2]) && dv(b, b.slice(0, 3) + b.slice(4)) === +b[3] ? b : null;

  // Linha de 48 números (4 blocos de 11 com o dígito de cada um) → código de barras
  function daLinha(l) {
    if (l[0] !== '8' || !'6789'.includes(l[2])) return null;
    for (let k = 0; k < 4; k++) if (dv(l, l.slice(k * 12, k * 12 + 11)) !== +l[k * 12 + 11]) return null;
    return barrasOk([0, 1, 2, 3].map(k => l.slice(k * 12, k * 12 + 11)).join(''));
  }

  function achar(texto, codes) {
    for (const c of codes || []) { const b = barrasOk(String(c.text || '').replace(/\D/g, '')); if (b) return b; }
    for (const linha of String(texto || '').split('\n')) {
      const d = linha.replace(/\D/g, '');
      for (let i = 0; i + 48 <= d.length; i++) { const b = daLinha(d.slice(i, i + 48)); if (b) return b; }
    }
    for (const m of String(texto || '').matchAll(/(^|\D)(8\d{43})(?!\d)/g)) { const b = barrasOk(m[2]); if (b) return b; }
    return null;
  }

  // O tipo do documento pelo código (consumo, imposto ou multa), ou null
  const tipoDe = b => (SEGMENTOS[b[1]] || [])[0] || null;

  // "DATA DE EMISSÃO: ... DATA DE VENCIMENTO: VALOR:" numa linha e os valores na
  // de baixo: o vencimento é o da mesma coluna, quando as colunas batem
  function vencimento(texto) {
    const linhas = String(texto || '').split('\n');
    for (let i = 0; i < linhas.length - 1; i++) {
      const m = linhas[i].match(/VENCIMENTO\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i);
      if (m) return m[1];
      if (!/VENCIMENTO\s*:/i.test(linhas[i])) continue;
      const rotulos = linhas[i].split(':').map(t => t.trim()).filter(Boolean);
      const valores = linhas[i + 1].trim().split(/\s+/).filter(t => !/^R\$$/i.test(t));
      const k = rotulos.findIndex(r => /VENCIMENTO/i.test(r));
      if (rotulos.length === valores.length && /^\d{2}\/\d{2}\/\d{4}$/.test(valores[k])) return valores[k];
    }
    return '';
  }

  function exato(readings, codes) {
    let b = null;
    for (const r of readings) if ((b = achar(r.text, codes))) break;
    if (!b && codes && codes.length) b = achar('', codes);
    if (!b) return totalEmbaixo(readings);
    const campos = { 'Código de barras': [0, 1, 2, 3].map(k => { const p = b.slice(k * 11, k * 11 + 11); return p + '-' + dv(b, p); }).join(' ') };
    if (SEGMENTOS[b[1]]) campos.Conta = SEGMENTOS[b[1]][1];
    const venc = readings.map(r => vencimento(r.text)).find(Boolean);
    if (venc) campos.Vencimento = venc;
    // 6 e 8: o código traz o valor em reais; 7 e 9 trazem outra referência
    const valor = b[2] === '6' || b[2] === '8' ? parseInt(b.slice(4, 15), 10) / 100 : 0;
    return { valor: valor || null, campos, status: 'Valor conferido pelo código de barras' };
  }

  // Sem o código, o total que está embaixo do rótulo ("TOTAL A PAGAR (R$)" e, até três linhas depois, o número). Na
  // foto o rótulo sai certo às vezes numa leitura só; por isso o número precisa ser o único da linha dele e aparecer
  // assim em todas as leituras do papel, três ou mais. Uma linha de multa, juros ou desconto não serve, nem a de um
  // item com nome: com as colunas embaralhadas, o preço dele cai embaixo do rótulo. A do total só traz o número, ou o
  // mês e o ano da conta ao lado. O milhar separado ou mal lido ("1 234,56") estraga a linha, e a busca para nela
  const IGNORAR = /MORA|MULTA|JUROS|DESCONTO|SUBTOTAL|BASE DE C[AÁ]LC|ICMS|PIS|COFINS|TARIFA|PRE[CÇ]O UNIT|M[EÉ]DIA/;
  const ROTULO = /(?:TOTAL|VALOR) ?A? ?PAGAR ?(?:\(? ?R\$ ?\)?)?\W*$/;
  const NUMERO = /(?:^|[\s$])(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}(?!\d)/g;
  const DINHEIRO = /\d ?[.,] ?\d{2}(?!\d)/;
  const unico = l => {
    const v = l.match(NUMERO) || [];
    return v.length === 1 && !/(?:^|\s)\d{1,3}\s\d{3},\d{2}/.test(l) && /,\d{2}\W*$/.test(l) && !IGNORAR.test(l) ? +v[0].replace(/\D/g, '') : 0;
  };
  function totalEmbaixo(readings) {
    if (readings.length < 3) return null;
    const papel = readings.map(r => String(r.text || '').toUpperCase().split('\n').filter(l => l.trim()));
    const achados = new Set();
    papel.forEach(linhas => linhas.forEach((l, i) => {
      if (!ROTULO.test(l) || DINHEIRO.test(l)) return;
      const embaixo = linhas.slice(i + 1, i + 4).find(x => DINHEIRO.test(x));
      if (embaixo) achados.add(/20\d{2}/.test(embaixo) || !/[A-ZÀ-Ú]{3}/.test(embaixo) ? unico(embaixo) : 0);
    }));
    const valor = achados.size === 1 ? [...achados][0] : 0;
    if (!valor || !papel.every(linhas => linhas.some(l => unico(l) === valor))) return null;
    return { valor: valor / 100, campos: {}, status: 'Total a pagar igual em todas as leituras' };
  }

  L.registrarLeitor({
    id: 'arrecadacao',
    vitais: ['Valor'],
    soCodigo: true,
    palavras: /VALOR DO DOCUMENTO|TOTAL A PAGAR|VALOR A PAGAR|VALOR COBRADO|[TIF1]OTAL|VALOR/,
    ignorar: IGNORAR,
    achar, exato, tipoDe
  });
})(window.Leitura);
