/* leitores/recibo.js — recibo simples (digitado ou de bloco, preenchido à mão): o valor recebido.
   palavras: o que acompanha o valor; ignorar: linhas que nunca têm o valor (o que ainda falta pagar, desconto).
   unico: o recibo tem um valor só. Com dois valores diferentes nas leituras (o total do serviço e o sinal
   recebido, ou um dígito lido errado numa delas) o campo fica vazio, com os valores como opção
   (ver decidirValor em leitura/texto.js). */
Leitura.registrarLeitor({
  id: 'recibo',
  vitais: ['Valor'],
  palavras: /RECIBO|IMPORT[AÂ]NCIA|QUANTIA|VALOR|PAGAMENTO|RECEB/,
  ignorar: /SALDO|RESTANTE|FALTA|DEVEDOR|DESCONTO|TROCO|JUROS|MULTA/,
  unico: true
});
