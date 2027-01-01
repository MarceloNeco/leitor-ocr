/* leitores/conta.js — conta de restaurante (conferência de mesa) e pedido de entrega.
   sinais: palavras que denunciam o tipo; palavras: o que acompanha o valor;
   ignorar: linhas que nunca têm o valor (subtotal, gorjeta, por pessoa...).
   Pedido de entrega (a via da cozinha de um pedido do iFood, impressa pelo sistema do aplicativo):
   "valor total do pedido" é só a soma dos itens. O que a pessoa paga é isso mais as taxas (serviço,
   entrega) menos os descontos, e o papel diz como foi pago: "pagamento via <aplicativo>" (já pago) e
   "cobrar do cliente" (na entrega).
   exato: o valor só vale quando essa conta fecha numa leitura e outra leitura, diferente, leu o mesmo
   valor pago, sem nenhum outro valor fechando nem repetido. Senão o campo fica vazio, com os valores
   pagos lidos como opção, nunca o total dos itens.
   estabelecimento: a loja é a linha logo abaixo do nome do aplicativo, no alto do papel, antes de
   "COZINHA" ou do número do pedido. O nome, o telefone, o endereço, o CPF e o CNPJ do cliente vêm mais
   abaixo e nunca viram campo: sem o cabeçalho lido, a loja fica vazia.
   faixa: o cabeçalho é letra miúda e fica às vezes fora do recorte do papel (uma dobra, ou a tarja preta
   do número do pedido, corta a área clara em duas); sem o nome da loja lido com certeza, o leitor pede
   mais uma leitura, só do cabeçalho e de perto, e dela só ficam as linhas do cabeçalho. */
