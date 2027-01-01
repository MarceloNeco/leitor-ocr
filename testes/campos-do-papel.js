// Testa, sem navegador, regras do valor, da data e do nome da loja que dependem só do texto lido (lotes de fotos de
// 31/12/2026 e de 01/01/2027, e melhorias 2 e 6 do recado de 29/12/2026).
//
//   node testes/campos-do-papel.js
//
// Todos os textos são inventados. Cada caso monta as leituras do mesmo papel (o app lê o papel de 2 a 6 vezes, em
// tamanhos e contrastes diferentes) e confere o que o app mostraria nos campos Valor, Data e Estabelecimento.
'use strict';
const motor = require('./motor-sem-navegador.js');
const L = motor();

// uma leitura do papel; "tamanho" diferente = leitura diferente (duas iguais contam como uma)
const leitura = (text, size) => ({ text, conf: 90, rot: 0, bin: 0, size, words: text.split(/\s+/).map(t => ({ text: t, confidence: 90 })), lines: text.split('\n').map(t => ({ text: t, conf: 90 })) });
const ler = (tipo, ...textos) => {
  const r = L.texto.buildResult(textos.map((t, i) => leitura(t, i + 1)), tipo, [], 0, [], []);
  const campo = k => (r.fields.find(f => f.key === k) || {}).val || '';
  return { valor: r.valor, opcoes: r.candidates || [], data: campo('Data'), loja: campo('Estabelecimento'), status: r.status && r.status.text };
};

// a nota em folha (DANFE): os nomes das colunas numa linha, os valores na de baixo, com letras mal lidas
const NOTA = total => 'DANFE\nDocumento Auxiliar da Nota Fiscal Eletrônica\nCHAVE DE ACESSO 0000 0000 0000 0000\n' +
  'BASE DE CALCULO DO ICMS VALOR DO ICMS BASF CAI C. ICMS 0UBST. VALOR DO ICMS SUEST. VALOR TOTAL DOS PRODUTOS\n1.234,56 148,15 0,00 0,00 1.234,56\n' +
  'VALOR DO FRETE VALOR DO SEGURO OUTR/S DESPESAZ ACESSORIAS VALOR TOTAL DO IPI VALOR TOTAL DA NOTA\n0,00 0.00 0,00 0,00 ' + total + '\n' +
  'DADOS DO PRODUTO\nGELADEIRA EXEMPLO 1 UN 1.234,56 1.234,56';
const NOTA_RUIM = NOTA('1.234.56').replace('VALOR TOTAL DO IPI VALOR TOTAL DA NOTA', 'VALOR TOTAL DO IPE VALOR TOTAL DA NOEA');
const RECIBO_BOLETO = 'Comprovante de pagamento de boleto\nDados da conta debitada / Pagador final\nAgência 0001 Conta 12345-6\nValor do boleto (R$):\n480,00\n' +
  'Pagador: CPF/CNPJ do pagador: (=) Valor do pagamento (R$):\nCondomínio Exemplo 00.000.000/0001-00 480,00\nData de pagamento:\n09/03/2026';
const NOTA_SERVICO = 'PREFEITURA DO MUNICÍPIO DE EXEMPLO\nNOTA FISCAL DE SERVIÇOS ELETRÔNICA - NFS-e\nPRESTADOR DE SERVIÇOS\nEmpresa Exemplo Ltda\n' +
  'DISCRIMINAÇÃO DOS SERVIÇOS\nManutenção mensal\nVALOR TOTAL DO SERVIÇO = R$ 300,00\nISS retido R$ 6,00\nData de emissão 10/03/2026';
const CUPOM_SERVICO = 'RESTAURANTE EXEMPLO\nCUPOM FISCAL\nPRATO DO DIA 1 UN X 50,00 50,00\nSERVIÇO 10% R$ 5,00\nVALOR A PAGAR R$ 55,00\n10/03/2026 12:30';
const CUPOM = 'MERCADO EXEMPLO\nCUPOM FISCAL\nDESCRICAO QTD VALOR\nARROZ 5KG 1 25,00\nFEIJAO 1KG 1 10,00\nTOTAL R$ 35,00\n10/03/2026 12:30';

