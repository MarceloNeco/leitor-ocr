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
const duas = (tipo, t) => ler(tipo, t, t);
// a conta de luz: o rótulo numa linha, outro rótulo no meio, e embaixo o mês, a unidade e o total; no resto da folha, a lista de itens
const LUZ = (rotulo, valor) => 'ENERGIA EXEMPLO S.A.\nCONTA DE LUZ\n' + rotulo + '\nMES UNIDADE\n03 2026 ' + valor + '\nCONSUMO KWH 150 0,82 123,00\nBANDEIRA TARIFARIA 4,10';
const CUPOM = 'MERCADO EXEMPLO\nCUPOM FISCAL\nDESCRICAO QTD VALOR\nARROZ 5KG 1 25,00\nFEIJAO 1KG 1 10,00\nTOTAL R$ 35,00\n10/03/2026 12:30';

// uma data de dois anos atrás (dia e mês de 60 dias atrás): o ano lido errado "vira" o ano mais recente, e não pode ganhar do ano lido certo
const ANTIGA = (() => {
  const d = new Date(Date.now() - 60 * 86400000), dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
  return { certa: `${dd}/${mm}/${d.getFullYear() - 2}`, malLida: `${dd}/${mm}/${d.getFullYear() + 48}`, recente: `${dd}/${mm}/${d.getFullYear()}` };
})();
const NOTA_ANTIGA = data => NOTA_SERVICO.replace('10/03/2026', data);

// um papel de sete anos atrás (dia e mês de 60 dias atrás): mais velho do que os cinco anos que a regra da data aceitava
const VELHA = (() => {
  const d = new Date(Date.now() - 60 * 86400000), dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
  return { certa: `${dd}/${mm}/${d.getFullYear() - 7}`, recente: `${dd}/${mm}/${d.getFullYear()}`, doisDigitos: `${dd}/${mm}/${String(d.getFullYear() - 7).slice(2)}` };
})();
const CUPOM_DE = data => CUPOM.replace('10/03/2026', data);
const PIX_DE = data => 'BANCO EXEMPLO\nComprovante de transferência Pix\nValor R$ 150,00\nData do pagamento ' + data + '\nQuem recebeu\nNome: Fulano Exemplo\nID da transação E000';
// recibo digitado e orçamento de marcenaria, inventados
const RECIBO = (valor, ano = 2026) => 'RECIBO\nDeclaro para os devidos fins que a profissional Fulana de Tal,\nportadora do CPF: 000.000.000-00, recebeu o pagamento de ' + valor + '\n(quatrocentos e oitenta reais) referente a realização de 10 sessões de fisioterapia\nCidade Exemplo, 10 de março de ' + ano;
const ORCAMENTO = fim => 'ORÇAMENTO Nº 000123\nCliente: Fulano de Tal\nDescrição Qtd Unitário Total\nArmário de cozinha 1 R$ 8.000,00 R$ 8.000,00\nBancada 1 R$ 4.500,00 R$ 4.500,00\nValidade da proposta: 10 dias\n' + fim + '\nCondições de pagamento: a combinar';
// o comprovante de transferência do app do banco: "valor" numa linha, o valor na de baixo, depois a data e de/para
const COMPROVANTE_TRANSF = valor => 'valor\n' + valor + '\ndata da transferência\n05/03/2024\nde\nFulano de Tal\nagência 0001 conta 12345-6\npara\nBeltrana de Tal\nagência 0002 conta 7654321-0\nautenticação\n0A1B2C3D4E5F0A1B2C3D4E5F';
// a tela do app do banco depois de pagar um boleto: o valor sozinho na linha, em letra grande, e o rótulo embaixo
const TELA_BANCO = valor => 'pagamento realizado\n' + valor + '\nvalor pago via boleto\npara\nCondomínio Exemplo\nde\nFulano de Tal\nrealizado em\n09/03/2026 às 17:02:12\nver comprovante';
// o texto que veio de um arquivo (PDF com texto): exato, uma leitura só
const lerArquivo = (tipo, texto) => {
  const r = L.texto.buildResult([Object.assign(leitura(texto, undefined), { exato: true })], tipo, [], 0, [], []);
  return { data: (r.fields.find(f => f.key === 'Data') || {}).val || '' };
};
// duas leituras feitas do mesmo jeito (mesmo tamanho, contraste e giro) erram igual: uma não confirma a outra
const lerIguais = (tipo, texto) => {
  const r = L.texto.buildResult([leitura(texto, 1), leitura(texto, 1)], tipo, [], 0, [], []);
  return { data: (r.fields.find(f => f.key === 'Data') || {}).val || '' };
};

// ---- textos inventados para os achados da revisão independente da 0.9.23
// recibo curto, com o valor escrito do jeito que vier
const RECIBO_DE = valor => 'RECIBO\nRecebi de Fulano de Tal a importância de ' + valor + '\nreferente a aulas de violão\nPor ser verdade firmo o presente';
// orçamento em tabela: o cabeçalho das colunas e o que vem depois dos itens
const ORC_TABELA = (cabecalho, fim) => 'ORÇAMENTO Nº 12\nCliente: Fulano de Tal\n' + cabecalho + '\nArmário de cozinha 1 8.000,00 8.000,00\nBancada 1 4.500,00 4.500,00\nValidade da proposta: 10 dias\n' + fim + '\nPrazo de entrega: 30 dias';
// a compra de cinco dias atrás e outra data, por extenso, de dois dias atrás (promoção, sorteio)
const PERTO = (() => {
  const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const compra = new Date(Date.now() - 5 * 86400000), depois = new Date(Date.now() - 2 * 86400000);
  return { compra: `${String(compra.getDate()).padStart(2, '0')}/${String(compra.getMonth() + 1).padStart(2, '0')}/${compra.getFullYear()}`, depoisExtenso: `${depois.getDate()} de ${nomes[depois.getMonth()]} de ${depois.getFullYear()}` };
})();
const PIX_COM = (antes, data) => 'Comprovante de Pix\n' + antes + '\nValor R$ 150,00\n' + data + ' às 14:22\nQuem recebeu\nFulano Exemplo';
const TELA_JUROS = doc => 'pagamento realizado\n& 512,00\nvalor pago via boleto\n' + doc + '\njuros 32,00\nrealizado em\n09/03/2026';

// nota fiscal com uma chave de acesso inventada (CNPJ de zeros, emissão em março de 2019, dígito verificador certo)
const NOTA_COM_CHAVE = data => 'DANFE\nDocumento Auxiliar da Nota Fiscal Eletrônica\nCHAVE DE ACESSO\n3519 0300 0000 0000 0000 5500 1000 0001 2310 0000 0008\nDATA DA EMISSÃO ' + data + '\nVALOR TOTAL DA NOTA 35,00';

// um campo qualquer do papel (os casos do canhoto olham a autorização)
const campoDe = (tipo, chave, ...textos) => {
  const r = L.texto.buildResult(textos.map((t, i) => leitura(t, i + 1)), tipo, [], 0, [], []);
  return (r.fields.find(f => f.key === chave) || {}).val || '';
};
const CANHOTO = meio => 'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nVIA CLIENTE\nCREDITO A VISTA\n' + meio + '\nVALOR R$ 35,00\n10/12/2026 12:30';
// a foto de um extrato com duas linhas certas e mais uma: devolve "data valor" dessa terceira, ou quantos lançamentos saíram
const extratoCom = linha => {
  const texto = 'BANCO EXEMPLO S.A.\nEXTRATO DE CONTA CORRENTE\nAgência 0001 Conta 12345-6\nData Histórico Valor Saldo\n01/03/2026 SALDO ANTERIOR 1.000,00\n' +
    '02/03/2026 PIX RECEBIDO FULANO EXEMPLO 200,00 1.200,00\n03/03/2026 COMPRA CARTAO LOJA EXEMPLO -50,00 1.150,00\n' + linha;
  const itens = L.resultado({ readings: [leitura(texto, 1), leitura(texto, 2)], tipo: 'extrato', codes: [], tilt: 0, grandes: [], datas: [], label: 'foto' }).itens || [];
  return itens.length === 3 ? itens[2].data + ' ' + itens[2].valor.toFixed(2) : itens.length + ' lançamentos';
};

