// Testa, sem navegador, se o "Não sei, descobrir" manda cada papel ao leitor certo (melhoria 1 do recado de 29/12/2026).
//
//   node testes/tipo-do-papel.js
//
// Todos os textos são inventados. Enquanto a melhoria não for feita, os casos marcados "hoje falha" ficam vermelhos:
// o teste veio antes do código, de propósito.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');

function motor() {
  const caixa = {
    console, URL, TextDecoder, setTimeout, clearTimeout, AbortController,
    navigator: { onLine: false },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async () => { throw new Error('sem rede no teste'); },
    document: { currentScript: { src: 'https://exemplo.invalid/leitura.js' }, addEventListener() {}, createElement: () => ({}) }
  };
  caixa.window = caixa;
  vm.createContext(caixa);
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !/^(app|janela|cofre)\.js$/.test(s))
    .forEach(s => vm.runInContext(fs.readFileSync(path.join(RAIZ, s), 'utf8'), caixa, { filename: s }));
  return caixa.window.Leitura;
}

const CASOS = [
  // [nome, tipo esperado, texto inventado]
  ['Pix enviado, com agência e conta dos dois lados (hoje falha: cai em extrato)', 'transferencia',
    'COMPROVANTE DE TRANSFERÊNCIA\nPix enviado\nValor R$ 150,00\nData 10/03/2026 14:22\nPara\nPadaria Exemplo Ltda\nCNPJ 00.000.000/0001-00\n' +
    'Instituição Banco Exemplo S.A.\nAgência 0001 Conta corrente 12345-6\nDe\nFulano de Tal\nInstituição Banco Modelo\n' +
    'Agência 0002 Conta corrente 65432-1\nID da transação E00000000202603101422abcdef\nAutenticação 0A1B2C3D'],
  ['TED com agência e conta dos dois lados (hoje falha: cai em extrato)', 'transferencia',
    'COMPROVANTE DE TRANSFERÊNCIA\nTED\nTransferência realizada\nValor R$ 2.300,00\nData 05/02/2026\nFavorecido Beltrano Exemplo\n' +
    'Banco Exemplo Agência 0003 Conta corrente 11111-1\nConta debitada\nAgência 0004 Conta corrente 22222-2\nAutenticação 9Z8Y7X'],
  ['Boleto pago pelo aplicativo do banco (hoje falha: cai em transferência)', 'boleto',
    'COMPROVANTE DE PAGAMENTO DE BOLETO\nBeneficiário Condomínio Exemplo\nPagador Fulano de Tal\nVencimento 10/03/2026\n' +
    'Data do pagamento 09/03/2026\nValor pago R$ 480,00\nConta debitada\nAgência 0001 Conta corrente 12345-6\nAutenticação 0A1B2C3D4E'],
  // guardas: o que hoje funciona tem de continuar funcionando
  ['Extrato de conta continua extrato', 'extrato',
    'EXTRATO DE CONTA CORRENTE\nAgência 0001 Conta corrente 12345-6\nPeríodo 01/03/2026 a 31/03/2026\nSaldo anterior 1.000,00\nLançamentos\n' +
    '02/03 Pix recebido Fulano 200,00\n03/03 Pix enviado Padaria Exemplo -35,00\n05/03 Transferência recebida 500,00\n10/03 Estorno 12,00\nSaldo do dia 1.677,00\nSaldo disponível 1.677,00'],
  ['Fatura de cartão continua fatura', 'fatura',
    'FATURA\nTotal da fatura R$ 1.234,56\nPagamento mínimo R$ 185,18\nVencimento 10/04/2026\nLimite disponível R$ 5.000,00\nLimite total R$ 8.000,00\n' +
    'Melhor dia de compra 03\nCompras parceladas\nEncargos\nAnuidade']
];

const L = motor();
let falhas = 0, certos = 0;
CASOS.forEach(([nome, esperado, texto]) => {
  const veio = L.texto.detectDocType([{ text: texto }]);
  if (veio === esperado) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log(`  ✗ ${nome} — esperado ${esperado}, veio ${veio}`); }
});
console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
process.exit(falhas ? 1 : 0);