const CASOS = [
  // ---- Valor: o rótulo do total no fim de uma linha e o número na linha de baixo
  ['Nota em folha: o total na linha de baixo vai para o campo quando duas leituras concordam (hoje falha: fica vazio)',
    () => ler('nfce', NOTA('1.234,56'), NOTA_RUIM), r => r.valor === 1234.56],
  ['Nota em folha lida uma vez só: o total não vai sozinho para o campo',
    () => ler('nfce', NOTA('1.234,56')), r => r.valor === null],
  ['Nota em folha: leituras que discordam do total (uma perdeu o milhar) deixam o campo vazio',
    () => ler('nfce', NOTA('1.234,56'), NOTA('234,56')), r => r.valor === null],
  ['Comprovante de pagamento de boleto: "valor do pagamento" numa linha e o número na de baixo (hoje falha: fica vazio)',
    () => ler('boleto', RECIBO_BOLETO, RECIBO_BOLETO), r => r.valor === 480],
  ['Nota de serviço da prefeitura: "valor total do serviço" é o valor (hoje falha: a linha com "serviço" é pulada)',
    () => ler('nfce', NOTA_SERVICO, NOTA_SERVICO), r => r.valor === 300],
  ['Cupom de restaurante: a linha da taxa de serviço continua fora, vale o "a pagar"',
    () => ler('nfce', CUPOM_SERVICO, CUPOM_SERVICO), r => r.valor === 55],
  ['Cupom: o cabeçalho "VALOR" da lista de itens não faz do primeiro item o valor',
    () => ler('nfce', CUPOM, CUPOM), r => r.valor === 35],

  // ---- Valor: o ponto do milhar que sumiu (melhoria 6)
  ['Duas leituras sem o milhar e uma com ele: fica em dúvida, com as duas opções (hoje falha: mostra o menor)',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 1.234,56\nNSU 000000'),
    r => r.valor === null && r.opcoes.includes(234.56) && r.opcoes.includes(1234.56)],
  ['Três leituras iguais continuam indo para o campo',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000'), r => r.valor === 234.56],

  // ---- Data
  ['Data com ponto e espaço ("05. 03. 2026") é aceita (hoje falha: fica vazia)',
    () => ler('livre', 'DECLARAÇÃO\nEmitida em 05. 03. 2026\nAssinatura', 'DECLARAÇÃO\nEmitida em 05. 03. 2026\nAssinatura'), r => r.data === '05/03/2026'],
  ['A data de nascimento não é a data do papel: vale a de emissão (hoje falha: mostra a de nascimento)',
    () => ler('livre', 'FICHA\nData de nascimento: 12/05/1980\nData de emissão: 10/03/2026', 'FICHA\nData de nascimento: 12/05/1980\nData de emissão: 10/03/2026'), r => r.data === '10/03/2026'],
  ['Papel que só tem a data de nascimento fica sem data (hoje falha: mostra a de nascimento)',
    () => ler('livre', 'FICHA\nNome: Fulano de Tal\nNascimento: 12/05/1980', 'FICHA\nNome: Fulano de Tal\nNascimento: 12/05/1980'), r => r.data === ''],
  ['A data de um canhoto continua sendo lida',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 35,00\n10/03/2026 12:30', 'VIA CLIENTE\nVALOR: 35,00\n10/03/2026 12:30'), r => r.data === '10/03/2026'],

  // ---- Nome da loja: o rótulo de um quadro do papel nunca é o nome (melhoria 2)
  ['"Prestador de serviços" é o nome de um quadro da nota, não o da loja (hoje falha: vira o nome)',
    () => ler('nfce', 'PRESTADOR DE SERVIÇOS\n0000 0000 0000\nVALOR TOTAL DO SERVIÇO = R$ 300,00', 'PRESTADOR DE SERVIÇOS\n0000 0000 0000\nVALOR TOTAL DO SERVIÇO = R$ 300,00'),
    r => !/PRESTADOR/.test(r.loja)],
  ['"Dados do pagador" não é o nome da loja (hoje falha: vira o nome)',
    () => ler('boleto', 'DADOS DO PAGADOR\n0000 0000\nVALOR PAGO R$ 480,00', 'DADOS DO PAGADOR\n0000 0000\nVALOR PAGO R$ 480,00'), r => !/PAGADOR/.test(r.loja)],
  ['O nome do programa da maquininha no rodapé não é o nome da loja (hoje falha: vira o nome)',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 35,00\nSITEF FROM FISERV', 'VIA CLIENTE\nVALOR: 35,00\nSITEF FROM FISERV'), r => !/SITEF|FISERV/.test(r.loja)],
  ['A loja lida no alto do papel continua sendo o nome',
    () => ler('nfce', 'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nCUPOM FISCAL\nTOTAL R$ 35,00', 'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nCUPOM FISCAL\nTOTAL R$ 35,00'),
    r => r.loja === 'MERCADO EXEMPLO LTDA']
];

let falhas = 0, certos = 0;
CASOS.forEach(([nome, rodar, confere]) => {
  const r = rodar();
  if (confere(r)) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log(`  ✗ ${nome} — veio ${JSON.stringify(r)}`); }
});
console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
process.exit(falhas ? 1 : 0);
