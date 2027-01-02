// Testa, sem navegador, se o "Não sei, descobrir" manda cada papel ao leitor certo (melhoria 1 do recado de 29/12/2026).
//
//   node testes/tipo-do-papel.js
//
// Todos os textos são inventados. Enquanto a melhoria não for feita, os casos marcados "hoje falha" ficam vermelhos:
// o teste veio antes do código, de propósito. No fim vêm os PDFs de várias páginas (que páginas viram um papel só) e
// a conferência de que o motor não usa o que o iPhone antigo não entende.
'use strict';
const motor = require('./motor-sem-navegador.js');

// Papéis compridos de mentira (mais de 150 palavras), para a regra da marca de canhoto lida por engano, que só vale
// em papel comprido: uma carta e o regulamento impresso no pé de um canhoto
const CARTA = Array.from({ length: 6 }, (_, i) => `Prezado senhor venho por meio desta informar que o combinado numero ${i + 1} fica mantido ` +
  'para a semana que vem conforme a nossa conversa de ontem na portaria do predio e agradeco a atencao de sempre ate breve').join(' ');
const REGULAMENTO = Array.from({ length: 6 }, (_, i) => `REGULAMENTO DA PROMOCAO EXEMPLO ITEM ${i + 1} GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA ` +
  'DEPOIS COM CALMA NO CAIXA DA LOJA E TROQUE OS SEUS PONTOS POR BRINDES ATE O FIM DO MES NA LOJA MAIS PERTO DA SUA CASA').join(' ');

// Papéis de clínica de imagem que só citam o exame (revisão independente da 0.9.21): a nota e a conta têm de continuar
// com o leitor de dinheiro, que é quem lê o valor
const PAC = 'Paciente: Beltrano Exemplo\n', DR = '\nDr. Fulano de Tal CRM 00000';
const NOTA_CLINICA = 'NOTA FISCAL DE SERVIÇOS ELETRÔNICA\nPRESTADOR DE SERVIÇOS\nClínica Exemplo de Imagem Ltda\nTOMADOR DE SERVIÇOS\nBeltrano Exemplo\n' +
  'Tomografia de tórax com meio de contraste, com laudo. Data do exame: 10/03/2026\n' +
  'Ressonância do joelho com meio de contraste, com laudo. Data do exame: 12/03/2026\nVALOR TOTAL R$ 900,00';