const CASOS = [
  // ---- Valor: o rótulo do total no fim de uma linha e o número na linha de baixo
  ['Nota em folha: o total na linha de baixo vai para o campo quando duas leituras concordam (hoje falha: fica vazio)',
    () => ler('nfce', NOTA('1.234,56'), NOTA_RUIM), r => r.valor === 1234.56],
  ['Nota em folha lida uma vez só: o total não vai sozinho para o campo',
    () => ler('nfce', NOTA('1.234,56')), r => r.valor === null],
  ['Nota em folha: leituras que discordam do total (uma perdeu o milhar) deixam o campo vazio',
    () => ler('nfce', NOTA('1.234,56'), NOTA('234,56')), r => r.valor === null],
  ['Nota em folha que abrevia o rótulo ("V. TOTAL DA NOTA", colado numa leitura): o total de baixo do rótulo vale (hoje falha: sem valor)',
    () => ler('nfce', NOTA('1.350,00').replace('VALOR TOTAL DO IPI VALOR TOTAL DA NOTA', 'VALOR TOTAL IPI V. TOTAL DA NOTA'), NOTA('1.350,00').replace('VALOR TOTAL DO IPI VALOR TOTAL DA NOTA', 'VALOR TOTAL IPI [V. TOTAL DANOTA')), r => r.valor === 1350],
  ['Nota em folha: "V. TOTAL PRODUTOS" (abreviado) continua não sendo o total da nota',
    () => ler('nfce', NOTA('1.350,00').replace('VALOR TOTAL DO IPI VALOR TOTAL DA NOTA', 'VALOR TOTAL IPI V. TOTAL PRODUTOS'), NOTA('1.350,00').replace('VALOR TOTAL DO IPI VALOR TOTAL DA NOTA', 'VALOR TOTAL IPI V. TOTAL PRODUTOS')), r => r.valor === null],
  ['Comprovante de pagamento de boleto: "valor do pagamento" numa linha e o número na de baixo (hoje falha: fica vazio)',
    () => ler('boleto', RECIBO_BOLETO, RECIBO_BOLETO), r => r.valor === 480],
  ['Nota de serviço da prefeitura: "valor total do serviço" é o valor (hoje falha: a linha com "serviço" é pulada)',
    () => ler('nfce', NOTA_SERVICO, NOTA_SERVICO), r => r.valor === 300],
  ['Cupom de restaurante: a linha "serviço 10%" continua fora, vale o "a pagar"',
    () => ler('nfce', CUPOM_SERVICO, CUPOM_SERVICO), r => r.valor === 55],
  ['Cupom: o cabeçalho "VALOR" da lista de itens não faz do primeiro item o valor',
    () => ler('nfce', CUPOM, CUPOM), r => r.valor === 35],

  // ---- Valor: achados da revisão independente de 01/01/2027 (cada um falhava antes do conserto)
  ['Cupom pago em dinheiro: o dinheiro entregue, embaixo de "valor pago", não é o valor',
    () => duas('nfce', 'MERCADO EXEMPLO LTDA\nNFC-e\nVALOR TOTAL 35,00\nFORMA PAGAMENTO VALOR PAGO\nDINHEIRO 50,00\nTROCO 15,00'), r => r.valor === 35],
  ['Cupom pago em dinheiro, com "R$" no total e no cabeçalho do pagamento: vale o total',
    () => duas('nfce', 'MERCADO EXEMPLO LTDA\nNFC-e\nVALOR TOTAL R$ 35,00\nFORMA PAGAMENTO VALOR PAGO (R$)\nDINHEIRO 50,00\nTROCO 15,00'), r => r.valor === 35],
  ['Boleto: o desconto ou a multa embaixo de um quadro vazio não são o valor',
    () => duas('boleto', 'BANCO EXEMPLO\nBENEFICIARIO Condominio Exemplo\nVALOR DO DOCUMENTO\n(-) DESCONTO 10,00\nVALOR COBRADO\nMULTA 2,00%'), r => r.valor === null],
  ['Boleto: a mora escrita embaixo do "valor cobrado" vazio não ganha do valor do documento',
    () => duas('boleto', 'BANCO EXEMPLO\n(=) VALOR DO DOCUMENTO 480,00\n(=) VALOR COBRADO\nAPOS O VENCIMENTO COBRAR MORA DE R$ 950,00'), r => r.valor === 480],
  ['Boleto: a data embaixo do "valor do documento" não vira valor',
    () => duas('boleto', 'BANCO EXEMPLO\nVALOR DO DOCUMENTO\n10.03.26'), r => r.valor === null],
  ['Comprovante de boleto: a data embaixo de "valor do pagamento" não vira valor',
    () => duas('boleto', 'Comprovante de pagamento de boleto\nValor do pagamento (R$):\n10.03.26'), r => r.valor === null],
  ['Conta: a parte de cada pessoa embaixo de "total a pagar" não ganha do total',
    () => duas('conta', 'BAR EXEMPLO\nMESA 2\nTOTAL 88,00\nTOTAL A PAGAR (R$)\nPOR PESSOA 44,00'), r => r.valor === 88],
  ['Canhoto: a parcela embaixo de "valor pago" não é o valor',
    () => duas('cartao', 'VIA CLIENTE\nVALOR PAGO\nPARCELA 3X 33,40\nNSU 000000'), r => r.valor === null],
  ['Cupom de restaurante: "valor do serviço" é a taxa, vale o total',
    () => duas('nfce', 'RESTAURANTE EXEMPLO\nCUPOM FISCAL\nPRATO 50,00\nVALOR DO SERVICO R$ 5,00\nTOTAL 55,00\n10/03/2026'), r => r.valor === 55],
  ['Nota de serviço com imposto retido: vale o valor líquido, como antes',
    () => duas('nfce', 'PREFEITURA\nNFS-e\nVALOR TOTAL DO SERVIÇO R$ 1.000,00\nISS RETIDO 50,00\nVALOR LIQUIDO DA NOTA R$ 950,00'), r => r.valor === 950],
  ['Linha com milhares de espaços depois do rótulo não trava a leitura',
    () => { const t0 = Date.now(); duas('boleto', 'VALOR DO PAGAMENTO' + ' '.repeat(3000) + 'X\nVALOR TOTAL DA NOTA' + ' '.repeat(3000) + 'X'); return { ms: Date.now() - t0 }; }, r => r.ms < 1000],

  // ---- Valor: o ponto do milhar que sumiu (melhoria 6)
  ['Duas leituras sem o milhar e uma com ele: fica em dúvida, com as duas opções (hoje falha: mostra o menor)',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 1.234,56\nNSU 000000'),
    r => r.valor === null && r.opcoes.includes(234.56) && r.opcoes.includes(1234.56)],
  ['Três leituras iguais continuam indo para o campo',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000', 'VIA CLIENTE\nVALOR: 234,56\nNSU 000000'), r => r.valor === 234.56],

  // ---- Data
  ['Data com ponto e espaço ("05. 03. 2026") é aceita (hoje falha: fica vazia)',
    () => ler('livre', 'DECLARAÇÃO\nEmitida em 05. 03. 2026\nAssinatura', 'DECLARAÇÃO\nEmitida em 05. 03. 2026\nAssinatura'), r => r.data === '05/03/2026'],
  ['Nota de dois anos atrás: o ano lido certo em duas leituras ganha do ano mal lido de outra (visto no lote de 01/01: mostrava o ano atual)',
    () => ler('nfce', NOTA_ANTIGA(ANTIGA.certa), NOTA_ANTIGA(ANTIGA.malLida), NOTA_ANTIGA(ANTIGA.certa) + '\nObrigado'), r => r.data === ANTIGA.certa],
  ['Nota de dois anos atrás com o ano lido certo numa leitura só e mal lido nas outras duas: vale o ano lido',
    () => ler('nfce', NOTA_ANTIGA(ANTIGA.malLida), NOTA_ANTIGA(ANTIGA.certa), NOTA_ANTIGA(ANTIGA.malLida) + '\nObrigado'), r => r.data === ANTIGA.certa],
  ['Ano mal lido em todas as leituras continua valendo o ano mais recente, como antes',
    () => ler('nfce', NOTA_ANTIGA(ANTIGA.malLida), NOTA_ANTIGA(ANTIGA.malLida) + '\nObrigado'), r => r.data === ANTIGA.recente],
  // ---- Data de papel antigo (treino de 02/01/2027: nos papéis de mais de cinco anos o app trocava o ano pelo atual,
  // ou deixava a data vazia). O ano como está escrito vale quando duas leituras feitas de jeitos diferentes o leram igual
  ['Cupom de sete anos atrás, com o ano lido igual em duas leituras: a data é a do papel (hoje falha: mostra o ano atual)',
    () => ler('nfce', CUPOM_DE(VELHA.certa), CUPOM_DE(VELHA.certa) + '\nObrigado'), r => r.data === VELHA.certa],
  ['Canhoto de sete anos atrás com o ano em dois dígitos, igual em duas leituras: a data é a do papel (hoje falha: mostra o ano atual)',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 35,00\n' + VELHA.doisDigitos + ' 12:30', 'VIA CLIENTE\nVALOR: 35,00\n' + VELHA.doisDigitos + ' 12:30\nNSU 000000'), r => r.data === VELHA.certa],
  ['Cupom com o ano antigo numa leitura só e o ano atual na outra: vale o atual (uma leitura sozinha pode ter errado o ano)',
    () => ler('nfce', CUPOM_DE(VELHA.certa), CUPOM_DE(VELHA.recente) + '\nObrigado'), r => r.data === VELHA.recente],
  ['Cupom com o ano antigo numa leitura só e nenhuma data na outra: continua o ano mais recente, como antes',
    () => ler('nfce', CUPOM_DE(VELHA.certa), CUPOM.replace('10/03/2026 12:30', 'Obrigado')), r => r.data === VELHA.recente],
  ['Cupom com o ano antigo igual em duas leituras feitas do mesmo jeito: uma não confirma a outra, continua o ano mais recente',
    () => lerIguais('nfce', CUPOM_DE(VELHA.certa)), r => r.data === VELHA.recente],
  ['Comprovante de Pix de sete anos atrás, data igual em duas leituras: a data aparece (hoje falha: fica vazia)',
    () => ler('transferencia', PIX_DE(VELHA.certa), PIX_DE(VELHA.certa) + '\nObrigado'), r => r.data === VELHA.certa],
  ['Comprovante de Pix com a data antiga numa leitura só: continua sem data, como antes',
    () => ler('transferencia', PIX_DE(VELHA.certa), PIX_DE('')), r => r.data === ''],
  ['Comprovante de Pix de sete anos atrás em arquivo (texto exato): a data vale com uma leitura só (hoje falha: fica vazia)',
    () => lerArquivo('transferencia', PIX_DE(VELHA.certa)), r => r.data === VELHA.certa],
  ['Cupom em arquivo (texto exato) de sete anos atrás: a data é a do papel (hoje falha: mostra o ano atual)',
    () => lerArquivo('nfce', CUPOM_DE(VELHA.certa)), r => r.data === VELHA.certa],
  ['Ano de antes de 1990 igual em duas leituras não é aceito: em papel de dinheiro é ano mal lido, como antes',
    () => ler('transferencia', PIX_DE(VELHA.certa.slice(0, 6) + '1975'), PIX_DE(VELHA.certa.slice(0, 6) + '1975') + '\nObrigado'), r => r.data === ''],
  ['Ano futuro igual em duas leituras continua sem valer, como antes',
    () => ler('transferencia', PIX_DE(VELHA.certa.slice(0, 6) + (new Date().getFullYear() + 40)), PIX_DE(VELHA.certa.slice(0, 6) + (new Date().getFullYear() + 40)) + '\nObrigado'), r => r.data === ''],
  ['A data de nascimento não é a data do papel: vale a de emissão (hoje falha: mostra a de nascimento)',
    () => ler('livre', 'FICHA\nData de nascimento: 12/05/1980\nData de emissão: 10/03/2026', 'FICHA\nData de nascimento: 12/05/1980\nData de emissão: 10/03/2026'), r => r.data === '10/03/2026'],
  ['Papel que só tem a data de nascimento fica sem data (hoje falha: mostra a de nascimento)',
    () => ler('livre', 'FICHA\nNome: Fulano de Tal\nNascimento: 12/05/1980', 'FICHA\nNome: Fulano de Tal\nNascimento: 12/05/1980'), r => r.data === ''],
  ['A data de um canhoto continua sendo lida',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 35,00\n10/03/2026 12:30', 'VIA CLIENTE\nVALOR: 35,00\n10/03/2026 12:30'), r => r.data === '10/03/2026'],
  ['O sobrenome "Nascimento" na linha de cima não apaga a data da compra',
    () => duas('cartao', 'PADARIA EXEMPLO\nVIA CLIENTE\nVALOR: 35,00\nOPERADOR: MARIA NASCIMENTO\n10/03/2026 12:30\nNSU 000000'), r => r.data === '10/03/2026'],
  ['A loja chamada "Nascimento" na mesma linha não apaga a data da compra',
    () => duas('cartao', 'VIA CLIENTE\nPADARIA NASCIMENTO 10/03/2026 12:30\nVALOR: 35,00'), r => r.data === '10/03/2026'],
  ['Nascimento e emissão na mesma linha: vale a de emissão',
    () => duas('livre', 'FICHA\nNascimento: 12/05/1980 Emissão: 10/03/2026'), r => r.data === '10/03/2026'],

  // ---- Data escrita por extenso (treino de 02/01/2027): a carta, o atestado, o recibo e o contrato fecham com
  // "Cidade, 10 de março de 2026", e o app não lia essa data
  ['Atestado que fecha com "Cidade, 10 de março de 2026": a data aparece (hoje falha: fica vazia)',
    () => duas('atestado', 'ATESTADO\nAtesto que o paciente esteve em consulta.\nCidade Exemplo, 10 de março de 2026\nDr. Fulano de Tal CRM 00000'), r => r.data === '10/03/2026'],
  ['A linha da data por extenso com a assinatura lida na mesma linha: a data aparece (hoje falha: fica vazia)',
    () => duas('livre', 'DECLARAÇÃO\nDeclaro para os devidos fins.\nCidade Exemplo, 5 de fevereiro de 2026 Fulano de Tal'), r => r.data === '05/02/2026'],
  ['"1º de abril de 2026" é o dia primeiro (hoje falha: fica vazia)',
    () => duas('livre', 'DECLARAÇÃO\nDeclaro para os devidos fins.\nCidade Exemplo, 1º de abril de 2026'), r => r.data === '01/04/2026'],
  ['O mês por extenso com uma letra trocada pela leitura ("margo") ainda vale (hoje falha: fica vazia)',
    () => duas('livre', 'DECLARAÇÃO\nDeclaro para os devidos fins.\nCidade Exemplo, 10 de margo de 2026'), r => r.data === '10/03/2026'],
  ['Carta que cita uma data em números no meio do texto e fecha com a data por extenso: vale a do fecho (hoje falha: mostra a do meio)',
    () => duas('livre', 'Prezado senhor,\nconforme a visita de 02/03/2026 segue o combinado.\nCidade Exemplo, 10 de março de 2026\nFulano de Tal'), r => r.data === '10/03/2026'],
  ['Mês que pode ser junho ou julho ("jumho"): não é adivinhado, fica sem data',
    () => duas('livre', 'DECLARAÇÃO\nDeclaro para os devidos fins.\nCidade Exemplo, 10 de jumho de 2026'), r => r.data === ''],
  ['A data de uma lei citada no texto não é a data do papel',
    () => duas('livre', 'CONTRATO\nnos termos da Lei nº 0.000, de 11 de setembro de 1990, as partes combinam o que segue.'), r => r.data === ''],
  ['"Nascido em 12 de maio de 1980" não é a data do papel: vale a do fecho',
    () => duas('livre', 'DECLARAÇÃO\nFulano de Tal, nascido em 12 de maio de 1980, declara o que segue.\nCidade Exemplo, 10 de março de 2026'), r => r.data === '10/03/2026'],
  ['Papel que só tem a data de nascimento por extenso fica sem data',
    () => duas('livre', 'FICHA\nFulano de Tal, nascido em 12 de maio de 1980, declara o que segue.'), r => r.data === ''],
  ['A data com rótulo ("Data de emissão: 05/03/2026") continua ganhando de uma data por extenso no meio de uma frase',
    () => duas('livre', 'RELATÓRIO\nData de emissão: 05/03/2026\nO serviço começou no dia 10 de fevereiro de 2026 e terminou bem depois do previsto pela equipe.'), r => r.data === '05/03/2026'],
  ['"Maio" dentro de uma frase sem ano não vira data',
    () => duas('livre', 'AVISO\nAs 10 de maio de cada ano as portas fecham mais cedo.'), r => r.data === ''],

  // ---- Recibo e orçamento (treino de 02/01/2027): os dois tipos eram lidos como texto, sem o campo Valor
  ['Recibo digitado ("recebeu o pagamento de R$ ...", referente a): sai o valor e a data por extenso (hoje falha: sem valor)',
    () => ler('recibo', RECIBO('R$480,00'), RECIBO('R$480,00')), r => r.valor === 480 && r.data === '10/03/2026'],
  ['Recibo de bloco ("RECIBO" e o valor na mesma linha, a vírgula com espaço numa leitura): sai o valor (hoje falha: sem valor)',
    () => ler('recibo', 'Nº R$\nRECIBO 350, 00\nRecebi de Fulano de Tal\nReferente a consulta\nPara maior clareza firmo o presente\nEmitente', 'Nº R$\nRECIBO 350,00\nRecebi de Fulano de Tal\nReferente a consulta\nPara maior clareza firmo o presente\nEmitente'), r => r.valor === 350],
  ['Recibo que traz o total do serviço e o sinal recebido (dois valores): o campo fica vazio, com os dois como opção',
    () => { const t = 'RECIBO\nValor total do serviço R$ 3.000,00\nRecebi de Fulano de Tal a importância de R$ 1.000,00\nreferente ao sinal da pintura\nCidade Exemplo, 05/03/2026'; const r = L.texto.buildResult([leitura(t, 1), leitura(t, 2)], 'recibo', [], 0, [], []); return { valor: r.valor, opcoes: r.candidates }; },
    r => r.valor === null && r.opcoes.includes(3000) && r.opcoes.includes(1000)],
  ['Recibo com o valor lido diferente nas duas leituras: o campo fica vazio',
    () => ler('recibo', RECIBO('R$480,00'), RECIBO('R$430,00')), r => r.valor === null],
  ['Recibo em que só uma leitura achou o valor: o campo fica vazio',
    () => ler('recibo', RECIBO('R$480,00'), RECIBO('quatrocentos e oitenta')), r => r.valor === null],
  ['Recibo em que o saldo que falta pagar não é o valor recebido',
    () => ler('recibo', RECIBO('R$480,00') + '\nSaldo devedor: R$ 900,00', RECIBO('R$480,00') + '\nSaldo devedor: R$ 900,00'), r => r.valor === 480],
  ['Recibo antigo (2019) com a data lida numa leitura só: a data vale como está escrita, o recibo não é papel de maquininha (hoje falha: sem data)',
    () => ler('recibo', RECIBO('R$480,00', 2019), RECIBO('R$480,00', 2019).replace(/\nCidade.*$/, '')), r => r.valor === 480 && r.data === '10/03/2019'],
  ['Orçamento antigo (2019): a data de emissão lida numa leitura só vale como está escrita (hoje falha: fica a validade)',
    () => ler('orcamento', 'Data: 14/05/2019\n' + ORCAMENTO('TOTAL GERAL: 12.500,00'), ORCAMENTO('TOTAL GERAL: 12.500,00')), r => r.valor === 12500 && r.data === '14/05/2019'],
  ['Recibo: o texto inteiro continua guardado e nenhuma loja é adivinhada (hoje falha: o texto some e a loja sai "RECIBO")',
    () => { const t = RECIBO('R$480,00'), r = L.texto.buildResult([leitura(t, 1), leitura(t, 2)], 'recibo', [], 0, [], []); const c = k => (r.fields.find(f => f.key === k) || {}).val || ''; return { valor: r.valor, texto: c('Texto'), loja: c('Estabelecimento') }; },
    r => r.valor === 480 && /referente a realização/.test(r.texto) && r.loja === ''],
  ['Orçamento: o texto inteiro (os itens) continua guardado e o cliente não vira loja (hoje falha: o texto some)',
    () => { const t = ORCAMENTO('TOTAL GERAL: 12.500,00'), r = L.texto.buildResult([leitura(t, 1), leitura(t, 2)], 'orcamento', [], 0, [], []); const c = k => (r.fields.find(f => f.key === k) || {}).val || ''; return { valor: r.valor, texto: c('Texto'), loja: c('Estabelecimento') }; },
    r => r.valor === 12500 && /Armário de cozinha/.test(r.texto) && r.loja === ''],
  ['Orçamento com "TOTAL GERAL" numa linha só: sai o total (hoje falha: sem valor)',
    () => ler('orcamento', ORCAMENTO('TOTAL GERAL: 12.500,00'), ORCAMENTO('TOTAL GERAL: 12.500,00')), r => r.valor === 12500],
  ['Orçamento: o preço de cada item, mesmo com "R$", não é o total (só a linha do total vale)',
    () => ler('orcamento', ORCAMENTO('Prazo de entrega: 30 dias'), ORCAMENTO('Prazo de entrega: 30 dias')), r => r.valor === null],
  ['Orçamento com o total dos produtos e o total geral (dois totais): o campo fica vazio, com os dois como opção',
    () => { const t = ORCAMENTO('Total dos produtos e serviços: 12.000,00\nFrete: 500,00\nTOTAL GERAL: 12.500,00'); const r = L.texto.buildResult([leitura(t, 1), leitura(t, 2)], 'orcamento', [], 0, [], []); return { valor: r.valor, opcoes: r.candidates }; },
    r => r.valor === null && r.opcoes.includes(12000) && r.opcoes.includes(12500)],
  ['Orçamento com duas opções de total (opção 1 e opção 2): o campo fica vazio',
    () => ler('orcamento', ORCAMENTO('Opção 1 - Total: R$ 5.000,00\nOpção 2 - Total: R$ 7.000,00'), ORCAMENTO('Opção 1 - Total: R$ 5.000,00\nOpção 2 - Total: R$ 7.000,00')), r => r.valor === null],
  ['Orçamento com o subtotal, o desconto e o total: vale o total',
    () => ler('orcamento', ORCAMENTO('Subtotal: 13.000,00\nDesconto: 500,00\nTOTAL: 12.500,00'), ORCAMENTO('Subtotal: 13.000,00\nDesconto: 500,00\nTOTAL: 12.500,00')), r => r.valor === 12500],
  ['Orçamento com o total lido diferente nas duas leituras: o campo fica vazio',
    () => ler('orcamento', ORCAMENTO('TOTAL GERAL: 12.500,00'), ORCAMENTO('TOTAL GERAL: 12.800,00')), r => r.valor === null],

  // ---- Comprovante de transferência do app do banco (treino de 02/01/2027): "valor" numa linha, o valor na de baixo
  ['Comprovante de transferência com "valor" em cima e o valor embaixo: sai o valor e a data da transferência',
    () => ler('transferencia', COMPROVANTE_TRANSF('R$ 1.250,00'), COMPROVANTE_TRANSF('R$ 1.250,00')), r => r.valor === 1250 && r.data === '05/03/2024'],
  ['O mesmo comprovante com o valor lido diferente nas duas leituras: o valor fica vazio',
    () => ler('transferencia', COMPROVANTE_TRANSF('R$ 1.250,00'), COMPROVANTE_TRANSF('R$ 1.280,00')), r => r.valor === null],
  ['Comprovante que também diz quando a transferência foi agendada: vale a data que vem embaixo do rótulo "data da transferência" (hoje falha: fica a do agendamento)',
    () => ler('transferencia', 'Transferência agendada em 01/03/2024 às 10:15\n' + COMPROVANTE_TRANSF('R$ 1.250,00'), 'Transferência agendada em 01/03/2024 às 10:15\n' + COMPROVANTE_TRANSF('R$ 1.250,00')), r => r.valor === 1250 && r.data === '05/03/2024'],
  ['A data embaixo de "data de nascimento" continua não sendo a data do papel',
    () => ler('transferencia', 'data de nascimento\n02/02/1990\n' + COMPROVANTE_TRANSF('R$ 1.250,00'), 'data de nascimento\n02/02/1990\n' + COMPROVANTE_TRANSF('R$ 1.250,00')), r => r.data === '05/03/2024'],

  // ---- Tela do app do banco (treino de 02/01/2027): o valor fica sozinho na linha, em letra grande, e o "R$" dele sai
  // como símbolo numa das leituras; o valor ficava em dúvida com o número certo lido duas vezes
  ['Tela de boleto pago: o valor com "R$" numa leitura e sozinho na linha, com o "R$" ilegível, na outra: o valor aparece (hoje falha: fica em dúvida)',
    () => ler('boleto', TELA_BANCO('R$ 480,00'), TELA_BANCO('& “* 480,00')), r => r.valor === 480],
  ['Tela de transferência: o valor com "R$" numa leitura e sozinho na linha na outra: o valor aparece (hoje falha: fica em dúvida)',
    () => ler('transferencia', 'Transferência realizada\nR$ 150,00\npara\nFulano de Tal\n10/03/2026 às 14:22', 'Transferência realizada\n150,00\npara\nFulano de Tal\n10/03/2026 às 14:22'), r => r.valor === 150],
  ['Tela de boleto pago: a outra leitura leu o número sozinho com um dígito diferente: continua em dúvida',
    () => ler('boleto', TELA_BANCO('R$ 480,00'), TELA_BANCO('& “* 430,00')), r => r.valor === null],
  ['Tela de boleto pago: na outra leitura o número não está sozinho na linha: continua em dúvida',
    () => ler('boleto', TELA_BANCO('R$ 480,00'), TELA_BANCO('protocolo 480,00 de 3')), r => r.valor === null],
  ['Tela de boleto pago: a outra leitura achou outro valor dela: continua em dúvida',
    () => ler('boleto', TELA_BANCO('R$ 480,00'), TELA_BANCO('480,00') + '\nvalor do documento R$ 500,00'), r => r.valor === null],
  ['Tela de boleto pago: uma terceira leitura achou outro valor: continua em dúvida',
    () => ler('boleto', TELA_BANCO('R$ 480,00'), TELA_BANCO('480,00'), TELA_BANCO('R$ 430,00')), r => r.valor === null],
  ['Tela de boleto pago lida duas vezes do mesmo jeito: uma leitura não confirma a outra',
    () => { const r = L.texto.buildResult([leitura(TELA_BANCO('R$ 480,00'), 1), leitura(TELA_BANCO('480,00'), 1)], 'boleto', [], 0, [], []); return { valor: r.valor }; }, r => r.valor === null],
  ['Cupom: o total numa leitura e o mesmo número sozinho na linha na outra não basta (no cupom há muitos números soltos): continua em dúvida, como antes',
    () => ler('nfce', CUPOM, 'MERCADO EXEMPLO\nCUPOM FISCAL\nARROZ 5KG 1\n25,00\nFEIJAO 1KG 1\n10,00\n35,00\n10/03/2026 12:30'), r => r.valor === null],

  // ---- Nome da loja: o rótulo de um quadro do papel nunca é o nome (melhoria 2)
  ['"Prestador de serviços" é o nome de um quadro da nota, não o da loja (hoje falha: vira o nome)',
    () => ler('nfce', 'PRESTADOR DE SERVIÇOS\n0000 0000 0000\nVALOR TOTAL DO SERVIÇO = R$ 300,00', 'PRESTADOR DE SERVIÇOS\n0000 0000 0000\nVALOR TOTAL DO SERVIÇO = R$ 300,00'),
    r => r.loja === ''],
  ['"Dados do pagador" não é o nome da loja (hoje falha: vira o nome)',
    () => ler('boleto', 'DADOS DO PAGADOR\n0000 0000\nVALOR PAGO R$ 480,00', 'DADOS DO PAGADOR\n0000 0000\nVALOR PAGO R$ 480,00'), r => r.loja === ''],
  ['O nome do programa da maquininha no rodapé não é o nome da loja (hoje falha: vira o nome)',
    () => ler('cartao', 'VIA CLIENTE\nVALOR: 35,00\nSITEF FROM FISERV', 'VIA CLIENTE\nVALOR: 35,00\nSITEF FROM FISERV'), r => r.loja === ''],
  ['O nome da maquininha lido com sujeira em volta não é o nome da loja (visto nas fotos antigas: sem o programa da maquininha, sobrava isso)',
    () => duas('cartao', 'ZZ REDE II\nVIA CLIENTE\nVALOR: 35,00\nSITEF FROM FISERV'), r => r.loja === ''],
  ['"CNPJ" mal lido sozinho numa linha não é o nome da loja',
    () => duas('cartao', 'VIA CLIENTE\nVALOR: 35,00\nGNPJ\nSITEF FROM FISERV'), r => r.loja === ''],
  ['Loja cujo nome começa com o nome de uma maquininha continua sendo o nome',
    () => duas('cartao', 'REDE DE POSTOS EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nVIA CLIENTE\nVALOR: 35,00'), r => r.loja === 'REDE DE POSTOS EXEMPLO LTDA'],
  ['A loja lida no alto do papel continua sendo o nome',
    () => ler('nfce', 'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nCUPOM FISCAL\nTOTAL R$ 35,00', 'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nCUPOM FISCAL\nTOTAL R$ 35,00'),
    r => r.loja === 'MERCADO EXEMPLO LTDA'],
  ['Loja com "prestadora de serviços" no nome continua sendo o nome',
    () => duas('nfce', 'EXEMPLO PRESTADORA DE SERVICOS LTDA\nCNPJ 00.000.000/0001-00\nRUA EXEMPLO 10\nCUPOM FISCAL\nTOTAL R$ 35,00\nVOLTE SEMPRE AMIGO'),
    r => r.loja === 'EXEMPLO PRESTADORA DE SERVICOS LTDA'],
  ['"Razão social: loja" na mesma linha: o nome é a loja, sem o rótulo',
    () => duas('nfce', 'RAZAO SOCIAL: PADARIA EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nRUA EXEMPLO 10\nCUPOM FISCAL\nTOTAL R$ 35,00\nAGRADECEMOS A PREFERENCIA'),
    r => r.loja === 'PADARIA EXEMPLO LTDA'],
  ['Boleto: o nome é o do beneficiário, nunca o do pagador nem outra linha',
    () => duas('boleto', 'BENEFICIARIO: CONDOMINIO EXEMPLO LTDA\nPAGADOR: FULANO EXEMPLO\nVALOR 480,00\nPAGAVEL EM QUALQUER BANCO'),
    r => r.loja === 'CONDOMINIO EXEMPLO LTDA'],
  ['Nota de serviço: "prestador: loja" na mesma linha é o nome da loja',
    () => duas('nfce', 'NFS-E\nPRESTADOR: OFICINA EXEMPLO LTDA\nVALOR TOTAL 35,00\nMANUTENCAO MENSAL'),
    r => r.loja === 'OFICINA EXEMPLO LTDA'],

  // ---- O que três expressões do canhoto e do extrato garantem. Na 0.9.22 elas foram reescritas sem o "olhar para
  // trás", que o iPhone antigo não entende; estes casos fixam o resultado, para a reescrita não mudar nada
  ['Canhoto em cima de um cupom: o "protocolo de autorização" do cupom não é a autorização do canhoto',
    () => campoDe('cartao', 'Autorização', CANHOTO('PROTOCOLO DE AUTORIZACAO: 123456789012')), r => r === ''],
  ['Canhoto com o protocolo do cupom e, depois, a autorização dele: vale a do canhoto',
    () => campoDe('cartao', 'Autorização', CANHOTO('PROTOCOLO DE AUTORIZACAO: 123456789012\nAUT 0654321')), r => r === '0654321'],
  ['Canhoto: "AUTORIZACAO = 0012345" continua lida',
    () => campoDe('cartao', 'Autorização', CANHOTO('AUTORIZACAO = 0012345')), r => r === '0012345'],
  ['Extrato: um número de referência com ponto e vírgula, no meio da linha, não vira o valor do lançamento',
    () => extratoCom('04/03/2026 PAGAMENTO CONTA REF 1234.567,89 -100,00 1.050,00'), r => r === '04/03/2026 -100.00'],
  ['Extrato: uma referência em forma de ano/mês/dia na descrição não é uma segunda data, e o lançamento fica',
    () => extratoCom('04/03/2026 TARIFA REF 2026/03/04 LOJA EXEMPLO -10,00 1.140,00'), r => r === '04/03/2026 -10.00'],

  // ---- Achados da revisão independente da 0.9.23 (cada um reproduzido antes do conserto)
  // 1. valor sem centavos no recibo e no orçamento: a regra da "vírgula perdida" do cupom dividia por 100
  ['Recibo com o valor sem centavos ("R$ 1500"): não vira 15,00; o campo fica vazio (hoje falha: mostra 15,00)',
    () => duas('recibo', RECIBO_DE('R$ 1500')), r => r.valor === null && !r.opcoes.includes(15)],
  ['Recibo com "R$ 350": não vira 3,50 (hoje falha)',
    () => duas('recibo', RECIBO_DE('R$ 350')), r => r.valor === null && !r.opcoes.includes(3.5)],
  ['Orçamento com "TOTAL: R$ 12500": não vira 125,00 (hoje falha)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Preço', 'TOTAL: R$ 12500')), r => r.valor === null && !r.opcoes.includes(125)],
  ['Recibo com os centavos escritos continua com o valor',
    () => duas('recibo', RECIBO_DE('R$ 1.500,00')), r => r.valor === 1500],
  ['Pix com "Valor R$ 150", sem centavos: não vira 1,50 (hoje falha; já era assim na versão publicada)',
    () => duas('transferencia', PIX_DE(VELHA.recente).replace('150,00', '150')), r => r.valor === null && !r.opcoes.includes(1.5)],
  ['Comprovante de boleto pago com "Valor pago R$ 1500", sem centavos: não vira 15,00 (hoje falha; já era assim)',
    () => duas('boleto', 'Pagamento realizado\nValor pago R$ 1500\nConta debitada 0000'), r => r.valor === null && !r.opcoes.includes(15)],
  ['Canhoto de maquininha com a vírgula perdida na leitura ("R$ 3500" no lugar de "R$ 35,00"): continua 35,00, porque a maquininha sempre imprime os centavos',
    () => duas('cartao', 'VIA CLIENTE\nVALOR: R$ 3500\nNSU 000000'), r => r.valor === 35],
  // 2. orçamento: um número que não é o total
  ['Orçamento em tabela com a coluna "Valor total" e o total escrito como "Valor final": o preço do primeiro item não é o total (hoje falha: mostra 8.000,00)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Valor unit. Valor total', 'Valor final: R$ 12.500,00')), r => r.valor === null],
  ['Orçamento em tabela com a coluna "Valor total" e sem linha de total: campo vazio (hoje falha: mostra 8.000,00)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Valor unit. Valor total', 'Forma: a combinar')), r => r.valor === null],
  ['Orçamento em tabela com a coluna "Valor total" e "TOTAL GERAL" no fim: sai o total geral (hoje falha: fica em dúvida com o primeiro item)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Valor unit. Valor total', 'TOTAL GERAL: 12.500,00')), r => r.valor === 12500],
  ['Orçamento com "total de materiais", mão de obra e "valor final": o total parcial não é o total (hoje falha: mostra 5.000,00)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Preço', 'Total de materiais: R$ 5.000,00\nMão de obra: R$ 3.000,00\nValor final: R$ 8.000,00').replace(/\n(?:Armário|Bancada)[^\n]*/g, '')), r => r.valor === null && r.opcoes.includes(8000)],
  ['Orçamento com total parcial e total geral acima de 100 mil: o parcial não sobra sozinho (hoje falha: mostra 80.000,00)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Preço', 'Total de materiais: R$ 80.000,00\nTOTAL GERAL: R$ 130.000,00').replace(/\n(?:Armário|Bancada)[^\n]*/g, '')), r => r.valor === null && r.opcoes.includes(130000)],
  ['Orçamento com "total de horas" e o valor em outra linha: as horas não são o total (hoje falha: mostra 40,00)',
    () => duas('orcamento', ORC_TABELA('Descrição Qtd Preço', 'Total de horas: 40,00\nValor: R$ 4.000,00').replace(/\n(?:Armário|Bancada)[^\n]*/g, '')), r => r.valor === null],
  ['Recibo que cita uma parcela e o total acima de 100 mil: dois valores, campo vazio com os dois como opção (hoje falha: o total some e sobra a parcela)',
    () => duas('recibo', 'RECIBO\nRecebi de Fulano de Tal a importância de R$ 50.000,00\nreferente à primeira parcela do veículo, de um total de R$ 150.000,00\nPor ser verdade firmo o presente'),
    r => r.valor === null && r.opcoes.includes(50000) && r.opcoes.includes(150000)],
  // 3. o valor sozinho na linha (tela do app do banco) com outro número sozinho
  ['Tela de boleto pago com juros: o valor do documento, lido com "R$" numa leitura e sozinho na outra, não é confirmado quando há outro valor sozinho na linha (hoje falha: mostra o do documento)',
    () => ler('boleto', TELA_JUROS('valor do documento R$ 480,00'), TELA_JUROS('valor do documento\n& 480,00')), r => r.valor === null],
  ['Tela do app do banco em três leituras, uma delas com o milhar na frente: o valor sem o milhar não é confirmado (hoje falha)',
    () => ler('boleto', TELA_BANCO('R$ 250,00'), TELA_BANCO('250,00'), TELA_BANCO('1.250,00')), r => r.valor === null],
  // 4. a data por extenso de uma promoção ou sorteio
  ['Cupom com "promoção válida até" uma data por extenso: a data é a da compra (hoje falha: fica a da promoção)',
    () => duas('nfce', CUPOM_DE(PERTO.compra) + '\nPromoção válida até ' + PERTO.depoisExtenso), r => r.data === PERTO.compra],
  ['Canhoto com "sorteio dia" e uma data por extenso: a data é a da compra (hoje falha)',
    () => duas('cartao', 'VIA CLIENTE\nVALOR: 35,00\nNSU 000000\n' + PERTO.compra + ' 12:30\nSorteio dia ' + PERTO.depoisExtenso), r => r.data === PERTO.compra],
  ['Aviso com "válida até" uma data por extenso e mais nenhuma data: não é a data do papel (hoje falha)',
    () => duas('livre', 'AVISO AOS CLIENTES\nPromoção válida até 31 de dezembro de 2026 em todas as lojas.'), r => r.data === ''],
  // 5. uma data antiga qualquer não ganha da data de agora
  ['Pix de agora que diz "cliente desde" uma data antiga: a data é a do Pix (hoje falha: fica a antiga)',
    () => duas('transferencia', PIX_COM('Cliente desde 10/05/2010', VELHA.recente)), r => r.data === VELHA.recente],
  ['Canhoto de agora com "estabelecimento desde" uma data antiga: a data é a da compra (hoje falha)',
    () => duas('cartao', 'VIA CLIENTE\nEstabelecimento desde 10/05/2010\nVALOR: 35,00\nNSU 000000\n' + VELHA.recente + ' 12:30'), r => r.data === VELHA.recente],
  ['Pix com o ano antigo em duas leituras e o ano de agora em outra: vale o de agora (o ano antigo pode ser erro de leitura; hoje falha)',
    () => ler('transferencia', PIX_DE(VELHA.certa), PIX_DE(VELHA.certa) + '\nObrigado', PIX_DE(VELHA.recente) + '\nVolte sempre'), r => r.data === VELHA.recente],
  ['Pix antigo que diz "cliente desde" uma data mais antiga ainda: a data é a do Pix (hoje falha)',
    () => duas('transferencia', PIX_COM('Cliente desde 10/05/2010', VELHA.certa)), r => r.data === VELHA.certa],
  // 6. "data de vencimento" em cima da data não é a data do pagamento
  ['Tela de boleto pago com "realizado em" e, depois, "data de vencimento": a data é a do pagamento (hoje falha: fica o vencimento)',
    () => duas('boleto', 'pagamento realizado\nR$ 480,00\nvalor pago via boleto\npara\nCondomínio Exemplo\nrealizado em\n09/03/2026 às 17:02\ndata de vencimento\n15/03/2026\nver comprovante'), r => r.data === '09/03/2026'],
  // 7. datas por extenso que não são a do papel
  ['Contrato que cita uma lei com a data quebrada em duas linhas: vale a data do fecho (hoje falha: fica a da lei)',
    () => duas('livre', 'CONTRATO\nnos termos da Lei nº 0.000,\nde 11 de setembro de 1990, as partes combinam o que segue.\nCidade Exemplo, 10 de março de 2026\nFulano de Tal'), r => r.data === '10/03/2026'],
  ['O mesmo contrato sem o fecho: a data da lei não é a do papel (hoje falha)',
    () => duas('livre', 'CONTRATO\nnos termos da Lei nº 0.000,\nde 11 de setembro de 1990, as partes combinam o que segue.\nFulano de Tal'), r => r.data === ''],
  ['Declaração que diz "nasceu em" uma data por extenso: não é a data do papel (hoje falha)',
    () => duas('livre', 'DECLARAÇÃO\nFulano de Tal nasceu em 12 de maio de 1980 e declara o que segue.'), r => r.data === ''],
  ['Papel que diz "fundada em" uma data por extenso e traz a data de emissão em números: vale a de emissão (hoje falha)',
    () => duas('livre', 'DECLARAÇÃO\nFundada em 5 de maio de 1950, a entidade declara o que segue.\nEmitido 10/03/2026'), r => r.data === '10/03/2026'],
  ['Fecho com "em" depois da cidade ("Cidade Exemplo, em 10 de março de 2026") continua lido',
    () => duas('livre', 'DECLARAÇÃO\nDeclaro o que segue.\nCidade Exemplo, em 10 de março de 2026\nFulano de Tal'), r => r.data === '10/03/2026'],
  // 9. "usar a IA sozinho": o recibo e o orçamento trazem nome, CPF e assinatura, e só vão para a IA quando a pessoa pede
  ['Com "usar a IA sozinho", o recibo e o orçamento sem valor não vão sozinhos para a IA; o canhoto sem valor continua indo e a OS de oficina nunca vai (hoje falha)',
    () => { const t = 'RECIBO\nRecebi de Fulano de Tal\nReferente a consulta';
      return L.ia.vaiSozinho ? ['recibo', 'orcamento', 'cartao', 'os_oficina'].map(tipo => L.ia.vaiSozinho(tipo, L.texto.buildResult([leitura(t, 1), leitura(t, 2)], tipo, [], 0, [], []))) : 'sem a função'; },
    r => JSON.stringify(r) === '[false,false,true,false]'],

  // ---- Treino, segunda rodada (0.9.24)
  ['Canhoto com o valor na linha "CREDITO PARCELADO": é o valor da compra (hoje falha: a linha era pulada por causa de "parcela")',
    () => duas('cartao', 'VIA CLIENTE\nSAO PAULO SP\nCREDITO PARCELADO 1.250,00\nNSU 000000'), r => r.valor === 1250],
  ['Canhoto com o valor de cada parcela ("3 PARCELAS DE", "PARCELADO EM 3 VEZES DE"): continua sem virar o valor da compra',
    () => duas('cartao', 'VIA CLIENTE\n3 PARCELAS DE 50,00\nPARCELADO EM 3 VEZES DE 50,00\nVALOR: 150,00\nNSU 000000'), r => r.valor === 150 && !r.opcoes.includes(50)],
  ['Conta de luz com "TOTAL A PAGAR (R$)" lido numa leitura só e o número duas linhas abaixo, igual em todas: é o valor (hoje falha)',
    () => ler('consumo', LUZ('TOTAL A PAGAR (R$)', '187,43'), LUZ('T0TA| A PAG4R', '187,43'), LUZ('', '187,43')), r => r.valor === 187.43 && r.opcoes.length === 0],
  ['A mesma conta de luz com o número diferente numa das leituras: o valor fica vazio',
    () => ler('consumo', LUZ('TOTAL A PAGAR (R$)', '187,43'), LUZ('', '187,48'), LUZ('', '187,43')), r => r.valor === null],
  ['A mesma conta de luz com duas leituras só: o rótulo numa só não basta, e o valor fica vazio',
    () => ler('consumo', LUZ('TOTAL A PAGAR (R$)', '187,43'), LUZ('', '187,43')), r => r.valor === null],
  ['Conta de luz em que, embaixo de "TOTAL A PAGAR", vem uma linha com dois números: não dá para saber qual é, e o valor fica vazio',
    () => { const t = LUZ('TOTAL A PAGAR (R$)', '120,00 187,43'); return ler('consumo', t, t, t); }, r => r.valor === null],
  ['Conta de luz com o milhar separado ou mal lido ("1 234,56", "1\'234,56", "1.234.56"): não vira 234,56 nem o número da linha seguinte',
    () => ['1 234,56', "1'234,56", '1.234.56'].map(v => { const t = LUZ('TOTAL A PAGAR (R$)', v).replace('CONSUMO KWH 150 0,82 123,00', '123,00'); return ler('consumo', t, t, t).valor; }), r => r.every(v => v === null)],
  ['Conta de luz com as colunas embaralhadas: embaixo de "TOTAL A PAGAR" vem o preço de um item ("ENERGIA 123,00"): não é o valor',
    () => { const t = 'ENERGIA EXEMPLO S.A.\nCONTA DE LUZ\nTOTAL A PAGAR (R$)\nFORNECIMENTO DE ENERGIA 123,00\nILUMINACAO PUBLICA 14,43\n187,43'; return ler('consumo', t, t, t); }, r => r.valor === null],
  ['Conta de luz em que embaixo de "TOTAL A PAGAR" vem a multa ou o desconto: não é o valor',
    () => ['MULTA 12,50', 'DESCONTO 12,50'].map(x => { const t = LUZ('TOTAL A PAGAR (R$)', x); return ler('consumo', t, t, t).valor; }), r => r.every(v => v === null)],
  ['Canhoto com "CREDITO PARCELADO 50,00 EM 3 VEZES": não dá para saber se é a parcela, e o valor fica vazio (revisão da 0.9.24)',
    () => duas('cartao', 'VIA CLIENTE\nCREDITO PARCELADO 50,00 EM 3 VEZES\nNSU 000000'), r => r.valor === null],
  ['Canhoto com "CREDITO PARCELADO 3X50,00", sem espaço: 50,00 é a parcela, não a compra',
    () => duas('cartao', 'VIA CLIENTE\nCREDITO PARCELADO 3X50,00\nNSU 000000'), r => r.valor === null && !r.opcoes.includes(50)],
  ['Carta que cita a certidão "emitida em" (a linha quebra antes de "emitida"): vale a data da carta',
    () => duas('livre', 'Segue a certidão\nemitida em 10 de janeiro de 2020.\nCidade Exemplo, 5 de março de 2026'), r => r.data === '05/03/2026'],
  ['Ata com "assembleia realizada em" e a data por extenso: é a data do papel (hoje falha)',
    () => duas('livre', 'ATA DA ASSEMBLEIA REALIZADA EM 10 DE MARÇO DE 2026\nOs presentes aprovaram as contas.'), r => r.data === '10/03/2026'],
  ['Arquivo de laudo com "Data: 05/3/2026" (mês com um número só, texto exato): é a data do papel (hoje falha)',
    () => lerArquivo('resultado-exame', 'LABORATORIO EXEMPLO\nDATA: 05/3/2026 Nº DO PEDIDO 000\nHEMOGRAMA COMPLETO'), r => r.data === '05/03/2026'],
  ['Na foto, "5/03/2026" é a leitura que perdeu um número (era 15 ou 25): a data continua vazia, no canhoto, no Pix e no laudo',
    () => ['cartao', 'transferencia', 'resultado-exame'].map(tipo => duas(tipo, 'VIA CLIENTE\n5/03/2026\nVALOR: 50,00').data), r => r.every(d => d === '')],
  ['Pix: "11/03/2026" numa leitura e "1/03/2026" em duas: vale a data inteira (revisão da 0.9.24)',
    () => ler('transferencia', 'COMPROVANTE DE PIX\n11/03/2026', 'COMPROVANTE DE PIX\n1/03/2026', 'COMPROVANTE DE PIX\n1/03/2026'), r => r.data === '11/03/2026'],
  ['Receita: a data que uma leitura chama de nascimento não vira a data do papel na outra, em que o rótulo saiu ilegível (hoje falha)',
    () => ler('receita-medica', 'RECEITUARIO\nN4SG. 10/05/1980 SEXO M\n12/03/2026', 'RECEITUARIO\nNASC.: 10/05/1980 SEXO M'), r => r.data === '12/03/2026'],
  ['Receita: a data seguida da idade ("10/05/1980 45a 9m 2d") é a de nascimento (hoje falha)',
    () => duas('receita-medica', 'RECEITUARIO\nPACIENTE EXEMPLO\n10/05/1980 45a 9m 2d'), r => r.data === ''],
  ['Fato citado no texto ("contrato assinado em", "assembleia será realizada em", "cirurgia realizada em", "exame realizado em") não é a data do papel (revisão da 0.9.24)',
    () => ['Conforme o contrato assinado em 10 de janeiro de 2020', 'A assembleia será realizada em 20 de abril de 2026', 'Paciente com cirurgia realizada em 3 de maio de 2019', 'Comparado ao exame realizado em 3 de maio de 2019', 'Conforme a\nata da assembleia realizada em 10 de janeiro de 2025']
      .map(t => duas('livre', t + '\nCidade Exemplo, 5 de março de 2026').data), r => r.every(d => d === '05/03/2026')],
  ['Coluna embaralhada: "DATA NASC.:" em cima da data da coleta numa das leituras não apaga a data (revisão da 0.9.24)',
    () => ler('resultado-exame', 'COLETA 12/03/2026\nDATA NASC.:', 'DATA NASC.:\n12/03/2026', 'COLETA 12/03/2026'), r => r.data === '12/03/2026'],
  ['Contrato com "10/03/2026 2 anos e 6 meses": o prazo não é idade (revisão da 0.9.24)',
    () => duas('livre', 'VIGENCIA A PARTIR DE 10/03/2026 2 ANOS E 6 MESES'), r => r.data === '10/03/2026'],
  ['Ata registrada em cartório: vale a data da assembleia, não a do protocolo, que se repete (hoje falha)',
    () => duas('livre', 'PROTOCOLO Nº 1.000 DE 20/04/2026\nREGISTRADO EM 20/04/2026\n20/04/2026 R$ 10,00\nATA DA ASSEMBLEIA GERAL ORDINARIA DO CONDOMINIO EXEMPLO REALIZADA EM 10 DE MARÇO DE 2026'), r => r.data === '10/03/2026'],
  ['Nota em folha com os nomes das colunas ilegíveis: produtos + frete - desconto fecha com o total da nota (hoje falha)',
    () => ler('nfce', 'DANFE\nBASF DE CALC IGMS V4LOR\n0,00 0,00 0,00 0,00 100,00\nVAL0R D0 FRETF\n15,00 0,00 5,00 0,00 0,00 110,00', 'DANFE'), r => r.valor === 110],
  ['A mesma nota com um número mal lido: a conta não fecha e o valor fica vazio',
    () => ler('nfce', 'DANFE\nBASF DE CALC IGMS V4LOR\n0,00 0,00 0,00 0,00 100,00\nVAL0R D0 FRETF\n15,00 0,00 5,00 0,00 0,00 170,00', 'DANFE'), r => r.valor === null],
  ['Duas leituras que fecham a conta com totais diferentes: o valor fica vazio',
    () => ler('nfce', 'DANFE\n0,00 0,00 0,00 0,00 100,00\n0,00 0,00 0,00 0,00 0,00 100,00', 'DANFE\n0,00 0,00 0,00 0,00 160,00\n0,00 0,00 0,00 0,00 0,00 160,00'), r => r.valor === null],
  ['O único número do papel não é o valor só por estar sozinho: alíquota, peso, preço por litro, multa e entrada ficam vazios (revisão da 0.9.24)',
    () => [['nfce', 'NOTA FISCAL DE SERVICO\nALIQUOTA 5,00%'], ['nfce', 'CUPOM FISCAL\nARROZ 0,54 KG'], ['nfce', 'CUPOM FISCAL\nGASOLINA PRECO/L 5,99'], ['conta', 'CONTA\nMULTA 2,00%'], ['cartao', 'VIA CLIENTE\nENTRADA 50,00'], ['cartao', 'VIA CLIENTE\nEM 3 VEZES DE\n50,00']]
      .map(([tipo, t]) => ler(tipo, t, t, t).valor), r => r.every(v => v === null)],
  ['Cupom com o total lido de dois jeitos diferentes e a quantidade "1,00 UN": não vira 1,00 (revisão da 0.9.24)',
    () => ler('nfce', 'CUPOM FISCAL\nARROZ 1,00 UN\nTOTAL R$ 35.00', 'CUPOM FISCAL\nARROZ 1,00 UN\nTOTAL R$ 86.00', 'CUPOM FISCAL\nARROZ 1,00 UN\nTOTAL'), r => r.valor === null],
  ['Quadro da nota com o milhar sem ponto ou separado ("1234,56", "1 234,56"): não vira 234,56 (revisão da 0.9.24)',
    () => ['1234,56', '1 234,56', "1'234,56"].map(v => ler('nfce', `DANFE\n0,00 0,00 0,00 0,00 ${v}\n0,00 0,00 0,00 0,00 0,00 ${v}`, 'DANFE\nVALOR TOTAL DA NOTA 1.234,56', 'DANFE\nVALOR TOTAL DA NOTA 1.234,56').valor), r => r.every(v => v === 1234.56)],
  ['Quadro da nota com frete e desconto zerados: o total só vale se outra leitura também o viu',
    () => [ler('nfce', 'DANFE\n0,00 0,00 0,00 0,00 100,00\n0,00 0,00 0,00 0,00 0,00 100,00', 'DANFE').valor, ler('nfce', 'DANFE\n0,00 0,00 0,00 0,00 100,00\n0,00 0,00 0,00 0,00 0,00 100,00', 'DANFE\nX 100,00').valor], r => r[0] === null && r[1] === 100],
  ['Canhoto em que só a parcela foi lida ("3X 50,00"), igual em três leituras: não vira o valor da compra',
    () => ler('cartao', 'VIA CLIENTE\nCREDITO 3X 50,00', 'VIA CLIENTE\nCREDIT0 3X 50,00', 'VIA CLIENTE\n3X 50,00'), r => r.valor === null && !r.opcoes.includes(50)],
  ['Nota fiscal antiga com a chave de acesso lida certa e a data numa leitura só: o ano e o mês da data são os da chave (hoje falha: o ano vira o atual)',
    () => ler('nfce', NOTA_COM_CHAVE('12/03/2019'), NOTA_COM_CHAVE('')), r => r.data === '12/03/2019'],
  ['Nota com a chave de março e a data lida com o dia impossível ("45/03/2019"): a data fica vazia (revisão da 0.9.24)',
    () => duas('nfce', NOTA_COM_CHAVE('45/03/2019')), r => r.data === ''],
  ['A mesma nota com a data lida num mês que não é o da chave: a data fica vazia, não inventada (hoje falha)',
    () => duas('nfce', NOTA_COM_CHAVE('12/08/2019')), r => r.data === '']
];

let falhas = 0, certos = 0;
CASOS.forEach(([nome, rodar, confere]) => {
  const r = rodar();
  if (confere(r)) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log(`  ✗ ${nome} — veio ${JSON.stringify(r)}`); }
});
console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
process.exit(falhas ? 1 : 0);
