/* leitores/recibo.js — recibo simples (digitado ou de bloco, preenchido à mão): o valor recebido.
   palavras: o que acompanha o valor; ignorar: linhas que nunca têm o valor (o que ainda falta pagar, desconto).
   unico: o recibo tem um valor só. Com dois valores diferentes nas leituras (o total do serviço e o sinal
   recebido, ou um dígito lido errado numa delas) o campo fica vazio, com os valores como opção
   (ver decidirValor em leitura/texto.js).
   texto: continua papel de texto: o texto inteiro fica guardado, nenhuma loja é adivinhada e a data antiga
   vale como está escrita (a regra dos cinco anos é do papel de maquininha). */
Leitura.registrarLeitor({
  id: 'recibo',
  vitais: ['Valor'],
  palavras: /RECIBO|IMPORT[AÂ]NCIA|QUANTIA|VALOR|PAGAMENTO|RECEB/,
  ignorar: /SALDO|RESTANTE|FALTA|DEVEDOR|DESCONTO|TROCO|JUROS|MULTA/,
  unico: true,
  texto: true
});
