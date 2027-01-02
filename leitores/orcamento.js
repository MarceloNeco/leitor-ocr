/* leitores/orcamento.js — orçamento (proposta de preço): o total.
   palavras: só a linha do total traz o valor; ignorar: subtotal, desconto, preço de cada item, parcelas.
   exigePalavra: o preço de um item, mesmo com "R$", não é o total.
   embaixo: o rótulo do total no fim de uma linha e o número na linha de baixo.
   unico: com dois totais diferentes nas leituras (total dos produtos e total geral, opção 1 e opção 2) o campo
   fica vazio, com os totais como opção (ver decidirValor em leitura/texto.js).
   texto: continua papel de texto: o texto inteiro fica guardado, nenhuma loja é adivinhada e a data antiga
   vale como está escrita (a regra dos cinco anos é do papel de maquininha). */
Leitura.registrarLeitor({
  id: 'orcamento',
  vitais: ['Valor'],
  palavras: /TOTAL/,
  ignorar: /SUB-?\s?TOTAL|DESCONTO|UNIT|PARCELA|ENTRADA|SINAL|\bQTD|QUANTIDADE/,
  exigePalavra: true,
  embaixo: /(?:VALOR|PRE[CÇ]O) TOTAL[^A-Z0-9]*$/,
  unico: true,
  texto: true
});