(function (L) {
  'use strict';
  const textoDe = readings => readings.map(r => String(r.text || '')).join('\n').toUpperCase();
  // "pagamento via PIX" num recibo de balcão não é pedido de entrega: só o pago pelo aplicativo ou cobrado
  // na entrega (a foto troca as letras do nome do aplicativo: "tFood", "IF00D")
  const reconhece = texto => /TOTAL DO PEDID/.test(texto) && /PAGAMENTO VIA \S?F[O0]{2}D|COBRAR DO \S?LIENTE/.test(texto);
  // o primeiro valor em dinheiro do texto, em centavos ("R$ 10.00", "1,100,00": a foto troca vírgula e ponto)
  const centavos = t => { const v = t.match(/(?:\d{1,3}(?:\s?[.,]\s?\d{3})+|\d+)\s?[.,]\s?\d{2}(?!\d)/); return v ? +v[0].replace(/\D/g, '') : null; };

  // A conta do pedido numa leitura, em centavos: o que os itens, as taxas e os descontos dão, e o que o
  // papel diz que foi pago (pelo aplicativo e na entrega). O valor de uma linha é o primeiro depois do
  // rótulo dela (o troco vem depois). null quando a leitura não traz a conta, ou quando uma linha do
  // que foi pago está lá mas ilegível (pela metade, a conta daria um valor menor como se fosse o todo)
  function conta(texto) {
    const linhas = String(texto || '').toUpperCase().split('\n');
    const de = re => { const l = linhas.find(x => re.test(x)); return l ? centavos(l.slice(l.search(re))) : 0; };
    const soma = re => linhas.filter(l => re.test(l)).reduce((t, l) => t + (centavos(l.slice(l.search(re))) || 0), 0);
    const itens = de(/TOTAL DO PEDID/), pago = de(/PAGAMENTO VIA/), cobrar = de(/COBRAR DO \S?LIENTE/);
    if (!itens || pago === null || cobrar === null || !(pago + cobrar)) return null;
    return { soma: itens + soma(/TAXA/) - soma(/DESCONTO/), pago: pago + cobrar };
  }

  function exato(readings) {
    if (!reconhece(textoDe(readings))) return null;
    // cada leitura conta uma vez: duas na mesma rotação, contraste e tamanho são a mesma (como em agreedValue)
    const vistas = new Set();
    const contas = readings.filter(r => { const k = [r.rot, r.bin, r.size].join(); return r.size === undefined || (!vistas.has(k) && vistas.add(k)); })
      .map(r => conta(r.text)).filter(Boolean);
    const pagos = contas.map(c => c.pago), vezes = v => pagos.filter(p => p === v).length;
    const fecham = [...new Set(contas.filter(c => c.soma === c.pago).map(c => c.pago))];
    const repetidos = [...new Set(pagos.filter(v => vezes(v) > 1))];
    if (fecham.length === 1 && repetidos.length === 1 && fecham[0] === repetidos[0]) return { valor: fecham[0] / 100, campos: {}, status: 'Valor conferido pela soma do pedido' };
    // antes vazio do que errado, e nunca o total dos itens: os valores pagos lidos viram opção, o mais lido primeiro
    const opcoes = [...new Set(pagos)].sort((a, b) => vezes(b) - vezes(a)).map(v => v / 100);
    return { valor: null, campos: {}, semTexto: true,
      ajustar(r) { r.candidates = opcoes; r.status = opcoes.length ? { cls: 'warn', text: 'Valor incerto: confira' } : { cls: 'bad', text: 'Valor não lido' }; } };
  }

  // O cabeçalho: o nome do aplicativo sozinho numa linha (a foto lê a borda do papel como uma ou duas letras
  // soltas no fim), a loja na linha de baixo e, até três linhas depois, "COZINHA" ou o número do pedido. Sem
  // esse fim, a linha de baixo pode ser do cliente (a leitura perdeu o resto do cabeçalho) e não vale
  const APP = /^\W*\S?F[O0]{2}D(?:\W+\S{1,2})?\W*$/i, FIM = /^\W*(?:COZINHA|\d{2,6})\W*$/i;
  const NAO_LOJA = /^\W*(?:COZINHA|PEDIDO|C[OÓ]DIGO|DATA|CLIENTE|COBRAR|PAGAMENTO)\b|\d{4}|R\$|^[^A-Za-zÀ-ú]*$/i;
  const lojas = readings => readings.flatMap(r => (r.lines || []).slice(0, 8).map((l, i, ls) =>
    APP.test(l.text) && ls[i + 1] && !NAO_LOJA.test(ls[i + 1].text) && ls.slice(i + 2, i + 5).some(x => FIM.test(x.text)) && ls[i + 1]).filter(Boolean));

  // { razao } = o leitor responde pela loja ('' = não foi lida) e o CNPJ do papel, se houver, não é dela
  // (é o "CNPJ na nota" do cliente); null = conta de mesa, pela busca geral (leitura/texto.js)
  function estabelecimento(readings) {
    if (!reconhece(textoDe(readings))) return null;
    const melhor = lojas(readings).sort((a, b) => b.conf - a.conf)[0];
    return { razao: melhor ? melhor.text.toUpperCase().replace(/^[^A-ZÀ-Ú0-9]+|[^A-ZÀ-Ú0-9.&)]+$/g, '').replace(/\s+/g, ' ') : '' };
  }

  // Da leitura de perto só ficam as linhas do cabeçalho: a faixa acima do recorte pode pegar outro papel
  // da mesa, e a data ou o CNPJ dele não podem entrar neste. Sem o cabeçalho nela, não fica nada
  const soCabecalho = r => {
    const ls = r.lines || [], i = ls.findIndex(l => APP.test(l.text));
    if (i < 0) return null;
    const cab = ls.slice(i, i + 5);
    return Object.assign({}, r, { text: cab.map(l => l.text).join('\n'), lines: cab, words: [] });
  };

  // O cabeçalho é letra miúda: lido de longe, o nome da loja sai com letras trocadas, e às vezes fica fora do
  // recorte do papel. Sem o nome lido com certeza, o leitor pede mais uma leitura, de perto e pelo leitor neural:
  // da faixa em volta do nome do aplicativo ou, sem ele em nenhuma leitura, da faixa logo acima do recorte
  function faixa(readings, k = 0) {
    if (k > 0 || !reconhece(textoDe(readings)) || lojas(readings).some(l => l.conf >= 90)) return null;
    const pedido = { neural: true, so: soCabecalho, aviso: 'Lendo o cabeçalho mais de perto...' };
    for (const r of readings) {
      // no alto do recorte: mais abaixo, o nome do aplicativo é o de "pagamento via <aplicativo>"
      const w = r.frame && (r.words || []).find(x => x.bbox && APP.test(x.text || '') && x.bbox.y0 / r.frame.scale < 0.2 * r.frame.ch);
      if (!w) continue;
      const f = r.frame, h = (w.bbox.y1 - w.bbox.y0) / f.scale, cy = Math.max(0, f.cy + w.bbox.y0 / f.scale - 2 * h);
      return Object.assign(pedido, { rot: r.rot, region: { cx: f.cx, cy, cw: f.cw, ch: 9 * h } });
    }
    // o recorte e a rotação da leitura que leu a conta do pedido (a primeira pode ser uma sondagem de lado)
    const r = readings.find(x => x.frame && conta(x.text));
    if (!r) return null;
    const f = r.frame, acima = Math.min(f.cy, Math.round(0.3 * f.ch));
    if (acima < 0.03 * f.ch) return null;   // o recorte já começa no alto da foto
    return Object.assign(pedido, { rot: r.rot, region: { cx: f.cx, cy: f.cy - acima, cw: f.cw, ch: acima + Math.round(0.02 * f.ch) } });
  }

  L.registrarLeitor({
    id: 'conta',
    vitais: ['Valor'],
    dataDaCompra: true,   // a data é a da compra: nunca futura, quase sempre recente (anoDaCompra, em leitura/texto.js)
    sinais: /CONFER[EÊ]NCIA|SUB-?\s?TOTAL|GORJETA|SERVI[CÇ]O|MESA|PESSOAS?|COUVERT|GAR[CÇ]OM|\bTIP\b|GRATUITY|\d\s?X\s|\bTAX\b|CHANGE|CASH/g,
    // As marcas que só uma conta de restaurante tem: "mesa" e "pessoas" com o número, o serviço com a porcentagem,
    // a quantidade com o preço. Sem nenhuma delas, "serviço", "pessoa" e "mesa" soltos não contam (contrato, nota de
    // serviço, exame): ver pontos(), em leitura/texto.js
    proprios: /CONFER[EÊ]NCIA|SUB-?\s?TOTAL|GORJETA|COUVERT|GAR[CÇ]OM|\bTIP\b|GRATUITY|CASH|MESA\W{0,3}(?:N\S{0,2}\W{0,2})?\d|\bTABLE\W{0,3}\d|PESSOAS?[:\s]{0,3}\d|TAXA (?:DE )?SERVI[CÇ]O|\b(?:TAX|CHANGE)\b[^\n]{0,20}\d[.,]\d{2}|SERVI[CÇ]O[^\n]{0,15}\d\s?%|\d\s?%[^\n]{0,15}SERVI[CÇ]O|\d\s?X\s?\d+[.,]\d\d/,
    palavras: /[TIF1]OTAL|A PAGAR|PAGO|VALOR/,
    ignorar: /SUB-?\s?TOTAL|GORJETA|SERVI[CÇ]O|PESSOA|COUVERT|\d\s?X\s|TRIB|DESCONTO|TROCO|TAXA|\bTIP\b|CHANGE|CASH|SUGGEST|ITE[MN]S|\bTAX\b|\(\s?[+-]\s?\)/,
    reconhece, exato, estabelecimento, faixa
  });
})(window.Leitura);
