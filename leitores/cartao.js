/* leitores/cartao.js — comprovante de maquininha (via do cliente).
   sinais: palavras que denunciam o tipo; palavras: o que acompanha o valor;
   ignorar: linhas que nunca têm o valor (parcelas, troco, gorjeta...). */
Leitura.registrarLeitor({
  id: 'cartao',
  vitais: ['Valor'],
  dataDaCompra: true,   // a data é a da compra: nunca futura, quase sempre recente (anoDaCompra, em leitura/texto.js)
  sinais: /VIA CLIENTE|VIA DO CLIENTE|COMPROVANTE DE (?:VENDA|PAGAMENTO)|CART[AÃ]O|CR[EÉ]DITO|D[EÉ]BITO|\bMASTER|\bVISA\b|\bELO\b|\bNSU\b|\bAUTH?[:=\s]|\bAID\b|GETNET|CIELO|\bSTONE\b|\bREDE\b|PAGSEGURO|PAGBANK|INFINITEPAY|SUMUP|SAFRAPAY|ARAN\w{0,2}INHA|\bVERO\b|\bAUTO\s?[:;]\s?[A-Z0-9]{6}\b|\bAUTO\s(?=[A-Z]*\d)[A-Z0-9]{6}\b|SENHA APROVADA|PARCELA|VALOR:|\bCARD\b|APPROVAL|AMOUNT/g,
  // As marcas que só um canhoto tem. Sem nenhuma delas, "rede", "crédito", "débito", "parcela", "cartão" e "visa"
  // não contam (manual que fala da rede elétrica, carta que fala de débito e parcela): ver pontos(), em leitura/texto.js
  proprios: /VIA\W{0,3}(?:D[OA] )?(?:CLIENTE|ESTABELECIMENTO|LOJISTA)|COMPROVANTE DE VENDA|AUTORIZA[CÇ][AÃ]O\W{0,3}\d|(?:CR[EÉ]DITO|D[EÉ]BITO) [AÀ] VISTA|(?:\bVISA|\bELO|\bAMEX|HIPERCARD|MAESTRO) (?:CR[EÉ]DITO|D[EÉ]BITO|ELECTRON)|(?:CR[EÉ]DITO|D[EÉ]BITO) (?:VISA|ELO|AMEX)\b|MERCADO PAGO|PARCELADO (?:LOJA|EMISSOR|ADM)|\bMASTER|\bNSU\b|\bAUTH?[:=\s]|\bAID\b|GETNET|CIELO|\bSTONE\b|PAGSEGURO|PAGBANK|INFINITEPAY|SUMUP|SAFRAPAY|ARAN\w{0,2}INHA|\bVERO\b|\bAUTO\s?[:;]\s?[A-Z0-9]{6}\b|\bAUTO\s(?=[A-Z]*\d)[A-Z0-9]{6}\b|SENHA APROVADA|\bCARD\b|APPROVAL/,
  palavras: /VALOR|[TIF1]OTAL|CR[EÉ]DITO|D[EÉ]BITO|COMPRA|VENDA|APROVAD|PAGO|PAGAR|AMOUNT/,
  // "CREDITO PARCELADO 1.250,00" é o valor da compra; com o número de parcelas no meio ("PARCELADO 3X50,00") não é
  // a linha dos tributos também pelo número da lei (12.741), "Incid" e "aprox": no papel amassado "Trib" vira "Trip"
  // (o "total da promoção" de um cupom de desconto não é uma compra; "des... no cartão" é o desconto do cartão
  // da loja com a palavra mal lida)
  ignorar: /\d\s?X\s|PARCELA(?!DO\s+(?:R\$\s?)?\d{1,3}(?:\.?\d{3})*,\d{2}(?!\d)(?!.*\d\s?(?:X|VEZES)))|POR PESSOA|PROMO[CÇ][AÃ]O|TRIB|12\.?741|\d41\s?\/\s?2012|LEI FED|INCID|APROX|DESCON|DES[CEO]\S{1,5}\s+(?:\S{1,2}\s+)?N[AO]\s+CART[AÃ]O|TROCO|SALDO|TAXA|JUROS|LIMITE|SUB-?\s?TOTAL|\bTIP\b|SUGGEST/,
  // Campos só da via do cartão
  campos(textUpper, fieldsMap) {
    // 5. Bandeira: MASTERCARD, VISA, ELO, AMEX, AMERICAN EXPRESS, HIPERCARD, DINERS
    const flags = [
      ['AMERICAN EXPRESS', 'AMEX'],
      ['AMEX', 'AMEX'],
      ['MASTERCARD', 'MASTERCARD'],
      ['VISA', 'VISA'],
      ['ELO', 'ELO'],
      ['HIPERCARD', 'HIPERCARD'],
      ['DINERS', 'DINERS']
    ];
    for (const [pattern, label] of flags) {
      if (textUpper.includes(pattern)) {
        fieldsMap['Bandeira'] = label;
        break;
      }
    }

    // 6. Modalidade: Crédito / Débito / Pix / Parcelado
    let mod = '';
    if (textUpper.includes('PIX')) {
      mod = 'Pix';
    } else if (textUpper.includes('CREDITO') || textUpper.includes('CRÉDITO')) {
      if (textUpper.includes('PARCELADO') || textUpper.includes('PARC')) {
        mod = 'Crédito Parcelado';
      } else {
        mod = 'Crédito à Vista';
      }
    } else if (textUpper.includes('DEBITO') || textUpper.includes('DÉBITO')) {
      mod = 'Débito';
    }
    if (mod) fieldsMap['Modalidade'] = mod;

    // 7. Terminal: (TERMINAL|POS)\s*[:\.]?\s*([A-Z0-9]{4,12})
    const termMatch = textUpper.match(/(?:TERMINAL|POS)\s*[:\.]?\s*([A-Z0-9]{4,12})/);
    if (termMatch) fieldsMap['Terminal'] = termMatch[1];

    // 8. NSU/DOC: (NSU|DOC\w*)\s*[:\.]?\s*(\d{4,})
    const nsuMatch = textUpper.match(/(?:NSU|DOC\w*)\s*[:\.]?\s*(\d{4,})/);
    if (nsuMatch) fieldsMap['NSU/DOC'] = nsuMatch[1];

    // 9. Autorização: the number after AUT, AUTH or AUTORIZACAO (never "AUTO POSTO")
    // ...or letters and digits after a colon ("AUTO:AB12CD", "AUT:K7M2PX", "AUT P: N3H8ZL"), with at least one
    // digit; this one first: a slip lying on a cupom (same purchase) also has the cupom's 15-digit
    // "Protocolo de autorização", which is not the slip's authorization
    const alfa = textUpper.match(/\bAUT(?:O|H|ORIZA[CÇ][AÃ]O)?(?:\s?P)?\s*[:=]\s*([A-Z0-9]{6})\b/);
    // (the cupom's "PROTOCOLO DE AUTORIZAÇÃO" is left out by the text before the match, not by a lookbehind in the
    // expression: Safari before 16.4 cannot parse one, and this whole file failed to load there)
    const authMatch = [...textUpper.matchAll(/\bAUT(?:H|ORIZA[CÇ][AÃ]O)?\s*[:=.]?\s*(\d{5,12})(?!\d)/g)]
      .find(m => !textUpper.slice(0, m.index).endsWith('PROTOCOLO DE '));
    if (alfa && /\d/.test(alfa[1])) fieldsMap['Autorização'] = alfa[1];
    else if (authMatch) fieldsMap['Autorização'] = authMatch[1];

    // 10. AID: \bA0000[0-9A-F]{10,12}\b
    const aidMatch = textUpper.match(/\b(A0000[0-9A-F]{10,12})\b/);
    if (aidMatch) fieldsMap['AID'] = aidMatch[1];

    // 11. Via: VIA CLIENTE ou VIA ESTABELECIMENTO
    if (textUpper.includes('VIA CLIENTE') || textUpper.includes('CLIENTE')) {
      fieldsMap['Via'] = 'VIA CLIENTE';
    } else if (textUpper.includes('VIA ESTABELECIMENTO')) {
      fieldsMap['Via'] = 'VIA ESTABELECIMENTO';
    } else {
      fieldsMap['Via'] = 'VIA CLIENTE';
    }

    // Final do cartão: só os 4 últimos dígitos ("******1234", "FINAL 1234"),
    // nunca o número inteiro. Serve para saber quem pagou (leitura/relacoes.js)
    // "MASTERCARD ****1234" (a foto pode ler os asteriscos como "t")
    const fim = textUpper.match(/(?:\*{2,}|(?:X{4}[\s.-]?){2,})\s?(\d{4})\b/) || textUpper.match(/\bFINAL\s*[:.]?\s*(\d{4})\b/)
      || textUpper.match(/(?:CARD|VISA|ELO|AMEX|MAESTRO)\s*-?\s*[*TX]{2,}[*TX\s]*(\d{4})\b/);
    if (fim) fieldsMap['Cartão'] = 'final ' + fim[1];
  }
});
