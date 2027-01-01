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
    'Melhor dia de compra 03\nCompras parceladas\nEncargos\nAnuidade'],

  // ---- Lote de fotos de 31/12/2026: papel sem dinheiro lido como canhoto, conta de restaurante ou seguro.
  // O 4º item é quantas vezes o papel foi lido (o app relê o mesmo papel de 2 a 6 vezes e soma os sinais).
  ['Manual que fala de "rede" elétrica não é canhoto de cartão (hoje falha: cai em cartão)', 'manual',
    'MANUAL DO USUÁRIO\nLavadora Exemplo 12 kg\nINSTRUÇÕES DE INSTALAÇÃO\nLigue o aparelho à rede elétrica de 127 V.\n' +
    'Não use extensão na rede.\nA rede de água deve ter registro próprio.\nGARANTIA de 12 meses.\nSOLUÇÃO DE PROBLEMAS\n' +
    'Se a rede cair, religue o aparelho.', 5],
  ['Manual com termo de garantia que cita nota fiscal, consumidor e serviço continua manual (hoje falha: cai em conta)', 'manual',
    'MANUAL DE INSTRUÇÕES\nATENÇÃO: leia antes de usar.\nINSTALAÇÃO\nESPECIFICAÇÕES\nTERMO DE GARANTIA\nA garantia vale com a nota fiscal de compra.\n' +
    'O consumidor deve procurar o serviço autorizado.\nO serviço não cobre mau uso. Garantia de 12 meses.\nServiço de atendimento: rede autorizada.\n' +
    'A instalação por pessoa não autorizada cancela a garantia. Guarde a nota fiscal. O serviço em domicílio é cobrado.', 5],
  ['Carta de multa que fala de débito, crédito e parcela não é canhoto de cartão (hoje falha: cai em cartão)', 'multa',
    'NOTIFICAÇÃO DE PENALIDADE\nAuto de infração A0000000\nInfração: estacionar em local proibido\nO débito pode ser pago em parcela única.\n' +
    'O não pagamento inscreve o débito em dívida ativa.\nParcela 1 de 3. Crédito do município.', 5],
  ['Contrato que fala de "serviço" e "pessoa" não é conta de restaurante (hoje falha: cai em conta)', 'livre',
    'CONTRATO DE PRESTAÇÃO DE SERVIÇO\nO serviço será prestado por pessoa jurídica.\nO serviço inclui uma visita por mês.\n' +
    'Cada pessoa indicada responde pelo serviço.', 3],
  ['Exame de composição corporal não é conta de restaurante (hoje falha: cai em conta)', 'bioimpedancia',
    'INBODY\nComposição corporal\nMassa muscular esquelética 30,0\nMassa de gordura 15,0\nIMC 24,0\nGordura visceral 6\n' +
    'Taxa metabólica basal 1500\nÁgua corporal 40,0\nTreino 3 x por semana\nAvaliação na mesa 2, uma pessoa por vez', 5],
  ['Nota fiscal que cita apólice e segurado continua nota, não vira seguro (hoje falha: cai em seguro)', 'nfce',
    'DANFE\nDocumento Auxiliar da Nota Fiscal Eletrônica\nCHAVE DE ACESSO 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000\n' +
    'PROTOCOLO DE AUTORIZAÇÃO DE USO 000000000000000\nDATA DE EMISSÃO 10/03/2026\nVALOR TOTAL DA NOTA 1.500,00\n' +
    'DADOS ADICIONAIS: carga com apólice 000000, segurado Transportes Exemplo. Apólice vigente. Segurado ciente. Apólice anexa. Segurado: o destinatário.', 1],

  // ---- Papel de saúde: "paciente" e "CRM" não bastam para ser receita; receita tem remédio e dose.
  ['Pedido de exames em folha de prescrição é pedido de exame (hoje falha: cai em receita)', 'pedido-exame',
    'PRESCRIÇÃO\nNome do paciente: Beltrano Exemplo\nDr. Fulano de Tal CRM 00000 RQE 0000\nTomografia de abdome\nEndoscopia digestiva alta\n' +
    'CRM 00000 RQE 0000\nPaciente: Beltrano Exemplo', 2],
  ['Atestado com paciente e CRM é atestado (hoje falha: cai em receita)', 'atestado',
    'ATESTADO\nAtesto para fins de trabalho que o paciente esteve sob meus cuidados nesta data.\nPaciente: Beltrano Exemplo\n' +
    'Dr. Fulano de Tal CRM 00000 RQE 0000', 2],
  ['Relatório médico sem remédio não é receita nem ingresso (hoje falha: cai em receita)', 'livre',
    'RELATÓRIO MÉDICO\nPaciente: Beltrano Exemplo\nPaciente em acompanhamento no setor de cardiologia desde 2024.\n' +
    'O paciente passou pelo setor de imagem e fez os exames de rotina, sem alteração. Sem queixas no momento.\n' +
    'Segue em acompanhamento a cada seis meses, com retorno marcado.\nDr. Fulano de Tal CRM 00000', 2],
  ['Receita de verdade, com remédio e dose, continua receita', 'receita-medica',
    'RECEITUÁRIO\nPaciente: Beltrano Exemplo\nUso oral\nRemédio Exemplo 500 mg\nTomar 1 comprimido a cada 8 horas por 7 dias\nDr. Fulano de Tal CRM 00000', 2],

  ['Receita com o remédio em letra de mão (só o cabeçalho e o CRM saem) continua receita', 'receita-medica',
    'PRESCRIÇÃO\nDr. Fulano de Tal\nCRM 00000\nClínica Exemplo, Rua Exemplo 100', 2],
  ['Pedaço de cupom só com a faixa dos tributos continua cupom fiscal', 'nfce',
    'R$ 2,10 TRIBUTOS TOTAIS INCIDENTES (LEI FEDERAL 12.741/2012)\nTRIBUTOS CF. LC 000/0000: R$ 0,50', 3],

  // ---- Guardas: os papéis de dinheiro continuam no leitor de dinheiro
  ['Canhoto de cartão continua canhoto', 'cartao',
    'REDE\nVIA CLIENTE\nCRÉDITO À VISTA\nVISA\nVALOR: 35,00\nNSU 000000 AUT 000000\n10/03/2026 12:30', 3],
  ['Conta de restaurante continua conta', 'conta',
    'RESTAURANTE EXEMPLO\nMESA 12\nPESSOAS: 2\n2 X 15,00 REFRIGERANTE 30,00\n1 X 50,00 PRATO DO DIA 50,00\nSUBTOTAL 80,00\nSERVIÇO 10% 8,00\nTOTAL 88,00', 3],
  ['Cupom fiscal continua cupom fiscal', 'nfce',
    'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nDANFE NFC-e\nDocumento Auxiliar da Nota Fiscal de Consumidor Eletrônica\n' +
    'ITEM QTDE UN VL ITEM\n001 ARROZ 5KG 1 UN X 25,00 25,00\nQTDE TOTAL DE ITENS 1\nVALOR TOTAL R$ 25,00\nCONSUMIDOR NÃO IDENTIFICADO\nCHAVE DE ACESSO\n' +
    '0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000\nPROTOCOLO DE AUTORIZAÇÃO 000000000000000', 3],
  ['Nota de serviço da prefeitura vai para o leitor de nota, não para conta de restaurante (hoje falha: cai em conta)', 'nfce',
    'PREFEITURA DO MUNICÍPIO DE EXEMPLO\nNOTA FISCAL DE SERVIÇOS ELETRÔNICA - NFS-e\nCódigo de verificação ABCD-EFGH\nPRESTADOR DE SERVIÇOS\n' +
    'Empresa Exemplo Ltda\nTOMADOR DE SERVIÇOS\nPessoa jurídica\nDISCRIMINAÇÃO DOS SERVIÇOS\nManutenção mensal\nVALOR TOTAL DO SERVIÇO R$ 300,00', 2]
];

const L = motor();
let falhas = 0, certos = 0;
CASOS.forEach(([nome, esperado, texto, vezes = 1]) => {
  const veio = L.texto.detectDocType(Array.from({ length: vezes }, () => ({ text: texto })));
  if (veio === esperado) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log(`  ✗ ${nome} — esperado ${esperado}, veio ${veio}`); }
});
console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
process.exit(falhas ? 1 : 0);
