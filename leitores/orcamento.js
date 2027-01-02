/* leitores/orcamento.js — orçamento (proposta de preço): o total.
   palavras: só a linha do total traz o valor; ignorar: subtotal, desconto, preço de cada item, parcelas.
   exigePalavra: o preço de um item, mesmo com "R$", não é o total.
   embaixo: o rótulo do total sozinho numa linha e o número na linha de baixo (o nome da coluna "valor total", no
   cabeçalho de uma tabela, não é o rótulo do total: embaixo dele vem o preço do primeiro item).
   maior: o total é o maior valor do papel; com um valor maior em outra linha, o campo fica vazio.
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
  embaixo: /^\W*(?:VALOR|PRE[CÇ]O) TOTAL[^A-Z0-9]*$/,
  unico: true,
  maior: true,
  texto: true
});
