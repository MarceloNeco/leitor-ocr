/* leitores/conta.js — conta de restaurante (conferência de mesa) e pedido de entrega.
   sinais: palavras que denunciam o tipo; palavras: o que acompanha o valor;
   ignorar: linhas que nunca têm o valor (subtotal, gorjeta, por pessoa...).
   Pedido de entrega (a via da cozinha de um pedido do iFood, impressa pelo sistema do aplicativo):
   "valor total do pedido" é só a soma dos itens. O que a pessoa paga é isso mais as taxas (serviço,
   entrega) menos os descontos, e o papel diz como foi pago: "pagamento via <aplicativo>" (já pago) e
   "cobrar do cliente" (na entrega).
   exato: o valor só vale quando essa conta fecha numa leitura, ou quando duas leituras leem igual o que
   foi pago; senão o campo fica vazio, com os valores pagos lidos como opção, nunca o total dos itens.
   estabelecimento: a loja é a linha logo abaixo do nome do aplicativo, no alto do papel. O nome, o
   telefone, o endereço e o CPF do cliente vêm mais abaixo e nunca viram campo: sem o cabeçalho lido, a
   loja fica vazia.
   faixa: o cabeçalho é letra miúda e fica às vezes fora do recorte do papel (uma dobra, ou a tarja preta
   do número do pedido, corta a área clara em duas); sem o nome da loja lido com certeza, o leitor pede
   mais uma leitura, só do cabeçalho e de perto. */
(function (L) {
  'use strict';
  const textoDe = readings => readings.map(r => String(r.text || '')).join('\n').toUpperCase();
  // "pagamento via PIX" num recibo de balcão não é pedido de entrega: só o pago pelo aplicativo ou cobrado na entrega
  const reconhece = texto => /TOTAL DO PEDID/.test(texto) && /PAGAMENTO VIA \S?FOOD|COBRAR DO \S?LIENTE/.test(texto);
  // o último valor em dinheiro da linha, em centavos ("R$ 10.00": a foto troca a vírgula por ponto)
  const centavos = l => { const v = l.match(/(?:\d{1,3}(?:\.\d{3})+|\d+)\s?[.,]\s?\d{2}(?!\d)/g); return v ? +v[v.length - 1].replace(/\D/g, '') : null; };

  // A conta do pedido numa leitura, em centavos: o que os itens, as taxas e os descontos dão, e o que o
  // papel diz que foi pago (pelo aplicativo e na entrega). null quando a leitura não traz a conta
  function conta(texto) {
    const linhas = String(texto || '').toUpperCase().split('\n');
    const de = re => { const l = linhas.find(x => re.test(x)); return l ? centavos(l) : null; };
    const soma = re => linhas.filter(l => re.test(l)).reduce((t, l) => t + (centavos(l) || 0), 0);
    const itens = de(/TOTAL DO PEDID/), pago = de(/PAGAMENTO VIA/), cobrar = de(/COBRAR DO \S?LIENTE/);
    if (itens === null || (pago === null && cobrar === null)) return null;
    return { soma: itens + soma(/TAXA/) - soma(/DESCONTO/), pago: (pago || 0) + (cobrar || 0) };
  }

  function exato(readings) {
    if (!reconhece(textoDe(readings))) return null;
    const contas = readings.map(r => conta(r.text)).filter(Boolean);
    const fecha = contas.find(c => c.pago > 0 && c.soma === c.pago);
    if (fecha) return { valor: fecha.pago / 100, campos: {}, status: 'Valor conferido pela soma do pedido' };
    const pagos = contas.map(c => c.pago).filter(v => v > 0);
    const duas = pagos.find((v, i) => pagos.indexOf(v) !== i);
    if (duas) return { valor: duas / 100, campos: {}, status: 'Valor pago confirmado em 2 leituras' };
    // a conta não fechou e o valor pago não se repetiu: antes vazio do que o total dos itens
    const opcoes = [...new Set(pagos)].map(v => v / 100);
    return { valor: null, campos: {}, semTexto: true,
      ajustar(r) { r.candidates = opcoes; r.status = opcoes.length ? { cls: 'warn', text: 'Valor incerto: confira' } : { cls: 'bad', text: 'Valor não lido' }; } };
  }

  // O nome do aplicativo, sozinho numa linha no alto do papel (a foto troca a primeira letra, "tFood", "1Food",
  // e lê a borda do papel como uma ou duas letras soltas no fim); a loja é a linha de baixo, nunca um rótulo do papel
  const APP = /^\W*\S?FOOD(?:\W+\S{1,2})?\W*$/i;
  const ROTULO = /^\W*(?:COZINHA|BALC[AÃ]O|ENTREGA|PEDIDO|C[OÓ]DIGO|DATA)\b|^[^A-Za-zÀ-ú]*$/i;
  const lojas = readings => readings.flatMap(r => (r.lines || []).slice(0, 8).map((l, i, ls) => APP.test(l.text) && ls[i + 1]).filter(l => l && !ROTULO.test(l.text)));

  function estabelecimento(readings) {
    if (!reconhece(textoDe(readings))) return null;   // conta de mesa: a busca geral (leitura/texto.js)
    const melhor = lojas(readings).sort((a, b) => b.conf - a.conf)[0];
    return melhor ? melhor.text.toUpperCase().replace(/^[^A-ZÀ-Ú0-9]+|[^A-ZÀ-Ú0-9.&)]+$/g, '').replace(/\s+/g, ' ') : '';
  }

  // O cabeçalho é letra miúda: lido de longe, o nome da loja sai com letras trocadas, e às vezes fica fora do
  // recorte do papel. Sem o nome lido com certeza, o leitor pede mais uma leitura, de perto e pelo leitor neural:
  // da faixa em volta do nome do aplicativo ou, sem ele em nenhuma leitura, da faixa logo acima do recorte
  function faixa(readings, k = 0) {
    if (k > 0 || !reconhece(textoDe(readings)) || lojas(readings).some(l => l.conf >= 90)) return null;
    const pedido = { neural: true, aviso: 'Lendo o cabeçalho mais de perto...' };
    for (const r of readings) {
      // no alto do recorte: mais abaixo, o nome do aplicativo é o de "pagamento via <aplicativo>"
      const w = r.frame && (r.words || []).find(x => x.bbox && APP.test(x.text || '') && x.bbox.y0 / r.frame.scale < 0.2 * r.frame.ch);
      if (!w) continue;
      const f = r.frame, h = (w.bbox.y1 - w.bbox.y0) / f.scale, cy = Math.max(0, f.cy + w.bbox.y0 / f.scale - 2 * h);
      return Object.assign(pedido, { rot: r.rot, region: { cx: f.cx, cy, cw: f.cw, ch: 9 * h } });
    }
    const r = readings.find(x => x.frame);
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
    palavras: /[TIF1]OTAL|A PAGAR|PAGO|VALOR/,
    ignorar: /SUB-?\s?TOTAL|GORJETA|SERVI[CÇ]O|PESSOA|COUVERT|\d\s?X\s|TRIB|DESCONTO|TROCO|TAXA|\bTIP\b|CHANGE|CASH|SUGGEST|ITE[MN]S|\bTAX\b|\(\s?[+-]\s?\)/,
    reconhece, exato, estabelecimento, faixa
  });
})(window.Leitura);