const CONTA_CLINICA = 'CLÍNICA EXEMPLO\nUltrassonografia com laudo\nTomografia com laudo e meio de contraste\nData do exame: 10/03/2026\nExame realizado\n' +
  'Comentários:\nSubtotal R$ 900,00\nTaxa de serviço R$ 0,00\nTotal a pagar R$ 900,00';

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

  // ---- Lote de fotos de 01/01/2027. Quando o texto é uma lista, cada item é uma leitura diferente do mesmo papel.
  ['Carnê de imposto: a sigla de canhoto lida por engano numa leitura só não faz dele um canhoto (hoje falha: cai em cartão)', 'imposto',
    [0, 1, 2, 3, 4].map(i => 'PREFEITURA DO MUNICÍPIO DE EXEMPLO\nIPTU 2026\nParcela 1 Vencimento 10/02/2026 Valor: 100,00\nParcela 2 Vencimento 10/03/2026 Valor: 100,00\n' +
      'Parcela 3 Vencimento 10/04/2026 Valor: 100,00\nParcela 4 Vencimento 10/05/2026 Valor: 100,00\nIPTU parcelado em 10 vezes. O IPTU pode ser pago na rede bancária.' +
      (i === 2 ? '\nAID 000' : ''))],
  ['Canhoto de cartão do pagamento de um imposto continua canhoto (a marca dele está em todas as leituras)', 'cartao',
    'VIA CLIENTE\nPAGAMENTO IPTU 2026\nCREDITO A VISTA\nVALOR: 100,00\nNSU 000000 AUT 000000', 3],
  ['Cartão de visita com site e e-mail não é print de tela (hoje falha: cai em print)', 'livre',
    'Fulano de Tal\nEngenheiro\nwww.exemplo.com.br\nfulano@exemplo.com.br\nhttps://exemplo.com.br\nTel (11) 0000-0000', 2],
  ['Print de tela continua print', 'print',
    'Pesquisar\nwww.exemplo.com.br\nSaiba mais\nCompartilhar\nPatrocinado', 2],

  // ---- Achados da revisão independente de 01/01/2027 (cada um falhava antes do conserto)
  ['Fatura de cartão com dois sinais só e a bandeira continua fatura, não canhoto', 'fatura',
    'FATURA\nMASTERCARD\nPAGAMENTO MÍNIMO 100,00\nCARTÃO DE CRÉDITO\nTOTAL R$ 900,00\nFATURA DE MARÇO', 3],
  ['Prestação de contas do condomínio com crédito e débito continua prestação de contas', 'prestacao-contas',
    'PRESTAÇÃO DE CONTAS\nFUNDO DE RESERVA\nCRÉDITO\nDÉBITO\nCRÉDITO\nDÉBITO\nMASTER', 3],
  ['Apólice de seguro paga no cartão continua seguro', 'seguro',
    'APÓLICE DE SEGURO\nSEGURADORA EXEMPLO\nVIGÊNCIA 01/01/2026 A 01/01/2027\nPRÊMIO TOTAL 1.200,00\nCOBERTURAS\nCARTÃO MASTERCARD\nPARCELA 1\nPARCELA 2', 3],
  ['Conta de bar com bebidas continua conta, não garrafa', 'conta',
    'BAR EXEMPLO\nMESA 5\nCERVEJA 15,00\nSUCO 9,00\nREFRIGERANTE 7,00\nCERVEJA 15,00\nSERVIÇO 10% 4,60\nTOTAL 50,60', 3],
  ['Conta de bar com muitas bebidas e subtotal continua conta', 'conta',
    'BAR EXEMPLO\nMESA 12\nCERVEJA PILSEN 12,00\nCERVEJA LAGER 12,00\nVINHO TINTO 50,00\nSUCO 8,00\nREFRIGERANTE 6,00\nCERVEJA IPA 15,00\nGIN 30,00\nSUBTOTAL 133,00\nTOTAL 146,30', 3],
  ['Canhoto do Mercado Pago (sem "via cliente" nem NSU) continua canhoto', 'cartao',
    'MERCADO PAGO\nCOMPROVANTE DE PAGAMENTO\nCARTÃO DE CRÉDITO VISA\nPARCELADO 3X\nVALOR: 35,00\nAUTORIZAÇÃO 123456', 3],
  ['Canhoto da Rede com "crédito à vista" continua canhoto', 'cartao',
    'REDE\nVISA CREDITO\nCREDITO A VISTA\nVALOR: 35,00\n10/03/2026 12:30\nDOC 000000', 3],
  ['Canhoto com "via - cliente" e autorização continua canhoto', 'cartao',
    'REDE\nELO DEBITO\nVALOR: 35,00\nVIA - CLIENTE\nAUTORIZACAO: 123456', 3],
  ['Canhoto da via do estabelecimento continua canhoto', 'cartao',
    'REDE\nVISA\nDEBITO A VISTA\nVALOR: 35,00\nVIA ESTABELECIMENTO', 3],
  ['Conta com "mesa - 12" e "taxa serviço" continua conta', 'conta',
    'BAR EXEMPLO\nMESA - 12\nTAXA SERVICO 8,00\nTOTAL 88,00', 3],
  ['Conta com "mesa nº 12" e uma cerveja continua conta', 'conta',
    'BAR EXEMPLO\nMESA Nº 12\nPESSOAS: DUAS\nCERVEJA 12,00\nSERVICO 8,00\nTOTAL 88,00', 3],
  ['Conta com "mesa nº 12" e uma porção continua conta', 'conta',
    'BAR EXEMPLO\nMESA Nº 12\nPORÇÃO 30,00\nSERVICO 3,00\nTOTAL 33,00', 3],
  ['Conta em inglês (table, tax, change) continua conta', 'conta',
    'EXAMPLE GRILL\nTABLE 5\nBURGER 12.00\nTAX 1.00\nTOTAL 13.00\nCHANGE 7.00', 3],
  ['Transferência que fala do pagador continua transferência, não boleto', 'transferencia',
    'Transferência realizada\nDados do pagador\nPagador: Fulano\nDocumento do pagador 000\nRecebedor: Padaria\nDocumento 000', 3],
  ['Página de extrato sem o título continua extrato', 'extrato',
    'AGÊNCIA 0001 CONTA CORRENTE 12345-6\n02/03 PIX RECEBIDO 200,00\n03/03 PIX ENVIADO 35,00\n05/03 TRANSFERÊNCIA 500,00\nESTORNO 12,00\nSALDO 677,00', 3],

  // ---- Treino de 02/01/2027 (todos os arquivos do dono contra a leitura da IA): o comprovante tirado do app do
  // banco, de antes do Pix, caía em texto livre ou em extrato, e o valor ficava vazio
  ['Tela do app do banco com um boleto pago ("pagamento realizado", "valor pago via boleto"), sem Pix (hoje falha: cai em texto livre)', 'boleto',
    'pagamento realizado\nR$ 480,00\nvalor pago via boleto\npara\nCondomínio Exemplo\ncpf / cnpj: 00000000000000\nde\nFulano de Tal\n' +
    '000 Banco Exemplo S/A - 0001 | 12345 - 6\nmensagem\nCondomínio de março\nrealizado em\n09/03/2026 às 17:02:12\nvia\nApp Exemplo\nver comprovante\ncompartilhar', 2],
  ['Comprovante de pagamento de título, que diz como vai aparecer "no extrato" (hoje falha: cai em extrato)', 'boleto',
    'Comprovante de pagamento\nBanco Exemplo - Comprovante de Pagamento\nTítulos Outros Bancos\nIdentificação no extrato: INT PAG TIT BANCO 000\n' +
    'Dados da conta debitada:\nNome: FULANO DE TAL\nAgência: 0001 Conta: 12345 - 6\nDados do pagamento:\nCódigo de barras: 00000.00000 0 000.000000 0 00.000000 0 0 0000000\n' +
    'Dados do Beneficiário\nNome: FINANCEIRA EXEMPLO S A\nDados do Pagador\nNome: FULANO DE TAL\nData de vencimento: 10/03/2026\nData do pagamento: 10/03/2026\n' +
    'Valor do documento: R$ 480,00\nDesconto: R$ 0,00\nJuros/Mora: R$ 0,00\nMulta: R$ 0,00\nValor a pagar: R$ 480,00\nAutenticação:\n0A1B2C3D4E5F', 2],
  ['Comprovante de transferência entre contas, sem a palavra Pix, que diz como vai aparecer "no extrato" (hoje falha: cai em extrato)', 'transferencia',
    'resumo da transferência\nnome CPF/CNPJ\nBeltrano Exemplo 000.000.000-00\nbanco/instituição tipo de conta agência conta\nBanco Exemplo S/a corrente 0001 12345-6\n' +
    'valor transferido\nR$ 150,00\nidentificação no extrato\nobra\ntransferência efetuada em:\n10/03/2026 às 19:48:58h via Internet\nautenticação\n0A1B2C3D4E5F\nControle (CTRL)\n000000000000000', 2],
  ['Comprovante de transferência do app do banco que só diz "data da transferência", de/para e autenticação (hoje falha: cai em texto livre)', 'transferencia',
    'valor\nR$ 1.250,00\ndata da transferência\n05/03/2024\nde\nFulano de Tal\nagência 0001 conta 12345-6\npara\nBeltrana de Tal\nagência 0002 conta 7654321-0\n' +
    'identificação no extrato\nTRF 0001.12345-6 Beltrana\nautenticação\n0A1B2C3D4E5F0A1B2C3D4E5F', 2],
  ['O mesmo comprovante sem agência nem conta: "data da transferência" e autenticação bastam (hoje falha: cai em texto livre)', 'transferencia',
    'comprovante\nver mais\nvalor\nR$ 12.500,00\ndata da transferência\n05/03/2024\nde\nFulano de Tal\npara\nEmpresa Exemplo Ltda\nautenticação\n0A1B2C3D4E5F0A1B2C3D4E5F', 2],
  ['Contrato que fala da "data da transferência" do imóvel no meio do texto continua texto livre', 'livre',
    'CONTRATO DE COMPRA E VENDA\nAs partes acima qualificadas ajustam o que segue.\nCláusula 1: o vendedor entrega as chaves na data da transferência do imóvel.\n' +
    'Cláusula 2: as despesas de cartório correm por conta do comprador.\nCláusula 3: fica eleito o foro da comarca de Exemplo.', 2],
  ['Recibo de bloco preenchido à mão: "RECIBO", "Referente" e "Para maior clareza firmo o presente" (hoje falha: cai em texto livre)', 'recibo',
    'Nº R$\nRECIBO 350,00\nRecebi\nEndereço CPF 000 000 000 - 00\nReferente consulta\nPara maior clareza firmo o presente\n10 de maio 26\nEmitente\nCNPJ - CPF - RG ASSINATURA', 2],
  ['Recibo com garantia de assistência técnica: "RECIBO" e "Recebemos de" (hoje falha: "recebemos de" não contava)', 'recibo',
    'ASSISTENCIA EXEMPLO\nRECIBO\nPEDIDO 00123 VALOR R$ 180,00\nRECEBEMOS DE Fulano de Tal\nTroca de tela', 2],
  ['Termo de quitação, sem a palavra recibo, continua recibo', 'recibo',
    'TERMO DE QUITAÇÃO\nReferente ao serviço de pintura\nFulano de Tal declara quitado o valor de R$ 500,00', 2],
  // revisão independente da 0.9.25: "recebemos de" sozinho, ou com "referente" e "quitação", não faz um recibo
  ['Carta que diz "recebemos de volta" e "referente ao seu pedido" continua carta', 'carta',
    'Prezado cliente,\nRecebemos de volta o seu formulário.\nReferente ao seu pedido, em breve retornaremos.\nAtenciosamente', 3],
  ['Contrato que diz "recebemos de boa fé" e "quitação" continua texto livre', 'livre',
    'CONTRATO DE PRESTACAO DE SERVICOS\nCláusula 1: recebemos de boa fé o sinal de R$ 500,00.\nCláusula 2: a quitação será dada ao final.\nCláusula 3: foro da comarca.\nCONTRATADA', 3],
  ['Cobrança que diz "não recebemos de V.Sa. o pagamento referente" não é recibo', 'boleto',
    'Informamos que não recebemos de V.Sa. o pagamento referente à mensalidade de março.\nValor R$ 200,00\nVencimento 10/03/2026', 3],
  ['Canhoto da nota em folha ("recebemos de ... os produtos constantes da nota fiscal") não é recibo', 'livre',
    'RECEBEMOS DE EMPRESA EXEMPLO LTDA OS PRODUTOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO\nINFORMACOES COMPLEMENTARES\nReferente ao pedido 123', 3],
  // revisão independente da 0.9.23: as palavras comuns de pagamento ("data do pagamento", "valor pago") não fazem um boleto
  ['Recibo de aluguel com vencimento, data do pagamento e valor pago continua recibo (hoje falha: vira boleto)', 'recibo',
    'RECIBO DE ALUGUEL\nRecebi de Fulano de Tal\nreferente ao aluguel de março\nVencimento 10/03/2026\nData do pagamento 09/03/2026\nValor do aluguel R$ 1.000,00\nValor pago R$ 1.050,00', 2],
  ['Relatório de composição do corpo com a gordura e o músculo por parte (braço direito, perna esquerda) é bioimpedância (hoje falha: texto livre)', 'bioimpedancia',
    'RELATORIO\nMassa muscular\nBraço direito 3,1 kg Braço esquerdo 3,0 kg\nPerna direita 9,2 kg\nNível de gordura', 2],
  ['Rodapé de loja ("Confira sua mercadoria na retirada, não aceitamos reclamações") não faz do papel um recibo (revisão da 0.9.24)', 'livre',
    'LOJA EXEMPLO\nCONFIRA SUA MERCADORIA NA RETIRADA\nNÃO ACEITAMOS RECLAMAÇÕES POSTERIORES', 2],
  ['Radiografia do braço direito e da perna esquerda não é bioimpedância (revisão da 0.9.24)', 'livre',
    'RADIOGRAFIA DO BRAÇO DIREITO E PERNA ESQUERDA\nBraço direito sem fratura', 2],
  ['Receita que fala do braço direito e do esquerdo não é bioimpedância (revisão da 0.9.24)', 'livre',
    'Gelo no braço direito e no braço esquerdo\n3 vezes na perna direita', 2],
  ['Demonstrativo de pagamento de salário não é boleto (hoje falha: vira boleto)', 'livre',
    'DEMONSTRATIVO DE PAGAMENTO\nEmpresa Exemplo\nRecibo de salário\nAgência 0001 conta\nData do pagamento 05/03/2026\nValor pago R$ 2.000,00', 2],
  ['Nota fiscal em folha que diz "emitente" e "referente" nos dados adicionais continua nota fiscal', 'nfce',
    'DANFE Documento Auxiliar da Nota Fiscal Eletrônica\nIdentificação do emitente\nLoja Exemplo Ltda\nChave de acesso 0000 0000 0000 0000\nNatureza da operação venda\n' +
    'Dados dos produtos\nValor total da nota 150,00\nDados adicionais: referente ao pedido 123', 2],
  ['Comprovante de Pix que também diz "comprovante de pagamento" e "valor pago" continua transferência', 'transferencia',
    'Comprovante de pagamento\nPix enviado\nValor pago R$ 150,00\nData do pagamento 10/03/2026\nQuem recebeu\nPadaria Exemplo Ltda\nChave Pix 00.000.000/0001-00\n' +
    'Instituição Banco Exemplo\nQuem pagou\nFulano de Tal\nID da transação E000000002026', 2],
  ['Boleto impresso que oferece "pague com Pix" continua boleto', 'boleto',
    'BANCO EXEMPLO 000-0\nRecibo do Pagador\nBeneficiário Condomínio Exemplo\nNosso número 000000\nVencimento 10/03/2026\nValor do documento 480,00\n' +
    'Pagável em qualquer banco até o vencimento\nSacado Fulano de Tal\nPague com Pix\nFicha de compensação\nAutenticação mecânica', 2],
  ['Extrato que traz uma transferência com "comprovante" no histórico continua extrato', 'extrato',
    'EXTRATO DE CONTA CORRENTE\nAgência 0001 Conta corrente 12345-6\nSaldo anterior 1.000,00\nLançamentos\n02/03 Pix recebido Fulano 200,00\n' +
    '03/03 Pagamento efetuado boleto -480,00\n05/03 Transferência recebida 500,00\nSaldo do dia 1.220,00\nSaldo disponível 1.220,00', 2],

  // ---- Guardas: os papéis de dinheiro continuam no leitor de dinheiro
  ['Canhoto de cartão continua canhoto', 'cartao',
    'REDE\nVIA CLIENTE\nCRÉDITO À VISTA\nVISA\nVALOR: 35,00\nNSU 000000 AUT 000000\n10/03/2026 12:30', 3],
  ['Conta de restaurante continua conta', 'conta',
    'RESTAURANTE EXEMPLO\nMESA 12\nPESSOAS: 2\n2 X 15,00 REFRIGERANTE 30,00\n1 X 50,00 PRATO DO DIA 50,00\nSUBTOTAL 80,00\nSERVIÇO 10% 8,00\nTOTAL 88,00', 3],
  ['Cupom fiscal continua cupom fiscal', 'nfce',
    'MERCADO EXEMPLO LTDA\nCNPJ 00.000.000/0001-00\nDANFE NFC-e\nDocumento Auxiliar da Nota Fiscal de Consumidor Eletrônica\n' +
    'ITEM QTDE UN VL ITEM\n001 ARROZ 5KG 1 UN X 25,00 25,00\nQTDE TOTAL DE ITENS 1\nVALOR TOTAL R$ 25,00\nCONSUMIDOR NÃO IDENTIFICADO\nCHAVE DE ACESSO\n' +
    '0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000\nPROTOCOLO DE AUTORIZAÇÃO 000000000000000', 3],
  // ---- Marca de canhoto lida por engano numa leitura só (medição da 0.9.20: uma folha difícil, lida inteira, virou canhoto
  // por "VERO" e "ELO" soltos numa leitura ruim, e um "ELO" solto em outra). Com três leituras ou mais, num papel comprido,
  // a marca vista uma vez só, com menos de três sinais diferentes e nenhum sinal lido em todas as leituras, é engano
  ['Carta comprida com "VERO" e "ELO" soltos numa leitura, e um "ELO" solto em outra, de três: texto livre', 'livre',
    [CARTA.replace('venho', 'ELO venho').replace('mantido', 'mantido VERO').replace('ontem', 'ontem ELO'), CARTA, CARTA.replace('portaria', 'ELO portaria')]],
  ['A mesma carta com duas leituras só continua indo para o leitor de canhoto (a leitura segue, e a terceira decide)', 'cartao',
    [CARTA.replace('venho', 'ELO venho').replace('mantido', 'mantido VERO').replace('ontem', 'ontem ELO'), CARTA]],
  ['Canhoto apagado que só uma leitura de três leu direito, com três sinais diferentes, continua canhoto', 'cartao',
    ['LOJA EXEMPLO COMERCIO LTDA\nRUA EXEMPLO 100 CENTRO\nVIA CLIENTE\nCREDITO A VISTA\nVISA\nVALOR: 35,00\nNSU 000000 AUT 000000\n10/03/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA',
    'LOIA EXEMPIO COMERCIO LIDA\nRUA EXEMPIO 100 CENIRO\nVlA CLlENIE\nCREDlIO A VlSIA\nVlSA\nVAIOR 35,00\nNSD 000000 ADT 000000\n10/03/2026 12:30\n' +
      'OBRIGADO PEIA PREFERENCIA VOLIE SEMPRE GUARDE ESIE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA',
    'LOIA EXEMPIO COMERCIO LIDA\nRUA EXEMPIO 100 CENIRO\nVlA CLlENIE\nCREDlIO A VlSIA\nVlSA\nVAIOR 35,00\nNSD 000000 ADT 000000\n10/03/2026 12:30\n' +
      'OBRIGADO PEIA PREFERENCIA VOLIE SEMPRE GUARDE ESIE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA']],
  // ---- Revisão independente da 0.9.20: o canhoto de verdade em que a marca própria saiu certa numa leitura só, e os outros
  // sinais de canhoto (débito, valor) aparecem nas três, continua canhoto. O engano é só quando as outras leituras não
  // têm sinal nenhum desse leitor
  ['Canhoto com "VIA CLIENTE" certo numa leitura só, de três, e os outros sinais nas três: continua canhoto (hoje falha: cai em texto livre)', 'cartao',
    ['LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nVIA CLIENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA',
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nVlA CLlENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA',
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nV1A CL1ENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA']],
  ['Canhoto com "CREDITO A VISTA" certo numa leitura só, de três: continua canhoto (hoje falha: cai em texto livre)', 'cartao',
    ['LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nCREDITO A VISTA\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA',
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nCREDITO A VISIA\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA',
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nCREDITO A V1STA\nVALOR R$ 35,00\n10/12/2026 12:30\n' +
      'OBRIGADO PELA PREFERENCIA VOLTE SEMPRE GUARDE ESTE PAPEL PARA CONFERIR A SUA COMPRA DEPOIS COM CALMA NO CAIXA DA LOJA']],
  ['Canhoto comprido (regulamento no pé) com "VIA CLIENTE" certo numa leitura só e "DEBITO" nas três: continua canhoto (hoje falha: cai em texto livre)', 'cartao',
    ['LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nVIA CLIENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' + REGULAMENTO,
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nVlA CLlENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' + REGULAMENTO,
    'LOJA EXEMPLO LTDA\nRUA EXEMPLO 100\nV1A CL1ENTE\nDEBITO\nVALOR R$ 35,00\n10/12/2026 12:30\n' + REGULAMENTO]],
  ['Nota de serviço da prefeitura vai para o leitor de nota, não para conta de restaurante (hoje falha: cai em conta)', 'nfce',
    'PREFEITURA DO MUNICÍPIO DE EXEMPLO\nNOTA FISCAL DE SERVIÇOS ELETRÔNICA - NFS-e\nCódigo de verificação ABCD-EFGH\nPRESTADOR DE SERVIÇOS\n' +
    'Empresa Exemplo Ltda\nTOMADOR DE SERVIÇOS\nPessoa jurídica\nDISCRIMINAÇÃO DOS SERVIÇOS\nManutenção mensal\nVALOR TOTAL DO SERVIÇO R$ 300,00', 2],

  // ---- Laudo de exame de imagem ou de procedimento (PDFs com texto medidos em 01/01/2027: a maioria saía como texto
  // livre). É exame de imagem o papel que traz o nome de um exame de imagem E três palavras de laudo (as seções, o
  // que foi visto); só o nome do exame não basta: o pedido, o agendamento e o relatório do médico também o trazem.
  ['Laudo de ultrassom, com análise e impressão, é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'CLÍNICA EXEMPLO DE IMAGEM\nPaciente: Beltrano Exemplo\nData do exame: 10/03/2026\nMédico solicitante: Dr. Fulano de Tal\n' +
    'ULTRASSONOGRAFIA DO ABDOME TOTAL\nIndicação: rotina.\nAnálise:\nFígado de dimensões normais, contornos regulares e ecotextura homogênea.\n' +
    'Vesícula biliar sem cálculos. Rins de dimensões preservadas. Ausência de líquido livre.\nImpressão:\n' +
    'Exame dentro dos limites da normalidade.\nDr. Sicrano Exemplo CRM 00000'],
  ['Laudo de ressonância, com método, análise e opinião, é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'HOSPITAL EXEMPLO\nLAUDO\nRESSONÂNCIA MAGNÉTICA DO JOELHO DIREITO\nPaciente: Beltrano Exemplo\nMédico solicitante: Dr. Fulano de Tal\n' +
    'Método: sequências ponderadas em T1 e T2, sem meio de contraste.\nAnálise: ligamentos cruzados preservados. Meniscos sem alterações. ' +
    'Ausência de derrame articular.\nOpinião: exame sem alterações significativas.\nDr. Sicrano Exemplo CRM 00000'],
  ['Laudo de endoscopia (exame de procedimento) é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'SERVIÇO DE ENDOSCOPIA EXEMPLO\nENDOSCOPIA DIGESTIVA ALTA\nPaciente: Beltrano Exemplo\nExame realizado sob sedação.\n' +
    'Esôfago: mucosa de aspecto normal.\nEstômago: mucosa de aspecto normal, pregas preservadas.\nDuodeno: sem alterações.\n' +
    'Conclusão: exame endoscópico normal.\nDr. Sicrano Exemplo CRM 00000'],
  ['Laudo de biópsia (anatomopatológico) é resultado de exame (hoje falha: cai em texto livre)', 'resultado-exame',
    'LABORATÓRIO EXEMPLO DE PATOLOGIA\nEXAME ANATOMOPATOLÓGICO\nPaciente: Beltrano Exemplo\nMédico solicitante: Dr. Fulano de Tal\n' +
    'Material: fragmentos de biópsia.\nMacroscopia: três fragmentos de tecido pardo-claro.\nMicroscopia: os cortes mostram mucosa sem atipias.\n' +
    'Conclusão: ausência de malignidade na amostra.\nDr. Sicrano Exemplo CRM 00000'],
  ['Página de laudo que fala em "manipulação" de uma cirurgia, com paciente e CRM, não é receita (hoje falha: cai em receita)', 'livre',
    'Paciente: Beltrano Exemplo\nData do exame: 10/03/2026\nAlterações pós-operatórias relacionadas à manipulação cirúrgica prévia.\n' +
    'Demais estruturas preservadas.\nDr. Sicrano Exemplo CRM 00000'],
  ['Laudo com o nome das seções sozinho na linha, sem dois-pontos, é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'CLÍNICA EXEMPLO\nPaciente: Beltrano Exemplo\nData do exame: 10/03/2026\nULTRASSONOGRAFIA COM DOPPLER DAS CARÓTIDAS\nINDICAÇÃO\nRotina.\nANÁLISE\n' +
    'Artérias de calibre e trajeto habituais, com fluxo de padrão habitual.\nCONCLUSÃO\nExame dentro da normalidade.\nDr. Sicrano Exemplo CRM 00000'],
  ['Laudo curto de colonoscopia é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'COLONOSCOPIA\nPaciente: Beltrano Exemplo\nPreparo adequado.\nAparelho introduzido até o ceco.\nMucosa de aspecto normal em todos os segmentos.\n' +
    'CONCLUSÃO\nExame normal.\nDr. Sicrano Exemplo CRM 00000'],
  ['Carta em que "análise" e "conclusão" caem no fim de uma linha do texto corrido não é laudo', 'livre',
    'Prezado doutor,\nencaminho o paciente Beltrano Exemplo, que fez uma tomografia e aguarda a sua análise\ndo caso para chegarmos a uma conclusão\n' +
    'sobre o tratamento. Data do exame: 10/03/2026.\nAtenciosamente, Dr. Fulano de Tal CRM 00000'],
  // guardas: o que hoje funciona tem de continuar funcionando
  ['Pedido de exame de imagem continua pedido, não vira laudo', 'pedido-exame',
    'PEDIDO DE EXAME\nPaciente: Beltrano Exemplo\nSolicito:\nUltrassonografia de abdome total com Doppler\nTomografia de tórax sem contraste\n' +
    'Indicação clínica: dor abdominal a esclarecer.\nDr. Fulano de Tal CRM 00000'],
  ['Agendamento de exame de imagem não é laudo ("data da impressão" é a data em que o papel foi impresso)', 'livre',
    'CLÍNICA EXEMPLO DE IMAGEM\nData da impressão: 01/03/2026\nCONFIRMAÇÃO DE AGENDAMENTO\nPaciente: Beltrano Exemplo\n' +
    'Exame: Ressonância magnética do joelho\nData do exame: 12/03/2026 às 08:00\nPreparo: jejum de 4 horas. Chegar 20 minutos antes.\n' +
    'Data da impressão: 01/03/2026'],
  ['Relatório do médico que cita uma tomografia não é laudo de exame', 'livre',
    'RELATÓRIO MÉDICO\nPaciente: Beltrano Exemplo\nPaciente em acompanhamento desde 2024. Trouxe tomografia de tórax recente, sem alterações.\n' +
    'Segue em acompanhamento, com retorno em seis meses.\nDr. Fulano de Tal CRM 00000', 2],
  ['Atestado que cita um exame de imagem continua atestado', 'atestado',
    'ATESTADO\nAtesto para os devidos fins que o paciente Beltrano Exemplo compareceu a esta clínica nesta data para realizar ' +
    'ressonância magnética.\nDr. Fulano de Tal CRM 00000', 2],
  ['Exame de laboratório que traz "laudo" e "conclusão" continua resultado de exame', 'resultado-exame',
    'LABORATÓRIO EXEMPLO\nLAUDO DE EXAMES\nPaciente: Beltrano Exemplo\nHEMOGRAMA\nMaterial: sangue\nMétodo: automatizado\n' +
    'Hemoglobina 14,0 g/dL Valores de referência: 13,0 a 17,0 g/dL\nGlicemia 90 mg/dL Valores de referência: 70 a 99 mg/dL\n' +
    'Conclusão: resultados dentro da referência.\nLiberado por Dr. Sicrano Exemplo'],
  ['Laudo técnico de vistoria (engenharia) continua laudo técnico, não vira exame', 'laudo-tecnico',
    'LAUDO TÉCNICO DE VISTORIA\nImóvel: Rua Exemplo 100\nObjetivo: verificar as condições da instalação elétrica.\n' +
    'Metodologia: inspeção visual e medições.\nConstatações: quadro de distribuição sem alterações, fiação preservada.\n' +
    'Conclusão: instalação em conformidade.\nResponsável técnico: Eng. Fulano de Tal CREA 000000\nART 0000000'],
  ['Nota de serviço de uma clínica de imagem continua nota', 'nfce',
    'PREFEITURA DO MUNICÍPIO DE EXEMPLO\nNOTA FISCAL DE SERVIÇOS ELETRÔNICA - NFS-e\nPRESTADOR DE SERVIÇOS\nClínica Exemplo de Imagem Ltda\n' +
    'TOMADOR DE SERVIÇOS\nBeltrano Exemplo\nDISCRIMINAÇÃO DOS SERVIÇOS\nUltrassonografia de abdome total. Exame realizado em 10/03/2026. ' +
    'Laudo entregue.\nVALOR TOTAL DO SERVIÇO R$ 300,00', 2],
  ['Receita para farmácia de manipulação ("manipular", com dose) continua receita', 'receita-medica',
    'RECEITUÁRIO\nPaciente: Beltrano Exemplo\nManipular:\nSubstância Exemplo 100 mg\nExcipiente qsp 1 cápsula\nTomar 1 cápsula ao dia\n' +
    'Farmácia de manipulação\nDr. Fulano de Tal CRM 00000'],
  ['Papel que só manda levar à farmácia de manipulação, com paciente e CRM, continua receita', 'receita-medica',
    'Paciente: Beltrano Exemplo\nLevar à farmácia de manipulação de sua preferência\nDr. Fulano de Tal CRM 00000', 2],

  // ---- Revisão independente da 0.9.21 (01/01/2027): cada defeito achado virou um caso, vermelho antes do conserto.
  // 1) O papel de dinheiro que cita exames não perde o leitor de dinheiro (e com ele o valor)
  ['Nota de serviço de clínica com dois exames ("com laudo", "meio de contraste", "data do exame") continua nota (hoje falha: vira exame)', 'nfce', NOTA_CLINICA],
  ['A mesma nota, lida três vezes, continua nota (hoje falha: vira exame)', 'nfce', NOTA_CLINICA, 3],
  ['Conta de clínica com subtotal e total, que cita exame, laudo e contraste, continua conta (hoje falha: vira exame)', 'conta', CONTA_CLINICA, 3],
  // 2) Laudo que a versão publicada já reconhecia continua reconhecido: o nome do exame escrito de outro jeito
  ['Laudo de raio X escrito "RX" é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'CLÍNICA EXEMPLO\n' + PAC + 'RX DE TÓRAX PA E PERFIL\nTécnica: digital.\nAchados: pulmões expandidos.\nConclusão: exame normal.' + DR],
  ['Laudo de tomografia escrito "TC" é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'CLÍNICA EXEMPLO\n' + PAC + 'TC DE CRÂNIO\nTécnica: cortes axiais.\nAchados: sem sangramento.\nConclusão: exame normal.' + DR],
  ['Laudo de ecografia é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'ECOGRAFIA OBSTÉTRICA\nTécnica: via abdominal.\nAchados: feto único.\nConclusão: gestação tópica.' + DR],
  ['Laudo de "ultra-sonografia" (com hífen) é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'ULTRA-SONOGRAFIA DE ABDOME\nTécnica: transdutor convexo.\nAchados: fígado normal.\nConclusão: exame normal.' + DR],
  ['Laudo de "ultrasonografia" (um S só) é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'ULTRASONOGRAFIA DE ABDOME\nTécnica: transdutor convexo.\nAchados: fígado normal.\nConclusão: exame normal.' + DR],
  ['Laudo de eletroneuromiografia é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'ELETRONEUROMIOGRAFIA\nExame realizado em 10/03/2026\nTécnica: agulha.\nAchados: normais.\nConclusão: normal.' + DR],
  ['Página de laudo sem o nome do exame, com termo que só laudo de imagem tem (ecotextura), é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'Fígado de ecotextura homogênea e contornos regulares.\nVesícula de paredes finas.\nConclusão: exame normal.' + DR],
  ['Laudo com espaço antes dos dois-pontos da seção é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    'ULTRASSONOGRAFIA DO ABDOME\n' + PAC + 'Análise : fígado de contornos regulares\nImpressão : normal\nComentários : nenhum' + DR],
  ['Página de laudo de endoscopia sem o nome do exame ("mucosa" é termo de laudo) é exame de imagem (hoje falha: cai em texto livre)', 'exame-imagem',
    PAC + 'Esôfago de calibre e mucosa normais.\nEstômago com mucosa íntegra.\nConclusão: exame normal.' + DR],
  // 3) O papel que só cita o exame não é laudo: falta a seção de laudo no começo de uma linha
  ['Confirmação de agendamento que fala do laudo ("o laudo fica pronto") não é laudo (hoje falha: vira exame)', 'livre',
    'CONFIRMAÇÃO DE AGENDAMENTO\n' + PAC + 'Ressonância magnética do joelho\nData do exame: 12/03/2026\nO laudo fica pronto em 3 dias. Retire o laudo na recepção.'],
  ['Agendamento de exame com contraste não é laudo (hoje falha: vira exame)', 'livre',
    'CLÍNICA EXEMPLO\nCONFIRMAÇÃO DE AGENDAMENTO\n' + PAC + 'Tomografia de abdome\nData do exame: 12/03/2026\nO exame usa meio de contraste. Jejum de 4 horas.\nO laudo fica pronto em 3 dias.'],
  ['Protocolo de retirada de exame não é laudo (hoje falha: vira exame)', 'livre',
    'CLÍNICA EXEMPLO DE IMAGEM\nPROTOCOLO DE RETIRADA\n' + PAC + 'Exame: Ultrassonografia de abdome\nData do exame: 10/03/2026\n' +
    'Laudo disponível em 12/03/2026 pelo site.\nPara retirar o laudo apresente este protocolo.'],
  ['Termo de consentimento para exame com contraste não é laudo (hoje falha: vira exame)', 'livre',
    'TERMO DE CONSENTIMENTO\n' + PAC + 'Autorizo a realização de tomografia com meio de contraste. O meio de contraste pode causar reação. ' +
    'Declaro a ausência de alergias.\nAssinatura'],
  ['Relatório do médico que cita o laudo de uma tomografia ("sem alterações", "ausência de", "preservada") não é laudo (hoje falha: vira exame)', 'livre',
    'RELATÓRIO MÉDICO\n' + PAC + 'Trouxe tomografia recente com laudo sem alterações. Ausência de febre. Força preservada. Segue em acompanhamento.' + DR],
  ['Relatório de fisioterapia que cita ultrassom terapêutico não é laudo de exame (hoje falha: vira exame)', 'livre',
    'RELATÓRIO DE FISIOTERAPIA\n' + PAC + 'Paciente fez ultrassom terapêutico em 10 sessões. Força preservada, ausência de dor, marcha sem alterações.\n' +
    'Fulano de Tal CREFITO 00000'],
  ['Laudo de perícia que anexa uma ressonância não é laudo de exame de imagem (hoje falha: vira exame)', 'livre',
    'LAUDO MÉDICO PERICIAL\n' + PAC + 'Anexou ressonância do joelho.\nConclusão: incapacidade temporária. Sensibilidade preservada.' + DR],
  ['Guia do convênio para tomografia não é laudo (hoje falha: vira exame)', 'livre',
    'GUIA DE SERVIÇO SP/SADT\nOperadora Exemplo\n' + PAC + 'Tomografia de tórax\nMeio de contraste\nIndicação clínica: dor\nData do exame: 10/03/2026\nLaudo'],
  ['Orçamento de clínica de imagem, lido três vezes, continua orçamento (hoje falha: vira exame)', 'orcamento',
    'ORÇAMENTO\nClínica Exemplo\nTomografia com meio de contraste R$ 500,00\nRessonância sem meio de contraste R$ 700,00\nLaudo incluso\n' +
    'Validade da proposta: 30 dias', 3],
  // 4) "Biópsia" é o nome de um exame: sozinha não faz um resultado de exame
  ['Atestado que cita uma biópsia continua atestado (hoje falha: vira resultado de exame)', 'atestado',
    'ATESTADO\nAtesto que o paciente Beltrano Exemplo realizou biópsia de pele nesta data. Material da biópsia enviado ao laboratório.\n' +
    'Repouso de 2 dias.' + DR],
  ['Pedido de exame anatomopatológico, lido três vezes, continua pedido (hoje falha: vira resultado de exame)', 'pedido-exame',
    'PEDIDO DE EXAME\n' + PAC + 'Solicito exame anatomopatológico\nBiópsia de pele\nLaboratório Exemplo' + DR, 3],
  ['Laudo curtíssimo de endoscopia que cita biópsia não vira resultado de laboratório: fica texto livre, como na versão publicada ' +
    '(hoje falha: vira resultado de exame)', 'livre',
    'ENDOSCOPIA DIGESTIVA ALTA\n' + PAC + 'Esôfago: mucosa normal.\nEstômago: realizadas biópsias do antro. Teste de urease: resultado negativo.\n' +
    'Biópsia enviada ao laboratório.\nConclusão: gastrite leve.' + DR],
  // 5) A receita de manipulação, nas outras formas de escrever
  ['Receita que manda levar "às farmácias de manipulação" (no plural) continua receita (hoje falha: cai em texto livre)', 'receita-medica',
    PAC + 'Levar às farmácias de manipulação de sua preferência' + DR],
  ['Receita de "fórmula para manipulação" continua receita (hoje falha: cai em texto livre)', 'receita-medica',
    PAC + 'Fórmula para manipulação\nCreme exemplo 2% 30 g\nAplicar à noite' + DR],
  ['Receita que pede à farmácia "a manipulação da fórmula" continua receita (hoje falha: cai em texto livre)', 'receita-medica',
    PAC + 'Solicito à farmácia a manipulação da fórmula:\nUreia 10%\nCreme base qsp 60 g\nAplicar à noite' + DR]
];

// ---- PDF de várias páginas (revisão independente da 0.9.21). Cada página chega como o formatos/pdf.js a entrega: o
// texto dela. Só vira um papel só a página que continua o laudo de cima: a que não traz outro paciente, outra data nem
// dinheiro, e que repete o cabeçalho (ou, sem cabeçalho, segue com palavras de laudo). O resto continua a ser o que é.
const CAB = (quem, dia) => `CLÍNICA EXEMPLO DE IMAGEM\nRua Exemplo, 100 - Centro\nPaciente: ${quem}\nData do exame: ${dia}\n`;
const ASSINA = '\nDr. Sicrano Exemplo CRM 00000';
const ULTRASSOM = (quem, dia) => CAB(quem, dia) + 'ULTRASSONOGRAFIA DO ABDOME TOTAL\nAnálise:\nFígado de contornos regulares e ecotextura homogênea.\n' +
  'Impressão:\nExame normal.' + ASSINA;
const RESSONANCIA = (quem, dia) => CAB(quem, dia) + 'RESSONÂNCIA MAGNÉTICA DO JOELHO\nTécnica: sequências ponderadas em T1 e T2.\nAnálise:\n' +
  'Meniscos de contornos regulares.\nOpinião:\nExame normal.' + ASSINA;
const SANGUE = (dia, linhas) => `LABORATÓRIO EXEMPLO\nPaciente: Beltrano Exemplo\nColetado em ${dia}\nMaterial: sangue\nMétodo: automatizado\n` + linhas;
const BELTRANO = 'Beltrano Exemplo', SICRANA = 'Sicrana Exemplo', DIA = '10/03/2026';
// [nome, páginas, papéis esperados ("tipo:páginas"; "?" é qualquer tipo que não seja de exame), o que mais conferir, opções]
const PDFS = [
  ['Laudo de três páginas com o cabeçalho repetido é um papel só', [ULTRASSOM(BELTRANO, DIA), CAB(BELTRANO, DIA) + 'Figuras 1 a 4',
    CAB(BELTRANO, DIA) + 'Assinado eletronicamente' + ASSINA], ['exame-imagem:1+2+3']],
  ['Laudo cuja última página só traz a conclusão, sem cabeçalho, é um papel só',
    [CAB(BELTRANO, DIA) + 'ULTRASSONOGRAFIA DO ABDOME TOTAL\nAnálise:\nFígado de contornos regulares e ecotextura homogênea.',
      'CONCLUSÃO\nExame dentro da normalidade.' + ASSINA], ['exame-imagem:1+2']],
  ['Exame de laboratório de duas páginas, com o mesmo cabeçalho, é um papel só',
    [SANGUE(DIA, 'Glicose 90 mg/dL\nValores de referência: 70 a 99 mg/dL'), SANGUE(DIA, 'Colesterol total 180 mg/dL\nValores de referência: até 190 mg/dL')],
    ['resultado-exame:1+2']],
  ['Dois laudos de pessoas diferentes no mesmo PDF são dois papéis, cada um com a sua data (hoje falha: vira um papel, com uma data só)',
    [ULTRASSOM(BELTRANO, DIA), RESSONANCIA(SICRANA, '15/04/2026')], ['exame-imagem:1', 'exame-imagem:2'], { datas: [DIA, '15/04/2026'] }],
  ['Mesma clínica, mesmo dia, outro paciente: dois papéis (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), ULTRASSOM(SICRANA, DIA)], ['exame-imagem:1', 'exame-imagem:2']],
  ['Dois exames de laboratório da mesma pessoa, de anos diferentes, são dois papéis, cada um com a sua data (hoje falha: fica só a data do primeiro)',
    [SANGUE('10/03/2025', 'Glicose 90 mg/dL\nValores de referência: 70 a 99 mg/dL'), SANGUE('10/03/2026', 'Glicose 120 mg/dL\nValores de referência: 70 a 99 mg/dL')],
    ['resultado-exame:1', 'resultado-exame:2'], { datas: ['10/03/2025', '10/03/2026'] }],
  ['Laudo e, na página seguinte, um recibo curto: o recibo não some dentro do laudo (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), 'CLÍNICA EXEMPLO DE IMAGEM\nRECIBO\nRecebi de Beltrano Exemplo R$ 300,00\n12/03/2026'], ['exame-imagem:1', '?:2']],
  ['Página que repete o cabeçalho da clínica mas traz dinheiro não entra no laudo (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), CAB(BELTRANO, DIA) + 'Recebemos a importância de R$ 300,00 pelo exame acima.'], ['exame-imagem:1', '?:2']],
  ['Laudo e, na página seguinte, uma folha de orientações sem cabeçalho nem palavra de laudo: dois papéis (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), 'ORIENTAÇÕES\nBeba bastante água.\nEvite esforço por dois dias.'], ['exame-imagem:1', '?:2']],
  ['Laudo e a nota fiscal da clínica na página seguinte: dois papéis, e a nota com o valor (hoje falha: um papel, sem valor)',
    [ULTRASSOM(BELTRANO, DIA), NOTA_CLINICA], ['exame-imagem:1', 'nfce:2'], { valor: [null, 900] }],
  ['Laudo e o relatório de outro médico, de outra data: dois papéis (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), 'RELATÓRIO MÉDICO\nPaciente: Beltrano Exemplo\nEm acompanhamento. Retorno em 20/05/2026.\nDr. Outro Exemplo CRM 11111'],
    ['exame-imagem:1', '?:2']],
  ['Carta, laudo e roteiro de viagem no mesmo PDF: três papéis (hoje falha: vira um papel)',
    ['CARTA\nOlá, segue o que pediu.\nAbraço', ULTRASSOM(BELTRANO, DIA), 'Roteiro de viagem\nDia 1: praia\nHotel Exemplo 20/07/2026'],
    ['?:1', 'exame-imagem:2', '?:3']],
  ['PDF em que nenhuma página é laudo (relatório, contrato e declaração) não vira exame (hoje falha: vira um exame de imagem)',
    ['RELATÓRIO MÉDICO\nPaciente: Beltrano Exemplo\nTrouxe tomografia de tórax. Ausência de febre.' + ASSINA,
      'CONTRATO DE PRESTAÇÃO\nCláusula 1. Comentários: nenhum.\nAssinado em 10/03/2026', 'DECLARAÇÃO\nForça preservada.'], ['?:1', '?:2', '?:3']],
  ['Com o tipo escolhido à mão (exame de imagem), dois laudos diferentes continuam dois papéis (hoje falha: vira um papel)',
    [ULTRASSOM(BELTRANO, DIA), RESSONANCIA(SICRANA, '15/04/2026')], ['exame-imagem:1', 'exame-imagem:2'], {}, { tipo: 'exame-imagem' }]
];

const L = motor();
let falhas = 0, certos = 0;
const confere = (certo, nome, veio) => { if (certo) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log(`  ✗ ${nome} — ${veio}`); } };
CASOS.forEach(([nome, esperado, texto, vezes = 1]) => {
  const veio = L.texto.detectDocType(Array.isArray(texto) ? texto.map(text => ({ text })) : Array.from({ length: vezes }, () => ({ text: texto })));
  confere(veio === esperado, nome, `esperado ${esperado}, veio ${veio}`);
});

(async () => {
  L.precisa = async () => {};   // nada a carregar: as páginas já chegam como texto
  const EXAMES = ['exame-imagem', 'resultado-exame'];
  for (const [nome, paginas, esperado, mais = {}, opcoes = {}] of PDFS) {
    const papeis = await L.ler(paginas.map((texto, i) => ({ texto, arquivo: 'exemplo.pdf', formato: 'pdf', pagina: i + 1, nome: 'exemplo.pdf, página ' + (i + 1) })), opcoes);
    const veio = papeis.map(p => p.tipo + ':' + (p.fonte.paginas ? p.fonte.paginas.map(x => x.n) : [p.fonte.pagina]).join('+'));
    const datas = papeis.map(p => (p.result.fields.find(f => f.key === 'Data') || {}).val);
    const valor = papeis.map(p => p.result.valor);
    const certo = veio.length === esperado.length && esperado.every((e, i) => e[0] === '?' ? veio[i].endsWith(e.slice(1)) && !EXAMES.includes(papeis[i].tipo) : veio[i] === e)
      && (!mais.datas || String(datas) === String(mais.datas)) && (!mais.valor || String(valor) === String(mais.valor));
    confere(certo, nome, `esperado ${esperado.join(' | ')}${mais.datas ? ', datas ' + mais.datas : ''}${mais.valor ? ', valor ' + mais.valor : ''}; ` +
      `veio ${veio.join(' | ')}, datas ${datas}, valor ${valor}`);
  }

  // O que o iPhone antigo (Safari antes do 16.4) não entende: o "olhar para trás" numa expressão, (?<! e (?<=. Um só
  // deles derruba o arquivo inteiro: na base (leitura.js e a pasta leitura/) nada mais é lido; num leitor (leitores/),
  // o papel daquele tipo cai em texto livre, sem valor. Vale para todo o código do app; as bibliotecas de fora
  // (libs/, tesseract/) não entram
  const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
  const js = pasta => fs.readdirSync(path.join(raiz, pasta)).filter(a => a.endsWith('.js')).map(a => (pasta === '.' ? '' : pasta + '/') + a);
  const doApp = ['.', 'leitura', 'leitores', 'formatos'].flatMap(js);
  const comOlharParaTras = doApp.filter(a => /\(\?<[!=]/.test(fs.readFileSync(path.join(raiz, a), 'utf8')));
  confere(doApp.length > 20 && !comOlharParaTras.length, 'O código do app (a raiz e as pastas leitura/, leitores/ e formatos/) não usa "olhar para trás", que o iPhone antigo não entende (hoje falha: leitor de canhoto e de extrato)',
    'usa em ' + comOlharParaTras.join(', '));

  console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
  process.exit(falhas ? 1 : 0);
})();
